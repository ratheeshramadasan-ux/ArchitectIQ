from pathlib import Path

content = Path("apps/api/models.py").read_text(encoding="utf-8")
lines = content.splitlines()

for i in range(1710, 1845):
    if i < len(lines):
        print(f"L{i+1}: {lines[i]}")
