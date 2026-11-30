"""M180: Capture Studio Foundation.

Brings the 12 Capture Studio tables under Alembic management.

Schema reference: ``capture_studio_existing_schema.sql`` (pg_dump, PostgreSQL
17.11). The reference is embedded below as Python data; the export is never
read at runtime.

Supported starting states
-------------------------
1. **None** of the 12 tables exist -> all tables, primary keys, foreign keys,
   indexes and the CHECK constraint are created exactly as in the reference.
2. **All** 12 tables exist and are structurally compatible with the reference
   -> they are validated and adopted in place; nothing is dropped, recreated
   or rewritten.

Any other state (a subset of tables, a non-table relation using one of the
names, a type / nullability / default mismatch, a missing or extra
foreign key, unique index or CHECK constraint, or an unmanaged RLS policy)
aborts the migration with a descriptive error. Nothing is changed in that
case.

Security
--------
* Row-Level Security is enabled on every table and scoped to the
  ``architectiq_app`` role via ``public.architectiq_current_tenant_id()``.
* Session-child tables are authorised through ownership of the parent
  ``capture_sessions`` row. ``capture_redaction_regions`` is authorised
  through ``capture_evidence -> capture_sessions``.
* Platform records (``tenant_id IS NULL``) in ``capture_application_catalog``,
  ``capture_policy_rules`` and ``capture_profiles`` are **read-only** for the
  application role, and readable only when a tenant context is set.
  Unbound (``tenant_id IS NULL``) rows in ``capture_agent_enrollments`` hold
  bearer device codes and are never visible to ``architectiq_app``.
* Privileges: on newly created tables, PUBLIC / ``architectiq_app``
  privileges (including any default privileges) are revoked, then only the
  commands the Capture Studio API uses are granted. On adopted tables nothing
  is revoked; adoption is refused if existing privileges exceed the M180 set.
* Every table also receives four RESTRICTIVE ``*_guard_*`` policies (TO
  PUBLIC) carrying the same tenant predicates, so any future PERMISSIVE policy
  cannot broaden access beyond tenant isolation. FORCE ROW LEVEL SECURITY is
  never set; the table owner's existing access is unchanged.
* Adopted tables are accepted only if their security state is either
  pristine (RLS disabled, no policies, no PUBLIC grants, no column ACLs, no
  RLS-subject grantees other than ``architectiq_app``) or already exactly the
  M180 configuration. Existing policies are compared by name, command, roles,
  PERMISSIVE/RESTRICTIVE mode and the server-deparsed ``USING`` /
  ``WITH CHECK`` expressions. No existing policy is ever dropped or replaced.
* After applying, the resulting RLS flags, policy set, ACLs and effective
  ``architectiq_app`` privileges are verified; any deviation aborts the
  transaction.

Downgrade
---------
Downgrade is intentionally not implemented and raises ``NotImplementedError``.
Rolling back requires a separately reviewed, data-preserving migration that
restores the original security configuration of adopted tables. No RLS,
grant, policy, comment or table changes are performed on downgrade.
"""

from __future__ import annotations

import re

import sqlalchemy as sa
from alembic import op

revision = "m180_capture_studio_foundation"
down_revision = "m170_flow_studio_v4"
branch_labels = None
depends_on = None


# ---------------------------------------------------------------------------
# Embedded schema reference (mirrors capture_studio_existing_schema.sql)
# ---------------------------------------------------------------------------

SCHEMA = "public"
APP_ROLE = "architectiq_app"
TENANT_FN = "public.architectiq_current_tenant_id()"

MARKER_CREATED = "architectiq:m180:created"
MARKER_ADOPTED = "architectiq:m180:adopted"

# (column, formatted type, NOT NULL, default expression exactly as deparsed)
COLUMNS: dict[str, list[tuple[str, str, bool, str | None]]] = {
    "capture_agent_enrollments": [
        ("id", "uuid", True, None),
        ("device_code", "character varying(64)", True, None),
        ("user_code", "character varying(16)", True, None),
        ("tenant_id", "uuid", False, None),
        ("enrolled_by_user_id", "uuid", False, None),
        ("agent_hostname", "character varying(150)", True, None),
        ("hardware_fingerprint", "character varying(100)", True, None),
        ("status", "character varying(30)", True, "'PENDING'::character varying"),
        ("client_ip", "character varying(50)", False, None),
        ("expires_at", "timestamp with time zone", True, None),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_agents": [
        ("id", "uuid", True, None),
        ("tenant_id", "uuid", True, None),
        ("agent_hostname", "character varying(255)", True, None),
        ("os_version", "character varying(100)", True, None),
        ("agent_version", "character varying(50)", True, None),
        ("status", "character varying(50)", True, "'ONLINE'::character varying"),
        ("hardware_fingerprint", "character varying(255)", True, None),
        ("pairing_token_hash", "character varying(255)", True, None),
        ("capabilities", "json", True, "'{}'::jsonb"),
        ("last_heartbeat_at", "timestamp with time zone", True, "now()"),
        ("created_at", "timestamp with time zone", True, "now()"),
        ("updated_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_application_catalog": [
        ("id", "uuid", True, None),
        ("tenant_id", "uuid", False, None),
        ("name", "character varying(200)", True, None),
        ("executable_name", "character varying(150)", True, None),
        ("bundle_id", "character varying(255)", False, None),
        ("publisher_signature", "character varying(255)", False, None),
        ("classification", "character varying(50)", True, "'STANDARD'::character varying"),
        ("policy_action", "character varying(50)", True, "'ALLOW'::character varying"),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_events": [
        ("id", "uuid", True, None),
        ("session_id", "uuid", True, None),
        ("sequence_number", "integer", True, None),
        ("monotonic_offset_ms", "integer", True, None),
        ("event_type", "character varying(50)", True, None),
        ("process_name", "character varying(150)", True, None),
        ("window_title", "character varying(300)", True, None),
        ("window_class", "character varying(150)", False, None),
        ("ui_element_metadata", "json", True, "'{}'::jsonb"),
        ("interaction_data", "json", True, "'{}'::jsonb"),
        ("evidence_id", "uuid", False, None),
        ("is_redacted", "boolean", True, "false"),
        ("redaction_reason", "character varying(200)", False, None),
        ("is_approved", "boolean", True, "false"),
        ("annotation_title", "character varying(255)", False, None),
        ("annotation_notes", "text", False, None),
        ("business_rule_tag", "character varying(100)", False, None),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_evidence": [
        ("id", "uuid", True, None),
        ("session_id", "uuid", True, None),
        ("sequence_number", "integer", True, None),
        ("evidence_type", "character varying(50)", True, None),
        ("content_type", "character varying(100)", True, None),
        ("file_size_bytes", "integer", True, None),
        ("sha256_hash", "character varying(64)", True, None),
        ("data_base64", "text", False, None),
        ("storage_path", "character varying(500)", False, None),
        ("timestamp_offset_ms", "integer", True, None),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_policy_rules": [
        ("id", "uuid", True, None),
        ("tier_level", "character varying(30)", True, None),
        ("tenant_id", "uuid", False, None),
        ("rule_name", "character varying(200)", True, None),
        ("pattern_type", "character varying(50)", True, None),
        ("pattern_expression", "character varying(500)", False, None),
        ("is_mandatory", "boolean", True, "true"),
        ("applies_to_metadata", "boolean", True, "true"),
        ("applies_to_images", "boolean", True, "true"),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_process_steps": [
        ("id", "uuid", True, None),
        ("session_id", "uuid", True, None),
        ("step_number", "integer", True, None),
        ("title", "character varying(255)", True, None),
        ("description", "text", False, None),
        ("application_name", "character varying(150)", False, None),
        ("window_title", "character varying(255)", False, None),
        ("screenshot_evidence_id", "uuid", False, None),
        ("is_decision_point", "boolean", True, "false"),
        ("decision_branches", "json", True, "'[]'::jsonb"),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_profiles": [
        ("id", "uuid", True, None),
        ("tenant_id", "uuid", False, None),
        ("name", "character varying(200)", True, None),
        ("description", "text", False, None),
        ("sampling_rate_hz", "double precision", True, "1.0"),
        ("max_resolution", "character varying(20)", True, "'1920x1080'::character varying"),
        ("record_audio", "boolean", True, "false"),
        ("capture_dom", "boolean", True, "true"),
        ("capture_ui_automation", "boolean", True, "true"),
        ("is_default", "boolean", True, "false"),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_redaction_regions": [
        ("id", "uuid", True, None),
        ("evidence_id", "uuid", True, None),
        ("bounding_box", "json", True, "'{}'::jsonb"),
        ("redaction_type", "character varying(50)", True, "'SOLID_BLACK'::character varying"),
        ("detected_category", "character varying(100)", False, None),
        ("confidence_score", "double precision", False, None),
        ("is_reviewed", "boolean", True, "false"),
        ("reviewed_by_user_id", "uuid", False, None),
        ("reviewed_at", "timestamp with time zone", False, None),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_session_applications": [
        ("id", "uuid", True, None),
        ("session_id", "uuid", True, None),
        ("application_id", "character varying(150)", True, None),
        ("display_name", "character varying(200)", True, None),
        ("process_name", "character varying(150)", True, None),
        ("publisher", "character varying(255)", False, None),
        ("selected_windows", "json", True, "'[]'::jsonb"),
        ("is_active", "boolean", True, "true"),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_session_videos": [
        ("id", "uuid", True, None),
        ("session_id", "uuid", True, None),
        ("chunk_sequence", "integer", True, None),
        ("duration_ms", "integer", True, None),
        ("file_size_bytes", "bigint", True, None),
        ("storage_path", "character varying(512)", True, None),
        ("sha256_hash", "character varying(64)", True, None),
        ("is_quarantined", "boolean", True, "true"),
        ("created_at", "timestamp with time zone", True, "now()"),
    ],
    "capture_sessions": [
        ("id", "uuid", True, None),
        ("tenant_id", "uuid", True, None),
        ("folder_id", "uuid", False, None),
        ("created_by_user_id", "uuid", False, None),
        ("agent_id", "uuid", False, None),
        ("name", "character varying(255)", True, None),
        ("description", "text", False, None),
        ("environment_name", "character varying(50)", True, "'DEV'::character varying"),
        ("target_application", "character varying(255)", True, None),
        ("status", "character varying(50)", True, "'DRAFT'::character varying"),
        (
            "security_exclusions",
            "json",
            True,
            "'{\"mask_passwords\": true, \"redact_credit_cards\": true}'::jsonb",
        ),
        ("consent_given_at", "timestamp with time zone", False, None),
        ("consent_operator_name", "character varying(200)", False, None),
        ("started_at", "timestamp with time zone", False, None),
        ("ended_at", "timestamp with time zone", False, None),
        ("duration_seconds", "integer", True, "0"),
        ("total_steps", "integer", True, "0"),
        ("metadata", "json", True, "'{}'::jsonb"),
        ("created_at", "timestamp with time zone", True, "now()"),
        ("updated_at", "timestamp with time zone", True, "now()"),
    ],
}

TABLES: tuple[str, ...] = tuple(COLUMNS)

# Creation order respects intra-feature FK dependencies (FKs are added after
# all tables exist, but ordering keeps reverse-order drops clean).
CREATE_ORDER: tuple[str, ...] = (
    "capture_agents",
    "capture_sessions",
    "capture_evidence",
    "capture_events",
    "capture_process_steps",
    "capture_redaction_regions",
    "capture_session_applications",
    "capture_session_videos",
    "capture_agent_enrollments",
    "capture_application_catalog",
    "capture_policy_rules",
    "capture_profiles",
)

# Every table: PRIMARY KEY (id) named <table>_pkey.
PRIMARY_KEYS: dict[str, tuple[str, tuple[str, ...]]] = {
    t: (f"{t}_pkey", ("id",)) for t in TABLES
}

CHECK_NAME = "ck_capture_session_status"
CHECK_TABLE = "capture_sessions"
CHECK_COLUMN = "status"
CHECK_ALLOWED = ("DRAFT", "RECORDING", "PAUSED", "COMPLETED", "APPROVED", "ARCHIVED")
CHECK_SQL = (
    "((status)::text = ANY (ARRAY[('DRAFT'::character varying)::text, "
    "('RECORDING'::character varying)::text, ('PAUSED'::character varying)::text, "
    "('COMPLETED'::character varying)::text, ('APPROVED'::character varying)::text, "
    "('ARCHIVED'::character varying)::text]))"
)

# (name, table, column, referenced table, referenced column, ON DELETE)
# ON DELETE codes follow pg_constraint.confdeltype: c=CASCADE, n=SET NULL.
FOREIGN_KEYS: tuple[tuple[str, str, str, str, str, str], ...] = (
    ("capture_agent_enrollments_enrolled_by_user_id_fkey", "capture_agent_enrollments", "enrolled_by_user_id", "users", "id", "n"),
    ("capture_agent_enrollments_tenant_id_fkey", "capture_agent_enrollments", "tenant_id", "tenants", "id", "c"),
    ("capture_agents_tenant_id_fkey", "capture_agents", "tenant_id", "tenants", "id", "c"),
    ("capture_application_catalog_tenant_id_fkey", "capture_application_catalog", "tenant_id", "tenants", "id", "c"),
    ("capture_events_evidence_id_fkey", "capture_events", "evidence_id", "capture_evidence", "id", "n"),
    ("capture_events_session_id_fkey", "capture_events", "session_id", "capture_sessions", "id", "c"),
    ("capture_evidence_session_id_fkey", "capture_evidence", "session_id", "capture_sessions", "id", "c"),
    ("capture_policy_rules_tenant_id_fkey", "capture_policy_rules", "tenant_id", "tenants", "id", "c"),
    ("capture_process_steps_screenshot_evidence_id_fkey", "capture_process_steps", "screenshot_evidence_id", "capture_evidence", "id", "n"),
    ("capture_process_steps_session_id_fkey", "capture_process_steps", "session_id", "capture_sessions", "id", "c"),
    ("capture_profiles_tenant_id_fkey", "capture_profiles", "tenant_id", "tenants", "id", "c"),
    ("capture_redaction_regions_evidence_id_fkey", "capture_redaction_regions", "evidence_id", "capture_evidence", "id", "c"),
    ("capture_redaction_regions_reviewed_by_user_id_fkey", "capture_redaction_regions", "reviewed_by_user_id", "users", "id", "n"),
    ("capture_session_applications_session_id_fkey", "capture_session_applications", "session_id", "capture_sessions", "id", "c"),
    ("capture_session_videos_session_id_fkey", "capture_session_videos", "session_id", "capture_sessions", "id", "c"),
    ("capture_sessions_agent_id_fkey", "capture_sessions", "agent_id", "capture_agents", "id", "n"),
    ("capture_sessions_created_by_user_id_fkey", "capture_sessions", "created_by_user_id", "users", "id", "n"),
    ("capture_sessions_folder_id_fkey", "capture_sessions", "folder_id", "folders", "id", "n"),
    ("capture_sessions_tenant_id_fkey", "capture_sessions", "tenant_id", "tenants", "id", "c"),
)

_ON_DELETE_SQL = {"c": "CASCADE", "n": "SET NULL"}

# (name, table, columns, unique) — all btree, non-partial, no expressions.
INDEXES: tuple[tuple[str, str, tuple[str, ...], bool], ...] = (
    ("ix_capture_agent_enrollments_device_code", "capture_agent_enrollments", ("device_code",), True),
    ("ix_capture_agent_enrollments_user_code", "capture_agent_enrollments", ("user_code",), False),
)

# Platform tables that must already exist (FK targets / policy dependencies).
EXTERNAL_TABLES: tuple[str, ...] = ("tenants", "users", "folders", "organizations")


# ---------------------------------------------------------------------------
# Least-privilege grants for architectiq_app (derived from Capture Studio API
# usage). Unbound device-enrollment initiation and agent token exchange run on
# the privileged connection and therefore need no INSERT on enrollments.
# ---------------------------------------------------------------------------

S, I, U, D = "SELECT", "INSERT", "UPDATE", "DELETE"

APP_GRANTS: dict[str, tuple[str, ...]] = {
    "capture_agent_enrollments": (S, U),
    "capture_agents": (S, I, U),
    "capture_application_catalog": (S, I, U, D),
    "capture_events": (S, I, U),
    "capture_evidence": (S, I),            # evidence is immutable (hash-chained)
    "capture_policy_rules": (S, I, U, D),
    "capture_process_steps": (S, I, U),
    "capture_profiles": (S, I, U, D),
    "capture_redaction_regions": (S, I),
    "capture_session_applications": (S, I, U),
    "capture_session_videos": (S, I),      # video chunks are immutable
    "capture_sessions": (S, I, U),
}


# ---------------------------------------------------------------------------
# RLS predicates
# ---------------------------------------------------------------------------

def _tenant_eq(table: str) -> str:
    return f"{table}.tenant_id = {TENANT_FN}"


def _session_owned(table: str) -> str:
    return (
        "EXISTS (SELECT 1 FROM public.capture_sessions s "
        f"WHERE s.id = {table}.session_id AND s.tenant_id = {TENANT_FN})"
    )


def _evidence_same_session(table: str, column: str) -> str:
    return (
        f"({table}.{column} IS NULL OR EXISTS (SELECT 1 FROM public.capture_evidence e "
        f"WHERE e.id = {table}.{column} AND e.session_id = {table}.session_id))"
    )


def _platform_or_tenant_read(table: str) -> str:
    # Platform rows (tenant_id IS NULL) are readable only inside a tenant context.
    return (
        f"({TENANT_FN} IS NOT NULL AND "
        f"({table}.tenant_id IS NULL OR {table}.tenant_id = {TENANT_FN}))"
    )


def _policy_exprs(table: str) -> tuple[str, str, str]:
    """Return (read USING, write USING, write WITH CHECK) for a table."""
    if table in ("capture_agents", "capture_agent_enrollments"):
        e = _tenant_eq(table)
        return e, e, e
    if table == "capture_sessions":
        e = _tenant_eq(table)
        check = (
            f"{e} AND "
            "(capture_sessions.agent_id IS NULL OR EXISTS (SELECT 1 FROM public.capture_agents a "
            f"WHERE a.id = capture_sessions.agent_id AND a.tenant_id = {TENANT_FN})) AND "
            "(capture_sessions.folder_id IS NULL OR EXISTS (SELECT 1 FROM public.folders f "
            "JOIN public.organizations o ON o.id = f.organization_id "
            f"WHERE f.id = capture_sessions.folder_id AND o.tenant_id = {TENANT_FN}))"
        )
        return e, e, check
    if table in ("capture_application_catalog", "capture_policy_rules", "capture_profiles"):
        e = _tenant_eq(table)
        return _platform_or_tenant_read(table), e, e
    if table == "capture_events":
        e = _session_owned(table)
        return e, e, f"{e} AND {_evidence_same_session(table, 'evidence_id')}"
    if table == "capture_process_steps":
        e = _session_owned(table)
        return e, e, f"{e} AND {_evidence_same_session(table, 'screenshot_evidence_id')}"
    if table in ("capture_evidence", "capture_session_applications", "capture_session_videos"):
        e = _session_owned(table)
        return e, e, e
    if table == "capture_redaction_regions":
        e = (
            "EXISTS (SELECT 1 FROM public.capture_evidence e "
            "JOIN public.capture_sessions s ON s.id = e.session_id "
            f"WHERE e.id = capture_redaction_regions.evidence_id AND s.tenant_id = {TENANT_FN})"
        )
        return e, e, e
    raise RuntimeError(f"M180: no RLS definition for {table}")  # pragma: no cover


_CMD_SUFFIX = {S: "select", I: "insert", U: "update", D: "delete"}


def _policy_name(table: str, command: str) -> str:
    return f"{table}_tenant_{_CMD_SUFFIX[command]}"


def _managed_policy_names(table: str) -> set[str]:
    return {_policy_name(table, c) for c in (S, I, U, D)}


GUARD_ROLE = "PUBLIC"


def _guard_name(table: str, command: str) -> str:
    return f"{table}_guard_{_CMD_SUFFIX[command]}"


# (name, command, role, mode, USING expr | None, WITH CHECK expr | None)
PolicySpec = tuple[str, str, str, str, "str | None", "str | None"]


def _expected_policies(table: str) -> list[PolicySpec]:
    """Full M180 policy set for a table.

    * PERMISSIVE policies TO architectiq_app, one per granted command.
    * RESTRICTIVE guard policies TO PUBLIC for all four commands. Restrictive
      policies are AND-ed with every permissive policy, so a later permissive
      policy cannot widen access beyond the tenant predicates. Table owners
      are unaffected because FORCE ROW LEVEL SECURITY is never set.
    """
    read_using, write_using, write_check = _policy_exprs(table)

    def clauses(cmd: str) -> tuple[str | None, str | None]:
        if cmd == S:
            return read_using, None
        if cmd == I:
            return None, write_check
        if cmd == U:
            return write_using, write_check
        return write_using, None

    specs: list[PolicySpec] = []
    for cmd in APP_GRANTS[table]:
        using, check = clauses(cmd)
        specs.append((_policy_name(table, cmd), cmd, APP_ROLE, "PERMISSIVE", using, check))
    for cmd in (S, I, U, D):
        using, check = clauses(cmd)
        specs.append((_guard_name(table, cmd), cmd, GUARD_ROLE, "RESTRICTIVE", using, check))
    return specs


def _create_policy_sql(
    table: str,
    name: str,
    cmd: str,
    role: str,
    mode: str,
    using: str | None,
    check: str | None,
) -> str:
    sql = f"CREATE POLICY {name} ON {SCHEMA}.{table} AS {mode} FOR {cmd} TO {role}"
    if using is not None:
        sql += f" USING ({using})"
    if check is not None:
        sql += f" WITH CHECK ({check})"
    return sql


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

class M180SchemaError(RuntimeError):
    """Raised when the database is not in a state M180 can safely handle."""


def _q(table: str) -> str:
    return f"{SCHEMA}.{table}"


def _norm(expr: str | None) -> str | None:
    return None if expr is None else " ".join(expr.split())


def _create_table_sql(table: str) -> str:
    lines = []
    for name, typ, not_null, default in COLUMNS[table]:
        line = f"    {name} {typ}"
        if default is not None:
            line += f" DEFAULT {default}"
        if not_null:
            line += " NOT NULL"
        lines.append(line)
    pk_name, pk_cols = PRIMARY_KEYS[table]
    lines.append(f"    CONSTRAINT {pk_name} PRIMARY KEY ({', '.join(pk_cols)})")
    if table == CHECK_TABLE:
        lines.append(f"    CONSTRAINT {CHECK_NAME} CHECK ({CHECK_SQL})")
    return f"CREATE TABLE {_q(table)} (\n" + ",\n".join(lines) + "\n)"


def _existing_relations(conn, names) -> dict[str, str]:
    rows = conn.execute(
        sa.text(
            "SELECT c.relname, c.relkind FROM pg_catalog.pg_class c "
            "JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace "
            "WHERE n.nspname = :schema AND c.relname = ANY(:names)"
        ),
        {"schema": SCHEMA, "names": list(names)},
    ).all()
    return {r[0]: r[1] for r in rows}


def _assert_prerequisites(conn) -> None:
    problems: list[str] = []
    if not conn.execute(
        sa.text("SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = :r"), {"r": APP_ROLE}
    ).scalar():
        problems.append(f"role {APP_ROLE} does not exist")
    if conn.execute(
        sa.text("SELECT to_regprocedure('public.architectiq_current_tenant_id()')")
    ).scalar() is None:
        problems.append("function public.architectiq_current_tenant_id() does not exist")
    present = _existing_relations(conn, EXTERNAL_TABLES)
    for t in EXTERNAL_TABLES:
        if present.get(t) not in ("r", "p"):
            problems.append(f"required table {_q(t)} does not exist")
    if not problems:
        # RLS is ineffective for superusers, BYPASSRLS roles and members of the
        # table owner role. The migration role becomes owner of new tables.
        role = conn.execute(
            sa.text(
                "SELECT rolsuper, rolbypassrls, "
                "pg_has_role(:r, current_user, 'MEMBER') "
                "FROM pg_catalog.pg_roles WHERE rolname = :r"
            ),
            {"r": APP_ROLE},
        ).one()
        if role[0]:
            problems.append(f"{APP_ROLE} is a superuser; RLS would not isolate tenants")
        if role[1]:
            problems.append(f"{APP_ROLE} has BYPASSRLS; RLS would not isolate tenants")
        if role[2]:
            problems.append(
                f"{APP_ROLE} is (a member of) the migration role and would own new "
                "tables, bypassing RLS"
            )
        # Policy subqueries run with the caller's privileges.
        for t in ("folders", "organizations"):
            ok = conn.execute(
                sa.text("SELECT has_table_privilege(:r, :t, 'SELECT')"),
                {"r": APP_ROLE, "t": _q(t)},
            ).scalar()
            if not ok:
                problems.append(f"{APP_ROLE} lacks SELECT on {_q(t)} (needed by RLS policies)")
    if problems:
        raise M180SchemaError("M180 prerequisites not met:\n  - " + "\n  - ".join(problems))


# ---------------------------------------------------------------------------
# Structural validation of pre-existing tables
# ---------------------------------------------------------------------------

_COLUMNS_SQL = sa.text(
    """
    SELECT a.attname,
           pg_catalog.format_type(a.atttypid, a.atttypmod),
           a.attnotnull,
           pg_catalog.pg_get_expr(d.adbin, d.adrelid),
           a.attidentity,
           a.attgenerated
      FROM pg_catalog.pg_attribute a
      LEFT JOIN pg_catalog.pg_attrdef d
        ON d.adrelid = a.attrelid AND d.adnum = a.attnum
     WHERE a.attrelid = to_regclass(:rel)
       AND a.attnum > 0
       AND NOT a.attisdropped
    """
)

_CONSTRAINTS_SQL = sa.text(
    """
    SELECT c.conname,
           c.contype,
           ARRAY(SELECT a.attname::text
                   FROM unnest(c.conkey) WITH ORDINALITY k(n, o)
                   JOIN pg_catalog.pg_attribute a
                     ON a.attrelid = c.conrelid AND a.attnum = k.n
                  ORDER BY k.o) AS cols,
           (SELECT n.nspname || '.' || r.relname
              FROM pg_catalog.pg_class r
              JOIN pg_catalog.pg_namespace n ON n.oid = r.relnamespace
             WHERE r.oid = c.confrelid) AS ref_table,
           ARRAY(SELECT a.attname::text
                   FROM unnest(c.confkey) WITH ORDINALITY k(n, o)
                   JOIN pg_catalog.pg_attribute a
                     ON a.attrelid = c.confrelid AND a.attnum = k.n
                  ORDER BY k.o) AS ref_cols,
           c.confdeltype::text,
           c.confupdtype::text,
           c.confmatchtype::text,
           c.condeferrable,
           c.convalidated,
           pg_catalog.pg_get_constraintdef(c.oid)
      FROM pg_catalog.pg_constraint c
     WHERE c.conrelid = to_regclass(:rel)
    """
)

_INDEXES_SQL = sa.text(
    """
    SELECT i.relname,
           x.indisunique,
           x.indisprimary,
           am.amname,
           x.indpred IS NOT NULL,
           x.indexprs IS NOT NULL,
           x.indnatts = x.indnkeyatts,
           x.indisvalid,
           ARRAY(SELECT a.attname::text
                   FROM unnest(x.indkey::int2[]) WITH ORDINALITY k(n, o)
                   JOIN pg_catalog.pg_attribute a
                     ON a.attrelid = x.indrelid AND a.attnum = k.n
                  ORDER BY k.o) AS cols
      FROM pg_catalog.pg_index x
      JOIN pg_catalog.pg_class i ON i.oid = x.indexrelid
      JOIN pg_catalog.pg_am am ON am.oid = i.relam
     WHERE x.indrelid = to_regclass(:rel)
    """
)


def _validate_columns(conn, table: str, errors: list[str]) -> None:
    actual = {r[0]: r for r in conn.execute(_COLUMNS_SQL, {"rel": _q(table)}).all()}
    expected_names = set()
    for name, typ, not_null, default in COLUMNS[table]:
        expected_names.add(name)
        row = actual.get(name)
        if row is None:
            errors.append(f"{table}.{name}: column missing")
            continue
        _, a_type, a_notnull, a_default, a_ident, a_gen = row
        if a_type != typ:
            errors.append(f"{table}.{name}: type {a_type!r}, expected {typ!r}")
        if bool(a_notnull) != not_null:
            errors.append(
                f"{table}.{name}: {'NOT NULL' if a_notnull else 'NULL'}, "
                f"expected {'NOT NULL' if not_null else 'NULL'}"
            )
        if _norm(a_default) != _norm(default):
            errors.append(f"{table}.{name}: default {a_default!r}, expected {default!r}")
        if a_ident or a_gen:
            errors.append(f"{table}.{name}: identity/generated column not expected")
    for name, row in actual.items():
        if name in expected_names:
            continue
        # Extra columns are tolerated only if they cannot break inserts.
        if row[2] and row[3] is None:
            errors.append(f"{table}.{name}: unexpected NOT NULL column without default")


def _validate_constraints(conn, table: str, errors: list[str]) -> None:
    rows = conn.execute(_CONSTRAINTS_SQL, {"rel": _q(table)}).all()
    expected_fks = [fk for fk in FOREIGN_KEYS if fk[1] == table]
    matched_fk_rows: set[str] = set()
    pk_rows = [r for r in rows if r[1] == "p"]
    _pk_name, pk_cols = PRIMARY_KEYS[table]
    if len(pk_rows) != 1 or tuple(pk_rows[0][2]) != pk_cols:
        errors.append(f"{table}: expected exactly one PRIMARY KEY on {pk_cols}")

    fk_rows = [r for r in rows if r[1] == "f"]
    for name, _t, col, ref_t, ref_c, on_delete in expected_fks:
        match = None
        for r in fk_rows:
            if (
                r[0] not in matched_fk_rows
                and list(r[2]) == [col]
                and r[3] == _q(ref_t)
                and list(r[4]) == [ref_c]
                and r[5] == on_delete
                and r[6] == "a"          # ON UPDATE NO ACTION
                and r[7] == "s"          # MATCH SIMPLE
                and not r[8]             # NOT DEFERRABLE
                and r[9]                 # validated
            ):
                match = r
                break
        if match is None:
            errors.append(
                f"{table}: missing compatible FK {name} ({col}) -> {_q(ref_t)}({ref_c}) "
                f"ON DELETE {_ON_DELETE_SQL[on_delete]}"
            )
        else:
            matched_fk_rows.add(match[0])
    for r in fk_rows:
        if r[0] not in matched_fk_rows:
            errors.append(f"{table}: unexpected foreign key {r[0]}: {r[10]}")

    checks = [r for r in rows if r[1] == "c"]
    if table == CHECK_TABLE:
        ok = [
            r for r in checks
            if r[0] == CHECK_NAME
            and list(r[2]) == [CHECK_COLUMN]
            and r[9]
            and set(re.findall(r"'([^']*)'", r[10])) == set(CHECK_ALLOWED)
            and "= ANY" in r[10]
        ]
        if not ok:
            errors.append(
                f"{table}: CHECK {CHECK_NAME} missing or not equivalent to "
                f"status IN {CHECK_ALLOWED}"
            )
        checks = [r for r in checks if r[0] != CHECK_NAME]
    for r in checks:
        errors.append(f"{table}: unexpected CHECK constraint {r[0]}: {r[10]}")
    for r in rows:
        if r[1] in ("u", "x"):
            errors.append(f"{table}: unexpected {'UNIQUE' if r[1] == 'u' else 'EXCLUDE'} constraint {r[0]}")


def _validate_indexes(conn, table: str, errors: list[str]) -> None:
    rows = conn.execute(_INDEXES_SQL, {"rel": _q(table)}).all()
    expected = [ix for ix in INDEXES if ix[1] == table]
    used: set[str] = set()
    for name, _t, cols, unique in expected:
        match = next(
            (
                r for r in rows
                if r[0] not in used
                and not r[2]
                and r[3] == "btree"
                and not r[4] and not r[5] and r[6] and r[7]
                and bool(r[1]) == unique
                and tuple(r[8]) == cols
            ),
            None,
        )
        if match is None:
            errors.append(
                f"{table}: missing compatible {'UNIQUE ' if unique else ''}btree index "
                f"{name} on {cols}"
            )
        else:
            used.add(match[0])
    for r in rows:
        if r[0] in used or r[2]:
            continue
        if r[1]:
            errors.append(f"{table}: unexpected UNIQUE index {r[0]} on {tuple(r[8])}")
        if not r[7]:
            errors.append(f"{table}: invalid index {r[0]}")


def _validate_existing(conn, relkinds: dict[str, str]) -> None:
    errors: list[str] = []
    for t in TABLES:
        if relkinds.get(t) != "r":
            errors.append(f"{_q(t)} exists but is not an ordinary table (relkind={relkinds.get(t)!r})")
    if errors:
        raise M180SchemaError("M180: incompatible Capture Studio relations:\n  - " + "\n  - ".join(errors))
    for t in TABLES:
        _validate_columns(conn, t, errors)
        _validate_constraints(conn, t, errors)
        _validate_indexes(conn, t, errors)
    if errors:
        raise M180SchemaError(
            "M180: existing Capture Studio tables are not structurally compatible "
            "with the reference schema. No changes were made.\n  - " + "\n  - ".join(errors)
        )


# ---------------------------------------------------------------------------
# Creation
# ---------------------------------------------------------------------------

def _create_all(conn) -> None:
    owned_names = (
        list(TABLES)
        + [PRIMARY_KEYS[t][0] for t in TABLES]
        + [ix[0] for ix in INDEXES]
    )
    clash = _existing_relations(conn, owned_names)
    if clash:
        raise M180SchemaError(f"M180: relation names already in use: {sorted(clash)}")

    for t in CREATE_ORDER:
        op.execute(_create_table_sql(t))
    for name, table, cols, unique in INDEXES:
        op.execute(
            f"CREATE {'UNIQUE ' if unique else ''}INDEX {name} ON {_q(table)} "
            f"USING btree ({', '.join(cols)})"
        )
    for name, table, col, ref_t, ref_c, on_delete in FOREIGN_KEYS:
        op.execute(
            f"ALTER TABLE ONLY {_q(table)} ADD CONSTRAINT {name} FOREIGN KEY ({col}) "
            f"REFERENCES {_q(ref_t)}({ref_c}) ON DELETE {_ON_DELETE_SQL[on_delete]}"
        )
    for t in TABLES:
        op.execute(f"COMMENT ON TABLE {_q(t)} IS '{MARKER_CREATED}'")


def _mark_adopted(conn) -> None:
    for t in TABLES:
        current = conn.execute(
            sa.text("SELECT obj_description(to_regclass(:rel), 'pg_class')"), {"rel": _q(t)}
        ).scalar()
        if current is None:
            op.execute(f"COMMENT ON TABLE {_q(t)} IS '{MARKER_ADOPTED}'")


# ---------------------------------------------------------------------------
# Security: RLS + grants
# ---------------------------------------------------------------------------

_POLICY_ROWS_SQL = sa.text(
    """
    SELECT tablename::text, policyname::text, permissive, roles::text[], cmd, qual, with_check
      FROM pg_catalog.pg_policies
     WHERE schemaname = :schema AND tablename = ANY(:tables)
    """
)

_REL_SECURITY_SQL = sa.text(
    """
    SELECT c.relname::text,
           c.relrowsecurity,
           c.relforcerowsecurity,
           pg_catalog.pg_get_userbyid(c.relowner),
           pg_catalog.pg_has_role(:app, c.relowner, 'MEMBER')
      FROM pg_catalog.pg_class c
      JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = :schema AND c.relname = ANY(:tables)
    """
)

_ACL_SQL = sa.text(
    """
    SELECT CASE WHEN a.grantee = 0 THEN 'PUBLIC'
                ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
           a.privilege_type,
           a.is_grantable,
           a.grantee = c.relowner,
           COALESCE(r.rolsuper OR r.rolbypassrls, false)
      FROM pg_catalog.pg_class c
     CROSS JOIN LATERAL pg_catalog.aclexplode(
           COALESCE(c.relacl, pg_catalog.acldefault('r', c.relowner))) a
      LEFT JOIN pg_catalog.pg_roles r ON r.oid = a.grantee
     WHERE c.oid = to_regclass(:rel)
    """
)

_COLUMN_ACL_SQL = sa.text(
    """
    SELECT count(*)
      FROM pg_catalog.pg_attribute
     WHERE attrelid = to_regclass(:rel)
       AND attnum > 0
       AND NOT attisdropped
       AND attacl IS NOT NULL
    """
)

PolicyDef = tuple[str, tuple[str, ...], str, "str | None", "str | None"]


def _existing_policies(conn) -> dict[tuple[str, str], PolicyDef]:
    rows = conn.execute(_POLICY_ROWS_SQL, {"schema": SCHEMA, "tables": list(TABLES)}).all()
    return {
        (tbl, name): (cmd, tuple(sorted(roles)), permissive, qual, check)
        for tbl, name, permissive, roles, cmd, qual, check in rows
    }


def _canonical_policies(conn) -> dict[tuple[str, str], PolicyDef]:
    """Return the server-deparsed form of every expected M180 policy.

    Each expected policy is created under a probe name inside a SAVEPOINT,
    read back from pg_policies and then rolled back, so the comparison uses
    PostgreSQL's own canonical expression text and leaves no net change.
    """
    probe_names: dict[tuple[str, str], str] = {}
    canonical: dict[tuple[str, str], PolicyDef] = {}
    conn.execute(sa.text("SAVEPOINT m180_policy_probe"))
    try:
        n = 0
        for t in TABLES:
            for name, cmd, role, mode, using, check in _expected_policies(t):
                probe = f"m180_probe_{n:03d}"
                n += 1
                probe_names[(t, probe)] = name
                conn.execute(sa.text(_create_policy_sql(t, probe, cmd, role, mode, using, check)))
        for key, definition in _existing_policies(conn).items():
            if key in probe_names:
                canonical[(key[0], probe_names[key])] = definition
    finally:
        conn.execute(sa.text("ROLLBACK TO SAVEPOINT m180_policy_probe"))
        conn.execute(sa.text("RELEASE SAVEPOINT m180_policy_probe"))
    expected = sum(len(_expected_policies(t)) for t in TABLES)
    if len(canonical) != expected:
        raise M180SchemaError(
            f"M180: policy probe returned {len(canonical)} definitions, expected {expected}"
        )
    return canonical


def _privilege_universe(conn) -> tuple[str, ...]:
    privs = ("SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE", "REFERENCES", "TRIGGER")
    version = int(conn.execute(sa.text("SHOW server_version_num")).scalar())
    return privs + (("MAINTAIN",) if version >= 170000 else ())


def _effective_app_privileges(conn, table: str, universe: tuple[str, ...]) -> set[str]:
    """Privileges architectiq_app effectively holds, incl. via role membership,
    PUBLIC and (for column-capable privileges) any column-level grant."""
    held: set[str] = set()
    for p in universe:
        fn = (
            "has_any_column_privilege"
            if p in ("SELECT", "INSERT", "UPDATE", "REFERENCES")
            else "has_table_privilege"
        )
        if conn.execute(
            sa.text(f"SELECT {fn}(:r, :t, :p)"), {"r": APP_ROLE, "t": _q(table), "p": p}
        ).scalar():
            held.add(p)
    return held


def _diff_policies(
    table: str,
    actual: dict[str, PolicyDef],
    canonical: dict[tuple[str, str], PolicyDef],
) -> list[str]:
    expected = {name: d for (t, name), d in canonical.items() if t == table}
    problems: list[str] = []
    for name in sorted(set(actual) - set(expected)):
        problems.append(f"{table}: unrecognised policy {name} {actual[name]}")
    for name in sorted(set(expected) - set(actual)):
        problems.append(f"{table}: missing policy {name}")
    for name in sorted(set(actual) & set(expected)):
        if actual[name] != expected[name]:
            fields = ("command", "roles", "mode", "USING", "WITH CHECK")
            diffs = [
                f"{f}: {a!r} != expected {e!r}"
                for f, a, e in zip(fields, actual[name], expected[name])
                if a != e
            ]
            problems.append(f"{table}: policy {name} is incompatible ({'; '.join(diffs)})")
    return problems


def _validate_security_state(
    conn, canonical: dict[tuple[str, str], PolicyDef], created: bool
) -> dict[str, str]:
    """Classify each table as 'pristine' or 'secured'; reject anything else.

    * pristine: RLS disabled and no policies. M180 policies can be added and
      RLS enabled without discarding any existing policy.
    * secured: RLS enabled and the policy set is exactly the M180 set, each
      definition matching the canonical form.

    For adopted tables the ACL is also checked so that no existing privilege
    has to be revoked and no RLS-subject grantee loses access when RLS is
    enabled. Nothing is modified here.
    """
    errors: list[str] = []
    states: dict[str, str] = {}
    universe = _privilege_universe(conn)
    existing = _existing_policies(conn)
    rel_rows = conn.execute(
        _REL_SECURITY_SQL, {"app": APP_ROLE, "schema": SCHEMA, "tables": list(TABLES)}
    ).all()
    rel = {r[0]: r for r in rel_rows}

    for t in TABLES:
        _name, rls, force, owner, app_owns = rel[t]
        if app_owns:
            errors.append(f"{t}: {APP_ROLE} is (a member of) the owner {owner}; RLS would be bypassed")
        if force:
            errors.append(
                f"{t}: FORCE ROW LEVEL SECURITY is set; adopting would subject the owner "
                "to RLS and change privileged access"
            )

        actual = {name: d for (tbl, name), d in existing.items() if tbl == t}
        if not rls and not actual:
            states[t] = "pristine"
        elif rls and not _diff_policies(t, actual, canonical):
            states[t] = "secured"
        elif not rls:
            errors.append(
                f"{t}: RLS is disabled but policies exist {sorted(actual)}; "
                "they would be activated or overwritten"
            )
        elif not actual:
            errors.append(
                f"{t}: RLS is enabled with no policies (deny-all); adopting would broaden access"
            )
        else:
            errors.extend(_diff_policies(t, actual, canonical))

        if created:
            continue  # brand-new tables: default ACL entries are reset on apply

        allowed = set(APP_GRANTS[t])
        for grantee, priv, grantable, is_owner, bypasses in conn.execute(
            _ACL_SQL, {"rel": _q(t)}
        ).all():
            if is_owner:
                continue
            if grantee == "PUBLIC":
                errors.append(f"{t}: PUBLIC holds {priv}; revoking it would alter existing access")
            elif grantee == APP_ROLE:
                if priv not in allowed:
                    errors.append(
                        f"{t}: {APP_ROLE} holds {priv}, which exceeds the M180 privilege set "
                        "and cannot be revoked without losing an existing setting"
                    )
                if grantable:
                    errors.append(f"{t}: {APP_ROLE} holds {priv} WITH GRANT OPTION")
            elif states.get(t) == "pristine" and not bypasses:
                errors.append(
                    f"{t}: role {grantee} holds {priv}; enabling RLS without a policy "
                    "for it would remove its existing access"
                )
        if conn.execute(_COLUMN_ACL_SQL, {"rel": _q(t)}).scalar():
            errors.append(f"{t}: column-level privileges exist and cannot be safely adopted")
        extra = _effective_app_privileges(conn, t, universe) - allowed
        if extra:
            errors.append(
                f"{t}: {APP_ROLE} effectively holds {sorted(extra)} (inherited or via PUBLIC) "
                "beyond the M180 privilege set"
            )

    if errors:
        raise M180SchemaError(
            "M180: Capture Studio security configuration cannot be safely adopted. "
            "No changes were made.\n  - " + "\n  - ".join(errors)
        )
    return states


def _apply_security(states: dict[str, str], created: bool) -> None:
    """Apply M180 security without dropping or replacing any existing policy."""
    for t in TABLES:
        if created:
            # New tables only: discard default-privilege grants before granting.
            op.execute(f"REVOKE ALL ON TABLE {_q(t)} FROM PUBLIC")
            op.execute(f"REVOKE ALL ON TABLE {_q(t)} FROM {APP_ROLE}")
        if states[t] == "pristine":
            for spec in _expected_policies(t):
                op.execute(_create_policy_sql(t, *spec))
            op.execute(f"ALTER TABLE {_q(t)} ENABLE ROW LEVEL SECURITY")
        # 'secured' tables already carry exactly the verified M180 policies.
        op.execute(f"GRANT {', '.join(APP_GRANTS[t])} ON TABLE {_q(t)} TO {APP_ROLE}")


def _verify_security(conn, canonical: dict[tuple[str, str], PolicyDef]) -> None:
    """Post-condition check; raising aborts the whole migration transaction."""
    errors: list[str] = []
    universe = _privilege_universe(conn)
    existing = _existing_policies(conn)
    rel = {
        r[0]: r
        for r in conn.execute(
            _REL_SECURITY_SQL, {"app": APP_ROLE, "schema": SCHEMA, "tables": list(TABLES)}
        ).all()
    }
    for t in TABLES:
        _name, rls, force, _owner, app_owns = rel[t]
        if not rls:
            errors.append(f"{t}: RLS is not enabled")
        if force:
            errors.append(f"{t}: FORCE ROW LEVEL SECURITY unexpectedly set")
        if app_owns:
            errors.append(f"{t}: {APP_ROLE} can act as table owner")
        actual = {name: d for (tbl, name), d in existing.items() if tbl == t}
        errors.extend(_diff_policies(t, actual, canonical))
        allowed = set(APP_GRANTS[t])
        for grantee, priv, grantable, is_owner, _bypasses in conn.execute(
            _ACL_SQL, {"rel": _q(t)}
        ).all():
            if is_owner:
                continue
            if grantee == "PUBLIC":
                errors.append(f"{t}: PUBLIC holds {priv}")
            elif grantee == APP_ROLE and (priv not in allowed or grantable):
                errors.append(f"{t}: {APP_ROLE} holds unexpected {priv} (grantable={grantable})")
        effective = _effective_app_privileges(conn, t, universe)
        if effective != allowed:
            errors.append(
                f"{t}: {APP_ROLE} effective privileges {sorted(effective)} != "
                f"expected {sorted(allowed)}"
            )
    if errors:
        raise M180SchemaError(
            "M180: post-apply security verification failed; transaction will roll back.\n  - "
            + "\n  - ".join(errors)
        )


def _remove_security() -> None:
    for t in TABLES:
        for name in sorted(_managed_policy_names(t)):
            op.execute(f"DROP POLICY IF EXISTS {name} ON {_q(t)}")
        op.execute(f"ALTER TABLE {_q(t)} DISABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON TABLE {_q(t)} FROM {APP_ROLE}")


# ---------------------------------------------------------------------------
# Alembic entry points
# ---------------------------------------------------------------------------

def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("SELECT pg_advisory_xact_lock(hashtext('architectiq.m180_capture_studio'))"))

    relkinds = _existing_relations(conn, TABLES)
    present = sorted(relkinds)
    missing = sorted(set(TABLES) - set(relkinds))

    if present and missing:
        raise M180SchemaError(
            "M180: partial Capture Studio schema detected; refusing to continue.\n"
            f"  present: {present}\n  missing: {missing}"
        )

    _assert_prerequisites(conn)

    created = not present
    if created:
        _create_all(conn)
    else:
        _validate_existing(conn, relkinds)

    # Canonical policy text is obtained via a rolled-back SAVEPOINT probe.
    canonical = _canonical_policies(conn)
    # Reject unsafe security states before any adopted table is modified.
    states = _validate_security_state(conn, canonical, created)

    if not created:
        _mark_adopted(conn)
    _apply_security(states, created)
    _verify_security(conn, canonical)


def downgrade() -> None:
    raise NotImplementedError(
        "M180 downgrade is intentionally not implemented. Rolling back Capture "
        "Studio requires a separately reviewed, data-preserving migration that "
        "restores the original RLS, policy, grant and comment configuration of "
        "adopted tables. This migration performs no automatic rollback: it does "
        "not disable RLS, revoke grants, drop policies, remove comments or drop "
        "tables."
    )
