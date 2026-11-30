from pathlib import Path

content = Path("scratch/found_credModal.txt").read_text(encoding="utf-8")
print(f"Length of recovered content: {len(content)}")
lines = content.splitlines()
for i in range(min(120, len(lines))):
    print(lines[i])
