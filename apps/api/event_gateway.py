"""ArchitectIQ V4.4 — Shared Event Gateway & Trigger Evaluator.

Handles secure event ingestion, webhook HMAC signature verification,
normalization, condition filtering, deduplication, and job dispatch.
"""
from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from trigger_adapters import TriggerSourceRegistry, WebhookTriggerAdapter
from trigger_models import (
    DeadLetterEvent,
    TriggerCondition,
    TriggerDefinition,
    TriggerEvent,
    TriggerSource,
)
from job_orchestrator import JobOrchestrator


def utc_now() -> datetime:
    return datetime.now(UTC)


class EventGateway:
    """Shared event ingestion gateway for webhooks, queues, and streaming events."""

    @classmethod
    def ingest_and_evaluate(
        cls,
        db: Session,
        tenant_id: UUID,
        source_system: str,
        event_type: str,
        payload: dict[str, Any],
        headers: dict[str, Any] | None = None,
        idempotency_key: str | None = None,
        correlation_id: str | None = None,
        webhook_slug: str | None = None,
        raw_body_bytes: bytes | None = None,
    ) -> dict[str, Any]:
        """Ingests, authenticates, normalizes, evaluates, and dispatches incoming events."""
        headers = headers or {}
        cid = correlation_id or f"evt-{uuid.uuid4().hex[:12]}"

        # 1. Deduplication check via idempotency_key
        if idempotency_key:
            recent_threshold = utc_now() - timedelta(hours=24)
            existing_event = db.scalars(
                select(TriggerEvent).where(
                    TriggerEvent.tenant_id == tenant_id,
                    TriggerEvent.idempotency_key == idempotency_key,
                    TriggerEvent.received_at >= recent_threshold,
                )
            ).first()
            if existing_event:
                return {
                    "event_id": str(existing_event.id),
                    "status": "DUPLICATE_ACKNOWLEDGED",
                    "correlation_id": existing_event.correlation_id,
                    "matched_triggers_count": 0,
                    "dispatched_jobs": [],
                }

        # 2. Find target Trigger(s)
        triggers_query = select(TriggerDefinition).where(
            TriggerDefinition.tenant_id == tenant_id,
            TriggerDefinition.is_deleted == False,
        )

        target_trigger: TriggerDefinition | None = None
        if webhook_slug:
            # Match specific trigger by webhook_url_slug
            src = db.scalars(select(TriggerSource).where(TriggerSource.webhook_url_slug == webhook_slug)).first()
            if not src:
                raise HTTPException(status.HTTP_404_NOT_FOUND, f"No trigger found for webhook slug '{webhook_slug}'.")
            target_trigger = db.get(TriggerDefinition, src.trigger_id)
            if not target_trigger or target_trigger.is_deleted:
                raise HTTPException(status.HTTP_404_NOT_FOUND, "Target trigger is deleted or missing.")

            # Validate HMAC signature if configured
            if src.auth_type == "HMAC_SHA256" and src.webhook_secret:
                sig_header = headers.get("x-architectiq-signature") or headers.get("x-hub-signature-256")
                if not sig_header or not raw_body_bytes:
                    raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing webhook HMAC signature header.")
                adapter = TriggerSourceRegistry.get_adapter("WEBHOOK_API")
                if isinstance(adapter, WebhookTriggerAdapter):
                    if not adapter.verify_signature(src.webhook_secret, raw_body_bytes, sig_header):
                        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid HMAC-SHA256 signature.")

            candidate_triggers = [target_trigger]
        else:
            # Match triggers configured for this source/event_type
            triggers_query = triggers_query.where(TriggerDefinition.status == "ACTIVE")
            candidate_triggers = list(db.scalars(triggers_query).all())

        # 3. Create TriggerEvent record
        trig_event = TriggerEvent(
            tenant_id=tenant_id,
            trigger_id=target_trigger.id if target_trigger else None,
            source_system=source_system,
            event_type=event_type,
            idempotency_key=idempotency_key,
            correlation_id=cid,
            headers=headers,
            payload=payload,
            status="RECEIVED",
            received_at=utc_now(),
        )
        db.add(trig_event)
        db.flush()

        # 4. Evaluate candidates and dispatch jobs
        dispatched_jobs: list[str] = []
        matched_count = 0

        for trig in candidate_triggers:
            if trig.status != "ACTIVE":
                continue

            # Adapter normalization & condition evaluation
            adapter = TriggerSourceRegistry.get_adapter(trig.trigger_type)
            normalized = adapter.normalize_payload(payload, headers)

            # Evaluate conditions
            conditions = trig.conditions
            conditions_met = True

            if conditions:
                for cond in conditions:
                    if not cond.is_active:
                        continue
                    met = adapter.evaluate_condition(
                        condition_type=cond.condition_type,
                        field_path=cond.field_path,
                        operator=cond.operator,
                        expected_value=cond.expected_value,
                        event_data=normalized,
                    )
                    if cond.logical_operator == "AND" and not met:
                        conditions_met = False
                        break
                    elif cond.logical_operator == "OR" and met:
                        conditions_met = True
                        break

            if conditions_met:
                matched_count += 1
                try:
                    job = JobOrchestrator.admit_and_create_job(
                        db=db,
                        tenant_id=tenant_id,
                        project_id=trig.project_id,
                        trigger_id=trig.id,
                        inputs={
                            "trigger_name": trig.name,
                            "event_payload": payload,
                            "normalized_event": normalized,
                            "correlation_id": cid,
                        },
                        correlation_id=cid,
                    )
                    dispatched_jobs.append(str(job.id))
                except Exception as ex:
                    # Route to DLQ
                    dlq = DeadLetterEvent(
                        tenant_id=tenant_id,
                        trigger_id=trig.id,
                        event_id=trig_event.id,
                        reason=f"Failed to admit job for trigger '{trig.name}': {str(ex)}",
                        payload={"event": payload, "trigger_id": str(trig.id)},
                        status="PENDING",
                    )
                    db.add(dlq)
                    db.flush()

        trig_event.status = "DISPATCHED" if dispatched_jobs else ("FILTERED_OUT" if matched_count == 0 else "FAILED")
        db.flush()

        return {
            "event_id": str(trig_event.id),
            "status": trig_event.status,
            "correlation_id": cid,
            "matched_triggers_count": matched_count,
            "dispatched_jobs": dispatched_jobs,
        }
