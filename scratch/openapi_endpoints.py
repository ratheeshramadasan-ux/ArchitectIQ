import sys
import os
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, os.path.abspath('apps/api'))

import main
openapi = main.app.openapi()
paths = openapi.get("paths", {})
print(f"Total OpenAPI endpoint paths: {len(paths)}")

for kw in ['approval', 'human_task', 'task', 'user', 'role', 'folder', 'project', 'sla', 'queue', 'run']:
    matching = [p for p in paths.keys() if kw in p.lower()]
    print(f"\nKeyword '{kw}' ({len(matching)} paths):")
    for p in matching[:8]:
        methods = list(paths[p].keys())
        print(f"  {methods} {p}")
