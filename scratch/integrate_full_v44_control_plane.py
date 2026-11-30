import re
from pathlib import Path

target_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
content = target_path.read_text(encoding="utf-8")

# 1. Read recovered states and loaders
states_code = Path("scratch/found_credModal.txt").read_text(encoding="utf-8")
loaders_code = Path("scratch/found_loaders.txt").read_text(encoding="utf-8")
with open("scratch/patch_manage_folders_submenus.py", "r", encoding="utf-8") as f:
    patch_submenus = f.read()

# Extract crud_handlers from patch_manage_folders_submenus.py
crud_start = patch_submenus.find("crud_handlers = '''") + len("crud_handlers = '''")
crud_end = patch_submenus.find("'''\n\ntarget_str =")
crud_handlers_code = patch_submenus[crud_start:crud_end]

# 2. Add states if not present
if "const [credentialsList, setCredentialsList]" not in content:
    content = content.replace("  // Operations & Observability State", states_code + "\n\n  // Operations & Observability State")
    print("Inserted recovered states!")

# 3. Add loaders if not present
if "const loadCredentials = useCallback" not in content:
    content = content.replace("  // Load Observability Metrics & Health", loaders_code + "\n\n  // Load Observability Metrics & Health")
    print("Inserted recovered loaders!")

# 4. Add crud handlers if not present
if "const handleSaveCredential = async" not in content:
    content = content.replace("  // Open Delete Modal & Pre-fetch blocker impact", crud_handlers_code + "\n\n  // Open Delete Modal & Pre-fetch blocker impact")
    print("Inserted CRUD handlers!")

# 5. Fix any duplicate or missing imports
# Make sure Archive, ArrowRightLeft, RotateCcw, Settings, FileText, etc. are properly imported
content = content.replace("import {\n  FolderTree,", "import {\n  FolderTree,\n  Archive,\n  ArrowRightLeft,\n  RotateCcw,\n  Settings,")
# Dedup imports
lines = content.splitlines()
import_end = 0
imported_names = set()
new_lines = []
in_import = False

for line in lines:
    if line.strip().startswith("import {"):
        in_import = True
        new_lines.append(line)
    elif in_import:
        if "} from 'lucide-react'" in line:
            in_import = False
            new_lines.append(line)
        else:
            name = line.strip().rstrip(",")
            if name and name not in imported_names:
                imported_names.add(name)
                new_lines.append(f"  {name},")
    else:
        new_lines.append(line)

content = "\n".join(new_lines)

# 6. Fix loadTree argument calls (loadTree accepts no arguments or optional string)
# Replace `loadTree(activeEnv)` with `loadTree()`
content = re.sub(r'loadTree\([^)]+\)', 'loadTree()', content)

# 7. In lucide-react, MoreHorizontal and Copy don't take title in strict typescript types
# Replace title="Folder Actions" on SVG with wrapper or data-testid
content = content.replace('title="Folder Actions"', 'data-tooltip="Folder Actions"')
content = content.replace('title="Copy path"', 'data-tooltip="Copy path"')

target_path.write_text(content, encoding="utf-8")
print("Integrated successfully!")
