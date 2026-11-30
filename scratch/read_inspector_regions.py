with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for start, end in [(4530, 4560), (4860, 4890), (4970, 5000), (5420, 5480)]:
    print(f"\n--- LINES {start} TO {end} ---")
    for idx in range(start - 1, min(len(lines), end)):
        print(f"{idx+1}: {lines[idx]}", end="")
