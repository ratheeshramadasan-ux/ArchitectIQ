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
res = db.execute(text('SELECT id, workflow_id, environment_id FROM workflow_runs LIMIT 10')).mappings().all()
print('workflow_runs environment_id samples:', [dict(r) for r in res])

# Check all columns of workflow_runs
cols = db.execute(text("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'workflow_runs'")).mappings().all()
print('workflow_runs columns:', [c['column_name'] for c in cols])

# Check if any run has non-null environment_id
non_null_cnt = db.execute(text("SELECT count(*) FROM workflow_runs WHERE environment_id IS NOT NULL")).scalar()
null_cnt = db.execute(text("SELECT count(*) FROM workflow_runs WHERE environment_id IS NULL")).scalar()
print(f"workflow_runs: non_null environment_id={non_null_cnt}, null environment_id={null_cnt}")
