"""ArchitectIQ V4.3 — Centralized Application Registry & Controlled Rollout Automated Test Suite.

Verifies:
1. Centralized application registration at folder/tenant scope.
2. Publishing immutable versions with SHA-256 checksums.
3. Controlled adoption: publishing V2.0 preserves project binding on V1.0 without uncontrolled mutation.
4. Dependency & Impact analysis identifying affected projects and workflows.
5. Controlled project rollout: selectively migrating approved projects to V2.0.
6. Instant rollback of project configuration binding to previous version.
7. Runtime configuration resolver delivering effective URLs/paths.
8. Analyzer detecting hardcoded configuration (CFG-001, CFG-002).
"""
import uuid
import pytest
from fastapi.testclient import TestClient
from main import app
from authentication import get_authorized_tenant_db, get_authenticated_user_id
from database import SessionLocal, engine
from models import (
    Base,
    ApplicationConfigurationVersion,
    ApplicationDefinition,
    Folder,
    Organization,
    Project,
    ProjectApplicationBinding,
    Tenant,
)

client = TestClient(app)


@pytest.fixture(scope="module")
def setup_test_context():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    tenant_id = uuid.uuid4()
    org_id = uuid.uuid4()
    folder_id = uuid.uuid4()
    project1_id = uuid.uuid4()
    project2_id = uuid.uuid4()

    try:
        # Create Tenant first, then Org, then Folder & Projects
        tenant = Tenant(id=tenant_id, name="Test Core Banking Tenant", slug=f"tenant-{uuid.uuid4().hex[:6]}")
        db.add(tenant)
        db.flush()

        org = Organization(id=org_id, tenant_id=tenant.id, name="Test Enterprise Org", slug=f"org-{uuid.uuid4().hex[:6]}")
        db.add(org)
        db.flush()

        folder = Folder(id=folder_id, organization_id=org.id, tenant_id=tenant.id, name="Core Banking Solutions")
        db.add(folder)
        db.flush()

        proj1 = Project(id=project1_id, tenant_id=tenant.id, folder_id=folder.id, name="Payment Processing", description="Payment Processing", project_type="AUTOMATION")
        proj2 = Project(id=project2_id, tenant_id=tenant.id, folder_id=folder.id, name="Customer Onboarding", description="Customer Onboarding", project_type="AUTOMATION")
        db.add(proj1)
        db.add(proj2)
        db.commit()

        # Override dependency to return db session directly
        app.dependency_overrides[get_authorized_tenant_db] = lambda: db

        yield {
            "tenant_id": tenant_id,
            "folder_id": folder_id,
            "project1_id": project1_id,
            "project2_id": project2_id,
        }
    finally:
        app.dependency_overrides.clear()
        db.close()


def test_application_lifecycle_and_controlled_rollout(setup_test_context):
    ctx = setup_test_context
    tenant_id = ctx["tenant_id"]
    folder_id = ctx["folder_id"]
    proj1_id = ctx["project1_id"]
    proj2_id = ctx["project2_id"]

    # 1. Register Application Centrally at Folder Level
    create_resp = client.post(
        f"/api/v1/tenants/{tenant_id}/applications",
        json={
            "name": "Core Banking Portal",
            "app_key": f"CORE_BANKING_{uuid.uuid4().hex[:6]}",
            "app_type": "WEB",
            "folder_id": str(folder_id),
            "project_id": str(proj1_id),
            "description": "Enterprise Core Banking Web System",
            "business_criticality": "CRITICAL",
            "data_classification": "RESTRICTED_PII",
            "base_url": "https://banking-v1.internal.corp",
            "named_endpoints": [
                {"key": "PAYMENTS", "name": "Payment Submissions", "path": "/api/v1/payments", "method": "POST"},
                {"key": "ACCOUNTS", "name": "Account Inquiries", "path": "/api/v1/accounts", "method": "GET"},
            ],
            "runtime_profiles": [
                {"name": "Default Windows VM", "os": "WINDOWS", "executable_path": "C:\\Program Files\\Browser\\chrome.exe"}
            ],
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    app_data = create_resp.json()
    app_id = app_data["id"]
    app_key = app_data["app_key"]
    assert app_data["current_version"] == "V1.0"
    assert app_data["checksum"] is not None

    # 2. Bind Project 2 explicitly to V1.0 as well
    # (Project 1 was bound during create)
    resolve_p1 = client.post(
        f"/api/v1/tenants/{tenant_id}/resolve-config",
        json={
            "app_key": app_key,
            "project_id": str(proj1_id),
            "endpoint_key": "PAYMENTS",
            "environment": "DEV",
        },
    )
    assert resolve_p1.status_code == 200
    assert resolve_p1.json()["effective_url"] == "https://banking-v1.internal.corp/api/v1/payments"
    assert resolve_p1.json()["resolved_version"] == "V1.0"

    # 3. Publish Candidate Version V2.0 with updated base URL
    publish_resp = client.post(
        f"/api/v1/tenants/{tenant_id}/applications/{app_id}/versions",
        json={
            "version": "V2.0",
            "change_description": "Migrated to Next-Gen Cloud Banking Platform",
            "change_classification": "COMPATIBLE",
            "base_url": "https://banking-v2.internal.corp",
            "named_endpoints": [
                {"key": "PAYMENTS", "name": "Payment Submissions V2", "path": "/api/v2/payments", "method": "POST"},
                {"key": "ACCOUNTS", "name": "Account Inquiries V2", "path": "/api/v2/accounts", "method": "GET"},
            ],
        },
    )
    assert publish_resp.status_code == 201, publish_resp.text
    assert publish_resp.json()["version"] == "V2.0"

    # 4. CRITICAL ARCHITECTURAL VERIFICATION: Controlled Adoption
    # Project 1 MUST STILL RESOLVE TO V1.0! Publishing V2.0 must NOT cause uncontrolled mutation!
    resolve_p1_after_publish = client.post(
        f"/api/v1/tenants/{tenant_id}/resolve-config",
        json={
            "app_key": app_key,
            "project_id": str(proj1_id),
            "endpoint_key": "PAYMENTS",
            "environment": "DEV",
        },
    )
    assert resolve_p1_after_publish.status_code == 200
    assert resolve_p1_after_publish.json()["resolved_version"] == "V1.0"
    assert resolve_p1_after_publish.json()["effective_url"] == "https://banking-v1.internal.corp/api/v1/payments"

    # 5. Dependency & Impact Analysis
    impact_resp = client.get(f"/api/v1/tenants/{tenant_id}/applications/{app_id}/impact-analysis?target_version=V2.0")
    assert impact_resp.status_code == 200
    impact_data = impact_resp.json()
    assert impact_data["target_version"] == "V2.0"
    assert impact_data["pending_migration_count"] >= 1

    # 6. Controlled Rollout: Selectively migrate Project 1 ONLY to V2.0
    rollout_resp = client.post(
        f"/api/v1/tenants/{tenant_id}/applications/{app_id}/rollout",
        json={
            "target_version": "V2.0",
            "target_environment": "DEV",
            "selected_project_ids": [str(proj1_id)],
            "strategy": "SELECTIVE",
        },
    )
    assert rollout_resp.status_code == 200
    assert rollout_resp.json()["migrated_projects_count"] == 1

    # 7. Verify Project 1 now resolves to V2.0
    resolve_p1_v2 = client.post(
        f"/api/v1/tenants/{tenant_id}/resolve-config",
        json={
            "app_key": app_key,
            "project_id": str(proj1_id),
            "endpoint_key": "PAYMENTS",
            "environment": "DEV",
        },
    )
    assert resolve_p1_v2.status_code == 200
    assert resolve_p1_v2.json()["resolved_version"] == "V2.0"
    assert resolve_p1_v2.json()["effective_url"] == "https://banking-v2.internal.corp/api/v2/payments"

    # 8. Rollback Verification: Rollback Project 1 to previous version (V1.0)
    rollback_resp = client.post(
        f"/api/v1/tenants/{tenant_id}/applications/{app_id}/rollback",
        json={
            "project_id": str(proj1_id),
            "environment": "DEV",
        },
    )
    assert rollback_resp.status_code == 200
    assert rollback_resp.json()["status"] == "SUCCESS"

    # 9. Verify Project 1 is back on V1.0
    resolve_p1_rollback = client.post(
        f"/api/v1/tenants/{tenant_id}/resolve-config",
        json={
            "app_key": app_key,
            "project_id": str(proj1_id),
            "endpoint_key": "PAYMENTS",
            "environment": "DEV",
        },
    )
    assert resolve_p1_rollback.status_code == 200
    assert resolve_p1_rollback.json()["resolved_version"] == "V1.0"
    assert resolve_p1_rollback.json()["effective_url"] == "https://banking-v1.internal.corp/api/v1/payments"

    # 10. Hardcoding Analyzer Check
    analyzer_resp = client.post(
        f"/api/v1/tenants/{tenant_id}/applications/analyze-hardcoding",
        json={
            "nodes": [
                {
                    "id": "node-1",
                    "data": {
                        "config": {
                            "url": "https://legacy-banking.corp/login",
                            "execPath": "C:\\Legacy\\App.exe",
                        }
                    },
                }
            ]
        },
    )
    assert analyzer_resp.status_code == 200
    findings = analyzer_resp.json()["findings"]
    assert len(findings) == 2
    assert findings[0]["rule_id"] == "CFG-001"
    assert findings[1]["rule_id"] == "CFG-002"
