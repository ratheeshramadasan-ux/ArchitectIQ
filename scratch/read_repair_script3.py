with open('scratch/verify_clean_repaired_studio.cjs', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(75, 125):
    print(f"{j+1}: {lines[j]}", end='')
