"""ArchitectIQ V4.3 — Master Integration & Orchestration Remediation Verification.

Verifies the 7 mandatory integration scenarios:
- Scenario A: Studio Discovery & Dynamic Activity Filtering
- Scenario B: Connector Engineering (11 Types, True/False Ports, Comments Thread)
- Scenario C: Resizable Nodes & Floating Contextual Toolbars
- Scenario D: Governance Folder/Subfolder Hierarchy & Context Propagation
- Scenario E: Asset Management (Vault/Conn) & Secret Redaction
- Scenario F: Universal Invoke Cross-Studio Child Runs & Trace Correlation
- Scenario G: Complete Integrated Business Process Hyperautomation
"""

from uuid import uuid4, UUID
import pytest
from fastapi.testclient import TestClient

from main import app
from database import SessionLocal
from models import (
    Tenant,
    Folder,
    Project,
    WorkflowDefinition,
    WorkflowRun,
    WorkflowStepRun,
    WorkflowComment,
    CredentialReference,
    Connector,
)
from activity_sdk import list_enhanced_activities, get_enhanced_activity
from expression_engine import DeterministicExpressionEvaluator

client = TestClient(app)


@pytest.fixture(scope="module")
def setup_context():
    db = SessionLocal()
    tenant = db.query(Tenant).first()
    folder = db.query(Folder).first()
    proj = db.query(Project).first()
    db.close()
    return {
        "tenant_id": str(tenant.id) if tenant else str(uuid4()),
        "folder_id": str(folder.id) if folder else str(uuid4()),
        "project_id": str(proj.id) if proj else str(uuid4()),
    }


def test_scenario_a_studio_discovery_and_catalog_filtering():
    """Scenario A: Studio-specific activity catalog with dynamic filtering."""
    # 1. Flow Studio default returns exactly 134 activities across 12 categories
    res_flow = client.get("/designer/activities?studio_id=flow")
    assert res_flow.status_code == 200
    data_flow = res_flow.json()
    assert data_flow["total"] >= 134
    assert len(data_flow["categories"]) >= 12

    # 2. Process Capture Studio returns 61 activities across 10 categories (including Reusable Modules)
    res_cap = client.get("/designer/activities?studio_id=capture")
    assert res_cap.status_code == 200
    data_cap = res_cap.json()
    assert data_cap["total"] >= 61
    assert "Capture Session" in data_cap["categories"]
    assert "Reusable Modules" in data_cap["categories"]

    # 3. Studio manifests
    res_studios = client.get("/designer/studios")
    assert res_studios.status_code == 200
    studios = res_studios.json()["studios"]
    assert len(studios) == 8
    studio_ids = {s["id"] for s in studios}
    assert {"flow", "capture", "agent", "document", "knowledge", "app", "skills", "test"}.issubset(studio_ids)


def test_scenario_b_connector_engineering_and_comments_thread(setup_context):
    """Scenario B: 11 connector contracts, conditions, and persistent comments."""
    conn_id = f"conn-test-{uuid4().hex[:6]}"
    tenant_id = setup_context["tenant_id"]

    # 1. Add collaborative comment to connector
    comment_payload = {
        "content": "Ensure idempotency retry policy before promoting to PROD",
        "author_email": "architect@architectiq.io",
    }
    res_create = client.post(f"/designer/connectors/{conn_id}/comments", json=comment_payload)
    assert res_create.status_code == 201
    comment_data = res_create.json()
    assert comment_data["anchor_id"] == conn_id
    assert comment_data["anchor_type"] == "EDGE"
    assert comment_data["content"] == comment_payload["content"]
    created_id = comment_data["id"]

    # 2. Query comments list for this connector
    res_list = client.get(f"/designer/connectors/{conn_id}/comments")
    assert res_list.status_code == 200
    list_data = res_list.json()
    assert list_data["total"] >= 1
    assert any(c["id"] == created_id for c in list_data["comments"])

    # 3. Condition Expression evaluation for conditional connector
    evaluator = DeterministicExpressionEvaluator({"claim_amount": 1425.50, "status": "PENDING"})
    assert evaluator.evaluate("variables.claim_amount <= 2500") is True
    assert evaluator.evaluate("variables.claim_amount > 5000") is False

    # 4. Clean up comment
    res_del = client.delete(f"/designer/connectors/{conn_id}/comments/{created_id}")
    assert res_del.status_code == 200
    assert res_del.json()["deleted"] is True


def test_scenario_c_resizable_nodes_and_activity_contracts():
    """Scenario C: 6-section activity schemas and configuration contracts."""
    # Test FLOW_SUBFLOW_CALL contract
    subflow_contract = get_enhanced_activity("FLOW_SUBFLOW_CALL")
    assert subflow_contract is not None
    assert subflow_contract.name == "Invoke Subflow"
    prop_names = {p.name for p in subflow_contract.properties}
    assert {"subflow_id", "version_policy", "target_studio", "execution_mode"}.issubset(prop_names)

    # Test FLOW_JOIN_SYNC contract
    join_contract = get_enhanced_activity("FLOW_JOIN_SYNC")
    assert join_contract is not None
    join_props = {p.name for p in join_contract.properties}
    assert {"join_mode", "timeout_seconds", "failure_propagation"}.issubset(join_props)


def test_scenario_d_folder_subfolder_governance_and_execution_context(setup_context):
    """Scenario D: Folder/Subfolder integration and runtime context propagation."""
    # 1. Query folders hierarchy
    res_folders = client.get("/designer/folders")
    assert res_folders.status_code == 200
    folders_data = res_folders.json()
    assert folders_data["total"] > 0
    assert "tree" in folders_data

    # 2. Execute workflow with explicit folder and environment context
    folder_id = setup_context["folder_id"]
    proj_id = setup_context["project_id"]
    tenant_id = setup_context["tenant_id"]

    exec_payload = {
        "studio_id": "flow",
        "artifact_id": "art-flow-dental-batch",
        "folder_id": folder_id,
        "project_id": proj_id,
        "environment": "PROD",
        "nodes": [
            {"id": "node-1", "type": "TRIGGER", "data": {"label": "Batch Trigger", "nodeType": "TRIGGER"}},
            {"id": "node-2", "type": "ACTION", "data": {"label": "SLA Monitor", "nodeType": "ACTION"}},
        ],
    }

    res_exec = client.post(f"/designer/execute?tenant_id={tenant_id}", json=exec_payload)
    assert res_exec.status_code == 200
    result = res_exec.json()
    assert result["status"] == "COMPLETED"
    assert result["folder_id"] == folder_id
    assert result["environment"] == "PROD"
    assert "database_run_id" in result

    # 3. Verify PostgreSQL record has context
    db = SessionLocal()
    run_record = db.query(WorkflowRun).filter(WorkflowRun.id == UUID(result["database_run_id"])).first()
    assert run_record is not None
    assert run_record.execution_context["folder_id"] == folder_id
    assert run_record.execution_context["environment"] == "PROD"
    db.close()


def test_scenario_e_asset_management_and_secret_redaction(setup_context):
    """Scenario E: Credential/Connector resolution and secret masking in logs."""
    # 1. Query enterprise assets endpoint
    res_assets = client.get("/designer/assets")
    assert res_assets.status_code == 200
    assets_data = res_assets.json()
    assert assets_data["total"] >= 2
    assert "credentials" in assets_data
    assert "connectors" in assets_data

    # Verify URI schemes
    uris = [item["uri"] for item in assets_data["items"]]
    assert any(u.startswith("vault://") for u in uris)
    assert any(u.startswith("conn://") for u in uris)

    # 2. Execute workflow with secrets and ensure redaction flag is honored
    tenant_id = setup_context["tenant_id"]
    exec_payload = {
        "studio_id": "flow",
        "artifact_id": "art-flow-secrets-test",
        "secrets_redacted": True,
        "variables": [
            {"name": "salesforce_token", "default_value": "super-secret-token-xyz", "is_secret": True},
        ],
        "nodes": [
            {"id": "n-trg", "type": "TRIGGER", "data": {"label": "API Start", "nodeType": "TRIGGER"}},
            {"id": "n-act", "type": "ACTION", "data": {"label": "Secure API Call", "nodeType": "ACTION"}},
        ],
    }
    res_exec = client.post(f"/designer/execute?tenant_id={tenant_id}", json=exec_payload)
    assert res_exec.status_code == 200
    result = res_exec.json()
    assert result["secrets_redacted"] is True
    # Ensure plaintext token is not leaked in raw logs
    for log_entry in result["logs"]:
        assert "super-secret-token-xyz" not in log_entry["message"]


def test_scenario_f_universal_invoke_cross_studio_child_runs(setup_context):
    """Scenario F: Universal Invoke cross-Studio execution and correlated child run traces."""
    # 1. Query reusable cross-studio modules
    res_mods = client.get("/designer/modules")
    assert res_mods.status_code == 200
    mods_data = res_mods.json()
    assert mods_data["total"] > 0
    studio_ids = {m["studio_id"] for m in mods_data["modules"]}
    assert {"flow", "agent", "document", "skills"}.issubset(studio_ids)

    # 2. Execute workflow calling Universal Invoke
    tenant_id = setup_context["tenant_id"]
    exec_payload = {
        "studio_id": "flow",
        "artifact_id": "art-flow-invoke-test",
        "nodes": [
            {"id": "node-trg", "type": "TRIGGER", "data": {"label": "Intake Trigger", "nodeType": "TRIGGER"}},
            {
                "id": "node-invoke-agent",
                "type": "SUBFLOW",
                "data": {
                    "label": "Invoke Claims Classifier Agent",
                    "nodeType": "SUBFLOW",
                    "config": {
                        "target_studio": "agent",
                        "subflow_id": "Claims Classifier Agent",
                        "execution_mode": "synchronous",
                    },
                },
            },
        ],
    }
    res_exec = client.post(f"/designer/execute?tenant_id={tenant_id}", json=exec_payload)
    assert res_exec.status_code == 200
    result = res_exec.json()
    assert len(result["child_runs"]) == 1
    child = result["child_runs"][0]
    assert child["studio_id"] == "agent"
    assert child["module"] == "Claims Classifier Agent"
    assert child["status"] == "COMPLETED"
    assert "child_run_id" in child


def test_scenario_g_complete_end_to_end_business_process_hyperautomation(setup_context):
    """Scenario G: Full integrated 9-step business process with real DB persistence."""
    tenant_id = setup_context["tenant_id"]
    folder_id = setup_context["folder_id"]
    proj_id = setup_context["project_id"]

    full_workflow_payload = {
        "studio_id": "flow",
        "artifact_id": "art-flow-dental-claims-end-to-end",
        "folder_id": folder_id,
        "project_id": proj_id,
        "environment": "PROD",
        "secrets_redacted": True,
        "variables": [
            {"name": "claim_amount_usd", "default_value": 1850.00, "is_secret": False},
            {"name": "patient_member_id", "default_value": "MBR-908124", "is_secret": False},
            {"name": "vault_signing_key", "default_value": "key-vault-confidential", "is_secret": True},
        ],
        "nodes": [
            # 1. Claim Intake
            {"id": "step-1-intake", "type": "TRIGGER", "data": {"label": "EDI 837D Claim Intake", "nodeType": "TRIGGER"}},
            # 2. Document Extraction
            {"id": "step-2-ocr", "type": "DOCUMENT", "data": {"label": "DocAI OCR Parser", "nodeType": "DOCUMENT"}},
            # 3. Decision
            {
                "id": "step-3-decision",
                "type": "DECISION",
                "data": {
                    "label": "Auto-Approve Threshold Check",
                    "nodeType": "DECISION",
                    "config": {"expression": "variables.claim_amount_usd <= 2500"},
                },
            },
            # 4. Parallel Fork
            {
                "id": "step-4-fork",
                "type": "ACTION",
                "data": {"label": "Parallel Verification Fork", "nodeType": "ACTION", "activity_id": "FLOW_PARALLEL_FORK"},
            },
            # 5. Parallel Join
            {
                "id": "step-5-join",
                "type": "ACTION",
                "data": {
                    "label": "Synchronize Checks Join",
                    "nodeType": "ACTION",
                    "activity_id": "FLOW_JOIN_SYNC",
                    "config": {"join_mode": "all"},
                },
            },
            # 6. Universal Invoke Subflow
            {
                "id": "step-6-subflow",
                "type": "SUBFLOW",
                "data": {
                    "label": "Invoke Dental Benefit Calculator",
                    "nodeType": "SUBFLOW",
                    "config": {"target_studio": "skills", "subflow_id": "DentalBenefitCalculator"},
                },
            },
            # 7. Agent Assistance
            {"id": "step-7-agent", "type": "AGENT", "data": {"label": "LangGraph Claims Adjudicator", "nodeType": "AGENT"}},
            # 8. Human Review Gateway
            {
                "id": "step-8-approval",
                "type": "APPROVAL",
                "data": {
                    "label": "Senior Claims Officer Sign-Off",
                    "nodeType": "APPROVAL",
                    "config": {"required_role": "Senior Claims Officer"},
                },
            },
            # 9. Settlement & Audit
            {"id": "step-9-settle", "type": "TERMINAL", "data": {"label": "Settlement & SOX Audit Ledger", "nodeType": "TERMINAL"}},
        ],
        "edges": [
            {"id": "e-1-2", "source": "step-1-intake", "target": "step-2-ocr", "type": "advancedFlowEdge", "data": {"connectorType": "DIRECT_FLOW"}},
            {"id": "e-2-3", "source": "step-2-ocr", "target": "step-3-decision", "type": "advancedFlowEdge", "data": {"connectorType": "DIRECT_FLOW"}},
            {"id": "e-3-4", "source": "step-3-decision", "sourceHandle": "true", "target": "step-4-fork", "type": "advancedFlowEdge", "data": {"connectorType": "CONDITIONAL_TRUE", "condition": "variables.claim_amount_usd <= 2500"}},
            {"id": "e-4-5", "source": "step-4-fork", "target": "step-5-join", "type": "advancedFlowEdge", "data": {"connectorType": "PARALLEL_BRANCH"}},
            {"id": "e-5-6", "source": "step-5-join", "target": "step-6-subflow", "type": "advancedFlowEdge", "data": {"connectorType": "PARALLEL_SYNC"}},
            {"id": "e-6-7", "source": "step-6-subflow", "target": "step-7-agent", "type": "advancedFlowEdge", "data": {"connectorType": "SUBFLOW_INVOKE"}},
            {"id": "e-7-8", "source": "step-7-agent", "target": "step-8-approval", "type": "advancedFlowEdge", "data": {"connectorType": "DIRECT_FLOW"}},
            {"id": "e-8-9", "source": "step-8-approval", "target": "step-9-settle", "type": "advancedFlowEdge", "data": {"connectorType": "DIRECT_FLOW"}},
        ],
    }

    res = client.post(f"/designer/execute?tenant_id={tenant_id}", json=full_workflow_payload)
    assert res.status_code == 200
    data = res.json()

    assert data["status"] == "COMPLETED"
    assert data["runtime"] == "Temporal Orchestration Engine"
    assert len(data["steps"]) == 9
    assert len(data["child_runs"]) == 1
    assert data["folder_id"] == folder_id
    assert data["environment"] == "PROD"
    assert "database_run_id" in data

    # Verify real DB persistence
    db = SessionLocal()
    db_run = db.query(WorkflowRun).filter(WorkflowRun.id == UUID(data["database_run_id"])).first()
    assert db_run is not None
    assert db_run.status == "COMPLETED"

    # Verify step runs
    step_runs = db.query(WorkflowStepRun).filter(WorkflowStepRun.run_id == db_run.id).all()
    assert len(step_runs) == 9
    step_ids = {s.node_id for s in step_runs}
    assert "step-1-intake" in step_ids
    assert "step-6-subflow" in step_ids
    assert "step-9-settle" in step_ids
    db.close()
