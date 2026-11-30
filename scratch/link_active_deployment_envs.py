import sys, os
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from database import SessionLocal
from sqlalchemy import text

db = SessionLocal()

# Safe additive linkage for tables with verified tenant_environments references
# 1. workflow_deployments
db.execute(text("""
    UPDATE workflow_deployments wd
    SET deployment_environment_id = m.canonical_environment_id
    FROM environment_id_map m
    WHERE m.source_system = 'TENANT_ENVIRONMENTS'
      AND wd.environment_id = m.source_environment_id
      AND wd.deployment_environment_id IS NULL
"""))

# 2. workflow_schedules
db.execute(text("""
    UPDATE workflow_schedules ws
    SET deployment_environment_id = m.canonical_environment_id
    FROM environment_id_map m
    WHERE m.source_system = 'TENANT_ENVIRONMENTS'
      AND ws.environment_id = m.source_environment_id
      AND ws.deployment_environment_id IS NULL
"""))

# 3. runtime_assignments
db.execute(text("""
    UPDATE runtime_assignments ra
    SET deployment_environment_id = m.canonical_environment_id
    FROM environment_id_map m
    WHERE m.source_system = 'TENANT_ENVIRONMENTS'
      AND ra.environment_id = m.source_environment_id
      AND ra.deployment_environment_id IS NULL
"""))

# 4. error_records
db.execute(text("""
    UPDATE error_records er
    SET deployment_environment_id = m.canonical_environment_id
    FROM environment_id_map m
    WHERE m.source_system = 'TENANT_ENVIRONMENTS'
      AND er.environment_id = m.source_environment_id
      AND er.deployment_environment_id IS NULL
"""))

db.commit()

# Check row counts
dep_cnt = db.execute(text("SELECT count(*) FROM workflow_deployments WHERE deployment_environment_id IS NOT NULL")).scalar()
sch_cnt = db.execute(text("SELECT count(*) FROM workflow_schedules WHERE deployment_environment_id IS NOT NULL")).scalar()
ra_cnt = db.execute(text("SELECT count(*) FROM runtime_assignments WHERE deployment_environment_id IS NOT NULL")).scalar()
err_cnt = db.execute(text("SELECT count(*) FROM error_records WHERE deployment_environment_id IS NOT NULL")).scalar()
runs_null_cnt = db.execute(text("SELECT count(*) FROM workflow_runs WHERE deployment_environment_id IS NULL")).scalar()

print(f"workflow_deployments linked: {dep_cnt}")
print(f"workflow_schedules linked: {sch_cnt}")
print(f"runtime_assignments linked: {ra_cnt}")
print(f"error_records linked: {err_cnt}")
print(f"workflow_runs untouched (null): {runs_null_cnt} / 26")
