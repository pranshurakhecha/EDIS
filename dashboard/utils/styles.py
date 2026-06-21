# Design System CSS override for EDIS dashboard

GLOBAL_CSS = """
<style>
/* Import Inter font */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

/* Global style overrides */
html, body, [class*="css"], .stApp {
    font-family: 'Inter', sans-serif !important;
    background-color: #F8FAFC !important;
    color: #0F172A !important;
}

/* Hide default Streamlit visual elements to feel like custom software */
#MainMenu {visibility: hidden;}
footer {visibility: hidden;}
div[data-testid="stToolbar"] {visibility: hidden;}
div[data-testid="stDecoration"] {display: none;}
div[data-testid="stStatusWidget"] {display: none;}
button[title="View source code"] {display: none;}

/* Keep the header container transparent and ensure sidebar expand button is visible */
header[data-testid="stHeader"] {
    background-color: transparent !important;
    height: 3rem !important;
}
header[data-testid="stHeader"] button[data-testid="stHeaderActionButton"] {
    display: none !important;
}

/* Sidebar navigation styling (Expanded State) */
section[data-testid="stSidebar"] {
    background-color: #F1F5F9 !important;
    border-right: 1px solid #E2E8F0 !important;
    padding-top: 0px !important;
    transition: all 0.2s ease-in-out !important;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] {
    padding-top: 20px !important;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul {
    padding: 0 !important;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul li {
    padding: 0 !important;
    margin: 0 !important;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul li a {
    border-radius: 4px;
    padding: 8px 16px !important;
    margin: 2px 16px !important;
    font-size: 13.5px !important;
    font-weight: 500 !important;
    color: #475569 !important;
    transition: all 0.15s ease-in-out;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul li a:hover {
    background-color: #E2E8F0 !important;
    color: #0F172A !important;
    text-decoration: none !important;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul li a[aria-current="page"] {
    background-color: #0F4C81 !important;
    color: #FFFFFF !important;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul li a[aria-current="page"] span {
    color: #FFFFFF !important;
}

/* Sidebar Collapsed State (Transforms into a 60px Icon Rail) */
section[data-testid="stSidebar"][data-collapsed="true"] {
    transform: translate3d(0px, 0px, 0px) !important;
    width: 60px !important;
    min-width: 60px !important;
    max-width: 60px !important;
}
section[data-testid="stSidebar"][data-collapsed="true"] span[data-testid="stSidebarNavLinkText"] {
    display: none !important;
}
section[data-testid="stSidebar"][data-collapsed="true"] ul li a {
    padding: 8px 0px !important;
    justify-content: center !important;
    margin: 4px 8px !important;
}

/* Adjust Main Content container position when sidebar is collapsed to avoid overlapping */
section[data-testid="stSidebar"][data-collapsed="true"] + section[data-testid="stMain"],
section[data-testid="stSidebar"][data-collapsed="true"] + div[data-testid="stMain"] {
    margin-left: 60px !important;
}

/* Style the sidebar toggle button to look professional and remain visible */
button[data-testid="stSidebarCollapseButton"] {
    background-color: #FFFFFF !important;
    border: 1px solid #E2E8F0 !important;
    border-radius: 4px !important;
    box-shadow: none !important;
    color: #475569 !important;
}

/* Ensure the collapsed sidebar expand button is visible and sits on top of the 60px rail */
div[data-testid="collapsedSidebarButton"],
.collapsedControl,
div[class*="collapsedControl"] {
    display: block !important;
    visibility: visible !important;
    z-index: 999999 !important;
    left: 12px !important;
    top: 12px !important;
}
div[data-testid="collapsedSidebarButton"] button,
.collapsedControl button,
div[class*="collapsedControl"] button {
    background-color: #FFFFFF !important;
    border: 1px solid #E2E8F0 !important;
    border-radius: 4px !important;
    box-shadow: none !important;
    color: #475569 !important;
    width: 36px !important;
    height: 36px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
}

/* Rename 'app' to 'Command Center' in sidebar navigation */
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul li:first-child a span[data-testid="stSidebarNavLinkText"] {
    font-size: 0px !important;
}
section[data-testid="stSidebar"] div[data-testid="stSidebarNav"] ul li:first-child a span[data-testid="stSidebarNavLinkText"]::after {
    content: "Command Center";
    font-size: 13.5px !important;
    display: inline-block;
}

/* Custom Enterprise Top Bar styling */
.top-header {
    background-color: #FFFFFF;
    border-bottom: 1px solid #E2E8F0;
    padding: 14px 24px;
    margin-bottom: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
}
.top-header h1 {
    font-size: 18px;
    font-weight: 700;
    color: #0F4C81;
    margin: 0 !important;
    padding: 0;
    line-height: 1.2;
    letter-spacing: -0.02em;
}
.top-header p {
    font-size: 12px;
    color: #64748B;
    margin: 2px 0 0 0 !important;
    padding: 0;
}
.system-status {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 500;
}
.status-indicator {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: #2E7D32; /* Normal Operational Status */
    display: inline-block;
}

/* Reusable Card Container */
.edis-card {
    background-color: #FFFFFF;
    border: 1px solid #E2E8F0;
    border-radius: 6px;
    padding: 16px 20px;
    margin-bottom: 16px;
    box-shadow: none !important;
}
.edis-card-header {
    font-size: 12px;
    font-weight: 600;
    color: #64748B;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 10px;
    border-bottom: 1px solid #F1F5F9;
    padding-bottom: 6px;
}
.edis-card-value {
    font-size: 28px;
    font-weight: 700;
    color: #0F172A;
    margin-bottom: 4px;
    line-height: 1.1;
}
.edis-card-sub {
    font-size: 12px;
    color: #64748B;
}

/* Status Badges */
.badge {
    display: inline-block;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    text-align: center;
    border: 1px solid transparent;
}
.badge-normal {
    color: #2E7D32;
    background-color: #E8F5E9;
    border-color: #C8E6C9;
}
.badge-monitor {
    color: #ED6C02;
    background-color: #FFF3E0;
    border-color: #FFE0B2;
}
.badge-warning {
    color: #F57C00;
    background-color: #FFF3E0;
    border-color: #FFE0B2;
}
.badge-critical {
    color: #C62828;
    background-color: #FFEBEE;
    border-color: #FFCDD2;
}
.badge-info {
    color: #0F4C81;
    background-color: #E1F5FE;
    border-color: #B3E5FC;
}

/* Priority Badges */
.priority-badge {
    display: inline-block;
    padding: 2px 6px;
    font-size: 11px;
    font-weight: 700;
    border-radius: 3px;
    text-align: center;
}
.priority-p1 { background-color: #FFCDD2; color: #B71C1C; }
.priority-p2 { background-color: #FFE0B2; color: #E65100; }
.priority-p3 { background-color: #FFF9C4; color: #F57F17; }
.priority-p4 { background-color: #E8F5E9; color: #1B5E20; }

/* Custom Detail Drawer / Side Sheet panel */
.detail-drawer {
    background-color: #FFFFFF;
    border-left: 2px solid #E2E8F0;
    padding: 20px;
}

/* Layout spacing */
.section-title {
    font-size: 18px;
    font-weight: 700;
    color: #0F172A;
    margin-top: 16px;
    margin-bottom: 12px;
    border-bottom: 1px solid #E2E8F0;
    padding-bottom: 6px;
    letter-spacing: -0.01em;
}
.subsection-title {
    font-size: 14px;
    font-weight: 600;
    color: #475569;
    margin-top: 14px;
    margin-bottom: 8px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
}

/* Feed item styling */
.feed-item {
    padding: 10px 14px;
    border-left: 3px solid #0F4C81;
    background-color: #FFFFFF;
    border: 1px solid #E2E8F0;
    border-left-width: 3px;
    border-radius: 4px;
    margin-bottom: 8px;
}
.feed-item-time {
    font-size: 11px;
    color: #64748B;
    font-weight: 500;
}
.feed-item-title {
    font-size: 13px;
    font-weight: 600;
    color: #0F172A;
    margin: 2px 0;
}
.feed-item-desc {
    font-size: 12px;
    color: #475569;
    line-height: 1.4;
}

/* Table Style Overrides */
.dataframe {
    width: 100% !important;
    border-collapse: collapse !important;
    font-size: 13px !important;
}
.dataframe th {
    background-color: #F1F5F9 !important;
    color: #475569 !important;
    font-weight: 600 !important;
    text-align: left !important;
    padding: 8px 10px !important;
    border-bottom: 1px solid #E2E8F0 !important;
}
.dataframe td {
    padding: 8px 10px !important;
    border-bottom: 1px solid #F1F5F9 !important;
    color: #0F172A !important;
}
.dataframe tr:hover {
    background-color: #F8FAFC !important;
}
</style>
"""

def inject_styles():
    import streamlit as st
    st.markdown(GLOBAL_CSS, unsafe_allow_html=True)

def render_top_bar(current_page=""):
    import streamlit as st
    import datetime
    now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    st.markdown(f"""
    <div class="top-header">
        <div>
            <h1>EDIS</h1>
            <p>Enforcement Decision Intelligence System {f"| {current_page}" if current_page else ""}</p>
        </div>
        <div class="system-status">
            <span class="status-indicator"></span>
            <span style="color: #2E7D32; font-weight: 600;">SYSTEM OPERATIONAL</span>
            <span style="color: #94A3B8; margin-left: 8px; margin-right: 8px;">|</span>
            <span style="color: #64748B;">{now_str}</span>
        </div>
    </div>
    """, unsafe_allow_html=True)
