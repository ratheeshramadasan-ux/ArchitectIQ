with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

for tab in ['governance', 'reliability', 'execution']:
    idx = text.find(f"'{tab}'")
    print(f"Tab '{tab}' found at: {idx}")

idx_gov = text.find("activeTab === 'governance'")
if idx_gov != -1:
    print("\n--- GOVERNANCE SECTION ---")
    print(text[idx_gov:idx_gov+1500])

idx_rel = text.find("activeTab === 'reliability'")
if idx_rel != -1:
    print("\n--- RELIABILITY SECTION ---")
    print(text[idx_rel:idx_rel+1500])
