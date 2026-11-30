from sqlalchemy import create_engine, text, select
from fastapi.testclient import TestClient
import sys, os, re
from uuid import uuid4

sys.path.insert(0, os.path.abspath('apps/api'))
os.environ['DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['APP_DATABASE_URL'] = 'postgresql+psycopg://architectiq_app:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['IAM_DATABASE_URL'] = 'postgresql+psycopg://architectiq_iam_login:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['AUDIT_DATABASE_URL'] = 'postgresql+psycopg://architectiq_audit_writer:Mad%407878@127.0.0.1:5433/architectiq_test'

from main import app
from database import SessionLocal
from authentication import get_authorized_tenant_db
from models import Tenant, Organization, Workspace, Folder

CITIBANK_TENANT_ID = "6b0db258-a561-46ae-9772-baa50cc0732a"

with SessionLocal() as db:
    tenant = db.get(Tenant, CITIBANK_TENANT_ID)
    print("Tenant:", tenant.name, "org_id:", tenant.organization_id)
    org = db.scalar(select(Organization).where(Organization.tenant_id == tenant.id))
    print("Found Org for tenant:", org.id if org else None, org.name if org else None)
    if org and not tenant.organization_id:
        tenant.organization_id = org.id
        db.commit()
        print("Updated tenant.organization_id to:", org.id)
    
    ws = db.scalar(select(Workspace).where(Workspace.tenant_id == tenant.id))
    if not ws:
        ws = Workspace(
            tenant_id=tenant.id,
            name="Default Workspace",
            slug=f"default-{str(uuid4())[:6]}",
            is_default=True,
            description=f"Default workspace for {tenant.name}"
        )
        db.add(ws)
        db.commit()
        print("Created Default Workspace for tenant:", ws.id)
