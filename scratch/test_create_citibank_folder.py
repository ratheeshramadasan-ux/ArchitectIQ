from sqlalchemy import create_engine, text
from fastapi.testclient import TestClient
import sys, os

sys.path.insert(0, os.path.abspath('apps/api'))
# Set test env
os.environ['DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['APP_DATABASE_URL'] = 'postgresql+psycopg://architectiq_app:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['IAM_DATABASE_URL'] = 'postgresql+psycopg://architectiq_iam_login:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['AUDIT_DATABASE_URL'] = 'postgresql+psycopg://architectiq_audit_writer:Mad%407878@127.0.0.1:5433/architectiq_test'

from main import app
from database import SessionLocal
from authentication import get_authorized_tenant_db

CITIBANK_TENANT_ID = "6b0db258-a561-46ae-9772-baa50cc0732a"

client = TestClient(app)
def _get_db():
    with SessionLocal() as s:
        yield s
app.dependency_overrides[get_authorized_tenant_db] = _get_db

resp = client.post(
    f"/api/v1/tenants/{CITIBANK_TENANT_ID}/control-plane/folders",
    json={"name": "Treasury & Cash Management"}
)
print("STATUS CODE:", resp.status_code)
print("RESPONSE TEXT:", resp.text)
