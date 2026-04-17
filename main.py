import joblib
import pandas as pd
import traceback
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException
from pydantic import BaseModel
from neo4j import GraphDatabase
from fastapi.middleware.cors import CORSMiddleware

# --- 1. DATA MODELS & DATABASE SYNC ---
# We import your custom auth logic and database setup from your other files.
from auth import router as auth_router 
import models
from database import engine

# Automatically create SQLite tables for user authentication if they don't exist.
models.Base.metadata.create_all(bind=engine)

# This class defines what data the React frontend must send for a prediction.
class Transaction(BaseModel):
    customer_id: str
    merchant_id: str
    amount: float
    category: str
    step: int = 1

# --- 2. LIFESPAN MANAGER (Startup & Shutdown) ---
# This is the most important block. It ensures Neo4j and your ML Model 
# are loaded once and stay in memory while the app is running.
@asynccontextmanager
async def lifespan(app: FastAPI):
    # STARTUP LOGIC
    URI = "bolt://localhost:7687" # Use bolt for local Neo4j Desktop
    AUTH = ("neo4j", "Pass1234") 
    
    # Store the driver in app.state so all routes can access it.
    app.state.neo4j_driver = GraphDatabase.driver(URI, auth=AUTH)
    
    try:
        # Load your trained XGBoost/Stacked model from the pickle file.
        app.state.model = joblib.load('fraud_detection_stacked_model.pkl') 
        print(" Success: Neo4j connected and ML model loaded.")
    except Exception as e:
        print(f"Error loading model: {e}")
    
    yield  # The app stays "alive" here
    
    # SHUTDOWN LOGIC
    app.state.neo4j_driver.close()
    print(" Shutdown: Connections closed safely.")

# --- 3. APP INITIALIZATION ---
app = FastAPI(
    title="FraudGuard AI: GDS + XGBoost API", 
    lifespan=lifespan
)

# Enable CORS so your React frontend (port 5173) can talk to this backend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- 4. GRAPH HELPER FUNCTIONS ---
def get_graph_features(driver, customer_id, merchant_id):
    """
    Fetches PageRank and Community data from Neo4j.
    Coalesce handles 'null' values if the ID is new or random.
    """
    query = """
    MATCH (c:Customer {id: $c_id}), (m:Merchant {id: $m_id})
    RETURN 
        coalesce(c.pagerank, 0.15) AS c_rank, 
        coalesce(m.pagerank, 0.15) AS m_rank, 
        coalesce(c.community, 401) AS c_comm,
        coalesce(m.community, 401) AS m_comm
    """
    with driver.session() as session:
        result = session.run(query, c_id=customer_id, m_id=merchant_id)
        record = result.single()
        if record:
            return (record["c_rank"], record["m_rank"], record["c_comm"], record["m_comm"])
    return 0.15, 0.15, 401, 401 # Default values for unknown nodes

# --- 5. API ENDPOINTS ---

@app.get("/")
def home():
    return {"status": "Online", "project": "FraudGuard AI"}

@app.get("/api/graph/explorer")
def get_graph_data(request: Request):
    """Returns nodes and links for the React Graph Explorer component."""
    query = """
    MATCH (c:Customer)-[r:PURCHASED]->(m:Merchant)
    RETURN c.id AS source, m.id AS target, r.amount AS amount
    LIMIT 100
    """
    driver = request.app.state.neo4j_driver
    with driver.session() as session:
        result = session.run(query)
        nodes = set()
        links = []
        for record in result:
            links.append({"source": record["source"], "target": record["target"], "value": record["amount"]})
            nodes.add(record["source"])
            nodes.add(record["target"])
        return {"nodes": [{"id": n} for n in nodes], "links": links}
    
# --- UTILITY ROUTES ---

@app.get("/api/suggestions")
def get_id_suggestions(request: Request):
    """Fetches all unique Customer and Merchant IDs for the frontend datalist."""
    # We use the driver already stored in the app state from lifespan
    driver = request.app.state.neo4j_driver
    
    # This query pulls all IDs and their labels (Customer/Merchant)
    query = """
    MATCH (n)
    WHERE n:Customer OR n:Merchant
    RETURN labels(n)[0] AS type, n.id AS id
    """
    
    with driver.session() as session:
        result = session.run(query)
        customers = []
        merchants = []
        
        for record in result:
            if record["type"] == "Customer":
                customers.append(record["id"])
            else:
                merchants.append(record["id"])
                
        return {"customers": customers, "merchants": merchants}

# --- PREDICTION ENDPOINTS ---

@app.post("/predict")
async def predict_fraud(transaction: Transaction, request: Request):
    """
    The main fraud detection engine.
    1. Gets Graph Features from Neo4j.
    2. Combines them with Transaction data.
    3. Runs the ML Model for a Risk Score.
    """
    driver = request.app.state.neo4j_driver
    model = request.app.state.model
    
    # 1. Enrichment: Get GDS features
    c_rank, m_rank, c_comm, m_comm = get_graph_features(
        driver, transaction.customer_id, transaction.merchant_id
    )
    
    # 2. Preparation: Create DataFrame for Model
    input_data = pd.DataFrame([{
        "step": transaction.step,
        "amount": float(transaction.amount),
        "customer_pagerank": float(c_rank),
        "merchant_pagerank": float(m_rank),
        "customer_community": int(c_comm),
        "merchant_community": int(m_comm)
    }])
    
    # 3. Execution: Run Model Prediction
    try:
        prediction = model.predict(input_data)[0]
        try:
            # Get probability (e.g., 0.98 = 98%)
            prob = model.predict_proba(input_data)[0][1]
        except:
            prob = 1.0 if prediction == 1 else 0.0
        
        return {
            "is_fraud": bool(prediction),
            "fraud_probability": round(float(prob), 4),
            "graph_data": {
                "customer_pr": round(float(c_rank), 4),
                "merchant_pr": round(float(m_rank), 4),
                "community": int(c_comm)
            }
        }
    except Exception as e:
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Model Inference Error: {str(e)}")

# --- 6. ATCH ROUTERS ---
# Mounts the login/register logic from auth.py
app.include_router(auth_router, prefix="/auth", tags=["Authentication"])