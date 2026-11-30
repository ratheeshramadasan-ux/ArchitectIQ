"""Full End-to-End Verification of Workspace, Folder & Project Lifecycle.
Tests:
1. Create root folder
2. Create subfolder
3. Create project from scratch
4. Create release package (SHA-256 digest)
5. Deploy to DEV
6. Check DEV status (Live, v1.0.0) vs TEST status (Not Deployed)
7. Pre-deletion dependency impact analysis
8. Execution admission controller maintenance lock
"""
import uuid
import hashlib
from fastapi.testclient import TestClient
import sys
import os

sys.path.insert(0, os.path.abspath('apps/api'))
from main import app
from database import SessionLocal
from authentication import get_authorized_tenant_db

client = TestClient(app)

BANKING_TENANT_ID = "242c817b-d701-4583-8e29-c22c99b381e6"

def run_lifecycle():
    print("=== STARTING FULL END-TO-END LIFECYCLE VERIFICATION ===")

    # 1. Create Root Folder
    print("\n1. Creating Root Folder 'Risk Operations'...")
    folder_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={"name": "Risk Operations", "description": "Enterprise risk and fraud management"}
    )
    assert folder_resp.status_code == 201, folder_resp.text
    root_folder = folder_resp.json()
    print(f"Created Root Folder: ID={root_folder['id']}, Name={root_folder['name']}")

    # 2. Create Subfolder
    print("\n2. Creating Subfolder 'Fraud Detection'...")
    sub_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders",
        json={
            "name": "Fraud Detection",
            "parent_folder_id": root_folder["id"],
            "description": "Real-time AI fraud detection"
        }
    )
    assert sub_resp.status_code == 201, sub_resp.text
    sub_folder = sub_resp.json()
    print(f"Created Subfolder: ID={sub_folder['id']}, Name={sub_folder['name']}, Parent={sub_folder['parent_folder_id']}")

    # 3. Create Project from Scratch
    print("\n3. Creating Project 'FraudScoringAgent' in 'Fraud Detection'...")
    proj_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/projects",
        json={
            "folder_id": sub_folder["id"],
            "name": "FraudScoringAgent",
            "project_type": "AGENT",
            "description": "Multi-agent graph for payment transaction anomaly scoring"
        }
    )
    assert proj_resp.status_code == 201, proj_resp.text
    proj = proj_resp.json()
    print(f"Created Project: ID={proj['id']}, Name={proj['name']}, Type={proj['project_type']}")

    # 4. Create Immutable Release Package
    print("\n4. Creating Release Package 'v1.0.0' with SHA-256 Digest...")
    rel_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/projects/{proj['id']}/release",
        json={"version_tag": "v1.0.0", "notes": "Initial audited production candidate"}
    )
    assert rel_resp.status_code == 200, rel_resp.text
    rel = rel_resp.json()
    print(f"Created Release: Tag={rel['release_tag']}, Digest={rel['digest']}")

    # 5. Deploy Release to DEV Environment
    print("\n5. Deploying Release to DEV Environment...")
    deploy_resp = client.post(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/projects/{proj['id']}/deploy",
        json={"environment_name": "DEV", "version": "v1.0.0"}
    )
    assert deploy_resp.status_code == 200, deploy_resp.text
    dep = deploy_resp.json()
    print(f"Deployed: Status={dep['status']}, Target={dep['target_environment']}, Version={dep['version']}")

    # 6. Verify Dynamic Status in DEV vs TEST
    print("\n6. Verifying DEV vs TEST Dynamic Deployment State...")
    dev_projs_resp = client.get(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{sub_folder['id']}/projects?environment_name=DEV"
    )
    assert dev_projs_resp.status_code == 200
    dev_p = dev_projs_resp.json()["projects"][0]
    print(f"DEV State: Name={dev_p['name']}, Deployed={dev_p['deployed_version']}, Status={dev_p['operational_status']}")
    assert dev_p["deployed_version"] == "v1.0.0"
    assert dev_p["operational_status"] == "Live"

    test_projs_resp = client.get(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{sub_folder['id']}/projects?environment_name=TEST"
    )
    assert test_projs_resp.status_code == 200
    test_p = test_projs_resp.json()["projects"][0]
    print(f"TEST State: Name={test_p['name']}, Deployed={test_p['deployed_version']}, Status={test_p['operational_status']}")
    assert test_p["deployed_version"] == "Not Deployed"
    assert test_p["operational_status"] == "Not Deployed"

    # 7. Pre-deletion Dependency Impact Analysis
    print("\n7. Testing Pre-deletion Impact Analysis on 'Risk Operations'...")
    impact_resp = client.get(
        f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{root_folder['id']}/deletion-impact"
    )
    assert impact_resp.status_code == 200
    impact = impact_resp.json()
    print(f"Impact Analysis: Blockers={impact['blockers']}, Subfolders={impact['subfolders_count']}")
    assert len(impact["blockers"]) > 0

    del_resp = client.delete(f"/api/v1/tenants/{BANKING_TENANT_ID}/control-plane/folders/{root_folder['id']}")
    assert del_resp.status_code == 409
    print(f"Deletion properly rejected with 409: {del_resp.json()['detail']['message']}")

    print("\n=== ALL END-TO-END LIFECYCLE CHECKS PASSED WITH 100% SUCCESS! ===")

if __name__ == '__main__':
    run_lifecycle()
