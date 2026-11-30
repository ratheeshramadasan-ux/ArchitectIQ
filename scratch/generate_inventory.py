import sys, os, json
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from database import SessionLocal
from sqlalchemy import text

db = SessionLocal()

# Inventory all 754 tenant_environments
te_rows = db.execute(text("""
    SELECT 
        te.id, 
        te.tenant_id, 
        t.name as tenant_name,
        te.name as env_classification, 
        te.display_name, 
        te.is_enabled, 
        te.is_default, 
        te.created_at,
        'TENANT_ENVIRONMENT' as source_table
    FROM tenant_environments te
    LEFT JOIN tenants t ON te.tenant_id = t.id
""")).mappings().all()

# Inventory all 31 organization_environments
oe_rows = db.execute(text("""
    SELECT 
        oe.id, 
        oe.organization_id, 
        o.name as org_name,
        o.tenant_id,
        t.name as tenant_name,
        oe.name as env_classification, 
        oe.created_at,
        'ORGANIZATION_ENVIRONMENT' as source_table
    FROM organization_environments oe
    LEFT JOIN organizations o ON oe.organization_id = o.id
    LEFT JOIN tenants t ON o.tenant_id = t.id
""")).mappings().all()

print(f"Loaded {len(te_rows)} tenant_environments and {len(oe_rows)} organization_environments.")

# Structure mapping dictionary
full_inventory = {
    "summary": {
        "total_source_records": len(te_rows) + len(oe_rows),
        "tenant_environments_count": len(te_rows),
        "organization_environments_count": len(oe_rows),
        "referenced_tenant_environments": ["955f80d9-ee6d-46c9-8f04-fff721e9e7f0"],
        "referenced_organization_environments": []
    },
    "tenant_environments": [
        {
            "source_id": str(r["id"]),
            "source_table": "tenant_environments",
            "tenant_id": str(r["tenant_id"]),
            "tenant_name": r["tenant_name"],
            "classification": r["env_classification"],
            "display_name": r["display_name"],
            "is_default": r["is_default"],
            "is_enabled": r["is_enabled"],
            "created_at": r["created_at"].isoformat() if r["created_at"] else None,
            "has_active_references": str(r["id"]) == "955f80d9-ee6d-46c9-8f04-fff721e9e7f0",
            "reference_details": ["workflow_deployments (3)", "runtime_assignments (1)", "error_records (3)", "workflow_schedules (1)"] if str(r["id"]) == "955f80d9-ee6d-46c9-8f04-fff721e9e7f0" else []
        }
        for r in te_rows
    ],
    "organization_environments": [
        {
            "source_id": str(r["id"]),
            "source_table": "organization_environments",
            "organization_id": str(r["organization_id"]),
            "org_name": r["org_name"],
            "tenant_id": str(r["tenant_id"]) if r["tenant_id"] else None,
            "tenant_name": r["tenant_name"],
            "classification": r["env_classification"],
            "created_at": r["created_at"].isoformat() if r["created_at"] else None,
            "has_active_references": False,
            "reference_details": []
        }
        for r in oe_rows
    ]
}

os.makedirs("scratch/g4_design", exist_ok=True)
with open("scratch/g4_design/source_environments_inventory.json", "w", encoding="utf-8") as f:
    json.dump(full_inventory, f, indent=2)

print("Inventory saved to scratch/g4_design/source_environments_inventory.json")
