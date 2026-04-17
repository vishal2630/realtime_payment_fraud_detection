import streamlit as st
import requests
import pandas as pd
import plotly.graph_objects as go

# Page Config for professional look
st.set_page_config(page_title="REAL TIME PAYMENT FRAUD DETECTION", page_icon="🛡️", layout="centered")

# Custom CSS for a clean "Bank-like" UI
st.markdown("""
    <style>
    .main { background-color: #f8f9fa; }
    .stButton>button { width: 100%; border-radius: 5px; height: 3em; background-color: #007bff; color: white; }
    .reportview-container .main .block-container { padding-top: 2rem; }
    .card { background-color: white; padding: 20px; border-radius: 10px; border: 1px solid #e0e0e0; margin-bottom: 20px; }
    </style>
    """, unsafe_allow_html=True)

st.title("🛡️ REAL TIME PAYMENT FRAUD DETECTION")
st.subheader("Graph-Powered Transaction Monitoring")

# --- INPUT SECTION ---
with st.container():
    st.markdown('<div class="card">', unsafe_allow_html=True)
    st.write("###  Enter Transaction Data")
    
    col1, col2 = st.columns(2)
    with col1:
        customer_id = st.text_input("Customer ID", help="The unique ID from Neo4j")
        amount = st.number_input("Transaction Amount", min_value=0.0)
    with col2:
        merchant_id = st.text_input("Merchant ID")
        category = st.selectbox("Category", ["es_transportation", "es_food", "es_fashion", "es_tech", "es_wellnessandbeauty"])
    
    analyze_btn = st.button("RUN SECURITY ANALYSIS")
    st.markdown('</div>', unsafe_allow_html=True)

# --- ANALYSIS SECTION ---
if analyze_btn:
    if not customer_id or not merchant_id:
        st.warning("Please provide IDs to query the Graph Network.")
    else:
        payload = {"customer_id": customer_id, "merchant_id": merchant_id, "amount": amount, "category": category}
        backend_url = "http://127.0.0.1:8000/predict"
        try:
            with st.spinner("Analyzing Network Patterns..."):
                response = requests.post(backend_url, json=payload)
                data = response.json()

            if response.status_code == 200:
                is_fraud = data["is_fraud"]
                prob = data["probability"]
                graph = data["debug_info"]

                # 1. Gauge Chart for Probability
                fig = go.Figure(go.Indicator(
                    mode = "gauge+number",
                    value = prob * 100,
                    title = {'text': "Fraud Risk Score"},
                    gauge = {
                        'axis': {'range': [0, 100]},
                        'bar': {'color': "#ff4b4b" if is_fraud else "#00cc96"},
                        'steps': [
                            {'range': [0, 30], 'color': "#e8f5e9"},
                            {'range': [30, 70], 'color': "#fff3e0"},
                            {'range': [70, 100], 'color': "#ffebee"}]
                    }
                ))
                st.plotly_chart(fig, use_container_width=True)

                # 2. Result Cards
                res_col1, res_col2 = st.columns(2)
                
                with res_col1:
                    st.markdown('<div class="card">', unsafe_allow_html=True)
                    st.write("###  Status")
                    if is_fraud:
                        st.error("TRANSACTION FLAGGED")
                        st.write("Pattern matches known fraud community behaviors.")
                    else:
                        st.success("RANSACTION APPROVED")
                        st.write("Transaction verified against network centrality.")
                    st.markdown('</div>', unsafe_allow_html=True)

                with res_col2:
                    st.markdown('<div class="card">', unsafe_allow_html=True)
                    st.write("### 🔗 Graph Context")
                    st.write(f"**Customer PR:** `{graph['customer_pagerank']:.4f}`")
                    st.write(f"**Merchant PR:** `{graph['merchant_pagerank']:.4f}`")
                    st.write(f"**Community Connection:** {graph['customer_community']} → {graph['merchant_community']}")
                    st.markdown('</div>', unsafe_allow_html=True)

            else:
                st.error(f"Error: {data.get('detail')}")
        except Exception as e:
            st.error(f"Connection Failed: Ensure your FastAPI backend is running.")