import subprocess
import json

res = subprocess.check_output([
    'docker', 'exec', 'architectiq-postgres',
    'psql', '-U', 'architectiq', '-d', 'architectiq_test', '-t', '-A',
    '-c', "SELECT definition FROM workflow_versions WHERE workflow_id = '91664fdd-7ea2-4082-9902-279f52ab3be4' ORDER BY version DESC LIMIT 1;"
])

data = json.loads(res.decode('utf-8'))
print('Variables:')
for v in data.get('variables', []):
    print(v)
