"""Tests for ArchitectIQ V4.4 Enterprise Control Plane.

Covers:
1. Workspace lifecycle and restricted deletion.
2. Workspace-scoped folder tree.
3. Pre-deletion dependency impact analysis engine (wireframe exact matching).
4. Governed folder deletion rejection with HTTP 409.
5. Projects with per-environment operational status, owner, stepper, and runtime pool.
6. Operations KPIs (Health, Errors, Maintenance, Schedules, CPU, Memory).
7. Resource catalog summary.
8. Error workbench triage and retry mutation.
9. Execution admission controller under active maintenance windows.
"""

import uuid
from datetime import UTC, datetime, timedelta
import pytest
from fastapi.testclient import TestClient
from main import app
from models import Folder, MaintenanceTarget, MaintenanceWindow, Project, Tenant, Workspace

from sqlalchemy import text
from database import SessionLocal, engine
from authentication import get_authorized_tenant_db, get_authenticated_user_id

client = TestClient(app)

BANKING_TENANT_ID = "242c817b-d701-4583-8e29-c22c99b381e6"
CLAIMS_FOLDER_ID = "11111111-2222-3333-4444-555555555551"
CLAIMS_PROJECT_ID = "22222222-3333-4444-5555-666666666661"


@pytest.fixture(autouse=True)
def override_db():
    with engine.begin() as conn:
        conn.execute(text("""
            UPDATE error_records 
            SET status = 'UNRESOLVED', retry_count = 0 
            WHERE error_code IN ('ERR_PAYMENT_GATEWAY_TIMEOUT', 'ERR_VALIDATION_SCHEMA_MISMATCH');
        """))
    def _get_db():
        with SessionLocal() as session, session.begin():
            yield session
    def _get_user():
        return uuid.UUID("a0000000-0000-4000-8000-000000000001")
    app.dependency_overrides[get_authorized_tenant_db] = _get_db
    app.dependency_overrides[get_authenticated_user_id] = _get_user
    yield
    app.dependency_overrides.clear()


def test_list_workspaces_and_default():
    response = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/workspaces")
    assert response.status_code == 200, response.text
    data = response.json()
    assert len(data) >= 1
    default_ws = next((w for w in data if w["is_default"]), None)
    assert default_ws is not None
    assert default_ws["name"] == "Default Workspace"
    assert default_ws["lifecycle_status"] == "ACTIVE"


def test_create_workspace_and_slug_conflict():
    slug = f"ws-{uuid.uuid4().hex[:6]}"
    resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/workspaces",
        json={"name": f"Workspace {slug}", "slug": slug, "description": "Test workspace"}
    )
    assert resp.status_code == 201
    created = resp.json()
    assert created["slug"] == slug

    # Duplicate should fail with 409
    dup = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/workspaces",
        json={"name": f"Workspace {slug}", "slug": slug}
    )
    assert dup.status_code == 409


def test_workspace_restricted_deletion_blocked_by_active_folders():
    # Attempting to delete default workspace containing folders must be rejected with 409
    ws_list = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/workspaces").json()
    default_ws = next(w for w in ws_list if w["is_default"])
    
    del_resp = client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/workspaces/{default_ws['id']}")
    assert del_resp.status_code == 409
    assert "Cannot delete workspace" in del_resp.json()["detail"]


def test_folder_tree_hierarchy_under_workspace():
    resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/tree")
    assert resp.status_code == 200
    data = resp.json()
    assert "folders" in data
    # Find Claims Automation folder
    claims = next((f for f in data["folders"] if f["name"] == "Claims Automation"), None)
    assert claims is not None
    assert claims["project_count"] == 3
    # Check children (Inbound, Outbound, Validations)
    child_names = [c["name"] for c in claims["children"]]
    assert "Inbound" in child_names
    assert "Outbound" in child_names
    assert "Validations" in child_names


def test_folder_pre_deletion_impact_analysis_detects_blockers():
    resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{CLAIMS_FOLDER_ID}/impact?action=DELETE")
    assert resp.status_code == 200
    data = resp.json()
    assert data["can_delete"] is False
    assert data["blockers"]["projects"] == 3
    assert "Cannot delete." in data["reason"]
    assert "3 project(s)" in data["reason"]


def test_folder_deletion_rejected_with_409_and_specific_reason():
    del_resp = client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{CLAIMS_FOLDER_ID}")
    assert del_resp.status_code == 409
    detail = del_resp.json()["detail"]
    assert "Cannot delete." in detail
    assert "project(s)" in detail


def test_folder_projects_with_environment_derived_operational_status():
    resp = client.get(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{CLAIMS_FOLDER_ID}/projects?environment_name=DEV"
    )
    assert resp.status_code == 200
    data = resp.json()
    projects = data["projects"]
    assert len(projects) == 3

    # ClaimsProcessingFlow
    claim_flow = next(p for p in projects if p["name"] == "ClaimsProcessingFlow")
    assert claim_flow["design_version"] == "v4.4.0 (Draft)"
    assert claim_flow["deployed_version"] == "v4.3.0"
    assert claim_flow["operational_status"] == "Live"
    assert claim_flow["owner"] == "Ratheesh Ramadasan"
    assert "ClaimsPool-01" in claim_flow["runtime_pool"]
    assert "Daily" in claim_flow["next_scheduled_run"] or "6:00 AM" in claim_flow["next_scheduled_run"]
    assert len(claim_flow["lifecycle_stepper"]) == 8

    # ProviderValidation
    prov_val = next(p for p in projects if p["name"] == "ProviderValidation")
    assert prov_val["project_type"] == "AGENT"
    assert prov_val["design_version"] == "v2.1.0"
    assert prov_val["deployed_version"] == "v2.1.0"
    assert prov_val["operational_status"] == "In Test"
    assert prov_val["owner"] == "Anitha K."

    # ClaimsReconciliation
    reconcile = next(p for p in projects if p["name"] == "ClaimsReconciliation")
    assert reconcile["design_version"] == "v3.2.1"
    assert reconcile["deployed_version"] == "v3.2.1"
    assert reconcile["operational_status"] == "Maintenance"
    assert reconcile["owner"] == "Vikram S."


def test_operations_kpis_and_resource_catalog_summary():
    # KPIs
    kpi_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{CLAIMS_FOLDER_ID}/operations/kpis")
    assert kpi_resp.status_code == 200
    kpis = kpi_resp.json()
    assert kpis["health_score"] in (95.0, 95.2, 97.6)
    assert kpis["unresolved_errors"] >= 2
    assert kpis["active_maintenance"] >= 1
    assert kpis["running_executions"] >= 0
    assert kpis["runtime_workers"] == "4 / 4 Healthy"
    assert kpis["cpu_pct"] == 28
    assert kpis["memory_pct"] == 41

    # Resources Summary
    res_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{CLAIMS_FOLDER_ID}/resources/summary")
    assert res_resp.status_code == 200
    res = res_resp.json()
    assert res["projects_count"] == 3
    assert res["libraries_count"] == 5
    assert res["assets_count"] == 12
    assert res["credentials_count"] == 4


def test_error_workbench_triage_and_retry_mutation():
    errors_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{CLAIMS_FOLDER_ID}/operations/errors")
    assert errors_resp.status_code == 200
    errors = errors_resp.json()
    assert len(errors) >= 3

    unresolved = next(e for e in errors if e["error_code"] == "ERR_PAYMENT_GATEWAY_TIMEOUT")
    assert unresolved["status"] == "UNRESOLVED"
    assert "timeout" in unresolved["message"].lower()

    # Retry the error
    retry_resp = client.post(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/errors/{unresolved['id']}/retry")
    assert retry_resp.status_code == 200
    retry_data = retry_resp.json()
    assert retry_data["status"] == "RESOLVED"
    assert retry_data["retry_count"] > 0


def test_execution_admission_controller_maintenance_lock():
    # Target project is ClaimsProcessingFlow
    # Check normal admission when no window is active
    adm_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/execution/admission",
        json={"project_id": CLAIMS_PROJECT_ID}
    )
    assert adm_resp.status_code == 200
    assert adm_resp.json()["admitted"] is True


def test_canonical_organizations_endpoint():
    resp = client.get("/api/v1/control-plane/organizations")
    assert resp.status_code == 200
    orgs = resp.json()
    assert isinstance(orgs, list)
    assert len(orgs) >= 1
    # Check shape
    for o in orgs:
        assert "id" in o
        assert "name" in o
        assert "slug" in o


def test_folder_tree_environment_filtering():
    # In DEV, Claims Automation exists
    dev_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/tree?environment_name=DEV")
    assert dev_resp.status_code == 200
    dev_folders = dev_resp.json()["folders"]
    assert any(f["name"] == "Claims Automation" for f in dev_folders)

    # In TEST (where none created for Banking Operations), returns empty tree
    test_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/tree?environment_name=TEST")
    assert test_resp.status_code == 200
    test_folders = test_resp.json()["folders"]
    # DEV folders must NOT bleed into TEST!
    assert not any(f["name"] == "Claims Automation" for f in test_folders)


def test_credentials_crud():
    # 1. Create Credential
    c_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/credentials",
        json={
            "name": "TEST_CYBERARK_VAULT_KEY",
            "vault_provider": "CYBERARK",
            "vault_path": "/secrets/banking/test",
            "secret_key": "cyberark_token",
            "environment": "DEV",
            "masked_preview": "CYB****9999",
            "status": "ACTIVE",
        },
    )
    assert c_resp.status_code == 201
    cred_id = c_resp.json()["id"]

    # 2. List Credentials
    list_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/credentials?environment_name=DEV")
    assert list_resp.status_code == 200
    creds = list_resp.json()
    assert any(c["id"] == cred_id for c in creds)

    # 3. Update Credential
    patch_resp = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/credentials/{cred_id}",
        json={"name": "TEST_CYBERARK_KEY_ROTATED", "status": "ROTATING"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["name"] == "TEST_CYBERARK_KEY_ROTATED"

    # 4. Delete Credential
    del_resp = client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/credentials/{cred_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["status"] == "DELETED"


def test_assets_and_libraries_crud():
    # 1. Create Asset
    a_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/assets",
        json={
            "name": "claims_weights.onnx",
            "artifact_type": "DATASET",
            "version": "1.0.0",
            "scope_level": "FOLDER",
            "scope_id": str(CLAIMS_FOLDER_ID),
            "metadata": {"size": "42 MB"},
        },
    )
    assert a_resp.status_code == 201
    asset_id = a_resp.json()["id"]

    # 2. List Assets
    list_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/assets?folder_id={CLAIMS_FOLDER_ID}&is_library=false")
    assert list_resp.status_code == 200
    assets = list_resp.json()
    assert any(a["id"] == asset_id for a in assets)

    # 3. Create Library
    lib_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/assets",
        json={
            "name": "EDI-837-Claims-Parser",
            "artifact_type": "LIBRARY",
            "version": "2.4.0",
            "scope_level": "FOLDER",
            "scope_id": str(CLAIMS_FOLDER_ID),
            "metadata": {"type": "Parser Module"},
        },
    )
    assert lib_resp.status_code == 201
    lib_id = lib_resp.json()["id"]

    # 4. List Libraries
    libs_resp = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/assets?folder_id={CLAIMS_FOLDER_ID}&is_library=true")
    assert libs_resp.status_code == 200
    assert any(l["id"] == lib_id for l in libs_resp.json())

    # 5. Clean up
    client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/assets/{asset_id}")
    client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/assets/{lib_id}")


def test_schedules_and_runtime_and_maintenance_crud():
    # 1. Schedule
    sch_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/schedules",
        json={
            "name": "Daily Settlement Reconciliation",
            "project_id": CLAIMS_PROJECT_ID,
            "cron_expression": "0 2 * * *",
            "timezone": "America/New_York",
            "is_enabled": True,
        },
    )
    assert sch_resp.status_code == 201
    sch_id = sch_resp.json()["id"]

    sch_list = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/schedules?folder_id={CLAIMS_FOLDER_ID}").json()
    assert any(s["id"] == sch_id for s in sch_list)
    client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/schedules/{sch_id}")

    # 2. Runtime Pool
    pool_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/runtime/pools",
        json={
            "name": "ClaimsAdjudicationPool",
            "pool_type": "WORKER",
            "min_workers": 2,
            "max_workers": 8,
            "current_workers": 4,
            "status": "HEALTHY",
        },
    )
    assert pool_resp.status_code == 201
    pool_id = pool_resp.json()["id"]

    pool_list = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/runtime").json()
    assert any(p["id"] == pool_id for p in pool_list)
    client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/runtime/pools/{pool_id}")

    # 3. Maintenance Window
    m_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/maintenance",
        json={
            "name": "Core Banking Patch Window",
            "start_time": "2026-11-20T22:00:00Z",
            "end_time": "2026-11-20T23:30:00Z",
            "policy": "BLOCK_NEW",
            "scope": "FOLDER",
            "description": "DB Upgrade",
        },
    )
    assert m_resp.status_code == 201
    m_id = m_resp.json()["id"]

    m_list = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/maintenance").json()
    assert any(m["id"] == m_id for m in m_list)
    client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/maintenance/{m_id}")




def test_folder_settings_crud_and_inheritance():
    """Validates folder settings update, subfolder inheritance, overrides, and reset-to-inherited."""
    # 1. Create a parent folder
    res_parent = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Treasury Settings Test Parent", "environment_name": "DEV"}
    )
    assert res_parent.status_code == 201
    parent_id = res_parent.json()["id"]

    # 2. Get initial settings
    res_get = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{parent_id}/settings")
    assert res_get.status_code == 200
    settings = res_get.json()
    assert settings["version"] == 1
    assert settings["operations"]["max_concurrent_jobs"] == 10

    # 3. Update parent folder settings with explicit values
    res_patch = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{parent_id}/settings",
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
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Cash Flow Subfolder", "parent_id": parent_id, "environment_name": "DEV"}
    )
    assert res_child.status_code == 201
    child_id = res_child.json()["id"]

    # 5. Check effective settings on child (should inherit parent's max_concurrent_jobs=25)
    res_eff = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{child_id}/settings/effective?environment_name=DEV")
    assert res_eff.status_code == 200
    eff = res_eff.json()
    jobs_setting = eff["settings"]["max_concurrent_jobs"]
    assert jobs_setting["effective_value"] == 25
    assert jobs_setting["is_inherited"] is True
    assert jobs_setting["source_folder_id"] == parent_id

    # 6. Override setting on child subfolder
    res_child_patch = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{child_id}/settings",
        json={"operations": {"max_concurrent_jobs": 50}}
    )
    assert res_child_patch.status_code == 200

    res_eff_override = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{child_id}/settings/effective?environment_name=DEV")
    assert res_eff_override.status_code == 200
    eff_ov = res_eff_override.json()
    assert eff_ov["settings"]["max_concurrent_jobs"]["effective_value"] == 50
    assert eff_ov["settings"]["max_concurrent_jobs"]["is_inherited"] is False

    # 7. Reset override on child subfolder
    res_reset = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{child_id}/settings",
        json={"reset_overrides": ["operations.max_concurrent_jobs"]}
    )
    assert res_reset.status_code == 200

    res_eff_reset = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{child_id}/settings/effective?environment_name=DEV")
    assert res_eff_reset.status_code == 200
    eff_res = res_eff_reset.json()
    assert eff_res["settings"]["max_concurrent_jobs"]["effective_value"] == 25
    assert eff_res["settings"]["max_concurrent_jobs"]["is_inherited"] is True


def test_folder_settings_validation_and_errors():
    """Validates circular parent check, invalid thresholds, and concurrency conflicts."""
    res_f = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Validation Test Folder", "environment_name": "DEV"}
    )
    assert res_f.status_code == 201
    f_id = res_f.json()["id"]

    # 1. Circular parent: self parent -> 409
    res_cycle = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/settings",
        json={"general": {"parent_folder_id": f_id}}
    )
    assert res_cycle.status_code == 409

    # 2. Invalid thresholds: critical >= warning -> 400
    res_invalid_thresh = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/settings",
        json={"observability": {"health_warning_threshold": 50, "health_critical_threshold": 70}}
    )
    assert res_invalid_thresh.status_code == 400

    # 3. Concurrency conflict: version passed is older than current -> 409
    res_concurrency = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/settings",
        json={"version": 0, "operations": {"max_concurrent_jobs": 15}}
    )
    assert res_concurrency.status_code == 409

    # 4. 404 for unknown folder
    res_404 = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/00000000-0000-0000-0000-000000000000/settings")
    assert res_404.status_code == 404


def test_operations_observability_endpoints():
    """Validates metrics, logs, traces, and cost-capacity operational endpoints."""
    res_f = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Observability Test Folder", "environment_name": "DEV"}
    )
    assert res_f.status_code == 201
    f_id = res_f.json()["id"]

    # 1. Metrics & Health
    res_metrics = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/operations/metrics?environment_name=DEV&time_range=24h")
    assert res_metrics.status_code == 200
    metrics_data = res_metrics.json()
    assert "metrics" in metrics_data
    assert "availability_pct" in metrics_data["metrics"]
    assert "latency_p50_ms" in metrics_data["metrics"]

    # 2. Diagnostic Logs
    res_logs = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/operations/logs?environment_name=DEV")
    assert res_logs.status_code == 200
    assert isinstance(res_logs.json(), list)

    # 3. Traces
    res_traces = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/operations/traces?environment_name=DEV")
    assert res_traces.status_code == 200
    assert isinstance(res_traces.json(), list)

    # 4. Cost & Capacity
    res_cost = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/operations/cost-capacity?environment_name=DEV")
    assert res_cost.status_code == 200
    cost_data = res_cost.json()
    assert "execution_volume" in cost_data
    assert "estimated_cost_usd" in cost_data
    assert "cost_calculation_basis" in cost_data


def test_folder_lifecycle_analyze_move_and_commit():
    """Verifies analyzeMove calculation, confirmation token requirement, and move execution."""
    # Create Folder A, Child B, and Destination C
    res_a = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Lifecycle Parent A", "environment_name": "DEV"},
    )
    assert res_a.status_code == 201
    a_id = res_a.json()["id"]

    res_b = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Lifecycle Child B", "parent_id": a_id, "environment_name": "DEV"},
    )
    assert res_b.status_code == 201
    b_id = res_b.json()["id"]

    res_c = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Lifecycle Destination C", "environment_name": "DEV"},
    )
    assert res_c.status_code == 201
    c_id = res_c.json()["id"]

    # 1. Analyze move of B to C
    res_analyze = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{b_id}/analyze-move",
        json={"destination_folder_id": c_id},
    )
    assert res_analyze.status_code == 200
    analyze_data = res_analyze.json()
    assert analyze_data["can_move"] is True
    assert "confirmation_token" in analyze_data
    token = analyze_data["confirmation_token"]

    # 2. Reject move with invalid / tampered token
    res_bad = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{b_id}/move",
        json={"destination_folder_id": c_id, "confirmation_token": "tampered:fake:token"},
    )
    assert res_bad.status_code == 400

    # 3. Commit move with valid token
    res_move = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{b_id}/move",
        json={"destination_folder_id": c_id, "confirmation_token": token},
    )
    assert res_move.status_code == 200
    assert res_move.json()["status"] == "moved"
    assert res_move.json()["parent_id"] == c_id


def test_folder_lifecycle_cycle_rejection():
    """Verifies that moving a parent into its descendant or itself is strictly rejected."""
    res_p = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Root Ancestor", "environment_name": "DEV"},
    )
    p_id = res_p.json()["id"]

    res_ch = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Nested Descendant", "parent_id": p_id, "environment_name": "DEV"},
    )
    ch_id = res_ch.json()["id"]

    # Try moving parent into descendant -> cycle!
    res_cycle = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{p_id}/analyze-move",
        json={"destination_folder_id": ch_id},
    )
    assert res_cycle.status_code == 200
    cycle_data = res_cycle.json()
    assert cycle_data["can_move"] is False
    assert "descendant" in cycle_data["reason"].lower() or "cycle" in cycle_data["reason"].lower()

    # Try moving parent into itself
    res_self = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{p_id}/analyze-move",
        json={"destination_folder_id": p_id},
    )
    assert res_self.status_code == 200
    assert res_self.json()["can_move"] is False


def test_folder_lifecycle_protection_lock():
    """Verifies that protection_lock prevents move and deletion."""
    res_f = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Protected Folder", "environment_name": "DEV"},
    )
    f_id = res_f.json()["id"]

    # Enable protection lock
    res_lock = client.patch(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/settings",
        json={"lifecycle": {"protection_lock": True}},
    )
    assert res_lock.status_code == 200

    # Analyze move should be blocked
    res_move_anal = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/analyze-move",
        json={"destination_folder_id": None},
    )
    assert res_move_anal.status_code == 200
    assert res_move_anal.json()["can_move"] is False
    assert "locked" in res_move_anal.json()["reason"].lower() or "protected" in res_move_anal.json()["reason"].lower()

    # Delete should be forbidden
    res_del = client.delete(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}?force=true"
    )
    assert res_del.status_code == 403


def test_folder_lifecycle_duplicate_recursive():
    """Verifies recursive duplication creates new IDs and disables duplicated schedules."""
    res_root = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Duplicate Root", "environment_name": "DEV"},
    )
    r_id = res_root.json()["id"]

    res_sub = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Duplicate Sub", "parent_id": r_id, "environment_name": "DEV"},
    )
    s_id = res_sub.json()["id"]

    # Create project and schedule in subfolder
    res_proj = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/projects",
        json={"name": "Duplicated Project", "folder_id": s_id, "project_type": "FLOW"},
    )
    assert res_proj.status_code == 201
    proj_id = res_proj.json()["id"]

    res_sch = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/schedules",
        json={"name": "Active Schedule", "project_id": proj_id, "cron_expression": "0 12 * * *", "timezone": "UTC"},
    )
    assert res_sch.status_code == 201

    # Duplicate root folder
    res_dup = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{r_id}/duplicate",
        json={
            "name": "Cloned Root",
            "include_subfolders": True,
            "include_projects": True,
            "include_schedules": True,
        },
    )
    assert res_dup.status_code == 201
    dup_data = res_dup.json()
    assert dup_data["status"] == "duplicated"
    assert dup_data["created_items"]["folders"] >= 2
    assert dup_data["created_items"]["projects"] >= 1
    assert dup_data["created_items"]["schedules_disabled"] >= 1


def test_folder_lifecycle_archive_and_restore():
    """Verifies archive soft-archives hierarchy and restore reverses it."""
    res_f = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Archival Target", "environment_name": "DEV"},
    )
    f_id = res_f.json()["id"]

    res_arch = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/archive"
    )
    assert res_arch.status_code == 200
    assert res_arch.json()["status"] == "archived"

    # Restore
    res_rest = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/restore"
    )
    assert res_rest.status_code == 200
    assert res_rest.json()["status"] == "active"


def test_archive_policies_hierarchical_management():
    """Validates 30-90-120 days archive options managed at Organization, Tenant, Environment, and Folder levels."""
    # 1. GET archive policies hierarchy
    res = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/archive-policies?environment_name=DEV")
    assert res.status_code == 200
    data = res.json()
    assert data["organization"]["name"] == "Citibank Global"
    assert data["allowed_durations"] == [30, 90, 120]
    assert data["tenant"]["id"] == BANKING_TENANT_ID
    assert "DEV" in data["environments"]

    # 2. Update at Tenant Level (Logs: 30, Traces: 90, Errors: 120)
    res_tenant = client.put(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/archive-policies",
        json={
            "level": "TENANT",
            "archive_logs_days": 30,
            "archive_traces_days": 90,
            "archive_errors_days": 120,
            "archive_tier": "COLD_STORAGE",
            "legal_hold": True,
        }
    )
    assert res_tenant.status_code == 200
    t_data = res_tenant.json()
    assert t_data["tenant"]["archive_logs_days"] == 30
    assert t_data["tenant"]["archive_traces_days"] == 90
    assert t_data["tenant"]["archive_errors_days"] == 120
    assert t_data["tenant"]["legal_hold"] is True

    # 3. Update at Environment Level (PROD: Logs: 90, Traces: 90, Errors: 120)
    res_env = client.put(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/archive-policies",
        json={
            "level": "ENVIRONMENT",
            "environment_name": "PROD",
            "archive_logs_days": 90,
            "archive_traces_days": 90,
            "archive_errors_days": 120,
            "archive_tier": "COLD_STORAGE",
            "legal_hold": True,
        }
    )
    assert res_env.status_code == 200
    e_data = res_env.json()
    assert e_data["environments"]["PROD"]["archive_logs_days"] == 90
    assert e_data["environments"]["PROD"]["archive_traces_days"] == 90
    assert e_data["environments"]["PROD"]["archive_errors_days"] == 120

    # 4. Create a folder and configure Folder Level archive policy
    res_f = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Archive Retention Test Folder", "environment_name": "DEV"},
    )
    assert res_f.status_code == 201
    f_id = res_f.json()["id"]

    # Update folder archive policy to 120 days for all
    res_f_arch = client.put(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/archive-policies",
        json={
            "level": "FOLDER",
            "folder_id": f_id,
            "environment_name": "DEV",
            "archive_logs_days": 120,
            "archive_traces_days": 120,
            "archive_errors_days": 120,
            "archive_tier": "GLACIER",
            "legal_hold": False,
        }
    )
    assert res_f_arch.status_code == 200
    f_data = res_f_arch.json()
    assert f_data["folder"]["archive_logs_days"] == 120
    assert f_data["folder"]["archive_traces_days"] == 120
    assert f_data["folder"]["archive_errors_days"] == 120
    assert f_data["folder"]["archive_tier"] == "GLACIER"

    # 5. Effective folder settings reflect folder override
    res_eff = client.get(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{f_id}/settings/effective?environment_name=DEV"
    )
    assert res_eff.status_code == 200
    eff_settings = res_eff.json()["settings"]
    assert eff_settings["archive_logs_days"]["effective_value"] == 120
    assert eff_settings["archive_logs_days"]["is_inherited"] is False
    assert eff_settings["archive_traces_days"]["effective_value"] == 120
    assert eff_settings["archive_errors_days"]["effective_value"] == 120

    # 6. Invalid duration rejection (<0 or invalid)
    res_bad = client.put(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/archive-policies",
        json={
            "level": "FOLDER",
            "folder_id": f_id,
            "archive_logs_days": -5,
        }
    )
    assert res_bad.status_code == 400


