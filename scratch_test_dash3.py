import urllib.request, json
req = urllib.request.Request('http://localhost:8000/api/v1/me/tenants', headers={'Authorization': 'Bearer local-dev-token'})
tenants = json.loads(urllib.request.urlopen(req).read().decode('utf-8'))
print('Tenants:', [t.get('name') for t in tenants])
tenant_id = tenants[0]['id']
print('Tenant ID:', tenant_id)

# Fetch tree to find Payments folder
req_tree = urllib.request.Request(f'http://localhost:8000/api/v1/tenants/{tenant_id}/control-plane/folders/tree', headers={'Authorization': 'Bearer local-dev-token'})
tree = json.loads(urllib.request.urlopen(req_tree).read().decode('utf-8'))
def find_f(nodes, name):
    for n in nodes:
        if name in n['name']: return n
        if 'children' in n and n['children']:
            found = find_f(n['children'], name)
            if found: return found
    return None

pft = find_f(tree, 'Payments')
print('PFT node:', pft['id'] if pft else None, pft['name'] if pft else None)

url = f'http://localhost:8000/api/v1/tenants/{tenant_id}/dashboard/executive?environment_name=DEV&time_range=7d&include_subfolders=true&folder_id={pft["id"]}'
req_dash = urllib.request.Request(url, headers={'Authorization': 'Bearer local-dev-token'})
res = json.loads(urllib.request.urlopen(req_dash).read().decode('utf-8'))
print('KPIS:', json.dumps(res.get('kpis'), indent=2))
print('CHAIN:', json.dumps(res.get('execution_chain'), indent=2))
