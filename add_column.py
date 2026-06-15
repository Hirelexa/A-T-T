import os
from dotenv import load_dotenv

# Load .env
load_dotenv('backend/.env')

from sqlalchemy import create_engine, text
from backend.app.db_config import DATABASE_URL

engine = create_engine(DATABASE_URL)

try:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE trips ADD COLUMN trip_metadata TEXT;"))
    print("Column added successfully.")
except Exception as e:
    print("Error:", e)
