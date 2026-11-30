with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'data-testid={`bind-asset-btn-${field.name}`}' in line:
        for j in range(max(0, i-10), min(len(lines), i+30)):
            print(f"{j+1}: {lines[j]}", end='')
        break
