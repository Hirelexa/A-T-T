import os
import sys
from dotenv import load_dotenv

# Load .env
load_dotenv('backend/.env')

from fastapi.testclient import TestClient
from backend.app.app import app

client = TestClient(app)

try:
    response = client.get("/api/v1/trips?skip=0&limit=200")
    print("Status code:", response.status_code)
    print("Response text:", response.text)
except Exception as e:
    import traceback
    traceback.print_exc()
