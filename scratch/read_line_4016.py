from pathlib import Path

lines = Path("apps/web-studio/src/ManageFoldersStudio.tsx").read_text(encoding="utf-8").splitlines()
for i in range(4010, 4022):
    if i < len(lines):
        print(f"L{i+1}: {lines[i]}")
