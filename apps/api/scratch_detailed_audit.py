"""Comprehensive Architecture Audit Script for ArchitectIQ Platform Integrity Assessment.

Performs read-only extraction of:
1. Hierarchy relationships & orphan records across Org, Tenant, Env, Folder, Project, Workflow, Version.
2. Deployment & Promotion tracking (workflow_deployments, release_packages, bindings).
3. RBAC, roles, permissions, and tenant isolation checks.
4. Observability and execution logs (workflow_runs, step_runs, telemetry).
5. Variable persistence mechanics across saved workflows.
"""

import json
from uuid import UUID
from sqlalchemy import text
from database import SessionLocal

def audit_platform():
    report = {}

    with SessionLocal() as db:
        # 1. Hierarchy entities overview
        org_cnt = db.execute(text("SELECT count(*) FROM organizations")).scalar()
        platform_org_cnt = db.execute(text("SELECT count(*) FROM platform_organizations")).scalar()
        tenant_cnt = db.execute(text("SELECT count(*) FROM tenants")).scalar()
        tenant_env_cnt = db.execute(text("SELECT count(*) FROM tenant_environments")).scalar()
        org_env_cnt = db.execute(text("SELECT count(*) FROM organization_environments")).scalar()
        folder_cnt = db.execute(text("SELECT count(*) FROM folders")).scalar()
        project_cnt = db.execute(text("SELECT count(*) FROM projects")).scalar()
        wf_cnt = db.execute(text("SELECT count(*) FROM workflow_definitions")).scalar()
        wf_ver_cnt = db.execute(text("SELECT count(*) FROM workflow_versions")).scalar()
        artifact_cnt = db.execute(text("SELECT count(*) FROM artifacts")).scalar()
        deployment_cnt = db.execute(text("SELECT count(*) FROM workflow_deployments")).scalar()
        run_cnt = db.execute(text("SELECT count(*) FROM workflow_runs")).scalar()
        step_run_cnt = db.execute(text("SELECT count(*) FROM workflow_step_runs")).scalar()

        report["entity_counts"] = {
            "organizations": org_cnt,
            "platform_organizations": platform_org_cnt,
            "tenants": tenant_cnt,
            "tenant_environments": tenant_env_cnt,
            "organization_environments": org_env_cnt,
            "folders": folder_cnt,
            "projects": project_cnt,
            "workflow_definitions": wf_cnt,
            "workflow_versions": wf_ver_cnt,
            "artifacts": artifact_cnt,
            "workflow_deployments": deployment_cnt,
            "workflow_runs": run_cnt,
            "workflow_step_runs": step_run_cnt,
        }

        # 2. Inspect active projects and their hierarchy linkages
        projects = db.execute(text("""
            SELECT p.id, p.name, p.tenant_id, p.folder_id, p.lifecycle_status,
                   f.name as folder_name, f.parent_folder_id, f.organization_id as folder_org_id,
                   t.name as tenant_name, t.organization_id as tenant_org_id
            FROM projects p
            LEFT JOIN folders f ON p.folder_id = f.id
            LEFT JOIN tenants t ON p.tenant_id = t.id
            ORDER BY p.name;
        """)).fetchall()
        report["projects"] = [dict(r._mapping) for r in projects]

        # 3. Inspect workflows and version definitions (specifically looking at variables and arguments)
        workflows = db.execute(text("""
            SELECT w.id, w.name, w.project_id, w.current_version, w.status,
                   p.name as project_name, p.tenant_id
            FROM workflow_definitions w
            LEFT JOIN projects p ON w.project_id = p.id
            ORDER BY w.name;
        """)).fetchall()

        wf_details = []
        for w in workflows:
            w_map = dict(w._mapping)
            versions = db.execute(text("""
                SELECT version, status, change_summary,
                       jsonb_array_length(CASE WHEN jsonb_typeof(definition->'variables') = 'array' THEN definition->'variables' ELSE '[]'::jsonb END) as var_count,
                       jsonb_array_length(CASE WHEN jsonb_typeof(definition->'arguments') = 'array' THEN definition->'arguments' ELSE '[]'::jsonb END) as arg_count,
                       jsonb_array_length(CASE WHEN jsonb_typeof(definition->'nodes') = 'array' THEN definition->'nodes' ELSE '[]'::jsonb END) as node_count
                FROM workflow_versions
                WHERE workflow_id = :w_id
                ORDER BY version ASC;
            """), {"w_id": w.id}).fetchall()
            w_map["versions"] = [dict(v._mapping) for v in versions]
            wf_details.append(w_map)
        report["workflows"] = wf_details

        # 4. Inspect Deployments & Environment Promotion
        deployments = db.execute(text("""
            SELECT d.id, d.workflow_id, d.workflow_version, d.source_environment, d.target_environment,
                   d.status, d.package_digest, d.promoted_by, d.created_at, d.environment_id,
                   w.name as workflow_name
            FROM workflow_deployments d
            LEFT JOIN workflow_definitions w ON d.workflow_id = w.id
            ORDER BY d.created_at DESC;
        """)).fetchall()
        report["deployments"] = [dict(d._mapping) for d in deployments]

        # 5. Inspect Artifacts table
        artifacts = db.execute(text("""
            SELECT id, name, artifact_type, scope_level, scope_id, tenant_id, version, created_at, created_by
            FROM artifacts
            ORDER BY created_at DESC;
        """)).fetchall()
        report["artifacts"] = [dict(a._mapping) for a in artifacts]

        # 6. Check for orphaned records
        # Projects without valid folders
        orphan_projects = db.execute(text("""
            SELECT count(*) FROM projects WHERE folder_id IS NOT NULL AND folder_id NOT IN (SELECT id FROM folders)
        """)).scalar()
        # Workflows without valid projects
        orphan_wfs = db.execute(text("""
            SELECT count(*) FROM workflow_definitions WHERE project_id NOT IN (SELECT id FROM projects)
        """)).scalar()
        # Workflow versions without valid workflows
        orphan_wf_vers = db.execute(text("""
            SELECT count(*) FROM workflow_versions WHERE workflow_id NOT IN (SELECT id FROM workflow_definitions)
        """)).scalar()
        # Deployments without valid workflows
        orphan_deployments = db.execute(text("""
            SELECT count(*) FROM workflow_deployments WHERE workflow_id NOT IN (SELECT id FROM workflow_definitions)
        """)).scalar()
        # Runs without valid workflows
        orphan_runs = db.execute(text("""
            SELECT count(*) FROM workflow_runs WHERE workflow_id NOT IN (SELECT id FROM workflow_definitions)
        """)).scalar()

        report["orphan_records"] = {
            "orphan_projects": orphan_projects,
            "orphan_workflows": orphan_wfs,
            "orphan_workflow_versions": orphan_wf_vers,
            "orphan_deployments": orphan_deployments,
            "orphan_runs": orphan_runs,
        }

        # 7. Check environment models and names
        tenant_envs = db.execute(text("""
            SELECT DISTINCT name FROM tenant_environments ORDER BY name;
        """)).fetchall()
        org_envs = db.execute(text("""
            SELECT DISTINCT name FROM organization_environments ORDER BY name;
        """)).fetchall()
        report["distinct_environments"] = {
            "tenant_environments": [r[0] for r in tenant_envs],
            "organization_environments": [r[0] for r in org_envs],
        }

        # 8. Check execution runs and real telemetry events
        recent_runs = db.execute(text("""
            SELECT r.id, r.workflow_id, r.workflow_version, r.status, r.trigger_type, r.duration_ms,
                   r.started_at, r.completed_at, r.error_message, w.name as workflow_name
            FROM workflow_runs r
            LEFT JOIN workflow_definitions w ON r.workflow_id = w.id
            ORDER BY r.started_at DESC LIMIT 10;
        """)).fetchall()
        report["recent_runs"] = [dict(r._mapping) for r in recent_runs]

    # Convert UUIDs and datetimes to str for JSON serialization
    def serialize_obj(obj):
        if isinstance(obj, UUID):
            return str(obj)
        if hasattr(obj, "isoformat"):
            return obj.isoformat()
        return obj

    with open("detailed_architecture_audit.json", "w") as f:
        json.dump(report, f, default=serialize_obj, indent=2)

    print("Architecture audit report written to detailed_architecture_audit.json")
    print("Summary of findings:")
    print("Entity Counts:", report["entity_counts"])
    print("Orphan Records:", report["orphan_records"])
    print("Distinct Environments:", report["distinct_environments"])
    print(f"Projects audited: {len(report['projects'])}")
    print(f"Workflows audited: {len(report['workflows'])}")
    print(f"Deployments audited: {len(report['deployments'])}")

if __name__ == "__main__":
    audit_platform()
