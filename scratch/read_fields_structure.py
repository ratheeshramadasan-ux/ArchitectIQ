with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(1677, 2155):
    line = lines[i]
    if line.startswith('              if (') or line.startswith('              return ('):
        print(f"{i+1}: {line.strip()}")
