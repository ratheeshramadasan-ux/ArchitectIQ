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

T1 = '242c817b-d701-4583-8e29-c22c99b381e6'
T2 = '90d3b0a7-8404-4a78-805f-e06173dc25ec'

print("=== 2. WORKFLOW_DEPLOYMENTS ===")
deps = db.execute(text("""
    SELECT 
        id, tenant_id, project_id, workflow_id, workflow_version,
        source_environment, target_environment, status, environment_id, deployment_environment_id, created_at
    FROM workflow_deployments
    WHERE tenant_id IN ('242c817b-d701-4583-8e29-c22c99b381e6', '90d3b0a7-8404-4a78-805f-e06173dc25ec')
""")).mappings().all()

for d in deps:
    print(f"Deployment {d['id']} | Tenant: {d['tenant_id']} | Proj: {d['project_id']} | WF: {d['workflow_id']} v{d['workflow_version']} | source: {d['source_environment']} -> target: {d['target_environment']} | status: {d['status']} | legacy_env: {d['environment_id']} | canonical_env: {d['deployment_environment_id']}")

print("\n=== 3. CANONICAL DEPLOYMENT_ENVIRONMENTS FOR T1 and T2 ===")
envs = db.execute(text("""
    SELECT id, tenant_id, name, display_name, classification, is_default, is_enabled
    FROM deployment_environments
    WHERE tenant_id IN ('242c817b-d701-4583-8e29-c22c99b381e6', '90d3b0a7-8404-4a78-805f-e06173dc25ec')
    ORDER BY tenant_id, classification, name
""")).mappings().all()

for e in envs:
    print(f"Canonical Env {e['id']} | Tenant: {e['tenant_id']} | Name: {e['name']} | Class: {e['classification']} | Default: {e['is_default']}")

print("\n=== 4. TENANTS & ORGANIZATIONS ===")
org_rows = db.execute(text("""
    SELECT t.id as tenant_id, t.name as tenant_name, t.organization_id, o.name as org_name
    FROM tenants t
    LEFT JOIN organizations o ON o.id = t.organization_id
    WHERE t.id IN ('242c817b-d701-4583-8e29-c22c99b381e6', '90d3b0a7-8404-4a78-805f-e06173dc25ec')
""")).mappings().all()
for o in org_rows:
    print(f"Tenant {o['tenant_id']} ({o['tenant_name']}) -> Org {o['organization_id']} ({o['org_name']})")

print("\n=== 5. CHECK RUN ENVIRONMENT_ID vs CONTEXT ===")
runs = db.execute(text("""
    SELECT id, tenant_id, project_id, environment_id, deployment_environment_id, execution_context
    FROM workflow_runs
    WHERE tenant_id = '90d3b0a7-8404-4a78-805f-e06173dc25ec'
""")).mappings().all()
for r in runs:
    print(f"Run {r['id']} | legacy env_id: {r['environment_id']} | canonical env_id: {r['deployment_environment_id']} | ctx: {r['execution_context']}")
