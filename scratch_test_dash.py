import requests, json

headers = {'Authorization': 'Bearer local-dev-token'}
r = requests.get('http://localhost:8000/api/v1/tenants', headers=headers)
tenants = r.json()
print('Tenants:', [t.get('name') for t in tenants] if isinstance(tenants, list) else tenants)
tenant_id = tenants[0]['id'] if isinstance(tenants, list) else 'Citibank Global'
print('Using tenant_id:', tenant_id)

r_f = requests.get(f'http://localhost:8000/api/v1/tenants/{tenant_id}/folders', headers=headers)
folders = r_f.json()
pft_folder = next((f for f in folders if 'Payments' in f['name']), None)
print('Payments folder:', pft_folder['id'] if pft_folder else None, pft_folder['name'] if pft_folder else 'None')

url = f'http://localhost:8000/api/v1/tenants/{tenant_id}/dashboard/executive?environment_name=DEV&time_range=7d&include_subfolders=true&folder_id={pft_folder["id"]}'
r_dash = requests.get(url, headers=headers)
print('Status:', r_dash.status_code)
if r_dash.ok:
    data = r_dash.json()
    print('KPIS:', json.dumps(data.get('kpis'), indent=2))
    print('Chain:', json.dumps(data.get('execution_chain'), indent=2))
else:
    print('Error:', r_dash.text)
