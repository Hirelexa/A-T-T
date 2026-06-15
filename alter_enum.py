import os
from dotenv import load_dotenv
load_dotenv('backend/.env')

from sqlalchemy import create_engine, text
from backend.app.db_config import DATABASE_URL

engine = create_engine(DATABASE_URL)

try:
    with engine.connect() as conn:
        with conn.begin():
            # In Postgres, ALTER TYPE ADD VALUE cannot be executed inside a transaction block, 
            # so we must run it with execution_options(isolation_level="AUTOCOMMIT")
            pass
except Exception as e:
    pass

with engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
    try:
        conn.execute(text("ALTER TYPE tripstatus ADD VALUE IF NOT EXISTS 'UPCOMING';"))
        conn.execute(text("ALTER TYPE tripstatus ADD VALUE IF NOT EXISTS 'ACTIVE';"))
        conn.execute(text("ALTER TYPE tripstatus ADD VALUE IF NOT EXISTS 'PAST';"))
        conn.execute(text("ALTER TYPE tripstatus ADD VALUE IF NOT EXISTS 'CANCELLED';"))
        print("Enum values added successfully.")
    except Exception as e:
        print("Error:", e)
