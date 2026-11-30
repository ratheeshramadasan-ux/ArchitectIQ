"""Restore RLS-governed hierarchy SELECT privileges.

Revision ID: m32_hierarchy_read_grants
Revises: m31_api_request_audit
"""

import os

from alembic import op

revision = "m32_hierarchy_read_grants"
down_revision = "m31_api_request_audit"
branch_labels = None
depends_on = None

TABLES = (
    "tenants",
    "organizations",
    "folders",
    "projects",
    "project_environments",
)


def upgrade():
    bind = op.get_bind()
    database = bind.exec_driver_sql(
        "SELECT current_database()"
    ).scalar_one()

    authorized_database = os.environ.get(
        "ARCHITECTIQ_MIGRATION_ALLOWED_DATABASE"
    )

    legacy_authorized = (
        database == "architectiq_test"
        or database.startswith("architectiq_m13_clean_mig_test")
    )

    explicitly_authorized = (
        bool(authorized_database)
        and database == authorized_database
    )

    if not (legacy_authorized or explicitly_authorized):
        raise RuntimeError(
            f"Migration is not authorized for database {database!r}"
        )

    for table in TABLES:
        op.execute(
            f"GRANT SELECT ON TABLE public.{table} TO architectiq_app"
        )


def downgrade():
    raise RuntimeError(
        "Privilege rollback requires an explicit security review"
    )
