import sys
import os
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, os.path.abspath('apps/api'))

import main
app = main.app

print("Total routes mounted on app:")
routes = []
for r in app.routes:
    path = getattr(r, 'path', None)
    methods = list(getattr(r, 'methods', []))
    name = getattr(r, 'name', '')
    if path:
        routes.append((path, methods, name))

print(f"Total routes: {len(routes)}")

keywords = ['task', 'approval', 'user', 'role', 'folder', 'project', 'sla', 'queue', 'run']
for kw in keywords:
    matching = [r for r in routes if kw in r[0].lower()]
    print(f"\nKeyword '{kw}' ({len(matching)} routes):")
    for p, m, n in matching[:6]:
        print(f"  {m} {p} -> {n}")
