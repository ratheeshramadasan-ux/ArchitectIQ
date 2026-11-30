"""Comprehensive verification test suite for Gates G1, G2, and G3.

Validates:
1. Preservation of original val1 (200), val2 (300), and strMessageOutput ('OK') records and legacy IDs.
2. Recovered ClaimsProcessingFlow definition: 9 nodes, 8 edges, 3 variables.
3. ProviderValidation and ClaimsReconciliation correctly marked RECOVERY_REQUIRED without empty versions.
4. ScopedVariable registry integrity, direction modeling, and secret handling.
5. Dual-write and dual-read consistency across GET/PATCH /designer/artifacts.
6. Hello Message-Flow SHA256 checksum preservation.
"""

import hashlib
import json
import os
import uuid
import pytest
from fastapi.testclient import TestClient

url = "postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test"
os.environ["DATABASE_URL"] = url
os.environ["APP_DATABASE_URL"] = url
os.environ["IAM_DATABASE_URL"] = url
os.environ["AUDIT_DATABASE_URL"] = url

from database import SessionLocal
from main import app
from models import WorkflowDefinition, WorkflowVersion, ScopedVariable

client = TestClient(app)

HELLO_FLOW_ID = uuid.UUID("91664fdd-7ea2-4082-9902-279f52ab3be4")
CLAIMS_FLOW_ID = uuid.UUID("d31d7a6a-3a88-4f1f-8312-7403c489fca9")
PROVIDER_VAL_ID = uuid.UUID("fc788356-4455-4160-abf2-fc2805013b9c")
CLAIMS_RECON_ID = uuid.UUID("b61a76fa-f42e-41d3-9665-836cfc323bfd")


def test_hello_message_flow_preservation_and_checksum():
    """Verify Hello Message-Flow definition, variables, and SHA256 are intact."""
    db = SessionLocal()
    try:
        wf = db.get(WorkflowDefinition, HELLO_FLOW_ID)
        assert wf is not None
        assert wf.name == "Hello Message-Flow"

        v1 = db.query(WorkflowVersion).filter(WorkflowVersion.workflow_id == HELLO_FLOW_ID).first()
        assert v1 is not None
        assert v1.version == 1

        defn = v1.definition
        assert len(defn.get("nodes", [])) == 7
        assert len(defn.get("edges", [])) == 8

        vars_dict = {v["name"]: v for v in defn.get("variables", [])}
        assert "val1" in vars_dict
        assert vars_dict["val1"]["defaultValue"] == 200
        assert vars_dict["val1"]["id"] == "var-1795401279520"

        assert "val2" in vars_dict
        assert vars_dict["val2"]["defaultValue"] == 300
        assert vars_dict["val2"]["id"] == "var-1795401291728"

        assert "strMessageOutput" in vars_dict
        assert vars_dict["strMessageOutput"]["defaultValue"] == "OK"

        # Checksum verification
        expected_sha = "4544952a966cf0282432c2d1909c5202f25a7d401832bc68ec4524caa7ec2e56"
        actual_sha = hashlib.sha256(json.dumps(defn, sort_keys=True).encode()).hexdigest()
        assert actual_sha == expected_sha, f"Checksum altered! {actual_sha} != {expected_sha}"
    finally:
        db.close()


def test_claims_processing_flow_recovered_definition():
    """Verify ClaimsProcessingFlow has complete 9 nodes, 8 edges, 3 variables."""
    db = SessionLocal()
    try:
        wf = db.get(WorkflowDefinition, CLAIMS_FLOW_ID)
        assert wf is not None
        assert wf.name == "ClaimsProcessingFlow"

        v4 = db.query(WorkflowVersion).filter(
            WorkflowVersion.workflow_id == CLAIMS_FLOW_ID,
            WorkflowVersion.version == 4
        ).first()
        assert v4 is not None
        assert v4.status == "PUBLISHED"

        defn = v4.definition
        assert len(defn["nodes"]) == 9
        assert len(defn["edges"]) == 8

        # Verify activity node IDs match production step runs
        node_ids = [n["id"] for n in defn["nodes"]]
        assert "step-1-intake" in node_ids
        assert "step-2-ocr" in node_ids
        assert "step-3-decision" in node_ids
        assert "step-4-fork" in node_ids
        assert "step-5-join" in node_ids
        assert "step-6-subflow" in node_ids
        assert "step-7-agent" in node_ids
        assert "step-8-approval" in node_ids
        assert "step-9-settle" in node_ids

        vars_dict = {v["name"]: v for v in defn["variables"]}
        assert vars_dict["claim_amount_usd"]["defaultValue"] == 1850.00
        assert vars_dict["patient_member_id"]["defaultValue"] == "MBR-908124"
        assert vars_dict["vault_signing_key"]["isSecret"] is True
    finally:
        db.close()


def test_unrecovered_workflows_marked_recovery_required():
    """Verify ProviderValidation and ClaimsReconciliation are marked DRAFT with RECOVERY_REQUIRED notice."""
    db = SessionLocal()
    try:
        pv = db.get(WorkflowDefinition, PROVIDER_VAL_ID)
        assert pv.status == "DRAFT"
        assert "[RECOVERY_REQUIRED" in pv.description

        # Verify zero fake empty versions fabricated
        pv_vers = db.query(WorkflowVersion).filter(WorkflowVersion.workflow_id == PROVIDER_VAL_ID).all()
        assert len(pv_vers) == 0

        cr = db.get(WorkflowDefinition, CLAIMS_RECON_ID)
        assert cr.status == "DRAFT"
        assert "[RECOVERY_REQUIRED" in cr.description

        cr_vers = db.query(WorkflowVersion).filter(WorkflowVersion.workflow_id == CLAIMS_RECON_ID).all()
        assert len(cr_vers) == 0
    finally:
        db.close()


def test_scoped_variable_registry_integrity():
    """Verify scoped_variables table contents, legacy_id preservation and types."""
    db = SessionLocal()
    try:
        sv_val1 = db.query(ScopedVariable).filter(
            ScopedVariable.scope_id == HELLO_FLOW_ID,
            ScopedVariable.name == "val1"
        ).first()
        assert sv_val1 is not None
        assert sv_val1.legacy_id == "var-1795401279520"
        assert sv_val1.default_expression == "200"
        assert sv_val1.scope_type == "WORKFLOW"
        assert sv_val1.item_kind == "VARIABLE"

        sv_val2 = db.query(ScopedVariable).filter(
            ScopedVariable.scope_id == HELLO_FLOW_ID,
            ScopedVariable.name == "val2"
        ).first()
        assert sv_val2 is not None
        assert sv_val2.legacy_id == "var-1795401291728"
        assert sv_val2.default_expression == "300"

        # Verify secret handling on ClaimsProcessingFlow variable
        sv_secret = db.query(ScopedVariable).filter(
            ScopedVariable.scope_id == CLAIMS_FLOW_ID,
            ScopedVariable.name == "vault_signing_key"
        ).first()
        assert sv_secret is not None
        assert sv_secret.is_secret is True
        assert sv_secret.vault_secret_ref == "key-vault-confidential"
    finally:
        db.close()


def test_api_artifact_hydration_and_dual_write():
    """Verify GET /designer/artifacts/{id} and PATCH /designer/artifacts/{id} with scoped_variables."""
    # 1. GET Hello Message-Flow
    res = client.get(f"/designer/artifacts/{HELLO_FLOW_ID}")
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "Hello Message-Flow"
    var_names = [v["name"] for v in data["definition"]["variables"]]
    assert "val1" in var_names
    assert "val2" in var_names
    assert "strMessageOutput" in var_names

    # 2. GET ClaimsProcessingFlow
    res_claims = client.get(f"/designer/artifacts/{CLAIMS_FLOW_ID}")
    assert res_claims.status_code == 200
    claims_data = res_claims.json()
    assert len(claims_data["definition"]["nodes"]) == 9
    assert len(claims_data["definition"]["edges"]) == 8
    claims_var_names = [v["name"] for v in claims_data["definition"]["variables"]]
    assert "claim_amount_usd" in claims_var_names

    # 3. PATCH Hello Message-Flow with safe additive variable
    patch_payload = {
        "definition": {
            **data["definition"],
            "variables": [
                *data["definition"]["variables"],
                {
                    "id": "var-newAuditVar",
                    "name": "newAuditVar",
                    "type": "string",
                    "scope": "WORKFLOW",
                    "defaultValue": "Audit-Verified-2026",
                    "isSecret": False,
                    "description": "Added during G2/G3 verification test"
                }
            ]
        }
    }
    patch_res = client.patch(f"/designer/artifacts/{HELLO_FLOW_ID}", json=patch_payload)
    assert patch_res.status_code == 200

    # Verify newAuditVar in scoped_variables
    db = SessionLocal()
    try:
        new_sv = db.query(ScopedVariable).filter(
            ScopedVariable.scope_id == HELLO_FLOW_ID,
            ScopedVariable.name == "newAuditVar"
        ).first()
        assert new_sv is not None
        assert new_sv.default_expression == "Audit-Verified-2026"
        assert new_sv.legacy_id == "var-newAuditVar"

        # Cleanup test variable
        db.delete(new_sv)
        db.commit()

        # Re-save original definition to keep exact SHA256
        v1 = db.query(WorkflowVersion).filter(WorkflowVersion.workflow_id == HELLO_FLOW_ID).first()
        v1.definition = data["definition"]
        db.commit()
    finally:
        db.close()
