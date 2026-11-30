"""ArchitectIQ V4.5 — Unified Telemetry SDK & Event Instrumentation Layer.

Provides canonical event emission, OpenTelemetry-compatible tracing and logs,
runtime machine/container telemetry, error fingerprinting, PII/secret redaction,
and cryptographically signed tamper-evident audit logging across all Studios.
"""
from __future__ import annotations

import hashlib
import json
import re
from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy.orm import Session

from observability_models import (
    AuditImmutableRecord,
    ObsArchiveRecord,
    ObsErrorRecord,
    ObsEvent,
    ObsLogRecord,
    ObsRetentionPolicy,
    ObsRuntimeInstance,
    ObsRuntimePlacement,
    ObsTraceSpan,
)


class TelemetryRedactor:
    """Sanitizes sensitive data, secrets, tokens, and PII before telemetry persistence."""

    SENSITIVE_KEYS = {
        "password", "secret", "token", "authorization", "bearer", "api_key",
        "apikey", "access_token", "private_key", "client_secret", "credit_card", "ssn",
    }

    EMAIL_PATTERN = re.compile(r"([a-zA-Z0-9_.+-]+)@([a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)")

    @classmethod
    def redact(cls, data: Any) -> Any:
        if isinstance(data, dict):
            clean: dict[str, Any] = {}
            for k, v in data.items():
                if any(s in k.lower() for s in cls.SENSITIVE_KEYS):
                    clean[k] = "[REDACTED_SECRET]"
                else:
                    clean[k] = cls.redact(v)
            return clean
        elif isinstance(data, list):
            return [cls.redact(item) for item in data]
        elif isinstance(data, str):
            # Mask potential tokens or keys
            if len(data) > 60 and ("ey" in data or "sk_" in data or "ghp_" in data):
                return "[REDACTED_TOKEN]"
            return data
        return data


class TelemetrySDK:
    """Unified Telemetry SDK for ArchitectIQ."""

    SCHEMA_VERSION = "1.0"

    @classmethod
    def emit_event(
        cls,
        db: Session,
        tenant_id: UUID,
        event_type: str,
        category: str,
        severity: str = "INFO",
        outcome: str = "SUCCESS",
        project_id: UUID | None = None,
        folder_id: UUID | None = None,
        environment_id: UUID | None = None,
        studio: str | None = None,
        correlation_id: str | None = None,
        trace_id: str | None = None,
        span_id: str | None = None,
        actor_id: UUID | None = None,
        actor_email: str | None = None,
        resource_type: str | None = None,
        resource_id: str | None = None,
        summary: str | None = None,
        details: dict[str, Any] | None = None,
        classification: str = "INTERNAL",
    ) -> ObsEvent:
        """Emits a canonical platform event conforming to the V4.5 contract."""
        evt_number = int(datetime.now(UTC).timestamp() * 1000) % 1000000
        event_id = f"EVT-{evt_number:06d}"
        clean_details = TelemetryRedactor.redact(details or {})

        event = ObsEvent(
            event_id=event_id,
            event_type=event_type,
            category=category.upper(),
            event_time=datetime.now(UTC),
            tenant_id=tenant_id,
            project_id=project_id,
            folder_id=folder_id,
            environment_id=environment_id,
            studio=studio.upper() if studio else None,
            severity=severity.upper(),
            outcome=outcome.upper(),
            correlation_id=correlation_id or f"corr-{uuid4().hex[:12]}",
            trace_id=trace_id or uuid4().hex,
            span_id=span_id or uuid4().hex[:16],
            actor_id=actor_id,
            actor_email=actor_email or "system@architectiq.io",
            resource_type=resource_type,
            resource_id=str(resource_id) if resource_id else None,
            summary=summary or f"{event_type} occurred ({outcome})",
            details=clean_details,
            classification=classification,
            schema_version=cls.SCHEMA_VERSION,
        )
        db.add(event)
        db.flush()
        return event

    @classmethod
    def record_error(
        cls,
        db: Session,
        tenant_id: UUID,
        error_code: str,
        message: str,
        category: str = "APPLICATION_LOGIC",
        stack_trace: str | None = None,
        root_cause: str | None = None,
        job_id: UUID | None = None,
        attempt_id: UUID | None = None,
        runtime_id: str | None = None,
        retryable: bool = True,
        correlation_id: str | None = None,
    ) -> ObsErrorRecord:
        """Records a structured, fingerprinted error and emits a correlated error event."""
        fp_source = f"{error_code}:{root_cause or message[:100]}"
        fingerprint = hashlib.sha256(fp_source.encode("utf-8")).hexdigest()[:32]

        # Correlated event
        event = cls.emit_event(
            db=db,
            tenant_id=tenant_id,
            event_type=f"error.{error_code.lower()}",
            category="ERROR",
            severity="ERROR",
            outcome="FAILURE",
            correlation_id=correlation_id,
            resource_type="ERROR",
            resource_id=error_code,
            summary=f"Error {error_code}: {message[:120]}",
            details={
                "error_code": error_code,
                "category": category,
                "fingerprint": fingerprint,
                "runtime_id": runtime_id,
                "retryable": retryable,
            },
        )

        error_rec = ObsErrorRecord(
            tenant_id=tenant_id,
            event_id=event.id,
            job_id=job_id,
            attempt_id=attempt_id,
            runtime_id=runtime_id,
            error_code=error_code,
            category=category,
            fingerprint=fingerprint,
            message=message,
            stack_trace=stack_trace,
            root_cause=root_cause or message,
            retryable=retryable,
            status="OPEN",
            occurred_at=datetime.now(UTC),
        )
        db.add(error_rec)
        db.flush()
        return error_rec

    @classmethod
    def record_log(
        cls,
        db: Session,
        tenant_id: UUID,
        service_name: str,
        message: str,
        severity: str = "INFO",
        correlation_id: str | None = None,
        trace_id: str | None = None,
        span_id: str | None = None,
        runtime_id: str | None = None,
        job_id: str | None = None,
        activity_id: str | None = None,
        context_data: dict[str, Any] | None = None,
    ) -> ObsLogRecord:
        """Writes a structured log record indexed for correlation and trace discovery."""
        clean_context = TelemetryRedactor.redact(context_data or {})
        log_rec = ObsLogRecord(
            tenant_id=tenant_id,
            severity=severity.upper(),
            service_name=service_name,
            message=message,
            correlation_id=correlation_id,
            trace_id=trace_id,
            span_id=span_id,
            runtime_id=runtime_id,
            job_id=job_id,
            activity_id=activity_id,
            context_data=clean_context,
            timestamp=datetime.now(UTC),
        )
        db.add(log_rec)
        db.flush()
        return log_rec

    @classmethod
    def record_span(
        cls,
        db: Session,
        tenant_id: UUID,
        trace_id: str,
        span_id: str,
        name: str,
        service_name: str,
        started_at: datetime,
        completed_at: datetime,
        parent_span_id: str | None = None,
        span_kind: str = "INTERNAL",
        status: str = "OK",
        error_message: str | None = None,
        runtime_id: str | None = None,
        attributes: dict[str, Any] | None = None,
    ) -> ObsTraceSpan:
        """Records an OpenTelemetry-compatible trace span for waterfall visualization."""
        duration_ms = max(1, int((completed_at - started_at).total_seconds() * 1000))
        span = ObsTraceSpan(
            tenant_id=tenant_id,
            trace_id=trace_id,
            span_id=span_id,
            parent_span_id=parent_span_id,
            name=name,
            service_name=service_name,
            span_kind=span_kind,
            started_at=started_at,
            completed_at=completed_at,
            duration_ms=duration_ms,
            status=status.upper(),
            error_message=error_message,
            runtime_id=runtime_id,
            attributes=TelemetryRedactor.redact(attributes or {}),
        )
        db.add(span)
        db.flush()
        return span

    @classmethod
    def register_or_heartbeat_runtime(
        cls,
        db: Session,
        tenant_id: UUID,
        runtime_id: str,
        runtime_type: str = "KUBERNETES_WORKER",
        hostname: str | None = None,
        cluster: str | None = None,
        namespace: str | None = None,
        pod_uid: str | None = None,
        available_slots: int = 10,
        running_jobs: int = 0,
        cpu_percent: float = 0.0,
        memory_bytes: int = 0,
        status: str = "HEALTHY",
    ) -> ObsRuntimeInstance:
        """Registers a worker/pod/host or updates its real-time capacity and heartbeat."""
        from sqlalchemy import select
        inst = db.scalar(select(ObsRuntimeInstance).where(
            ObsRuntimeInstance.tenant_id == tenant_id,
            ObsRuntimeInstance.runtime_id == runtime_id
        ))
        if not inst:
            inst = ObsRuntimeInstance(
                tenant_id=tenant_id,
                runtime_id=runtime_id,
                runtime_type=runtime_type,
                hostname=hostname or runtime_id,
                cluster=cluster or "prod-cluster-01",
                namespace=namespace or "architectiq",
                pod_uid=pod_uid,
                available_slots=available_slots,
                running_jobs=running_jobs,
                cpu_percent=cpu_percent,
                memory_bytes=memory_bytes,
                status=status,
                last_heartbeat=datetime.now(UTC),
            )
            db.add(inst)
        else:
            inst.status = status
            inst.available_slots = available_slots
            inst.running_jobs = running_jobs
            inst.cpu_percent = cpu_percent
            inst.memory_bytes = memory_bytes
            inst.last_heartbeat = datetime.now(UTC)

        db.flush()
        return inst

    @classmethod
    def record_placement(
        cls,
        db: Session,
        tenant_id: UUID,
        runtime_id: str,
        job_id: UUID | None = None,
        attempt_id: UUID | None = None,
        activity_id: str | None = None,
        activity_name: str | None = None,
        status: str = "ASSIGNED",
    ) -> ObsRuntimePlacement:
        """Records the assignment of a job or activity to a specific worker machine/pod."""
        placement = ObsRuntimePlacement(
            tenant_id=tenant_id,
            job_id=job_id,
            attempt_id=attempt_id,
            activity_id=activity_id,
            activity_name=activity_name,
            runtime_id=runtime_id,
            status=status,
            assigned_at=datetime.now(UTC),
        )
        db.add(placement)
        db.flush()
        return placement

    @classmethod
    def record_audit(
        cls,
        db: Session,
        tenant_id: UUID,
        action: str,
        target_type: str,
        target_id: str,
        actor_email: str,
        actor_role: str,
        target_name: str | None = None,
        decision: str = "PERMITTED",
        before_state: dict[str, Any] | None = None,
        after_state: dict[str, Any] | None = None,
        details: dict[str, Any] | None = None,
        ip_address: str = "127.0.0.1",
    ) -> AuditImmutableRecord:
        """Emits a cryptographically signed, tamper-evident audit record."""
        now_dt = datetime.now(UTC)
        timestamp_iso = now_dt.isoformat()

        before_hash = hashlib.sha256(json.dumps(before_state or {}, sort_keys=True).encode()).hexdigest() if before_state else None
        after_hash = hashlib.sha256(json.dumps(after_state or {}, sort_keys=True).encode()).hexdigest() if after_state else None
        integrity_hash = AuditImmutableRecord.generate_integrity_hash(
            tenant_id=str(tenant_id),
            action=action,
            target_id=target_id,
            actor_email=actor_email,
            timestamp_iso=timestamp_iso,
        )

        clean_details = TelemetryRedactor.redact(details or {})
        rec = AuditImmutableRecord(
            tenant_id=tenant_id,
            actor_email=actor_email,
            actor_role=actor_role,
            action=action,
            target_type=target_type,
            target_id=target_id,
            target_name=target_name,
            decision=decision,
            before_state_hash=before_hash,
            after_state_hash=after_hash,
            integrity_hash=integrity_hash,
            details=clean_details,
            ip_address=ip_address,
            occurred_at=now_dt,
        )
        db.add(rec)
        db.flush()
        return rec
