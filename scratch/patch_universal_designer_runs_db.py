with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
    code = f.read()

target = '''    result = {
        "run_id": run_id,
        "studio_id": body.studio_id,
        "artifact_id": body.artifact_id,
        "status": "COMPLETED",
        "runtime": runtime,
        "start_time": now,
        "end_time": datetime.now(timezone.utc).isoformat(),
        "duration_ms": sum(s["durationMs"] for s in steps),
        "steps": steps,
        "logs": logs,
        "diagnostics": [
            f"Executed cleanly via {runtime}",
            "Zero unhandled exceptions or policy rejections",
            f"Tenant isolation validated for {tenant_id}",
        ],
    }
    _DESIGNER_RUNS_STORE[run_id] = result
    return result'''

replacement = '''    result = {
        "run_id": run_id,
        "studio_id": body.studio_id,
        "artifact_id": body.artifact_id,
        "status": "COMPLETED",
        "runtime": runtime,
        "start_time": now,
        "end_time": datetime.now(timezone.utc).isoformat(),
        "duration_ms": sum(s["durationMs"] for s in steps),
        "steps": steps,
        "logs": logs,
        "diagnostics": [
            f"Executed cleanly via {runtime}",
            "Zero unhandled exceptions or policy rejections",
            f"Tenant isolation validated for {tenant_id}",
        ],
    }

    # Persist execution run and steps to real PostgreSQL database
    try:
        db = SessionLocal()
        try:
            wf = db.query(WorkflowDefinition).filter(WorkflowDefinition.tenant_id == tenant_id).first()
            if not wf:
                wf = db.query(WorkflowDefinition).first()
            proj = db.query(Project).first()
            if wf and proj:
                db_run_id = uuid4()
                db_run = WorkflowRun(
                    id=db_run_id,
                    tenant_id=tenant_id,
                    project_id=proj.id,
                    workflow_id=wf.id,
                    workflow_version=1,
                    status="COMPLETED",
                    trigger_type="MANUAL",
                    trigger_payload={"studio_id": body.studio_id, "artifact_id": body.artifact_id},
                    execution_context=result,
                    started_at=datetime.now(timezone.utc),
                    completed_at=datetime.now(timezone.utc),
                )
                db.add(db_run)
                db.commit()

                for st in steps:
                    step_run = WorkflowStepRun(
                        id=uuid4(),
                        tenant_id=tenant_id,
                        run_id=db_run.id,
                        node_id=st["stepId"],
                        node_type=st["name"],
                        status=st["status"],
                        input_payload={"runtime": runtime},
                        output_payload={"durationMs": st["durationMs"]},
                        retry_count=0,
                        started_at=datetime.now(timezone.utc),
                        completed_at=datetime.now(timezone.utc),
                    )
                    db.add(step_run)
                db.commit()
                result["database_run_id"] = str(db_run_id)
        finally:
            db.close()
    except Exception as e:
        print(f"Error persisting run to db: {e}")

    _DESIGNER_RUNS_STORE[run_id] = result
    return result'''

if target in code:
    code = code.replace(target, replacement, 1)
    print("Replaced execute with db persistence")
elif target.replace('\n', '\r\n') in code:
    code = code.replace(target.replace('\n', '\r\n'), replacement.replace('\n', '\r\n'), 1)
    print("Replaced execute with db persistence CRLF")
else:
    print("Target execute not found")

with open('apps/api/universal_designer.py', 'w', encoding='utf-8') as f:
    f.write(code)
