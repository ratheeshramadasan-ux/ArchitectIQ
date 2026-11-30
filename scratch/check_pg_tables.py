from dotenv import load_dotenv
load_dotenv('apps/api/.env')
import os
import psycopg2

db_url = os.environ.get('DATABASE_URL')
conn = psycopg2.connect(db_url)
cur = conn.cursor()

for t in ['approval_tasks', 'human_tasks']:
    cur.execute(f"""
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = '{t}'
        ORDER BY ordinal_position;
    """)
    rows = cur.fetchall()
    print(f"\n--- TABLE: {t} ({len(rows)} columns) ---")
    for r in rows:
        print(f"  {r[0]} ({r[1]}): nullable={r[2]}, default={r[3]}")

conn.close()
