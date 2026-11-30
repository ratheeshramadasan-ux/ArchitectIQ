with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(1985, 2010):
    print(f"{j+1}: {lines[j]}", end='')

print("---")
for j in range(2150, 2170):
    print(f"{j+1}: {lines[j]}", end='')
