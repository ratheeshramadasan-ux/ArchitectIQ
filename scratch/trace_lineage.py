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

lineage_query = """
SELECT 
    p.id AS project_id,
    p.name AS project_name,
    wd.id AS workflow_id,
    wd.name AS workflow_name,
    wv.version AS version_num,
    wv.id AS version_id,
    rp.id AS release_pkg_id,
    rp.version AS release_pkg_ver,
    rp.checksum AS release_checksum,
    wdp.id AS deployment_id,
    wdp.workflow_version AS deployed_ver,
    wdp.environment_id AS deployment_env_id,
    te.name AS env_name,
    te.tenant_id AS env_tenant_id,
    count(wr.id) AS run_count
FROM projects p
JOIN workflow_definitions wd ON p.id = wd.project_id
LEFT JOIN workflow_versions wv ON wd.id = wv.workflow_id
LEFT JOIN release_packages rp ON p.id = rp.project_id
LEFT JOIN workflow_deployments wdp ON wd.id = wdp.workflow_id
LEFT JOIN tenant_environments te ON wdp.environment_id = te.id
LEFT JOIN workflow_runs wr ON wd.id = wr.workflow_id
GROUP BY 
    p.id, p.name, wd.id, wd.name, wv.version, wv.id, 
    rp.id, rp.version, rp.checksum, wdp.id, wdp.workflow_version, 
    wdp.environment_id, te.name, te.tenant_id
"""

lineage = [dict(r) for r in db.execute(text(lineage_query)).mappings().all()]
print("=== Deployment and Execution Lineage ===")
for l in lineage:
    print(f"Project: {l['project_name']} ({l['project_id']})")
    print(f"  Artifact: {l['workflow_name']} ({l['workflow_id']})")
    print(f"  Version: v{l['version_num']} (id={l['version_id']})")
    print(f"  Release Package: {l['release_pkg_ver']} (id={l['release_pkg_id']}, sha={l['release_checksum']})")
    print(f"  Deployment: {l['deployment_id']} (ver={l['deployed_ver']}, env_id={l['deployment_env_id']}, env_name={l['env_name']})")
    print(f"  Executions Count: {l['run_count']}")
    print("-" * 50)
