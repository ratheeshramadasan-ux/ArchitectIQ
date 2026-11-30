import sys
import os
import json

sys.path.insert(0, os.path.abspath('apps/api'))
from activity_registry import ACTIVITIES_CATALOG

human_acts = [a for a in ACTIVITIES_CATALOG if a.category == 'Human Tasks']
print(f"Found {len(human_acts)} Human Task activities in activity_registry.py:\n")
for a in human_acts:
    print(f"### Activity: {a.id} ({a.name})")
    print(f"Category: {a.category} | Subcategory: {a.subcategory} | Studio: {a.studio}")
    print(f"Execution Kind: {a.execution_kind} | Handler: {a.execution_handler} | Status: {a.status}")
    print(f"Inputs: {[i['name'] for i in a.inputs]}")
    print(f"Outputs: {[o['name'] for o in a.outputs]}")
    print(f"Properties ({len(a.properties)}):")
    for p in a.properties:
        opts = [o['value'] for o in p.options] if p.options else None
        print(f"  - `{p.name}` ({p.type}): label='{p.label}', default={p.default_value}, required={p.required}, options={opts}")
    print()
