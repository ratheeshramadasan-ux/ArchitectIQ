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

runs = db.execute(text("""
    SELECT 
        wr.id,
        wr.tenant_id,
        t.name as tenant_name,
        wr.project_id,
        p.name as project_name,
        wr.workflow_id,
        wd.name as workflow_name,
        wr.workflow_version,
        wr.status,
        wr.trigger_type,
        wr.started_at,
        wr.completed_at,
        wr.execution_context,
        wr.otel_trace_id,
        (SELECT count(*) FROM workflow_step_runs wsr WHERE wsr.run_id = wr.id) as step_count
    FROM workflow_runs wr
    LEFT JOIN tenants t ON wr.tenant_id = t.id
    LEFT JOIN projects p ON wr.project_id = p.id
    LEFT JOIN workflow_definitions wd ON wr.workflow_id = wd.id
    ORDER BY wr.started_at ASC NULLS LAST
""")).mappings().all()

print(f"Total workflow_runs: {len(runs)}")
for r in runs[:10]:
    ctx = r['execution_context'] if isinstance(r['execution_context'], dict) else {}
    print(f"Run {r['id']}: WF='{r['workflow_name']}' v{r['workflow_version']} | Tenant='{r['tenant_name']}' | Trigger={r['trigger_type']} | Steps={r['step_count']} | Context={ctx}")

# Analyze execution context for environment clues
env_clues = {}
for r in runs:
    ctx = r['execution_context'] if isinstance(r['execution_context'], dict) else {}
    env_field = ctx.get('environment') or ctx.get('env') or ctx.get('target_env')
    env_clues[str(env_field)] = env_clues.get(str(env_field), 0) + 1

print("\nEnvironment clues in execution_context:")
for k, v in env_clues.items():
    print(f"  {k}: {v} runs")
