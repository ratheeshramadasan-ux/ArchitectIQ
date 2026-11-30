from pathlib import Path

lines = Path("apps/web-studio/src/ManageFoldersStudio.tsx").read_text(encoding="utf-8").splitlines()
print("Top 25 lines:")
for i in range(25):
    print(f"L{i+1}: {lines[i]}")

print("\nLines 150-170:")
for i in range(150, 170):
    print(f"L{i+1}: {lines[i]}")
