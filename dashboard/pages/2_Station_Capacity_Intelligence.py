import streamlit as st
import pandas as pd
import numpy as np
import textwrap

# Import styles and components
from utils.styles import inject_styles, render_top_bar
from utils.ui_components import page_header, section_header, kpi_card, status_badge, empty_state
from utils.data_loader import load_stations

# Configure page
st.set_page_config(
    page_title="EDIS - Station Capacity Intelligence",
    page_icon="🚨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Inject design system styles
inject_styles()

# Render Top bar
render_top_bar("Station Capacity Intelligence")

# Load data
df = load_stations()

# Page title
page_header(
    title="Station Capacity Intelligence", 
    subtitle="Evaluate active officer/tow truck pools, baseline demand indexes, and operational capacity across jurisdictions."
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
                    Operational load monitoring evaluates station capability metrics. Current monitoring covers <b>{len(df)} distinct sectors</b>.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">Why does it matter?</span>
                    Stations with an <i>Operational Load Index > 0.75</i> are classified as Overloaded, indicating localized resource exhaustion.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">What should be done?</span>
                    Operators should monitor high-pressure sectors and initiate backup resource routing using the Station detail view.
                </div>
            </div>
        </div>
    """), unsafe_allow_html=True)

    # ----------------- CALCULATE KPIs -----------------
    total_stations = len(df)
    total_officers = df['officers'].sum()
    total_trucks = df['tow_trucks'].sum()
    pressed_stations = len(df[df['demand_pressure'] > 0.75])
    
    # Render KPI cards
    col_kpi1, col_kpi2, col_kpi3, col_kpi4 = st.columns(4)
    with col_kpi1:
        kpi_card("Stations Monitored", f"{total_stations}", "info", "Jurisdictions under review")
    with col_kpi2:
        kpi_card("Active Field Officers", f"{total_officers}", "normal", "Baseline deployment pool")
    with col_kpi3:
        kpi_card("Active Tow Vehicles", f"{total_trucks}", "normal", "Heavy enforcement assets")
    with col_kpi4:
        kpi_card("Stations Under Pressure", f"{pressed_stations}", "critical" if pressed_stations > 3 else "warning", "Demand pressure > 0.75")
        
    st.markdown("<hr style='border-top: 1px solid #E2E8F0; margin: 24px 0 16px 0;'>", unsafe_allow_html=True)
    
    # ----------------- MAIN LAYOUT -----------------
    
    # Sidebar selector for deep-dive
    st.sidebar.markdown("<h3 style='font-size: 13px; font-weight: 600; color: #475569; letter-spacing: 0.05em; text-transform: uppercase;'>Station Inspection</h3>", unsafe_allow_html=True)
    station_names = sorted(list(df['police_station'].unique()))
    selected_station_name = st.sidebar.selectbox("Select Station for Deep-Dive View", station_names)
    
    # Get details of selected station
    selected_station = df[df['police_station'] == selected_station_name].iloc[0]
    
    col_grid, col_detail = st.columns([7, 5])
    
    with col_grid:
        section_header("Jurisdiction Station Grid")
        
        # Display stations in grid layout (3 columns per row)
        grid_cols = st.columns(3)
        
        # Sort by demand pressure descending for prioritisation
        for idx, row in df.sort_values(by="demand_pressure", ascending=False).reset_index().iterrows():
            col_idx = idx % 3
            with grid_cols[col_idx]:
                status_text = "OVERLOADED" if row['demand_pressure'] > 0.75 else "HEALTHY"
                card_border = "#C62828" if status_text == "OVERLOADED" else "#2E7D32"
                bg_pill = "#FFEBEE" if status_text == "OVERLOADED" else "#E8F5E9"
                txt_pill = "#C62828" if status_text == "OVERLOADED" else "#2E7D32"
                
                # Card HTML showing capacity, resources, and load
                st.markdown(textwrap.dedent(f"""
                    <div style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-top: 4px solid {card_border}; border-radius: 6px; padding: 14px 16px; margin-bottom: 12px; min-height: 180px;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                            <h4 style="margin: 0; font-size: 14px; font-weight: 700; color: #0F172A;">{row['police_station']}</h4>
                            <span style="font-size: 10px; font-weight: 700; background-color: {bg_pill}; color: {txt_pill}; padding: 2px 6px; border-radius: 3px;">{status_text}</span>
                        </div>
                        
                        <div style="margin: 10px 0;">
                            <div style="font-size: 10.5px; color: #64748B; font-weight: 600; text-transform: uppercase;">Operational Load Index</div>
                            <div style="display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                                <div style="flex-grow: 1; background-color: #F1F5F9; height: 6px; border-radius: 3px;">
                                    <div style="background-color: {card_border}; width: {min(row['demand_pressure']*100, 100):.1f}%; height: 6px; border-radius: 3px;"></div>
                                </div>
                                <span style="font-size: 12px; font-weight: 700; color: #334155;">{row['demand_pressure']:.2f}</span>
                            </div>
                        </div>
                        
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; border-top: 1px solid #F1F5F9; padding-top: 8px; margin-top: 10px;">
                            <div>
                                <span style="color: #64748B;">Staff Pool:</span><br>
                                <span style="font-weight: 600; color: #334155;">{row['officers']} Officers</span>
                            </div>
                            <div>
                                <span style="color: #64748B;">Tow Pool:</span><br>
                                <span style="font-weight: 600; color: #334155;">{row['tow_trucks']} Trucks</span>
                            </div>
                            <div style="grid-column: span 2; margin-top: 4px;">
                                <span style="color: #64748B;">Active Hotspots:</span>
                                <span style="font-weight: 600; color: #334155; float: right;">{row['hotspot_count']} zones</span>
                            </div>
                        </div>
                    </div>
                """), unsafe_allow_html=True)
                
    with col_detail:
        section_header(f"Deep-Dive: {selected_station_name} View")
        
        status_text = "OVERLOAD CAPACITY LIMIT" if selected_station['demand_pressure'] > 0.75 else "NORMAL WORKING LIMIT"
        s_type = "critical" if selected_station['demand_pressure'] > 0.75 else "normal"
        
        st.markdown(textwrap.dedent(f"""
            <div class="detail-drawer" style="border-left: 2px solid #0F4C81; height: auto; padding: 16px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
                    <div>
                        <h3 style="margin: 0; font-size: 18px; font-weight: 700; color: #0F172A;">{selected_station_name} Station</h3>
                        <p style="margin: 4px 0 0 0; font-size: 12px; color: #64748B;">Centroid: {selected_station['centroid_lat']:.4f}, {selected_station['centroid_lon']:.4f}</p>
                    </div>
                    {status_badge(status_text, s_type)}
                </div>
                
                <hr style="border-top: 1px solid #E2E8F0; margin: 14px 0;">
                
                <div class="subsection-title">Operational Load Metrics</div>
                <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
                    <tr style="border-bottom: 1px solid #F1F5F9;">
                        <td style="padding: 8px 0; color: #64748B;">Active Hotspots</td>
                        <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{selected_station['hotspot_count']}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #F1F5F9;">
                        <td style="padding: 8px 0; color: #64748B;">Average Hotspot Score</td>
                        <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{selected_station['avg_score']:.4f}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #F1F5F9;">
                        <td style="padding: 8px 0; color: #64748B;">Maximum Hotspot Score</td>
                        <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{selected_station['max_score']:.4f}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #F1F5F9;">
                        <td style="padding: 8px 0; color: #64748B;">Total Capacity Limit Index</td>
                        <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{selected_station['capacity_score']}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #F1F5F9;">
                        <td style="padding: 8px 0; color: #64748B;">Demand Pressure Index</td>
                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: {'#C62828' if selected_station['demand_pressure'] > 0.75 else '#2E7D32'};">{selected_station['demand_pressure']:.4f}</td>
                    </tr>
                </table>
                
                <div class="subsection-title">Resource Inventory</div>
                <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
                    <tr style="border-bottom: 1px solid #F1F5F9; background-color: #F8FAFC;">
                        <th style="padding: 6px 8px; text-align: left; color: #475569;">Resource Type</th>
                        <th style="padding: 6px 8px; text-align: right; color: #475569;">Total Pool</th>
                        <th style="padding: 6px 8px; text-align: right; color: #475569;">Spare Buffer</th>
                        <th style="padding: 6px 8px; text-align: right; color: #475569;">Reinforcements Needed</th>
                    </tr>
                    <tr style="border-bottom: 1px solid #F1F5F9;">
                        <td style="padding: 8px; color: #0F172A; font-weight: 500;">Officers</td>
                        <td style="padding: 8px; text-align: right; font-weight: 600; color: #0F172A;">{selected_station['officers']}</td>
                        <td style="padding: 8px; text-align: right; font-weight: 600; color: #2E7D32;">{selected_station['spare_officers']}</td>
                        <td style="padding: 8px; text-align: right; font-weight: 600; color: #C62828;">{selected_station['required_officers']}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #F1F5F9;">
                        <td style="padding: 8px; color: #0F172A; font-weight: 500;">Tow Vehicles</td>
                        <td style="padding: 8px; text-align: right; font-weight: 600; color: #0F172A;">{selected_station['tow_trucks']}</td>
                        <td style="padding: 8px; text-align: right; font-weight: 600; color: #2E7D32;">{selected_station['spare_trucks']}</td>
                        <td style="padding: 8px; text-align: right; font-weight: 600; color: #C62828;">{selected_station['required_trucks']}</td>
                    </tr>
                </table>
                
                <div class="subsection-title">Dispatch Actions & Support Plan</div>
                <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 4px; padding: 12px; font-size: 13px; line-height: 1.5; color: #334155;">
                    {f"⚠️ <b>Critical Station Overload:</b> Backup required. Dispatch <b>{selected_station['required_officers']} officers</b> and <b>{selected_station['required_trucks']} tow trucks</b> from adjacent jurisdictions." if selected_station['demand_pressure'] > 0.75 else f"🟢 <b>Stable Station State:</b> Capacity limits healthy. Operating with a buffer of <b>{selected_station['spare_officers']} spare officers</b> and <b>{selected_station['spare_trucks']} spare tow trucks</b>."}
                </div>
            </div>
        """), unsafe_allow_html=True)
        
        # Centroid Map
        single_map_df = pd.DataFrame([{'lat': selected_station['centroid_lat'], 'lon': selected_station['centroid_lon']}])
        st.map(single_map_df, zoom=12)
else:
    empty_state("No station inventory statistics loaded.")
