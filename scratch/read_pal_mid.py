with open('apps/web-studio/src/components/designer-framework/UniversalPalette.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(70, 110):
    print(f"{j+1}: {lines[j]}", end='')
