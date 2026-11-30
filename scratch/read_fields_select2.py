with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("Lines 1540 to 1600:")
for j in range(1539, 1600):
    print(f"{j+1}: {lines[j]}", end='')
