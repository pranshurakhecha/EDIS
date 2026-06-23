import os
import json
import pandas as pd
import numpy as np
from datetime import datetime

# Import ML libraries
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, precision_recall_curve, auc

# Try importing LightGBM and XGBoost, with graceful stubs if missing
try:
    import lightgbm as lgb
    HAS_LGB = True
except ImportError:
    HAS_LGB = False

try:
    import xgboost as xgb
    HAS_XGB = True
except ImportError:
    HAS_XGB = False

def compute_pr_auc(y_true, y_scores):
    precision, recall, _ = precision_recall_curve(y_true, y_scores)
    return auc(recall, precision)

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    raw_csv = os.path.join(base_dir, "data", "raw", "violations.csv")
    out_dir = os.path.join(base_dir, "reports")
    os.makedirs(out_dir, exist_ok=True)
    
    print(f"Loading raw data from: {raw_csv}...")
    df = pd.read_csv(raw_csv)
    
    df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce")
    df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce")
    df = df.dropna(subset=["latitude", "longitude"])
    
    df["created_datetime"] = pd.to_datetime(df["created_datetime"], errors="coerce")
    df = df.dropna(subset=["created_datetime"])
    
    df["lat_round"] = df["latitude"].round(3)
    df["lon_round"] = df["longitude"].round(3)
    
    # 1. Identify 594 eligible hotspots
    print("Finding eligible hotspots...")
    df["date"] = df["created_datetime"].dt.date
    grouped = df.groupby(["lat_round", "lon_round"])
    eligible_keys = []
    
    for name, group in grouped:
        v_count = len(group)
        first_seen = group["created_datetime"].min()
        last_seen = group["created_datetime"].max()
        span_days = (last_seen.date() - first_seen.date()).days + 1
        if v_count >= 100 and span_days >= 30:
            eligible_keys.append(name)
            
    print(f"Found {len(eligible_keys)} eligible hotspots.")
    
    # Filter df to only eligible hotspots
    keys_df = pd.DataFrame(eligible_keys, columns=["lat_round", "lon_round"])
    df_eligible = df.merge(keys_df, on=["lat_round", "lon_round"], how="inner")
    
    # 2. Chronological sequence of window violation counts
    df_eligible["hour"] = df_eligible["created_datetime"].dt.hour
    
    def get_time_window_id(h):
        if 6 <= h < 11: return 0 # Morning
        elif 11 <= h < 16: return 1 # Midday
        elif 16 <= h < 21: return 2 # Evening
        else: return 3 # Night
        
    df_eligible["window_id"] = df_eligible["hour"].apply(get_time_window_id)
    
    # Construct complete timeline
    min_date = df_eligible["date"].min()
    max_date = df_eligible["date"].max()
    all_dates = pd.date_range(start=min_date, end=max_date).date
    
    # Create complete multi-index of (lat_round, lon_round, date, window_id)
    index_tuples = []
    for k in eligible_keys:
        for d in all_dates:
            for w in [0, 1, 2, 3]:
                index_tuples.append((k[0], k[1], d, w))
                
    multi_idx = pd.MultiIndex.from_tuples(index_tuples, names=["lat_round", "lon_round", "date", "window_id"])
    
    # Aggregate actual counts
    counts = df_eligible.groupby(["lat_round", "lon_round", "date", "window_id"]).size().reindex(multi_idx, fill_value=0).reset_index(name="violations")
    
    # Add station info for spatial features
    station_map = df_eligible.groupby(["lat_round", "lon_round"])["police_station"].first().to_dict()
    counts["police_station"] = counts.apply(lambda r: station_map.get((r["lat_round"], r["lon_round"]), "Unknown"), axis=1)
    counts["hotspot_id"] = counts.apply(lambda r: f"HS_{r['lat_round']:.3f}_{r['lon_round']:.3f}", axis=1)
    
    # Convert date to datetime for extraction
    counts["date_parsed"] = pd.to_datetime(counts["date"])
    counts["day_of_week"] = counts["date_parsed"].dt.weekday
    counts["month"] = counts["date_parsed"].dt.month
    counts["is_weekend"] = counts["day_of_week"].apply(lambda d: 1 if d >= 5 else 0)
    
    # Order by hotspot and chronologically
    counts = counts.sort_values(by=["lat_round", "lon_round", "date_parsed", "window_id"]).reset_index(drop=True)
    
    # 3. Target definitions
    # Shift violations by -1 to get the next window's violation count
    counts["next_violations"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(-1)
    
    # Drop the very last window for each hotspot since we can't observe the next window
    counts = counts.dropna(subset=["next_violations"])
    counts["next_violations"] = counts["next_violations"].astype(int)
    
    counts["target_A"] = (counts["next_violations"] >= 3).astype(int)
    counts["target_B"] = (counts["next_violations"] >= 5).astype(int)
    counts["target_C"] = (counts["next_violations"] >= 10).astype(int)
    
    # 4. Feature Engineering
    print("Engineering features...")
    # Lags
    counts["lag_1_window"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1)
    counts["lag_2_window"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(2)
    counts["lag_3_window"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(3)
    counts["lag_1_day"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(4)
    counts["lag_2_day"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(8)
    counts["lag_1_week"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(28)
    
    # Rollings
    # Note: to prevent leakage, rollings must be shifted by 1 window so they don't contain current violations
    counts["rolling_avg_3_windows"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1).rolling(3).mean()
    counts["rolling_avg_1_day"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1).rolling(4).mean()
    counts["rolling_avg_1_week"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1).rolling(28).mean()
    
    # Drop rows with NaN features (first 28 windows)
    counts = counts.dropna(subset=["lag_1_week", "rolling_avg_1_week"])
    
    # Class Balance check
    total_samples = len(counts)
    balance_report = {}
    for letter, col, thresh in [("A", "target_A", 3), ("B", "target_B", 5), ("C", "target_C", 10)]:
        pos = int(counts[col].sum())
        neg = total_samples - pos
        ratio = round(pos / total_samples, 4)
        balance_report[f"Target {letter} (>= {thresh})"] = {
            "positive_count": pos,
            "negative_count": neg,
            "positive_ratio": ratio,
            "class_balance": f"{int(ratio*100)}% Pos / {int((1-ratio)*100)}% Neg"
        }
        
    print("Class Balance:")
    print(json.dumps(balance_report, indent=2))
    
    # We will pick Target B (>= 5) or Target A (>= 3) as the default to run models, but let's evaluate for all or the healthiest one.
    # Target A (>= 3) is likely the healthiest classification problem in terms of class balance, or Target B (>= 5).
    # Let's run models on Target B (>= 5) and Target A (>= 3) to compare, or pick Target B as primary.
    # Let's run for Target B (>= 5).
    target_col = "target_B"
    
    # Convert categorical features (hotspot_id, police_station) to codes
    counts["hotspot_code"] = counts["hotspot_id"].astype("category").cat.codes
    counts["station_code"] = counts["police_station"].astype("category").cat.codes
    
    features_cols = [
        "window_id", "day_of_week", "month", "is_weekend",
        "lag_1_window", "lag_2_window", "lag_3_window",
        "lag_1_day", "lag_2_day", "lag_1_week",
        "rolling_avg_3_windows", "rolling_avg_1_day", "rolling_avg_1_week",
        "hotspot_code", "station_code"
    ]
    
    # 5. Temporal Validation Split (80% train, 20% test)
    # Sort chronologically
    counts = counts.sort_values(by="date_parsed").reset_index(drop=True)
    split_idx = int(len(counts) * 0.8)
    
    train_df = counts.iloc[:split_idx]
    test_df = counts.iloc[split_idx:]
    
    X_train, y_train = train_df[features_cols], train_df[target_col]
    X_test, y_test = test_df[features_cols], test_df[target_col]
    
    print(f"Train size: {len(X_train)}, Test size: {len(X_test)}")
    
    results = {}
    
    # --- Naive Baseline ---
    # Prediction: next window activity (target) = previous window activity (lag_1_window) >= threshold
    y_pred_naive = (test_df["lag_1_window"] >= 5).astype(int)
    results["Naive Baseline"] = {
        "Accuracy": round(accuracy_score(y_test, y_pred_naive), 4),
        "Precision": round(precision_score(y_test, y_pred_naive, zero_division=0), 4),
        "Recall": round(recall_score(y_test, y_pred_naive, zero_division=0), 4),
        "F1": round(f1_score(y_test, y_pred_naive, zero_division=0), 4),
        "ROC-AUC": 0.5, # Naive is hard label prediction, no probability
        "PR-AUC": round(y_test.sum() / len(y_test), 4) # Ratio of positive class
    }
    
    # --- Logistic Regression ---
    print("Training Logistic Regression...")
    lr = LogisticRegression(max_iter=1000, random_state=42)
    lr.fit(X_train, y_train)
    y_pred_lr = lr.predict(X_test)
    y_prob_lr = lr.predict_proba(X_test)[:, 1]
    results["Logistic Regression"] = {
        "Accuracy": round(accuracy_score(y_test, y_pred_lr), 4),
        "Precision": round(precision_score(y_test, y_pred_lr, zero_division=0), 4),
        "Recall": round(recall_score(y_test, y_pred_lr, zero_division=0), 4),
        "F1": round(f1_score(y_test, y_pred_lr, zero_division=0), 4),
        "ROC-AUC": round(roc_auc_score(y_test, y_prob_lr), 4),
        "PR-AUC": round(compute_pr_auc(y_test, y_prob_lr), 4)
    }
    
    # --- Random Forest ---
    print("Training Random Forest...")
    rf = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    rf.fit(X_train, y_train)
    y_pred_rf = rf.predict(X_test)
    y_prob_rf = rf.predict_proba(X_test)[:, 1]
    results["Random Forest"] = {
        "Accuracy": round(accuracy_score(y_test, y_pred_rf), 4),
        "Precision": round(precision_score(y_test, y_pred_rf, zero_division=0), 4),
        "Recall": round(recall_score(y_test, y_pred_rf, zero_division=0), 4),
        "F1": round(f1_score(y_test, y_pred_rf, zero_division=0), 4),
        "ROC-AUC": round(roc_auc_score(y_test, y_prob_rf), 4),
        "PR-AUC": round(compute_pr_auc(y_test, y_prob_rf), 4)
    }
    
    # --- LightGBM ---
    if HAS_LGB:
        print("Training LightGBM...")
        train_data = lgb.Dataset(X_train, label=y_train)
        params = {
            "objective": "binary",
            "metric": "auc",
            "verbosity": -1,
            "seed": 42,
            "max_depth": 6,
            "num_leaves": 31
        }
        gbm = lgb.train(params, train_data, num_boost_round=100)
        y_prob_lgb = gbm.predict(X_test)
        y_pred_lgb = (y_prob_lgb >= 0.5).astype(int)
        results["LightGBM"] = {
            "Accuracy": round(accuracy_score(y_test, y_pred_lgb), 4),
            "Precision": round(precision_score(y_test, y_pred_lgb, zero_division=0), 4),
            "Recall": round(recall_score(y_test, y_pred_lgb, zero_division=0), 4),
            "F1": round(f1_score(y_test, y_pred_lgb, zero_division=0), 4),
            "ROC-AUC": round(roc_auc_score(y_test, y_prob_lgb), 4),
            "PR-AUC": round(compute_pr_auc(y_test, y_prob_lgb), 4)
        }
    else:
        results["LightGBM"] = {"Accuracy": "N/A", "Precision": "N/A", "Recall": "N/A", "F1": "N/A", "ROC-AUC": "N/A", "PR-AUC": "N/A"}
        
    # --- XGBoost ---
    if HAS_XGB:
        print("Training XGBoost...")
        # Train simple model
        xgb_model = xgb.XGBClassifier(n_estimators=100, max_depth=6, random_state=42, eval_metric="logloss", n_jobs=-1)
        xgb_model.fit(X_train, y_train)
        y_pred_xgb = xgb_model.predict(X_test)
        y_prob_xgb = xgb_model.predict_proba(X_test)[:, 1]
        results["XGBoost"] = {
            "Accuracy": round(accuracy_score(y_test, y_pred_xgb), 4),
            "Precision": round(precision_score(y_test, y_pred_xgb, zero_division=0), 4),
            "Recall": round(recall_score(y_test, y_pred_xgb, zero_division=0), 4),
            "F1": round(f1_score(y_test, y_pred_xgb, zero_division=0), 4),
            "ROC-AUC": round(roc_auc_score(y_test, y_prob_xgb), 4),
            "PR-AUC": round(compute_pr_auc(y_test, y_prob_xgb), 4)
        }
    else:
        results["XGBoost"] = {"Accuracy": "N/A", "Precision": "N/A", "Recall": "N/A", "F1": "N/A", "ROC-AUC": "N/A", "PR-AUC": "N/A"}

    # Prepare detailed output report
    report = {
        "class_balances": balance_report,
        "evaluation_results": results
    }
    
    report_path = os.path.join(out_dir, "model_verification_results.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
        
    print(f"Verification complete. Saved results to {report_path}.")

if __name__ == "__main__":
    main()
