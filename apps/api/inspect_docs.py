from activity_registry import ACTIVITIES_CATALOG

for a in ACTIVITIES_CATALOG:
    if "doc" in a.category.lower() or "pdf" in a.name.lower() or "pdf" in a.id.lower():
        print(f"[{a.category}] {a.id}: {a.name}")
