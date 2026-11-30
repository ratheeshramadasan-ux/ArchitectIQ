import sys
import os
sys.path.insert(0, os.path.abspath('apps/api'))
from activity_registry import ACTIVITIES_CATALOG

print("ALL CATEGORIES:")
cats = {}
for a in ACTIVITIES_CATALOG:
    cats.setdefault(a.category, []).append(a)

for c, items in sorted(cats.items()):
    print(f"{c}: {len(items)} activities")

print("\n--- ACTIVITIES IN TRIGGERS & EVENTS ---")
for a in cats.get("Triggers & Events", []):
    print(f"  {a.id} ({a.name}): handler={a.execution_handler}, props={[p.name for p in a.properties]}")

print("\n--- ANY ACTIVITY WITH 'TRIGGER' OR 'START' OR 'EVENT' ---")
for a in ACTIVITIES_CATALOG:
    if any(k in a.id.lower() or k in a.name.lower() for k in ['trigger', 'event', 'start', 'schedule', 'webhook', 'poll', 'watch']):
        print(f"  [{a.category}] {a.id} ({a.name})")

