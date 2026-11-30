from pathlib import Path

text = Path("apps/web-studio/src/components/designer-framework/UniversalProjectExplorer.tsx").read_text(encoding="utf-8")
for i, line in enumerate(text.splitlines()):
    if any(k in line.lower() for k in ["trigger", "schedule", "job", "maintenance"]):
        print(f"L{i+1}: {line.strip()[:100]}")
