"""Acceptance tests for ArchitectIQ V4.3 Universal Designer Framework."""

from uuid import uuid4
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_list_all_eight_studios():
    """Verify all 8 studios are registered with capabilities and layout defaults."""
    res = client.get("/designer/studios")
    assert res.status_code == 200
    data = res.json()
    assert data["count"] == 8
    studio_ids = [s["id"] for s in data["studios"]]
    expected_studios = ["flow", "agent", "document", "knowledge", "app", "capture", "skills", "test"]
    for s_id in expected_studios:
        assert s_id in studio_ids

    # Verify studio specifics
    flow_studio = next(s for s in data["studios"] if s["id"] == "flow")
    assert flow_studio["runtime"] == "Temporal"
    assert "reusable_module" in flow_studio["supported_artifact_types"]

    agent_studio = next(s for s in data["studios"] if s["id"] == "agent")
    assert agent_studio["runtime"] == "LangGraph"

    doc_studio = next(s for s in data["studios"] if s["id"] == "document")
    assert doc_studio["runtime"] == "DocAI"


def test_get_individual_studio_manifest():
    """Verify fetching individual studio manifests by ID."""
    res = client.get("/designer/studios/knowledge")
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "Knowledge Studio"
    assert "vector_collection" in data["supported_artifact_types"]

    # Negative test: invalid studio
    res_err = client.get("/designer/studios/non-existent-studio")
    assert res_err.status_code == 404


def test_query_universal_artifacts_across_studios():
    """Verify querying artifacts across all 8 studios with filtering."""
    # Query all artifacts with include_demo=true for cross-studio template catalog
    res_all = client.get("/designer/artifacts?include_demo=true")
    assert res_all.status_code == 200
    all_artifacts = res_all.json()["artifacts"]
    assert len(all_artifacts) >= 8

    # Filter by studio_id = flow
    res_flow = client.get("/designer/artifacts?studio_id=flow&include_demo=true")
    assert res_flow.status_code == 200
    flow_artifacts = res_flow.json()["artifacts"]
    assert len(flow_artifacts) >= 2
    assert all(a["studio_id"] == "flow" for a in flow_artifacts)

    # Search filter
    res_search = client.get("/designer/artifacts?search=dental&include_demo=true")
    assert res_search.status_code == 200
    search_artifacts = res_search.json()["artifacts"]
    assert len(search_artifacts) >= 2
    assert any("Dental" in a["name"] for a in search_artifacts)


def test_designer_workspace_preferences_persistence():
    """Verify layout preferences persistence across studios."""
    tenant_id = str(uuid4())
    
    # 1. Fetch defaults for agent studio
    res_get = client.get(f"/designer/preferences?tenant_id={tenant_id}&studio_id=agent")
    assert res_get.status_code == 200
    prefs = res_get.json()
    assert prefs["studio_id"] == "agent"
    assert prefs["preset"] == "DESIGNER"

    # 2. Update layout preferences
    update_payload = {
        "studio_id": "agent",
        "preset": "EXECUTION",
        "left_dock_open": False,
        "right_dock_open": True,
        "bottom_dock_open": True,
        "left_dock_width": 250,
        "right_dock_width": 340,
        "bottom_dock_height": 280,
        "adaptive_mode": "ARCHITECT",
        "snap_to_grid": False,
    }
    res_put = client.put(f"/designer/preferences?tenant_id={tenant_id}", json=update_payload)
    assert res_put.status_code == 200
    assert res_put.json()["success"] is True

    # 3. Read back persisted preferences
    res_readback = client.get(f"/designer/preferences?tenant_id={tenant_id}&studio_id=agent")
    assert res_readback.status_code == 200
    persisted = res_readback.json()
    assert persisted["preset"] == "EXECUTION"
    assert persisted["left_dock_open"] is False
    assert persisted["adaptive_mode"] == "ARCHITECT"


def test_universal_execution_dispatcher_across_runtimes():
    """Verify execution dispatcher across different studio runtimes."""
    tenant_id = str(uuid4())

    studios_to_test = ["flow", "agent", "document", "knowledge", "app", "capture", "skills", "test"]
    for s_id in studios_to_test:
        payload = {
            "studio_id": s_id,
            "artifact_id": f"art-{s_id}-test",
            "action": "RUN",
            "inputs": {"sample_param": "val"},
        }
        res = client.post(f"/designer/execute?tenant_id={tenant_id}", json=payload)
        assert res.status_code == 200
        run_data = res.json()
        assert run_data["status"] == "COMPLETED"
        assert run_data["studio_id"] == s_id
        assert len(run_data["steps"]) >= 2
        assert len(run_data["logs"]) >= 1
        assert run_data["duration_ms"] > 0


def test_list_and_get_designer_execution_runs():
    """Verify execution runs query, trace inspection, and detail lookup."""
    tenant_id = str(uuid4())
    payload = {
        "studio_id": "flow",
        "artifact_id": "wf-dental-claims-101",
        "action": "RUN",
        "inputs": {"claim_id": "CLM-9912"},
        "nodes": [
            {"id": "node-1", "label": "Start Webhook", "type": "TRIGGER"},
            {"id": "node-2", "label": "Parse Form 837D", "type": "DOCUMENT"},
            {"id": "node-3", "label": "Adjudicate Claim", "type": "AGENT"},
        ],
    }
    res_exec = client.post(f"/designer/execute?tenant_id={tenant_id}", json=payload)
    assert res_exec.status_code == 200
    run_id = res_exec.json()["run_id"]
    assert "temporal-wf-" in run_id
    assert len(res_exec.json()["steps"]) == 3

    # Query runs list
    res_list = client.get(f"/designer/runs?tenant_id={tenant_id}&studio_id=flow")
    assert res_list.status_code == 200
    runs = res_list.json()["runs"]
    assert any(r["run_id"] == run_id for r in runs)

    # Query run detail
    res_detail = client.get(f"/designer/runs/{run_id}")
    assert res_detail.status_code == 200
    detail = res_detail.json()
    assert detail["run_id"] == run_id
    assert detail["status"] == "COMPLETED"
    assert detail["runtime"] == "Temporal Orchestration Engine"
    assert len(detail["logs"]) >= 4
