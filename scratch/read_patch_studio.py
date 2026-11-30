from pathlib import Path

text = Path("scratch/patch_manage_folders_studio.py").read_text(encoding="utf-8")
for line in text.splitlines()[:50]:
    print(line)
