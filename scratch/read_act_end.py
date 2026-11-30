with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print(f"Total lines: {len(lines)}")
for j in range(len(lines)-40, len(lines)):
    print(f"{j+1}: {lines[j]}", end='')
