with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("Lines 1870 to 1965:")
for j in range(1869, min(len(lines), 1970)):
    print(f"{j+1}: {lines[j]}", end='')
