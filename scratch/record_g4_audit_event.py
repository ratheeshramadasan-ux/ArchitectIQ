import sys, os, uuid
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))
from database import SessionLocal
from models import PlatformAuditEvent
db = SessionLocal()

event = PlatformAuditEvent(
    id=uuid.uuid4(),
    actor_email="platform-admin@architectiq.io",
    actor_role="PLATFORM_OWNER",
    action="G4_HISTORICAL_RUN_PROVENANCE_AUDIT",
    target_type="WORKFLOW_RUNS",
    target_id="ALL_26_RUNS",
    outcome="SUCCESS",
    details={
        "total_historical_runs": 26,
        "runs_with_null_context": 10,
        "runs_with_prod_context": 2,
        "runs_with_dev_context": 14,
        "tenant_90d3b0a7_environment_status": "ZERO_ENVIRONMENTS_PROVISIONED",
        "project_4f1b6403_tenant_mismatch": "PROJECT_BELONGS_TO_CITIBANK_6B0DB258",
        "reconciliation_decision": "PRESERVED_NULL_TO_PREVENT_CORRUPTION",
        "verification_timestamp": "2026-11-23T12:35:00Z"
    },
    ip_address="127.0.0.1"
)
db.add(event)
db.commit()
print("Logged G4_HISTORICAL_RUN_PROVENANCE_AUDIT event:", event.id)
