import sys
import os
import json
from collections import defaultdict

sys.path.insert(0, os.path.abspath('apps/api'))
from activity_registry import ACTIVITIES_CATALOG

print(f"Total Activities in ACTIVITIES_CATALOG: {len(ACTIVITIES_CATALOG)}")

# 1. Scope capable activities
scope_capable = [a for a in ACTIVITIES_CATALOG if a.owns_scope]
print(f"\nScope-capable activities in registry ({len(scope_capable)}):")
for a in scope_capable:
    print(f"  - {a.id} ({a.name}): category={a.category}, regions={a.regions}")

# 2. Categories
cats = defaultdict(list)
for a in ACTIVITIES_CATALOG:
    cats[a.category].append(a)
print(f"\nTotal Categories: {len(cats)}")

# 3. Screenshot activities
screenshot_acts = [a for a in ACTIVITIES_CATALOG if 'SCREEN' in a.id or 'CAPTURE' in a.id or 'screenshot' in a.name.lower()]
print(f"\nScreenshot/Capture related activities ({len(screenshot_acts)}):")
for a in screenshot_acts:
    print(f"  - {a.id} ({a.name}): category={a.category}, props={[p.name for p in a.properties]}")

# 4. Start & Trigger activities
trigger_acts = [a for a in ACTIVITIES_CATALOG if 'START' in a.id or 'TRIGGER' in a.id or a.category in ['Triggers', 'Start and Triggers', 'Flow Control'] and ('trigger' in a.name.lower() or 'start' in a.name.lower() or a.id.startswith('TRG_') or a.id.startswith('FLOW_START'))]
print(f"\nStart & Trigger activities ({len(trigger_acts)}):")
for a in trigger_acts:
    print(f"  - {a.id} ({a.name}): category={a.category}, kind={a.execution_kind}, handler={a.execution_handler}, props={len(a.properties)}")

