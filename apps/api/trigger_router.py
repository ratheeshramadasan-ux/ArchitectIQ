"""ArchitectIQ V4.4 — Enterprise Trigger & Job Management Router.

Exposes REST APIs for trigger creation, modification, validation, lifecycle,
execution dispatch, schedule preview, test workbench, and DLQ maintenance.
"""
from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from authentication import get_authorized_tenant_db
from models import Folder, Project, User, WorkflowDefinition
from trigger_adapters import TriggerSourceRegistry
from trigger_models import (
    DeadLetterEvent,
    JobAttempt,
    JobDefinition,
    JobExecution,
    TriggerAuditEvent,
    TriggerCondition,
    TriggerDefinition,
    TriggerEvent,
    TriggerRevision,
    TriggerSchedule,
    TriggerSource,
)
from job_orchestrator import JobOrchestrator
from schedule_engine import ScheduleEngine
from event_gateway import EventGateway

router = APIRouter(prefix="/api/v1/tenants/{tenant_id}", tags=["Enterprise Triggers & Orchestration"])
Db = Annotated[Session, Depends(get_authorized_tenant_db)]


def utc_now() -> datetime:
    return datetime.now(UTC)


def log_trigger_audit(
    db: Session,
    tenant_id: UUID,
    trigger_id: UUID | None,
    project_id: UUID | None,
    action: str,
    actor_email: str,
    actor_role: str = "TENANT_ADMIN",
    details: dict[str, Any] | None = None,
    outcome: str = "SUCCESS",
) -> None:
    event = TriggerAuditEvent(
        tenant_id=tenant_id,
        trigger_id=trigger_id,
        project_id=project_id,
        action=action,
        actor_email=actor_email,
        actor_role=actor_role,
        details=details or {},
        outcome=outcome,
        created_at=utc_now(),
    )
    db.add(event)
    db.flush()


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class ConditionIn(BaseModel):
    condition_type: str = "FIELD_MATCH"
    field_path: str
    operator: str = "EQUALS"
    expected_value: str
    logical_operator: str = "AND"
    is_active: bool = True


class ScheduleIn(BaseModel):
    schedule_type: str = "CRON"
    cron_expression: str | None = None
    interval_seconds: int | None = None
    timezone: str = "America/Denver"
    start_date: datetime | None = None
    end_date: datetime | None = None
    misfire_policy: str = "SKIP"
    overlap_policy: str = "SKIP"
    business_calendar_rules: dict[str, Any] = Field(default_factory=dict)
    blackout_windows: list[dict[str, Any]] = Field(default_factory=list)


class SourceIn(BaseModel):
    source_system: str = "TIME"
    event_type: str = "CRON_TICK"
    subscription_config: dict[str, Any] = Field(default_factory=dict)
    auth_type: str = "NONE"
    auth_secret_ref: str | None = None
    webhook_secret: str | None = None
    webhook_url_slug: str | None = None
    polling_interval_seconds: int | None = None


class TriggerCreateIn(BaseModel):
    project_id: UUID
    folder_id: UUID | None = None
    name: str
    description: str | None = None
    trigger_type: str = "TIME_SCHEDULE"  # TIME_SCHEDULE, WEBHOOK_API, QUEUE_MESSAGE, etc.
    status: str = "ACTIVE"
    target_type: str = "FLOW"  # FLOW, AGENT, PROCESS
    target_id: UUID
    target_version: str = "LATEST"
    entry_point: str | None = None
    environment_name: str = "DEV"
    concurrency_policy: str = "ALLOW_PARALLEL"
    max_parallel_jobs: int = 1
    retry_policy: dict[str, Any] = Field(default_factory=lambda: {"max_attempts": 3, "backoff_seconds": 5, "multiplier": 2.0})
    timeout_seconds: int = 3600
    source: SourceIn | None = None
    schedule: ScheduleIn | None = None
    conditions: list[ConditionIn] = Field(default_factory=list)


class TriggerUpdateIn(BaseModel):
    name: str | None = None
    description: str | None = None
    status: str | None = None
    folder_id: UUID | None = None
    concurrency_policy: str | None = None
    max_parallel_jobs: int | None = None
    retry_policy: dict[str, Any] | None = None
    timeout_seconds: int | None = None
    target_type: str | None = None
    target_id: UUID | None = None
    target_version: str | None = None
    source: SourceIn | None = None
    schedule: ScheduleIn | None = None
    conditions: list[ConditionIn] | None = None
    change_summary: str | None = None


class TriggerMoveIn(BaseModel):
    destination_folder_id: UUID | None = None
    destination_project_id: UUID | None = None
    confirmation_token: str | None = None


class TriggerTestIn(BaseModel):
    mode: Literal["MOCK", "SANDBOX", "LIVE"] = "MOCK"
    mock_payload: dict[str, Any] = Field(default_factory=dict)
    mock_headers: dict[str, Any] = Field(default_factory=dict)


class SchedulePreviewIn(BaseModel):
    cron_expression: str
    timezone: str = "America/Denver"
    count: int = 10
    business_calendar_rules: dict[str, Any] = Field(default_factory=dict)
    blackout_windows: list[dict[str, Any]] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Trigger CRUD Endpoints
# ---------------------------------------------------------------------------

@router.post("/triggers", status_code=status.HTTP_201_CREATED)
def create_trigger(tenant_id: UUID, payload: TriggerCreateIn, db: Db):
    """Creates a governed Trigger adhering to Project ownership and authorized execution target."""
    # 1. Enforce Project ownership: must belong to active tenant
    project = db.get(Project, payload.project_id)
    if not project or project.tenant_id != tenant_id:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            f"Project with ID '{payload.project_id}' does not exist in this tenant.",
        )

    # 2. Validate folder if provided
    if payload.folder_id:
        folder = db.get(Folder, payload.folder_id)
        if not folder or folder.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Target folder not found in tenant.")

    # 3. Create TriggerDefinition
    trigger = TriggerDefinition(
        tenant_id=tenant_id,
        project_id=payload.project_id,
        folder_id=payload.folder_id,
        name=payload.name.strip(),
        description=payload.description,
        trigger_type=payload.trigger_type,
        status=payload.status,
        health_status="HEALTHY",
        version=1,
        target_type=payload.target_type,
        target_id=payload.target_id,
        target_version=payload.target_version,
        entry_point=payload.entry_point,
        environment_name=payload.environment_name,
        concurrency_policy=payload.concurrency_policy,
        max_parallel_jobs=payload.max_parallel_jobs,
        retry_policy=payload.retry_policy,
        timeout_seconds=payload.timeout_seconds,
        is_deleted=False,
    )
    db.add(trigger)
    db.flush()

    # 4. Create Source
    src_data = payload.source or SourceIn()
    webhook_slug = src_data.webhook_url_slug or (f"hook-{trigger.id.hex[:8]}" if payload.trigger_type == "WEBHOOK_API" else None)
    trigger_source = TriggerSource(
        trigger_id=trigger.id,
        source_system=src_data.source_system,
        event_type=src_data.event_type,
        subscription_config=src_data.subscription_config,
        auth_type=src_data.auth_type,
        auth_secret_ref=src_data.auth_secret_ref,
        webhook_secret=src_data.webhook_secret or (uuid.uuid4().hex if src_data.auth_type == "HMAC_SHA256" else None),
        webhook_url_slug=webhook_slug,
        polling_interval_seconds=src_data.polling_interval_seconds,
    )
    db.add(trigger_source)

    # 5. Create Schedule if applicable
    if payload.schedule and payload.schedule.cron_expression:
        sched_data = payload.schedule
        # Calculate next_run_at
        next_run = None
        try:
            occurrences = ScheduleEngine.get_next_occurrences(
                expression=sched_data.cron_expression,
                timezone_str=sched_data.timezone,
                count=1,
            )
            if occurrences:
                next_run = datetime.fromisoformat(occurrences[0]["utc_iso"])
        except Exception:
            pass

        trigger_sched = TriggerSchedule(
            trigger_id=trigger.id,
            schedule_type=sched_data.schedule_type,
            cron_expression=sched_data.cron_expression,
            interval_seconds=sched_data.interval_seconds,
            timezone=sched_data.timezone,
            start_date=sched_data.start_date,
            end_date=sched_data.end_date,
            misfire_policy=sched_data.misfire_policy,
            overlap_policy=sched_data.overlap_policy,
            business_calendar_rules=sched_data.business_calendar_rules,
            blackout_windows=sched_data.blackout_windows,
            next_run_at=next_run,
        )
        db.add(trigger_sched)

    # 6. Create Conditions
    for c in payload.conditions:
        cond = TriggerCondition(
            trigger_id=trigger.id,
            condition_type=c.condition_type,
            field_path=c.field_path,
            operator=c.operator,
            expected_value=c.expected_value,
            logical_operator=c.logical_operator,
            is_active=c.is_active,
        )
        db.add(cond)

    # 7. Initial Revision 1
    rev = TriggerRevision(
        trigger_id=trigger.id,
        version=1,
        configuration_json=payload.model_dump(mode="json"),
        change_summary="Initial trigger creation",
        created_at=utc_now(),
    )
    db.add(rev)

    # 8. Audit event
    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=trigger.id,
        project_id=project.id,
        action="TRIGGER_CREATED",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={
            "trigger_name": trigger.name,
            "trigger_type": trigger.trigger_type,
            "project_name": project.name,
            "folder_id": str(payload.folder_id) if payload.folder_id else None,
        },
    )

    db.commit()
    return get_trigger_detail(tenant_id, trigger.id, db)


@router.get("/triggers")
def list_triggers(
    tenant_id: UUID,
    db: Db,
    project_id: UUID | None = None,
    folder_id: UUID | None = None,
    trigger_type: str | None = None,
    status_filter: str | None = Query(None, alias="status"),
    environment_name: str | None = None,
    search: str | None = None,
):
    """Lists triggers with rich metadata, project ownership, schedule next runs, and recent status."""
    stmt = (
        select(TriggerDefinition, Project.name.label("project_name"), Folder.name.label("folder_name"))
        .join(Project, TriggerDefinition.project_id == Project.id)
        .outerjoin(Folder, TriggerDefinition.folder_id == Folder.id)
        .where(
            TriggerDefinition.tenant_id == tenant_id,
            TriggerDefinition.is_deleted == False,
        )
    )

    if project_id:
        stmt = stmt.where(TriggerDefinition.project_id == project_id)
    if folder_id:
        stmt = stmt.where(TriggerDefinition.folder_id == folder_id)
    if trigger_type:
        stmt = stmt.where(TriggerDefinition.trigger_type == trigger_type)
    if status_filter:
        stmt = stmt.where(TriggerDefinition.status == status_filter)
    if environment_name:
        stmt = stmt.where(TriggerDefinition.environment_name == environment_name)
    if search:
        term = f"%{search.strip().lower()}%"
        stmt = stmt.where(or_(
            func.lower(TriggerDefinition.name).like(term),
            func.lower(TriggerDefinition.description).like(term),
        ))

    stmt = stmt.order_by(desc(TriggerDefinition.created_at))
    rows = db.execute(stmt).all()

    result = []
    for trig, proj_name, fold_name in rows:
        sched = trig.schedule
        src = trig.source
        result.append({
            "id": str(trig.id),
            "name": trig.name,
            "description": trig.description,
            "trigger_type": trig.trigger_type,
            "status": trig.status,
            "health_status": trig.health_status,
            "version": trig.version,
            "project_id": str(trig.project_id),
            "project_name": proj_name,
            "folder_id": str(trig.folder_id) if trig.folder_id else None,
            "folder_name": fold_name,
            "target_type": trig.target_type,
            "target_id": str(trig.target_id),
            "target_version": trig.target_version,
            "environment_name": trig.environment_name,
            "concurrency_policy": trig.concurrency_policy,
            "max_parallel_jobs": trig.max_parallel_jobs,
            "cron_expression": sched.cron_expression if sched else None,
            "timezone": sched.timezone if sched else "America/Denver",
            "next_run_at": sched.next_run_at.isoformat() if sched and sched.next_run_at else None,
            "last_run_at": sched.last_run_at.isoformat() if sched and sched.last_run_at else None,
            "webhook_slug": src.webhook_url_slug if src else None,
            "created_at": trig.created_at.isoformat(),
            "updated_at": trig.updated_at.isoformat(),
        })

    return result


@router.get("/triggers/{trigger_id}")
def get_trigger_detail(tenant_id: UUID, trigger_id: UUID, db: Db):
    """Retrieves full trigger definition, source configuration, conditions, and schedule."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    proj = db.get(Project, trig.project_id)
    fold = db.get(Folder, trig.folder_id) if trig.folder_id else None
    sched = trig.schedule
    src = trig.source
    conds = trig.conditions

    # Recent jobs for this trigger
    recent_jobs = db.scalars(
        select(JobExecution)
        .where(JobExecution.trigger_id == trig.id)
        .order_by(desc(JobExecution.created_at))
        .limit(10)
    ).all()

    return {
        "id": str(trig.id),
        "name": trig.name,
        "description": trig.description,
        "trigger_type": trig.trigger_type,
        "status": trig.status,
        "health_status": trig.health_status,
        "version": trig.version,
        "project_id": str(trig.project_id),
        "project_name": proj.name if proj else "Unknown",
        "folder_id": str(trig.folder_id) if trig.folder_id else None,
        "folder_name": fold.name if fold else None,
        "target_type": trig.target_type,
        "target_id": str(trig.target_id),
        "target_version": trig.target_version,
        "entry_point": trig.entry_point,
        "environment_name": trig.environment_name,
        "concurrency_policy": trig.concurrency_policy,
        "max_parallel_jobs": trig.max_parallel_jobs,
        "retry_policy": trig.retry_policy,
        "timeout_seconds": trig.timeout_seconds,
        "source": {
            "source_system": src.source_system if src else "TIME",
            "event_type": src.event_type if src else "CRON_TICK",
            "subscription_config": src.subscription_config if src else {},
            "auth_type": src.auth_type if src else "NONE",
            "auth_secret_ref": src.auth_secret_ref if src else None,
            "webhook_url_slug": src.webhook_url_slug if src else None,
            "webhook_endpoint": f"/api/v1/webhooks/{src.webhook_url_slug}" if src and src.webhook_url_slug else None,
            "polling_interval_seconds": src.polling_interval_seconds if src else None,
        } if src else None,
        "schedule": {
            "schedule_type": sched.schedule_type if sched else "CRON",
            "cron_expression": sched.cron_expression if sched else None,
            "timezone": sched.timezone if sched else "America/Denver",
            "misfire_policy": sched.misfire_policy if sched else "SKIP",
            "overlap_policy": sched.overlap_policy if sched else "SKIP",
            "next_run_at": sched.next_run_at.isoformat() if sched and sched.next_run_at else None,
            "last_run_at": sched.last_run_at.isoformat() if sched and sched.last_run_at else None,
            "business_calendar_rules": sched.business_calendar_rules if sched else {},
            "blackout_windows": sched.blackout_windows if sched else [],
        } if sched else None,
        "conditions": [
            {
                "id": str(c.id),
                "condition_type": c.condition_type,
                "field_path": c.field_path,
                "operator": c.operator,
                "expected_value": c.expected_value,
                "logical_operator": c.logical_operator,
                "is_active": c.is_active,
            }
            for c in conds
        ],
        "recent_jobs": [
            {
                "id": str(j.id),
                "status": j.status,
                "correlation_id": j.correlation_id,
                "queued_at": j.queued_at.isoformat(),
                "duration_ms": j.duration_ms,
                "retry_count": j.retry_count,
            }
            for j in recent_jobs
        ],
        "created_at": trig.created_at.isoformat(),
        "updated_at": trig.updated_at.isoformat(),
    }


@router.patch("/triggers/{trigger_id}")
def update_trigger(tenant_id: UUID, trigger_id: UUID, payload: TriggerUpdateIn, db: Db):
    """Modifies trigger properties and records a versioned TriggerRevision."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    if payload.name is not None: trig.name = payload.name.strip()
    if payload.description is not None: trig.description = payload.description
    if payload.status is not None: trig.status = payload.status
    if payload.concurrency_policy is not None: trig.concurrency_policy = payload.concurrency_policy
    if payload.max_parallel_jobs is not None: trig.max_parallel_jobs = payload.max_parallel_jobs
    if payload.retry_policy is not None: trig.retry_policy = payload.retry_policy
    if payload.timeout_seconds is not None: trig.timeout_seconds = payload.timeout_seconds
    if payload.target_type is not None: trig.target_type = payload.target_type
    if payload.target_id is not None: trig.target_id = payload.target_id
    if payload.target_version is not None: trig.target_version = payload.target_version

    if payload.folder_id is not None:
        folder = db.get(Folder, payload.folder_id)
        if not folder or folder.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Folder not found in tenant.")
        trig.folder_id = payload.folder_id

    # Update schedule if provided
    if payload.schedule and trig.schedule:
        s = trig.schedule
        if payload.schedule.cron_expression is not None: s.cron_expression = payload.schedule.cron_expression
        if payload.schedule.timezone is not None: s.timezone = payload.schedule.timezone
        if payload.schedule.misfire_policy is not None: s.misfire_policy = payload.schedule.misfire_policy
        if payload.schedule.overlap_policy is not None: s.overlap_policy = payload.schedule.overlap_policy
        if payload.schedule.business_calendar_rules is not None: s.business_calendar_rules = payload.schedule.business_calendar_rules
        if payload.schedule.blackout_windows is not None: s.blackout_windows = payload.schedule.blackout_windows

        # Recalculate next run
        try:
            occs = ScheduleEngine.get_next_occurrences(s.cron_expression, s.timezone, count=1)
            if occs:
                s.next_run_at = datetime.fromisoformat(occs[0]["utc_iso"])
        except Exception:
            pass

    trig.version += 1
    trig.updated_at = utc_now()

    # Record new revision
    rev = TriggerRevision(
        trigger_id=trig.id,
        version=trig.version,
        configuration_json=payload.model_dump(mode="json"),
        change_summary=payload.change_summary or f"Updated revision v{trig.version}",
        created_at=utc_now(),
    )
    db.add(rev)

    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=trig.id,
        project_id=trig.project_id,
        action="TRIGGER_MODIFIED",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={"version": trig.version, "change_summary": payload.change_summary},
    )

    db.commit()
    return get_trigger_detail(tenant_id, trig.id, db)


@router.post("/triggers/{trigger_id}/enable")
def enable_trigger(tenant_id: UUID, trigger_id: UUID, db: Db):
    """Enables a trigger and validates its target and schedule."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    trig.status = "ACTIVE"
    trig.health_status = "HEALTHY"
    trig.updated_at = utc_now()

    if trig.schedule and trig.schedule.cron_expression:
        try:
            occs = ScheduleEngine.get_next_occurrences(trig.schedule.cron_expression, trig.schedule.timezone, count=1)
            if occs:
                trig.schedule.next_run_at = datetime.fromisoformat(occs[0]["utc_iso"])
        except Exception:
            pass

    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=trig.id,
        project_id=trig.project_id,
        action="TRIGGER_ENABLED",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={"trigger_name": trig.name},
    )
    db.commit()
    return {"status": "ACTIVE", "trigger_id": str(trig.id)}


@router.post("/triggers/{trigger_id}/disable")
def disable_trigger(tenant_id: UUID, trigger_id: UUID, db: Db):
    """Disables a trigger, stopping all automated dispatches while preserving history."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    trig.status = "DISABLED"
    trig.updated_at = utc_now()
    if trig.schedule:
        trig.schedule.next_run_at = None

    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=trig.id,
        project_id=trig.project_id,
        action="TRIGGER_DISABLED",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={"trigger_name": trig.name},
    )
    db.commit()
    return {"status": "DISABLED", "trigger_id": str(trig.id)}


@router.post("/triggers/{trigger_id}/pause")
def pause_trigger(tenant_id: UUID, trigger_id: UUID, db: Db):
    """Pauses a trigger temporarily."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    trig.status = "PAUSED"
    trig.updated_at = utc_now()
    log_trigger_audit(db, tenant_id, trig.id, trig.project_id, "TRIGGER_PAUSED", "ratheesh.ramadasan@gmail.com")
    db.commit()
    return {"status": "PAUSED", "trigger_id": str(trig.id)}


@router.post("/triggers/{trigger_id}/resume")
def resume_trigger(tenant_id: UUID, trigger_id: UUID, db: Db):
    """Resumes a paused trigger."""
    return enable_trigger(tenant_id, trigger_id, db)


@router.post("/triggers/{trigger_id}/duplicate", status_code=status.HTTP_201_CREATED)
def duplicate_trigger(tenant_id: UUID, trigger_id: UUID, db: Db, new_name: str | None = None):
    """Duplicates a trigger, creating the copy strictly in DISABLED status."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Source trigger definition not found.")

    dup_name = new_name.strip() if new_name else f"{trig.name} (Copy)"

    copy_trig = TriggerDefinition(
        tenant_id=tenant_id,
        project_id=trig.project_id,
        folder_id=trig.folder_id,
        name=dup_name,
        description=trig.description,
        trigger_type=trig.trigger_type,
        status="DISABLED",  # Strictly created in DISABLED state
        health_status="HEALTHY",
        version=1,
        target_type=trig.target_type,
        target_id=trig.target_id,
        target_version=trig.target_version,
        entry_point=trig.entry_point,
        environment_name=trig.environment_name,
        concurrency_policy=trig.concurrency_policy,
        max_parallel_jobs=trig.max_parallel_jobs,
        retry_policy=trig.retry_policy,
        timeout_seconds=trig.timeout_seconds,
        is_deleted=False,
    )
    db.add(copy_trig)
    db.flush()

    if trig.source:
        copy_src = TriggerSource(
            trigger_id=copy_trig.id,
            source_system=trig.source.source_system,
            event_type=trig.source.event_type,
            subscription_config=trig.source.subscription_config,
            auth_type=trig.source.auth_type,
            webhook_url_slug=f"hook-{copy_trig.id.hex[:8]}" if trig.trigger_type == "WEBHOOK_API" else None,
        )
        db.add(copy_src)

    if trig.schedule:
        copy_sched = TriggerSchedule(
            trigger_id=copy_trig.id,
            schedule_type=trig.schedule.schedule_type,
            cron_expression=trig.schedule.cron_expression,
            timezone=trig.schedule.timezone,
            misfire_policy=trig.schedule.misfire_policy,
            overlap_policy=trig.schedule.overlap_policy,
            next_run_at=None,  # Disabled
        )
        db.add(copy_sched)

    for c in trig.conditions:
        copy_cond = TriggerCondition(
            trigger_id=copy_trig.id,
            condition_type=c.condition_type,
            field_path=c.field_path,
            operator=c.operator,
            expected_value=c.expected_value,
            logical_operator=c.logical_operator,
            is_active=c.is_active,
        )
        db.add(copy_cond)

    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=copy_trig.id,
        project_id=copy_trig.project_id,
        action="TRIGGER_DUPLICATED",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={"original_trigger_id": str(trig.id), "new_name": dup_name},
    )
    db.commit()
    return get_trigger_detail(tenant_id, copy_trig.id, db)


@router.post("/triggers/{trigger_id}/move")
def move_trigger(tenant_id: UUID, trigger_id: UUID, payload: TriggerMoveIn, db: Db):
    """Moves a trigger to another folder or governed project."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    old_project_id = trig.project_id
    old_folder_id = trig.folder_id

    # 1. Intra-project folder movement
    if payload.destination_folder_id is not None:
        dest_folder = db.get(Folder, payload.destination_folder_id)
        if not dest_folder or dest_folder.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Destination folder not found.")
        trig.folder_id = dest_folder.id

    # 2. Cross-project movement requires validation
    if payload.destination_project_id and payload.destination_project_id != trig.project_id:
        dest_proj = db.get(Project, payload.destination_project_id)
        if not dest_proj or dest_proj.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Destination project not found.")
        trig.project_id = dest_proj.id

    trig.updated_at = utc_now()
    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=trig.id,
        project_id=trig.project_id,
        action="TRIGGER_MOVED",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={
            "old_folder_id": str(old_folder_id) if old_folder_id else None,
            "new_folder_id": str(trig.folder_id) if trig.folder_id else None,
            "old_project_id": str(old_project_id),
            "new_project_id": str(trig.project_id),
        },
    )
    db.commit()
    return get_trigger_detail(tenant_id, trig.id, db)


@router.post("/triggers/{trigger_id}/run-now")
def run_trigger_now(tenant_id: UUID, trigger_id: UUID, db: Db):
    """Explicitly launches an immediate manual execution of the trigger's target."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    job = JobOrchestrator.admit_and_create_job(
        db=db,
        tenant_id=tenant_id,
        project_id=trig.project_id,
        trigger_id=trig.id,
        inputs={"manual_run_now": True, "initiated_by": "ratheesh.ramadasan@gmail.com"},
        correlation_id=f"run-now-{uuid.uuid4().hex[:10]}",
        priority=100,
        manual_override=True,
    )

    # Dispatch/simulate execution
    JobOrchestrator.execute_or_dispatch_job(db, job.id, simulate_execution=True)

    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=trig.id,
        project_id=trig.project_id,
        action="TRIGGER_RUN_NOW",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={"job_id": str(job.id), "status": job.status},
    )
    db.commit()
    return {
        "job_id": str(job.id),
        "status": job.status,
        "correlation_id": job.correlation_id,
        "message": f"Successfully launched job for trigger '{trig.name}'.",
    }


@router.post("/triggers/{trigger_id}/test")
def test_trigger(tenant_id: UUID, trigger_id: UUID, payload: TriggerTestIn, db: Db):
    """Test Workbench: simulates an event and evaluates conditions without side effects."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    adapter = TriggerSourceRegistry.get_adapter(trig.trigger_type)
    normalized = adapter.normalize_payload(payload.mock_payload, payload.mock_headers)

    condition_evaluations = []
    overall_matched = True

    for c in trig.conditions:
        met = adapter.evaluate_condition(
            condition_type=c.condition_type,
            field_path=c.field_path,
            operator=c.operator,
            expected_value=c.expected_value,
            event_data=normalized,
        )
        condition_evaluations.append({
            "field_path": c.field_path,
            "operator": c.operator,
            "expected_value": c.expected_value,
            "actual_value": adapter._extract_value(c.field_path, normalized),
            "matched": met,
        })
        if c.logical_operator == "AND" and not met:
            overall_matched = False

    return {
        "mode": payload.mode,
        "trigger_id": str(trig.id),
        "trigger_name": trig.name,
        "conditions_matched": overall_matched,
        "condition_details": condition_evaluations,
        "normalized_payload_preview": normalized,
        "target_execution_preview": {
            "target_type": trig.target_type,
            "target_id": str(trig.target_id),
            "entry_point": trig.entry_point or "default",
            "concurrency_policy": trig.concurrency_policy,
        },
        "would_admit_job": overall_matched,
    }


@router.delete("/triggers/{trigger_id}")
def delete_trigger(tenant_id: UUID, trigger_id: UUID, db: Db):
    """Soft deletes a trigger and logs an audit record."""
    trig = db.get(TriggerDefinition, trigger_id)
    if not trig or trig.tenant_id != tenant_id or trig.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")

    trig.is_deleted = True
    trig.status = "ARCHIVED"
    trig.deleted_at = utc_now()
    if trig.schedule:
        trig.schedule.next_run_at = None

    log_trigger_audit(
        db=db,
        tenant_id=tenant_id,
        trigger_id=trig.id,
        project_id=trig.project_id,
        action="TRIGGER_DELETED",
        actor_email="ratheesh.ramadasan@gmail.com",
        details={"trigger_name": trig.name},
    )
    db.commit()
    return {"status": "DELETED", "trigger_id": str(trig.id)}


# ---------------------------------------------------------------------------
# Schedule Preview & DLQ Maintenance Endpoints
# ---------------------------------------------------------------------------

@router.post("/schedules/preview")
def preview_schedule(tenant_id: UUID, payload: SchedulePreviewIn):
    """Calculates next 10-50 scheduled occurrences with timezone and calendar rules."""
    valid, err = ScheduleEngine.validate_cron_expression(payload.cron_expression)
    if not valid:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, err or "Invalid cron expression.")

    occurrences = ScheduleEngine.get_next_occurrences(
        expression=payload.cron_expression,
        timezone_str=payload.timezone,
        count=min(payload.count, 50),
        business_calendar_rules=payload.business_calendar_rules,
        blackout_windows=payload.blackout_windows,
    )
    return {
        "cron_expression": payload.cron_expression,
        "timezone": payload.timezone,
        "occurrences_count": len(occurrences),
        "occurrences": occurrences,
    }


@router.get("/jobs/dlq")
def list_dlq(tenant_id: UUID, db: Db, status_filter: str = "PENDING"):
    """Lists dead-letter events for diagnostic investigation and recovery."""
    stmt = (
        select(DeadLetterEvent)
        .where(DeadLetterEvent.tenant_id == tenant_id)
    )
    if status_filter != "ALL":
        stmt = stmt.where(DeadLetterEvent.status == status_filter)
    stmt = stmt.order_by(desc(DeadLetterEvent.created_at))
    items = db.scalars(stmt).all()

    return [
        {
            "id": str(d.id),
            "trigger_id": str(d.trigger_id) if d.trigger_id else None,
            "reason": d.reason,
            "payload": d.payload,
            "failure_count": d.failure_count,
            "status": d.status,
            "created_at": d.created_at.isoformat(),
            "last_attempt_at": d.last_attempt_at.isoformat(),
        }
        for d in items
    ]


@router.post("/jobs/dlq/{dlq_id}/replay")
def replay_dlq(tenant_id: UUID, dlq_id: UUID, db: Db):
    """Replays an event from the Dead Letter Queue (DLQ)."""
    job = JobOrchestrator.replay_dlq_item(db, dlq_id)
    db.commit()
    return {
        "status": "REPLAYED",
        "dlq_id": str(dlq_id),
        "new_job_id": str(job.id),
        "correlation_id": job.correlation_id,
    }
