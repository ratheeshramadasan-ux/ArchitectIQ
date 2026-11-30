from uuid import UUID, uuid4
from database import SessionLocal
from models import WorkflowDefinition, WorkflowRun, WorkflowStepRun, AIAgent, DocumentSchema, Project
from datetime import datetime, timezone
import json

db = SessionLocal()
try:
    # Check if we can insert a WorkflowRun
    wf = db.query(WorkflowDefinition).first()
    proj = db.query(Project).first()
    if wf and proj:
        test_run_id = uuid4()
        run = WorkflowRun(
            id=test_run_id,
            tenant_id=wf.tenant_id,
            project_id=proj.id,
            workflow_id=wf.id,
            workflow_version=1,
            status="COMPLETED",
            trigger_type="MANUAL",
            trigger_payload={"triggered_by": "Universal Designer V4.3"},
            execution_context={
                "run_id": f"temporal-wf-{test_run_id.hex[:12]}",
                "duration_ms": 320,
                "runtime": "Temporal Orchestration Engine",
            },
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc),
        )
        db.add(run)
        db.commit()
        print(f"Successfully inserted WorkflowRun: {run.id}")

        step = WorkflowStepRun(
            id=uuid4(),
            tenant_id=wf.tenant_id,
            run_id=run.id,
            node_id="trigger-1",
            node_type="MANUAL_START",
            status="COMPLETED",
            input_payload={},
            output_payload={"status": "OK"},
            retry_count=0,
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc),
        )
        db.add(step)
        db.commit()
        print(f"Successfully inserted WorkflowStepRun: {step.id}")
finally:
    db.close()
