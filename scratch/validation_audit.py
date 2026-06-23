import os
import json
import pickle
import pandas as pd
import numpy as np
from datetime import datetime

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, precision_recall_curve, auc
import sys
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(os.path.join(BASE_DIR, "src"))

from forecasting_pipeline import ForecastingPipeline

def compute_pr_auc(y_true, y_scores):
    precision, recall, _ = precision_recall_curve(y_true, y_scores)
    return auc(recall, precision)

def train_and_eval(dataset, threshold, features_cols):
    # Construct target
    dataset = dataset.copy()
    dataset["target"] = (dataset["next_violations"] >= threshold).astype(int)
    
    split_idx = int(len(dataset) * 0.8)
    train_df = dataset.iloc[:split_idx]
    test_df = dataset.iloc[split_idx:]
    
    X_train, y_train = train_df[features_cols], train_df["target"]
    X_test, y_test = test_df[features_cols], test_df["target"]
    
    model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)
    
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]
    
    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    roc_auc = roc_auc_score(y_test, y_prob)
    pr_auc = compute_pr_auc(y_test, y_prob)
    
    return {
        "model": model,
        "metrics": {
            "Accuracy": round(float(acc), 4),
            "Precision": round(float(prec), 4),
            "Recall": round(float(rec), 4),
            "F1": round(float(f1), 4),
            "ROC-AUC": round(float(roc_auc), 4),
            "PR-AUC": round(float(pr_auc), 4)
        },
        "y_prob": y_prob,
        "y_test": y_test,
        "test_df": test_df
    }

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    reports_dir = os.path.join(base_dir, "reports")
    os.makedirs(reports_dir, exist_ok=True)
    
    print("Loading pipeline and dataset...")
    # Use default pipeline builder to get binned data
    pipeline = ForecastingPipeline(target_threshold=5)
    dataset = pipeline.build_dataset()
    
    features_cols = [
        "window_id", "day_of_week", "month", "is_weekend",
        "lag_1_window", "lag_2_window", "lag_3_window",
        "lag_1_day", "lag_2_day", "lag_1_week",
        "rolling_avg_3_windows", "rolling_avg_1_day", "rolling_avg_1_week",
        "hotspot_code", "station_code"
    ]
    
    dataset = dataset.sort_values(by="date_parsed").reset_index(drop=True)
    
    # 1. Evaluate sensitivity for thresholds 3, 5, 10
    print("Evaluating threshold sensitivity...")
    res_3 = train_and_eval(dataset, 3, features_cols)
    res_5 = train_and_eval(dataset, 5, features_cols)
    res_10 = train_and_eval(dataset, 10, features_cols)
    
    sensitivity_table = {
        ">=3 violations": res_3["metrics"],
        ">=5 violations": res_5["metrics"],
        ">=10 violations": res_10["metrics"]
    }
    
    # We focus the rest of the audit on the target model threshold >=5
    y_prob = res_5["y_prob"]
    y_test = res_5["y_test"]
    test_df = res_5["test_df"].copy()
    test_df["predicted_probability"] = y_prob
    test_df["actual_violations"] = test_df["next_violations"]
    test_df["predicted_label"] = (y_prob >= 0.5).astype(int)
    test_df["correct"] = (test_df["predicted_label"] == y_test).astype(bool)
    
    # --- PART 1: Probability Distribution Statistics ---
    probs = test_df["predicted_probability"].values
    percentiles = {
        "min": round(float(np.min(probs)), 5),
        "mean": round(float(np.mean(probs)), 5),
        "median": round(float(np.median(probs)), 5),
        "p75": round(float(np.percentile(probs, 75)), 5),
        "p90": round(float(np.percentile(probs, 90)), 5),
        "p95": round(float(np.percentile(probs, 95)), 5),
        "p99": round(float(np.percentile(probs, 99)), 5),
        "max": round(float(np.max(probs)), 5)
    }
    
    # --- PART 2: Top 50 highest-probability hotspot forecasts ---
    top_50_df = test_df.sort_values(by="predicted_probability", ascending=False).head(50)
    top_50_list = []
    for _, r in top_50_df.iterrows():
        top_50_list.append({
            "hotspot": r["hotspot_id"],
            "police_station": r["police_station"],
            "probability": round(float(r["predicted_probability"]), 4),
            "actual_next_window_violations": int(r["actual_violations"]),
            "prediction_correctness": bool(r["correct"])
        })
        
    # --- PART 4: Calibration Audit ---
    bins = [0, 0.05, 0.10, 0.20, 0.40, 0.60, 0.80, 1.00]
    bin_labels = ["0-5%", "5-10%", "10-20%", "20-40%", "40-60%", "60-80%", "80-100%"]
    
    test_df["prob_bin"] = pd.cut(test_df["predicted_probability"], bins=bins, labels=bin_labels, include_lowest=True)
    calibration_report = []
    
    for label in bin_labels:
        bin_subset = test_df[test_df["prob_bin"] == label]
        total_in_bin = len(bin_subset)
        if total_in_bin > 0:
            positives = int(bin_subset["target"].sum())
            actual_pos_rate = round(float(positives / total_in_bin), 4)
        else:
            actual_pos_rate = 0.0
        calibration_report.append({
            "range": label,
            "sample_count": total_in_bin,
            "actual_positive_rate": actual_pos_rate
        })
        
    audit_results = {
        "probability_distribution": percentiles,
        "calibration_audit": calibration_report,
        "threshold_sensitivity": sensitivity_table,
        "top_50_forecasts": top_50_list
    }
    
    report_path = os.path.join(reports_dir, "validation_audit_results.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(audit_results, f, indent=2)
        
    print(f"Audit completed successfully. Results saved to {report_path}.")

if __name__ == "__main__":
    main()
