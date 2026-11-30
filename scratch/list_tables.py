import psycopg

conn = psycopg.connect('postgresql://architectiq:Mad%407878@postgres:5432/architectiq_test')
cur = conn.cursor()
cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")
print([r[0] for r in cur.fetchall()])
