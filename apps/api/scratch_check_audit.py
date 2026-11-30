import os
from sqlalchemy import create_engine, text

engine = create_engine(os.environ['DATABASE_URL'])
with engine.connect() as conn:
    for t in ['platform_audit_events', 'api_request_audit']:
        cols = conn.execute(text(f"SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '{t}'")).all()
        print(f"\nTABLE {t}:")
        for c in cols:
            print(f"  {c[0]} ({c[1]})")
