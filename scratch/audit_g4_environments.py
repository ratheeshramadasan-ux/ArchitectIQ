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

# 1. Foreign keys pointing to tenant_environments and organization_environments
fk_query = """
SELECT
    tc.table_schema, 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND ccu.table_name IN ('tenant_environments', 'organization_environments');
"""

fks = [dict(r) for r in db.execute(text(fk_query)).mappings().all()]
print("=== Foreign Keys Pointing to Environments ===")
for fk in fks:
    print(f"  {fk['table_name']}.{fk['column_name']} -> {fk['foreign_table_name']}.{fk['foreign_column_name']}")

# 2. Columns in tenant_environments
te_cols = [dict(r) for r in db.execute(text("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'tenant_environments'")).mappings().all()]
oe_cols = [dict(r) for r in db.execute(text("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'organization_environments'")).mappings().all()]

print(f"\ntenant_environments columns: {[c['column_name'] for c in te_cols]}")
print(f"organization_environments columns: {[c['column_name'] for c in oe_cols]}")

# 3. Counts and summary statistics
te_count = db.execute(text("SELECT count(*) FROM tenant_environments")).scalar()
oe_count = db.execute(text("SELECT count(*) FROM organization_environments")).scalar()
print(f"\nTotal rows: tenant_environments={te_count}, organization_environments={oe_count} (Total = {te_count + oe_count})")

# 4. Classifications / Names in tenant_environments
te_names = db.execute(text("SELECT name, count(*) FROM tenant_environments GROUP BY name ORDER BY count(*) DESC")).all()
print("\ntenant_environments name distribution:")
for name, cnt in te_names:
    print(f"  {name}: {cnt}")

# 5. Classifications / Names in organization_environments
oe_names = db.execute(text("SELECT name, count(*) FROM organization_environments GROUP BY name ORDER BY count(*) DESC")).all()
print("\norganization_environments name distribution:")
for name, cnt in oe_names:
    print(f"  {name}: {cnt}")

# 6. Check references from each FK table
print("\n=== Active Foreign Key References Count ===")
for fk in fks:
    tbl = fk['table_name']
    col = fk['column_name']
    target_tbl = fk['foreign_table_name']
    cnt = db.execute(text(f"SELECT count(*) FROM {tbl} WHERE {col} IS NOT NULL")).scalar()
    distinct_env_refs = db.execute(text(f"SELECT count(DISTINCT {col}) FROM {tbl} WHERE {col} IS NOT NULL")).scalar()
    print(f"  {tbl}.{col} -> references {target_tbl}: {cnt} rows referencing {distinct_env_refs} distinct envs")

# 7. Check Banking Operations specific environments
banking_tenant_id = '242c817b-d701-4583-8e29-c22c99b381e6'
banking_org_id = 'aa9c5e57-d10b-4526-8078-addae2c6df6a'

print("\n=== Banking Operations Environments ===")
banking_te = [dict(r) for r in db.execute(text(f"SELECT * FROM tenant_environments WHERE tenant_id = '{banking_tenant_id}'")).mappings().all()]
print(f"tenant_environments for Banking Operations ({len(banking_te)}):")
for b in banking_te:
    print(f"  id={b['id']}, name={b['name']}, is_default={b.get('is_default')}, is_enabled={b.get('is_enabled')}")

banking_oe = [dict(r) for r in db.execute(text(f"SELECT * FROM organization_environments WHERE organization_id = '{banking_org_id}'")).mappings().all()]
print(f"organization_environments for Banking Operations ({len(banking_oe)}):")
for b in banking_oe:
    print(f"  id={b['id']}, name={b['name']}")
