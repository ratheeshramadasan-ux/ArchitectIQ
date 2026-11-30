import psycopg
import json

conn = psycopg.connect('postgresql://architectiq:Mad%407878@postgres:5432/architectiq_test')
cur = conn.cursor()

cur.execute("SELECT definition FROM workflow_versions WHERE workflow_id = '91664fdd-7ea2-4082-9902-279f52ab3be4' ORDER BY version DESC LIMIT 1")
row = cur.fetchone()
g = row[0]
if isinstance(g, str):
    g = json.loads(g)
print(json.dumps(g['nodes'][0], indent=2))
