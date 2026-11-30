with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(1370, 1395):
    print(f"{j+1}: {lines[j]}", end='')
