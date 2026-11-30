from pathlib import Path

lines = Path("scratch/patch_manage_folders_submenus.py").read_text(encoding="utf-8").splitlines()
for i in range(250, min(400, len(lines))):
    print(f"L{i+1}: {lines[i]}")
