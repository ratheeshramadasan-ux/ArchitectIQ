import sys
import os
import json
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, os.path.abspath('apps/api'))
from execution_engine import resolve_node_effective_policy

# Test Vector 1: Main Canvas default inheritance
node1 = {"id": "act-1", "type": "ACTION", "config": {}}
canvas_props1 = {"max_retry_attempts": 4, "default_activity_timeout": 45}
res1 = resolve_node_effective_policy(node1, [], canvas_props1)
print("Vector 1 (Canvas Default):", {
    "retries": res1["max_retry_attempts"],
    "timeout": res1["timeout_seconds"],
    "outcome_retry": res1["enforcement_outcomes"]["max_retry_attempts"],
})

# Test Vector 2: Nested Scope Inheritance
scope_node = {
    "id": "scope-1",
    "type": "SCOPE",
    "config": {
        "childActivityDefaults": {"max_retry_attempts": 2, "timeout_seconds": 25}
    }
}
node2 = {
    "id": "act-2",
    "type": "ACTION",
    "data": {"parentContainerId": "scope-1"},
    "config": {}
}
res2 = resolve_node_effective_policy(node2, [scope_node], canvas_props1)
print("Vector 2 (Scope Inherit):", {
    "retries": res2["max_retry_attempts"],
    "timeout": res2["timeout_seconds"],
    "outcome_retry": res2["enforcement_outcomes"]["max_retry_attempts"],
})

# Test Vector 3: Local Activity Override
node3 = {
    "id": "act-3",
    "type": "ACTION",
    "config": {"max_attempts": 1, "timeout_seconds": 15}
}
res3 = resolve_node_effective_policy(node3, [], canvas_props1)
print("Vector 3 (Local Override):", {
    "retries": res3["max_retry_attempts"],
    "timeout": res3["timeout_seconds"],
    "outcome_retry": res3["enforcement_outcomes"]["max_retry_attempts"],
})

# Test Vector 4: Out-of-bounds override (CONSTRAINED)
node4 = {
    "id": "act-4",
    "type": "ACTION",
    "config": {"max_attempts": 12, "timeout_seconds": 999}
}
res4 = resolve_node_effective_policy(node4, [], canvas_props1)
print("Vector 4 (Out-of-bounds):", {
    "requested_retries": res4["requested_values"]["max_retry_attempts"],
    "effective_retries": res4["effective_values"]["max_retry_attempts"],
    "outcome_retry": res4["enforcement_outcomes"]["max_retry_attempts"],
    "requested_timeout": res4["requested_values"]["timeout_seconds"],
    "effective_timeout": res4["effective_values"]["timeout_seconds"],
    "outcome_timeout": res4["enforcement_outcomes"]["timeout_seconds"],
})

# Test Vector 5: Mandatory Security Lock
node5 = {
    "id": "act-5",
    "type": "ACTION",
    "config": {"sensitive_data_redaction": False, "encryption": "none"}
}
res5 = resolve_node_effective_policy(node5, [], canvas_props1)
print("Vector 5 (Mandatory Security):", {
    "requested_redaction": res5["requested_values"]["sensitive_data_redaction"],
    "effective_redaction": res5["effective_values"]["sensitive_data_redaction"],
    "outcome_redaction": res5["enforcement_outcomes"]["sensitive_data_redaction"],
})
