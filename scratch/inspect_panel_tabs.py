with open('apps/web-studio/src/components/designer-framework/UniversalCanvasPropertiesPanel.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

import re
matches = re.findall(r"useState<[^>]+>\('([^']+)'\)", text)
print("useState defaults:", matches)

matches2 = re.findall(r"activeTab === '([^']+)'", text)
print("activeTab checks:", set(matches2))
