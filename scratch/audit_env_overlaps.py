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

# Check overlap between tenant_environments and organization_environments
# Since organizations have tenant_id, does any org with organization_environments share tenant_id with tenant_environments?
overlap_query = """
SELECT 
    te.id AS te_id,
    te.tenant_id,
    te.name AS te_name,
    oe.id AS oe_id,
    oe.organization_id,
    oe.name AS oe_name,
    o.name AS org_name,
    t.name AS tenant_name
FROM tenant_environments te
JOIN organizations o ON te.tenant_id = o.tenant_id
JOIN organization_environments oe ON o.id = oe.organization_id AND te.name = oe.name
JOIN tenants t ON te.tenant_id = t.id
"""

overlaps = [dict(r) for r in db.execute(text(overlap_query)).mappings().all()]
print(f"Direct name + tenant overlaps between tenant_environments and organization_environments: {len(overlaps)}")
for o in overlaps[:10]:
    print(f"  Tenant: {o['tenant_name']} / Org: {o['org_name']} -> Env: {o['te_name']} (te_id={o['te_id']}, oe_id={o['oe_id']})")

# Check all 31 organization_environments
all_oe = [dict(r) for r in db.execute(text("""
    SELECT oe.id, oe.organization_id, oe.name, o.name as org_name, o.tenant_id, t.name as tenant_name
    FROM organization_environments oe
    LEFT JOIN organizations o ON oe.organization_id = o.id
    LEFT JOIN tenants t ON o.tenant_id = t.id
""")).mappings().all()]

print(f"\nTotal organization_environments: {len(all_oe)}")
for oe in all_oe[:12]:
    print(f"  OE ID: {oe['id']} -> {oe['name']} (Org: {oe['org_name']}, Tenant: {oe['tenant_name']})")
