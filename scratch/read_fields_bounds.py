with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("--- Start of schema.fields.map ---")
for j in range(1614, 1635):
    print(f"{j+1}: {lines[j]}", end='')

print("\n--- End of properties tab ---")
for j in range(2075, 2105):
    print(f"{j+1}: {lines[j]}", end='')
