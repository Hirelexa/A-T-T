import os
from dotenv import load_dotenv

# Load .env
load_dotenv('backend/.env')

from sqlalchemy import create_engine, text
from backend.app.db_config import DATABASE_URL

engine = create_engine(DATABASE_URL)

try:
    with engine.begin() as conn:
        conn.execute(text("UPDATE trips SET status = lower(status);"))
    print("Status updated successfully.")
except Exception as e:
    print("Error:", e)
