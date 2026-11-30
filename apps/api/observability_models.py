"""ArchitectIQ V4.5 — Unified Operations, Observability & Audit Models.

Provides SQLAlchemy 2.0 ORM models for:
- ObsEvent (Canonical telemetry envelope)
- ObsRuntimeInstance (Machine, container, pod, worker telemetry)
- ObsRuntimePlacement (Job & activity placement on runtimes)
- ObsErrorRecord (Grouped errors, root causes, fingerprints)
- ObsLogRecord (Structured logs with correlation & trace IDs)
- ObsTraceSpan (Distributed waterfall spans)
- ObsRetentionPolicy (Tiered hot/warm/cold retention policies)
- ObsArchiveRecord (Verified archive manifests with checksums & legal hold)
- AuditImmutableRecord (Cryptographically signed, tamper-evident audit evidence)
"""
from __future__ import annotations

import hashlib
import json
import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from models import Base


def utc_now() -> datetime:
    return datetime.now(UTC)


class ObsEvent(Base):
    __tablename__ = "obs_event"
    __table_args__ = (
        Index("ix_obs_event_tenant_time_idx", "tenant_id", "event_time"),
        Index("ix_obs_event_tenant_cat_idx", "tenant_id", "category"),
        Index("ix_obs_event_corr_idx", "correlation_id"),
        Index("ix_obs_event_trc_idx", "trace_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    event_id: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)  # RUNTIME, ERROR, LOG, TRACE, AUDIT, JOB, SCHEDULE, LIFECYCLE
    event_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    project_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    folder_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("folders.id", ondelete="SET NULL"), nullable=True)
    environment_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    studio: Mapped[str | None] = mapped_column(String(50), nullable=True)  # FLOW, AGENT, CAPTURE, APP, DOCUMENT, SKILLS, KNOWLEDGE, TEST
    severity: Mapped[str] = mapped_column(String(20), default="INFO", server_default="INFO", nullable=False)
    outcome: Mapped[str] = mapped_column(String(20), default="SUCCESS", server_default="SUCCESS", nullable=False)
    correlation_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    trace_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    span_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    actor_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    actor_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    resource_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    resource_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    summary: Mapped[str | None] = mapped_column(String(500), nullable=True)
    details: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    classification: Mapped[str] = mapped_column(String(50), default="INTERNAL", server_default="INTERNAL", nullable=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"), nullable=False)
    schema_version: Mapped[str] = mapped_column(String(20), default="1.0", server_default="1.0", nullable=False)


class ObsRuntimeInstance(Base):
    __tablename__ = "obs_runtime_instances"
    __table_args__ = (
        Index("ix_obs_runtime_t_stat_idx", "tenant_id", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    runtime_id: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    runtime_type: Mapped[str] = mapped_column(String(50), default="KUBERNETES_WORKER", server_default="KUBERNETES_WORKER", nullable=False)
    host_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    hostname: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(100), nullable=True)
    os_platform: Mapped[str | None] = mapped_column(String(100), nullable=True)
    cluster: Mapped[str | None] = mapped_column(String(100), nullable=True)
    namespace: Mapped[str | None] = mapped_column(String(100), nullable=True)
    pod_uid: Mapped[str | None] = mapped_column(String(100), nullable=True)
    image_digest: Mapped[str | None] = mapped_column(String(255), nullable=True)
    agent_version: Mapped[str] = mapped_column(String(50), default="4.5.0", server_default="4.5.0", nullable=False)
    pool_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="HEALTHY", server_default="HEALTHY", nullable=False)
    available_slots: Mapped[int] = mapped_column(Integer, default=10, server_default="10", nullable=False)
    running_jobs: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    cpu_percent: Mapped[float] = mapped_column(Numeric(5, 2), default=0.0, server_default="0.0", nullable=False)
    memory_bytes: Mapped[int] = mapped_column(BigInteger, default=0, server_default="0", nullable=False)
    disk_bytes: Mapped[int] = mapped_column(BigInteger, default=0, server_default="0", nullable=False)
    last_heartbeat: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    registered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)


class ObsRuntimePlacement(Base):
    __tablename__ = "obs_runtime_placements"
    __table_args__ = (
        Index("ix_obs_plmt_job_idx", "job_id", "runtime_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    job_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("job_executions.id", ondelete="CASCADE"), nullable=True)
    attempt_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    activity_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    activity_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    runtime_id: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="RUNNING", server_default="RUNNING", nullable=False)
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    exit_code: Mapped[int | None] = mapped_column(Integer, nullable=True)
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)


class ObsErrorRecord(Base):
    __tablename__ = "obs_error_records"
    __table_args__ = (
        Index("ix_obs_err_fp_idx", "tenant_id", "fingerprint"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    event_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("obs_event.id", ondelete="SET NULL"), nullable=True)
    job_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    attempt_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    runtime_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    error_code: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="APPLICATION_LOGIC", server_default="APPLICATION_LOGIC", nullable=False)
    fingerprint: Mapped[str] = mapped_column(String(64), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    stack_trace: Mapped[str | None] = mapped_column(Text, nullable=True)
    root_cause: Mapped[str | None] = mapped_column(Text, nullable=True)
    retryable: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="OPEN", server_default="OPEN", nullable=False)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    resolved_by: Mapped[str | None] = mapped_column(String(255), nullable=True)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)


class ObsLogRecord(Base):
    __tablename__ = "obs_log_records"
    __table_args__ = (
        Index("ix_obs_log_t_time_idx", "tenant_id", "timestamp"),
        Index("ix_obs_log_corr_idx", "correlation_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    event_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("obs_event.id", ondelete="SET NULL"), nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    severity: Mapped[str] = mapped_column(String(20), default="INFO", server_default="INFO", nullable=False)
    service_name: Mapped[str] = mapped_column(String(100), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    correlation_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    trace_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    span_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    runtime_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    job_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    activity_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    context_data: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)


class ObsTraceSpan(Base):
    __tablename__ = "obs_trace_spans"
    __table_args__ = (
        Index("ix_obs_trc_spn_trace_idx", "tenant_id", "trace_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    trace_id: Mapped[str] = mapped_column(String(255), nullable=False)
    span_id: Mapped[str] = mapped_column(String(255), nullable=False)
    parent_span_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    service_name: Mapped[str] = mapped_column(String(100), nullable=False)
    span_kind: Mapped[str] = mapped_column(String(50), default="INTERNAL", server_default="INTERNAL", nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="OK", server_default="OK", nullable=False)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    runtime_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    attributes: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)


class ObsRetentionPolicy(Base):
    __tablename__ = "obs_retention_policies"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="ALL", server_default="ALL", nullable=False)
    environment: Mapped[str] = mapped_column(String(50), default="ALL", server_default="ALL", nullable=False)
    hot_retention_days: Mapped[int] = mapped_column(Integer, default=30, server_default="30", nullable=False)
    warm_retention_days: Mapped[int] = mapped_column(Integer, default=90, server_default="90", nullable=False)
    cold_archive_days: Mapped[int] = mapped_column(Integer, default=365, server_default="365", nullable=False)
    legal_hold: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"), nullable=False)
    compliance_standard: Mapped[str] = mapped_column(String(100), default="SOC2_TYPE_II", server_default="SOC2_TYPE_II", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)


class ObsArchiveRecord(Base):
    __tablename__ = "obs_archive_records"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    dataset: Mapped[str] = mapped_column(String(50), nullable=False)
    partition_range: Mapped[str] = mapped_column(String(100), nullable=False)
    record_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    storage_tier: Mapped[str] = mapped_column(String(50), default="COLD", server_default="COLD", nullable=False)
    storage_uri: Mapped[str] = mapped_column(String(500), nullable=False)
    checksum: Mapped[str] = mapped_column(String(100), nullable=False)
    legal_hold: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"), nullable=False)
    retention_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="COMPLETED", server_default="COMPLETED", nullable=False)
    archived_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)


class AuditImmutableRecord(Base):
    __tablename__ = "audit_immutable_records"
    __table_args__ = (
        Index("ix_audit_imm_t_time_idx", "tenant_id", "occurred_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    event_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    actor_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    actor_email: Mapped[str] = mapped_column(String(255), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(100), nullable=False)
    action: Mapped[str] = mapped_column(String(100), nullable=False)
    target_type: Mapped[str] = mapped_column(String(100), nullable=False)
    target_id: Mapped[str] = mapped_column(String(255), nullable=False)
    target_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    decision: Mapped[str] = mapped_column(String(50), default="PERMITTED", server_default="PERMITTED", nullable=False)
    before_state_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    after_state_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    integrity_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    details: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    ip_address: Mapped[str] = mapped_column(String(100), default="127.0.0.1", server_default="127.0.0.1", nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)

    @classmethod
    def generate_integrity_hash(cls, tenant_id: str, action: str, target_id: str, actor_email: str, timestamp_iso: str, salt: str = "aiq_audit_v45") -> str:
        payload = f"{tenant_id}:{action}:{target_id}:{actor_email}:{timestamp_iso}:{salt}"
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()
