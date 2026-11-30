with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for lnum in [4370, 4548, 4878, 4983, 5433, 5470]:
    # search backwards for if (field.type
    for j in range(lnum, max(0, lnum - 40), -1):
        if 'if (field.type' in lines[j] or 'if (' in lines[j]:
            print(f"Line {lnum} is inside: {lines[j].strip()}")
            break
