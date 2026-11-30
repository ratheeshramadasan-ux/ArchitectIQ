with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(2080, 2105):
    print(f"{j+1}: {lines[j]}", end='')
