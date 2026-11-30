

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
