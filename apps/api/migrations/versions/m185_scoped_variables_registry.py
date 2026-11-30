"""M185: Authoritative Scoped Variables & Arguments Registry.

Creates scoped_variables table with:
- Canonical scope ownership (GLOBAL, PROJECT, WORKFLOW, ACTIVITY)
- Legacy identifier preservation (legacy_id)
- Differentiated item kind (VARIABLE vs ARGUMENT) with direction (IN, OUT, IN_OUT)
- Distinction between mutable design-time definitions and immutable version snapshots
- Vault secret references for sensitive credentials
- Full rollback support in downgrade()
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "m185_scoped_variables_registry"
down_revision = "m184_unified_observability"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "scoped_variables",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("legacy_id", sa.String(128), nullable=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("scope_type", sa.String(32), nullable=False),
        sa.Column("scope_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("workflow_version_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("workflow_versions.id", ondelete="SET NULL"), nullable=True),
        sa.Column("is_design_time", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("item_kind", sa.String(32), nullable=False, server_default="VARIABLE"),
        sa.Column("data_type", sa.String(64), nullable=False, server_default="String"),
        sa.Column("argument_direction", sa.String(16), nullable=True),
        sa.Column("default_expression", sa.Text(), nullable=True),
        sa.Column("vault_secret_ref", sa.String(255), nullable=True),
        sa.Column("is_secret", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("is_constant", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("lifecycle_status", sa.String(32), nullable=False, server_default="ACTIVE"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("scope_type IN ('GLOBAL', 'PROJECT', 'WORKFLOW', 'ACTIVITY')", name="ck_scoped_var_scope_type"),
        sa.CheckConstraint("item_kind IN ('VARIABLE', 'ARGUMENT')", name="ck_scoped_var_item_kind"),
        sa.CheckConstraint("argument_direction IS NULL OR argument_direction IN ('IN', 'OUT', 'IN_OUT')", name="ck_scoped_var_arg_direction"),
        sa.CheckConstraint("lifecycle_status IN ('ACTIVE', 'DEPRECATED', 'DELETED')", name="ck_scoped_var_lifecycle_status"),
    )

    op.create_index(
        "ix_scoped_variables_scope",
        "scoped_variables",
        ["scope_type", "scope_id", "lifecycle_status"]
    )
    op.create_index(
        "ix_scoped_variables_tenant",
        "scoped_variables",
        ["tenant_id", "scope_type"]
    )
    op.create_index(
        "ix_scoped_variables_version",
        "scoped_variables",
        ["workflow_version_id"]
    )
    op.create_index(
        "ix_scoped_variables_legacy_id",
        "scoped_variables",
        ["legacy_id"]
    )


def downgrade() -> None:
    op.drop_index("ix_scoped_variables_legacy_id", table_name="scoped_variables")
    op.drop_index("ix_scoped_variables_version", table_name="scoped_variables")
    op.drop_index("ix_scoped_variables_tenant", table_name="scoped_variables")
    op.drop_index("ix_scoped_variables_scope", table_name="scoped_variables")
    op.drop_table("scoped_variables")
