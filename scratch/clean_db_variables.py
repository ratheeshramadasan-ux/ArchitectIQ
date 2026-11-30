import subprocess
import json

fetch_cmd = [
    'docker', 'exec', 'architectiq-postgres', 'psql',
    '-U', 'architectiq', '-d', 'architectiq_test', '-t', '-A',
    '-c', "SELECT definition FROM workflow_versions WHERE workflow_id = '91664fdd-7ea2-4082-9902-279f52ab3be4' ORDER BY version DESC LIMIT 1;"
]
out = subprocess.check_output(fetch_cmd).decode('utf-8').strip()
if not out:
    print('No definition found')
    exit(0)

data = json.loads(out)
print('Initial variables:', [v['name'] for v in data.get('variables', [])])

# Clean variables: only keep valid user variables, drop 'variable', 'account_num', and partial keystroke fragments
clean_vars = [
    v for v in data.get('variables', [])
    if v['name'] == 'strMessageOutput'
]
data['variables'] = clean_vars

# Clean nodes: remove ${variable} and account_num
for n in data.get('nodes', []):
    cfg = n.get('data', {}).get('config', {})
    if 'message' in cfg and isinstance(cfg['message'], str):
        cfg['message'] = cfg['message'].replace(' ${variable}', '').replace('${variable}', '').strip()
    if 'expression' in cfg and isinstance(cfg['expression'], str):
        if 'account_num' in cfg['expression'] or 'variable' in cfg['expression']:
            cfg['expression'] = ''
    if cfg.get('variable_name') in ['variable', 'account_num']:
        cfg['variable_name'] = ''

print('Cleaned variables:', [v['name'] for v in data['variables']])

# Also ensure arguments is a clean list
if 'arguments' not in data or not isinstance(data['arguments'], list):
    data['arguments'] = []

clean_json = json.dumps(data).replace("'", "''")
update_sql = f"UPDATE workflow_versions SET definition = '{clean_json}'::jsonb WHERE workflow_id = '91664fdd-7ea2-4082-9902-279f52ab3be4';"
subprocess.check_call([
    'docker', 'exec', 'architectiq-postgres', 'psql',
    '-U', 'architectiq', '-d', 'architectiq_test',
    '-c', update_sql
])
print('Successfully sanitized postgres workflow_versions!')
