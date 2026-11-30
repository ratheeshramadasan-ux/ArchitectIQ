import sys, os, json
sys.path.insert(0, os.path.abspath('apps/api'))

import activity_registry

triggers = [a for a in activity_registry.ACTIVITIES_CATALOG if a.category == 'Triggers & Events']
data = {}
for t in triggers:
    data[t.id] = t.model_dump()

with open('scratch/triggers_detail.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2)

print("Saved scratch/triggers_detail.json")
for tid, t in data.items():
    print(f"\n--- {tid} ({t['name']}) ---")
    print(f"  upstream_pattern: {t.get('upstream_pattern')}")
    print(f"  execution_handler: {t.get('execution_handler')}")
    print(f"  inputs: {t.get('inputs')}")
    print(f"  outputs: {t.get('outputs')}")
    print("  properties:")
    for p in t.get('properties', []):
        print(f"    - {p.get('name')} ({p.get('type')}): default={p.get('default_value')} | required={p.get('required')}")
