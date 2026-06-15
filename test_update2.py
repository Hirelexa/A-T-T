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

trip_id = "a1dbb18b-2a5c-4578-ac2b-dfacee635de6"
try:
    update_resp = client.put(f"/api/v1/trips/{trip_id}", json={"status": "upcoming"})
    print(update_resp.status_code)
    print(update_resp.text)
except Exception as e:
    import traceback
    traceback.print_exc()
