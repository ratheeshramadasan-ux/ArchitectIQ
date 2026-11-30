from pathlib import Path

test_file = Path("apps/api/test_control_plane.py")
test_code = test_file.read_text(encoding="utf-8")

new_tests = '''

def test_folder_settings_crud_and_inheritance():
    """Validates folder settings update, subfolder inheritance, overrides, and reset-to-inherited."""
    # 1. Create a parent folder
    res_parent = client.post(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders",
        json={"name": "Treasury Settings Test Parent", "environment_name": "DEV"}
    )
    assert res_parent.status_code == 201
    parent_id = res_parent.json()["id"]

    # 2. Get initial settings
    res_get = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{parent_id}/settings")
    assert res_get.status_code == 200
    settings = res_get.json()
    assert settings["version"] == 1
    assert settings["operations"]["max_concurrent_jobs"] == 10

    # 3. Update parent folder settings with explicit values
    res_patch = client.patch(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{parent_id}/settings",
        json={
            "operations": {"max_concurrent_jobs": 25, "execution_timeout_seconds": 7200},
            "observability": {"minimum_log_level": "WARN", "health_warning_threshold": 85, "health_critical_threshold": 45},
            "general": {"cost_center": "CC-TREASURY-01", "data_classification": "RESTRICTED"}
        }
    )
    assert res_patch.status_code == 200
    updated_parent = res_patch.json()
    assert updated_parent["version"] == 2
    assert updated_parent["operations"]["max_concurrent_jobs"] == 25
    assert updated_parent["general"]["cost_center"] == "CC-TREASURY-01"

    # 4. Create a child subfolder
    res_child = client.post(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders",
        json={"name": "Cash Flow Subfolder", "parent_id": parent_id, "environment_name": "DEV"}
    )
    assert res_child.status_code == 201
    child_id = res_child.json()["id"]

    # 5. Check effective settings on child (should inherit parent's max_concurrent_jobs=25)
    res_eff = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{child_id}/settings/effective?environment_name=DEV")
    assert res_eff.status_code == 200
    eff = res_eff.json()
    jobs_setting = eff["settings"]["max_concurrent_jobs"]
    assert jobs_setting["effective_value"] == 25
    assert jobs_setting["is_inherited"] is True
    assert jobs_setting["source_folder_id"] == parent_id

    # 6. Override setting on child subfolder
    res_child_patch = client.patch(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{child_id}/settings",
        json={"operations": {"max_concurrent_jobs": 50}}
    )
    assert res_child_patch.status_code == 200

    res_eff_override = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{child_id}/settings/effective?environment_name=DEV")
    assert res_eff_override.status_code == 200
    eff_ov = res_eff_override.json()
    assert eff_ov["settings"]["max_concurrent_jobs"]["effective_value"] == 50
    assert eff_ov["settings"]["max_concurrent_jobs"]["is_inherited"] is False

    # 7. Reset override on child subfolder
    res_reset = client.patch(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{child_id}/settings",
        json={"reset_overrides": ["operations.max_concurrent_jobs"]}
    )
    assert res_reset.status_code == 200

    res_eff_reset = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{child_id}/settings/effective?environment_name=DEV")
    assert res_eff_reset.status_code == 200
    eff_res = res_eff_reset.json()
    assert eff_res["settings"]["max_concurrent_jobs"]["effective_value"] == 25
    assert eff_res["settings"]["max_concurrent_jobs"]["is_inherited"] is True


def test_folder_settings_validation_and_errors():
    """Validates circular parent check, invalid thresholds, and concurrency conflicts."""
    res_f = client.post(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders",
        json={"name": "Validation Test Folder", "environment_name": "DEV"}
    )
    assert res_f.status_code == 201
    f_id = res_f.json()["id"]

    # 1. Circular parent: self parent -> 409
    res_cycle = client.patch(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{f_id}/settings",
        json={"general": {"parent_folder_id": f_id}}
    )
    assert res_cycle.status_code == 409

    # 2. Invalid thresholds: critical >= warning -> 400
    res_invalid_thresh = client.patch(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{f_id}/settings",
        json={"observability": {"health_warning_threshold": 50, "health_critical_threshold": 70}}
    )
    assert res_invalid_thresh.status_code == 400

    # 3. Concurrency conflict: version passed is older than current -> 409
    res_concurrency = client.patch(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{f_id}/settings",
        json={"version": 0, "operations": {"max_concurrent_jobs": 15}}
    )
    assert res_concurrency.status_code == 409

    # 4. 404 for unknown folder
    res_404 = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/00000000-0000-0000-0000-000000000000/settings")
    assert res_404.status_code == 404


def test_operations_observability_endpoints():
    """Validates metrics, logs, traces, and cost-capacity operational endpoints."""
    res_f = client.post(
        f"/api/v1/tenants/{TENANT_ID}/control-plane/folders",
        json={"name": "Observability Test Folder", "environment_name": "DEV"}
    )
    assert res_f.status_code == 201
    f_id = res_f.json()["id"]

    # 1. Metrics & Health
    res_metrics = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{f_id}/operations/metrics?environment_name=DEV&time_range=24h")
    assert res_metrics.status_code == 200
    metrics_data = res_metrics.json()
    assert "metrics" in metrics_data
    assert "availability_pct" in metrics_data["metrics"]
    assert "latency_p50_ms" in metrics_data["metrics"]

    # 2. Diagnostic Logs
    res_logs = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{f_id}/operations/logs?environment_name=DEV")
    assert res_logs.status_code == 200
    assert isinstance(res_logs.json(), list)

    # 3. Traces
    res_traces = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/folders/{f_id}/operations/traces?environment_name=DEV")
    assert res_traces.status_code == 200
    assert isinstance(res_traces.json(), list)

    # 4. Cost & Capacity
    res_cost = client.get(f"/api/v1/tenants/{TENANT_ID}/control-plane/operations/cost-capacity?environment_name=DEV")
    assert res_cost.status_code == 200
    cost_data = res_cost.json()
    assert "execution_volume" in cost_data
    assert "estimated_cost_usd" in cost_data
    assert "cost_calculation_basis" in cost_data
'''

test_file.write_text(test_code + "\n" + new_tests, encoding="utf-8")
print("Successfully appended new tests to test_control_plane.py")
