import os, sys
from dotenv import load_dotenv
load_dotenv('apps/api/.env')
sys.path.insert(0, 'apps/api')
from database import SessionLocal
from sqlalchemy import text

with SessionLocal() as s:
    rows = s.execute(text("""
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name;
    """)).fetchall()
    print('Existing public tables count:', len(rows))
    obs_ops_tables = [r[0] for r in rows if any(k in r[0] for k in ['audit', 'job', 'exec', 'run', 'event', 'trace', 'metric', 'error', 'sched'])]
    print('Existing telemetry, job, audit, runtime tables:')
    for t in obs_ops_tables:
        print('  -', t)
