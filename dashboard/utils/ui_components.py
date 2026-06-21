import streamlit as st
import pydeck as pdk
import numpy as np
import pandas as pd

def page_header(title, subtitle=None):
    """Renders a clean page header in line with design system rules."""
    st.markdown(f"""
    <div style="margin-bottom: 20px; text-align: left;">
        <h2 style="font-size: 24px; font-weight: 700; color: #0F172A; margin: 0; padding: 0; letter-spacing: -0.01em;">{title}</h2>
        {f'<p style="font-size: 13px; color: #64748B; margin: 4px 0 0 0; padding: 0;">{subtitle}</p>' if subtitle else ''}
    </div>
    """, unsafe_allow_html=True)

def section_header(title):
    """Renders a section header."""
    st.markdown(f'<div class="section-title">{title}</div>', unsafe_allow_html=True)

def kpi_card(title, value, status_type="info", subtext=""):
    """
    Renders an operational KPI card.
    status_type can be: normal, monitor, warning, critical, info
    """
    indicator_colors = {
        "normal": "#2E7D32",
        "monitor": "#ED6C02",
        "warning": "#F57C00",
        "critical": "#C62828",
        "info": "#0F4C81"
    }
    color = indicator_colors.get(status_type, "#0F4C81")
    
    st.markdown(f"""
    <div class="edis-card" style="border-left: 4px solid {color};">
        <div class="edis-card-header">{title}</div>
        <div class="edis-card-value">{value}</div>
        {f'<div class="edis-card-sub">{subtext}</div>' if subtext else ''}
    </div>
    """, unsafe_allow_html=True)

def status_badge(text, status_type="info"):
    """Returns the HTML for a status badge."""
    classes = {
        "normal": "badge-normal",
        "healthy": "badge-normal",
        "monitor": "badge-monitor",
        "warning": "badge-warning",
        "high": "badge-warning",
        "critical": "badge-critical",
        "escalation": "badge-critical",
        "info": "badge-info"
    }
    badge_class = classes.get(status_type.lower(), "badge-info")
    return f'<span class="badge {badge_class}">{text}</span>'

def priority_badge(priority_level):
    """Returns the HTML for a priority badge."""
    p_class = f"priority-{priority_level.lower()}"
    return f'<span class="priority-badge {p_class}">{priority_level}</span>'

def empty_state(message="No operational data available for the current selection."):
    """Renders a professional empty state."""
    st.markdown(f"""
    <div style="background-color: #FFFFFF; border: 1px dashed #E2E8F0; border-radius: 6px; padding: 40px 20px; text-align: center; margin: 12px 0;">
        <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom: 10px; display: inline-block;">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <p style="font-size: 13.5px; color: #64748B; margin: 0;">{message}</p>
    </div>
    """, unsafe_allow_html=True)

def loading_state(message="Processing operational data..."):
    """Renders a clean loading state."""
    st.markdown(f"""
    <div style="padding: 20px; text-align: center; margin: 12px 0;">
        <div style="display: inline-block; width: 20px; height: 20px; border: 2px solid #E2E8F0; border-top-color: #0F4C81; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 8px;"></div>
        <p style="font-size: 13px; color: #64748B; margin: 0;">{message}</p>
        <style>
        @keyframes spin {{
            0% {{ transform: rotate(0deg); }}
            100% {{ transform: rotate(360deg); }}
        }}
        </style>
    </div>
    """, unsafe_allow_html=True)

def error_state(message="An error occurred while loading this component."):
    """Renders a clean error state."""
    st.markdown(f"""
    <div style="background-color: #FFEBEE; border: 1px solid #FFCDD2; border-radius: 6px; padding: 14px; margin: 12px 0; display: flex; align-items: center; gap: 10px;">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C62828" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <p style="font-size: 13.5px; color: #C62828; margin: 0; font-weight: 500;">{message}</p>
    </div>
    """, unsafe_allow_html=True)

def render_pydeck_map(df, height=400):
    """
    Renders a high-fidelity Pydeck map with logarithmic radius scaling (6px - 24px)
    and clean operational tooltips.
    """
    if df.empty:
        empty_state("No geospatial data to map.")
        return

    # Ensure latitude and longitude column names exist
    map_df = df.copy()
    if 'lat_round' in map_df.columns:
        map_df = map_df.rename(columns={'lat_round': 'latitude', 'lon_round': 'longitude'})
    
    # Fill defaults if missing
    if 'recommended_action' not in map_df.columns:
        map_df['recommended_action'] = 'Monitor'
    if 'police_station' not in map_df.columns:
        map_df['police_station'] = 'Unknown'
    if 'priority' not in map_df.columns:
        map_df['priority'] = 'P4'

    # Compute logarithmic scaling for radius: min 6px, max 24px
    min_val = map_df['violation_count'].min()
    max_val = map_df['violation_count'].max()
    
    min_log = np.log(max(min_val, 1))
    max_log = np.log(max(max_val, 2))
    
    if max_log == min_log:
        map_df['radius'] = 10.0
    else:
        map_df['radius'] = 6.0 + (24.0 - 6.0) * (np.log(map_df['violation_count'].clip(lower=1)) - min_log) / (max_log - min_log)

    # Clean, color tokens matching our operational states
    # P1: Red, P2: Orange, P3: Dark Amber, P4: Info Blue
    color_map = {
        'P1': [198, 40, 40, 200],     # Critical Red
        'P2': [245, 124, 0, 200],    # Warning Orange
        'P3': [237, 108, 2, 200],    # Monitor Amber
        'P4': [15, 76, 129, 140]     # Info Slate Blue
    }
    
    map_df['color'] = map_df['priority'].map(lambda p: color_map.get(str(p).upper(), [15, 76, 129, 140]))

    # Define Layer
    layer = pdk.Layer(
        "ScatterplotLayer",
        map_df,
        get_position="[longitude, latitude]",
        get_color="color",
        get_radius="radius",
        radius_scale=1,
        radius_min_pixels=6,
        radius_max_pixels=24,
        radius_units="pixels",
        pickable=True
    )

    # Viewport state centered at data centroid
    view_state = pdk.ViewState(
        latitude=map_df['latitude'].mean(),
        longitude=map_df['longitude'].mean(),
        zoom=11.2,
        pitch=0
    )

    # Interactive Tooltip configuration
    tooltip = {
        "html": """
        <div style="font-family: 'Inter', sans-serif; font-size: 12px; padding: 10px; background-color: #0F172A; color: #FFFFFF; border-radius: 4px; border: 1px solid #334155;">
            <div style="font-weight: 700; margin-bottom: 6px; font-size: 13px; border-bottom: 1px solid #334155; padding-bottom: 4px;">{police_station} Jurisdiction</div>
            <div style="margin-bottom: 2px;"><b>Incident Location:</b> {latitude:.4f}, {longitude:.4f}</div>
            <div style="margin-bottom: 2px;"><b>Active Violations:</b> {violation_count}</div>
            <div style="margin-bottom: 2px;"><b>Priority Rating:</b> {priority}</div>
            <div><b>Dispatch Instruction:</b> {recommended_action}</div>
        </div>
        """,
        "style": {
            "backgroundColor": "transparent",
            "color": "white",
            "zIndex": 10000
        }
    }

    # Render Deck
    r = pdk.Deck(
        layers=[layer],
        initial_view_state=view_state,
        tooltip=tooltip,
        map_style="mapbox://styles/mapbox/light-v9"
    )
    
    st.pydeck_chart(r, height=height)
