with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
    text = f.read()

import re
from collections import Counter
matches = re.findall(r'category="([^"]+)"', text)
counts = Counter(matches)
print('Total categories:', len(counts))
for cat, cnt in sorted(counts.items()):
    print(f'{cat}: {cnt}')
