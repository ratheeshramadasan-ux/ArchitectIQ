import psycopg
import json
import hashlib

BASELINE_HELLO_SHA = '4e556fc86c5603fdf20a9b18d0224447186f5d26e3a66f97d2aadaed0baaee63'
BASELINE_CLAIMS_SHA = '7b2c9d5a3cdb83ba7978094171051d144d9054b103fa1f0d696fe51e0901d9c8'

conn = psycopg.connect('postgresql://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test')
cur = conn.cursor()

print("--- Post-Acceptance Database Checksum & Immutability Verification ---")

# 1. Hello Message-Flow
cur.execute('''
    SELECT wd.id, wd.name, wv.version, wv.status, wv.definition
    FROM workflow_definitions wd
    JOIN workflow_versions wv ON wd.id = wv.workflow_id
    WHERE wd.id = '91664fdd-7ea2-4082-9902-279f52ab3be4'
''')
r_hello = cur.fetchone()
raw_hello = json.dumps(r_hello[4], sort_keys=True)
current_hello_sha = hashlib.sha256(raw_hello.encode()).hexdigest()

print(f"1. Workflow: {r_hello[1]} (ID: {r_hello[0]})")
print(f"   Baseline Checksum: {BASELINE_HELLO_SHA}")
print(f"   Current Checksum:  {current_hello_sha}")
if current_hello_sha == BASELINE_HELLO_SHA:
    print("   RESULT: PASSED (100% Byte-for-byte identical, ZERO unintended mutation)")
else:
    print("   RESULT: FAILED (Checksum mismatch!)")

# 2. ClaimsProcessingFlow
cur.execute('''
    SELECT wd.id, wd.name, wv.version, wv.status, wv.definition
    FROM workflow_definitions wd
    JOIN workflow_versions wv ON wd.id = wv.workflow_id
    WHERE wd.id = 'd31d7a6a-3a88-4f1f-8312-7403c489fca9' AND wv.version = 4
''')
r_claims = cur.fetchone()
raw_claims = json.dumps(r_claims[4], sort_keys=True)
current_claims_sha = hashlib.sha256(raw_claims.encode()).hexdigest()

print(f"\n2. Workflow: {r_claims[1]} (ID: {r_claims[0]}, Version 4 PUBLISHED)")
print(f"   Baseline Checksum: {BASELINE_CLAIMS_SHA}")
print(f"   Current Checksum:  {current_claims_sha}")
if current_claims_sha == BASELINE_CLAIMS_SHA:
    print("   RESULT: PASSED (100% Byte-for-byte identical, published version strictly preserved)")
else:
    print("   RESULT: FAILED (Checksum mismatch!)")

# 3. G11-E2E-Acceptance-Flow (Test Workflow Created & Persisted)
cur.execute('''
    SELECT wd.id, wd.name, wv.version, wv.status, wv.definition
    FROM workflow_definitions wd
    JOIN workflow_versions wv ON wd.id = wv.workflow_id
    WHERE wd.name = 'G11-E2E-Acceptance-Flow'
''')
r_test = cur.fetchone()
if r_test:
    print(f"\n3. Test Workflow: {r_test[1]} (ID: {r_test[0]}, Version {r_test[2]}, Status: {r_test[3]})")
    node_count = len(r_test[4].get('nodes', []))
    edge_count = len(r_test[4].get('edges', []))
    print(f"   Persisted Graph: {node_count} nodes, {edge_count} edges")
    print("   RESULT: PASSED (Test workflow durable in PostgreSQL)")
else:
    print("\n3. Test workflow not found in DB")

conn.close()
