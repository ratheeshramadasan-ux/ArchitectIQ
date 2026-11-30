with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
    text = f.read()

import re
matches = re.findall(r'id="([^"]+)",\s+name="([^"]+)",\s+category="Desktop & Browser"', text)
for aid, name in matches:
    print(f'{aid}: {name}')
