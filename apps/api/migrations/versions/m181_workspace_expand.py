"""M181: Expand Workspace Control Plane.

Milestone M1 & M2.1 of ArchitectIQ V4.4 Master Implementation Specification:
Expand stage for Workspace, Folder, Project, Runtime, Maintenance, Error, and Dependency control plane.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "m181_workspace_expand"
down_revision = "m180_capture_studio_foundation"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. Create workspaces table
    op.create_table(
        "workspaces",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("slug", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_default", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("lifecycle_status", sa.String(50), nullable=False, server_default="ACTIVE"),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.UniqueConstraint("tenant_id", "name", name="uq_workspaces_tenant_name"),
        sa.UniqueConstraint("tenant_id", "slug", name="uq_workspaces_tenant_slug"),
    )
    op.create_index("ix_workspaces_tenant_id", "workspaces", ["tenant_id"])

    # 2. Expand folders table
    op.add_column("folders", sa.Column("workspace_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("workspaces.id", ondelete="RESTRICT"), nullable=True))
    op.add_column("folders", sa.Column("is_archived", sa.Boolean(), nullable=False, server_default=sa.text("false")))
    op.create_index("ix_folders_workspace_id", "folders", ["workspace_id"])

    # 3. Expand projects table
    op.add_column("projects", sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=True))
    op.add_column("projects", sa.Column("project_type", sa.String(50), nullable=False, server_default="FLOW"))
    op.add_column("projects", sa.Column("owner_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True))
    op.add_column("projects", sa.Column("is_archived", sa.Boolean(), nullable=False, server_default=sa.text("false")))
    op.create_index("ix_projects_tenant_id", "projects", ["tenant_id"])

    # 4. Expand workflow_deployments
    op.add_column("workflow_deployments", sa.Column("environment_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenant_environments.id", ondelete="RESTRICT"), nullable=True))
    op.create_index("ix_workflow_deployments_env_id", "workflow_deployments", ["environment_id"])
    op.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_workflow_deployments_active "
        "ON workflow_deployments (project_id, environment_id) "
        "WHERE status = 'ACTIVE' AND environment_id IS NOT NULL;"
    )

    # 5. Create release_packages table
    op.create_table(
        "release_packages",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("version", sa.String(50), nullable=False),
        sa.Column("package_manifest", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")),
        sa.Column("checksum", sa.String(64), nullable=False),
        sa.Column("artifact_bundle_url", sa.Text(), nullable=True),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.UniqueConstraint("project_id", "version", name="uq_release_packages_project_version"),
    )
    op.create_index("ix_release_packages_project_id", "release_packages", ["project_id"])

    # 6. Create runtime_pools, runtime_resources, runtime_assignments
    op.create_table(
        "runtime_pools",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("pool_type", sa.String(50), nullable=False, server_default="WORKER"),
        sa.Column("min_workers", sa.Integer(), nullable=False, server_default=sa.text("1")),
        sa.Column("max_workers", sa.Integer(), nullable=False, server_default=sa.text("10")),
        sa.Column("current_workers", sa.Integer(), nullable=False, server_default=sa.text("4")),
        sa.Column("status", sa.String(50), nullable=False, server_default="HEALTHY"),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.UniqueConstraint("tenant_id", "name", name="uq_runtime_pools_tenant_name"),
    )

    op.create_table(
        "runtime_resources",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("pool_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("runtime_pools.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("hostname", sa.String(255), nullable=False),
        sa.Column("ip_address", sa.String(50), nullable=True),
        sa.Column("cpu_usage_pct", sa.Numeric(5, 2), nullable=True, server_default=sa.text("0.0")),
        sa.Column("memory_usage_pct", sa.Numeric(5, 2), nullable=True, server_default=sa.text("0.0")),
        sa.Column("status", sa.String(50), nullable=False, server_default="ONLINE"),
        sa.Column("last_heartbeat", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_runtime_resources_pool_id", "runtime_resources", ["pool_id"])

    op.create_table(
        "runtime_assignments",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("pool_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("runtime_pools.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("environment_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenant_environments.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("assigned_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.UniqueConstraint("pool_id", "project_id", "environment_id", name="uq_runtime_assignment_unique"),
    )

    # 7. Create maintenance_windows and maintenance_targets
    op.create_table(
        "maintenance_windows",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("start_time", sa.TIMESTAMP(timezone=True), nullable=False),
        sa.Column("end_time", sa.TIMESTAMP(timezone=True), nullable=False),
        sa.Column("recurrence_rule", sa.Text(), nullable=True),
        sa.Column("timezone", sa.String(50), nullable=False, server_default="UTC"),
        sa.Column("scope", sa.String(50), nullable=False, server_default="FOLDER"),
        sa.Column("policy", sa.String(50), nullable=False, server_default="BLOCK_NEW"),
        sa.Column("status", sa.String(50), nullable=False, server_default="SCHEDULED"),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
    )

    op.create_table(
        "maintenance_targets",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("window_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("maintenance_windows.id", ondelete="CASCADE"), nullable=False),
        sa.Column("target_type", sa.String(50), nullable=False),
        sa.Column("target_id", postgresql.UUID(as_uuid=True), nullable=False),
    )
    op.create_index("ix_maintenance_targets_window_id", "maintenance_targets", ["window_id"])

    # 8. Create resource_dependencies table
    op.create_table(
        "resource_dependencies",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("source_type", sa.String(50), nullable=False),
        sa.Column("source_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("target_type", sa.String(50), nullable=False),
        sa.Column("target_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("relationship", sa.String(50), nullable=False, server_default="DEPENDS_ON"),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.UniqueConstraint("source_type", "source_id", "target_type", "target_id", name="uq_resource_dependencies_edge"),
    )
    op.create_index("ix_resource_dependencies_source", "resource_dependencies", ["source_type", "source_id"])
    op.create_index("ix_resource_dependencies_target", "resource_dependencies", ["target_type", "target_id"])

    # 9. Create error_records table
    op.create_table(
        "error_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="SET NULL"), nullable=True),
        sa.Column("workflow_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("workflow_definitions.id", ondelete="SET NULL"), nullable=True),
        sa.Column("environment_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenant_environments.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("error_code", sa.String(100), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("stack_trace", sa.Text(), nullable=True),
        sa.Column("root_cause", sa.Text(), nullable=True),
        sa.Column("severity", sa.String(20), nullable=False, server_default="ERROR"),
        sa.Column("status", sa.String(30), nullable=False, server_default="UNRESOLVED"),
        sa.Column("occurred_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("resolved_at", sa.TIMESTAMP(timezone=True), nullable=True),
        sa.Column("resolved_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("retry_count", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("context_data", postgresql.JSONB(), nullable=True, server_default=sa.text("'{}'::jsonb")),
    )
    op.create_index("ix_error_records_project_id", "error_records", ["project_id"])
    op.create_index("ix_error_records_status", "error_records", ["status"])

    # 10. Create workflow_schedules table
    op.create_table(
        "workflow_schedules",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("workflow_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("workflow_definitions.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("environment_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenant_environments.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("cron_expression", sa.String(100), nullable=False),
        sa.Column("timezone", sa.String(50), nullable=False, server_default="America/Denver"),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("next_run_at", sa.TIMESTAMP(timezone=True), nullable=True),
        sa.Column("last_run_at", sa.TIMESTAMP(timezone=True), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_workflow_schedules_project_id", "workflow_schedules", ["project_id"])

    # 11. Create workspace_memberships and folder_memberships tables
    op.create_table(
        "workspace_memberships",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("workspace_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("workspaces.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("role", sa.String(20), nullable=False, server_default="VIEWER"),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("granted_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.UniqueConstraint("workspace_id", "user_id", name="uq_workspace_user_membership"),
    )

    op.create_table(
        "folder_memberships",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("folder_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("folders.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("role", sa.String(20), nullable=False, server_default="VIEWER"),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("granted_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.UniqueConstraint("folder_id", "user_id", name="uq_folder_user_membership"),
    )


def downgrade() -> None:
    op.drop_table("folder_memberships")
    op.drop_table("workspace_memberships")
    op.drop_table("workflow_schedules")
    op.drop_table("error_records")
    op.drop_table("resource_dependencies")
    op.drop_table("maintenance_targets")
    op.drop_table("maintenance_windows")
    op.drop_table("runtime_assignments")
    op.drop_table("runtime_resources")
    op.drop_table("runtime_pools")
    op.drop_table("release_packages")
    op.execute("DROP INDEX IF EXISTS uq_workflow_deployments_active;")
    op.drop_column("workflow_deployments", "environment_id")
    op.drop_column("projects", "is_archived")
    op.drop_column("projects", "owner_id")
    op.drop_column("projects", "project_type")
    op.drop_column("projects", "tenant_id")
    op.drop_column("folders", "is_archived")
    op.drop_column("folders", "workspace_id")
    op.drop_table("workspaces")
