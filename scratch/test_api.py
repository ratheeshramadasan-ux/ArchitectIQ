import urllib.request
import json
import time

time.sleep(2)
with urllib.request.urlopen('http://localhost:8000/designer/activities/MESSAGE_BOX') as res:
    mb = json.loads(res.read().decode('utf-8'))
    print('MESSAGE_BOX properties:')
    for p in mb['properties']:
        print(f" - {p['name']}: type={p['type']}, options={len(p['options']) if p.get('options') else None}")

with urllib.request.urlopen('http://localhost:8000/designer/activities/GET_CREDENTIAL') as res:
    gc = json.loads(res.read().decode('utf-8'))
    print('GET_CREDENTIAL properties:')
    for p in gc['properties']:
        print(f" - {p['name']}: type={p['type']}, options={len(p['options']) if p.get('options') else None}")
