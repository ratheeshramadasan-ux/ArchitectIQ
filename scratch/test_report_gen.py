import json
import os
from collections import defaultdict

with open('scratch/v30_audit_summary.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

acts = data['activities']

# Group by Category
cats = defaultdict(list)
for a in acts:
    cats[a['category']].append(a)

print(f"Categories count: {len(cats)}")
