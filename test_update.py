import os
from dotenv import load_dotenv
load_dotenv('backend/.env')

from fastapi.testclient import TestClient
from backend.app.app import app
from backend.app.middleware.auth import get_current_user
from backend.app.models import User, UserRole

def override_get_current_user():
    return User(id="test", email="test@test.com", role=UserRole.CUSTOMER, is_active=True)

app.dependency_overrides[get_current_user] = override_get_current_user

client = TestClient(app)

print("Creating trip...")
try:
    create_resp = client.post("/api/v1/trips", json={
        "title": "New Trip",
        "destination": "Paris",
        "status": "upcoming"
    })
    print(create_resp.status_code)
    print(create_resp.text)
except Exception as e:
    import traceback
    traceback.print_exc()
