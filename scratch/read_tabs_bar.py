with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(1940, 2015):
    if i < len(lines):
        print(f'{i}: {lines[i]}', end='')
