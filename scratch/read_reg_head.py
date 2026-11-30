with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines[:100]):
    print(f'{i}: {line}', end='')
