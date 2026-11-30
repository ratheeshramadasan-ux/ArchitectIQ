"""M184: ArchitectIQ V4.5 Unified Operations, Observability & Audit Architecture.

Creates tables for:
- obs_event
- obs_runtime_instances
- obs_runtime_placements
- obs_error_records
- obs_log_records
- obs_trace_spans
- obs_retention_policies
- obs_archive_records
- audit_immutable_records
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "m184_unified_observability"
down_revision = "m183_triggers_and_jobs"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. Canonical Event Table (obs_event)
    op.create_table(
        "obs_event",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("event_id", sa.String(100), nullable=False, unique=True),
        sa.Column("event_type", sa.String(100), nullable=False),
        sa.Column("category", sa.String(50), nullable=False),
        sa.Column("event_time", sa.DateTime(timezone=True), nullable=False),
        sa.Column("recorded_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="SET NULL"), nullable=True),
        sa.Column("folder_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("folders.id", ondelete="SET NULL"), nullable=True),
        sa.Column("environment_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("studio", sa.String(50), nullable=True),
        sa.Column("severity", sa.String(20), server_default="INFO", nullable=False),
        sa.Column("outcome", sa.String(20), server_default="SUCCESS", nullable=False),
        sa.Column("correlation_id", sa.String(255), nullable=True),
        sa.Column("trace_id", sa.String(255), nullable=True),
        sa.Column("span_id", sa.String(255), nullable=True),
        sa.Column("actor_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("actor_email", sa.String(255), nullable=True),
        sa.Column("resource_type", sa.String(100), nullable=True),
        sa.Column("resource_id", sa.String(255), nullable=True),
        sa.Column("summary", sa.String(500), nullable=True),
        sa.Column("details", postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'{}'::jsonb"), nullable=False),
        sa.Column("classification", sa.String(50), server_default="INTERNAL", nullable=False),
        sa.Column("is_archived", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("schema_version", sa.String(20), server_default="1.0", nullable=False),
    )
    op.create_index("ix_obs_event_tenant_time", "obs_event", ["tenant_id", "event_time"])
    op.create_index("ix_obs_event_tenant_cat", "obs_event", ["tenant_id", "category"])
    op.create_index("ix_obs_event_correlation", "obs_event", ["correlation_id"])
    op.create_index("ix_obs_event_trace", "obs_event", ["trace_id"])

    # 2. Runtime Instances (obs_runtime_instances)
    op.create_table(
        "obs_runtime_instances",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("runtime_id", sa.String(100), nullable=False, unique=True),
        sa.Column("runtime_type", sa.String(50), server_default="KUBERNETES_WORKER", nullable=False),
        sa.Column("host_id", sa.String(100), nullable=True),
        sa.Column("hostname", sa.String(255), nullable=True),
        sa.Column("ip_address", sa.String(100), nullable=True),
        sa.Column("os_platform", sa.String(100), nullable=True),
        sa.Column("cluster", sa.String(100), nullable=True),
        sa.Column("namespace", sa.String(100), nullable=True),
        sa.Column("pod_uid", sa.String(100), nullable=True),
        sa.Column("image_digest", sa.String(255), nullable=True),
        sa.Column("agent_version", sa.String(50), server_default="4.5.0", nullable=False),
        sa.Column("pool_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("status", sa.String(50), server_default="HEALTHY", nullable=False),
        sa.Column("available_slots", sa.Integer(), server_default="10", nullable=False),
        sa.Column("running_jobs", sa.Integer(), server_default="0", nullable=False),
        sa.Column("cpu_percent", sa.Numeric(5, 2), server_default="0.0", nullable=False),
        sa.Column("memory_bytes", sa.BigInteger(), server_default="0", nullable=False),
        sa.Column("disk_bytes", sa.BigInteger(), server_default="0", nullable=False),
        sa.Column("last_heartbeat", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("registered_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_obs_runtime_tenant_status", "obs_runtime_instances", ["tenant_id", "status"])

    # 3. Runtime Placements (obs_runtime_placements)
    op.create_table(
        "obs_runtime_placements",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("job_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("job_executions.id", ondelete="CASCADE"), nullable=True),
        sa.Column("attempt_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("activity_id", sa.String(100), nullable=True),
        sa.Column("activity_name", sa.String(200), nullable=True),
        sa.Column("runtime_id", sa.String(100), nullable=False),
        sa.Column("status", sa.String(50), server_default="RUNNING", nullable=False),
        sa.Column("assigned_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("released_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("exit_code", sa.Integer(), nullable=True),
        sa.Column("failure_reason", sa.Text(), nullable=True),
    )
    op.create_index("ix_obs_placement_job", "obs_runtime_placements", ["job_id", "runtime_id"])

    # 4. Error Records (obs_error_records)
    op.create_table(
        "obs_error_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("event_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("obs_event.id", ondelete="SET NULL"), nullable=True),
        sa.Column("job_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("attempt_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("runtime_id", sa.String(100), nullable=True),
        sa.Column("error_code", sa.String(100), nullable=False),
        sa.Column("category", sa.String(50), server_default="APPLICATION_LOGIC", nullable=False),
        sa.Column("fingerprint", sa.String(64), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("stack_trace", sa.Text(), nullable=True),
        sa.Column("root_cause", sa.Text(), nullable=True),
        sa.Column("retryable", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("status", sa.String(50), server_default="OPEN", nullable=False),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("resolved_by", sa.String(255), nullable=True),
        sa.Column("occurred_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_obs_error_fingerprint", "obs_error_records", ["tenant_id", "fingerprint"])

    # 5. Log Records (obs_log_records)
    op.create_table(
        "obs_log_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("event_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("obs_event.id", ondelete="SET NULL"), nullable=True),
        sa.Column("timestamp", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("severity", sa.String(20), server_default="INFO", nullable=False),
        sa.Column("service_name", sa.String(100), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("correlation_id", sa.String(255), nullable=True),
        sa.Column("trace_id", sa.String(255), nullable=True),
        sa.Column("span_id", sa.String(255), nullable=True),
        sa.Column("runtime_id", sa.String(100), nullable=True),
        sa.Column("job_id", sa.String(100), nullable=True),
        sa.Column("activity_id", sa.String(100), nullable=True),
        sa.Column("context_data", postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'{}'::jsonb"), nullable=False),
    )
    op.create_index("ix_obs_logs_tenant_time", "obs_log_records", ["tenant_id", "timestamp"])
    op.create_index("ix_obs_logs_correlation", "obs_log_records", ["correlation_id"])

    # 6. Trace Spans (obs_trace_spans)
    op.create_table(
        "obs_trace_spans",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("trace_id", sa.String(255), nullable=False),
        sa.Column("span_id", sa.String(255), nullable=False),
        sa.Column("parent_span_id", sa.String(255), nullable=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("service_name", sa.String(100), nullable=False),
        sa.Column("span_kind", sa.String(50), server_default="INTERNAL", nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("duration_ms", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(20), server_default="OK", nullable=False),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("runtime_id", sa.String(100), nullable=True),
        sa.Column("attributes", postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'{}'::jsonb"), nullable=False),
    )
    op.create_index("ix_obs_trace_spans_trace", "obs_trace_spans", ["tenant_id", "trace_id"])

    # 7. Retention Policies (obs_retention_policies)
    op.create_table(
        "obs_retention_policies",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("category", sa.String(50), server_default="ALL", nullable=False),
        sa.Column("environment", sa.String(50), server_default="ALL", nullable=False),
        sa.Column("hot_retention_days", sa.Integer(), server_default="30", nullable=False),
        sa.Column("warm_retention_days", sa.Integer(), server_default="90", nullable=False),
        sa.Column("cold_archive_days", sa.Integer(), server_default="365", nullable=False),
        sa.Column("legal_hold", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("compliance_standard", sa.String(100), server_default="SOC2_TYPE_II", nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    # 8. Archive Records (obs_archive_records)
    op.create_table(
        "obs_archive_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("dataset", sa.String(50), nullable=False),
        sa.Column("partition_range", sa.String(100), nullable=False),
        sa.Column("record_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("storage_tier", sa.String(50), server_default="COLD", nullable=False),
        sa.Column("storage_uri", sa.String(500), nullable=False),
        sa.Column("checksum", sa.String(100), nullable=False),
        sa.Column("legal_hold", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("retention_until", sa.DateTime(timezone=True), nullable=False),
        sa.Column("status", sa.String(50), server_default="COMPLETED", nullable=False),
        sa.Column("archived_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    # 9. Immutable Audit Records (audit_immutable_records)
    op.create_table(
        "audit_immutable_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("event_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("actor_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("actor_email", sa.String(255), nullable=False),
        sa.Column("actor_role", sa.String(100), nullable=False),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("target_type", sa.String(100), nullable=False),
        sa.Column("target_id", sa.String(255), nullable=False),
        sa.Column("target_name", sa.String(255), nullable=True),
        sa.Column("decision", sa.String(50), server_default="PERMITTED", nullable=False),
        sa.Column("before_state_hash", sa.String(64), nullable=True),
        sa.Column("after_state_hash", sa.String(64), nullable=True),
        sa.Column("integrity_hash", sa.String(64), nullable=False),
        sa.Column("details", postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'{}'::jsonb"), nullable=False),
        sa.Column("ip_address", sa.String(100), server_default="127.0.0.1", nullable=False),
        sa.Column("occurred_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_audit_imm_tenant_time", "audit_immutable_records", ["tenant_id", "occurred_at"])


def downgrade() -> None:
    op.drop_table("audit_immutable_records")
    op.drop_table("obs_archive_records")
    op.drop_table("obs_retention_policies")
    op.drop_table("obs_trace_spans")
    op.drop_table("obs_log_records")
    op.drop_table("obs_error_records")
    op.drop_table("obs_runtime_placements")
    op.drop_table("obs_runtime_instances")
    op.drop_table("obs_event")
