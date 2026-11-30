import sys, os, json
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from database import SessionLocal
from sqlalchemy import text

db = SessionLocal()

# Inspect tenants with tenant_environments
te_tenants = db.execute(text("""
    SELECT t.id, t.name, count(te.id) as env_count, array_agg(te.name) as env_names
    FROM tenants t
    JOIN tenant_environments te ON t.id = te.tenant_id
    GROUP BY t.id, t.name
    ORDER BY count(te.id) DESC
""")).mappings().all()

print(f"Total distinct tenants with tenant_environments: {len(te_tenants)}")
print("Sample tenants with tenant_environments (top 10):")
for t in te_tenants[:10]:
    print(f"  Tenant: {t['name']} ({t['id']}): {t['env_count']} envs -> {t['env_names'][:5]}")

# Check tenant_environments orphans (tenant_id not in tenants)
te_orphans = db.execute(text("""
    SELECT count(*) FROM tenant_environments te
    LEFT JOIN tenants t ON te.tenant_id = t.id
    WHERE t.id IS NULL
""")).scalar()
print(f"tenant_environments orphans (no tenant): {te_orphans}")

# Inspect organizations with organization_environments
oe_orgs = db.execute(text("""
    SELECT o.id, o.name, o.tenant_id, count(oe.id) as env_count, array_agg(oe.name) as env_names
    FROM organizations o
    JOIN organization_environments oe ON o.id = oe.organization_id
    GROUP BY o.id, o.name, o.tenant_id
    ORDER BY count(oe.id) DESC
""")).mappings().all()

print(f"\nTotal distinct organizations with organization_environments: {len(oe_orgs)}")
for o in oe_orgs:
    print(f"  Org: {o['name']} ({o['id']}), tenant_id={o['tenant_id']}: {o['env_count']} envs -> {o['env_names']}")

# Check organization_environments orphans (organization_id not in organizations)
oe_orphans = db.execute(text("""
    SELECT count(*) FROM organization_environments oe
    LEFT JOIN organizations o ON oe.organization_id = o.id
    WHERE o.id IS NULL
""")).scalar()
print(f"organization_environments orphans (no organization): {oe_orphans}")
