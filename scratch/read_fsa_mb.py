with open('apps/web-studio/src/components/designer-framework/adapters/FlowStudioAdapter.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(210, 260):
    print(f"{j+1}: {lines[j]}", end='')
