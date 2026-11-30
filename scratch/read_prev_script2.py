with open('scratch/verify_auto_alignment_and_clean_connectors.cjs', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for j in range(25, 70):
    print(f"{j+1}: {lines[j]}", end='')
