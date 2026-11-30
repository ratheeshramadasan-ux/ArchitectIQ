import sys, os
from dotenv import load_dotenv

load_dotenv("apps/api/.env")
sys.path.insert(0, os.path.abspath("apps/api"))
from database import engine
from sqlalchemy import text

with engine.connect() as conn:
    res = conn.execute(text("""
        SELECT table_name FROM information_schema.tables 
        WHERE table_schema = 'public' AND (table_name LIKE 'trigger%' OR table_name LIKE 'job%' OR table_name = 'dead_letter_events')
        ORDER BY table_name;
    """)).fetchall()
    print("Created tables:", [r[0] for r in res])
