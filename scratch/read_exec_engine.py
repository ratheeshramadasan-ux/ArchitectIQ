from pathlib import Path

content = Path("apps/api/execution_engine.py").read_text(encoding="utf-8")
print(f"Total lines in execution_engine.py: {len(content.splitlines())}")
for line in content.splitlines()[:60]:
    print(line)
