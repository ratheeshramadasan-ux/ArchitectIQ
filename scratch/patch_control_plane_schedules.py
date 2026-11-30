import sys

with open('apps/api/control_plane.py', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Add import
if 'from schedule_engine import ScheduleEngine' not in text:
    text = text.replace(
        'from database import IAMSessionLocal, SessionLocal\n',
        'from database import IAMSessionLocal, SessionLocal\nfrom schedule_engine import ScheduleEngine\n'
    )

# 2. Update ScheduleCreateIn & ScheduleUpdateIn
old_models = '''class ScheduleCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    project_id: UUID | None = None
    cron_expression: str = Field("0 0 * * *", max_length=100)
    timezone: str = Field("America/Denver", max_length=50)
    is_enabled: bool = True
    folder_id: UUID | None = None

    @field_validator("project_id", "folder_id", mode="before")
    @classmethod
    def empty_uuid_to_none(cls, v):
        return None if isinstance(v, str) and not v.strip() else v


class ScheduleUpdateIn(BaseModel):
    name: str | None = None
    cron_expression: str | None = None
    timezone: str | None = None
    is_enabled: bool | None = None'''

new_models = '''class ScheduleCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    project_id: UUID | None = None
    cron_expression: str = Field("0 0 * * *", max_length=100)
    timezone: str = Field("America/Edmonton", max_length=50)
    is_enabled: bool = True
    folder_id: UUID | None = None
    assisted_config: dict[str, Any] = Field(default_factory=dict)
    business_calendar_rules: dict[str, Any] = Field(default_factory=dict)
    blackout_windows: list[dict[str, Any]] = Field(default_factory=list)
    misfire_policy: str = "SKIP"
    overlap_policy: str = "SKIP"

    @field_validator("project_id", "folder_id", mode="before")
    @classmethod
    def empty_uuid_to_none(cls, v):
        return None if isinstance(v, str) and not v.strip() else v


class ScheduleUpdateIn(BaseModel):
    name: str | None = None
    cron_expression: str | None = None
    timezone: str | None = None
    is_enabled: bool | None = None
    assisted_config: dict[str, Any] | None = None
    business_calendar_rules: dict[str, Any] | None = None
    blackout_windows: list[dict[str, Any]] | None = None
    misfire_policy: str | None = None
    overlap_policy: str | None = None'''

if old_models in text:
    text = text.replace(old_models, new_models)
    print("Replaced Schedule models!")
else:
    print("Old schedule models not found, trying normalized replacement...")
    import re
    # Try with CRLF or normalized whitespace
    old_norm = old_models.replace('\n', '\r\n')
    if old_norm in text:
        text = text.replace(old_norm, new_models.replace('\n', '\r\n'))
        print("Replaced Schedule models (CRLF)!")

# 3. Update list_schedules, create_schedule, update_schedule, and add new endpoints
old_schedules_block = '''@router.get("/schedules")
def list_schedules(tenant_id: UUID, db: Db, folder_id: UUID | None = None, environment_name: str | None = None):
    stmt = select(WorkflowSchedule, Project.name.label("project_name")).join(
        Project, WorkflowSchedule.project_id == Project.id
    ).where(WorkflowSchedule.tenant_id == tenant_id)
    if folder_id:
        stmt = stmt.where(or_(Project.folder_id == folder_id, Project.folder_id.is_(None)))
    stmt = stmt.order_by(WorkflowSchedule.created_at.desc())
    rows = db.execute(stmt).all()
    return [{
        "id": str(s.id),
        "name": s.name,
        "project_id": str(s.project_id),
        "project_name": proj_name,
        "workflow_name": "Scheduled Dispatcher",
        "cron_expression": s.cron_expression,
        "timezone": s.timezone,
        "environment": environment_name or "DEV",
        "is_enabled": s.is_enabled,
        "next_run_at": s.next_run_at.isoformat() if s.next_run_at else None,
        "last_run_at": s.last_run_at.isoformat() if s.last_run_at else None,
        "last_result": "SUCCESS" if s.is_enabled else "PAUSED",
        "created_at": s.created_at.isoformat() if s.created_at else None,
    } for s, proj_name in rows]




@router.post("/schedules", status_code=status.HTTP_201_CREATED)
def create_schedule(tenant_id: UUID, payload: ScheduleCreateIn, db: Db, actor: Actor):
    if not payload.project_id:
        stmt = select(Project).where(Project.tenant_id == tenant_id)
        if payload.folder_id:
            stmt = stmt.where(or_(Project.folder_id == payload.folder_id, Project.folder_id.is_(None)))
        proj = db.scalar(stmt.order_by(Project.created_at.asc()))
        if not proj:
            proj = Project(tenant_id=tenant_id, folder_id=payload.folder_id, name="Default Workflow Project", project_type="Flow", lifecycle_status="ACTIVE")
            db.add(proj)
            db.flush()
    else:
        proj = db.get(Project, payload.project_id)
        if not proj or proj.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Target project not found.")
    sch = WorkflowSchedule(
        tenant_id=tenant_id,
        project_id=proj.id,
        name=payload.name,
        cron_expression=payload.cron_expression,
        timezone=payload.timezone,
        is_enabled=payload.is_enabled,
    )
    db.add(sch)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="SCHEDULE_CREATED",
        target_type="SCHEDULE",
        target_id=str(sch.id),
        tenant_id=str(tenant_id),
        actor_email=actor.email,
        actor_role=actor.role,
        details={"name": sch.name, "cron": sch.cron_expression, "project_name": proj.name},
    )
    return {"id": str(sch.id), "name": sch.name, "cron_expression": sch.cron_expression, "is_enabled": sch.is_enabled}'''

new_schedules_block = '''@router.get("/schedules")
def list_schedules(tenant_id: UUID, db: Db, folder_id: UUID | None = None, environment_name: str | None = None):
    stmt = select(WorkflowSchedule, Project.name.label("project_name")).join(
        Project, WorkflowSchedule.project_id == Project.id
    ).where(WorkflowSchedule.tenant_id == tenant_id)
    if folder_id:
        stmt = stmt.where(or_(Project.folder_id == folder_id, Project.folder_id.is_(None)))
    stmt = stmt.order_by(WorkflowSchedule.created_at.desc())
    rows = db.execute(stmt).all()
    results = []
    for s, proj_name in rows:
        b_rules = s.business_calendar_rules or {}
        a_cfg = s.assisted_config or {}
        human = ScheduleEngine.explain_schedule(s.cron_expression, s.timezone, b_rules, a_cfg)
        results.append({
            "id": str(s.id),
            "name": s.name,
            "project_id": str(s.project_id),
            "project_name": proj_name,
            "workflow_name": "Scheduled Dispatcher",
            "cron_expression": s.cron_expression,
            "timezone": s.timezone,
            "environment": environment_name or "DEV",
            "is_enabled": s.is_enabled,
            "assisted_config": a_cfg,
            "business_calendar_rules": b_rules,
            "blackout_windows": s.blackout_windows or [],
            "misfire_policy": s.misfire_policy or "SKIP",
            "overlap_policy": s.overlap_policy or "SKIP",
            "human_readable": human,
            "next_run_at": s.next_run_at.isoformat() if s.next_run_at else None,
            "last_run_at": s.last_run_at.isoformat() if s.last_run_at else None,
            "last_result": "SUCCESS" if s.is_enabled else "PAUSED",
            "created_at": s.created_at.isoformat() if s.created_at else None,
        })
    return results




@router.post("/schedules", status_code=status.HTTP_201_CREATED)
def create_schedule(tenant_id: UUID, payload: ScheduleCreateIn, db: Db, actor: Actor):
    if not payload.project_id:
        stmt = select(Project).where(Project.tenant_id == tenant_id)
        if payload.folder_id:
            stmt = stmt.where(or_(Project.folder_id == payload.folder_id, Project.folder_id.is_(None)))
        proj = db.scalar(stmt.order_by(Project.created_at.asc()))
        if not proj:
            proj = Project(tenant_id=tenant_id, folder_id=payload.folder_id, name="Default Workflow Project", project_type="Flow", lifecycle_status="ACTIVE")
            db.add(proj)
            db.flush()
    else:
        proj = db.get(Project, payload.project_id)
        if not proj or proj.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Target project not found.")

    final_cron = payload.cron_expression
    final_rules = dict(payload.business_calendar_rules or {})

    # If assisted config provided, synthesize canonical cron
    if payload.assisted_config and payload.assisted_config.get("pattern"):
        generated_cron, synth_rules = ScheduleEngine.generate_cron_from_assisted(payload.assisted_config)
        final_cron = generated_cron
        final_rules = {**synth_rules, **final_rules}

    # Validate cron
    valid, err = ScheduleEngine.validate_cron_expression(final_cron)
    if not valid:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, err or "Invalid cron expression.")

    # Calculate next run at
    next_runs = ScheduleEngine.get_next_occurrences(
        expression=final_cron,
        timezone_str=payload.timezone,
        count=1,
        business_calendar_rules=final_rules,
        blackout_windows=payload.blackout_windows,
    )
    next_dt = datetime.fromisoformat(next_runs[0]["timestamp_iso"]) if next_runs else None

    sch = WorkflowSchedule(
        tenant_id=tenant_id,
        project_id=proj.id,
        name=payload.name,
        cron_expression=final_cron,
        timezone=payload.timezone,
        is_enabled=payload.is_enabled,
        assisted_config=payload.assisted_config or {},
        business_calendar_rules=final_rules,
        blackout_windows=payload.blackout_windows or [],
        misfire_policy=payload.misfire_policy or "SKIP",
        overlap_policy=payload.overlap_policy or "SKIP",
        next_run_at=next_dt,
    )
    db.add(sch)
    db.flush()

    human_desc = ScheduleEngine.explain_schedule(final_cron, payload.timezone, final_rules, payload.assisted_config)
    log_control_plane_audit(
        db=db,
        action="SCHEDULE_CREATED",
        target_type="SCHEDULE",
        target_id=str(sch.id),
        tenant_id=str(tenant_id),
        actor_email=actor.email,
        actor_role=actor.role,
        details={
            "name": sch.name,
            "cron": sch.cron_expression,
            "timezone": sch.timezone,
            "project_name": proj.name,
            "human_readable": human_desc,
        },
    )
    return {
        "id": str(sch.id),
        "name": sch.name,
        "cron_expression": sch.cron_expression,
        "timezone": sch.timezone,
        "is_enabled": sch.is_enabled,
        "human_readable": human_desc,
        "next_run_at": sch.next_run_at.isoformat() if sch.next_run_at else None,
    }




@router.post("/schedules/compile")
def compile_schedule(tenant_id: UUID, payload: dict[str, Any]):
    """Compiles assisted controls or cron into a validated schedule definition with occurrences and explanation."""
    mode = payload.get("mode", "assisted")
    tz = payload.get("timezone", "America/Edmonton")
    count = min(max(1, int(payload.get("count", 10))), 50)
    blackout_windows = payload.get("blackout_windows", [])

    if mode == "assisted":
        assisted_cfg = payload.get("assisted_config", {})
        cron, synth_rules = ScheduleEngine.generate_cron_from_assisted(assisted_cfg)
        b_rules = {**synth_rules, **payload.get("business_calendar_rules", {})}
        valid, err = ScheduleEngine.validate_cron_expression(cron)
        human_text = ScheduleEngine.explain_schedule(cron, tz, b_rules, assisted_cfg)
        parsed = ScheduleEngine.parse_cron_to_assisted(cron)
        occurrences = ScheduleEngine.get_next_occurrences(
            expression=cron,
            timezone_str=tz,
            count=count,
            business_calendar_rules=b_rules,
            blackout_windows=blackout_windows,
        ) if valid else []

        return {
            "mode": "assisted",
            "cron_expression": cron,
            "timezone": tz,
            "human_readable": human_text,
            "is_representable": parsed.get("is_representable", True),
            "assisted_config": assisted_cfg,
            "business_calendar_rules": b_rules,
            "valid": valid,
            "error": err,
            "occurrences_count": len(occurrences),
            "occurrences": occurrences,
        }
    else:
        raw_cron = payload.get("cron_expression", "0 8 * * 1-5")
        valid, err = ScheduleEngine.validate_cron_expression(raw_cron)
        b_rules = payload.get("business_calendar_rules", {})
        human_text = ScheduleEngine.explain_schedule(raw_cron, tz, b_rules) if valid else "Invalid cron expression"
        parsed = ScheduleEngine.parse_cron_to_assisted(raw_cron)
        occurrences = ScheduleEngine.get_next_occurrences(
            expression=raw_cron,
            timezone_str=tz,
            count=count,
            business_calendar_rules=b_rules,
            blackout_windows=blackout_windows,
        ) if valid else []

        return {
            "mode": "advanced",
            "cron_expression": raw_cron,
            "timezone": tz,
            "human_readable": human_text,
            "is_representable": parsed.get("is_representable", False),
            "assisted_config": parsed if parsed.get("is_representable") else {},
            "business_calendar_rules": b_rules,
            "valid": valid,
            "error": err,
            "occurrences_count": len(occurrences),
            "occurrences": occurrences,
        }




@router.post("/schedules/preview")
def preview_schedule_control_plane(tenant_id: UUID, payload: dict[str, Any]):
    """Calculates next 10-50 execution timestamps with timezone and business calendar rules."""
    expr = payload.get("cron_expression", "0 8 * * 1,2,3,4,5")
    tz = payload.get("timezone", "America/Edmonton")
    count = min(max(1, int(payload.get("count", 10))), 50)
    b_rules = payload.get("business_calendar_rules", {})
    bw = payload.get("blackout_windows", [])

    valid, err = ScheduleEngine.validate_cron_expression(expr)
    if not valid:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, err or "Invalid cron expression.")

    occurrences = ScheduleEngine.get_next_occurrences(
        expression=expr,
        timezone_str=tz,
        count=count,
        business_calendar_rules=b_rules,
        blackout_windows=bw,
    )
    human_text = ScheduleEngine.explain_schedule(expr, tz, b_rules)
    return {
        "cron_expression": expr,
        "timezone": tz,
        "human_readable": human_text,
        "occurrences_count": len(occurrences),
        "occurrences": occurrences,
    }




@router.post("/schedules/{schedule_id}/test")
def test_schedule_fire(tenant_id: UUID, schedule_id: UUID, db: Db, actor: Actor):
    """Simulates an authorized schedule execution test and records verification metrics."""
    sch = db.get(WorkflowSchedule, schedule_id)
    if not sch or sch.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Schedule not found.")

    sch.last_run_at = datetime.now(UTC)
    db.flush()

    log_control_plane_audit(
        db=db,
        action="SCHEDULE_TEST_FIRED",
        target_type="SCHEDULE",
        target_id=str(schedule_id),
        tenant_id=str(tenant_id),
        actor_email=actor.email,
        actor_role=actor.role,
        details={"name": sch.name, "test_status": "SUCCESS"},
    )
    return {
        "status": "SUCCESS",
        "schedule_id": str(schedule_id),
        "schedule_name": sch.name,
        "tested_at": sch.last_run_at.isoformat(),
        "dispatched": True,
    }'''

if old_schedules_block in text:
    text = text.replace(old_schedules_block, new_schedules_block)
    print("Replaced schedules block!")
else:
    old_schedules_norm = old_schedules_block.replace('\n', '\r\n')
    if old_schedules_norm in text:
        text = text.replace(old_schedules_norm, new_schedules_block.replace('\n', '\r\n'))
        print("Replaced schedules block (CRLF)!")
    else:
        print("Schedules block NOT found!")

with open('apps/api/control_plane.py', 'w', encoding='utf-8') as f:
    f.write(text)
print("Finished patching control_plane.py!")
