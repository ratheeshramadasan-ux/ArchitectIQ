import sys
from pathlib import Path

base_file = Path("scratch/ManageFoldersStudio_base_3646.tsx")
target_file = Path("scratch/reassembled_ManageFoldersStudio.tsx")

code = base_file.read_text(encoding="utf-8")
print(f"Base file read: {len(code)} characters, {len(code.splitlines())} lines")

start_marker = "{/* VIEW 2B: RESOURCES -> LIBRARIES / ASSETS / CREDENTIALS */}"
end_marker = "{governanceSubNav === 'Audit Logs' && ("
final_marker = "    </div>\n  )\n}"

print(f"start_marker in code: {start_marker in code}")
print(f"end_marker in code: {end_marker in code}")
print(f"final_marker in code: {final_marker in code}")
