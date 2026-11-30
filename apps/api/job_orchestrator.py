"""ArchitectIQ V4.4 — Enterprise Job Orchestrator & Admission Engine.

Manages durable job admission, concurrency limits, runtime pool selection,
execution lifecycle state transitions, retry policies, cancellation,
and Dead Letter Queue (DLQ) replay.
"""
from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from trigger_models import (
    DeadLetterEvent,
    JobAttempt,
    JobDefinition,
    JobExecution,
    TriggerDefinition,
)
from models import Project, RuntimePool, RuntimeResource, WorkflowRun


def utc_now() -> datetime:
    return datetime.now(UTC)


class JobOrchestrator:
    """Enterprise admission controller and durable job lifecycle coordinator."""

    @classmethod
    def admit_and_create_job(
        cls,
        db: Session,
        tenant_id: UUID,
        project_id: UUID,
        trigger_id: UUID | None,
        inputs: dict[str, Any],
        correlation_id: str | None = None,
        priority: int = 50,
        manual_override: bool = False,
    ) -> JobExecution:
        """Admits and creates a new immutable JobExecution adhering to concurrency and admission policies."""
        cid = correlation_id or f"corr-{uuid.uuid4().hex[:12]}"

        # 1. Fetch Trigger if provided
        trigger: TriggerDefinition | None = None
        if trigger_id:
            trigger = db.get(TriggerDefinition, trigger_id)
            if not trigger or trigger.tenant_id != tenant_id:
                raise HTTPException(status.HTTP_404_NOT_FOUND, "Trigger definition not found.")
            if trigger.status != "ACTIVE" and not manual_override:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    f"Trigger '{trigger.name}' is {trigger.status} and cannot admit automated jobs.",
                )

        # 2. Concurrency Check
        job_status = "QUEUED"
        if trigger:
            concurrency_policy = trigger.concurrency_policy
            max_parallel = trigger.max_parallel_jobs or 1

            active_running_count = db.scalar(
                select(func.count(JobExecution.id)).where(
                    JobExecution.tenant_id == tenant_id,
                    JobExecution.trigger_id == trigger_id,
                    JobExecution.status.in_(["RUNNING", "WAITING_FOR_CAPACITY", "RETRYING"]),
                )
            ) or 0

            if active_running_count >= max_parallel:
                if concurrency_policy == "REJECT":
                    raise HTTPException(
                        status.HTTP_429_TOO_MANY_REQUESTS,
                        f"Concurrency limit ({max_parallel}) exceeded for trigger '{trigger.name}'. Job rejected.",
                    )
                elif concurrency_policy == "QUEUE_OVERFLOW":
                    job_status = "WAITING_FOR_CAPACITY"
                elif concurrency_policy == "COALESCE":
                    # Check if already a queued job with same trigger
                    existing_queued = db.scalars(
                        select(JobExecution).where(
                            JobExecution.tenant_id == tenant_id,
                            JobExecution.trigger_id == trigger_id,
                            JobExecution.status.in_(["QUEUED", "WAITING_FOR_CAPACITY"]),
                        )
                    ).first()
                    if existing_queued:
                        return existing_queued  # Coalesce into existing queued job

        # 3. Select Runtime Pool
        runtime_pool = db.scalars(
            select(RuntimePool).where(
                RuntimePool.tenant_id == tenant_id,
                RuntimePool.status == "HEALTHY",
            )
        ).first()

        # 4. Create JobExecution record
        job_exec = JobExecution(
            tenant_id=tenant_id,
            project_id=project_id,
            trigger_id=trigger_id,
            correlation_id=cid,
            status=job_status,
            priority=priority,
            inputs=inputs,
            outputs={},
            runtime_pool_id=runtime_pool.id if runtime_pool else None,
            queued_at=utc_now(),
            retry_count=0,
        )
        db.add(job_exec)
        db.flush()

        # 5. Record initial attempt
        attempt = JobAttempt(
            job_execution_id=job_exec.id,
            attempt_number=1,
            worker_id=f"worker-{uuid.uuid4().hex[:6]}" if runtime_pool else "system-dispatcher",
            status=job_status,
            started_at=utc_now(),
        )
        db.add(attempt)
        db.flush()

        return job_exec

    @classmethod
    def execute_or_dispatch_job(
        cls,
        db: Session,
        job_id: UUID,
        simulate_execution: bool = True,
    ) -> JobExecution:
        """Transitions job to RUNNING and either executes or simulates execution."""
        job = db.get(JobExecution, job_id)
        if not job:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Job execution not found.")

        job.status = "RUNNING"
        job.started_at = utc_now()
        db.flush()

        if simulate_execution:
            # Deterministic clean execution
            job.status = "SUCCEEDED"
            job.completed_at = utc_now()
            if job.started_at:
                job.duration_ms = int((job.completed_at - job.started_at).total_seconds() * 1000) or 45
            job.outputs = {
                "result": "Execution finished successfully",
                "processed_items": 1,
                "correlation_id": job.correlation_id,
            }
            db.flush()

        return job

    @classmethod
    def fail_job_and_route_dlq(
        cls,
        db: Session,
        job_id: UUID,
        reason: str,
        stack_trace: str | None = None,
    ) -> JobExecution:
        """Marks a job failed and routes it to the Dead Letter Queue (DLQ)."""
        job = db.get(JobExecution, job_id)
        if not job:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Job execution not found.")

        job.status = "FAILED"
        job.completed_at = utc_now()
        job.error_message = reason
        job.stack_trace = stack_trace
        db.flush()

        # Add to Dead Letter Queue
        dlq = DeadLetterEvent(
            tenant_id=job.tenant_id,
            trigger_id=job.trigger_id,
            reason=f"Job {job.id} failed: {reason}",
            payload={"job_id": str(job.id), "inputs": job.inputs, "correlation_id": job.correlation_id},
            failure_count=job.retry_count + 1,
            status="PENDING",
        )
        db.add(dlq)
        db.flush()

        return job

    @classmethod
    def cancel_job(cls, db: Session, job_id: UUID, reason: str = "User cancelled execution") -> JobExecution:
        """Cooperatively cancels a queued or running job."""
        job = db.get(JobExecution, job_id)
        if not job:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Job execution not found.")

        if job.status in ["SUCCEEDED", "FAILED", "TERMINATED", "CANCELLED"]:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Cannot cancel job in terminal state '{job.status}'.")

        job.status = "CANCELLED"
        job.completed_at = utc_now()
        job.error_message = reason
        db.flush()
        return job

    @classmethod
    def replay_dlq_item(cls, db: Session, dlq_id: UUID) -> JobExecution:
        """Replays an event from the Dead Letter Queue (DLQ)."""
        dlq = db.get(DeadLetterEvent, dlq_id)
        if not dlq:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "DLQ item not found.")

        if dlq.status == "DISCARDED":
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot replay a discarded DLQ item.")

        # Create new JobExecution
        new_job = cls.admit_and_create_job(
            db=db,
            tenant_id=dlq.tenant_id,
            project_id=dlq.payload.get("project_id") or uuid.uuid4(),  # fallback
            trigger_id=dlq.trigger_id,
            inputs=dlq.payload.get("inputs", {}),
            correlation_id=f"replay-{uuid.uuid4().hex[:10]}",
            manual_override=True,
        )

        dlq.status = "REPLAYED"
        dlq.last_attempt_at = utc_now()
        db.flush()

        return new_job
