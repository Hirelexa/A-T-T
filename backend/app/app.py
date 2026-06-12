from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import crm, trips
from .db_config import engine, Base

# Create all tables (in production use Alembic migrations)
Base.metadata.create_all(bind=engine)

app = FastAPI(title="A-T-T Backend API")

# Configure CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Change to frontend URL in production, e.g. ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(crm.router, prefix="/api", tags=["CRM"])
app.include_router(trips.router, prefix="/api", tags=["Trips"])

@app.get("/")
def read_root():
    return {"message": "Welcome to the A-T-T API"}
