with open('apps/web-studio/src/components/designer-framework/UniversalPalette.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines[:120]):
    print(f"{i+1}: {line}", end='')
