with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print('Total lines:', len(lines))
for i in range(len(lines)-25, len(lines)):
    print(f'{i}: {lines[i]}', end='')
