with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'if (field.type === \'textarea\') {' in line:
        for j in range(i, i+30):
            print(f"{j+1}: {lines[j]}", end='')
        break
