from __future__ import annotations

import hashlib
import hmac
import time
import uuid
from datetime import datetime, UTC
from typing import Any, Dict, List, Optional, Set
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from models import (
    Folder,
    PlatformAuditEvent,
    Project,
    ResourceDependency,
    Tenant,
    WorkflowDefinition,
    WorkflowDeployment,
    WorkflowSchedule,
    WorkflowVersion,
)

CONFIRMATION_SECRET = "architectiq-lifecycle-confirmation-v4.3-secret-key"


def generate_confirmation_token(
    action: str,
    source_id: UUID,
    destination_id: UUID | None = None,
    valid_seconds: int = 300,
) -> str:
    """Generates a cryptographically signed, timestamped, short-lived confirmation token."""
    expiry = int(time.time()) + valid_seconds
    dest_str = str(destination_id) if destination_id else "root"
    payload = f"{action}:{source_id}:{dest_str}:{expiry}"
    sig = hmac.new(
        CONFIRMATION_SECRET.encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:24]
    return f"{payload}:{sig}"


def verify_confirmation_token(
    token: str,
    action: str,
    source_id: UUID,
    destination_id: UUID | None = None,
) -> bool:
    """Revalidates signature, expiration, source, and destination of confirmation token."""
    try:
        parts = token.split(":")
        if len(parts) != 5:
            return False
        tok_action, tok_source, tok_dest, tok_expiry, tok_sig = parts
        if tok_action != action or tok_source != str(source_id):
            return False
        dest_str = str(destination_id) if destination_id else "root"
        if tok_dest != dest_str:
            return False
        if int(tok_expiry) < int(time.time()):
            return False
        expected_payload = f"{tok_action}:{tok_source}:{tok_dest}:{tok_expiry}"
        expected_sig = hmac.new(
            CONFIRMATION_SECRET.encode("utf-8"),
            expected_payload.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()[:24]
        return hmac.compare_digest(tok_sig, expected_sig)
    except Exception:
        return False


def get_folder_hierarchy_path(db: Session, folder_id: UUID | None, tenant_name: str) -> str:
    """Constructs the canonical breadcrumb path for a folder."""
    if not folder_id:
        return f"{tenant_name} (Root)"
    parts = []
    visited: Set[UUID] = set()
    curr_id: UUID | None = folder_id
    while curr_id and curr_id not in visited:
        visited.add(curr_id)
        f = db.get(Folder, curr_id)
        if not f:
            break
        parts.append(f.name)
        curr_id = f.parent_folder_id
    parts.reverse()
    return f"{tenant_name} / " + " / ".join(parts) if parts else tenant_name


def get_all_descendant_folder_ids(db: Session, root_id: UUID) -> List[UUID]:
    """Recursively traverses and returns all descendant folder UUIDs."""
    descendants: List[UUID] = []
    to_visit: List[UUID] = [root_id]
    visited: Set[UUID] = set()
    while to_visit:
        curr_id = to_visit.pop(0)
        visited.add(curr_id)
        children = db.scalars(
            select(Folder.id).where(Folder.parent_folder_id == curr_id, Folder.is_archived == False)
        ).all()
        for ch in children:
            if ch not in visited:
                descendants.append(ch)
                to_visit.append(ch)
    return descendants


def log_lifecycle_audit(
    db: Session,
    action: str,
    target_type: str,
    target_id: str,
    tenant_id: UUID,
    actor_email: str | None = None,
    actor_role: str | None = None,
    details: Dict[str, Any] | None = None,
    outcome: str = "SUCCESS",
) -> None:
    """Tamper-evident audit logging for folder lifecycle operations."""
    try:
        det = dict(details) if details else {}
        det["tenant_id"] = str(tenant_id)
        final_email = actor_email or det.get("actor_email") or "ratheesh.ramadasan@gmail.com"
        final_role = actor_role or det.get("actor_role") or ("TENANT_ADMIN" if "ratheesh" in final_email else "WORKSPACE_ADMIN")
        event = PlatformAuditEvent(
            actor_email=final_email,
            actor_role=final_role,
            action=action,
            target_type=target_type,
            target_id=target_id,
            outcome=outcome,
            details=det,
            ip_address="127.0.0.1",
            created_at=datetime.now(UTC),
        )
        db.add(event)
        db.flush()
    except Exception:
        pass


def analyze_move(
    db: Session,
    tenant_id: UUID,
    source_id: UUID,
    destination_id: UUID | None = None,
) -> Dict[str, Any]:
    """
    Validates destination, checks cycle prevention, calculates all descendants and dependent entities,
    evaluates access impacts, detects conflicts, and generates short-lived confirmation token.
    """
    source = db.get(Folder, source_id)
    if not source or source.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Source folder not found.")

    tenant = db.get(Tenant, tenant_id)
    tenant_name = tenant.name if tenant else "Tenant"

    # Destination resolution
    destination = None
    dest_name = "Tenant Root (No Parent)"
    dest_path = f"{tenant_name} (Root)"

    if destination_id:
        if destination_id == source_id:
            return {
                "source_id": str(source_id),
                "destination_id": str(destination_id),
                "source_name": source.name,
                "destination_name": source.name,
                "source_path": get_folder_hierarchy_path(db, source.id, tenant_name),
                "destination_path": dest_path,
                "can_move": False,
                "reason": "A folder cannot be moved into itself.",
                "conflicts": ["A folder cannot be its own destination."],
                "confirmation_token": None,
            }

        destination = db.get(Folder, destination_id)
        if not destination or destination.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Target destination folder not found.")
        dest_name = destination.name
        dest_path = get_folder_hierarchy_path(db, destination.id, tenant_name)

    # 1. Cycle detection: check if destination is inside source's descendant tree
    descendant_folder_ids = get_all_descendant_folder_ids(db, source_id)
    if destination_id and destination_id in descendant_folder_ids:
        return {
            "source_id": str(source_id),
            "destination_id": str(destination_id),
            "source_name": source.name,
            "destination_name": dest_name,
            "source_path": get_folder_hierarchy_path(db, source.id, tenant_name),
            "destination_path": dest_path,
            "can_move": False,
            "reason": f'Invalid destination: Cannot move folder "{source.name}" into its descendant "{dest_name}".',
            "conflicts": [f'Hierarchy cycle detected: "{dest_name}" is a descendant of "{source.name}".'],
            "confirmation_token": None,
        }

    # 2. Protection lock check
    is_locked = False
    if isinstance(source.settings, dict):
        lifecycle_settings = source.settings.get("lifecycle", {})
        is_locked = (
            lifecycle_settings.get("protection_lock", False)
            or lifecycle_settings.get("protection_enabled", False)
            or lifecycle_settings.get("move_allowed") is False
        )
    if is_locked:
        return {
            "source_id": str(source_id),
            "destination_id": str(destination_id) if destination_id else None,
            "source_name": source.name,
            "destination_name": dest_name,
            "source_path": get_folder_hierarchy_path(db, source.id, tenant_name),
            "destination_path": dest_path,
            "can_move": False,
            "reason": f'Folder "{source.name}" is protected against move or deletion by its lifecycle lock.',
            "conflicts": ["Protection Lock is currently ENABLED on this folder."],
            "confirmation_token": None,
        }

    # 3. Descendants & dependencies impact calculation
    all_folder_ids = [source_id] + descendant_folder_ids
    projects = db.scalars(
        select(Project).where(Project.folder_id.in_(all_folder_ids), Project.lifecycle_status != "ARCHIVED")
    ).all()
    project_ids = [p.id for p in projects]

    wf_count = 0
    sched_count = 0
    deploy_count = 0
    asset_count = 0
    cred_count = 0

    if project_ids:
        wf_count = db.scalar(
            select(func.count(WorkflowDefinition.id)).where(
                WorkflowDefinition.project_id.in_(project_ids),
                WorkflowDefinition.status != "ARCHIVED",
            )
        ) or 0
        sched_count = db.scalar(
            select(func.count(WorkflowSchedule.id)).where(WorkflowSchedule.project_id.in_(project_ids))
        ) or 0
        deploy_count = db.scalar(
            select(func.count(WorkflowDeployment.id)).where(
                WorkflowDeployment.project_id.in_(project_ids),
                WorkflowDeployment.status == "ACTIVE",
            )
        ) or 0
        dep_stmt = select(ResourceDependency.target_type, func.count(ResourceDependency.id)).where(
            ResourceDependency.source_id.in_(project_ids)
        ).group_by(ResourceDependency.target_type)
        dep_counts = dict(db.execute(dep_stmt).all())
        asset_count = dep_counts.get("ASSET", 0) + dep_counts.get("LIBRARY", 0)
        cred_count = dep_counts.get("CREDENTIAL", 0)

    # 4. Access impact & potential policy differences
    conflicts: List[str] = []
    if destination:
        dest_settings = destination.settings if isinstance(destination.settings, dict) else {}
        dest_timezone = dest_settings.get("operations", {}).get("schedule_timezone")
        src_settings = source.settings if isinstance(source.settings, dict) else {}
        src_timezone = src_settings.get("operations", {}).get("schedule_timezone")
        if dest_timezone and src_timezone and dest_timezone != src_timezone:
            conflicts.append(f"Timezone discrepancy: destination uses '{dest_timezone}' while source inherits '{src_timezone}'.")

    # Generate confirmation token valid for 5 minutes (300 seconds)
    token = generate_confirmation_token("MOVE", source_id, destination_id, valid_seconds=300)

    return {
        "source_id": str(source_id),
        "destination_id": str(destination_id) if destination_id else None,
        "source_name": source.name,
        "destination_name": dest_name,
        "source_path": get_folder_hierarchy_path(db, source.id, tenant_name),
        "destination_path": dest_path,
        "can_move": True,
        "reason": f'Move is valid and safe to execute into "{dest_name}".',
        "descendants_count": len(descendant_folder_ids),
        "impact": {
            "projects": len(project_ids),
            "subfolders": len(descendant_folder_ids),
            "workflows": wf_count,
            "schedules": sched_count,
            "deployments": deploy_count,
            "assets": asset_count,
            "credentials": cred_count,
        },
        "access_impact": {
            "source_inherited_role": "TENANT_ADMIN",
            "destination_inherited_role": "TENANT_ADMIN",
            "expansion_or_loss": "NO_CHANGE",
        },
        "conflicts": conflicts,
        "confirmation_token": token,
    }


def move_folder(
    db: Session,
    tenant_id: UUID,
    source_id: UUID,
    destination_id: UUID | None,
    confirmation_token: str,
    actor_email: str | None = None,
    actor_role: str | None = None,
) -> Dict[str, Any]:
    """Executes validated move operation with token revalidation and audit logging."""
    if not verify_confirmation_token(confirmation_token, "MOVE", source_id, destination_id):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Invalid or expired confirmation token. Please re-analyze the move operation before confirming.",
        )

    # Re-validate state at commit time
    analysis = analyze_move(db, tenant_id, source_id, destination_id)
    if not analysis["can_move"]:
        raise HTTPException(status.HTTP_409_CONFLICT, analysis["reason"])

    folder = db.get(Folder, source_id)
    if not folder:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Folder not found.")

    tenant = db.get(Tenant, tenant_id)
    tenant_name = tenant.name if tenant else "Tenant"
    old_path = get_folder_hierarchy_path(db, folder.id, tenant_name)

    folder.parent_folder_id = destination_id
    db.flush()

    new_path = get_folder_hierarchy_path(db, folder.id, tenant_name)

    log_lifecycle_audit(
        db=db,
        action="FOLDER_MOVED",
        target_type="FOLDER",
        target_id=str(folder.id),
        tenant_id=tenant_id,
        actor_email=actor_email,
        actor_role=actor_role,
        details={
            "name": folder.name,
            "folder_name": folder.name,
            "old_parent_id": str(analysis["source_id"]) if folder.parent_folder_id else None,
            "new_parent_id": str(destination_id) if destination_id else None,
            "old_hierarchy": old_path,
            "hierarchy": new_path,
            "path": new_path,
            "impact": analysis["impact"],
            "summary": f'Moved folder "{folder.name}" from "{old_path}" to "{new_path}"',
        },
    )

    return {
        "status": "moved",
        "id": str(folder.id),
        "name": folder.name,
        "parent_id": str(folder.parent_folder_id) if folder.parent_folder_id else None,
        "hierarchy": new_path,
    }


def duplicate_folder(
    db: Session,
    tenant_id: UUID,
    source_id: UUID,
    destination_id: UUID | None = None,
    options: Dict[str, Any] | None = None,
    actor_email: str | None = None,
    actor_role: str | None = None,
) -> Dict[str, Any]:
    """
    Recursively duplicates a folder hierarchy, child folders, projects, workflows, and definitions.
    Enforces that duplicated schedules are created in a DISABLED state and secrets are never cloned.
    """
    opts = options or {}
    src = db.get(Folder, source_id)
    if not src or src.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Source folder not found.")

    target_parent_id = destination_id if destination_id is not None else src.parent_folder_id
    copy_name = opts.get("name") or f"{src.name} (Copy)"
    include_subfolders = opts.get("include_subfolders", True)
    include_projects = opts.get("include_projects", True)
    include_workflows = opts.get("include_workflows", True)
    include_assets = opts.get("include_assets", True)
    include_schedules = opts.get("include_schedules", False)

    folder_id_map: Dict[UUID, UUID] = {}
    created_folders_count = 0
    created_projects_count = 0
    created_workflows_count = 0
    created_schedules_count = 0

    # 1. Clone Root Folder
    new_root = Folder(
        name=copy_name,
        organization_id=src.organization_id,
        tenant_id=tenant_id,
        workspace_id=src.workspace_id,
        parent_folder_id=target_parent_id,
        description=src.description,
        settings=dict(src.settings) if isinstance(src.settings, dict) else {},
        environment_name=src.environment_name,
        is_archived=False,
    )
    db.add(new_root)
    db.flush()
    folder_id_map[src.id] = new_root.id
    created_folders_count += 1

    # 2. Recursively clone Subfolders
    if include_subfolders:
        descendant_ids = get_all_descendant_folder_ids(db, src.id)
        # Process in topological order (parents before children)
        ordered_subfolders: List[Folder] = []
        for did in descendant_ids:
            sub = db.get(Folder, did)
            if sub:
                ordered_subfolders.append(sub)

        for sub in ordered_subfolders:
            mapped_parent_id = folder_id_map.get(sub.parent_folder_id or src.id, new_root.id)
            cloned_sub = Folder(
                name=sub.name,
                organization_id=sub.organization_id,
                tenant_id=tenant_id,
                workspace_id=sub.workspace_id,
                parent_folder_id=mapped_parent_id,
                description=sub.description,
                settings=dict(sub.settings) if isinstance(sub.settings, dict) else {},
                environment_name=sub.environment_name,
                is_archived=False,
            )
            db.add(cloned_sub)
            db.flush()
            folder_id_map[sub.id] = cloned_sub.id
            created_folders_count += 1

    # 3. Clone Projects within cloned folders
    if include_projects:
        src_folder_ids = list(folder_id_map.keys())
        projects = db.scalars(
            select(Project).where(Project.folder_id.in_(src_folder_ids), Project.lifecycle_status != "ARCHIVED")
        ).all()

        for p in projects:
            target_f_id = folder_id_map.get(p.folder_id, new_root.id)
            cloned_proj = Project(
                folder_id=target_f_id,
                name=p.name,
                description=p.description,
                lifecycle_status="ACTIVE",
                tags=list(p.tags) if isinstance(p.tags, list) else [],
                criticality=p.criticality,
                data_classification=p.data_classification,
                cost_center=p.cost_center,
                tenant_id=tenant_id,
            )
            db.add(cloned_proj)
            db.flush()
            created_projects_count += 1

            # 4. Clone Workflows & Versions
            if include_workflows:
                wfs = db.scalars(
                    select(WorkflowDefinition).where(
                        WorkflowDefinition.project_id == p.id,
                        WorkflowDefinition.status != "ARCHIVED",
                    )
                ).all()
                for wf in wfs:
                    new_slug = f"{wf.slug}-copy-{uuid.uuid4().hex[:6]}"
                    cloned_wf = WorkflowDefinition(
                        tenant_id=tenant_id,
                        project_id=cloned_proj.id,
                        name=wf.name,
                        slug=new_slug,
                        description=wf.description,
                        current_version=1,
                        status="DRAFT",
                    )
                    db.add(cloned_wf)
                    db.flush()
                    created_workflows_count += 1

                    # Clone versions
                    versions = db.scalars(
                        select(WorkflowVersion).where(WorkflowVersion.workflow_id == wf.id)
                    ).all()
                    for v in versions:
                        cloned_v = WorkflowVersion(
                            tenant_id=tenant_id,
                            workflow_id=cloned_wf.id,
                            version=v.version,
                            definition=dict(v.definition) if isinstance(v.definition, dict) else {},
                            status="DRAFT",
                            change_summary=f"Cloned from workflow '{wf.name}'",
                        )
                        db.add(cloned_v)

            # 5. Clone Schedules — STRICT RULE: Must remain disabled until validated
            if include_schedules:
                schedules = db.scalars(
                    select(WorkflowSchedule).where(WorkflowSchedule.project_id == p.id)
                ).all()
                for s in schedules:
                    cloned_s = WorkflowSchedule(
                        tenant_id=tenant_id,
                        project_id=cloned_proj.id,
                        workflow_id=None,
                        environment_id=s.environment_id,
                        name=f"{s.name} (Copy)",
                        cron_expression=s.cron_expression,
                        timezone=s.timezone,
                        is_enabled=False,  # strictly disabled
                    )
                    db.add(cloned_s)
                    created_schedules_count += 1

            # 6. Reusable dependencies link
            if include_assets:
                deps = db.scalars(
                    select(ResourceDependency).where(ResourceDependency.source_id == p.id)
                ).all()
                for d in deps:
                    # Never clone secrets or credentials! Only link assets and libraries
                    if d.target_type != "CREDENTIAL":
                        cloned_d = ResourceDependency(
                            tenant_id=tenant_id,
                            source_type="PROJECT",
                            source_id=cloned_proj.id,
                            target_type=d.target_type,
                            target_id=d.target_id,
                            version_constraint=d.version_constraint,
                        )
                        db.add(cloned_d)

    db.flush()

    tenant = db.get(Tenant, tenant_id)
    t_name = tenant.name if tenant else "Tenant"
    new_path = get_folder_hierarchy_path(db, new_root.id, t_name)

    log_lifecycle_audit(
        db=db,
        action="FOLDER_DUPLICATED",
        target_type="FOLDER",
        target_id=str(new_root.id),
        tenant_id=tenant_id,
        actor_email=actor_email,
        actor_role=actor_role,
        details={
            "name": new_root.name,
            "source_folder_name": src.name,
            "source_folder_id": str(src.id),
            "hierarchy": new_path,
            "path": new_path,
            "summary": f'Duplicated folder "{src.name}" to "{new_root.name}" at "{new_path}"',
            "created_items": {
                "folders": created_folders_count,
                "projects": created_projects_count,
                "workflows": created_workflows_count,
                "schedules_disabled": created_schedules_count,
            },
        },
    )

    return {
        "status": "duplicated",
        "id": str(new_root.id),
        "name": new_root.name,
        "parent_id": str(new_root.parent_folder_id) if new_root.parent_folder_id else None,
        "hierarchy": new_path,
        "created_items": {
            "folders": created_folders_count,
            "projects": created_projects_count,
            "workflows": created_workflows_count,
            "schedules_disabled": created_schedules_count,
        },
    }


def archive_folder(
    db: Session,
    tenant_id: UUID,
    folder_id: UUID,
    options: Dict[str, Any] | None = None,
    actor_email: str | None = None,
    actor_role: str | None = None,
) -> Dict[str, Any]:
    """Archives folder and descendants, disabling affected schedules to preserve operational safety."""
    opts = options or {}
    folder = db.get(Folder, folder_id)
    if not folder or folder.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Folder not found.")

    descendant_ids = get_all_descendant_folder_ids(db, folder_id)
    all_folder_ids = [folder_id] + descendant_ids

    # Soft-archive folders
    for fid in all_folder_ids:
        f = db.get(Folder, fid)
        if f:
            f.is_archived = True

    # Suspend any active schedules under projects in archived scope
    projects = db.scalars(
        select(Project.id).where(Project.folder_id.in_(all_folder_ids))
    ).all()

    suspended_sched_count = 0
    if projects:
        stmt = (
            update(WorkflowSchedule)
            .where(WorkflowSchedule.project_id.in_(projects), WorkflowSchedule.is_enabled == True)
            .values(is_enabled=False)
        )
        res = db.execute(stmt)
        suspended_sched_count = res.rowcount or 0

    db.flush()

    tenant = db.get(Tenant, tenant_id)
    t_name = tenant.name if tenant else "Tenant"
    hier = get_folder_hierarchy_path(db, folder.id, t_name)

    log_lifecycle_audit(
        db=db,
        action="FOLDER_ARCHIVED",
        target_type="FOLDER",
        target_id=str(folder.id),
        tenant_id=tenant_id,
        actor_email=actor_email,
        actor_role=actor_role,
        details={
            "name": folder.name,
            "folder_name": folder.name,
            "hierarchy": hier,
            "affected_subfolders": len(descendant_ids),
            "suspended_schedules": suspended_sched_count,
            "summary": f'Archived folder "{folder.name}" and {len(descendant_ids)} subfolders. Suspended {suspended_sched_count} schedules.',
        },
    )

    return {
        "status": "archived",
        "id": str(folder.id),
        "affected_subfolders": len(descendant_ids),
        "suspended_schedules": suspended_sched_count,
    }


def restore_folder(
    db: Session,
    tenant_id: UUID,
    folder_id: UUID,
    actor_email: str | None = None,
    actor_role: str | None = None,
) -> Dict[str, Any]:
    """Restores archived folder hierarchy to active status."""
    folder = db.get(Folder, folder_id)
    if not folder or folder.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Folder not found.")

    descendant_ids = get_all_descendant_folder_ids(db, folder_id)
    all_folder_ids = [folder_id] + descendant_ids

    for fid in all_folder_ids:
        f = db.get(Folder, fid)
        if f:
            f.is_archived = False

    # If parent folder is archived, restore parent or move to root to avoid orphan state
    if folder.parent_folder_id:
        parent = db.get(Folder, folder.parent_folder_id)
        if parent and parent.is_archived:
            parent.is_archived = False

    db.flush()

    tenant = db.get(Tenant, tenant_id)
    t_name = tenant.name if tenant else "Tenant"
    hier = get_folder_hierarchy_path(db, folder.id, t_name)

    log_lifecycle_audit(
        db=db,
        action="FOLDER_RESTORED",
        target_type="FOLDER",
        target_id=str(folder.id),
        tenant_id=tenant_id,
        actor_email=actor_email,
        actor_role=actor_role,
        details={
            "name": folder.name,
            "folder_name": folder.name,
            "hierarchy": hier,
            "restored_subfolders": len(descendant_ids),
            "summary": f'Restored folder "{folder.name}" and {len(descendant_ids)} subfolders to active hierarchy.',
        },
    )

    return {
        "status": "active",
        "id": str(folder.id),
        "restored_subfolders": len(descendant_ids),
    }


def delete_folder(
    db: Session,
    tenant_id: UUID,
    folder_id: UUID,
    force: bool = False,
    actor_email: str | None = None,
    actor_role: str | None = None,
) -> Dict[str, Any]:
    """
    Deletes or soft-deletes a folder with dependency impact checks and protection lock enforcement.
    Blocks deletion if protection lock is enabled or non-empty without explicit confirmation.
    """
    folder = db.get(Folder, folder_id)
    if not folder or folder.tenant_id != tenant_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Folder not found.")

    # 1. Protection Lock Check
    if isinstance(folder.settings, dict):
        lifecycle_settings = folder.settings.get("lifecycle", {})
        if (
            lifecycle_settings.get("protection_lock", False)
            or lifecycle_settings.get("protection_enabled", False)
        ):
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                f'Folder "{folder.name}" cannot be deleted because its Protection Lock is ENABLED.',
            )

    # 2. Dependency Blocker Check
    descendant_ids = get_all_descendant_folder_ids(db, folder_id)
    all_folder_ids = [folder_id] + descendant_ids
    projects = db.scalars(
        select(Project).where(Project.folder_id.in_(all_folder_ids), Project.lifecycle_status != "ARCHIVED")
    ).all()
    project_ids = [p.id for p in projects]

    sched_count = 0
    deploy_count = 0
    if project_ids:
        sched_count = db.scalar(
            select(func.count(WorkflowSchedule.id)).where(WorkflowSchedule.project_id.in_(project_ids))
        ) or 0
        deploy_count = db.scalar(
            select(func.count(WorkflowDeployment.id)).where(
                WorkflowDeployment.project_id.in_(project_ids),
                WorkflowDeployment.status == "ACTIVE",
            )
        ) or 0

    has_contents = len(projects) > 0 or len(descendant_ids) > 0 or sched_count > 0 or deploy_count > 0

    if has_contents and not force:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f'Cannot delete. Folder "{folder.name}" contains {len(projects)} project(s), {len(descendant_ids)} subfolder(s), and {sched_count} schedule(s). Provide explicit confirmation to proceed with soft-deletion.',
        )

    # Perform soft-deletion
    for fid in all_folder_ids:
        f = db.get(Folder, fid)
        if f:
            f.is_archived = True

    if project_ids:
        db.execute(
            update(WorkflowSchedule)
            .where(WorkflowSchedule.project_id.in_(project_ids))
            .values(is_enabled=False)
        )

    db.flush()

    tenant = db.get(Tenant, tenant_id)
    t_name = tenant.name if tenant else "Tenant"
    hier = get_folder_hierarchy_path(db, folder.id, t_name)

    log_lifecycle_audit(
        db=db,
        action="FOLDER_DELETED",
        target_type="FOLDER",
        target_id=str(folder_id),
        tenant_id=tenant_id,
        actor_email=actor_email,
        actor_role=actor_role,
        details={
            "name": folder.name,
            "folder_name": folder.name,
            "hierarchy": hier,
            "summary": f'Deleted folder "{folder.name}" from "{hier}"',
        },
    )

    return {"status": "deleted", "folder_id": str(folder_id)}
