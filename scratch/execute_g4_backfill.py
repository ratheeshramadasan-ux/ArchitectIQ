import sys, os, json, uuid
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from database import SessionLocal
from models import DeploymentEnvironment, EnvironmentIdMap
from sqlalchemy import text

db = SessionLocal()

print("Beginning G4 Phase B Stage 2: 785-Record Backfill & Reconciliation...")

# 1. Backfill all 754 tenant_environments into deployment_environments
te_rows = db.execute(text("""
    SELECT 
        te.id, 
        te.tenant_id, 
        te.name, 
        te.display_name, 
        te.is_default, 
        te.is_enabled, 
        te.created_at
    FROM tenant_environments te
    ORDER BY te.created_at ASC
""")).mappings().all()

te_inserted = 0
for r in te_rows:
    existing_de = db.get(DeploymentEnvironment, r["id"])
    if not existing_de:
        worker_pool = uuid.UUID("55555555-6666-7777-8888-999999999991") if str(r["id"]) == "955f80d9-ee6d-46c9-8f04-fff721e9e7f0" else None
        de = DeploymentEnvironment(
            id=r["id"], # Preserves existing identity
            tenant_id=r["tenant_id"],
            name=r["name"],
            display_name=r["display_name"] or r["name"],
            classification=r["name"],
            is_default=r["is_default"],
            is_enabled=r["is_enabled"],
            storage_config=None, # Explicitly unconfigured per constraint C
            policy_config=None,  # Explicitly unconfigured per constraint C
            worker_pool_id=worker_pool,
            legacy_tenant_env_id=r["id"],
            legacy_org_env_id=None,
            lifecycle_status="ACTIVE",
            created_at=r["created_at"],
        )
        db.add(de)
        te_inserted += 1

    # Add to environment_id_map
    existing_map = db.query(EnvironmentIdMap).filter(
        EnvironmentIdMap.source_system == "TENANT_ENVIRONMENTS",
        EnvironmentIdMap.source_environment_id == r["id"]
    ).first()
    if not existing_map:
        mapping = EnvironmentIdMap(
            id=uuid.uuid4(),
            source_system="TENANT_ENVIRONMENTS",
            source_environment_id=r["id"],
            canonical_environment_id=r["id"],
            tenant_id=r["tenant_id"],
            mapping_status="ACTIVE",
            mapping_justification="1:1 authoritative mapping preserving existing tenant environment identity and active references"
        )
        db.add(mapping)

db.flush()
print(f"tenant_environments backfilled: {te_inserted} rows inserted into deployment_environments.")

# 2. Backfill all 31 organization_environments
oe_rows = db.execute(text("""
    SELECT 
        oe.id, 
        oe.organization_id, 
        oe.name, 
        oe.created_at,
        o.tenant_id,
        o.name as org_name
    FROM organization_environments oe
    JOIN organizations o ON oe.organization_id = o.id
    ORDER BY oe.created_at ASC
""")).mappings().all()

oe_inserted = 0
for r in oe_rows:
    assert r["tenant_id"] is not None, f"Organization {r['organization_id']} has no tenant_id!"
    
    # Check if a canonical environment already exists for this tenant + name
    existing_de = db.query(DeploymentEnvironment).filter(
        DeploymentEnvironment.tenant_id == r["tenant_id"],
        DeploymentEnvironment.name == r["name"]
    ).first()
    
    canonical_id = None
    mapping_status = "ACTIVE"
    justification = f"1:1 mapping from organization_environments (Org: {r['org_name']}) to verified tenant {r['tenant_id']}"
    
    if not existing_de:
        canonical_id = r["id"] # Preserve ID
        de = DeploymentEnvironment(
            id=canonical_id,
            tenant_id=r["tenant_id"],
            name=r["name"],
            display_name=f"{r['name']} ({r['org_name']})",
            classification=r["name"],
            is_default=False,
            is_enabled=True,
            storage_config=None,
            policy_config=None,
            worker_pool_id=None,
            legacy_tenant_env_id=None,
            legacy_org_env_id=r["id"],
            lifecycle_status="ACTIVE",
            created_at=r["created_at"],
        )
        db.add(de)
        oe_inserted += 1
    else:
        canonical_id = existing_de.id
        mapping_status = "MERGED"
        justification = f"Mapped to existing tenant deployment environment for tenant {r['tenant_id']}"

    existing_map = db.query(EnvironmentIdMap).filter(
        EnvironmentIdMap.source_system == "ORGANIZATION_ENVIRONMENTS",
        EnvironmentIdMap.source_environment_id == r["id"]
    ).first()
    if not existing_map:
        mapping = EnvironmentIdMap(
            id=uuid.uuid4(),
            source_system="ORGANIZATION_ENVIRONMENTS",
            source_environment_id=r["id"],
            canonical_environment_id=canonical_id,
            tenant_id=r["tenant_id"],
            mapping_status=mapping_status,
            mapping_justification=justification
        )
        db.add(mapping)

db.commit()

print(f"organization_environments backfilled: {oe_inserted} rows inserted into deployment_environments.")

# 3. Validation & Reporting
total_de = db.query(DeploymentEnvironment).count()
total_maps = db.query(EnvironmentIdMap).count()
te_maps = db.query(EnvironmentIdMap).filter(EnvironmentIdMap.source_system == "TENANT_ENVIRONMENTS").count()
oe_maps = db.query(EnvironmentIdMap).filter(EnvironmentIdMap.source_system == "ORGANIZATION_ENVIRONMENTS").count()

print(f"\n=== G4 Stage 2 Reconciliation Results ===")
print(f"Total deployment_environments rows: {total_de}")
print(f"Total environment_id_map rows: {total_maps} (Expected: 785)")
print(f"  TENANT_ENVIRONMENTS mapped: {te_maps} / 754")
print(f"  ORGANIZATION_ENVIRONMENTS mapped: {oe_maps} / 31")
assert total_maps == 785, "Mapping count mismatch!"
assert total_de == 785, "Canonical count mismatch!"
print("G4 Stage 2 Backfill & Reconciliation 100% verified!")
