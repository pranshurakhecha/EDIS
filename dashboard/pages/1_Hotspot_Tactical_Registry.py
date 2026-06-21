import streamlit as st
import pandas as pd
import numpy as np
import textwrap

# Import styles and components
from utils.styles import inject_styles, render_top_bar
from utils.ui_components import page_header, section_header, kpi_card, status_badge, priority_badge, empty_state
from utils.data_loader import load_hotspots

# Configure page
st.set_page_config(
    page_title="EDIS - Hotspot Tactical Registry",
    page_icon="🚨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Inject design system styles
inject_styles()

# Render Top bar
render_top_bar("Hotspot Tactical Registry")

# Load data
df = load_hotspots()

# Page title
page_header(
    title="Hotspot Tactical Registry", 
    subtitle="Registry of geographical parking violation hotspots and computed dispatch actions."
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
                    The registry monitors coordinates where parking infractions are concentrated. Currently tracking <b>{len(df):,} unique zones</b>.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">Why does it matter?</span>
                    Local congestion is quantified via the <i>Congestion Impact Index</i> and prioritized using the <i>Intelligence Rating</i> to guide EOC dispatches.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">What should be done?</span>
                    Operators should select high-priority rows to load tactical intervention plans and routing commands.
                </div>
            </div>
        </div>
    """), unsafe_allow_html=True)

    # Sidebar Filters
    st.sidebar.markdown("<h3 style='font-size: 13px; font-weight: 600; color: #475569; letter-spacing: 0.05em; text-transform: uppercase;'>Operational Filters</h3>", unsafe_allow_html=True)
    
    # Priority Filter
    priorities = ["All", "P1 (Critical)", "P2 (High)", "P3 (Medium)", "P4 (Low)"]
    selected_prio_label = st.sidebar.selectbox("Filter by Priority Rating", priorities)
    
    # Jurisdiction Filter
    stations = ["All"] + sorted(list(df['police_station'].unique()))
    selected_station = st.sidebar.selectbox("Jurisdiction Area", stations)
    
    # Search Input
    search_query = st.sidebar.text_input("Search by Station/Action", "")
    
    # Recommended Action Filter
    actions = ["All"] + sorted(list(df['recommended_action'].dropna().unique()))
    selected_action = st.sidebar.selectbox("Filter by Intervention Plan", actions)
    
    # Apply Filters
    filtered_df = df.copy()
    
    if selected_prio_label != "All":
        prio_code = selected_prio_label.split(" ")[0]
        filtered_df = filtered_df[filtered_df['priority'] == prio_code]
        
    if selected_station != "All":
        filtered_df = filtered_df[filtered_df['police_station'] == selected_station]
        
    if selected_action != "All":
        filtered_df = filtered_df[filtered_df['recommended_action'] == selected_action]
        
    if search_query:
        filtered_df = filtered_df[
            filtered_df['police_station'].str.contains(search_query, case=False, na=False) |
            filtered_df['recommended_action'].str.contains(search_query, case=False, na=False)
        ]
        
    # Sort option
    sort_by = st.sidebar.selectbox("Sort by Metrics", ["Intelligence Score (Descending)", "Violation Count (Descending)", "Impact Score (Descending)"])
    if sort_by == "Intelligence Score (Descending)":
        filtered_df = filtered_df.sort_values(by="intelligence_score", ascending=False)
    elif sort_by == "Violation Count (Descending)":
        filtered_df = filtered_df.sort_values(by="violation_count", ascending=False)
    elif sort_by == "Impact Score (Descending)":
        filtered_df = filtered_df.sort_values(by="impact_score", ascending=False)

    # ----------------- MAIN LAYOUT -----------------
    
    # Split view: Main table and Detail drawer
    col_table, col_detail = st.columns([7, 5])
    
    with col_table:
        section_header(f"Enforcement Hotspots ({len(filtered_df):,} zones matching filters)")
        
        # Display simplified columns for readability in table
        display_cols = [
            'lat_round', 'lon_round', 'police_station', 'violation_count', 
            'impact_score', 'intelligence_score', 'priority', 'recommended_action'
        ]
        
        # Format table data
        table_df = filtered_df[display_cols].copy()
        table_df = table_df.rename(columns={
            'lat_round': 'Latitude',
            'lon_round': 'Longitude',
            'police_station': 'Jurisdiction',
            'violation_count': 'Active Violations',
            'impact_score': 'Congestion Impact Index',
            'intelligence_score': 'Intelligence Rating',
            'priority': 'Priority Rating',
            'recommended_action': 'Recommended Intervention'
        })
        
        # Render Interactive dataframe with selection enabled
        select_event = st.dataframe(
            table_df, 
            width='stretch', 
            hide_index=True,
            on_select="rerun",
            selection_mode="single-row"
        )
        
        st.markdown("<small style='color: #64748B;'>Select a row in the table to load detailed hotspot intelligence and action plans.</small>", unsafe_allow_html=True)
        
    with col_detail:
        section_header("Hotspot Detail Drawer")
        
        # Check if a row is selected
        selected_row_idx = None
        if select_event and 'selection' in select_event and select_event['selection']['rows']:
            selected_row_idx = select_event['selection']['rows'][0]
            
        if selected_row_idx is not None and selected_row_idx < len(filtered_df):
            # Fetch the selected record
            selected_record = filtered_df.iloc[selected_row_idx]
            
            prio = selected_record['priority']
            station = selected_record['police_station']
            lat = selected_record['lat_round']
            lon = selected_record['lon_round']
            violations = int(selected_record['violation_count'])
            impact = float(selected_record['impact_score'])
            intel = float(selected_record['intelligence_score'])
            action = selected_record['recommended_action']
            resource = selected_record['recommended_resource']
            freq = selected_record['review_frequency']
            
            # Status colors
            status_map = {'P1': 'critical', 'P2': 'warning', 'P3': 'monitor', 'P4': 'normal'}
            status_type = status_map.get(prio, 'info')
            
            # Drawer container, wrapped in textwrap.dedent to avoid markdown code block rendering
            st.markdown(textwrap.dedent(f"""
                <div class="detail-drawer">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
                        <div>
                            <h3 style="margin: 0; font-size: 18px; font-weight: 700; color: #0F172A;">Enforcement Zone Coordinates: {lat}, {lon}</h3>
                            <p style="margin: 4px 0 0 0; font-size: 12.5px; color: #64748B;">Jurisdiction Area: {station} Sector</p>
                        </div>
                        {status_badge(f"Priority {prio}", status_type)}
                    </div>
                    
                    <hr style="border-top: 1px solid #E2E8F0; margin: 16px 0;">
                    
                    <div class="subsection-title">Operational Intelligence Metrics</div>
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
                        <tr style="border-bottom: 1px solid #F1F5F9;">
                            <td style="padding: 8px 0; color: #64748B;">Intelligence Rating</td>
                            <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{intel:.4f}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #F1F5F9;">
                            <td style="padding: 8px 0; color: #64748B;">Congestion Impact Index</td>
                            <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{impact:.2f}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #F1F5F9;">
                            <td style="padding: 8px 0; color: #64748B;">Active Violations Count</td>
                            <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{violations} violations</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #F1F5F9;">
                            <td style="padding: 8px 0; color: #64748B;">Vehicle Mix Diversity Ratio</td>
                            <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{selected_record['vehicle_diversity']:.2f}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #F1F5F9;">
                            <td style="padding: 8px 0; color: #64748B;">Violation Pattern Diversity Ratio</td>
                            <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #0F172A;">{selected_record['violation_diversity']:.2f}</td>
                        </tr>
                    </table>
                    
                    <div class="subsection-title">Tactical Intervention Plan</div>
                    <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 4px; padding: 14px; margin-bottom: 16px;">
                        <div style="font-weight: 600; font-size: 11px; color: #64748B; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em;">Recommended Tactical Action</div>
                        <div style="font-size: 15px; font-weight: 700; color: #0F4C81; margin-bottom: 12px;">{action}</div>
                        
                        <div style="font-weight: 600; font-size: 11px; color: #64748B; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em;">Resource Requirement Allocation</div>
                        <div style="font-size: 13.5px; font-weight: 600; color: #0F172A; margin-bottom: 12px;">{resource}</div>
                        
                        <div style="font-weight: 600; font-size: 11px; color: #64748B; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em;">Re-Assessment Schedule</div>
                        <div style="font-size: 13.5px; font-weight: 600; color: #0F172A;">{freq}</div>
                    </div>
                </div>
            """), unsafe_allow_html=True)
            
            # Map container for selected hotspot
            single_map_df = pd.DataFrame([{'lat': lat, 'lon': lon}])
            st.map(single_map_df, zoom=14)
            
        else:
            st.info("Select a row in the registry table to display detailed hotspot parameters.")
else:
    empty_state("No hotspot intelligence registry records loaded.")
