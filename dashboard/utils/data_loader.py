import pandas as pd
import streamlit as st
import os

# Get base path (workspace root)
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

@st.cache_data
def load_hotspots():
    path = os.path.join(BASE_DIR, "data", "processed", "intelligence_output.csv")
    if os.path.exists(path):
        df = pd.read_csv(path)
        # Ensure correct column naming and fill NaNs
        df['police_station'] = df['police_station'].fillna('No Police Station')
        df['priority'] = df['priority'].fillna('P4')
        return df
    return pd.DataFrame()

@st.cache_data
def load_stations():
    path = os.path.join(BASE_DIR, "data", "processed", "station_inventory.csv")
    if os.path.exists(path):
        df = pd.read_csv(path)
        # Clean columns and handle nulls
        df['status'] = df['status'].fillna('Healthy')
        return df
    return pd.DataFrame()

@st.cache_data
def load_allocation_plan():
    path = os.path.join(BASE_DIR, "data", "processed", "allocation_plan.csv")
    if os.path.exists(path):
        df = pd.read_csv(path)
        df['backup_station'] = df['backup_station'].fillna('No Police Station')
        return df
    return pd.DataFrame()

@st.cache_data
def load_risk_prediction():
    path = os.path.join(BASE_DIR, "data", "processed", "risk_prediction_output.csv")
    if os.path.exists(path):
        df = pd.read_csv(path)
        df['predicted_status'] = df['predicted_status'].fillna('HEALTHY')
        return df
    return pd.DataFrame()

@st.cache_data
def load_optimized_deployment():
    path = os.path.join(BASE_DIR, "data", "processed", "optimized_deployment_plan.csv")
    if os.path.exists(path):
        df = pd.read_csv(path)
        df['police_station'] = df['police_station'].fillna('No Police Station')
        return df
    return pd.DataFrame()
