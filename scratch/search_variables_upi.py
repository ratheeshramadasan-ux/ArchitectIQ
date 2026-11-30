with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

import re
matches = [m.start() for m in re.finditer(r'variable', text, re.IGNORECASE)]
print(f"Total occurrences of 'variable': {len(matches)}")
for idx in matches[:10]:
    start = max(0, idx - 40)
    end = min(len(text), idx + 60)
    print("---", text[start:end].replace('\n', ' '))
