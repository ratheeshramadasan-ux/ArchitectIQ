with open('scratch/verify_connector_overlay_fix.cjs', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(25, 65):
    print(f"{j+1}: {lines[j]}", end='')
