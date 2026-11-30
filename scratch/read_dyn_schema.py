with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'setDynamicActivitySchema' in line:
        for j in range(max(0, i-20), min(len(lines), i+10)):
            print(f"{j+1}: {lines[j]}", end='')
