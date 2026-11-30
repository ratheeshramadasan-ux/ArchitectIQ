with open('apps/web-studio/src/components/designer-framework/UniversalProjectExplorer.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'artifacts' in line.lower() and ('fetch' in line or 'setArtifacts' in line or 'map(' in line):
        for j in range(max(0, i-5), min(len(lines), i+35)):
            print(f'{j}: {lines[j]}', end='')
        break
