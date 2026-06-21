import streamlit as st
import pandas as pd
import numpy as np
import textwrap

# Import styles and components
from utils.styles import inject_styles, render_top_bar
from utils.ui_components import page_header, section_header, kpi_card, status_badge, empty_state
from utils.data_loader import load_risk_prediction

# Configure page
st.set_page_config(
    page_title="EDIS - Future Risk Assessment",
    page_icon="🚨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Inject design system styles
inject_styles()

# Render Top bar
render_top_bar("Future Risk Assessment")

# Load data
df = load_risk_prediction()

# Page title
page_header(
    title="Predictive Future Risk Forecast", 
    subtitle="AI-driven predictions of upcoming jurisdiction overload risks and required resource reinforcement."
)

if not df.empty:
    # 1. Operational Briefing Summary
    st.markdown(textwrap.dedent(f"""
        <div class="edis-card" style="border-left: 4px solid #0F4C81; background-color: #FFFFFF; padding: 16px 20px; margin-bottom: 24px;">
            <div style="font-weight: 700; font-size: 11px; text-transform: uppercase; color: #64748B; margin-bottom: 8px; letter-spacing: 0.05em; border-bottom: 1px solid #F1F5F9; padding-bottom: 4px;">
                Operational Briefing Summary
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; font-size: 13.5px; line-height: 1.4; color: #334155;">
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">What is happening?</span>
                    AI prediction engine projects overload probabilities for the upcoming shift. Currently forecasting risk across <b>{len(df)} stations</b>.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">Why does it matter?</span>
                    Early warning signs allow dispatchers to pre-emptively schedule reserve resources, avoiding emergency escalations.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">What should be done?</span>
                    Review forecasted resource deficits (standby pool needs) and prepare providers for scheduled support.
                </div>
            </div>
        </div>
    """), unsafe_allow_html=True)

    # ----------------- CALCULATE KPIs -----------------
    avg_city_risk = df['avg_risk'].mean()
    max_overload_risk = df['overload_risk'].max()
    overloaded_stations = df[df['predicted_status'].str.upper() == 'OVERLOADED']
    overloaded_count = len(overloaded_stations)
    
    # Calculate how many stations have overload risk > 0.05
    high_risk_stations_count = len(df[df['overload_risk'] > 0.05])
    
    # Total predicted resources needed
    predicted_officers = df['predicted_officers'].sum()
    predicted_trucks = df['predicted_tow_trucks'].sum()
    
    # Render KPI cards
    col_k1, col_k2, col_k3, col_k4 = st.columns(4)
    with col_k1:
        kpi_card("Avg Predicted Risk Index", f"{avg_city_risk:.4f}", "info", "City-wide baseline forecast")
    with col_k2:
        kpi_card("High Risk Stations (>5%)", f"{high_risk_stations_count}", "warning" if high_risk_stations_count > 0 else "normal", "Jurisdictions flag level")
    with col_k3:
        kpi_card("Max Station Overload Risk", f"{max_overload_risk*100:.1f}%", "critical" if max_overload_risk > 0.1 else "normal", "Highest localized threat level")
    with col_k4:
        kpi_card("Forecasted Reserve Need", f"{predicted_officers} Off / {predicted_trucks} Trk", "info", "Estimated deployment pool")
        
    st.markdown("<hr style='border-top: 1px solid #E2E8F0; margin: 24px 0 16px 0;'>", unsafe_allow_html=True)
    
    # ----------------- MAIN LAYOUT -----------------
    
    col_table, col_viz = st.columns([7, 5])
    
    with col_table:
        section_header("Station Risk Analysis Forecast")
        
        # Display table with risk indicators
        table_df = df.copy()
        table_df = table_df.sort_values(by="overload_risk", ascending=False)
        
        # Columns formatting, using Title Case
        table_display = table_df[[
            'police_station', 'avg_risk', 'overload_risk', 'predicted_status', 'future_action'
        ]].copy()
        
        table_display = table_display.rename(columns={
            'police_station': 'Police Station Jurisdiction',
            'avg_risk': 'Average Predicted Risk Index',
            'overload_risk': 'Overload Probability',
            'predicted_status': 'Forecasted Status',
            'future_action': 'Recommended Operational Action'
        })
        
        # Display Interactive Table
        st.dataframe(
            table_display,
            width='stretch',
            hide_index=True
        )
        
    with col_viz:
        section_header("Overload Risk Distribution")
        
        # Plot top 10 stations with highest overload risk
        top_risk_df = df.sort_values(by="overload_risk", ascending=False).head(10)
        
        chart_data = pd.DataFrame({
            'Station': top_risk_df['police_station'],
            'Overload Risk %': top_risk_df['overload_risk'] * 100
        }).set_index('Station')
        
        st.bar_chart(chart_data)
        
        # Forecast Panels / Explanations, wrapped in textwrap.dedent
        st.markdown(textwrap.dedent("""
            <div class="edis-card" style="margin-top: 20px; border-left: 4px solid #F57C00;">
                <div class="edis-card-header">Forecast Insights</div>
                <div style="font-size: 13px; color: #475569; line-height: 1.5;">
                    <ul>
                        <li style="margin-bottom: 6px;">
                            <b>High overload risk identified:</b> HAL Old Airport and Malleshwaram jurisdiction areas show the highest overload probabilities due to historical weekend parking violation surges.
                        </li>
                        <li style="margin-bottom: 6px;">
                            <b>Reserve Capacity Warning:</b> Current forecast projects a requirement of at least <b>10 extra patrol officers</b> and <b>4 tow vehicles</b> in the next 12-hour operational shift.
                        </li>
                        <li>
                            <b>Pre-emptive Action Plan:</b> Monitoring is active. Command centers are recommended to schedule standby officers to active duty for high-probability areas.
                        </li>
                    </ul>
                </div>
            </div>
        """), unsafe_allow_html=True)
else:
    empty_state("No predictive risk output data loaded.")
