import streamlit as st
import pandas as pd
import numpy as np
import datetime
import textwrap
import os

# Ensure the current working directory is set to 'dashboard' so that relative paths inside src/ (like ../models/) resolve correctly.
if os.path.basename(os.getcwd()) != "dashboard" and os.path.exists("dashboard"):
    os.chdir("dashboard")

# Import styles and components
from utils.styles import inject_styles, render_top_bar
from utils.ui_components import page_header, section_header, kpi_card, status_badge, priority_badge, empty_state, render_pydeck_map
from utils.data_loader import load_hotspots, load_stations, load_allocation_plan

# Configure page
st.set_page_config(
    page_title="EDIS - Command Center",
    page_icon="🚨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Inject design system styles
inject_styles()

# Render Top bar
render_top_bar("Command Center")

# Load data
hotspots_df = load_hotspots()
stations_df = load_stations()
allocation_df = load_allocation_plan()

# Compute summary stats
if not hotspots_df.empty and not stations_df.empty:
    active_hotspots_count = len(hotspots_df[hotspots_df['priority'].isin(['P1', 'P2', 'P3'])])
    total_hotspots_count = len(hotspots_df)
    critical_hotspots_count = len(hotspots_df[hotspots_df['priority'] == 'P1'])
    stations_under_pressure = len(stations_df[stations_df['demand_pressure'] > 0.75])
    total_stations = len(stations_df)
    avg_intel_score = hotspots_df['intelligence_score'].mean()
else:
    active_hotspots_count = 0
    total_hotspots_count = 0
    critical_hotspots_count = 0
    stations_under_pressure = 0
    total_stations = 0
    avg_intel_score = 0.0

# ----------------- LAYOUT -----------------

# Page description
page_header(
    title="City Operational Intelligence Briefing", 
    subtitle="Strategic summary of city-wide traffic enforcement load, critical hotspots, and mutual aid routing."
)

# 1. City Operational Briefing (Answering: What is happening? Why does it matter? What should be done?)
st.markdown(textwrap.dedent(f"""
    <div class="edis-card" style="border-left: 4px solid #0F4C81; background-color: #FFFFFF; padding: 22px; margin-bottom: 24px;">
        <div style="font-weight: 700; font-size: 13px; text-transform: uppercase; color: #64748B; margin-bottom: 12px; letter-spacing: 0.05em; border-bottom: 1px solid #F1F5F9; padding-bottom: 8px;">
            Operational Command Briefing
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
            <div>
                <div style="font-size: 11px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.03em;">Current Situation</div>
                <p style="font-size: 14.5px; color: #0F172A; line-height: 1.5; margin: 4px 0 12px 0;">
                    City operations are currently in a <b>Stable Patrol State</b>. General monitoring indicates a total of 
                    <b>{active_hotspots_count} active enforcement zones</b> under surveillance, out of {total_hotspots_count:,} total zones.
                </p>
                <div style="font-size: 11px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.03em;">Critical Concerns</div>
                <p style="font-size: 14.5px; color: #C62828; line-height: 1.5; margin: 4px 0 0 0; font-weight: 500;">
                    ⚠️ <b>{critical_hotspots_count} Critical Hotspots (P1)</b> require immediate dispatch. 
                    <b>{stations_under_pressure} of {total_stations} Police Stations</b> report capacity overloading.
                </p>
            </div>
            <div>
                <div style="font-size: 11px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.03em;">Recommended Attention Areas</div>
                <p style="font-size: 14.5px; color: #0F172A; line-height: 1.5; margin: 4px 0 12px 0;">
                    Enforcement dispatches should prioritize tow vehicle deployment at P1 zones. Mutual aid routing contracts must remain active for overloaded jurisdictions.
                </p>
                <div style="font-size: 11px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.03em;">Operational Readiness</div>
                <p style="font-size: 14.5px; color: #2E7D32; line-height: 1.5; margin: 4px 0 0 0; font-weight: 500;">
                    🟢 Dynamic resource routing is actively shifting field force personnel to maintain coverage. City-wide operational index is stable.
                </p>
            </div>
        </div>
    </div>
"""), unsafe_allow_html=True)

# 2. Critical Operational Alerts
if not allocation_df.empty:
    escalations = allocation_df[allocation_df['status'] == 'ESCALATION_REQUIRED']
    if not escalations.empty:
        alert_rows = ""
        for _, row in escalations.iterrows():
            alert_rows += (
                f'<div style="background-color: #FFEBEE; border: 1px solid #FFCDD2; border-left: 4px solid #C62828; border-radius: 4px; padding: 10px 14px; margin-bottom: 8px; font-size: 13px; display: flex; justify-content: space-between; align-items: center;">'
                f'<div>'
                f'<span style="font-weight: 700; color: #C62828;">CRITICAL OVERLOAD:</span> '
                f'<b>{row["overloaded_station"]}</b> requires <b>{row["required_officers"]} Officers</b> / <b>{row["required_trucks"]} Tows</b>. Local backups exhausted.'
                f'</div>'
                f'<span class="badge badge-critical" style="font-weight: 700;">ESCALATION REQUIRED</span>'
                f'</div>'
            )
        
        st.markdown(textwrap.dedent(f"""
            <div style="margin-bottom: 20px;">
                <div style="font-size: 12px; font-weight: 700; color: #C62828; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">
                    ⚠️ Critical Operational Alerts
                </div>
                {alert_rows}
            </div>
        """), unsafe_allow_html=True)

# 3. Key Operational Metrics
col1, col2, col3, col4 = st.columns(4)

with col1:
    kpi_card(
        title="Active Hotspots",
        value=f"{active_hotspots_count:,}",
        status_type="warning" if active_hotspots_count > 150 else "normal",
        subtext=f"Total monitored: {total_hotspots_count:,}"
    )

with col2:
    kpi_card(
        title="Critical Hotspots (P1)",
        value=f"{critical_hotspots_count:,}",
        status_type="critical" if critical_hotspots_count > 5 else "normal",
        subtext="Immediate response active"
    )

with col3:
    kpi_card(
        title="Overloaded Jurisdictions",
        value=f"{stations_under_pressure} / {total_stations}",
        status_type="critical" if stations_under_pressure > 3 else "warning",
        subtext="Demand pressure > 0.75"
    )

with col4:
    kpi_card(
        title="City Intelligence Score",
        value=f"{avg_intel_score:.4f}",
        status_type="info",
        subtext="Normalized city-wide index"
    )

# 4. Geographic Situation Awareness & 5. Recent Intelligence Findings
col_left, col_right = st.columns([7, 5])

with col_left:
    section_header("Geographic Situation Awareness")
    if not hotspots_df.empty:
        # Render high-fidelity Pydeck map with logarithmic scaling (max height 380px)
        render_pydeck_map(hotspots_df, height=360)
    else:
        empty_state("No coordinate data to map.")

with col_right:
    section_header("Recent Intelligence Findings")
    if not hotspots_df.empty:
        # Get top hotspots by intelligence score to represent logs
        findings = hotspots_df.sort_values(by='intelligence_score', ascending=False).head(5)
        
        feed_html = ""
        now = datetime.datetime.now()
        
        for idx, row in findings.reset_index().iterrows():
            time_offset = idx * 15 % 60
            finding_time = (now - datetime.timedelta(minutes=time_offset)).strftime("%H:%M")
            
            station = row['police_station']
            count = int(row['violation_count'])
            score = float(row['intelligence_score'])
            prio = row['priority']
            action = row['recommended_action']
            
            p_badge = priority_badge(prio)
            
            feed_html += (
                f'<div class="feed-item" style="border-left-color: {"#C62828" if prio == "P1" else "#F57C00" if prio == "P2" else "#ED6C02"};">'
                f'<div style="display: flex; justify-content: space-between; align-items: center;">'
                f'<span class="feed-item-time">{finding_time} &middot; {station} Sector</span>'
                f'{p_badge}'
                f'</div>'
                f'<div class="feed-item-title">{count} parking violations observed</div>'
                f'<div class="feed-item-desc">'
                f'Calculated intelligence rating: <b>{score:.4f}</b>. Command recommendation: <i>{action}</i>.'
                f'</div>'
                f'</div>'
            )
        st.markdown(feed_html, unsafe_allow_html=True)
    else:
        empty_state("No recent intelligence logs.")

# Lower section (Stations and allocations details)
st.markdown("<hr style='border-top: 1px solid #E2E8F0; margin: 24px 0 16px 0;'>", unsafe_allow_html=True)

col_bottom_1, col_bottom_2 = st.columns(2)

with col_bottom_1:
    section_header("Jurisdictions Under Pressure")
    if not stations_df.empty:
        # Display stations with high pressure
        pressed_stations = stations_df.sort_values(by='demand_pressure', ascending=False).head(5)
        
        # Cleaned table matching design rules, title cased
        table_rows = ""
        for _, row in pressed_stations.iterrows():
            status_text = "Overloaded" if row['demand_pressure'] > 0.75 else "Healthy"
            s_type = "critical" if status_text == "Overloaded" else "normal"
            badge = status_badge(status_text, s_type)
            
            table_rows += (
                f'<tr>'
                f'<td style="font-weight: 600;">{row["police_station"]}</td>'
                f'<td>{row["hotspot_count"]}</td>'
                f'<td>{row["avg_score"]:.4f}</td>'
                f'<td>{row["demand_pressure"]:.2f}</td>'
                f'<td>{badge}</td>'
                f'</tr>'
            )
            
        st.markdown(textwrap.dedent(f"""
            <table class="dataframe">
                <thead>
                    <tr>
                        <th>Police Station Jurisdiction</th>
                        <th>Hotspots Monitored</th>
                        <th>Average Score</th>
                        <th>Operational Load Index</th>
                        <th>Operational Status</th>
                    </tr>
                </thead>
                <tbody>
                    {table_rows}
                </tbody>
            </table>
        """), unsafe_allow_html=True)
    else:
        empty_state("No station load statistics available.")

with col_bottom_2:
    section_header("Active Mutual Aid Dispatches")
    if not allocation_df.empty:
        # Display active backup allocations
        active_allocations = allocation_df.head(5)
        
        # Cleaned table matching design rules, title cased
        table_rows = ""
        for _, row in active_allocations.iterrows():
            status_text = row['status']
            s_type = "normal" if status_text == "ALLOCATED" else "critical"
            badge = status_badge(status_text, s_type)
            
            backup = row['backup_station'] if pd.notna(row['backup_station']) and row['backup_station'] else "Headquarters Reserve"
            
            table_rows += (
                f'<tr>'
                f'<td style="font-weight: 600; color: #C62828;">{row["overloaded_station"]}</td>'
                f'<td style="font-weight: 600; color: #2E7D32;">{backup}</td>'
                f'<td>{row["distance"]:.3f}</td>'
                f'<td>{row["required_officers"]} Officers / {row["required_trucks"]} Trucks</td>'
                f'<td>{badge}</td>'
                f'</tr>'
            )
            
        st.markdown(textwrap.dedent(f"""
            <table class="dataframe">
                <thead>
                    <tr>
                        <th>Overloaded Jurisdiction</th>
                        <th>Assigned Support Provider</th>
                        <th>Distance Index</th>
                        <th>Routed Reinforcements</th>
                        <th>Mutual Aid Status</th>
                    </tr>
                </thead>
                <tbody>
                    {table_rows}
                </tbody>
            </table>
        """), unsafe_allow_html=True)
    else:
        empty_state("No active mutual aid routings.")
