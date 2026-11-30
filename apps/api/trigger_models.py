"""ArchitectIQ V4.4 — Enterprise Trigger, Job & Scheduling Data Models.

Defines the core persistence models for the Enterprise Trigger, Job,
Scheduling, Runtime, and Dead-Letter-Queue orchestration framework.
"""
from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from models import Base


def utc_now() -> datetime:
    return datetime.now(UTC)


class TriggerDefinition(Base):
    __tablename__ = "trigger_definitions"
    __table_args__ = (
        Index("ix_triggers_tenant_project", "tenant_id", "project_id"),
        Index("ix_triggers_folder", "folder_id"),
        Index("ix_triggers_status", "status"),
        Index("ix_triggers_type", "trigger_type"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    project_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("projects.id", ondelete="RESTRICT"), nullable=False)
    folder_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("folders.id", ondelete="SET NULL"), nullable=True)

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    trigger_type: Mapped[str] = mapped_column(
        String(50),
        default="TIME_SCHEDULE",
        server_default="TIME_SCHEDULE",
        nullable=False,
    )  # TIME_SCHEDULE, WEBHOOK_API, QUEUE_MESSAGE, FILE_STORAGE, DATABASE_CDC, ITSM_EVENT, WORKFLOW_AGENT, COMPOSITE
    status: Mapped[str] = mapped_column(
        String(50),
        default="ACTIVE",
        server_default="ACTIVE",
        nullable=False,
    )  # ACTIVE, DISABLED, PAUSED, ARCHIVED, QUARANTINED
    health_status: Mapped[str] = mapped_column(
        String(50),
        default="HEALTHY",
        server_default="HEALTHY",
        nullable=False,
    )  # HEALTHY, DEGRADED, ERROR, QUARANTINED
    version: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"), nullable=False)

    target_type: Mapped[str] = mapped_column(
        String(50),
        default="FLOW",
        server_default="FLOW",
        nullable=False,
    )  # FLOW, AGENT, PROCESS, RUNBOOK
    target_id: Mapped[uuid.UUID] = mapped_column(nullable=False)
    target_version: Mapped[str] = mapped_column(String(50), default="LATEST", server_default="LATEST", nullable=False)
    entry_point: Mapped[str | None] = mapped_column(String(100), nullable=True)
    environment_name: Mapped[str] = mapped_column(String(50), default="DEV", server_default="DEV", nullable=False)

    concurrency_policy: Mapped[str] = mapped_column(
        String(50),
        default="ALLOW_PARALLEL",
        server_default="ALLOW_PARALLEL",
        nullable=False,
    )  # ALLOW_PARALLEL, QUEUE_OVERFLOW, COALESCE, REJECT
    max_parallel_jobs: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"), nullable=False)
    retry_policy: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        default=lambda: {"max_attempts": 3, "backoff_seconds": 5, "multiplier": 2.0},
        server_default=text("'{\"max_attempts\": 3, \"backoff_seconds\": 5, \"multiplier\": 2.0}'::jsonb"),
        nullable=False,
    )
    timeout_seconds: Mapped[int] = mapped_column(Integer, default=3600, server_default=text("3600"), nullable=False)

    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"), nullable=False)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)

    # Relationships
    revisions = relationship("TriggerRevision", back_populates="trigger", cascade="all, delete-orphan", order_by="desc(TriggerRevision.version)")
    source = relationship("TriggerSource", back_populates="trigger", uselist=False, cascade="all, delete-orphan")
    conditions = relationship("TriggerCondition", back_populates="trigger", cascade="all, delete-orphan")
    schedule = relationship("TriggerSchedule", back_populates="trigger", uselist=False, cascade="all, delete-orphan")
    jobs = relationship("JobExecution", back_populates="trigger")


class TriggerRevision(Base):
    __tablename__ = "trigger_revisions"
    __table_args__ = (
        UniqueConstraint("trigger_id", "version", name="uq_trigger_revision_version"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    trigger_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="CASCADE"), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    configuration_json: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    change_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)

    trigger = relationship("TriggerDefinition", back_populates="revisions")


class TriggerSource(Base):
    __tablename__ = "trigger_sources"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    trigger_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="CASCADE"), nullable=False, unique=True)
    source_system: Mapped[str] = mapped_column(String(100), nullable=False)  # WEBHOOK, TIME, QUEUE, FILE, DATABASE, ITSM, KAFKA
    connector_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)  # HTTP_POST, CRON_TICK, QUEUE_ARRIVAL, RECORD_MUTATION
    subscription_config: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    auth_type: Mapped[str] = mapped_column(String(50), default="NONE", server_default="NONE", nullable=False)  # NONE, HMAC_SHA256, BEARER_TOKEN, API_KEY
    auth_secret_ref: Mapped[str | None] = mapped_column(String(255), nullable=True)
    webhook_secret: Mapped[str | None] = mapped_column(String(255), nullable=True)
    webhook_url_slug: Mapped[str | None] = mapped_column(String(255), nullable=True, unique=True)
    polling_interval_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)

    trigger = relationship("TriggerDefinition", back_populates="source")


class TriggerCondition(Base):
    __tablename__ = "trigger_conditions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    trigger_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="CASCADE"), nullable=False)
    condition_type: Mapped[str] = mapped_column(String(50), default="FIELD_MATCH", server_default="FIELD_MATCH", nullable=False)  # JSONPATH, FIELD_MATCH, THRESHOLD
    field_path: Mapped[str] = mapped_column(String(255), nullable=False)  # e.g. "$.amount", "headers.event_type"
    operator: Mapped[str] = mapped_column(String(50), default="EQUALS", server_default="EQUALS", nullable=False)  # EQUALS, NOT_EQUALS, GT, LT, CONTAINS, REGEX, EXISTS
    expected_value: Mapped[str] = mapped_column(String(255), nullable=False)
    logical_operator: Mapped[str] = mapped_column(String(10), default="AND", server_default="AND", nullable=False)  # AND, OR
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"), nullable=False)

    trigger = relationship("TriggerDefinition", back_populates="conditions")


class TriggerSchedule(Base):
    __tablename__ = "trigger_schedules"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    trigger_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="CASCADE"), nullable=False, unique=True)
    schedule_type: Mapped[str] = mapped_column(String(50), default="CRON", server_default="CRON", nullable=False)  # ONE_TIME, INTERVAL, CRON, BUSINESS_CALENDAR
    cron_expression: Mapped[str | None] = mapped_column(String(100), nullable=True)
    interval_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    timezone: Mapped[str] = mapped_column(String(50), default="America/Denver", server_default="America/Denver", nullable=False)
    start_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    end_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    misfire_policy: Mapped[str] = mapped_column(String(50), default="SKIP", server_default="SKIP", nullable=False)  # SKIP, FIRE_ONCE, CATCH_UP
    overlap_policy: Mapped[str] = mapped_column(String(50), default="SKIP", server_default="SKIP", nullable=False)  # ALLOW, QUEUE, SKIP, COALESCE, REJECT
    business_calendar_rules: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    blackout_windows: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, default=list, server_default=text("'[]'::jsonb"), nullable=False)
    next_run_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_run_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    trigger = relationship("TriggerDefinition", back_populates="schedule")


class TriggerEvent(Base):
    __tablename__ = "trigger_events"
    __table_args__ = (
        Index("ix_trigger_events_tenant_time", "tenant_id", "received_at"),
        Index("ix_trigger_events_idempotency", "tenant_id", "idempotency_key"),
        Index("ix_trigger_events_correlation", "correlation_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    trigger_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="SET NULL"), nullable=True)
    source_system: Mapped[str] = mapped_column(String(100), nullable=False)
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    idempotency_key: Mapped[str | None] = mapped_column(String(255), nullable=True)
    correlation_id: Mapped[str] = mapped_column(String(255), nullable=False)
    headers: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="RECEIVED", server_default="RECEIVED", nullable=False)  # RECEIVED, VALIDATED, FILTERED_OUT, DISPATCHED, FAILED, QUARANTINED
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)


class JobDefinition(Base):
    __tablename__ = "job_definitions"
    __table_args__ = (
        Index("ix_job_definitions_tenant_proj", "tenant_id", "project_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    project_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("projects.id", ondelete="RESTRICT"), nullable=False)
    trigger_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    target_type: Mapped[str] = mapped_column(String(50), nullable=False)
    target_id: Mapped[uuid.UUID] = mapped_column(nullable=False)
    target_version: Mapped[str] = mapped_column(String(50), default="LATEST", server_default="LATEST", nullable=False)
    entry_point: Mapped[str | None] = mapped_column(String(100), nullable=True)
    runtime_pool_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("runtime_pools.id", ondelete="SET NULL"), nullable=True)
    priority: Mapped[int] = mapped_column(Integer, default=50, server_default=text("50"), nullable=False)
    timeout_seconds: Mapped[int] = mapped_column(Integer, default=3600, server_default=text("3600"), nullable=False)
    max_retries: Mapped[int] = mapped_column(Integer, default=3, server_default=text("3"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)

    executions = relationship("JobExecution", back_populates="job_definition")


class JobExecution(Base):
    __tablename__ = "job_executions"
    __table_args__ = (
        Index("ix_job_executions_tenant_status", "tenant_id", "status"),
        Index("ix_job_executions_project", "project_id"),
        Index("ix_job_executions_trigger", "trigger_id"),
        Index("ix_job_executions_correlation", "correlation_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    project_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("projects.id", ondelete="RESTRICT"), nullable=False)
    trigger_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="SET NULL"), nullable=True)
    job_definition_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("job_definitions.id", ondelete="SET NULL"), nullable=True)

    correlation_id: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(
        String(50),
        default="CREATED",
        server_default="CREATED",
        nullable=False,
    )  # CREATED, VALIDATING, QUEUED, WAITING_FOR_CAPACITY, RUNNING, WAITING_FOR_EVENT, RETRYING, SUCCEEDED, FAILED, TIMED_OUT, CANCELLED, TERMINATED
    priority: Mapped[int] = mapped_column(Integer, default=50, server_default=text("50"), nullable=False)
    inputs: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    outputs: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)

    worker_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    runtime_pool_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("runtime_pools.id", ondelete="SET NULL"), nullable=True)

    queued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    retry_count: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"), nullable=False)

    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    stack_trace: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)

    trigger = relationship("TriggerDefinition", back_populates="jobs")
    job_definition = relationship("JobDefinition", back_populates="executions")
    attempts = relationship("JobAttempt", back_populates="job_execution", cascade="all, delete-orphan", order_by="JobAttempt.attempt_number")


class JobAttempt(Base):
    __tablename__ = "job_attempts"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    job_execution_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_executions.id", ondelete="CASCADE"), nullable=False)
    attempt_number: Mapped[int] = mapped_column(Integer, nullable=False)
    worker_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    job_execution = relationship("JobExecution", back_populates="attempts")


class DeadLetterEvent(Base):
    __tablename__ = "dead_letter_events"
    __table_args__ = (
        Index("ix_dlq_tenant_status", "tenant_id", "status"),
        Index("ix_dlq_trigger", "trigger_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    trigger_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="SET NULL"), nullable=True)
    event_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trigger_events.id", ondelete="SET NULL"), nullable=True)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    failure_count: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="PENDING", server_default="PENDING", nullable=False)  # PENDING, REPLAYED, DISCARDED
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
    last_attempt_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)


class TriggerAuditEvent(Base):
    __tablename__ = "trigger_audit_events"
    __table_args__ = (
        Index("ix_trigger_audit_tenant_time", "tenant_id", "created_at"),
        Index("ix_trigger_audit_trigger", "trigger_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False)
    trigger_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trigger_definitions.id", ondelete="SET NULL"), nullable=True)
    project_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False)
    actor_email: Mapped[str] = mapped_column(String(255), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(100), default="TENANT_ADMIN", server_default="TENANT_ADMIN", nullable=False)
    details: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False)
    outcome: Mapped[str] = mapped_column(String(50), default="SUCCESS", server_default="SUCCESS", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, server_default=func.now(), nullable=False)
