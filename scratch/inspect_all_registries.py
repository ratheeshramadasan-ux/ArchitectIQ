import sys, os, json
sys.path.insert(0, os.path.abspath('apps/api'))

import activity_registry
import activity_sdk

print("=== 1. ACTIVITIES_CATALOG from activity_registry.py ===")
catalog = activity_registry.ACTIVITIES_CATALOG
print(f"Total count: {len(catalog)}")

ids = set()
duplicates = []
categories = {}
subcategories = {}
status_dist = {}
execution_handlers = {}
for act in catalog:
    if act.id in ids:
        duplicates.append(act.id)
    ids.add(act.id)
    categories[act.category] = categories.get(act.category, 0) + 1
    sub = getattr(act, 'subcategory', None) or 'None'
    subcategories[f"{act.category} -> {sub}"] = subcategories.get(f"{act.category} -> {sub}", 0) + 1
    status_dist[act.status] = status_dist.get(act.status, 0) + 1
    h = act.execution_handler
    execution_handlers[h] = execution_handlers.get(h, 0) + 1

print(f"Unique IDs: {len(ids)}")
print(f"Duplicates in catalog: {duplicates}")
print(f"Total categories: {len(categories)}")
print(f"Status distribution: {status_dist}")
print(f"Unique execution handlers named: {len(execution_handlers)}")

print("\nCategory counts:")
for c, cnt in sorted(categories.items()):
    print(f"  {c}: {cnt}")

print("\nSample activity fields:")
sample = catalog[0]
for k, v in sample.model_dump().items():
    if k == 'properties':
        print(f"  properties count: {len(v)}")
        if v:
            print(f"    sample prop: {v[0]}")
    else:
        print(f"  {k}: {repr(v)[:80]}")

print("\n=== 2. ENHANCED_ACTIVITY_REGISTRY from activity_sdk.py ===")
enhanced = getattr(activity_sdk, 'ENHANCED_ACTIVITY_REGISTRY', {})
print(f"Total enhanced count: {len(enhanced)}")

print("\n=== 3. Execution Engine Handlers ===")
import execution_engine
eng_handlers = []
for attr in dir(execution_engine):
    val = getattr(execution_engine, attr)
    if callable(val) and (attr.startswith('execute_') or attr.startswith('handle_') or attr.startswith('step_') or 'activity' in attr.lower() or 'handler' in attr.lower()):
        eng_handlers.append(attr)
print(f"Found {len(eng_handlers)} potential handler functions in execution_engine.py:")
for h in eng_handlers[:20]:
    print(f"  {h}")

# Check if execution_engine has an activity dispatch map
dispatch_maps = [attr for attr in dir(execution_engine) if 'MAP' in attr or 'HANDLERS' in attr or 'REGISTRY' in attr or 'DISPATCH' in attr]
print(f"Dispatch maps in execution_engine: {dispatch_maps}")
for dm in dispatch_maps:
    val = getattr(execution_engine, dm)
    if isinstance(val, dict):
        print(f"  {dm}: dict with {len(val)} entries: {list(val.keys())[:10]}")
