import urllib.request, json
req = urllib.request.Request('http://localhost:8000/api/v1/tenants', headers={'Authorization': 'Bearer local-dev-token'})
tenants = json.loads(urllib.request.urlopen(req).read().decode('utf-8'))
tenant_id = tenants[0]['id']
req2 = urllib.request.Request(f'http://localhost:8000/api/v1/tenants/{tenant_id}/folders', headers={'Authorization': 'Bearer local-dev-token'})
folders = json.loads(urllib.request.urlopen(req2).read().decode('utf-8'))
pft = [f for f in folders if 'Payments' in f['name']][0]
pft_id = pft['id']
url = f'http://localhost:8000/api/v1/tenants/{tenant_id}/dashboard/executive?environment_name=DEV&time_range=7d&include_subfolders=true&folder_id={pft_id}'
req3 = urllib.request.Request(url, headers={'Authorization': 'Bearer local-dev-token'})
res = json.loads(urllib.request.urlopen(req3).read().decode('utf-8'))
print('KPIS:', json.dumps(res.get('kpis'), indent=2))
print('CHAIN:', json.dumps(res.get('execution_chain'), indent=2))
