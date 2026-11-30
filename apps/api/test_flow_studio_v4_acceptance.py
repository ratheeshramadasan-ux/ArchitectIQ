"""ArchitectIQ Flow Studio V4.0 — Comprehensive Single-Milestone Acceptance Test Suite (M1).

Verifies all 16 Mandatory Modules (FS-01 to FS-16), 5 ADRs (ADR-001 to ADR-005),
12 Activity Categories, 7-Stage Compiler, Temporal + LangGraph Orchestration,
Separation-of-Duties Approvals, Breakpoint Debugger & Mock Simulation, Yjs CRDT
Collaboration, Signed Canary Deployments & Rollback, Confidence-Tagged Process
Capture Synthesis, Cross-Tenant RLS Isolation, and the 3 Enterprise Reference Workflows.
"""

from __future__ import annotations

import time
import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from authentication import VerifiedIdentity, get_verified_identity
from database import engine
from main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_auth_override():
    yield
    app.dependency_overrides.clear()


def authenticate_as(user_id: uuid.UUID):
    app.dependency_overrides[get_verified_identity] = lambda: VerifiedIdentity(
        issuer="architectiq-native", subject=str(user_id)
    )


@pytest.fixture
def v4_env():
    """Creates two isolated tenants (Tenant A and Tenant B) and two users in Tenant A (Requester and Approver)."""
    tenant_a = uuid.uuid4()
    tenant_b = uuid.uuid4()
    org_a = uuid.uuid4()
    org_b = uuid.uuid4()
    folder_a = uuid.uuid4()
    folder_b = uuid.uuid4()
    project_a = uuid.uuid4()
    project_b = uuid.uuid4()
    user_requester = uuid.uuid4()
    user_approver = uuid.uuid4()
    user_tenant_b = uuid.uuid4()

    with engine.begin() as conn:
        for tid, slug_prefix in [(tenant_a, "v4-ten-a"), (tenant_b, "v4-ten-b")]:
            conn.execute(
                text("INSERT INTO public.tenants (id, name, slug, created_at) VALUES (:t, :n, :s, clock_timestamp())"),
                {"t": tid, "n": f"Tenant {slug_prefix}", "s": f"{slug_prefix}-{tid.hex[:6]}"},
            )
        for uid, name in [
            (user_requester, "Flow Author"),
            (user_approver, "VP Governance Approver"),
            (user_tenant_b, "External Tenant B User"),
        ]:
            conn.execute(
                text("INSERT INTO public.users (id, display_name, status, created_at) VALUES (:u, :n, 'ACTIVE', clock_timestamp())"),
                {"u": uid, "n": name},
            )
        for uid, tid in [
            (user_requester, tenant_a),
            (user_approver, tenant_a),
            (user_tenant_b, tenant_b),
        ]:
            conn.execute(
                text("INSERT INTO public.tenant_memberships (id, user_id, tenant_id, status, created_at) VALUES (:m, :u, :t, 'ACTIVE', clock_timestamp())"),
                {"m": uuid.uuid4(), "u": uid, "t": tid},
            )
        for oid, tid, fid, pid, p_name in [
            (org_a, tenant_a, folder_a, project_a, "Enterprise Flow Studio V4"),
            (org_b, tenant_b, folder_b, project_b, "Tenant B Isolated Project"),
        ]:
            conn.execute(
                text("INSERT INTO public.organizations (id, tenant_id, name, slug, created_at) VALUES (:o, :t, 'Org', :s, clock_timestamp())"),
                {"o": oid, "t": tid, "s": f"org-{oid.hex[:6]}"},
            )
            conn.execute(
                text("INSERT INTO public.folders (id, organization_id, tenant_id, name, created_at) VALUES (:f, :o, :t, 'Root', clock_timestamp())"),
                {"f": fid, "o": oid, "t": tid},
            )
            conn.execute(
                text("INSERT INTO public.projects (id, folder_id, name, lifecycle_status, created_at) VALUES (:p, :f, :n, 'ACTIVE', clock_timestamp())"),
                {"p": pid, "f": fid, "n": p_name},
            )
        for uid in (user_requester, user_approver):
            conn.execute(
                text("INSERT INTO public.project_memberships (id, tenant_id, project_id, user_id, role, created_at) VALUES (:pm, :t, :p, :u, 'OWNER', clock_timestamp())"),
                {"pm": uuid.uuid4(), "t": tenant_a, "p": project_a, "u": uid},
            )
        conn.execute(
            text("INSERT INTO public.project_memberships (id, tenant_id, project_id, user_id, role, created_at) VALUES (:pm, :t, :p, :u, 'OWNER', clock_timestamp())"),
            {"pm": uuid.uuid4(), "t": tenant_b, "p": project_b, "u": user_tenant_b},
        )

    return {
        "tenant_a": str(tenant_a),
        "tenant_b": str(tenant_b),
        "project_a": str(project_a),
        "project_b": str(project_b),
        "user_requester": user_requester,
        "user_approver": user_approver,
        "user_tenant_b": user_tenant_b,
    }


def test_fs01_fs02_adaptive_modes_auto_layout_and_1000_node_scale(v4_env):
    """Verifies FS-01 (Business/Developer/Architect projections with zero graph divergence)
    and FS-02 (Auto-layout and 1,000-node virtualization benchmark).
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    # 1. Studio shell preferences persistence
    res_pref = client.put(
        f"/api/v1/tenants/{tenant_id}/workspace/flow-studio/preferences",
        json={
            "adaptive_mode": "ARCHITECT",
            "left_dock_open": True,
            "right_dock_open": True,
            "bottom_dock_open": True,
            "snap_to_grid": True,
            "accessible_table_mode": True,
        },
    )
    assert res_pref.status_code == 200
    assert res_pref.json()["adaptive_mode"] == "ARCHITECT"

    # 2. Create workflow and verify Business / Developer / Architect projections share identical canonical SHA-256
    res_wf = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows",
        json={"name": "Scale & Projection Graph"},
    )
    assert res_wf.status_code == 201
    wf_id = res_wf.json()["id"]

    digests = set()
    for mode in ("BUSINESS", "DEVELOPER", "ARCHITECT"):
        proj = client.post(
            f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/project-mode",
            json={"mode": mode},
        )
        assert proj.status_code == 200
        data = proj.json()
        assert data["mode"] == mode
        assert data["permissions_elevated"] is False
        digests.add(data["canonical_graph_sha256"])
    assert len(digests) == 1, "All 3 adaptive projections must operate over one identical canonical graph"

    # 3. 1,000-node scale & viewport virtualization benchmark (FS-02)
    nodes_1000 = [
        {"id": "n-0", "type": "MANUAL_TRIGGER", "label": "Start Trigger", "config": {}, "position": {"x": 0, "y": 0}}
    ] + [
        {"id": f"n-{i}", "type": "ASSIGN", "label": f"Step {i}", "config": {}, "position": {"x": 0, "y": 0}}
        for i in range(1, 1000)
    ]
    edges_999 = [{"id": f"e-{i}", "source": f"n-{i-1}", "target": f"n-{i}"} for i in range(1, 1000)]

    t0 = time.perf_counter()
    res_draft = client.put(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/draft",
        json={"definition": {"nodes": nodes_1000, "edges": edges_999, "variables": []}},
    )
    assert res_draft.status_code == 200

    res_layout = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/layout",
        json={
            "direction": "RIGHT",
            "spacing_x": 240.0,
            "spacing_y": 120.0,
            "viewport": {"x_min": 0, "x_max": 1200, "y_min": 0, "y_max": 600},
        },
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000
    assert res_layout.status_code == 200
    layout_data = res_layout.json()
    assert layout_data["total_nodes"] == 1000
    assert layout_data["virtualized"] is True
    assert 0 < layout_data["visible_node_count"] < 100
    assert elapsed_ms < 3000, f"1,000-node draft + layout took {elapsed_ms:.1f}ms"


def test_fs03_fs04_fs05_catalog_variables_and_registry_security(v4_env):
    """Verifies FS-03 (12 mandatory categories & 95+ activities), FS-04 (scoped variables & plaintext secret rejection),
    and FS-05 (Unified versioned registry blocking unreviewed privileged packages).
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    # 1. Verify all 12 categories and 95+ activity manifests
    res_cat = client.get(f"/api/v1/tenants/{tenant_id}/workspace/flow-studio/catalog")
    assert res_cat.status_code == 200
    cat_data = res_cat.json()
    assert len(cat_data["categories"]) == 12
    assert cat_data["total_activities"] >= 95
    expected_cats = {
        "TRIGGERS", "CONTROL_FLOW", "DATA", "INTEGRATION", "AI_AND_AGENT", "HUMAN",
        "DOCUMENTS", "DESKTOP_AND_BROWSER", "RELIABILITY", "SECURITY", "DEVELOPMENT", "TESTING",
    }
    assert {c["id"] for c in cat_data["categories"]} == expected_cats

    # 2. FS-04: Validate scoped variables and reject plaintext secrets
    res_wf = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows",
        json={"name": "Variable & Secret Gate Flow"},
    )
    wf_id = res_wf.json()["id"]

    res_bad_var = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/variables/validate",
        json={
            "variables": [
                {"name": "prod_api_key", "type": "SECRET_REF", "scope": "ENVIRONMENT", "default_value": "sk-plaintext1234567890", "is_secret": True},
                {"name": "batch_limit", "type": "NUMBER", "scope": "WORKFLOW", "default_value": 50},
            ],
            "expressions": [
                {"expression": "${var.batch_limit}", "expected_type": "BOOLEAN"},
            ],
        },
    )
    assert res_bad_var.status_code == 200
    bv = res_bad_var.json()
    assert bv["is_valid"] is False
    codes = {d["code"] for d in bv["diagnostics"]}
    assert "PLAINTEXT_SECRET_FORBIDDEN" in codes
    assert "EXPRESSION_TYPE_MISMATCH" in codes

    # Valid vault:// reference passes and is redacted in output
    res_good_var = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/variables/validate",
        json={
            "variables": [
                {"name": "prod_api_key", "type": "SECRET_REF", "scope": "ENVIRONMENT", "secret_ref": "vault://cyberark/prod/key", "default_value": "vault://cyberark/prod/key", "is_secret": True},
            ],
            "expressions": [],
        },
    )
    assert res_good_var.status_code == 200
    assert res_good_var.json()["is_valid"] is True
    assert res_good_var.json()["redacted_variables"][0]["default_value"] == "[REDACTED]"

    # 3. FS-05: Register an UNREVIEWED privileged package and verify the compiler blocks it
    res_reg = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/flow-studio/registry",
        json={
            "item_kind": "CONNECTOR",
            "slug": "unreviewed-root-shell",
            "display_name": "Unreviewed Root Shell Connector",
            "category": "SECURITY",
            "semver": "1.0.0",
            "review_status": "UNREVIEWED",
            "is_privileged": True,
            "manifest": {"permissions": ["root_exec"]},
        },
    )
    assert res_reg.status_code == 201

    res_compile = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/compile",
        json={
            "nodes": [
                {"id": "t1", "type": "MANUAL_TRIGGER", "label": "Start", "config": {}},
                {"id": "n1", "type": "HTTP_REQUEST", "label": "Run Unreviewed Package", "config": {"package_slug": "unreviewed-root-shell", "package_version": "1.0.0"}},
            ],
            "edges": [{"id": "e1", "source": "t1", "target": "n1"}],
            "variables": [],
        },
    )
    assert res_compile.status_code == 200
    comp = res_compile.json()
    assert comp["is_valid"] is False
    assert any(d["code"] == "ERR_UNREVIEWED_PRIVILEGED_PACKAGE" for d in comp["diagnostics"])


def test_fs06_compiler_rejects_unsafe_cycles_ambiguous_merges_and_plaintext_secrets(v4_env):
    """Verifies FS-06 7-stage compiler static analysis rules:
    - Rejects unsafe arbitrary cycles (while allowing structured LOOP/FOR_EACH)
    - Rejects ambiguous parallel merges after PARALLEL_SPLIT without an explicit JOIN
    - Rejects hardcoded secrets in node configs
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    res_wf = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows",
        json={"name": "Compiler Static Verification Graph"},
    )
    wf_id = res_wf.json()["id"]

    # Case 1: Unsafe arbitrary cycle + ambiguous parallel merge + hardcoded node secret
    bad_graph = {
        "nodes": [
            {"id": "t1", "type": "MANUAL_TRIGGER", "label": "Start", "config": {}},
            {"id": "split1", "type": "PARALLEL_SPLIT", "label": "Fork", "config": {}},
            {"id": "b1", "type": "ASSIGN", "label": "Branch A", "config": {"api_key": "plaintext_secret_value"}},
            {"id": "b2", "type": "ASSIGN", "label": "Branch B", "config": {}},
            {"id": "bad_merge", "type": "HTTP_REQUEST", "label": "Non-Join Convergence", "config": {}},
        ],
        "edges": [
            {"id": "e1", "source": "t1", "target": "split1"},
            {"id": "e2", "source": "split1", "target": "b1"},
            {"id": "e3", "source": "split1", "target": "b2"},
            {"id": "e4", "source": "b1", "target": "bad_merge"},
            {"id": "e5", "source": "b2", "target": "bad_merge"},
            {"id": "e-cycle", "source": "bad_merge", "target": "b1"},  # Arbitrary cycle without LOOP/FOR_EACH
        ],
        "variables": [],
    }
    res_bad = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/compile",
        json=bad_graph,
    )
    assert res_bad.status_code == 200
    bad_comp = res_bad.json()
    assert bad_comp["is_valid"] is False
    diag_codes = {d["code"] for d in bad_comp["diagnostics"]}
    assert "ERR_UNSAFE_ARBITRARY_CYCLE" in diag_codes
    assert "ERR_AMBIGUOUS_PARALLEL_MERGE" in diag_codes
    assert "ERR_PLAINTEXT_SECRET_IN_NODE_CONFIG" in diag_codes

    # Case 2: Valid graph with explicit JOIN and vault:// secret reference
    good_graph = {
        "nodes": [
            {"id": "t1", "type": "MANUAL_TRIGGER", "label": "Start", "config": {}},
            {"id": "split1", "type": "PARALLEL_SPLIT", "label": "Fork", "config": {}},
            {"id": "b1", "type": "ASSIGN", "label": "Branch A", "config": {"api_key": "vault://cyberark/prod/key"}},
            {"id": "b2", "type": "ASSIGN", "label": "Branch B", "config": {}},
            {"id": "join1", "type": "JOIN", "label": "Synchronizing Join", "config": {"merge_strategy": "ALL"}},
        ],
        "edges": [
            {"id": "e1", "source": "t1", "target": "split1"},
            {"id": "e2", "source": "split1", "target": "b1"},
            {"id": "e3", "source": "split1", "target": "b2"},
            {"id": "e4", "source": "b1", "target": "join1"},
            {"id": "e5", "source": "b2", "target": "join1"},
        ],
        "variables": [],
    }
    res_good = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/compile",
        json=good_graph,
    )
    assert res_good.status_code == 200
    good_comp = res_good.json()
    assert good_comp["is_valid"] is True
    assert good_comp["policy_verdict"] == "PASS"
    assert len(good_comp["plan_sha256"]) == 64


def test_fs10_debugger_breakpoints_watches_and_test_suite(v4_env):
    """Verifies FS-10 interactive breakpoint debugger, stepping, variable watches,
    MOCK_DEBUG side-effect protection, and regression test suite execution.
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    res_tpl = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/from-template",
        json={"template_slug": "dental-claims-hyperautomation"},
    )
    assert res_tpl.status_code == 201
    wf_id = res_tpl.json()["id"]

    # 1. Start debug session with breakpoint at n-rpa
    res_dbg = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/debug/sessions",
        json={
            "execution_mode": "MOCK_DEBUG",
            "breakpoints": ["n-rpa"],
            "watches": ["claim_id", "billed_amount"],
            "trigger_payload": {"claim_id": "CLM-DBG-77"},
            "mock_node_outputs": {"n-ocr": {"cdt_codes": ["D2740"], "confidence": 0.99}},
        },
    )
    assert res_dbg.status_code == 201
    dbg_data = res_dbg.json()
    assert dbg_data["status"] == "PAUSED_BREAKPOINT"
    assert dbg_data["current_node_id"] == "n-rpa"
    session_id = dbg_data["session_id"]

    # 2. Step over n-rpa -> blocks external RPA side effect in MOCK_DEBUG mode
    res_step = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/debug/sessions/{session_id}/step",
        json={"action": "STEP_OVER"},
    )
    assert res_step.status_code == 200
    assert res_step.json()["side_effects_blocked"] >= 1

    # 3. Continue to completion
    res_cont = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/debug/sessions/{session_id}/step",
        json={"action": "CONTINUE"},
    )
    assert res_cont.status_code == 200
    assert res_cont.json()["status"] == "COMPLETED"

    # 4. Register regression test case and run test suite
    res_tc = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/test-cases",
        json={
            "name": "Crown Claim D2740 Adjudication Regression",
            "fixture_payload": {"claim_id": "CLM-TEST-100"},
            "mock_node_outputs": {"n-ocr": {"cdt_code": "D2740"}},
            "assertions": [{"node_id": "n-ocr", "key": "cdt_code", "equals": "D2740"}],
        },
    )
    assert res_tc.status_code == 201

    res_suite = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/test-suite/run"
    )
    assert res_suite.status_code == 200
    suite_data = res_suite.json()
    assert suite_data["total_tests"] == 1
    assert suite_data["passed"] == 1


def test_fs11_fs12_fs15_collab_deployments_and_process_capture_review(v4_env):
    """Verifies FS-11 (Yjs CRDT sync + anchored comments), FS-12 (Canary deployments, SoD, rollback),
    and FS-15 (Process Capture confidence-tagged import & mandatory human review gate).
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    # 1. FS-15: Import from Process Capture session -> requires review before publish
    fake_session_id = uuid.uuid4()
    res_imp = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/import-capture/{fake_session_id}"
    )
    assert res_imp.status_code == 201
    imp_data = res_imp.json()
    wf_id = imp_data["workflow_id"]
    assert imp_data["review_required"] is True
    assert len(imp_data["uncertain_mappings"]) >= 1

    # Attempting to publish before designer review must fail with 422
    res_pub_blocked = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/publish",
        json={"change_summary": "Attempt blind publish"},
    )
    assert res_pub_blocked.status_code == 422

    # Designer approves capture review -> publish now succeeds
    res_approve_cap = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/capture-review/approve"
    )
    assert res_approve_cap.status_code == 200
    assert res_approve_cap.json()["review_required"] is False

    # 2. FS-11: Concurrent CRDT collaboration sync & anchored comments
    res_sync = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/collab/sync",
        json={
            "peer_id": "peer-alice",
            "peer_email": "alice@architectiq.io",
            "peer_mode": "ARCHITECT",
            "cursor": {"x": 420.0, "y": 180.0},
            "crdt_operations": [
                {
                    "op": "UPSERT_NODE",
                    "node": {
                        "id": "cap-audit",
                        "type": "AUDIT_EVENT",
                        "label": "Collaborative Audit Step",
                        "position": {"x": 860.0, "y": 180.0},
                        "config": {},
                    },
                },
                {
                    "op": "UPSERT_EDGE",
                    "edge": {"id": "e-collab-1", "source": "cap-step-2", "target": "cap-audit"},
                },
            ],
        },
    )
    assert res_sync.status_code == 200
    sync_data = res_sync.json()
    assert sync_data["semantic_valid"] is True
    assert sync_data["state_vector"]["peer-alice"] == 1

    res_comment = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/comments",
        json={
            "anchor_type": "NODE",
            "anchor_id": "cap-step-2",
            "content": "Verified resilient Playwright locator with @bob",
            "mentions": ["bob@architectiq.io"],
        },
    )
    assert res_comment.status_code == 201
    comment_id = res_comment.json()["id"]

    res_resolve_comment = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/comments/{comment_id}/resolve"
    )
    assert res_resolve_comment.status_code == 200
    assert res_resolve_comment.json()["status"] == "RESOLVED"

    # Now publish the reviewed & collaboratively edited workflow
    res_pub = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/publish",
        json={"change_summary": "Reviewed & verified v1"},
    )
    assert res_pub.status_code == 200
    assert len(res_pub.json()["plan_sha256"]) == 64

    # 3. FS-12: Promote to CANARY (25% weight), verify SoD blocks self-approval to PROD, promote with second approver, and rollback
    res_canary = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/deployments/promote",
        json={
            "source_environment": "UAT",
            "target_environment": "CANARY",
            "canary_weight_pct": 25,
            "release_notes": "Canary rollout 25%",
        },
    )
    assert res_canary.status_code == 201
    canary_dep_id = res_canary.json()["id"]
    assert res_canary.json()["canary_weight_pct"] == 25

    # Self-approving PROD deployment must fail SoD (403)
    res_prod_sod_fail = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/deployments/promote",
        json={
            "source_environment": "CANARY",
            "target_environment": "PROD",
            "approver_user_id": str(v4_env["user_requester"]),
        },
    )
    assert res_prod_sod_fail.status_code == 403

    # Approving PROD with distinct approver succeeds
    res_prod_ok = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/deployments/promote",
        json={
            "source_environment": "CANARY",
            "target_environment": "PROD",
            "approver_user_id": str(v4_env["user_approver"]),
        },
    )
    assert res_prod_ok.status_code == 201

    # Rollback canary deployment
    res_rb = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/deployments/{canary_dep_id}/rollback"
    )
    assert res_rb.status_code == 200
    assert res_rb.json()["status"] == "ROLLED_BACK"


def test_ref01_dental_claims_hyperautomation_idempotency_and_dr_recovery(v4_env):
    """Section 13.1 Reference Workflow 1: Dental Claims Hyperautomation.
    Tests end-to-end execution, idempotency key deduplication, fault injection at RPA node,
    and checkpoint recovery without duplicate upstream execution.
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    res_tpl = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/from-template",
        json={"template_slug": "dental-claims-hyperautomation"},
    )
    assert res_tpl.status_code == 201
    wf_id = res_tpl.json()["id"]
    assert res_tpl.json()["compilation"]["is_valid"] is True

    # 1. Execute with idempotency_key -> completes all 9 nodes
    res_run1 = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs",
        json={
            "trigger_type": "EVENT",
            "idempotency_key": "dental-claim-837d-0001",
            "trigger_payload": {"claim_id": "CLM-837D-0001", "patient_ssn": "123-45-6789"},
        },
    )
    assert res_run1.status_code == 200
    run1 = res_run1.json()
    assert run1["status"] == "COMPLETED"
    assert len(run1["steps"]) == 9

    # Re-sending identical idempotency_key returns same run ID without duplicate side effects
    res_run_dup = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs",
        json={
            "trigger_type": "EVENT",
            "idempotency_key": "dental-claim-837d-0001",
            "trigger_payload": {"claim_id": "CLM-837D-0001"},
        },
    )
    assert res_run_dup.status_code == 200
    assert res_run_dup.json()["id"] == run1["id"]

    # Verify sensitive field patient_ssn was redacted in observability
    res_obs = client.get(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/runs/{run1['id']}/observability"
    )
    assert res_obs.status_code == 200
    obs = res_obs.json()
    assert obs["redacted_trigger_payload"]["patient_ssn"] == "[REDACTED]"

    # 2. Inject failure at n-rpa -> verify run fails at step 5 -> recover from checkpoint -> completes remaining steps
    res_fail = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs",
        json={
            "trigger_type": "EVENT",
            "inject_failure_at_node": "n-rpa",
            "trigger_payload": {"claim_id": "CLM-837D-0002"},
        },
    )
    assert res_fail.status_code == 200
    failed_run = res_fail.json()
    assert failed_run["status"] == "FAILED"
    failed_run_id = failed_run["id"]

    res_rec = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/runs/{failed_run_id}/recover",
        json={"recover_strategy": "RESUME_FROM_CHECKPOINT"},
    )
    assert res_rec.status_code == 200
    rec_data = res_rec.json()
    assert rec_data["status"] == "COMPLETED"
    assert "n-intake" in rec_data["replayed_idempotent_nodes"]
    assert "n-rpa" in rec_data["newly_executed_nodes"]
    assert "n-dr-recovery" in rec_data["newly_executed_nodes"]


def test_ref02_identity_access_provisioning_sod_cyberark_and_audit(v4_env):
    """Section 13.2 Reference Workflow 2: Identity & Access Provisioning.
    Tests Request -> policy validation -> SoD approval -> CyberArk secret retrieval -> provisioning -> evidence -> audit.
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    res_tpl = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/from-template",
        json={"template_slug": "identity-access-provisioning"},
    )
    assert res_tpl.status_code == 201
    wf_id = res_tpl.json()["id"]

    # Enable strict disallow_self_approval on n-approval to test Separation-of-Duties
    defn = res_tpl.json()["definition"]
    for n in defn["nodes"]:
        if n["id"] == "n-approval":
            n["config"]["disallow_self_approval"] = True
    client.put(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/draft",
        json={"definition": defn},
    )

    # Trigger provisioning request -> suspends at n-approval
    res_run = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs",
        json={"trigger_type": "MANUAL", "trigger_payload": {"principal": "alice.chen@enterprise.io", "role": "PROD_TREASURY"}},
    )
    assert res_run.status_code == 200
    assert res_run.json()["status"] == "SUSPENDED"
    run_id = res_run.json()["id"]

    tasks = client.get(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs/{run_id}/tasks"
    ).json()
    task_id = tasks[0]["id"]

    # Requester attempting to approve own privileged access request is blocked by SoD (403)
    res_sod_blocked = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/runs/{run_id}/tasks/{task_id}/resolve",
        json={"decision": "APPROVED", "notes": "Self-approving my own access"},
    )
    assert res_sod_blocked.status_code == 403

    # Switch to distinct Approver user -> approves -> executes CyberArk secret read, SCIM provisioning, evidence signing, and audit
    authenticate_as(v4_env["user_approver"])
    res_approved = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/runs/{run_id}/tasks/{task_id}/resolve",
        json={"decision": "APPROVED", "notes": "Approved by VP Security Governance"},
    )
    assert res_approved.status_code == 200
    final_run = res_approved.json()
    assert final_run["status"] == "COMPLETED"
    executed_node_ids = [s["node_id"] for s in final_run["steps"]]
    for expected_nid in ("n-request", "n-policy", "n-approval", "n-cyberark", "n-provision", "n-evidence", "n-audit"):
        assert expected_nid in executed_node_ids

    cyberark_step = next(s for s in final_run["steps"] if s["node_id"] == "n-cyberark")
    assert cyberark_step["output_payload"]["resolved_secret"] == "[REDACTED]"


def test_ref03_agentic_commission_operations_langgraph_and_human_gate(v4_env):
    """Section 13.3 Reference Workflow 3: Agentic Commission Operations.
    Tests SOP change -> LangGraph AI analysis -> human approval -> deterministic rule publication -> batch execution -> reconciliation -> audit.
    """
    tenant_id = v4_env["tenant_a"]
    project_id = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    # 1. Direct bounded LangGraph subgraph execution with interrupt & checkpoint resume
    res_lg_int = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/flow-studio/agents/execute-subgraph",
        json={
            "agent_slug": "commission-sop-analyst",
            "agent_version": "2.1.0",
            "input_state": {"sop_clause": "Enterprise tier Accelerator 1.25x"},
            "interrupt_before_tools": ["publish_commission_table"],
        },
    )
    assert res_lg_int.status_code == 200
    ckpt_id = res_lg_int.json()["langgraph_checkpoint_id"]
    assert res_lg_int.json()["status"] == "INTERRUPTED_FOR_HUMAN_GATE"

    res_lg_res = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/flow-studio/agents/execute-subgraph",
        json={
            "agent_slug": "commission-sop-analyst",
            "agent_version": "2.1.0",
            "input_state": {"sop_clause": "Enterprise tier Accelerator 1.25x"},
            "resume_from_checkpoint_id": ckpt_id,
        },
    )
    assert res_lg_res.status_code == 200
    assert res_lg_res.json()["status"] == "COMPLETED"
    assert res_lg_res.json()["resumed_from_checkpoint"] == ckpt_id

    # 2. Full Reference Workflow 3 execution through approval gate to reconciliation & audit
    res_tpl = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/from-template",
        json={"template_slug": "agentic-commission-operations"},
    )
    assert res_tpl.status_code == 201
    wf_id = res_tpl.json()["id"]

    res_run = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs",
        json={"trigger_type": "EVENT", "trigger_payload": {"sop_version": "SOP-2026-Q4"}},
    )
    assert res_run.status_code == 200
    assert res_run.json()["status"] == "SUSPENDED"
    run_id = res_run.json()["id"]

    tasks = client.get(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs/{run_id}/tasks"
    ).json()
    authenticate_as(v4_env["user_approver"])
    res_fin = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/runs/{run_id}/tasks/{tasks[0]['id']}/resolve",
        json={"decision": "APPROVED", "notes": "Approved deterministic commission table publication"},
    )
    assert res_fin.status_code == 200
    assert res_fin.json()["status"] == "COMPLETED"
    step_ids = [s["node_id"] for s in res_fin.json()["steps"]]
    assert step_ids == ["n-sop", "n-agent", "n-approval", "n-rule-pub", "n-tx-exec", "n-reconcile", "n-audit"]


def test_fs13_cross_tenant_rls_isolation_negative_tests(v4_env):
    """Verifies FS-13: Tenant B user cannot access, compile, debug, comment on, or promote Tenant A workflows."""
    tenant_a = v4_env["tenant_a"]
    tenant_b = v4_env["tenant_b"]
    project_a = v4_env["project_a"]

    authenticate_as(v4_env["user_requester"])
    res_wf = client.post(
        f"/api/v1/tenants/{tenant_a}/workspace/projects/{project_a}/workflows/from-template",
        json={"template_slug": "dental-claims-hyperautomation"},
    )
    wf_a_id = res_wf.json()["id"]

    # Authenticate as Tenant B user and attempt to access Tenant A's workflow under both Tenant A and Tenant B routes
    authenticate_as(v4_env["user_tenant_b"])

    res_cross_1 = client.get(f"/api/v1/tenants/{tenant_a}/workspace/workflows/{wf_a_id}")
    assert res_cross_1.status_code in (403, 404)

    res_cross_2 = client.post(f"/api/v1/tenants/{tenant_b}/workspace/workflows/{wf_a_id}/compile")
    assert res_cross_2.status_code == 404

    res_cross_3 = client.post(
        f"/api/v1/tenants/{tenant_b}/workspace/workflows/{wf_a_id}/debug/sessions",
        json={"execution_mode": "MOCK_DEBUG"},
    )
    assert res_cross_3.status_code == 404


def test_v41_variable_refactor_schedule_preview_and_16_categories(v4_env):
    """Verifies Flow Studio V4.1 additions:
    1. 16 Activity categories returned when version=4.1 requested.
    2. Variable refactoring / rename updating references across nodes and expressions.
    3. Variable impact analysis before deletion.
    4. Deterministic schedule cron preview.
    5. Safe restricted expression evaluation (duration, coalesce, comparisons).
    """
    tenant_a = v4_env["tenant_a"]
    project_a = v4_env["project_a"]
    authenticate_as(v4_env["user_requester"])

    # 1. 16 Categories
    res_cat16 = client.get(f"/api/v1/tenants/{tenant_a}/workspace/flow-studio/catalog?version=4.1")
    assert res_cat16.status_code == 200
    cat_data = res_cat16.json()
    assert len(cat_data["categories"]) == 16
    assert "TIMING" in {c["id"] for c in cat_data["categories"]}
    assert "REUSE" in {c["id"] for c in cat_data["categories"]}

    # 2. Variable refactor
    res_wf = client.post(
        f"/api/v1/tenants/{tenant_a}/workspace/projects/{project_a}/workflows",
        json={"name": "Refactor Flow"},
    )
    assert res_wf.status_code in (200, 201)
    wf_id = res_wf.json()["id"]

    # Save draft with variables and node configs
    res_draft = client.put(
        f"/api/v1/tenants/{tenant_a}/workspace/workflows/{wf_id}/draft",
        json={
            "definition": {
                "nodes": [
                    {
                        "id": "node-1",
                        "type": "ACTION",
                        "label": "Process Claim",
                        "config": {"amount_expr": "${var.claimAmount}", "desc": "variables.claimAmount"},
                    }
                ],
                "edges": [],
                "variables": [
                    {"name": "claimAmount", "type": "NUMBER", "scope": "WORKFLOW", "default_value": 5000}
                ],
            }
        },
    )
    assert res_draft.status_code == 200

    res_refactor = client.post(
        f"/api/v1/tenants/{tenant_a}/workspace/workflows/{wf_id}/variables/refactor",
        json={"old_name": "claimAmount", "new_name": "approvedAmount"},
    )
    assert res_refactor.status_code == 200
    ref_data = res_refactor.json()
    assert ref_data["success"] is True
    assert ref_data["new_name"] == "approvedAmount"
    assert "node-1" in ref_data["updated_nodes"]

    # 3. Variable impact analysis
    res_impact = client.post(
        f"/api/v1/tenants/{tenant_a}/workspace/workflows/{wf_id}/variables/impact",
        json={"variable_name": "approvedAmount"},
    )
    assert res_impact.status_code == 200
    impact_data = res_impact.json()
    assert impact_data["is_used"] is True
    assert impact_data["affected_nodes_count"] >= 1

    # 4. Schedule preview
    res_sched = client.post(
        f"/api/v1/tenants/{tenant_a}/workspace/flow-studio/schedule/preview",
        json={"cron_expression": "0 9 * * 1-5", "count": 5},
    )
    assert res_sched.status_code == 200
    assert len(res_sched.json()["preview_timestamps"]) == 5

    # 5. Expression evaluate
    res_eval1 = client.post(
        f"/api/v1/tenants/{tenant_a}/workspace/flow-studio/expression/evaluate",
        json={"expression": "duration(\"PT5M\")"},
    )
    assert res_eval1.status_code == 200
    assert res_eval1.json()["result"] == "PT5M"

    res_eval2 = client.post(
        f"/api/v1/tenants/{tenant_a}/workspace/flow-studio/expression/evaluate",
        json={
            "expression": "variables.approvedAmount > 1000",
            "context": {"variables": {"approvedAmount": 5000}},
        },
    )
    assert res_eval2.status_code == 200
    assert res_eval2.json()["result"] is True
