with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("Lines 1488 to 1545:")
for j in range(1488, 1545):
    print(f"{j+1}: {lines[j]}", end='')
