with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'get_enhanced_activity' in line:
        print(f"Line {i+1}: {line}", end='')
