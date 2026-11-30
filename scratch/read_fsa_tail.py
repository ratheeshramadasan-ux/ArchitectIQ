with open('apps/web-studio/src/components/designer-framework/adapters/FlowStudioAdapter.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print(f"Total lines in FlowStudioAdapter: {len(lines)}")
for j in range(len(lines)-35, len(lines)):
    print(f"{j+1}: {lines[j]}", end='')
