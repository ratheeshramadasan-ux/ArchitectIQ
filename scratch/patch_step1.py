import re
from pathlib import Path

tsx_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
css_path = Path("apps/web-studio/src/ManageFoldersStudio.css")

tsx_code = tsx_path.read_text(encoding="utf-8")
css_code = css_path.read_text(encoding="utf-8")

# 1. Update lucide-react imports if needed
if "SlidersHorizontal" not in tsx_code:
    tsx_code = tsx_code.replace(
        "import {\n  FolderTree,",
        "import {\n  FolderTree,\n  Settings,\n  Activity,\n  FileText,\n  GitFork,\n  DollarSign,\n  SlidersHorizontal,\n  Shield,\n  Undo2,\n  Terminal,\n  Gauge,"
    )

# 2. Update OperationsSubNav type
old_op_type = "const [operationsSubNav, setOperationsSubNav] = useState<\n    'Jobs' | 'Schedules' | 'Runtime' | 'Maintenance' | 'Errors' | 'Telemetry' | 'Logs & Traces' | 'Cost & Capacity'\n  >('Errors')"
new_op_type = """export type OperationsSubNavType =
  | 'Jobs'
  | 'Schedules'
  | 'Runtime'
  | 'Maintenance'
  | 'Cost & Capacity'
  | 'Errors'
  | 'Metrics & Health'
  | 'Logs'
  | 'Traces'

  const [operationsSubNav, setOperationsSubNav] = useState<OperationsSubNavType>('Jobs')"""
tsx_code = tsx_code.replace(old_op_type, new_op_type)

print("Updated lucide imports and operationsSubNav type")
tsx_path.write_text(tsx_code, encoding="utf-8")
