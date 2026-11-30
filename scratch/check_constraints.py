from dotenv import load_dotenv
load_dotenv('apps/api/.env')
import os
from sqlalchemy import create_engine, text

db_url = os.environ.get('DATABASE_URL').replace('+asyncpg', '')
engine = create_engine(db_url)
with engine.connect() as conn:
    res = conn.execute(text("""
        SELECT conname, pg_get_constraintdef(c.oid)
        FROM pg_constraint c
        JOIN pg_namespace n ON n.oid = c.connamespace
        WHERE conrelid IN ('approval_tasks'::regclass, 'human_tasks'::regclass);
    """))
    for row in res:
        print(f"{row[0]}: {row[1]}")
