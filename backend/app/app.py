import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .db_config import engine, Base
from .routers.v1 import auth, crm, trips, tours, bookings, payments, guides, suppliers, portal, content, ai

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Artchitectours API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,      prefix="/api/v1/auth",      tags=["Auth"])
app.include_router(crm.router,       prefix="/api/v1",           tags=["CRM"])
app.include_router(trips.router,     prefix="/api/v1/trips",     tags=["Trips"])
app.include_router(tours.router,     prefix="/api/v1/tours",     tags=["Tours"])
app.include_router(bookings.router,  prefix="/api/v1/bookings",  tags=["Bookings"])
app.include_router(payments.router,  prefix="/api/v1/payments",  tags=["Payments"])
app.include_router(guides.router,    prefix="/api/v1/guides",    tags=["Guides"])
app.include_router(suppliers.router, prefix="/api/v1/suppliers", tags=["Suppliers"])
app.include_router(portal.router,    prefix="/api/v1/portal",    tags=["Portal"])
app.include_router(content.router,   prefix="/api/v1/cms",       tags=["CMS"])
app.include_router(ai.router,        prefix="/api/v1/ai",        tags=["AI"])


@app.get("/")
def read_root():
    return {"message": "Artchitectours API", "docs": "/docs"}
