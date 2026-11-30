with open('apps/web-studio/src/components/designer-framework/ProcessCaptureEditor.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(230, 320):
    if i < len(lines):
        print(f'{i}: {lines[i]}', end='')
