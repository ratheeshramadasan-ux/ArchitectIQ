import sys
import os
import json
from collections import defaultdict

sys.path.insert(0, os.path.abspath('apps/api'))
from activity_registry import ACTIVITIES_CATALOG

print(f"Total Activities: {len(ACTIVITIES_CATALOG)}")

by_cat = defaultdict(list)
for a in ACTIVITIES_CATALOG:
    by_cat[a.category].append(a)

for cat in sorted(by_cat.keys()):
    items = by_cat[cat]
    print(f"\n### Category: {cat} ({len(items)} activities)")
    for a in items:
        scope_str = f" [SCOPE: {','.join(a.regions)}]" if a.owns_scope else ""
        print(f"  * `{a.id}`: {a.name} (Kind: {a.execution_kind}, Handler: {a.execution_handler}, Inputs: {len(a.inputs)}, Outputs: {len(a.outputs)}, Props: {len(a.properties)}){scope_str}")
