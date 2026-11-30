from dotenv import load_dotenv
load_dotenv('apps/api/.env')
import os
from sqlalchemy import create_engine, text

db_url = os.environ.get('DATABASE_URL').replace('+asyncpg', '')
if 'postgresql://' in db_url and '+psycopg' not in db_url:
    pass

engine = create_engine(db_url)
with engine.connect() as conn:
    for t in ['approval_tasks', 'human_tasks']:
        res = conn.execute(text(f"""
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns
            WHERE table_name = '{t}'
            ORDER BY ordinal_position;
        """))
        rows = res.fetchall()
        print(f"\n--- TABLE: {t} ({len(rows)} columns) ---")
        for r in rows:
            print(f"  {r[0]} ({r[1]}): nullable={r[2]}, default={r[3]}")
