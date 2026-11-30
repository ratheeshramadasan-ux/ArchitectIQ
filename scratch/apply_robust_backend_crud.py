import sys

file_path = "apps/api/control_plane.py"
with open(file_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find the start of "# Assets & Libraries" (around line 1380)
start_idx = None
for i, line in enumerate(lines):
    if "# Assets & Libraries" in line:
        start_idx = i
        break

if start_idx is None:
    print("Could not find start marker!")
    sys.exit(1)

# Keep everything up to start_idx
prefix = "".join(lines[:start_idx])

# Replace the entire remainder of control_plane.py from "# Assets & Libraries" onwards:
suffix = '''# Assets & Libraries
class AssetCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    artifact_type: str = Field("DATASET", max_length=50)
    version: str = Field("1.0.0", max_length=50)
    scope_level: str | None = None
    scope_id: UUID | None = None
    folder_id: UUID | None = None
    content: str | None = None
    metadata: dict | None = None
    description: str | None = None
    is_library: bool = False


class AssetUpdateIn(BaseModel):
    name: str | None = None
    artifact_type: str | None = None
    version: str | None = None
    content: str | None = None
    metadata: dict | None = None
    description: str | None = None


@router.get("/assets")
def list_assets(tenant_id: UUID, db: Db, folder_id: UUID | None = None, is_library: bool = False):
    stmt = select(Artifact).where(Artifact.tenant_id == tenant_id)
    lib_types = ["LIBRARY", "MODULE", "PARSER", "PARSER_MODULE", "API_CLIENT", "POLICY_RULE", "MATH_LIB"]
    if is_library:
        stmt = stmt.where(Artifact.artifact_type.in_(lib_types))
    else:
        stmt = stmt.where(~Artifact.artifact_type.in_(lib_types))
    if folder_id:
        stmt = stmt.where(or_(
            and_(Artifact.scope_level == "FOLDER", Artifact.scope_id == folder_id),
            Artifact.scope_level == "TENANT"
        ))
    stmt = stmt.order_by(Artifact.created_at.desc())
    items = db.scalars(stmt).all()
    return [{
        "id": str(a.id),
        "name": a.name,
        "artifact_type": a.artifact_type,
        "version": a.version,
        "scope_level": a.scope_level,
        "scope_id": str(a.scope_id),
        "content": a.content,
        "metadata_json": a.metadata_json,
        "created_at": a.created_at.isoformat() if a.created_at else None
    } for a in items]


@router.post("/assets", status_code=status.HTTP_201_CREATED)
def create_asset(tenant_id: UUID, payload: AssetCreateIn, db: Db):
    target_scope_id = payload.folder_id or payload.scope_id
    if target_scope_id:
        scope_level = "FOLDER"
        scope_id = target_scope_id
    else:
        scope_level = "TENANT"
        scope_id = tenant_id

    art_type = payload.artifact_type
    lib_types = ["LIBRARY", "MODULE", "PARSER", "PARSER_MODULE", "API_CLIENT", "POLICY_RULE", "MATH_LIB"]
    if payload.is_library and art_type not in lib_types:
        art_type = "PARSER_MODULE"

    meta = payload.metadata or {}
    if payload.description:
        meta["description"] = payload.description

    asset = Artifact(
        tenant_id=tenant_id,
        name=payload.name,
        artifact_type=art_type,
        version=payload.version,
        scope_level=scope_level,
        scope_id=scope_id,
        content=payload.content or "{}",
        metadata_json=meta,
    )
    db.add(asset)
    db.flush()
    act = "LIBRARY_CREATED" if art_type in lib_types else "ASSET_CREATED"
    log_control_plane_audit(
        db=db,
        action=act,
        target_type="ARTIFACT",
        target_id=str(asset.id),
        tenant_id=str(tenant_id),
        details={"name": asset.name, "type": asset.artifact_type, "version": asset.version},
    )
    return {"id": str(asset.id), "name": asset.name, "artifact_type": asset.artifact_type, "version": asset.version}


@router.patch("/assets/{asset_id}")
def update_asset(tenant_id: UUID, asset_id: UUID, payload: AssetUpdateIn, db: Db):
    asset = db.get(Artifact, asset_id)
    if not asset or asset.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Asset not found.")
    if payload.name is not None: asset.name = payload.name
    if payload.artifact_type is not None: asset.artifact_type = payload.artifact_type
    if payload.version is not None: asset.version = payload.version
    if payload.content is not None: asset.content = payload.content
    if payload.description is not None:
        meta = asset.metadata_json or {}
        meta["description"] = payload.description
        asset.metadata_json = meta
    db.flush()
    log_control_plane_audit(
        db=db,
        action="ASSET_UPDATED",
        target_type="ARTIFACT",
        target_id=str(asset.id),
        tenant_id=str(tenant_id),
        details={"name": asset.name},
    )
    return {"id": str(asset.id), "name": asset.name, "artifact_type": asset.artifact_type, "version": asset.version}


@router.delete("/assets/{asset_id}")
def delete_asset(tenant_id: UUID, asset_id: UUID, db: Db):
    asset = db.get(Artifact, asset_id)
    if not asset or asset.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Asset not found.")
    name = asset.name
    db.delete(asset)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="ASSET_DELETED",
        target_type="ARTIFACT",
        target_id=str(asset_id),
        tenant_id=str(tenant_id),
        details={"name": name},
    )
    return {"status": "DELETED", "id": str(asset_id)}


# Jobs
class JobTriggerIn(BaseModel):
    project_id: UUID | None = None
    trigger_type: str = "MANUAL"
    trigger_payload: dict | None = None
    folder_id: UUID | None = None


@router.get("/jobs")
def list_jobs(tenant_id: UUID, db: Db, folder_id: UUID | None = None):
    stmt = select(WorkflowRun, Project.name.label("project_name")).join(
        Project, WorkflowRun.project_id == Project.id
    ).where(WorkflowRun.tenant_id == tenant_id)
    if folder_id:
        stmt = stmt.where(Project.folder_id == folder_id)
    stmt = stmt.order_by(WorkflowRun.started_at.desc())
    rows = db.execute(stmt).all()
    return [{
        "id": str(run.id),
        "project_id": str(run.project_id),
        "project_name": proj_name,
        "status": run.status,
        "trigger_type": run.trigger_type,
        "started_at": run.started_at.isoformat() if run.started_at else None,
        "duration_ms": run.duration_ms,
        "error_message": run.error_message,
        "retry_count": run.retry_count,
    } for run, proj_name in rows]


@router.post("/jobs", status_code=status.HTTP_201_CREATED)
def trigger_job(tenant_id: UUID, payload: JobTriggerIn, db: Db):
    if not payload.project_id:
        proj = db.scalar(select(Project).where(Project.tenant_id == tenant_id).order_by(Project.created_at.asc()))
        if not proj:
            proj = Project(tenant_id=tenant_id, name="Default Workflow Project", project_type="Flow", lifecycle_status="ACTIVE")
            db.add(proj)
            db.flush()
    else:
        proj = db.get(Project, payload.project_id)
        if not proj or proj.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found.")
    wf = db.scalars(select(WorkflowDefinition).where(WorkflowDefinition.tenant_id == tenant_id)).first()
    wf_id = wf.id if wf else uuid4()
    run = WorkflowRun(
        tenant_id=tenant_id,
        project_id=proj.id,
        workflow_id=wf_id,
        workflow_version=1,
        status="RUNNING",
        trigger_type=payload.trigger_type,
        trigger_payload=payload.trigger_payload or {},
        started_at=datetime.now(UTC),
        duration_ms=0,
    )
    db.add(run)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="JOB_TRIGGERED",
        target_type="JOB",
        target_id=str(run.id),
        tenant_id=str(tenant_id),
        details={"project_name": proj.name, "trigger_type": payload.trigger_type},
    )
    return {"id": str(run.id), "status": run.status, "project_name": proj.name}


@router.post("/jobs/{job_id}/cancel")
def cancel_job(tenant_id: UUID, job_id: UUID, db: Db):
    run = db.get(WorkflowRun, job_id)
    if not run or run.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found.")
    run.status = "CANCELLED"
    run.completed_at = datetime.now(UTC)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="JOB_CANCELLED",
        target_type="JOB",
        target_id=str(job_id),
        tenant_id=str(tenant_id),
        details={"status": "CANCELLED"},
    )
    return {"id": str(job_id), "status": "CANCELLED"}


# Schedules
class ScheduleCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    project_id: UUID | None = None
    cron_expression: str = Field("0 0 * * *", max_length=100)
    timezone: str = Field("America/Denver", max_length=50)
    is_enabled: bool = True
    folder_id: UUID | None = None


class ScheduleUpdateIn(BaseModel):
    name: str | None = None
    cron_expression: str | None = None
    timezone: str | None = None
    is_enabled: bool | None = None


@router.get("/schedules")
def list_schedules(tenant_id: UUID, db: Db, folder_id: UUID | None = None):
    stmt = select(WorkflowSchedule, Project.name.label("project_name")).join(
        Project, WorkflowSchedule.project_id == Project.id
    ).where(WorkflowSchedule.tenant_id == tenant_id)
    if folder_id:
        stmt = stmt.where(Project.folder_id == folder_id)
    stmt = stmt.order_by(WorkflowSchedule.created_at.desc())
    rows = db.execute(stmt).all()
    return [{
        "id": str(s.id),
        "name": s.name,
        "project_id": str(s.project_id),
        "project_name": proj_name,
        "cron_expression": s.cron_expression,
        "timezone": s.timezone,
        "is_enabled": s.is_enabled,
        "next_run_at": s.next_run_at.isoformat() if s.next_run_at else None,
        "last_run_at": s.last_run_at.isoformat() if s.last_run_at else None,
        "created_at": s.created_at.isoformat() if s.created_at else None,
    } for s, proj_name in rows]


@router.post("/schedules", status_code=status.HTTP_201_CREATED)
def create_schedule(tenant_id: UUID, payload: ScheduleCreateIn, db: Db):
    if not payload.project_id:
        proj = db.scalar(select(Project).where(Project.tenant_id == tenant_id).order_by(Project.created_at.asc()))
        if not proj:
            proj = Project(tenant_id=tenant_id, name="Default Workflow Project", project_type="Flow", lifecycle_status="ACTIVE")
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
        details={"name": sch.name, "cron": sch.cron_expression, "project_name": proj.name},
    )
    return {"id": str(sch.id), "name": sch.name, "cron_expression": sch.cron_expression, "is_enabled": sch.is_enabled}


@router.patch("/schedules/{schedule_id}")
def update_schedule(tenant_id: UUID, schedule_id: UUID, payload: ScheduleUpdateIn, db: Db):
    sch = db.get(WorkflowSchedule, schedule_id)
    if not sch or sch.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Schedule not found.")
    if payload.name is not None: sch.name = payload.name
    if payload.cron_expression is not None: sch.cron_expression = payload.cron_expression
    if payload.timezone is not None: sch.timezone = payload.timezone
    if payload.is_enabled is not None: sch.is_enabled = payload.is_enabled
    db.flush()
    log_control_plane_audit(
        db=db,
        action="SCHEDULE_UPDATED",
        target_type="SCHEDULE",
        target_id=str(schedule_id),
        tenant_id=str(tenant_id),
        details={"name": sch.name, "is_enabled": sch.is_enabled},
    )
    return {"id": str(sch.id), "name": sch.name, "is_enabled": sch.is_enabled}


@router.delete("/schedules/{schedule_id}")
def delete_schedule(tenant_id: UUID, schedule_id: UUID, db: Db):
    sch = db.get(WorkflowSchedule, schedule_id)
    if not sch or sch.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Schedule not found.")
    name = sch.name
    db.delete(sch)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="SCHEDULE_DELETED",
        target_type="SCHEDULE",
        target_id=str(schedule_id),
        tenant_id=str(tenant_id),
        details={"name": name},
    )
    return {"status": "DELETED", "id": str(schedule_id)}


# Runtime Pools
class RuntimePoolCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    pool_type: str = Field("WORKER", max_length=50)
    min_workers: int = Field(1, ge=1)
    max_workers: int = Field(10, ge=1)
    current_workers: int = Field(2, ge=0)
    status: str = Field("HEALTHY", max_length=50)


class RuntimePoolUpdateIn(BaseModel):
    name: str | None = None
    min_workers: int | None = None
    max_workers: int | None = None
    current_workers: int | None = None
    status: str | None = None


@router.get("/runtime")
def list_runtime_pools(tenant_id: UUID, db: Db):
    pools = db.scalars(select(RuntimePool).where(RuntimePool.tenant_id == tenant_id).order_by(RuntimePool.name.asc())).all()
    return [{
        "id": str(p.id),
        "name": p.name,
        "pool_type": p.pool_type,
        "min_workers": p.min_workers,
        "max_workers": p.max_workers,
        "current_workers": p.current_workers,
        "status": p.status,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    } for p in pools]


@router.post("/runtime/pools", status_code=status.HTTP_201_CREATED)
def create_runtime_pool(tenant_id: UUID, payload: RuntimePoolCreateIn, db: Db):
    pool = RuntimePool(
        tenant_id=tenant_id,
        name=payload.name,
        pool_type=payload.pool_type,
        min_workers=payload.min_workers,
        max_workers=payload.max_workers,
        current_workers=payload.current_workers,
        status=payload.status,
    )
    db.add(pool)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="RUNTIME_POOL_CREATED",
        target_type="RUNTIME_POOL",
        target_id=str(pool.id),
        tenant_id=str(tenant_id),
        details={"name": pool.name, "workers": pool.current_workers},
    )
    return {
        "id": str(pool.id),
        "name": pool.name,
        "pool_type": pool.pool_type,
        "current_workers": pool.current_workers,
        "status": pool.status
    }


@router.patch("/runtime/pools/{pool_id}")
def update_runtime_pool(tenant_id: UUID, pool_id: UUID, payload: RuntimePoolUpdateIn, db: Db):
    pool = db.get(RuntimePool, pool_id)
    if not pool or pool.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Runtime pool not found.")
    if payload.name is not None: pool.name = payload.name
    if payload.min_workers is not None: pool.min_workers = payload.min_workers
    if payload.max_workers is not None: pool.max_workers = payload.max_workers
    if payload.current_workers is not None: pool.current_workers = payload.current_workers
    if payload.status is not None: pool.status = payload.status
    db.flush()
    log_control_plane_audit(
        db=db,
        action="RUNTIME_POOL_UPDATED",
        target_type="RUNTIME_POOL",
        target_id=str(pool_id),
        tenant_id=str(tenant_id),
        details={"name": pool.name, "current_workers": pool.current_workers},
    )
    return {"id": str(pool.id), "name": pool.name, "current_workers": pool.current_workers, "status": pool.status}


@router.delete("/runtime/pools/{pool_id}")
def delete_runtime_pool(tenant_id: UUID, pool_id: UUID, db: Db):
    pool = db.get(RuntimePool, pool_id)
    if not pool or pool.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Runtime pool not found.")
    name = pool.name
    db.delete(pool)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="RUNTIME_POOL_DELETED",
        target_type="RUNTIME_POOL",
        target_id=str(pool_id),
        tenant_id=str(tenant_id),
        details={"name": name},
    )
    return {"status": "DELETED", "id": str(pool_id)}


# Maintenance Windows
class MaintenanceCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: str | None = None
    start_time: datetime
    end_time: datetime
    timezone: str = Field("UTC", max_length=50)
    scope: str = Field("FOLDER", max_length=50)
    policy: str = Field("BLOCK_NEW", max_length=50)
    status: str = Field("SCHEDULED", max_length=50)
    folder_id: UUID | None = None


class MaintenanceUpdateIn(BaseModel):
    name: str | None = None
    description: str | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None
    policy: str | None = None
    status: str | None = None


@router.get("/maintenance")
def list_maintenance_windows(tenant_id: UUID, db: Db, folder_id: UUID | None = None):
    stmt = select(MaintenanceWindow).where(MaintenanceWindow.tenant_id == tenant_id).order_by(MaintenanceWindow.start_time.asc())
    windows = db.scalars(stmt).all()
    return [{
        "id": str(m.id),
        "name": m.name,
        "description": m.description,
        "start_time": m.start_time.isoformat() if m.start_time else None,
        "end_time": m.end_time.isoformat() if m.end_time else None,
        "timezone": m.timezone,
        "scope": m.scope,
        "policy": m.policy,
        "status": m.status,
        "created_at": m.created_at.isoformat() if m.created_at else None,
    } for m in windows]


@router.post("/maintenance", status_code=status.HTTP_201_CREATED)
def create_maintenance_window(tenant_id: UUID, payload: MaintenanceCreateIn, db: Db):
    maint = MaintenanceWindow(
        tenant_id=tenant_id,
        name=payload.name,
        description=payload.description,
        start_time=payload.start_time,
        end_time=payload.end_time,
        timezone=payload.timezone,
        scope=payload.scope,
        policy=payload.policy,
        status=payload.status,
    )
    db.add(maint)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="MAINTENANCE_SCHEDULED",
        target_type="MAINTENANCE_WINDOW",
        target_id=str(maint.id),
        tenant_id=str(tenant_id),
        details={"name": maint.name, "policy": maint.policy, "start_time": maint.start_time.isoformat()},
    )
    return {
        "id": str(maint.id),
        "name": maint.name,
        "policy": maint.policy,
        "status": maint.status,
        "start_time": maint.start_time.isoformat(),
        "end_time": maint.end_time.isoformat(),
    }


@router.patch("/maintenance/{window_id}")
def update_maintenance_window(tenant_id: UUID, window_id: UUID, payload: MaintenanceUpdateIn, db: Db):
    maint = db.get(MaintenanceWindow, window_id)
    if not maint or maint.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Maintenance window not found.")
    if payload.name is not None: maint.name = payload.name
    if payload.description is not None: maint.description = payload.description
    if payload.start_time is not None: maint.start_time = payload.start_time
    if payload.end_time is not None: maint.end_time = payload.end_time
    if payload.policy is not None: maint.policy = payload.policy
    if payload.status is not None: maint.status = payload.status
    db.flush()
    log_control_plane_audit(
        db=db,
        action="MAINTENANCE_UPDATED",
        target_type="MAINTENANCE_WINDOW",
        target_id=str(window_id),
        tenant_id=str(tenant_id),
        details={"name": maint.name, "status": maint.status},
    )
    return {"id": str(maint.id), "name": maint.name, "status": maint.status}


@router.delete("/maintenance/{window_id}")
def cancel_maintenance_window(tenant_id: UUID, window_id: UUID, db: Db):
    maint = db.get(MaintenanceWindow, window_id)
    if not maint or maint.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Maintenance window not found.")
    name = maint.name
    db.delete(maint)
    db.flush()
    log_control_plane_audit(
        db=db,
        action="MAINTENANCE_CANCELLED",
        target_type="MAINTENANCE_WINDOW",
        target_id=str(window_id),
        tenant_id=str(tenant_id),
        details={"name": name},
    )
    return {"status": "CANCELLED", "id": str(window_id)}


# Governance Access Control
class AccessGrantIn(BaseModel):
    user_email: str
    principal_name: str
    role: str = "EDITOR"
    scope_type: str = "FOLDER"
    scope_id: UUID | None = None
    environment_overrides: str = "DEV (Author)"


@router.get("/governance/access")
def list_governance_access(tenant_id: UUID, db: Db, folder_id: UUID | None = None):
    results = []
    # 1. Folder memberships if folder_id is passed
    if folder_id:
        f_stmt = select(FolderMembership, User).join(User, FolderMembership.user_id == User.id).where(FolderMembership.folder_id == folder_id)
        f_rows = db.execute(f_stmt).all()
        for fm, u in f_rows:
            name = u.display_name or "Folder Operator"
            results.append({
                "id": str(fm.id),
                "user_id": str(u.id),
                "principal_name": name,
                "email": f"{name.lower().replace(' ', '.')}@citi.com",
                "inherited_scope": "Folder",
                "effective_role": fm.role,
                "environment_overrides": "DEV (Author), UAT (Deployer)",
                "status": "Active",
            })
    # 2. Tenant memberships
    t_stmt = select(TenantMembership, User).join(User, TenantMembership.user_id == User.id).where(TenantMembership.tenant_id == tenant_id)
    t_rows = db.execute(t_stmt).all()
    for tm, u in t_rows:
        name = u.display_name or "Tenant Operator"
        role = "ADMIN" if "Admin" in name else "OWNER" if "Ratheesh" in name else "EDITOR"
        results.append({
            "id": str(tm.id),
            "user_id": str(u.id),
            "principal_name": name,
            "email": f"{name.lower().replace(' ', '.')}@citi.com",
            "inherited_scope": "Tenant",
            "effective_role": role,
            "environment_overrides": "DEV (Admin), PROD (Release Approver)" if role in ("OWNER", "ADMIN") else "DEV (Author)",
            "status": "Active" if tm.status == "ACTIVE" else "Inactive",
        })
    return results


@router.post("/governance/access", status_code=status.HTTP_201_CREATED)
def grant_governance_access(tenant_id: UUID, payload: AccessGrantIn, db: Db):
    name = payload.principal_name or payload.user_email.split("@")[0]
    user = db.scalar(select(User).where(User.display_name == name))
    if not user:
        user = User(
            display_name=name,
            status="ACTIVE",
        )
        db.add(user)
        db.flush()

    if payload.scope_type == "FOLDER" and payload.scope_id:
        m = FolderMembership(
            tenant_id=tenant_id,
            folder_id=payload.scope_id,
            user_id=user.id,
            role=payload.role or "EDITOR",
        )
        db.add(m)
        db.flush()
        m_id = m.id
    else:
        existing_tm = db.scalar(select(TenantMembership).where(TenantMembership.tenant_id == tenant_id, TenantMembership.user_id == user.id))
        if not existing_tm:
            tm = TenantMembership(
                tenant_id=tenant_id,
                user_id=user.id,
                status="ACTIVE",
            )
            db.add(tm)
            db.flush()
            m_id = tm.id
        else:
            m_id = existing_tm.id

    log_control_plane_audit(
        db=db,
        action="ACCESS_GRANTED",
        target_type="MEMBERSHIP",
        target_id=str(m_id),
        tenant_id=str(tenant_id),
        details={"user_email": payload.user_email, "role": payload.role, "scope": payload.scope_type},
    )
    return {"id": str(m_id), "principal_name": name, "role": payload.role}


@router.delete("/governance/access/{membership_id}")
def revoke_governance_access(tenant_id: UUID, membership_id: UUID, db: Db):
    fm = db.get(FolderMembership, membership_id)
    if fm and fm.tenant_id == tenant_id:
        db.delete(fm)
        db.flush()
    else:
        tm = db.get(TenantMembership, membership_id)
        if tm and tm.tenant_id == tenant_id:
            db.delete(tm)
            db.flush()
    log_control_plane_audit(
        db=db,
        action="ACCESS_REVOKED",
        target_type="MEMBERSHIP",
        target_id=str(membership_id),
        tenant_id=str(tenant_id),
        details={},
    )
    return {"status": "REVOKED"}
'''

with open(file_path, "w", encoding="utf-8") as f:
    f.write(prefix + suffix)

print("Successfully updated control_plane.py backend CRUD endpoints!")
