import os

files_to_check = [
    'apps/api/execution_engine.py',
    'apps/api/models.py',
    'apps/api/flow_studio_v4.py',
    'apps/api/workflow_designer.py',
    'apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx',
    'apps/web-studio/src/ApprovalsInbox.tsx',
]

for p in files_to_check:
    if os.path.exists(p):
        with open(p, 'r', encoding='utf-8', errors='ignore') as f:
            lines = f.readlines()
            found = []
            for i, line in enumerate(lines):
                if any(k in line.lower() for k in ('assignee_role', 'human_approval', 'human_task', 'approval')):
                    found.append((i+1, line.strip()))
            print(f"=== {p} ({len(found)} matches) ===")
            for lno, text in found[:10]:
                print(f"  L{lno}: {text[:100]}")
    else:
        print(f"Missing: {p}")
