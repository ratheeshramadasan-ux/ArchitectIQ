import sys, os, json, hashlib, uuid
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from database import SessionLocal
from models import WorkflowDefinition, WorkflowVersion, ScopedVariable

db = SessionLocal()

# Stage 2: Historical inventory & ID mapping
vers = db.query(WorkflowVersion).all()
inventory = []
id_map = {}

print(f"Auditing {len(vers)} workflow versions for variables and arguments...")

for v in vers:
    defn = v.definition if isinstance(v.definition, dict) else {}
    variables = defn.get("variables", [])
    arguments = defn.get("arguments", [])
    
    # Process variables
    for var in variables:
        if not isinstance(var, dict):
            continue
        v_name = var.get("name")
        if not v_name:
            continue
        legacy_id = var.get("id") or f"var-{v_name}"
        record = {
            "workflow_id": str(v.workflow_id),
            "workflow_version_id": str(v.id),
            "version": v.version,
            "tenant_id": str(v.tenant_id),
            "legacy_id": legacy_id,
            "name": v_name,
            "item_kind": "VARIABLE",
            "data_type": var.get("type", "String"),
            "default_expression": str(var.get("defaultValue", "")),
            "is_secret": bool(var.get("isSecret", False)),
            "description": var.get("description", ""),
        }
        inventory.append(record)
        id_map[legacy_id] = {
            "name": v_name,
            "workflow_id": str(v.workflow_id),
            "workflow_version_id": str(v.id)
        }

    # Process arguments
    for arg in arguments:
        if not isinstance(arg, dict):
            continue
        a_name = arg.get("name")
        if not a_name:
            continue
        legacy_id = arg.get("id") or f"arg-{a_name}"
        direction = arg.get("direction", "IN")
        if direction == "Both":
            direction = "IN_OUT"
        elif direction not in ("IN", "OUT", "IN_OUT"):
            direction = "IN"
            
        record = {
            "workflow_id": str(v.workflow_id),
            "workflow_version_id": str(v.id),
            "version": v.version,
            "tenant_id": str(v.tenant_id),
            "legacy_id": legacy_id,
            "name": a_name,
            "item_kind": "ARGUMENT",
            "data_type": arg.get("type", "String"),
            "argument_direction": direction,
            "default_expression": str(arg.get("defaultValue", "")),
            "is_secret": bool(arg.get("isSecret", False)),
            "description": arg.get("description", ""),
        }
        inventory.append(record)
        id_map[legacy_id] = {
            "name": a_name,
            "workflow_id": str(v.workflow_id),
            "workflow_version_id": str(v.id)
        }

print(f"Total historical variables and arguments found: {len(inventory)}")
for item in inventory:
    print(f"  [{item['item_kind']}] {item['name']} (legacy_id={item['legacy_id']}) in WF {item['workflow_id']} v{item['version']}")

# Save ID mapping artifact
os.makedirs("scratch/g2_migration", exist_ok=True)
with open("scratch/g2_migration/variable_id_mapping.json", "w", encoding="utf-8") as f:
    json.dump({"inventory": inventory, "id_map": id_map}, f, indent=2)

# Stage 3: Non-destructive backfill
# For each record, insert if not already present in scoped_variables
inserted_count = 0
for item in inventory:
    existing = db.query(ScopedVariable).filter(
        ScopedVariable.scope_type == "WORKFLOW",
        ScopedVariable.scope_id == uuid.UUID(item["workflow_id"]),
        ScopedVariable.workflow_version_id == uuid.UUID(item["workflow_version_id"]),
        ScopedVariable.name == item["name"],
        ScopedVariable.item_kind == item["item_kind"]
    ).first()
    
    if not existing:
        new_sv = ScopedVariable(
            id=uuid.uuid4(),
            legacy_id=item["legacy_id"],
            tenant_id=uuid.UUID(item["tenant_id"]),
            scope_type="WORKFLOW",
            scope_id=uuid.UUID(item["workflow_id"]),
            workflow_version_id=uuid.UUID(item["workflow_version_id"]),
            is_design_time=(item["version"] == 1), # draft baseline
            name=item["name"],
            item_kind=item["item_kind"],
            data_type=item["data_type"],
            argument_direction=item.get("argument_direction"),
            default_expression=item["default_expression"],
            vault_secret_ref=item["default_expression"] if item["is_secret"] else None,
            is_secret=item["is_secret"],
            description=item["description"],
            lifecycle_status="ACTIVE"
        )
        db.add(new_sv)
        inserted_count += 1

db.commit()
print(f"Non-destructive backfill complete: {inserted_count} rows inserted into scoped_variables.")

# Stage 4: Read consistency validation
sv_total = db.query(ScopedVariable).count()
print(f"Total rows in scoped_variables: {sv_total}")
assert sv_total >= len(inventory), "Validation failed: row count mismatch"

# Verify val1, val2 and strMessageOutput in scoped_variables
hmf_vars = db.query(ScopedVariable).filter(
    ScopedVariable.scope_id == uuid.UUID('91664fdd-7ea2-4082-9902-279f52ab3be4')
).all()
print(f"Verified {len(hmf_vars)} scoped variables for Hello Message-Flow:")
for v in hmf_vars:
    print(f"  {v.name} -> legacy_id={v.legacy_id}, type={v.data_type}, default={v.default_expression}")
assert any(v.name == 'val1' and v.legacy_id == 'var-1795401279520' for v in hmf_vars), "val1 legacy ID missing!"
assert any(v.name == 'val2' and v.legacy_id == 'var-1795401291728' for v in hmf_vars), "val2 legacy ID missing!"
assert any(v.name == 'strMessageOutput' for v in hmf_vars), "strMessageOutput missing!"
print("Stage 4 Read consistency validation passed successfully!")
