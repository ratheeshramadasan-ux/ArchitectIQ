from pathlib import Path

content = Path("apps/api/main.py").read_text(encoding="utf-8")
lines = content.splitlines()
for i in range(20, min(55, len(lines))):
    print(f"L{i+1}: {lines[i]}")
