from pathlib import Path

content = Path("scratch/found_credModal.txt").read_text(encoding="utf-8")
lines = content.splitlines()
for i in range(120, len(lines)):
    print(lines[i])
