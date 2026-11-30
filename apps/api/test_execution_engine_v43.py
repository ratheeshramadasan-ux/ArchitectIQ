"""Test execution of DATA_SET_VARIABLE, expression evaluation, and failure screenshot capture."""

from uuid import uuid4
from execution_engine import execute_graph_step
from evidence_service import EvidenceStorageService, EvidenceStatus


def test_execute_data_set_variable():
    node = {
        "id": "node-1",
        "type": "DATA_SET_VARIABLE",
        "config": {
            "variable_name": "totalAmount",
            "expression": "${val1} + 500",
        },
    }
    context = {"val1": 200}
    trigger_payload = {}
    status, output, err = execute_graph_step(node, context, trigger_payload)

    assert status == "COMPLETED"
    assert err is None
    assert output["totalAmount"] == 700
    assert context["totalAmount"] == 700


def test_execute_data_set_variable_unresolved_error():
    node = {
        "id": "node-2",
        "type": "DATA_SET_VARIABLE",
        "config": {
            "variable_name": "totalAmount",
            "expression": "${undefinedVar} + 500",
        },
    }
    context = {"val1": 200}
    status, output, err = execute_graph_step(node, context, {})

    assert status == "FAILED"
    assert "Unresolved variable" in (err or "")


def test_failure_screenshot_capture_on_node_failure(tmp_path, monkeypatch):
    monkeypatch.setenv("ARCHITECTIQ_EVIDENCE_BASE", str(tmp_path))
    meta = EvidenceStorageService.capture_failure_screenshot(
        execution_id="run-test-01",
        activity_id="act-fail-01",
        error_policy={"capture_screenshot": True, "screenshot_folder": "failureEvidence"},
        context={"val1": 200},
    )

    assert meta.execution_id == "run-test-01"
    assert meta.activity_id == "act-fail-01"
    assert meta.status in (EvidenceStatus.CAPTURED, EvidenceStatus.EVIDENCE_UNAVAILABLE)
    assert meta.original_failure_preserved is True
