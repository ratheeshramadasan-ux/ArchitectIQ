import subprocess
import json

res = subprocess.check_output([
    'docker', 'exec', 'architectiq-postgres',
    'psql', '-U', 'architectiq', '-d', 'architectiq_test', '-t', '-A',
    '-c', "SELECT definition FROM workflow_versions WHERE workflow_id = '91664fdd-7ea2-4082-9902-279f52ab3be4' ORDER BY version DESC LIMIT 1;"
])

data = json.loads(res.decode('utf-8'))
print('Node count:', len(data.get('nodes', [])))
print('Edge count:', len(data.get('edges', [])))
for n in data.get('nodes', []):
    print("NODE:", n.get('id'), "| Type:", n.get('type'), "| NodeType:", n.get('data', {}).get('nodeType'), "| Label:", n.get('data', {}).get('label'))
    print("  Config:", n.get('data', {}).get('config'))
print("\nEDGES:")
for e in data.get('edges', []):
    print(f"  {e.get('source')}:{e.get('sourceHandle')} -> {e.get('target')}:{e.get('targetHandle')} [label: {e.get('label')}] [cond: {e.get('data', {}).get('conditionExpression')}]")
