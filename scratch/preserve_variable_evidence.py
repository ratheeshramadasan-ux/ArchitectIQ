import psycopg
import json
import hashlib
import urllib.request

WORKFLOW_ID = '91664fdd-7ea2-4082-9902-279f52ab3be4'
BASE_URL = 'http://127.0.0.1:8000'

conn = psycopg.connect('postgresql://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test')
cur = conn.cursor()

evidence = {}

# 1. Query workflow_definitions and workflow_versions
cur.execute('''
    SELECT wd.id, wd.tenant_id, wd.project_id, wd.name, wd.status, wd.current_version,
           wv.id as version_id, wv.version, wv.status as ver_status, wv.definition
    FROM workflow_definitions wd
    LEFT JOIN workflow_versions wv ON wd.id = wv.workflow_id
    WHERE wd.id = %s
''', (WORKFLOW_ID,))
r = cur.fetchone()

if r:
    evidence['workflow_definitions'] = {
        'id': str(r[0]),
        'tenant_id': str(r[1]),
        'project_id': str(r[2]),
        'name': r[3],
        'status': r[4],
        'current_version': r[5],
        'version_id': str(r[6]),
        'version': r[7],
        'version_status': r[8],
        'definition': r[9]
    }
    raw_def = json.dumps(r[9], sort_keys=True)
    evidence['workflow_definition_checksum'] = hashlib.sha256(raw_def.encode()).hexdigest()
    evidence['definition_variables'] = r[9].get('variables', []) if isinstance(r[9], dict) else []
    evidence['definition_nodes'] = [
        {'id': n['id'], 'type': n.get('type'), 'label': n.get('data', {}).get('label'), 'config': n.get('data', {}).get('config')}
        for n in r[9].get('nodes', [])
    ] if isinstance(r[9], dict) else []

# 2. Check scoped_variables table
cur.execute('''
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'scoped_variables'
    ORDER BY ordinal_position
''')
evidence['scoped_variables_columns'] = [f"{col[0]} ({col[1]})" for col in cur.fetchall()]

cur.execute('''
    SELECT * FROM scoped_variables
''')
columns = [desc[0] for desc in cur.description] if cur.description else []
rows = cur.fetchall()
evidence['scoped_variables_rows'] = []
for row in rows:
    row_dict = {}
    for idx, col in enumerate(columns):
        val = row[idx]
        row_dict[col] = str(val) if val is not None else None
    evidence['scoped_variables_rows'].append(row_dict)

# 3. Query API for workflow artifact
try:
    req = urllib.request.Request(f"{BASE_URL}/designer/artifacts/{WORKFLOW_ID}")
    with urllib.request.urlopen(req) as resp:
        evidence['api_artifact_response'] = json.loads(resp.read().decode('utf-8'))
except Exception as e:
    evidence['api_artifact_response_error'] = str(e)

# Save to evidence file
with open('scratch/evidence_preservation.json', 'w') as f:
    json.dump(evidence, f, indent=2)

print("Evidence preserved successfully in scratch/evidence_preservation.json")
print(f"Workflow ID: {evidence.get('workflow_definitions', {}).get('id')}")
print(f"Workflow Name: {evidence.get('workflow_definitions', {}).get('name')}")
print(f"Definition variables count: {len(evidence.get('definition_variables', []))}")
for v in evidence.get('definition_variables', []):
    print(f"  - {v.get('name')}: {v.get('defaultValue')} ({v.get('type')}) [id: {v.get('id')}]")
print(f"scoped_variables table total rows: {len(evidence.get('scoped_variables_rows', []))}")
for sv in evidence.get('scoped_variables_rows', []):
    print(f"  scoped_var: {sv.get('name')} | scope: {sv.get('scope')} | type: {sv.get('data_type')} | val: {sv.get('default_value')} | scope_id: {sv.get('scope_id')}")

conn.close()
