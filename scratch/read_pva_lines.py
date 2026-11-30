with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(1010, 1060):
    if 'isProjectViewActive' in lines[i]:
        for j in range(max(0, i-5), min(len(lines), i+30)):
            print(f'{j}: {lines[j]}', end='')
        break
