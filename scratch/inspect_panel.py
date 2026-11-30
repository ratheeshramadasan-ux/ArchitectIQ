with open('apps/web-studio/src/components/designer-framework/UniversalCanvasPropertiesPanel.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

import re
tabs = re.findall(r"activeSection === '([^']+)'", text)
print("activeSection tabs:", set(tabs))

features = ['profile', 'impact', 'retry', 'budget', 'mandatory', 'constraint', 'effective']
for feat in features:
    matches = len(re.findall(feat, text, re.IGNORECASE))
    print(f"Feature '{feat}': {matches} occurrences")
