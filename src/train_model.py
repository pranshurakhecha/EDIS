import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# =====================================================
# LOAD DATA
# =====================================================

zones = pd.read_csv("../data/processed/intelligence_output.csv")

print(f"Rows Loaded: {len(zones)}")

# =====================================================
# FEATURES
# =====================================================

FEATURES = [
    "violation_count",
    "vehicle_diversity",
    "violation_diversity",
    "station_load",
]

TARGET = "impact_score"

X = zones[FEATURES]
y = zones[TARGET]

print("\nFeatures:")
print(FEATURES)

print("\nTarget:")
print(TARGET)

# =====================================================
# TRAIN TEST SPLIT
# =====================================================

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, random_state=42
)

print("\nTraining Rows:", len(X_train))
print("Testing Rows:", len(X_test))

# =====================================================
# MODEL
# =====================================================

model = RandomForestRegressor(
    n_estimators=300, max_depth=12, random_state=42, n_jobs=-1
)

print("\nTraining Model...")

model.fit(X_train, y_train)

# =====================================================
# PREDICTIONS
# =====================================================

predictions = model.predict(X_test)

# =====================================================
# EVALUATION
# =====================================================

mae = mean_absolute_error(y_test, predictions)

rmse = np.sqrt(mean_squared_error(y_test, predictions))

r2 = r2_score(y_test, predictions)

print("\n==============================")
print("MODEL PERFORMANCE")
print("==============================")

print("MAE :", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R²  :", round(r2, 4))

# =====================================================
# FEATURE IMPORTANCE
# =====================================================

importance = pd.DataFrame(
    {"feature": FEATURES, "importance": model.feature_importances_}
)

importance = importance.sort_values("importance", ascending=False)

print("\n==============================")
print("FEATURE IMPORTANCE")
print("==============================")

print(importance)

# =====================================================
# SAVE MODEL
# =====================================================

joblib.dump(model, "../models/congestion_impact_model.pkl")

print("\nModel Saved -> models/congestion_impact_model.pkl")
