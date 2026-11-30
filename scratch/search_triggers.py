import os
from pathlib import Path

studio_dir = Path("apps/web-studio/src")
for root, dirs, files in os.walk(studio_dir):
    for f in files:
        if f.endswith(".tsx") or f.endswith(".ts"):
            fp = Path(root) / f
            text = fp.read_text(encoding="utf-8", errors="ignore")
            matches = [l.strip() for l in text.splitlines() if "trigger" in l.lower()]
            if matches:
                print(f"{fp}: {len(matches)} matches")
                for m in matches[:3]:
                    print(f"   {m[:90]}")
