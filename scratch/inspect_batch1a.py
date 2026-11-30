import sys
import os
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, 'apps/api')
from activity_registry import ACTIVITIES_CATALOG

trigger_ids = [
    'FLOW_START', 'TRG_MANUAL_START', 'TRG_SCHEDULE_CRON', 'TRG_WEBHOOK',
    'TRG_QUEUE_MESSAGE', 'TRG_FILE_ARRIVAL', 'TRG_EMAIL_RECEIVED',
    'TRG_DATABASE_EVENT', 'TRG_BUSINESS_EVENT', 'TRG_DOCUMENT_ARRIVAL',
    'TRG_CHILD_WORKFLOW_TRIGGER'
]

batch_1a = [a for a in ACTIVITIES_CATALOG if a.id in trigger_ids]

for a in batch_1a:
    print(f"\n==========================================")
    print(f"ACTIVITY: {a.id} ({a.name})")
    print(f"Category: {a.category}")
    print(f"Kind: {a.execution_kind}, Handler: {a.execution_handler}")
    print(f"Description: {a.description}")
    print(f"Properties ({len(a.properties)}):")
    for p in a.properties:
        print(f"  - {p.name} [{p.type}]: label='{p.label}', default={p.default_value}, required={p.required}, options={p.options}")
    print(f"Inputs ({len(a.inputs)}):")
    for x in a.inputs:
        print(f"  - {x}")
    print(f"Outputs ({len(a.outputs)}):")
    for x in a.outputs:
        print(f"  - {x}")
