"""M186: Canonical Deployment Environments and Environment ID Mapping.

Part of Gate G4 Phase B Stages 1-3:
- Creates deployment_environments with strict classification and no unsafe production defaults.
- Creates environment_id_map for authoritative bi-directional legacy-to-canonical tracking.
- Adds nullable deployment_environment_id to referencing tables with safe lock_timeout controls.
- Full transactional safety and reversible downgrade().
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "m186_canonical_environments"
down_revision = "m185_scoped_variables_registry"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    # Enforce 5-second lock timeout for PostgreSQL operational safety
    conn.execute(sa.text("SET lock_timeout = '5s'"))

    # 1. Create deployment_environments table
    op.create_table(
        "deployment_environments",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(64), nullable=False),
        sa.Column("display_name", sa.String(128), nullable=False),
        sa.Column("classification", sa.String(32), nullable=False),
        sa.Column("is_default", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        # Explicit configuration columns; NO silent local or permissive defaults
        sa.Column("storage_config", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("policy_config", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("worker_pool_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("runtime_pools.id", ondelete="SET NULL"), nullable=True),
        sa.Column("legacy_tenant_env_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("legacy_org_env_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("lifecycle_status", sa.String(32), nullable=False, server_default="ACTIVE"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("classification IN ('DEV', 'TEST', 'UAT', 'CANARY', 'PROD')", name="ck_deployment_env_classification"),
        sa.CheckConstraint("lifecycle_status IN ('ACTIVE', 'DRAINING', 'DEPRECATED', 'ARCHIVED')", name="ck_deployment_env_lifecycle"),
        sa.UniqueConstraint("tenant_id", "name", name="uq_deployment_env_tenant_name"),
    )

    op.create_index("ix_deployment_environments_tenant", "deployment_environments", ["tenant_id", "lifecycle_status"])
    op.create_index("ix_deployment_environments_legacy_te", "deployment_environments", ["legacy_tenant_env_id"])
    op.create_index("ix_deployment_environments_legacy_oe", "deployment_environments", ["legacy_org_env_id"])

    # 2. Create authoritative environment_id_map table
    op.create_table(
        "environment_id_map",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("source_system", sa.String(64), nullable=False),
        sa.Column("source_environment_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("canonical_environment_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("deployment_environments.id", ondelete="CASCADE"), nullable=False),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("mapping_status", sa.String(32), nullable=False, server_default="ACTIVE"),
        sa.Column("mapping_justification", sa.Text(), nullable=False),
        sa.Column("verification_timestamp", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("source_system IN ('TENANT_ENVIRONMENTS', 'ORGANIZATION_ENVIRONMENTS')", name="ck_env_map_source_system"),
        sa.CheckConstraint("mapping_status IN ('ACTIVE', 'AMBIGUOUS', 'UNRESOLVED', 'MERGED')", name="ck_env_map_status"),
        sa.UniqueConstraint("source_system", "source_environment_id", name="uq_env_id_map_source"),
    )

    op.create_index("ix_environment_id_map_canonical", "environment_id_map", ["canonical_environment_id"])
    op.create_index("ix_environment_id_map_tenant", "environment_id_map", ["tenant_id", "mapping_status"])

    # 3. Additive nullable foreign-key columns in referencing tables (Stage 3 preparation)
    # workflow_deployments
    op.add_column("workflow_deployments", sa.Column("deployment_environment_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_workflow_deployments_deployment_env",
        "workflow_deployments",
        "deployment_environments",
        ["deployment_environment_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_index("ix_workflow_deployments_deployment_env", "workflow_deployments", ["deployment_environment_id"])

    # workflow_runs
    op.add_column("workflow_runs", sa.Column("deployment_environment_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_workflow_runs_deployment_env",
        "workflow_runs",
        "deployment_environments",
        ["deployment_environment_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_index("ix_workflow_runs_deployment_env", "workflow_runs", ["deployment_environment_id"])

    # workflow_schedules
    op.add_column("workflow_schedules", sa.Column("deployment_environment_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_workflow_schedules_deployment_env",
        "workflow_schedules",
        "deployment_environments",
        ["deployment_environment_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_index("ix_workflow_schedules_deployment_env", "workflow_schedules", ["deployment_environment_id"])

    # runtime_assignments
    op.add_column("runtime_assignments", sa.Column("deployment_environment_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_runtime_assignments_deployment_env",
        "runtime_assignments",
        "deployment_environments",
        ["deployment_environment_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_index("ix_runtime_assignments_deployment_env", "runtime_assignments", ["deployment_environment_id"])

    # error_records
    op.add_column("error_records", sa.Column("deployment_environment_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_error_records_deployment_env",
        "error_records",
        "deployment_environments",
        ["deployment_environment_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_index("ix_error_records_deployment_env", "error_records", ["deployment_environment_id"])


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("SET lock_timeout = '5s'"))

    # Drop additive FKs and columns
    op.drop_constraint("fk_error_records_deployment_env", "error_records", type_="foreignkey")
    op.drop_index("ix_error_records_deployment_env", table_name="error_records")
    op.drop_column("error_records", "deployment_environment_id")

    op.drop_constraint("fk_runtime_assignments_deployment_env", "runtime_assignments", type_="foreignkey")
    op.drop_index("ix_runtime_assignments_deployment_env", table_name="runtime_assignments")
    op.drop_column("runtime_assignments", "deployment_environment_id")

    op.drop_constraint("fk_workflow_schedules_deployment_env", "workflow_schedules", type_="foreignkey")
    op.drop_index("ix_workflow_schedules_deployment_env", table_name="workflow_schedules")
    op.drop_column("workflow_schedules", "deployment_environment_id")

    op.drop_constraint("fk_workflow_runs_deployment_env", "workflow_runs", type_="foreignkey")
    op.drop_index("ix_workflow_runs_deployment_env", table_name="workflow_runs")
    op.drop_column("workflow_runs", "deployment_environment_id")

    op.drop_constraint("fk_workflow_deployments_deployment_env", "workflow_deployments", type_="foreignkey")
    op.drop_index("ix_workflow_deployments_deployment_env", table_name="workflow_deployments")
    op.drop_column("workflow_deployments", "deployment_environment_id")

    # Drop environment_id_map
    op.drop_index("ix_environment_id_map_tenant", table_name="environment_id_map")
    op.drop_index("ix_environment_id_map_canonical", table_name="environment_id_map")
    op.drop_table("environment_id_map")

    # Drop deployment_environments
    op.drop_index("ix_deployment_environments_legacy_oe", table_name="deployment_environments")
    op.drop_index("ix_deployment_environments_legacy_te", table_name="deployment_environments")
    op.drop_index("ix_deployment_environments_tenant", table_name="deployment_environments")
    op.drop_table("deployment_environments")
