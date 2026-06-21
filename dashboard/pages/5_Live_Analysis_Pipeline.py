import streamlit as st
import pandas as pd
import numpy as np
import sys
import os
import textwrap

# Ensure the current working directory is set to 'dashboard' so that relative paths inside src/ (like ../models/) resolve correctly.
if os.path.basename(os.getcwd()) != "dashboard" and os.path.exists("dashboard"):
    os.chdir("dashboard")

# Set paths to import from src/
sys.path.extend([
    os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")),
    os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "src"))
])

try:
    from src.edis_engine import EDISEngine
except ImportError:
    EDISEngine = None

# Import styles and components
from utils.styles import inject_styles, render_top_bar
from utils.ui_components import page_header, section_header, kpi_card, status_badge, empty_state, error_state

# Configure page
st.set_page_config(
    page_title="EDIS - Live Analysis Pipeline",
    page_icon="🚨",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Inject design system styles
inject_styles()

# Render Top bar
render_top_bar("Live Analysis Pipeline")

# Page title
page_header(
    title="Real-Time Incident Decision Pipeline", 
    subtitle="Evaluate active parking violation scenarios, estimate traffic impact, and compute resource deployment parameters."
)

if EDISEngine is None:
    error_state("Failed to import backend EDISEngine modules. Please verify project structure.")
else:
    # ----------------- INPUT WORKFLOW -----------------
    
    st.markdown(textwrap.dedent("""
        <div style="font-size: 13px; font-weight: 700; color: #475569; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 12px; margin-top: 8px;">
            Incident Specifications Input
        </div>
    """), unsafe_allow_html=True)
    
    # Render inputs in a professional row layout
    with st.container():
        st.markdown('<div class="edis-card" style="background-color: #FFFFFF; padding: 20px;">', unsafe_allow_html=True)
        
        col_inp1, col_inp2, col_inp3 = st.columns([3, 4, 5])
        
        with col_inp1:
            st.markdown("<div style='font-size: 11px; font-weight: 700; color: #64748B; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 8px;'>Violation Density</div>", unsafe_allow_html=True)
            v_count = st.number_input("Violation Count", min_value=1, max_value=500, value=45, step=1)
            c_cases = st.number_input("Active Nearby Cases", min_value=0, max_value=1000, value=80, step=5)
            
        with col_inp2:
            st.markdown("<div style='font-size: 11px; font-weight: 700; color: #64748B; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 8px;'>Vehicle Mix Involved</div>", unsafe_allow_html=True)
            vehicle_options = [
                "Car", "Two-Wheeler", "Scooter", "Motorcycle", 
                "Passenger Auto", "Maxi-Cab", "Goods Vehicle", 
                "Light Goods Vehicle (LGV)", "Bus", "Heavy Goods Vehicle (HGV)", "Lorry"
            ]
            selected_vehicles = st.multiselect(
                "Select Vehicle Categories", 
                options=vehicle_options,
                default=["Car", "Bus", "Scooter", "Car"]
            )
            
        with col_inp3:
            st.markdown("<div style='font-size: 11px; font-weight: 700; color: #64748B; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 8px;'>Violation Categories</div>", unsafe_allow_html=True)
            violation_options = [
                "Illegal Parking", "Double Parking", "Obstruction", 
                "No Parking Zone", "Wrong Way Parking", "Footpath Encroachment", 
                "Double Yellow Line", "Bus Lane Violation"
            ]
            selected_violations = st.multiselect(
                "Select Observed Violations", 
                options=violation_options,
                default=["Illegal Parking", "Double Parking", "Obstruction"]
            )
            
        st.markdown('</div>', unsafe_allow_html=True)

    # Centered analysis triggers
    col_btn_l, col_btn_c, col_btn_r = st.columns([5, 2, 5])
    with col_btn_c:
        analyze_clicked = st.button("ANALYZE SITUATION", use_container_width=True, type="primary")

    st.markdown("<hr style='border-top: 1px solid #E2E8F0; margin: 24px 0 16px 0;'>", unsafe_allow_html=True)

    # ----------------- RESULTS WORKFLOW -----------------
    
    if analyze_clicked:
        if not selected_vehicles:
            st.warning("Please select at least one vehicle category to run the prediction pipeline.")
        elif not selected_violations:
            st.warning("Please select at least one violation category to run the prediction pipeline.")
        else:
            # Instantiate engine and run
            engine = EDISEngine()
            
            with st.spinner("Processing incident characteristics through EDIS intelligence pipeline..."):
                results = engine.analyze_incident(
                    violation_count=v_count,
                    vehicle_types=selected_vehicles,
                    violation_types=selected_violations,
                    current_cases=c_cases
                )
                
            # Render Operational Briefing
            section_header("Operational Intelligence Briefing")
            
            # Map severity status colors
            sev = results["severity"].upper()
            sev_colors = {"CRITICAL": "critical", "HIGH": "warning", "MEDIUM": "monitor", "LOW": "normal"}
            sev_type = sev_colors.get(sev, "info")
            
            # Map load status colors
            load_colors = {"HIGH": "critical", "MEDIUM": "warning", "LOW": "normal"}
            load_type = load_colors.get(results["resource_pressure"].upper(), "info")
            
            # Context findings rendering
            context_html = ""
            for item in results["context"]:
                # Use clean string concatenation without leading spaces to prevent code block parsing
                context_html += (
                    f'<div style="background-color: #F8FAFC; border-left: 3px solid #0F4C81; padding: 10px 14px; margin-bottom: 6px; font-size: 13px; color: #475569; border: 1px solid #E2E8F0; border-left-width: 3px; border-radius: 4px;">'
                    f'<b>Operational Detail:</b> {item}'
                    f'</div>'
                )
                
            if not context_html:
                context_html = "<div style='font-size: 13px; color: #64748B;'>No operational context anomalies identified in this sector.</div>"
                
            # HTML Briefing Layout structured in 5 designated sections, wrapped in textwrap.dedent
            st.markdown(textwrap.dedent(f"""
                <div class="edis-card" style="padding: 24px;">
                    <!-- Header Status Row -->
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid #F1F5F9; padding-bottom: 12px;">
                        <div>
                            <span style="font-size: 11px; font-weight: 700; color: #64748B; letter-spacing: 0.05em; text-transform: uppercase;">Assessment Pipeline Status</span>
                            <h3 style="margin: 4px 0 0 0; font-size: 20px; font-weight: 700; color: #0F172A;">Operational Briefing Generated</h3>
                        </div>
                        <div style="display: flex; gap: 10px;">
                            {status_badge(f"Severity: {sev}", sev_type)}
                            {status_badge(f"Priority: {results['priority']}", 'critical' if results['priority'] == 'P1' else 'warning' if results['priority'] == 'P2' else 'info')}
                        </div>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px;">
                        
                        <!-- Left Column: Summary, Recommendations, and Context -->
                        <div>
                            <!-- Section 1: Situation Summary -->
                            <div class="subsection-title" style="margin-top: 0;">1. Situation Summary</div>
                            <p style="font-size: 13.5px; color: #334155; line-height: 1.5; margin-bottom: 20px; background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 4px; padding: 14px;">
                                An active incident report has been generated containing <b>{v_count} parking violations</b>. 
                                The incident involves <b>{len(selected_vehicles)} vehicle categories</b> and 
                                <b>{len(selected_violations)} distinct infraction types</b>. 
                                The surrounding sector currently lists <b>{c_cases} active cases under review</b>, 
                                exerting load pressure on nearby patrol resources.
                            </p>
                            
                            <!-- Section 4: Operational Recommendation -->
                            <div class="subsection-title">4. Operational Recommendation</div>
                            <div style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 4px; padding: 16px; margin-bottom: 20px;">
                                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Primary Tactical Instruction</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0F4C81;">{results['recommended_action']}</td>
                                    </tr>
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Field Officers Required</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0F172A;">{results['recommended_officers']} Officers</td>
                                    </tr>
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Tow Vehicles Required</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0F172A;">{results['recommended_tow_trucks']} Trucks</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Re-Assessment Schedule</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #64748B;">{results['review_frequency']}</td>
                                    </tr>
                                </table>
                            </div>
                            
                            <!-- Section 5: Supporting Context -->
                            <div class="subsection-title">5. Supporting Context</div>
                            <div style="margin-bottom: 16px;">
                                {context_html}
                            </div>
                        </div>
                        
                        <!-- Right Column: Assessments -->
                        <div>
                            <!-- Section 2: Impact Assessment -->
                            <div class="subsection-title" style="margin-top: 0;">2. Impact Assessment</div>
                            <div style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 4px; padding: 16px; margin-bottom: 24px;">
                                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Predicted Congestion Impact Index</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0F172A;">{results['predicted_impact']:.2f}</td>
                                    </tr>
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Incident Severity Level</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0F172A;">
                                            {status_badge(sev, sev_type)}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Normalized Intelligence Index</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0F4C81;">{results['intelligence_score']:.4f}</td>
                                    </tr>
                                </table>
                            </div>
                            
                            <!-- Section 3: Risk Assessment -->
                            <div class="subsection-title">3. Risk Assessment</div>
                            <div style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 4px; padding: 16px; margin-bottom: 24px;">
                                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Escalation Risk Probability Index</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #C62828;">{results['escalation_risk']:.4f}</td>
                                    </tr>
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Surrounding Station Load Level</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0F172A;">
                                            {status_badge(results['resource_pressure'], load_type)}
                                        </td>
                                    </tr>
                                    <tr style="border-bottom: 1px solid #F1F5F9;">
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Vehicle Mix Diversity Ratio</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #334155;">{len(set(selected_vehicles))/len(selected_vehicles):.2f}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; color: #64748B; font-weight: 500;">Violation Pattern Diversity Ratio</td>
                                        <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #334155;">{len(set(selected_violations))/len(selected_violations):.2f}</td>
                                    </tr>
                                </table>
                            </div>
                            
                            <div style="font-size: 12px; line-height: 1.4; color: #64748B; background-color: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px; border-radius: 4px;">
                                💡 <b>Pipeline Note:</b> Congestion impact score is predicted using the trained Random Forest regressor (<code>models/congestion_impact_model.pkl</code>) based on vehicle mix footprint and quantity. Intelligence and Escalation indices are generated using mathematical models defined in <code>src/intelligence_engine.py</code>.
                            </div>
                        </div>
                        
                    </div>
                </div>
            """), unsafe_allow_html=True)
            
    else:
        st.info("Set the incident parameters above and click 'ANALYZE SITUATION' to run the evaluation pipeline.")
