from activity_registry import ACTIVITIES_CATALOG
from collections import Counter

print(f"Total activities in catalog: {len(ACTIVITIES_CATALOG)}")
counts = Counter(a.category for a in ACTIVITIES_CATALOG)
print(f"Total categories: {len(counts)}")
for cat, count in sorted(counts.items(), key=lambda x: -x[1]):
    print(f"  - {cat}: {count} activities")
