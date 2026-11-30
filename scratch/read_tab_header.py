with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(2045, 2085):
    print(f'{i}: {lines[i]}', end='')
