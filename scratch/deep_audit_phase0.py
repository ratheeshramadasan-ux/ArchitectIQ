import sys
import os
import inspect
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, os.path.abspath('apps/api'))

import models
from database import SessionLocal

print("=== CHECKING PERSISTENCE MODELS ===")
db_models = [m for m in dir(models) if isinstance(getattr(models, m), type) and issubclass(getattr(models, m), models.Base) and getattr(models, m) is not models.Base]
print(f"Total SQLAlchemy Models in models.py: {len(db_models)}")
for m in sorted(db_models):
    tbl = getattr(getattr(models, m), '__tablename__', None)
    if any(k in m.lower() or (tbl and k in tbl.lower()) for k in ('user', 'group', 'role', 'folder', 'project', 'approval', 'task', 'sla', 'timer', 'queue', 'audit')):
        print(f"  - {m} (table: {tbl})")

print("\n=== CHECKING APIS IN MAIN.PY / ROUTERS ===")
import main
app = main.app
routes = []
for route in app.routes:
    if hasattr(route, 'path'):
        routes.append((route.path, getattr(route, 'methods', None)))

print(f"Total API Routes in app: {len(routes)}")
relevant_routes = [r for r in routes if any(k in r[0].lower() for k in ('user', 'group', 'role', 'folder', 'project', 'approval', 'task', 'sla', 'run', 'queue'))]
print(f"Relevant Routes ({len(relevant_routes)}):")
for path, methods in sorted(relevant_routes)[:25]:
    print(f"  {methods} {path}")

print("\n=== CHECKING TEMPORAL / WORKFLOW ENGINES ===")
import execution_engine
print("Execution engine functions:", [f for f in dir(execution_engine) if f.startswith('execute_') or f.startswith('trigger_') or 'task' in f or 'approval' in f])

print("\n=== CHECKING EVIDENCE & AUDIT SERVICES ===")
import evidence_service
print("Evidence service:", dir(evidence_service))
