import sys
import os
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, os.path.abspath('apps/api'))

import main

all_routes = []

def extract_routes(app_or_router, prefix=""):
    for r in app_or_router.routes:
        if hasattr(r, 'routes'):
            extract_routes(r, prefix + getattr(r, 'path', ''))
        elif hasattr(r, 'path'):
            all_routes.append((prefix + r.path, getattr(r, 'methods', set()), getattr(r, 'name', '')))

extract_routes(main.app)
print(f"Total endpoints across all mounted routers: {len(all_routes)}")

for kw in ['approval', 'human_task', 'task', 'user', 'role', 'folder', 'project', 'sla']:
    matching = [r for r in all_routes if kw in r[0].lower()]
    print(f"\nKeyword '{kw}' ({len(matching)} endpoints):")
    for p, m, n in matching[:8]:
        print(f"  {m} {p} -> {n}")
