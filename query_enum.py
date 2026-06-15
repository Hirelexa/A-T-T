import os
from dotenv import load_dotenv
load_dotenv('backend/.env')

from sqlalchemy import create_engine, text
from backend.app.db_config import DATABASE_URL

engine = create_engine(DATABASE_URL)

try:
    with engine.connect() as conn:
        result = conn.execute(text("SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid = pg_type.oid WHERE pg_type.typname = 'tripstatus';"))
        print([r[0] for r in result])
except Exception as e:
    print("Error:", e)
