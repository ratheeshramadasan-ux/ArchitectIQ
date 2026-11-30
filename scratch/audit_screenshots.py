import sys
import os
sys.path.insert(0, os.path.abspath('apps/api'))
from activity_registry import ACTIVITIES_CATALOG

cat_screens = [a for a in ACTIVITIES_CATALOG if a.category == "Screenshot & Screen Capture"]
print(f"Total in 'Screenshot & Screen Capture': {len(cat_screens)}")
for i, a in enumerate(cat_screens):
    print(f"\n{i+1}. ID: {a.id}")
    print(f"   Name: {a.name}")
    print(f"   Description: {a.description}")
    print(f"   Handler: {a.execution_handler}, Kind: {a.execution_kind}")
    print(f"   Properties ({len(a.properties)}): {[p.name for p in a.properties]}")
    for p in a.properties:
        print(f"     * {p.name} ({p.type}): default={p.default_value}, required={p.required}")
    print(f"   Inputs: {a.inputs}")
    print(f"   Outputs: {a.outputs}")
