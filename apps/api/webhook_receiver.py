"""ArchitectIQ V4.4 — External Webhook Ingestion Endpoint.

Receives public incoming webhook calls for triggers, verifies signatures,
and routes them through the central Event Gateway.
"""
from __future__ import annotations

import json
from uuid import UUID
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session

from database import get_admin_db as get_db
from event_gateway import EventGateway
from trigger_models import TriggerDefinition, TriggerSource

webhook_router = APIRouter(prefix="/api/v1/webhooks", tags=["Webhook Ingestion"])


@webhook_router.post("/{webhook_slug}")
async def receive_webhook(
    webhook_slug: str,
    request: Request,
    db: Session = Depends(get_db),
):
    """Public webhook ingress endpoint that verifies and routes external callbacks."""
    raw_bytes = await request.body()
    try:
        payload = json.loads(raw_bytes.decode("utf-8")) if raw_bytes else {}
    except Exception:
        payload = {"raw_text": raw_bytes.decode("utf-8", errors="ignore")}

    headers = dict(request.headers)

    # Lookup trigger by slug to determine tenant
    src = db.query(TriggerSource).filter(TriggerSource.webhook_url_slug == webhook_slug).first()
    if not src:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"No trigger registered for slug '{webhook_slug}'.")

    trigger = db.get(TriggerDefinition, src.trigger_id)
    if not trigger or trigger.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Associated trigger is deleted or missing.")

    result = EventGateway.ingest_and_evaluate(
        db=db,
        tenant_id=trigger.tenant_id,
        source_system="WEBHOOK_EXTERNAL",
        event_type="HTTP_POST",
        payload=payload,
        headers=headers,
        idempotency_key=headers.get("x-idempotency-key") or headers.get("idempotency-key"),
        webhook_slug=webhook_slug,
        raw_body_bytes=raw_bytes,
    )
    db.commit()
    return result
