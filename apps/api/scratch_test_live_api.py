import json, urllib.request

def post_json(url, data):
    req = urllib.request.Request(url, data=json.dumps(data).encode(), headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode())

def get_json(url, token):
    req = urllib.request.Request(url, headers={'Authorization': f'Bearer {token}'})
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode())

login_res = post_json('http://localhost:8000/api/v1/auth/native/login', {'email': 'admin@architectiq.io', 'password': 'ArchitectIQ@2026!'})
token = login_res['access_token']

orgs = get_json('http://localhost:8000/api/v1/control-plane/organizations', token)
print('CONTROL PLANE ORGS:', json.dumps(orgs, indent=2))

tenants = get_json('http://localhost:8000/api/v1/me/tenants', token)
print('\nME TENANTS:', json.dumps(tenants, indent=2))
