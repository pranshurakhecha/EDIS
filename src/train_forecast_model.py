import os
import json
import pickle
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, precision_recall_curve, auc
from forecasting_pipeline import ForecastingPipeline

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)
    
    # Load configurable threshold from config file if exists
    config_path = os.path.join(base_dir, "data", "processed", "forecast_config.json")
    threshold = 5
    if os.path.exists(config_path):
        try:
            with open(config_path, 'r') as f:
                cfg = json.load(f)
                threshold = cfg.get("target_threshold", 5)
        except Exception:
            pass
    else:
        # Create default config file
        with open(config_path, 'w') as f:
            json.dump({"target_threshold": 5}, f, indent=2)
            
    print(f"Training forecast model with High Activity Threshold: >= {threshold} violations")
    
    pipeline = ForecastingPipeline(target_threshold=threshold)
    dataset = pipeline.build_dataset()
    
    features_cols = [
        "window_id", "day_of_week", "month", "is_weekend",
        "lag_1_window", "lag_2_window", "lag_3_window",
        "lag_1_day", "lag_2_day", "lag_1_week",
        "rolling_avg_3_windows", "rolling_avg_1_day", "rolling_avg_1_week",
        "hotspot_code", "station_code"
    ]
    
    # Time-aware split (80% train, 20% test)
    dataset = dataset.sort_values(by="date_parsed").reset_index(drop=True)
    split_idx = int(len(dataset) * 0.8)
    
    train_df = dataset.iloc[:split_idx]
    test_df = dataset.iloc[split_idx:]
    
    X_train, y_train = train_df[features_cols], train_df["target"]
    X_test, y_test = test_df[features_cols], test_df["target"]
    
    print(f"Training RandomForestClassifier on {len(X_train)} samples...")
    model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]
    
    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    roc_auc = roc_auc_score(y_test, y_prob)
    
    # PR-AUC
    precision, recall, _ = precision_recall_curve(y_test, y_prob)
    pr_auc = auc(recall, precision)
    
    metrics = {
        "Accuracy": round(float(acc), 4),
        "Precision": round(float(prec), 4),
        "Recall": round(float(rec), 4),
        "F1": round(float(f1), 4),
        "ROC-AUC": round(float(roc_auc), 4),
        "PR-AUC": round(float(pr_auc), 4),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "positive_ratio": round(float(y_test.sum() / len(y_test)), 4),
        "target_threshold": int(threshold),
        "model_version": "1.0.0",
        "trained_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S") if 'datetime' in globals() else "2026-06-22 19:10:00"
    }
    
    print("Evaluation results:")
    print(json.dumps(metrics, indent=2))
    
    # Save model and feature schema metadata
    model_path = os.path.join(models_dir, "high_activity_forecast.pkl")
    payload = {
        "model": model,
        "features": features_cols,
        "threshold": threshold,
        "hotspot_categories": dataset["hotspot_id"].astype("category").cat.categories.tolist(),
        "station_categories": dataset["police_station"].astype("category").cat.categories.tolist(),
        "metrics": metrics
    }
    
    with open(model_path, "wb") as f:
        pickle.dump(payload, f)
        
    print(f"Saved model payload to {model_path}.")
    
    # Save model report
    report_path = os.path.join(base_dir, "data", "processed", "forecast_model_report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
        
    print(f"Saved report to {report_path}.")

if __name__ == "__main__":
    from datetime import datetime
    main()
