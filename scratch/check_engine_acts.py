import re

with open("apps/api/execution_engine.py", "r", encoding="utf-8") as f:
    content = f.read()

# Find all uppercase string literals matching ACTIVITY_ IDs or node types
matches = set(re.findall(r'["\']([A-Z0-9_]{3,40})["\']', content))
print(f"Total potential activity references in execution_engine.py: {len(matches)}")

from dotenv import load_dotenv
load_dotenv("apps/api/.env")
import sys
sys.path.insert(0, "apps/api")
from activity_registry import ACTIVITIES_CATALOG

cat_ids = {a.id for a in ACTIVITIES_CATALOG}
found_in_engine = sorted(matches.intersection(cat_ids))
print(f"Activities explicitly referenced in execution_engine.py ({len(found_in_engine)}):")
for act in found_in_engine:
    print(" ", act)

