import sys, os, inspect, json
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

import activity_registry
import execution_engine
import activity_sdk

catalog = getattr(activity_registry, 'ACTIVITIES_CATALOG', [])
print(f"Total in-memory catalog activities: {len(catalog)}")

# Analyze catalog schema / keys
if catalog:
    first = catalog[0]
    print(f"Catalog entry keys: {list(first.__dict__.keys()) if hasattr(first, '__dict__') else list(first.keys())}")

# Collect categories and studio affiliations
categories = {}
execution_types = {}
for act in catalog:
    # act might be an ActivityDefinition dataclass or dict
    if hasattr(act, '__dict__'):
        d = act.__dict__
    else:
        d = act
    cat = d.get('category', 'UNCATEGORIZED')
    categories[cat] = categories.get(cat, 0) + 1
    
    ht = d.get('execution_handler', 'NONE')
    execution_types[ht] = execution_types.get(ht, 0) + 1

print(f"\n--- 28 CATEGORIES BREAKDOWN ({len(categories)} categories) ---")
for cat, count in sorted(categories.items()):
    print(f"  {cat}: {count}")

# Check execution_engine dispatch mechanism
print("\n--- EXECUTION ENGINE DISPATCH METHODS ---")
with open('apps/api/execution_engine.py', 'r', encoding='utf-8') as f:
    engine_src = f.read()

# Let's see how execution_engine executes steps:
# Look for execute_node, execute_step, or dispatch
import re
step_handlers = re.findall(r'def\s+execute_(\w+)', engine_src)
print(f"execute_* methods in execution_engine: {step_handlers}")

# Check ActivityRegistry methods
reg_methods = [m for m in dir(activity_registry.ActivityRegistry) if not m.startswith('_')]
print(f"ActivityRegistry methods: {reg_methods}")

# Check activity_sdk capabilities
sdk_methods = [m for m in dir(activity_sdk) if not m.startswith('_')]
print(f"activity_sdk exports: {sdk_methods}")

# How many activities have real execution handlers vs UI definitions?
# Let's inspect ActivityRegistry.get_execution_handler or execute
real_exec_count = 0
mock_count = 0
missing_count = 0
for act in catalog:
    d = act.__dict__ if hasattr(act, '__dict__') else act
    handler_name = d.get('execution_handler')
    act_id = d.get('id')
    
    # Check if handler function exists in activity_registry or execution_engine
    if hasattr(activity_registry, str(handler_name)):
        real_exec_count += 1
    elif hasattr(execution_engine, str(handler_name)):
        real_exec_count += 1
    elif handler_name:
        mock_count += 1
    else:
        missing_count += 1

print(f"\nHandler Verification:")
print(f"  Real python functions matching execution_handler: {real_exec_count}")
print(f"  Named execution_handler string (e.g. system handler / worker contract): {mock_count}")
print(f"  Missing execution_handler: {missing_count}")

