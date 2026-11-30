"""ArchitectIQ V4.3 — Universal Policy Framework Hardening & Governance Tests.

Validates:
1. 8-level configuration hierarchy with recursive scope resolution.
2. 4 Policy classifications: MANDATORY, CONSTRAINED, DEFAULT, NOT_APPLICABLE.
3. Backend API enforcement rejecting unauthorized mandatory policy overrides (HTTP 422).
4. Shared retry budget preventing exponential retry amplification across nested scopes.
5. Execution deadline enforcement halting execution on timeout.
6. Idempotency enforcement preventing retries on non-idempotent operations.
7. Save draft persistence and immutable published version isolation.
8. Execution history snapshotting effective policy, provenance, constraints, and revision ID.
"""
import time
import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from authentication import VerifiedIdentity, get_verified_identity
from database import engine
from main import app
from execution_engine import resolve_node_effective_policy, execute_retry_scope_runtime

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
def policy_env():
    tenant_id = uuid.uuid4()
    org_id = uuid.uuid4()
    folder_id = uuid.uuid4()
    project_id = uuid.uuid4()
    user_id = uuid.uuid4()

    with engine.begin() as conn:
        conn.execute(
            text("INSERT INTO public.tenants (id, name, slug, created_at) VALUES (:t, 'Policy Tenant', :slug, clock_timestamp())"),
            {"t": tenant_id, "slug": f"policy-t-{tenant_id.hex[:6]}"},
        )
        conn.execute(
            text("INSERT INTO public.users (id, display_name, status, created_at) VALUES (:u, 'Policy Tester', 'ACTIVE', clock_timestamp())"),
            {"u": user_id},
        )
        conn.execute(
            text("INSERT INTO public.tenant_memberships (id, user_id, tenant_id, status, created_at) VALUES (:m, :u, :t, 'ACTIVE', clock_timestamp())"),
            {"m": uuid.uuid4(), "u": user_id, "t": tenant_id},
        )
        conn.execute(
            text("INSERT INTO public.organizations (id, tenant_id, name, slug, created_at) VALUES (:o, :t, 'Policy Org', :slug, clock_timestamp())"),
            {"o": org_id, "t": tenant_id, "slug": f"policy-org-{org_id.hex[:6]}"},
        )
        conn.execute(
            text("INSERT INTO public.folders (id, organization_id, name, created_at) VALUES (:f, :o, 'Policy Folder', clock_timestamp())"),
            {"f": folder_id, "o": org_id},
        )
        conn.execute(
            text("INSERT INTO public.projects (id, folder_id, name, lifecycle_status, created_at) VALUES (:p, :f, 'Policy Project', 'ACTIVE', clock_timestamp())"),
            {"p": project_id, "f": folder_id},
        )
        conn.execute(
            text("INSERT INTO public.project_memberships (id, tenant_id, project_id, user_id, role, created_at) VALUES (:pm, :t, :p, :u, 'OWNER', clock_timestamp())"),
            {"pm": uuid.uuid4(), "t": tenant_id, "p": project_id, "u": user_id},
        )

    return {
        "tenant_id": str(tenant_id),
        "project_id": str(project_id),
        "user_id": user_id,
    }


def test_mandatory_security_policy_enforcement():
    """Verify that mandatory governance policies (PII redaction, AES-256) cannot be bypassed."""
    node = {
        "id": "act-override-pii",
        "type": "ACTION",
        "config": {
            "sensitive_data_redaction": False,  # Attempt unauthorized override
            "encryption": "PLAINTEXT",
        },
    }
    canvas_props = {
        "sensitive_data_redaction": False,  # Canvas also attempts override
    }
    policy = resolve_node_effective_policy(node, all_nodes=[node], canvas_properties=canvas_props)

    # Mandatory locks must hold unconditionally
    assert policy["sensitive_data_redaction"] is True
    assert policy["encryption"] == "AES-256"
    assert policy["classifications"]["sensitive_data_redaction"] == "MANDATORY"
    assert policy["violations"]["unauthorized_redaction_override_rejected"] is True


def test_constrained_policy_boundaries():
    """Verify that constrained policies allow overrides within permitted bounds but clamp/flag out-of-bound values."""
    # 1. Valid override within bounds (max_attempts = 4 <= 5, timeout = 120 <= 300)
    valid_node = {
        "id": "act-valid",
        "type": "ACTION",
        "config": {"max_attempts": 4, "timeout_seconds": 120},
    }
    p_valid = resolve_node_effective_policy(valid_node, all_nodes=[valid_node])
    assert p_valid["max_retry_attempts"] == 4
    assert p_valid["timeout_seconds"] == 120
    assert p_valid["violations"]["retry_constraint_violated"] is False
    assert p_valid["violations"]["timeout_constraint_violated"] is False

    # 2. Out-of-bounds override (max_attempts = 10 > 5, timeout = 500 > 300)
    invalid_node = {
        "id": "act-invalid",
        "type": "ACTION",
        "config": {"max_attempts": 10, "timeout_seconds": 500},
    }
    p_invalid = resolve_node_effective_policy(invalid_node, all_nodes=[invalid_node])
    # Clamped to permitted bounds
    assert p_invalid["max_retry_attempts"] == 5
    assert p_invalid["timeout_seconds"] == 300
    assert p_invalid["violations"]["retry_constraint_violated"] is True
    assert p_invalid["violations"]["timeout_constraint_violated"] is True


def test_recursive_nested_scope_policy_resolution():
    """Verify deterministic policy resolution across deeply nested execution scopes."""
    scope_1 = {
        "id": "scope-outer",
        "type": "FLOW_RETRY_SCOPE",
        "label": "Outer Retry Scope",
        "config": {
            "childActivityDefaults": {"max_retry_attempts": 2, "timeout_seconds": 45},
        },
    }
    scope_2 = {
        "id": "scope-inner",
        "type": "TRY_CATCH_SCOPE",
        "label": "Inner Try/Catch",
        "parentContainerId": "scope-outer",
        "config": {
            "childActivityDefaults": {"max_retry_attempts": 3},  # Narrower default
        },
    }
    child_activity = {
        "id": "act-leaf",
        "type": "ACTION",
        "label": "Leaf Activity",
        "parentContainerId": "scope-inner",
        "config": {},  # Inherits from nearest ancestor
    }
    all_nodes = [scope_1, scope_2, child_activity]

    policy = resolve_node_effective_policy(
        child_activity,
        all_nodes=all_nodes,
        canvas_properties={"max_retry_attempts": 1, "default_activity_timeout": 90},
    )

    # Retries inherited from Scope 2 (nearest ancestor with retry default = 3)
    assert policy["max_retry_attempts"] == 3
    # Timeout inherited from Scope 1 (nearest ancestor specifying timeout = 45)
    assert policy["timeout_seconds"] == 45
    assert policy["provenance"]["retry"] == "INHERITED_FROM_SCOPE"
    assert policy["provenance"]["timeout"] == "INHERITED_FROM_SCOPE"


def test_shared_retry_budget_prevents_amplification():
    """Verify that shared retry budget prevents multiplicative retry explosion across nested scopes."""
    retry_scope = {
        "id": "scope-retry-1",
        "type": "FLOW_RETRY_SCOPE",
        "config": {"max_attempts": 5},
    }
    failing_action = {
        "id": "act-failing",
        "type": "ACTION",
        "label": "Always Failing Task",
        "parentContainerId": "scope-retry-1",
        "config": {},
    }
    all_nodes = [retry_scope, failing_action]

    # Shared retry budget set to 2 attempts across the branch
    context = {
        "_shared_retry_budget": 2,
        "_retry_attempts_consumed": 0,
        "inject_failure_at_node": "act-failing",
    }

    status_code, out_payload, err_msg = execute_retry_scope_runtime(
        retry_scope,
        context=context,
        trigger_payload={"inject_failure_at_node": "act-failing"},
        all_nodes=all_nodes,
    )

    # Must be halted by shared budget before exhausting all 5 local attempts
    assert status_code == "FAILED"
    assert out_payload["status"] == "RETRY_BUDGET_EXHAUSTED"
    assert "Shared retry budget (2) exhausted" in err_msg


def test_execution_deadline_timeout_enforcement():
    """Verify that execution deadline halts scope execution on timeout."""
    retry_scope = {
        "id": "scope-retry-deadline",
        "type": "FLOW_RETRY_SCOPE",
        "config": {"max_attempts": 3},
    }
    action = {
        "id": "act-task",
        "type": "ACTION",
        "parentContainerId": "scope-retry-deadline",
    }
    context = {
        "_execution_deadline": time.time() - 5,  # Deadline expired 5 seconds ago
        "_shared_retry_budget": 10,
    }

    status_code, out_payload, err_msg = execute_retry_scope_runtime(
        retry_scope,
        context=context,
        trigger_payload={},
        all_nodes=[retry_scope, action],
    )

    assert status_code == "FAILED"
    assert out_payload["status"] == "EXECUTION_DEADLINE_EXCEEDED"
    assert "deadline exceeded" in err_msg.lower()


def test_idempotency_blocks_non_idempotent_retries():
    """Verify that operations marked idempotent=False are blocked from automatic retry."""
    retry_scope = {
        "id": "scope-payment",
        "type": "FLOW_RETRY_SCOPE",
        "config": {"max_attempts": 3},
    }
    charge_action = {
        "id": "act-charge-card",
        "type": "ACTION",
        "label": "Process Credit Card",
        "parentContainerId": "scope-payment",
        "config": {
            "idempotent": False,  # Dangerous to retry!
            "allow_non_idempotent_retry": False,
        },
    }
    context = {
        "_shared_retry_budget": 10,
        "_retry_attempts_consumed": 0,
        "inject_failure_at_node": "act-charge-card",
    }

    status_code, out_payload, err_msg = execute_retry_scope_runtime(
        retry_scope,
        context=context,
        trigger_payload={"inject_failure_at_node": "act-charge-card"},
        all_nodes=[retry_scope, charge_action],
    )

    assert status_code == "FAILED"
    assert out_payload["status"] == "NON_IDEMPOTENT_RETRY_BLOCKED"
    assert "non-idempotent activity" in err_msg.lower()


def test_api_rejection_of_unauthorized_mandatory_policy_override(policy_env):
    """Verify backend API rejects draft updates violating mandatory organization security policies."""
    authenticate_as(policy_env["user_id"])
    tenant_id = policy_env["tenant_id"]
    project_id = policy_env["project_id"]

    # 1. Create a workflow
    create_res = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows",
        json={"name": "Governance Test Flow", "description": "Testing policy enforcement"},
    )
    assert create_res.status_code == 201
    wf_id = create_res.json()["id"]

    # 2. Attempt to save draft with sensitive_data_redaction = False (Mandatory L1 Lock)
    invalid_draft = {
        "definition": {
            "nodes": [
                {"id": "trig-1", "type": "TRIGGER", "label": "Start", "config": {}},
                {
                    "id": "act-1",
                    "type": "ACTION",
                    "label": "Task",
                    "config": {"sensitive_data_redaction": False},  # Prohibited!
                },
                {"id": "term-1", "type": "TERMINAL", "label": "End", "config": {}},
            ],
            "edges": [
                {"id": "e-1", "source": "trig-1", "target": "act-1"},
                {"id": "e-2", "source": "act-1", "target": "term-1"},
            ],
            "variables": [],
            "metadata": {"canvas_properties": {"sensitive_data_redaction": False}},
        },
        "change_summary": "Attempting to disable PII masking",
    }

    draft_res = client.put(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/draft",
        json=invalid_draft,
    )
    # Must reject with HTTP 422 Unprocessable Entity
    assert draft_res.status_code == 422
    assert "mandatory organization security policies" in draft_res.json()["detail"]["message"].lower()


def test_save_draft_persistence_and_published_version_isolation(policy_env):
    """Verify that draft changes persist across reloads, and published versions remain immutable."""
    authenticate_as(policy_env["user_id"])
    tenant_id = policy_env["tenant_id"]
    project_id = policy_env["project_id"]

    # 1. Create workflow
    create_res = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows",
        json={"name": "Persistence & Isolation Workflow", "description": "Lifecycle testing"},
    )
    assert create_res.status_code == 201
    wf_id = create_res.json()["id"]

    # 2. Save Draft v1 with valid canvas properties
    v1_definition = {
        "nodes": [
            {"id": "trig-1", "type": "TRIGGER", "label": "Start", "config": {}},
            {"id": "act-v1", "type": "ACTION", "label": "Initial Task", "config": {"max_attempts": 2}},
            {"id": "term-1", "type": "TERMINAL", "label": "End", "config": {}},
        ],
        "edges": [
            {"id": "e-1", "source": "trig-1", "target": "act-v1"},
            {"id": "e-2", "source": "act-v1", "target": "term-1"},
        ],
        "variables": [],
        "metadata": {
            "canvas_properties": {
                "max_retry_attempts": 3,
                "default_activity_timeout": 60,
                "logging_level": "INFO",
            }
        },
    }

    save_v1 = client.put(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/draft",
        json={"definition": v1_definition, "change_summary": "v1 initial baseline"},
    )
    assert save_v1.status_code == 200
    assert save_v1.json()["current_version"] == 1

    # 3. Publish v1
    pub_res = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/publish",
        json={"change_summary": "Publishing v1.0.0 Production"},
    )
    assert pub_res.status_code == 200
    assert pub_res.json()["status"] == "PUBLISHED"
    assert pub_res.json()["version"] == 1

    # 4. Modify Draft v2 (should branch to new version without mutating v1)
    v2_definition = {
        "nodes": [
            {"id": "trig-1", "type": "TRIGGER", "label": "Start", "config": {}},
            {"id": "act-v2", "type": "ACTION", "label": "Modified Task v2", "config": {"max_attempts": 4}},
            {"id": "term-1", "type": "TERMINAL", "label": "End", "config": {}},
        ],
        "edges": [
            {"id": "e-1", "source": "trig-1", "target": "act-v2"},
            {"id": "e-2", "source": "act-v2", "target": "term-1"},
        ],
        "variables": [],
        "metadata": {
            "canvas_properties": {
                "max_retry_attempts": 5,
                "default_activity_timeout": 120,
                "logging_level": "DEBUG",
            }
        },
    }

    save_v2 = client.put(
        f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/draft",
        json={"definition": v2_definition, "change_summary": "Draft updates for v2"},
    )
    assert save_v2.status_code == 200
    assert save_v2.json()["current_version"] == 2
    assert save_v2.json()["status"] == "DRAFT"

    # 5. Verify Published v1 remains completely immutable and intact
    ver_history = client.get(f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/versions")
    assert ver_history.status_code == 200
    versions = ver_history.json()
    assert len(versions) == 2

    v1_record = next(v for v in versions if v["version"] == 1)
    v2_record = next(v for v in versions if v["version"] == 2)

    assert v1_record["status"] == "PUBLISHED"
    assert v1_record["definition"]["nodes"][1]["id"] == "act-v1"
    assert v1_record["definition"]["metadata"]["canvas_properties"]["max_retry_attempts"] == 3

    assert v2_record["status"] == "DRAFT"
    assert v2_record["definition"]["nodes"][1]["id"] == "act-v2"
    assert v2_record["definition"]["metadata"]["canvas_properties"]["max_retry_attempts"] == 5


def test_runtime_policy_snapshot_recorded_in_step_execution(policy_env):
    """Verify that execution records effective policy, revision ID, provenance, and constraints in history."""
    authenticate_as(policy_env["user_id"])
    tenant_id = policy_env["tenant_id"]
    project_id = policy_env["project_id"]

    # 1. Create and publish workflow with configured canvas properties
    create_res = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows",
        json={"name": "Audit Snapshot Flow", "description": "Testing runtime policy snapshot"},
    )
    wf_id = create_res.json()["id"]

    wf_def = {
        "nodes": [
            {"id": "trig-1", "type": "TRIGGER", "label": "Start", "config": {}},
            {"id": "act-exec", "type": "ACTION", "label": "Work Task", "config": {"timeout_seconds": 45}},
            {"id": "term-1", "type": "TERMINAL", "label": "End", "config": {}},
        ],
        "edges": [
            {"id": "e-1", "source": "trig-1", "target": "act-exec"},
            {"id": "e-2", "source": "act-exec", "target": "term-1"},
        ],
        "variables": [],
        "metadata": {
            "canvas_properties": {
                "max_retry_attempts": 3,
                "default_activity_timeout": 90,
                "logging_level": "INFO",
                "shared_retry_budget": 8,
            }
        },
    }
    client.put(f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/draft", json={"definition": wf_def})
    client.post(f"/api/v1/tenants/{tenant_id}/workspace/workflows/{wf_id}/publish", json={"change_summary": "Publish v1"})

    # 2. Trigger execution run
    run_res = client.post(
        f"/api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/workflows/{wf_id}/runs",
        json={"trigger_type": "MANUAL", "trigger_payload": {"order_id": "ORD-8821"}},
    )
    assert run_res.status_code == 200
    run_id = run_res.json()["id"]

    # 3. Retrieve run details and inspect step run output payload
    detail_res = client.get(f"/api/v1/tenants/{tenant_id}/workspace/runs/{run_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    steps = detail["steps"]
    assert len(steps) >= 2

    task_step = next(s for s in steps if s["node_id"] == "act-exec")
    output = task_step["output_payload"]
    assert "effective_policy" in output

    eff = output["effective_policy"]
    assert eff["policy_revision_id"] == "rev-4.3.0-governed"
    assert eff["timeout_seconds"] == 45
    assert eff["max_retry_attempts"] == 3
    assert eff["sensitive_data_redaction"] is True
    assert eff["encryption"] == "AES-256"
    assert eff["classifications"]["sensitive_data_redaction"] == "MANDATORY"
    assert eff["classifications"]["max_retry_attempts"] == "CONSTRAINED"
    assert eff["provenance"]["timeout"] == "LOCAL_OVERRIDE"
    assert eff["provenance"]["retry"] == "INHERITED_FROM_CANVAS"
    assert eff["provenance"]["governance"] == "ENFORCED_GOVERNANCE"


def test_compose_governance_constraints_hierarchical_tightening():
    """Verify constraint composition across hierarchical levels:
    - Downstream can only tighten (decrease) max, never weaken (increase) upstream max.
    - Downstream can only raise min, never lower upstream floor.
    - Allowed options are intersected.
    - Mandatory boolean locks propagate unconditionally.
    """
    from execution_engine import compose_governance_constraints

    hierarchy = [
        {
            "level": "L1_ORGANIZATION",
            "name": "Global Enterprise Governance",
            "constraints": {
                "max_retry_attempts": {"max": 5, "min": 0},
                "default_activity_timeout": {"max": 300, "min": 5},
                "logging_level": {"allowed_options": ["DEBUG", "INFO", "WARNING", "ERROR"]},
                "sensitive_data_redaction": {"mandatory": True, "mandatory_value": True},
            },
        },
        {
            "level": "L2_TENANT",
            "name": "Financial Services Tenant",
            "constraints": {
                # Tightens max retry attempts from 5 down to 3
                "max_retry_attempts": {"max": 3},
                # Attempts to lower minimum timeout below org floor of 5 -> ignored / floor preserved!
                "default_activity_timeout": {"min": 2},
                # Narrows allowed logging levels to INFO, WARNING, ERROR
                "logging_level": {"allowed_options": ["INFO", "WARNING", "ERROR"]},
            },
        },
        {
            "level": "L4_FOLDER",
            "name": "Payment Processing Domain Folder",
            "constraints": {
                # Attempt to weaken max retries to 7 -> rejected, effectively clamped to 3!
                "max_retry_attempts": {"max": 7},
                # Attempt to disable mandatory redaction -> rejected!
                "sensitive_data_redaction": {"mandatory": False},
            },
        },
    ]

    composed = compose_governance_constraints(hierarchy)

    # 1. Max retry attempts clamped to tightest ceiling (3, not 7 or 5)
    assert composed["max_retry_attempts"]["max"] == 3
    assert composed["max_retry_attempts"]["min"] == 0
    assert composed["max_retry_attempts"]["is_conflicting"] is False

    # 2. Timeout minimum floor preserved at 5 (not lowered to 2)
    assert composed["default_activity_timeout"]["min"] == 5
    assert composed["default_activity_timeout"]["max"] == 300

    # 3. Logging level intersected (DEBUG excluded by Tenant)
    assert composed["logging_level"]["allowed_options"] == ["INFO", "WARNING", "ERROR"]

    # 4. Mandatory redaction cannot be weakened by downstream folder
    assert composed["sensitive_data_redaction"]["is_mandatory"] is True


def test_compose_governance_constraints_conflict_detection():
    """Verify that conflicting upstream vs downstream constraints are explicitly detected
    to prevent ambiguous resolution (e.g. min > max, disjoint allowed options, capability conflicts).
    """
    from execution_engine import compose_governance_constraints

    conflicting_hierarchy = [
        {
            "level": "L1_ORGANIZATION",
            "name": "Organization Level",
            "constraints": {
                "timeout_seconds": {"min": 100, "max": 200},
                "environment_mode": {"allowed_options": ["PROD", "STAGING"]},
                "crypto_policy": {
                    "required_capabilities": ["FIPS_140_2"],
                    "prohibited_capabilities": ["LEGACY_DES"],
                },
            },
        },
        {
            "level": "L2_TENANT",
            "name": "Tenant Level",
            "constraints": {
                # Tenant sets max to 50, but Org min is 100 -> min (100) > max (50) conflict!
                "timeout_seconds": {"max": 50},
                # Disjoint allowed options -> intersection empty!
                "environment_mode": {"allowed_options": ["DEV", "LOCAL"]},
                # Capability conflict: requires what Org prohibits!
                "crypto_policy": {
                    "required_capabilities": ["LEGACY_DES"],
                },
            },
        },
    ]

    composed = compose_governance_constraints(conflicting_hierarchy)

    assert composed["timeout_seconds"]["is_conflicting"] is True
    assert "exceeds maximum" in composed["timeout_seconds"]["conflict_message"]

    assert composed["environment_mode"]["is_conflicting"] is True
    assert "intersection is empty" in composed["environment_mode"]["conflict_message"]

    assert composed["crypto_policy"]["is_conflicting"] is True
    assert "is prohibited by upstream" in composed["crypto_policy"]["conflict_message"]


def test_emergency_mandatory_policy_enforcement_at_runtime():
    """Verify that emergency governance controls immediately restrict future executions
    at runtime without altering historical published workflow artifacts.
    """
    from execution_engine import resolve_node_effective_policy

    node = {"id": "act-1", "type": "ACTION", "config": {"max_attempts": 3, "timeout_seconds": 60}}
    canvas_props = {"max_retry_attempts": 3, "default_activity_timeout": 60}

    # 1. Normal resolution
    normal_res = resolve_node_effective_policy(node, [], canvas_props)
    assert normal_res["max_retry_attempts"] == 3
    assert normal_res["is_emergency_policy_active"] is False

    # 2. Sovereign Emergency Freeze injected in hierarchy policies (e.g. active incident)
    emergency_hierarchy = {
        "emergency": {
            "emergency_retry_freeze": True,
            "timeout_seconds": 15,
        }
    }
    emergency_res = resolve_node_effective_policy(node, [], canvas_props, emergency_hierarchy)
    assert emergency_res["is_emergency_policy_active"] is True
    assert emergency_res["max_retry_attempts"] == 0
    assert emergency_res["timeout_seconds"] == 15
    assert emergency_res["enforcement_outcomes"]["max_retry_attempts"] == "EMERGENCY_RETRY_FROZEN"
    assert emergency_res["enforcement_outcomes"]["timeout_seconds"] == "EMERGENCY_MANDATORY_ENFORCED"


def test_idempotency_decision_and_ambiguous_network_timeout():
    """Verify that ambiguous execution outcomes (such as network timeouts) are distinguished
    from confirmed failure, and non-idempotent operations block duplicate side effects on retry.
    """
    from execution_engine import execute_retry_scope_runtime

    retry_node = {"id": "scope-retry-1", "type": "FLOW_RETRY_SCOPE", "config": {"max_attempts": 3}}
    non_idempotent_act = {
        "id": "act-payment-charge",
        "data": {
            "parentContainerId": "scope-retry-1",
            "regionId": "ACTION",
            "label": "Charge Credit Card",
            "nodeType": "ACTION",
            "config": {
                "idempotent": False,
                "allow_non_idempotent_retry": False,
            },
        },
    }

    # Simulate ambiguous network timeout on attempt 1
    context = {"inject_failure_at_node": "act-payment-charge"}
    status, out, err = execute_retry_scope_runtime(
        retry_node,
        context,
        {"inject_failure_at_node": "act-payment-charge"},
        all_nodes=[non_idempotent_act],
        canvas_properties={"shared_retry_budget": 5},
    )

    # Retry attempt 2 is blocked because operation is non-idempotent
    assert status == "FAILED"
    assert out["status"] == "NON_IDEMPOTENT_RETRY_BLOCKED"
    assert out["idempotency_decision"] == "BLOCKED_POTENTIAL_DUPLICATE_SIDE_EFFECT"
    assert len(out["step_history"]) >= 1
    assert out["step_history"][0]["is_retry"] is False  # Initial attempt clearly distinguished from retry

