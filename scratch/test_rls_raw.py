import sys, os, uuid
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))
from database import SessionLocal
from sqlalchemy import text
db = SessionLocal()

alpha_id = str(uuid.uuid4())
beta_id = str(uuid.uuid4())

# Create a tenant alpha and tenant beta
db.execute(text("INSERT INTO tenants (id, name, slug, created_at) VALUES (:a, 'Alpha', :aslug, now()), (:b, 'Beta', :bslug, now())"),
           {"a": alpha_id, "aslug": f"a-{uuid.uuid4().hex[:6]}", "b": beta_id, "bslug": f"b-{uuid.uuid4().hex[:6]}"})

# Create package owned by Alpha
pkg_id = str(uuid.uuid4())
db.execute(text("INSERT INTO registry_packages (id, tenant_id, package_slug, display_name, is_official) VALUES (:pid, :tid, '@alpha/test', 'Alpha Test', false)"),
           {"pid": pkg_id, "tid": alpha_id})
db.commit()

# Grant access to architectiq_app on registry tables
db.execute(text("GRANT SELECT, INSERT, UPDATE, DELETE ON public.registry_packages, public.registry_items, public.registry_item_releases, public.registry_installation_grants TO architectiq_app;"))
db.commit()

# Query as architectiq_app with Beta's tenant_id
with db.begin():
    db.execute(text("SET ROLE architectiq_app;"))
    db.execute(text(f"SET LOCAL app.current_tenant_id = '{beta_id}';"))
    rows = db.execute(text("SELECT id, package_slug, tenant_id FROM registry_packages WHERE id = :pid"), {"pid": pkg_id}).fetchall()
    print("Rows seen by Beta (under architectiq_app role):", rows)

# Query as architectiq_app with Alpha's tenant_id
with db.begin():
    db.execute(text("SET ROLE architectiq_app;"))
    db.execute(text(f"SET LOCAL app.current_tenant_id = '{alpha_id}';"))
    rows_alpha = db.execute(text("SELECT id, package_slug, tenant_id FROM registry_packages WHERE id = :pid"), {"pid": pkg_id}).fetchall()
    print("Rows seen by Alpha (under architectiq_app role):", rows_alpha)
