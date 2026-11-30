with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(1800, 1855):
    print(f"{j+1}: {lines[j]}", end='')
