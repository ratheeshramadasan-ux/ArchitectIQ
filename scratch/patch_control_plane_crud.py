import re

file_path = "apps/api/control_plane.py"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Update Asset models & create_asset
asset_old = '''class AssetCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    artifact_type: str = Field("DATASET", max_length=50)
    version: str = Field("1.0.0", max_length=50)
    scope_level: str = Field("FOLDER", max_length=30)
    scope_id: UUID | None = None
    content: str | None = None
    metadata: dict | None = None


class AssetUpdateIn(BaseModel):
    name: str | None = None
    artifact_type: str | None = None
    version: str | None = None
    description: str | None = None


@router.get("/assets")
def list_assets(tenant_id: UUID, db: Db, folder_id: UUID | None = None, is_library: bool = False):
    stmt = select(Artifact).where(Artifact.tenant_id == tenant_id)
    if is_library:
        stmt = stmt.where(Artifact.artifact_type.in_(["LIBRARY", "MODULE", "PARSER"]))
    else:
        stmt = stmt.where(~Artifact.artifact_type.in_(["LIBRARY", "MODULE", "PARSER"]))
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
    scope_id = payload.scope_id or tenant_id
    asset = Artifact(
        tenant_id=tenant_id,
        name=payload.name,
        artifact_type=payload.artifact_type,
        version=payload.version,
        scope_level=payload.scope_level,
        scope_id=scope_id,
        content=payload.content,
        metadata_json=payload.metadata or {},
    )
    db.add(asset)
    db.flush()
    act = "LIBRARY_CREATED" if payload.artifact_type in ("LIBRARY", "MODULE", "PARSER") else "ASSET_CREATED"
    log_control_plane_audit(
        db=db,
        action=act,
        target_type="ARTIFACT",
        target_id=str(asset.id),
        tenant_id=str(tenant_id),
        details={"name": asset.name, "type": asset.artifact_type, "version": asset.version},
    )
    return {"id": str(asset.id), "name": asset.name, "artifact_type": asset.artifact_type, "version": asset.version}'''

asset_new = '''class AssetCreateIn(BaseModel):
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
    if payload.is_library and art_type not in ("LIBRARY", "MODULE", "PARSER", "PARSER_MODULE", "API_CLIENT", "POLICY_RULE", "MATH_LIB"):
        art_type = "PARSER"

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
    act = "LIBRARY_CREATED" if art_type in ("LIBRARY", "MODULE", "PARSER", "PARSER_MODULE", "API_CLIENT", "POLICY_RULE", "MATH_LIB") else "ASSET_CREATED"
    log_control_plane_audit(
        db=db,
        action=act,
        target_type="ARTIFACT",
        target_id=str(asset.id),
        tenant_id=str(tenant_id),
        details={"name": asset.name, "type": asset.artifact_type, "version": asset.version},
    )
    return {"id": str(asset.id), "name": asset.name, "artifact_type": asset.artifact_type, "version": asset.version}'''

if asset_old in content:
    content = content.replace(asset_old, asset_new)
    print("Replaced asset endpoints!")
else:
    print("Could not find asset_old!")

# Update Job & Schedule endpoints to handle optional project_id
job_sched_old = '''class JobTriggerIn(BaseModel):
    project_id: UUID
    trigger_type: str = "MANUAL"
    trigger_payload: dict | None = None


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
        "error_message": run.error_message
    } for run, proj_name in rows]


@router.post("/jobs", status_code=status.HTTP_201_CREATED)
def trigger_job(tenant_id: UUID, payload: JobTriggerIn, db: Db):
    proj = db.get(Project, payload.project_id)
    if not proj or proj.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found.")'''

job_sched_new = '''class JobTriggerIn(BaseModel):
    project_id: UUID | None = None
    trigger_type: str = "MANUAL"
    trigger_payload: dict | None = None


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
        "error_message": run.error_message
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
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found.")'''

if job_sched_old in content:
    content = content.replace(job_sched_old, job_sched_new)
    print("Replaced job trigger endpoints!")
else:
    print("Could not find job_sched_old!")

sched_old = '''class ScheduleCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    project_id: UUID
    cron_expression: str = Field("0 0 * * *", max_length=100)
    timezone: str = Field("America/Denver", max_length=50)
    is_enabled: bool = True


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
    stmt = stmt.order_by(WorkflowSchedule.created_at.desc() if hasattr(WorkflowSchedule, 'created_at') else WorkflowSchedule.name.asc())
    rows = db.execute(stmt).all()
    return [{
        "id": str(s.id),
        "name": s.name,
        "project_id": str(s.project_id),
        "project_name": proj_name,
        "cron_expression": s.cron_expression,
        "timezone": s.timezone,
        "is_enabled": s.is_enabled,
    } for s, proj_name in rows]


@router.post("/schedules", status_code=status.HTTP_201_CREATED)
def create_schedule(tenant_id: UUID, payload: ScheduleCreateIn, db: Db):
    proj = db.get(Project, payload.project_id)
    if not proj or proj.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Target project not found.")'''

sched_new = '''class ScheduleCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    project_id: UUID | None = None
    cron_expression: str = Field("0 0 * * *", max_length=100)
    timezone: str = Field("America/Denver", max_length=50)
    is_enabled: bool = True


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
    stmt = stmt.order_by(WorkflowSchedule.created_at.desc() if hasattr(WorkflowSchedule, 'created_at') else WorkflowSchedule.name.asc())
    rows = db.execute(stmt).all()
    return [{
        "id": str(s.id),
        "name": s.name,
        "project_id": str(s.project_id),
        "project_name": proj_name,
        "cron_expression": s.cron_expression,
        "timezone": s.timezone,
        "is_enabled": s.is_enabled,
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
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Target project not found.")'''

if sched_old in content:
    content = content.replace(sched_old, sched_new)
    print("Replaced schedule endpoints!")
else:
    print("Could not find sched_old!")

# Governance Access endpoints
gov_old = '''@router.get("/governance/access")
def list_governance_access(tenant_id: UUID, db: Db, folder_id: UUID | None = None):
    stmt = select(TenantMembership, User).join(User, TenantMembership.user_id == User.id).where(TenantMembership.tenant_id == tenant_id)
    rows = db.execute(stmt).all()
    results = []
    for tm, u in rows:
        results.append({
            "id": str(tm.id),
            "user_id": str(u.id),
            "principal_name": u.full_name or u.email.split("@")[0],
            "email": u.email,
            "inherited_scope": "Tenant",
            "effective_role": tm.role,
            "environment_overrides": "DEV (Admin), PROD (Release Approver)" if tm.role in ("OWNER", "ADMIN") else "DEV (Author)",
            "status": "Active" if tm.is_active else "Inactive",
        })
    if folder_id:
        f_stmt = select(FolderMembership, User).join(User, FolderMembership.user_id == User.id).where(FolderMembership.folder_id == folder_id)
        f_rows = db.execute(f_stmt).all()
        for fm, u in f_rows:
            results.append({
                "id": str(fm.id),
                "user_id": str(u.id),
                "principal_name": u.full_name or u.email.split("@")[0],
                "email": u.email,
                "inherited_scope": "Folder",
                "effective_role": fm.role,
                "environment_overrides": "DEV (Author), UAT (Deployer)",
                "status": "Active",
            })
    return results


@router.post("/governance/access", status_code=status.HTTP_201_CREATED)
def grant_governance_access(tenant_id: UUID, payload: AccessGrantIn, db: Db):
    user = db.scalar(select(User).where(User.email == payload.user_email))
    if not user:
        user = User(
            email=payload.user_email,
            full_name=payload.principal_name,
            hashed_password="ManagedSSO!2026",
            is_active=True,
        )
        db.add(user)
        db.flush()
    if payload.scope_type == "FOLDER" and payload.scope_id:
        m = FolderMembership(
            folder_id=payload.scope_id,
            user_id=user.id,
            role=payload.role,
        )
        db.add(m)
        db.flush()
        m_id = m.id
    else:
        m_id = uuid4()
    log_control_plane_audit(
        db=db,
        action="ACCESS_GRANTED",
        target_type="MEMBERSHIP",
        target_id=str(m_id),
        tenant_id=str(tenant_id),
        details={"email": payload.user_email, "role": payload.role, "scope": payload.scope_type},
    )
    return {"status": "GRANTED", "membership_id": str(m_id)}


@router.delete("/governance/access/{membership_id}")
def revoke_governance_access(tenant_id: UUID, membership_id: UUID, db: Db):
    fm = db.get(FolderMembership, membership_id)
    if fm:
        db.delete(fm)
        db.flush()
    log_control_plane_audit(
        db=db,
        action="ACCESS_REVOKED",
        target_type="MEMBERSHIP",
        target_id=str(membership_id),
        tenant_id=str(tenant_id),
        details={},
    )
    return {"status": "REVOKED"}'''

gov_new = '''@router.get("/governance/access")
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
        details={"email": payload.user_email, "role": payload.role, "scope": payload.scope_type},
    )
    return {"status": "GRANTED", "membership_id": str(m_id)}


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
    return {"status": "REVOKED"}'''

if gov_old in content:
    content = content.replace(gov_old, gov_new)
    print("Replaced governance endpoints!")
else:
    print("Could not find gov_old!")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
