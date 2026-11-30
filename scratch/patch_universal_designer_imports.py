import re

with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Update imports
old_import = "from pydantic import BaseModel, Field"
new_import = """from pydantic import BaseModel, Field
from activity_registry import ACTIVITIES_CATALOG, get_activities_by_category, get_activity_by_id
from database import SessionLocal
from models import (
    WorkflowDefinition,
    WorkflowRun,
    WorkflowStepRun,
    AIAgent,
    DocumentSchema,
    CaptureSession,
    FlowRegistryItem,
    Project,
    Folder,
)"""

if old_import in code:
    code = code.replace(old_import, new_import, 1)
    print("Replaced imports")
else:
    print("Old import not found")

with open('apps/api/universal_designer.py', 'w', encoding='utf-8') as f:
    f.write(code)
