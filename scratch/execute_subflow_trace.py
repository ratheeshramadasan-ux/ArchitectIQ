import urllib.request
import json

BASE_URL = 'http://127.0.0.1:8000'
TENANT_ID = '6b0db258-a561-46ae-9772-baa50cc0732a'
PROJECT_ID = '4f1b6403-6934-4518-a378-1fa4fd6500ed'
WORKFLOW_ID = 'ff766654-81bb-4149-ade8-ef603fe92482'

print("--- Executing Parent Workflow with Nested Subflow Call via API ---")

exec_payload = {
    "studio_id": "flow",
    "artifact_id": WORKFLOW_ID,
    "project_id": PROJECT_ID,
    "environment": "DEV",
    "variables": [
        {"name": "claimPayload", "defaultValue": "{\"claimId\": \"CLM-9921\", \"amount\": 450.00}", "type": "string", "scope": "WORKFLOW"}
    ],
    "nodes": [
        {"id": "node-g11-start", "type": "TRIGGER", "data": {"label": "Start Trigger", "nodeType": "TRIGGER"}},
        {"id": "node-subflow-call", "type": "SUBFLOW", "data": {"label": "Execute Ingestion Subflow", "activity_id": "FLOW_SUBFLOW_CALL", "nodeType": "SUBFLOW_CALL", "config": {"subflow_id": "subflow-ingest-8821", "version": 1, "argument_mapping": {"claimPayload": "variables.claimPayload"}}}},
        {"id": "node-g11-audit", "type": "ACTION", "data": {"label": "Audit Log", "nodeType": "ACTION"}},
        {"id": "node-g11-end", "type": "TERMINATE", "data": {"label": "Complete", "nodeType": "TERMINATE"}}
    ],
    "edges": [
        {"id": "e1", "source": "node-g11-start", "target": "node-subflow-call"},
        {"id": "e2", "source": "node-subflow-call", "target": "node-g11-audit"},
        {"id": "e3", "source": "node-g11-audit", "target": "node-g11-end"}
    ]
}

req = urllib.request.Request(
    f"{BASE_URL}/designer/execute?tenant_id={TENANT_ID}",
    data=json.dumps(exec_payload).encode('utf-8'),
    headers={"Content-Type": "application/json"}
)

with urllib.request.urlopen(req) as resp:
    res = json.loads(resp.read().decode('utf-8'))
    print(f"Run ID: {res.get('run_id')}")
    print(f"Status: {res.get('status')}")
    print(f"Runtime: {res.get('runtime')}")
    print(f"Duration: {res.get('duration_ms')}ms")
    print(f"Database Run ID: {res.get('database_run_id')}")
    print("\nExecuted Steps:")
    for s in res.get('steps', []):
        print(f"  [{s.get('status')}] {s.get('stepId')}: {s.get('name')} ({s.get('durationMs')}ms)")
    print("\nChild Subflow Runs:")
    for c in res.get('child_runs', []):
        print(f"  Subflow: {c.get('subflow_id')} -> Run ID: {c.get('child_run_id')} ({c.get('status')})")
    print("\nLogs:")
    for l in res.get('logs', []):
        print(f"  [{l.get('level')}] {l.get('message')}")

with open('scratch/nested_execution_result.json', 'w') as f:
    json.dump(res, f, indent=2)
print("\nSaved nested execution trace to scratch/nested_execution_result.json")
