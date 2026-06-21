import streamlit as st
import pandas as pd
import numpy as np
import textwrap

# Import styles and components
from utils.styles import inject_styles, render_top_bar
from utils.ui_components import page_header, section_header, kpi_card, status_badge, empty_state
from utils.data_loader import load_allocation_plan

# Configure page
st.set_page_config(
    page_title="EDIS - Mutual Aid Dispatch Contracts",
    page_icon="🚨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Inject design system styles
inject_styles()

# Render Top bar
render_top_bar("Mutual Aid Dispatch Contracts")

# Load data
df = load_allocation_plan()

# Page title
page_header(
    title="Mutual Aid Dispatch Contracts", 
    subtitle="Visualize dynamic cross-station support routing and backup dispatch contracts."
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
                    Active contracts route backup officers and tow trucks to overloaded stations. Currently managing <b>{len(df)} active contracts</b>.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">Why does it matter?</span>
                    Cross-station routing redirects surplus resources (Spare Buffers) to cover localized traffic enforcement deficits.
                </div>
                <div>
                    <span style="font-weight: 700; color: #0F172A; text-transform: uppercase; font-size: 10px; display: block; margin-bottom: 2px;">What should be done?</span>
                    Monitor allocation status tags. Ensure provider-recipient flow lines are active and resolve any ESCALATION REQUIRED flags.
                </div>
            </div>
        </div>
    """), unsafe_allow_html=True)

    # ----------------- CALCULATE KPIs -----------------
    total_allocations = len(df)
    allocated_count = len(df[df['status'] == 'ALLOCATED'])
    escalation_count = len(df[df['status'] == 'ESCALATION_REQUIRED'])
    total_routed_officers = df[df['status'] == 'ALLOCATED']['required_officers'].sum()
    total_routed_trucks = df[df['status'] == 'ALLOCATED']['required_trucks'].sum()
    
    # Render KPI cards
    col_k1, col_k2, col_k3, col_k4 = st.columns(4)
    with col_k1:
        kpi_card("Jurisdictions Requiring Aid", f"{total_allocations}", "warning", "Stations with capacity deficits")
    with col_k2:
        kpi_card("Successful Allocations", f"{allocated_count}", "normal", "Mutual aid active")
    with col_k3:
        kpi_card("Escalations Required", f"{escalation_count}", "critical" if escalation_count > 0 else "normal", "Insufficient local backups")
    with col_k4:
        kpi_card("Total Routed Assets", f"{total_routed_officers} Off / {total_routed_trucks} Trk", "info", "Total backup force deployed")
        
    st.markdown("<hr style='border-top: 1px solid #E2E8F0; margin: 24px 0 16px 0;'>", unsafe_allow_html=True)
    
    # ----------------- MAIN LAYOUT -----------------
    
    # Sidebar filters
    st.sidebar.markdown("<h3 style='font-size: 13px; font-weight: 600; color: #475569; letter-spacing: 0.05em; text-transform: uppercase;'>Allocation Options</h3>", unsafe_allow_html=True)
    
    status_map = {
        "All": "All",
        "Allocated": "ALLOCATED",
        "Escalation Required": "ESCALATION_REQUIRED"
    }
    selected_status_label = st.sidebar.selectbox("Filter by Status", list(status_map.keys()))
    status_filter = status_map[selected_status_label]
    
    # Apply filter
    filtered_df = df.copy()
    if status_filter != "All":
        filtered_df = filtered_df[filtered_df['status'] == status_filter]
        
    col_table, col_viz = st.columns([6, 6])
    
    with col_table:
        section_header("Mutual Aid Allocation Registry")
        
        # Format table for display, using Title Case
        table_display = filtered_df.copy()
        table_display = table_display.rename(columns={
            'overloaded_station': 'Overloaded Jurisdiction',
            'backup_station': 'Assigned Support Provider',
            'distance': 'Distance Index',
            'required_officers': 'Officers Routed',
            'required_trucks': 'Heavy Tows Routed',
            'status': 'Mutual Aid Status'
        })
        
        # Selection of a row to visualize relationship
        select_event = st.dataframe(
            table_display,
            width='stretch',
            hide_index=True,
            on_select="rerun",
            selection_mode="single-row"
        )
        
        st.markdown("<small style='color: #64748B;'>Select an allocation contract row to visualize the resource flow on the right panel.</small>", unsafe_allow_html=True)
        
    with col_viz:
        section_header("Station Relationship Flow")
        
        selected_row_idx = None
        if select_event and 'selection' in select_event and select_event['selection']['rows']:
            selected_row_idx = select_event['selection']['rows'][0]
            
        if selected_row_idx is not None and selected_row_idx < len(filtered_df):
            # Fetch the selected record
            selected_record = filtered_df.iloc[selected_row_idx]
            
            overloaded = selected_record['overloaded_station']
            backup = selected_record['backup_station']
            dist = float(selected_record['distance'])
            officers = int(selected_record['required_officers'])
            trucks = int(selected_record['required_trucks'])
            status = selected_record['status']
            
            # Flow Visualization HTML card, wrapped in textwrap.dedent
            if status == "ALLOCATED":
                st.markdown(textwrap.dedent(f"""
                    <div class="edis-card" style="padding: 20px; border: 1px solid #C8E6C9; background-color: #F8FAFC;">
                        <div style="font-size: 11px; font-weight: 700; color: #2E7D32; text-transform: uppercase; margin-bottom: 16px; letter-spacing: 0.05em; text-align: center;">
                            Active Mutual Aid Flow (Contract #{selected_row_idx + 100})
                        </div>
                        
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                            <!-- Provider Card -->
                            <div style="width: 42%; background-color: #FFFFFF; border: 1px solid #C8E6C9; border-left: 5px solid #2E7D32; border-radius: 4px; padding: 12px; text-align: center;">
                                <div style="font-size: 10px; color: #64748B; font-weight: 600;">BACKUP PROVIDER</div>
                                <div style="font-size: 13.5px; font-weight: 700; color: #2E7D32; margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{backup}</div>
                                <div style="font-size: 10.5px; color: #64748B; margin-top: 6px;">Status: Healthy</div>
                            </div>
                            
                            <!-- Flow Connector -->
                            <div style="width: 16%; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative;">
                                <div style="font-size: 11px; font-weight: 700; color: #0F4C81; margin-bottom: 2px;">{dist:.3f}</div>
                                <div style="width: 100%; border-top: 2px dashed #94A3B8; position: relative; margin: 4px 0;">
                                    <div style="position: absolute; right: 0; top: -5px; border-top: 4px solid transparent; border-bottom: 4px solid transparent; border-left: 6px solid #64748B;"></div>
                                </div>
                                <div style="font-size: 10px; color: #64748B; margin-top: 2px; text-align: center; line-height: 1.1;">Distance</div>
                            </div>
                            
                            <!-- Overloaded Card -->
                            <div style="width: 42%; background-color: #FFFFFF; border: 1px solid #FFCDD2; border-left: 5px solid #C62828; border-radius: 4px; padding: 12px; text-align: center;">
                                <div style="font-size: 10px; color: #64748B; font-weight: 600;">RECIPIENT STATION</div>
                                <div style="font-size: 13.5px; font-weight: 700; color: #C62828; margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{overloaded}</div>
                                <div style="font-size: 10.5px; color: #64748B; margin-top: 6px;">Status: Overloaded</div>
                            </div>
                        </div>
                        
                        <div style="margin-top: 20px; padding: 14px; background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 4px;">
                            <div style="font-size: 12px; font-weight: 600; color: #64748B; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.05em;">Resource Routing Summary</div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 8px;">
                                <div style="background-color: #F1F5F9; padding: 8px; border-radius: 4px; text-align: center;">
                                    <div style="font-size: 10px; color: #64748B; font-weight: 600;">OFFICERS DEPLOYED</div>
                                    <div style="font-size: 18px; font-weight: 700; color: #0F4C81;">{officers}</div>
                                </div>
                                <div style="background-color: #F1F5F9; padding: 8px; border-radius: 4px; text-align: center;">
                                    <div style="font-size: 10px; color: #64748B; font-weight: 600;">TOW TRUCKS ROUTED</div>
                                    <div style="font-size: 18px; font-weight: 700; color: #0F4C81;">{trucks}</div>
                                </div>
                            </div>
                            <p style="font-size: 12px; color: #64748B; margin: 4px 0 0 0; line-height: 1.4;">
                                These assets are actively dispatched from provider <b>{backup}</b> to report for duty under local jurisdiction command <b>{overloaded}</b>.
                            </p>
                        </div>
                    </div>
                """), unsafe_allow_html=True)
            else:
                st.markdown(textwrap.dedent(f"""
                    <div class="edis-card" style="padding: 20px; border: 1px solid #FFCDD2; background-color: #FFEBEE;">
                        <div style="font-size: 12px; font-weight: 700; color: #C62828; text-transform: uppercase; margin-bottom: 12px; letter-spacing: 0.05em; text-align: center;">
                            🚨 RESOURCE ALLOCATION FAILURE / ESCALATION REQUIRED
                        </div>
                        
                        <div style="background-color: #FFFFFF; border: 1px solid #FFCDD2; border-radius: 4px; padding: 14px; margin-bottom: 12px;">
                            <h4 style="margin: 0 0 4px 0; font-size: 14px; color: #0F172A;">{overloaded} Jurisdiction</h4>
                            <p style="font-size: 12.5px; color: #64748B; margin: 0;">
                                Required reinforcements: <b>{officers} Officers</b> and <b>{trucks} Tow Trucks</b>.
                            </p>
                        </div>
                        
                        <div style="font-size: 13px; color: #C62828; line-height: 1.5; margin-bottom: 12px;">
                            <b>Root Cause:</b> No neighboring police stations within operational distance limits have spare, unused field officers or tow vehicles in their reserve pools.
                        </div>
                        
                        <div style="background-color: #FFFFFF; border-left: 4px solid #C62828; padding: 10px; font-size: 12px; color: #475569; line-height: 1.4;">
                            <b>Recommended Dispatch Action:</b> Dispatch reserves directly from the central command reserve pool, or authorize overtime patrols for the existing {overloaded} officer staff.
                        </div>
                    </div>
                """), unsafe_allow_html=True)
        else:
            st.info("Select an allocation contract row in the registry table to visualize the relationship flow.")
else:
    empty_state("No resource allocation contracts loaded.")
