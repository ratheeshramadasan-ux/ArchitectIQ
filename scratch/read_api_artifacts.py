with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
    text = f.read()

import re
matches = [m.start() for m in re.finditer(r'/artifacts', text)]
for idx in matches[:5]:
    print(text[max(0, idx-40):min(len(text), idx+200)])
    print('---')
