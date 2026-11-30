with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(40):
    print(f"{i+1}: {lines[i]}", end='')
