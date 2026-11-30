with open('apps/web-studio/src/components/designer-framework/UniversalPalette.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(1, 45):
    print(lines[i], end='')
