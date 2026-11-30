import json
import urllib.request
import hashlib

BASE_URL = 'http://127.0.0.1:8000'
TENANT_ID = '6b0db258-a561-46ae-9772-baa50cc0732a'
PROJECT_ID = '4f1b6403-6934-4518-a378-1fa4fd6500ed'

print("Creating test workflow 'G11-E2E-Acceptance-Flow' via POST /designer/artifacts...")
init_definition = {
    "nodes": [
        {
            "id": "node-g11-start",
            "type": "triggerNode",
            "position": {"x": 100, "y": 250},
            "data": {"label": "Start Trigger", "activity_id": "FLOW_START", "nodeType": "TRIGGER", "config": {}}
        },
        {
            "id": "node-g11-act-a",
            "type": "actionNode",
            "position": {"x": 350, "y": 250},
            "data": {"label": "Prepare Payload", "activity_id": "DATA_MAPPER", "nodeType": "ACTION", "config": {"payload_type": "JSON"}}
        },
        {
            "id": "node-g11-act-b",
            "type": "actionNode",
            "position": {"x": 600, "y": 250},
            "data": {"label": "Validate Schema", "activity_id": "SCHEMA_VALIDATOR", "nodeType": "ACTION", "config": {"schema": "V4"}}
        },
        {
            "id": "node-g11-act-c",
            "type": "actionNode",
            "position": {"x": 850, "y": 250},
            "data": {"label": "Audit Log", "activity_id": "SYS_AUDIT_LOG", "nodeType": "ACTION", "config": {}}
        },
        {
            "id": "node-g11-end",
            "type": "terminalNode",
            "position": {"x": 1100, "y": 250},
            "data": {"label": "Complete", "activity_id": "FLOW_END", "nodeType": "TERMINATE", "config": {}}
        }
    ],
    "edges": [
        {
            "id": "edge-g11-start-a",
            "source": "node-g11-start",
            "target": "node-g11-act-a",
            "sourceHandle": "handle-right",
            "targetHandle": "handle-left"
        },
        {
            "id": "edge-g11-a-b",
            "source": "node-g11-act-a",
            "target": "node-g11-act-b",
            "sourceHandle": "handle-right",
            "targetHandle": "handle-left"
        },
        {
            "id": "edge-g11-b-c",
            "source": "node-g11-act-b",
            "target": "node-g11-act-c",
            "sourceHandle": "handle-right",
            "targetHandle": "handle-left"
        },
        {
            "id": "edge-g11-c-end",
            "source": "node-g11-act-c",
            "target": "node-g11-end",
            "sourceHandle": "handle-right",
            "targetHandle": "handle-left"
        }
    ],
    "variables": [
        {
            "id": "var-input-claim",
            "name": "claimPayload",
            "type": "string",
            "scope": "WORKFLOW",
            "defaultValue": "{\"claimId\": \"CLM-9921\", \"amount\": 450.00}"
        }
    ],
    "arguments": []
}

req_data = json.dumps({
    "name": "G11-E2E-Acceptance-Flow",
    "studio_id": "flow",
    "tenant_id": TENANT_ID,
    "project_id": PROJECT_ID,
    "description": "Authorized test workflow for G11 end-to-end acceptance gate.",
    "definition": init_definition
}).encode('utf-8')

req = urllib.request.Request(
    f"{BASE_URL}/designer/artifacts",
    data=req_data,
    headers={"Content-Type": "application/json"}
)

with urllib.request.urlopen(req) as resp:
    res_json = json.loads(resp.read().decode('utf-8'))
    print("Response status:", resp.status)
    art = res_json.get("artifact", {})
    print("Artifact created successfully:")
    print("  ID:", art.get("id"))
    print("  Name:", art.get("name"))
    print("  Status:", art.get("status"))
    print("  Nodes:", len(art.get("definition", {}).get("nodes", [])))
    print("  Edges:", len(art.get("definition", {}).get("edges", [])))
