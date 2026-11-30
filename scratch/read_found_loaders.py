from pathlib import Path

content = Path("scratch/found_loaders.txt").read_text(encoding="utf-8")
print(f"Length of recovered loaders: {len(content)}")
lines = content.splitlines()
for i in range(min(120, len(lines))):
    print(lines[i])
