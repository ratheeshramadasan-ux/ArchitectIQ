with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(len(lines)-60, len(lines)):
    line = lines[j]
    if 'activeTab === \'variables\'' in line:
        for k in range(j-20, j+15):
            print(f"{k+1}: {lines[k]}", end='')
        break
