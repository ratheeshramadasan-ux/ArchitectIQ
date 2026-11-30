"""ArchitectIQ Flow Studio V4.3 — Advanced Activity Engineering Acceptance Tests.

Verifies:
1. Complete 134-Activity inventory across 12 categories with 6-Section Contracts.
2. Contextual Property Schemas and Activity Definition SDK.
3. Deterministic AST Expression Evaluation with Decimal precision and UUID variable resolution.
4. Reusable Reliability Policy Objects with 4-Tier Inheritance (Tenant -> Flow -> Group -> Activity) and clamping.
5. Component-Level Activity Test Workbench (Mock Mode, Sandbox Mode, Assertions, Virtual Timers).
6. Group Objects, Execution Scopes, and Multi-Flow Subflow Invocation Contracts.
"""

from decimal import Decimal
import pytest
from fastapi.testclient import TestClient

from main import app
from activity_sdk import list_enhanced_activities, get_enhanced_activity
from expression_engine import DeterministicExpressionEvaluator
from reliability_policies import EffectiveReliabilityResolver, ReliabilityPolicyObject, TENANT_RELIABILITY_BASELINE

client = TestClient(app)


def test_134_activities_catalog_and_6_section_contracts():
    """Verify all 134 activities across 12 categories are loaded with 6-section contracts."""
    res = client.get("/designer/activities")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 134
    assert len(data["categories"]) >= 12

    # Check specific activities across categories
    http_act = client.get("/designer/activities/INT_HTTP_REQUEST").json()
    assert http_act["id"] == "INT_HTTP_REQUEST"
    assert http_act["name"] == "HTTP / REST Request"
    assert "properties" in http_act
    assert "inputs" in http_act
    assert "outputs" in http_act
    assert "fault_ports" in http_act
    assert "data_classification" in http_act
    assert "reliability_policy" in http_act
    assert "testing" in http_act
    assert http_act["testing"]["supports_mock"] is True

    decision_act = client.get("/designer/activities/FLOW_DECISION").json()
    assert decision_act["id"] == "FLOW_DECISION"
    assert decision_act["name"] == "Decision (If/Else)"

    timer_act = client.get("/designer/activities/TIME_DELAY_TIMER").json()
    assert timer_act["id"] == "TIME_DELAY_TIMER"
    assert timer_act["testing"]["supports_virtual_timer"] is True


def test_deterministic_ast_expression_endpoint():
    """Verify safe AST calculation of monetary amounts without floating-point error."""
    # Financial addition: 1250.50 + 175.25 = 1425.75
    req_payload = {
        "expression": "decimal(variables.claimAmount) + decimal(variables.adjustment)",
        "variables": {"claimAmount": "1250.50", "adjustment": "175.25"},
        "variable_id_map": {"claimAmount": "uuid-1", "adjustment": "uuid-2"},
    }
    res = client.post("/designer/expressions/evaluate", json=req_payload)
    assert res.status_code == 200
    data = res.json()
    assert data["valid"] is True
    assert data["result"] == "1425.75"
    assert data["error"] is None

    # String expression: concat("Claim ", variables.claimId, " processed")
    str_payload = {
        "expression": 'concat("Claim ", variables.claimId, " processed")',
        "variables": {"claimId": "CLM-1001"},
        "variable_id_map": {"claimId": "uuid-3"},
    }
    str_res = client.post("/designer/expressions/evaluate", json=str_payload)
    assert str_res.status_code == 200
    str_data = str_res.json()
    assert str_data["valid"] is True
    assert str_data["result"] == "Claim CLM-1001 processed"

    # Syntax error check
    bad_res = client.post("/designer/expressions/evaluate", json={"expression": "1 + * 2"})
    assert bad_res.status_code == 200
    bad_data = bad_res.json()
    assert bad_data["valid"] is False
    assert bad_data["error"] is not None


def test_reliability_policy_inheritance_and_clamping():
    """Verify 4-tier reliability policy resolution and platform limit enforcement."""
    req_payload = {
        "flow_policy": {
            "policy_id": "claims-flow-rel",
            "name": "Claims Default Flow Policy",
            "scope": "FLOW",
            "timeout_seconds": 300,
            "max_attempts": 3,
            "initial_backoff_seconds": 2.0,
            "max_backoff_seconds": 30.0,
            "jitter": "FULL",
        },
        "group_policy": {
            "policy_id": "claims-api-group-rel",
            "name": "Claims API Group Policy Override",
            "scope": "GROUP",
            "timeout_seconds": 180,
            "max_attempts": 4,
            "initial_backoff_seconds": 1.5,
        },
        "activity_policy": {
            "policy_id": "payment-act-rel",
            "name": "Payment Gateway Activity Override",
            "scope": "ACTIVITY",
            "timeout_seconds": 45,
            # Attempt to exceed tenant platform limit (tenant baseline max_attempts is 5)
            "max_attempts": 10,
        },
    }
    res = client.post("/designer/reliability-policies/resolve", json=req_payload)
    assert res.status_code == 200
    data = res.json()
    # Timeout tightened from 300 -> 180 -> 45
    assert data["effective_timeout_seconds"] == 45
    assert data["sources"]["timeout_seconds"] == "ACTIVITY_POLICY"
    # Max attempts requested 10, clamped to tenant platform limit 5!
    assert data["effective_max_attempts"] == 5
    assert data["tenant_ceiling_enforced"] is True


def test_activity_component_isolated_test_workbench():
    """Verify component-level test execution in Mock and Sandbox modes."""
    # 1. Test INT_HTTP_REQUEST with assertions
    res_http = client.post("/designer/activities/INT_HTTP_REQUEST/test", json={
        "mode": "mock",
        "test_inputs": {"claimId": "CLM-9092", "amount": 1425.75},
        "variables": {"activeClaim": "CLM-9092"},
    })
    assert res_http.status_code == 200
    data_http = res_http.json()
    assert data_http["activity_id"] == "INT_HTTP_REQUEST"
    assert data_http["mode"] == "MOCK"
    assert data_http["status"] == "COMPLETED"
    assert data_http["all_assertions_passed"] is True
    assert data_http["outputs"]["body"]["status"] == "ADJUDICATED"
    assert data_http["outputs"]["body"]["approvedAmount"] == 1425.75
    assert "variable_diff" in data_http

    # 2. Test FLOW_DECISION with operand conditions
    res_decision = client.post("/designer/activities/FLOW_DECISION/test", json={
        "mode": "mock",
        "test_inputs": {"operand_left": 1425.75, "operator": ">", "operand_right": 1000},
    })
    assert res_decision.status_code == 200
    data_dec = res_decision.json()
    assert data_dec["outputs"]["outcome"] is True
    assert data_dec["outputs"]["selected_port"] == "true"

    # 3. Test TIME_DELAY_TIMER with virtualized timer acceleration
    res_timer = client.post("/designer/activities/TIME_DELAY_TIMER/test", json={
        "mode": "mock",
        "virtual_timer": True,
        "test_inputs": {"duration_iso": "PT30M"},
    })
    assert res_timer.status_code == 200
    data_timer = res_timer.json()
    assert data_timer["virtual_timer_applied"] is True
    assert data_timer["outputs"]["virtual_duration_seconds"] == 1800
    assert data_timer["execution_duration_ms"] < 50  # Instant execution!


def test_process_capture_studio_61_activities_and_mouse_click_inspector():
    """Verify Process Capture Studio activity filtering, 61 actions across 9 categories, and specialized properties."""
    # 1. Fetch activities for studio_id=capture
    res = client.get("/designer/activities?studio_id=capture")
    assert res.status_code == 200
    data = res.json()
    capture_native = [a for a in data["activities"] if a.get("studio") == "capture"]
    assert len(capture_native) == 61
    # Cross-Studio modules appear under Reusable Modules
    assert any(a["category"] == "Reusable Modules" for a in data["activities"])
    assert data["studio_id"] == "capture"
    assert "Capture Session" in data["categories"]
    assert "Application & Window" in data["categories"]
    assert "Mouse & Keyboard" in data["categories"]
    assert "UI Element Discovery" in data["categories"]
    assert "Browser Capture" in data["categories"]
    assert "Screen & Evidence" in data["categories"]
    assert "Privacy & Governance" in data["categories"]
    assert "Process Reconstruction" in data["categories"]
    assert "Replay & Validation" in data["categories"]

    # 2. Inspect CAP_MOUSE_CLICK activity schema
    res_click = client.get("/designer/activities/CAP_MOUSE_CLICK")
    assert res_click.status_code == 200
    click_act = res_click.json()
    assert click_act["id"] == "CAP_MOUSE_CLICK"
    assert click_act["name"] == "Mouse Click"
    assert click_act["studio"] == "capture"
    assert click_act["category"] == "Mouse & Keyboard"

    prop_names = [p["name"] for p in click_act["properties"]]
    assert "target_application" in prop_names
    assert "selector_strategy" in prop_names
    assert "target_element" in prop_names
    assert "mouse_button" in prop_names
    assert "click_type" in prop_names
    assert "wait_timeout" in prop_names
    assert "screenshot_on_failure" in prop_names

    # Check selector strategy options
    strategy_prop = next(p for p in click_act["properties"] if p["name"] == "selector_strategy")
    opt_values = [o["value"] for o in strategy_prop["options"]]
    assert "UIA" in opt_values
    assert "DOM" in opt_values
    assert "Image" in opt_values

    # Check mouse button options
    btn_prop = next(p for p in click_act["properties"] if p["name"] == "mouse_button")
    btn_values = [o["value"] for o in btn_prop["options"]]
    assert "Left" in btn_values
    assert "Right" in btn_values
    assert "Middle" in btn_values

    # 3. Test execution workbench for CAP_MOUSE_CLICK
    res_test = client.post("/designer/activities/CAP_MOUSE_CLICK/test", json={
        "mode": "mock",
        "test_inputs": {
            "target_application": "excel.exe",
            "selector_strategy": "UIA",
            "target_element": "AutomationId: btnReconcile",
        },
    })
    assert res_test.status_code == 200
    test_data = res_test.json()
    assert test_data["activity_id"] == "CAP_MOUSE_CLICK"
    assert test_data["status"] == "COMPLETED"
    assert test_data["outputs"]["click_success"] is True
    assert test_data["all_assertions_passed"] is True

