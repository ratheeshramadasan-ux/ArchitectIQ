import sys, os, json
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from database import SessionLocal
from sqlalchemy import text

db = SessionLocal()

# 1. Audit flow_registry_items table in PostgreSQL
fri_cols = [dict(r) for r in db.execute(text("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'flow_registry_items'")).mappings().all()]
fri_count = db.execute(text("SELECT count(*) FROM flow_registry_items")).scalar()
fri_sample = [dict(r) for r in db.execute(text("SELECT * FROM flow_registry_items LIMIT 5")).mappings().all()]

print(f"=== Database Table: flow_registry_items ===")
print(f"Columns: {[c['column_name'] for c in fri_cols]}")
print(f"Total rows in flow_registry_items: {fri_count}")
for s in fri_sample:
    print("  Sample row:", s)

# 2. Audit activity_registry.py
import activity_registry
catalog = getattr(activity_registry, 'ACTIVITIES_CATALOG', [])
print(f"\n=== activity_registry.py ===")
print(f"Total activities in ACTIVITIES_CATALOG: {len(catalog)}")
categories = {}
for act in catalog:
    cat = act.get('category', 'Uncategorized')
    categories[cat] = categories.get(cat, 0) + 1
print(f"Categories ({len(categories)}):")
for cat, cnt in sorted(categories.items()):
    print(f"  {cat}: {cnt}")

# 3. Audit activity_sdk.py
try:
    import activity_sdk
    enhanced = getattr(activity_sdk, 'ENHANCED_ACTIVITY_REGISTRY', {})
    print(f"\n=== activity_sdk.py ===")
    print(f"Total enhanced activities: {len(enhanced)}")
except Exception as e:
    print(f"\nError importing activity_sdk: {e}")

# 4. Audit execution_engine.py handlers
try:
    import execution_engine
    handlers = [attr for attr in dir(execution_engine) if attr.startswith('execute_') or attr.startswith('handle_') or 'step' in attr.lower()]
    print(f"\n=== execution_engine.py ===")
    print(f"Potential handlers/step runners: {handlers}")
except Exception as e:
    print(f"\nError importing execution_engine: {e}")
