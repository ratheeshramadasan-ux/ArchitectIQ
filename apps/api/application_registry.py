"""ArchitectIQ V4.3 — Centralized Application Registry & Configuration Inheritance Router.

Delivers:
- Centralized enterprise application registration (Web, Desktop, API, Terminal).
- Folder-level ownership and hierarchical inheritance down to descendant projects.
- Immutable configuration versioning with SHA-256 checksums.
- Project-specific configuration version bindings (eliminating uncontrolled change propagation).
- Dependency and direct/transitive impact analysis.
- Controlled project rollout (Selective, Phased, Canary) and instant rollback.
- Runtime configuration resolution and execution snapshot capture.
- Hardcoded configuration detection (CFG-001, CFG-002) with remediation recommendations.
"""
from __future__ import annotations

import hashlib
import json
import logging
import uuid
from datetime import UTC, datetime
from typing import Annotated, Any, Dict, List, Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from authentication import get_authorized_tenant_db
from models import (
    ApplicationConfigurationVersion,
    ApplicationDefinition,
    ApplicationDependency,
    ConfigurationRolloutPlan,
    ExecutionConfigurationSnapshot,
    Folder,
    Project,
    ProjectApplicationBinding,
    User,
    WorkflowDefinition,
)

logger = logging.getLogger("architectiq.application_registry")

router = APIRouter(prefix="/api/v1/tenants/{tenant_id}", tags=["Centralized Application Registry"])
Db = Annotated[Session, Depends(get_authorized_tenant_db)]


def utc_now() -> datetime:
    return datetime.now(UTC)


def compute_config_checksum(config: dict[str, Any]) -> str:
    serialized = json.dumps(config, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


# -----------------------------------------------------------------------------
# Schemas
# -----------------------------------------------------------------------------

class NamedEndpoint(BaseModel):
    id: str = Field(default_factory=lambda: f"ep-{uuid.uuid4().hex[:8]}")
    key: str
    name: str
    path: str
    method: str = "GET"
    description: Optional[str] = None


class RuntimeProfile(BaseModel):
    id: str = Field(default_factory=lambda: f"prof-{uuid.uuid4().hex[:8]}")
    name: str
    os: Literal["WINDOWS", "LINUX", "MACOS", "ALL"] = "WINDOWS"
    worker_pool: Optional[str] = "default"
    executable_path: str
    working_directory: Optional[str] = None
    launch_arguments: Optional[str] = None


class ApplicationCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    app_key: str = Field(..., min_length=2, max_length=100)
    app_type: Literal["WEB", "DESKTOP", "API", "TERMINAL", "VIRTUAL", "FILESYSTEM"] = "WEB"
    folder_id: Optional[UUID] = None
    project_id: Optional[UUID] = None
    description: Optional[str] = None
    business_criticality: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"] = "HIGH"
    data_classification: Literal["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED_PII"] = "CONFIDENTIAL"
    base_url: Optional[str] = None
    executable_path: Optional[str] = None
    named_endpoints: List[NamedEndpoint] = Field(default_factory=list)
    runtime_profiles: List[RuntimeProfile] = Field(default_factory=list)


class VersionPublishRequest(BaseModel):
    version: str = Field(..., min_length=2, max_length=30)
    change_description: str = Field(..., min_length=3, max_length=500)
    change_classification: Literal["COMPATIBLE", "POTENTIALLY_INCOMPATIBLE", "BREAKING"] = "COMPATIBLE"
    base_url: Optional[str] = None
    executable_path: Optional[str] = None
    named_endpoints: List[NamedEndpoint] = Field(default_factory=list)
    runtime_profiles: List[RuntimeProfile] = Field(default_factory=list)
    custom_config: Dict[str, Any] = Field(default_factory=dict)


class RolloutRequest(BaseModel):
    target_version: str = Field(..., min_length=2, max_length=30)
    target_environment: Literal["DEV", "TEST", "UAT", "CANARY", "PROD"] = "DEV"
    selected_project_ids: List[UUID] = Field(..., min_length=1)
    strategy: Literal["SELECTIVE", "PHASED", "CANARY", "ALL"] = "SELECTIVE"


class RollbackRequest(BaseModel):
    project_id: UUID
    environment: Literal["DEV", "TEST", "UAT", "CANARY", "PROD"] = "DEV"


class ResolveConfigRequest(BaseModel):
    app_key: Optional[str] = None
    application_id: Optional[UUID] = None
    endpoint_key: Optional[str] = None
    project_id: UUID
    environment: Literal["DEV", "TEST", "UAT", "CANARY", "PROD"] = "DEV"
    target_os: Optional[str] = "WINDOWS"


# -----------------------------------------------------------------------------
# Endpoints
# -----------------------------------------------------------------------------

@router.get("/applications")
def list_applications(
    tenant_id: UUID,
    db: Db,
    folder_id: Optional[UUID] = Query(None),
    project_id: Optional[UUID] = Query(None),
    app_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    """Lists applications available to a folder or project, including hierarchical inheritance."""
    # 1. Determine folder scope if project_id is given
    target_folder_ids: set[UUID] = set()
    if project_id:
        proj = db.scalar(select(Project).where(Project.id == project_id, Project.tenant_id == tenant_id))
        if proj and proj.folder_id:
            target_folder_ids.add(proj.folder_id)
            # Resolve ancestor folders for inheritance
            curr_folder_id = proj.folder_id
            while curr_folder_id:
                f_obj = db.scalar(select(Folder).where(Folder.id == curr_folder_id))
                if f_obj and f_obj.parent_folder_id:
                    target_folder_ids.add(f_obj.parent_folder_id)
                    curr_folder_id = f_obj.parent_folder_id
                else:
                    break
    elif folder_id:
        target_folder_ids.add(folder_id)
        curr_folder_id = folder_id
        while curr_folder_id:
            f_obj = db.scalar(select(Folder).where(Folder.id == curr_folder_id))
            if f_obj and f_obj.parent_folder_id:
                target_folder_ids.add(f_obj.parent_folder_id)
                curr_folder_id = f_obj.parent_folder_id
            else:
                break

    # 2. Build query: apps owned by tenant (global), ancestor folders, or specific project
    query = select(ApplicationDefinition).where(ApplicationDefinition.tenant_id == tenant_id)
    if target_folder_ids:
        # Include folder-owned, tenant-wide (folder_id is NULL), and project-specific
        conds = [
            ApplicationDefinition.folder_id.in_(target_folder_ids),
            ApplicationDefinition.folder_id.is_(None),
        ]
        if project_id:
            conds.append(ApplicationDefinition.project_id == project_id)
        query = query.where(or_(*conds))
    elif folder_id:
        query = query.where(or_(ApplicationDefinition.folder_id == folder_id, ApplicationDefinition.folder_id.is_(None)))

    if app_type:
        query = query.where(ApplicationDefinition.app_type == app_type.upper())
    if search:
        query = query.where(
            or_(
                ApplicationDefinition.name.ilike(f"%{search}%"),
                ApplicationDefinition.app_key.ilike(f"%{search}%"),
            )
        )

    apps = db.scalars(query.order_by(ApplicationDefinition.name)).all()

    # 3. Augment with version info, active bindings, and inheritance flag
    results = []
    for app in apps:
        is_inherited = False
        if folder_id and app.folder_id and app.folder_id != folder_id:
            is_inherited = True
        elif project_id and app.project_id != project_id:
            is_inherited = True

        # Check bound version for project if project_id is provided
        bound_ver = None
        if project_id:
            binding = db.scalar(
                select(ProjectApplicationBinding).where(
                    ProjectApplicationBinding.project_id == project_id,
                    ProjectApplicationBinding.application_id == app.id,
                )
            )
            if binding:
                ver_obj = db.scalar(
                    select(ApplicationConfigurationVersion).where(
                        ApplicationConfigurationVersion.id == binding.version_id
                    )
                )
                if ver_obj:
                    bound_ver = ver_obj.version

        # Dependent projects count
        dep_count = db.scalar(
            select(func.count(func.distinct(ApplicationDependency.project_id))).where(
                ApplicationDependency.application_id == app.id
            )
        ) or 0

        results.append({
            "id": str(app.id),
            "name": app.name,
            "app_key": app.app_key,
            "app_type": app.app_type,
            "description": app.description,
            "business_criticality": app.business_criticality,
            "data_classification": app.data_classification,
            "status": app.status,
            "current_version": app.current_version,
            "bound_version": bound_ver or app.current_version,
            "folder_id": str(app.folder_id) if app.folder_id else None,
            "project_id": str(app.project_id) if app.project_id else None,
            "is_inherited": is_inherited,
            "dependent_projects_count": dep_count,
            "created_at": app.created_at.isoformat() if app.created_at else None,
            "updated_at": app.updated_at.isoformat() if app.updated_at else None,
        })

    return {"applications": results, "total": len(results)}


@router.post("/applications", status_code=status.HTTP_201_CREATED)
def create_application(
    tenant_id: UUID,
    payload: ApplicationCreate,
    db: Db,
):
    """Registers a new application centrally at folder or project scope and publishes initial V1.0 configuration."""
    # 1. Enforce unique app_key within tenant
    existing = db.scalar(
        select(ApplicationDefinition).where(
            ApplicationDefinition.tenant_id == tenant_id,
            ApplicationDefinition.app_key == payload.app_key.strip().upper(),
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Application with key '{payload.app_key}' already exists in this tenant.",
        )

    # 2. Create Application Definition
    app = ApplicationDefinition(
        tenant_id=tenant_id,
        folder_id=payload.folder_id,
        project_id=payload.project_id,
        name=payload.name.strip(),
        app_key=payload.app_key.strip().upper(),
        app_type=payload.app_type,
        description=payload.description,
        business_criticality=payload.business_criticality,
        data_classification=payload.data_classification,
        status="ACTIVE",
        current_version="V1.0",
        created_at=utc_now(),
        updated_at=utc_now(),
    )
    db.add(app)
    db.flush()

    # 3. Create Initial V1.0 Configuration Version
    initial_config = {
        "base_url": payload.base_url,
        "executable_path": payload.executable_path,
        "named_endpoints": [ep.model_dump() for ep in payload.named_endpoints],
        "runtime_profiles": [prof.model_dump() for prof in payload.runtime_profiles],
    }
    checksum = compute_config_checksum(initial_config)

    v1 = ApplicationConfigurationVersion(
        application_id=app.id,
        version="V1.0",
        change_description="Initial application registration",
        change_classification="COMPATIBLE",
        configuration=initial_config,
        checksum=checksum,
        is_published=True,
        published_at=utc_now(),
        created_at=utc_now(),
    )
    db.add(v1)
    db.flush()

    # 4. If project_id provided, bind it to V1.0
    if payload.project_id:
        binding = ProjectApplicationBinding(
            tenant_id=tenant_id,
            project_id=payload.project_id,
            application_id=app.id,
            version_id=v1.id,
            environment="DEV",
            binding_status="ACTIVE",
            adopted_at=utc_now(),
            created_at=utc_now(),
            updated_at=utc_now(),
        )
        db.add(binding)
        db.flush()

    db.commit()
    db.refresh(app)

    return {
        "id": str(app.id),
        "name": app.name,
        "app_key": app.app_key,
        "current_version": app.current_version,
        "checksum": checksum,
        "status": app.status,
    }


@router.get("/applications/{app_id}")
def get_application(
    tenant_id: UUID,
    app_id: UUID,
    db: Db,
):
    """Retrieves full application details including current configuration and published version list."""
    app = db.scalar(
        select(ApplicationDefinition).where(
            ApplicationDefinition.id == app_id,
            ApplicationDefinition.tenant_id == tenant_id,
        )
    )
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    # Get all published versions
    versions = db.scalars(
        select(ApplicationConfigurationVersion)
        .where(ApplicationConfigurationVersion.application_id == app.id)
        .order_by(desc(ApplicationConfigurationVersion.created_at))
    ).all()

    # Current active configuration version
    curr_ver = next((v for v in versions if v.version == app.current_version), versions[0] if versions else None)

    return {
        "id": str(app.id),
        "name": app.name,
        "app_key": app.app_key,
        "app_type": app.app_type,
        "description": app.description,
        "business_criticality": app.business_criticality,
        "data_classification": app.data_classification,
        "status": app.status,
        "current_version": app.current_version,
        "folder_id": str(app.folder_id) if app.folder_id else None,
        "project_id": str(app.project_id) if app.project_id else None,
        "active_configuration": curr_ver.configuration if curr_ver else {},
        "active_checksum": curr_ver.checksum if curr_ver else None,
        "versions": [
            {
                "id": str(v.id),
                "version": v.version,
                "change_description": v.change_description,
                "change_classification": v.change_classification,
                "checksum": v.checksum,
                "is_published": v.is_published,
                "published_at": v.published_at.isoformat() if v.published_at else None,
            }
            for v in versions
        ],
    }


@router.post("/applications/{app_id}/versions", status_code=status.HTTP_201_CREATED)
def publish_application_version(
    tenant_id: UUID,
    app_id: UUID,
    payload: VersionPublishRequest,
    db: Db,
):
    """Publishes a new immutable application configuration version.
    
    IMPORTANT: This updates the application's published candidate version,
    but DOES NOT automatically mutate existing project bindings, ensuring
    controlled, decentral adoption!
    """
    app = db.scalar(
        select(ApplicationDefinition).where(
            ApplicationDefinition.id == app_id,
            ApplicationDefinition.tenant_id == tenant_id,
        )
    )
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    # Check version doesn't already exist
    existing_ver = db.scalar(
        select(ApplicationConfigurationVersion).where(
            ApplicationConfigurationVersion.application_id == app.id,
            ApplicationConfigurationVersion.version == payload.version.strip().upper(),
        )
    )
    if existing_ver:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Version '{payload.version}' has already been published for this application and is immutable.",
        )

    config_data = {
        "base_url": payload.base_url,
        "executable_path": payload.executable_path,
        "named_endpoints": [ep.model_dump() for ep in payload.named_endpoints],
        "runtime_profiles": [prof.model_dump() for prof in payload.runtime_profiles],
        **payload.custom_config,
    }
    checksum = compute_config_checksum(config_data)

    new_ver = ApplicationConfigurationVersion(
        application_id=app.id,
        version=payload.version.strip().upper(),
        change_description=payload.change_description.strip(),
        change_classification=payload.change_classification,
        configuration=config_data,
        checksum=checksum,
        is_published=True,
        published_at=utc_now(),
        created_at=utc_now(),
    )
    db.add(new_ver)

    # Update app current_version marker (latest candidate)
    app.current_version = new_ver.version
    app.updated_at = utc_now()

    db.commit()
    db.refresh(new_ver)

    return {
        "version_id": str(new_ver.id),
        "version": new_ver.version,
        "checksum": checksum,
        "change_classification": new_ver.change_classification,
        "published_at": new_ver.published_at.isoformat(),
        "message": f"Version {new_ver.version} published. Existing projects remain on their bound versions until rollout.",
    }


@router.get("/applications/{app_id}/impact-analysis")
def get_impact_analysis(
    tenant_id: UUID,
    app_id: UUID,
    db: Db,
    target_version: Optional[str] = Query(None),
):
    """Calculates comprehensive direct and transitive dependency impact across all projects."""
    app = db.scalar(
        select(ApplicationDefinition).where(
            ApplicationDefinition.id == app_id,
            ApplicationDefinition.tenant_id == tenant_id,
        )
    )
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    target_ver = target_version or app.current_version

    # 1. Find all dependencies registered for this application
    deps = db.scalars(
        select(ApplicationDependency).where(ApplicationDependency.application_id == app.id)
    ).all()

    # 2. Find all projects currently bound to any version of this application
    bindings = db.scalars(
        select(ProjectApplicationBinding).where(ProjectApplicationBinding.application_id == app.id)
    ).all()

    bound_projects_map: Dict[UUID, ProjectApplicationBinding] = {b.project_id: b for b in bindings}

    # 3. Query all projects in the tenant that have access
    all_projects = db.scalars(
        select(Project).where(Project.tenant_id == tenant_id, Project.lifecycle_status == "ACTIVE")
    ).all()

    # Get version lookup
    versions = {
        v.id: v.version
        for v in db.scalars(
            select(ApplicationConfigurationVersion).where(
                ApplicationConfigurationVersion.application_id == app.id
            )
        ).all()
    }

    project_items = []
    total_affected_workflows = 0

    for p in all_projects:
        # Check if project has direct dependencies or bindings
        p_deps = [d for d in deps if d.project_id == p.id]
        binding = bound_projects_map.get(p.id)

        # Count workflows
        wf_count = len(set(d.consumer_id for d in p_deps if d.consumer_type == "WORKFLOW"))
        if not wf_count and binding:
            wf_count = db.scalar(
                select(func.count(WorkflowDefinition.id)).where(WorkflowDefinition.project_id == p.id)
            ) or 0

        current_ver = versions.get(binding.version_id, "V1.0") if binding else "V1.0"
        needs_migration = current_ver != target_ver

        if p_deps or binding or needs_migration:
            total_affected_workflows += wf_count
            project_items.append({
                "project_id": str(p.id),
                "project_name": p.name,
                "current_bound_version": current_ver,
                "target_version": target_ver,
                "dependent_workflows_count": wf_count,
                "dependent_activities_count": len(p_deps),
                "is_adopted": current_ver == target_ver,
                "criticality": p.criticality,
                "eligible_for_rollout": needs_migration,
            })

    adopted_count = sum(1 for pi in project_items if pi["is_adopted"])
    total_projects = len(project_items)
    adoption_pct = round((adopted_count / total_projects * 100), 1) if total_projects else 100.0

    return {
        "application_id": str(app.id),
        "application_name": app.name,
        "app_key": app.app_key,
        "target_version": target_ver,
        "total_impacted_projects": total_projects,
        "adopted_projects_count": adopted_count,
        "pending_migration_count": total_projects - adopted_count,
        "adoption_percentage": adoption_pct,
        "total_impacted_workflows": total_affected_workflows,
        "projects": project_items,
    }


@router.post("/applications/{app_id}/rollout")
def execute_controlled_rollout(
    tenant_id: UUID,
    app_id: UUID,
    payload: RolloutRequest,
    db: Db,
):
    """Executes a controlled rollout of target_version to selected projects.
    
    Atomically updates ProjectApplicationBinding, recording previous_version_id
    for instant rollback resilience.
    """
    app = db.scalar(
        select(ApplicationDefinition).where(
            ApplicationDefinition.id == app_id,
            ApplicationDefinition.tenant_id == tenant_id,
        )
    )
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    target_ver_obj = db.scalar(
        select(ApplicationConfigurationVersion).where(
            ApplicationConfigurationVersion.application_id == app.id,
            ApplicationConfigurationVersion.version == payload.target_version.strip().upper(),
        )
    )
    if not target_ver_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Target version '{payload.target_version}' does not exist for this application.",
        )

    # Create Rollout Record
    plan = ConfigurationRolloutPlan(
        tenant_id=tenant_id,
        application_id=app.id,
        source_version=app.current_version,
        target_version=target_ver_obj.version,
        target_environment=payload.target_environment,
        strategy=payload.strategy,
        selected_project_ids=[str(pid) for pid in payload.selected_project_ids],
        status="COMPLETED",
        created_at=utc_now(),
        updated_at=utc_now(),
    )
    db.add(plan)

    updated_count = 0
    for pid in payload.selected_project_ids:
        binding = db.scalar(
            select(ProjectApplicationBinding).where(
                ProjectApplicationBinding.project_id == pid,
                ProjectApplicationBinding.application_id == app.id,
                ProjectApplicationBinding.environment == payload.target_environment,
            )
        )
        if binding:
            binding.previous_version_id = binding.version_id
            binding.version_id = target_ver_obj.id
            binding.binding_status = "ACTIVE"
            binding.adopted_at = utc_now()
            binding.updated_at = utc_now()
        else:
            binding = ProjectApplicationBinding(
                tenant_id=tenant_id,
                project_id=pid,
                application_id=app.id,
                version_id=target_ver_obj.id,
                environment=payload.target_environment,
                binding_status="ACTIVE",
                adopted_at=utc_now(),
                created_at=utc_now(),
                updated_at=utc_now(),
            )
            db.add(binding)
        updated_count += 1

    db.commit()

    return {
        "rollout_id": str(plan.id),
        "application_name": app.name,
        "target_version": target_ver_obj.version,
        "environment": payload.target_environment,
        "migrated_projects_count": updated_count,
        "status": "SUCCESS",
        "message": f"Successfully activated {target_ver_obj.version} across {updated_count} selected project(s).",
    }


@router.post("/applications/{app_id}/rollback")
def execute_rollback(
    tenant_id: UUID,
    app_id: UUID,
    payload: RollbackRequest,
    db: Db,
):
    """Rolls back an individual project's configuration binding to its previous version."""
    binding = db.scalar(
        select(ProjectApplicationBinding).where(
            ProjectApplicationBinding.project_id == payload.project_id,
            ProjectApplicationBinding.application_id == app_id,
            ProjectApplicationBinding.environment == payload.environment,
        )
    )
    if not binding or not binding.previous_version_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No previous configuration version found for rollback on this project.",
        )

    restored_ver_id = binding.previous_version_id
    binding.version_id = restored_ver_id
    binding.previous_version_id = None
    binding.binding_status = "ACTIVE"
    binding.updated_at = utc_now()

    db.commit()

    ver_obj = db.scalar(
        select(ApplicationConfigurationVersion).where(
            ApplicationConfigurationVersion.id == restored_ver_id
        )
    )

    return {
        "status": "SUCCESS",
        "project_id": str(payload.project_id),
        "restored_version": ver_obj.version if ver_obj else "PREVIOUS",
        "message": "Project binding successfully rolled back to previous configuration version.",
    }


@router.post("/resolve-config")
def resolve_configuration(
    tenant_id: UUID,
    payload: ResolveConfigRequest,
    db: Db,
):
    """Runtime Configuration Resolver: resolves the authoritative physical endpoint or executable path
    using the project's approved version binding and environment.
    """
    # 1. Resolve Application
    query = select(ApplicationDefinition).where(ApplicationDefinition.tenant_id == tenant_id)
    if payload.application_id:
        query = query.where(ApplicationDefinition.id == payload.application_id)
    elif payload.app_key:
        query = query.where(ApplicationDefinition.app_key == payload.app_key.strip().upper())
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Must provide app_key or application_id")

    app = db.scalar(query)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application reference not found")

    # 2. Resolve Project's Bound Configuration Version
    binding = db.scalar(
        select(ProjectApplicationBinding).where(
            ProjectApplicationBinding.project_id == payload.project_id,
            ProjectApplicationBinding.application_id == app.id,
            ProjectApplicationBinding.environment == payload.environment,
        )
    )

    if binding:
        version_obj = db.scalar(
            select(ApplicationConfigurationVersion).where(
                ApplicationConfigurationVersion.id == binding.version_id
            )
        )
    else:
        # Fallback to application's current published version
        version_obj = db.scalar(
            select(ApplicationConfigurationVersion).where(
                ApplicationConfigurationVersion.application_id == app.id,
                ApplicationConfigurationVersion.version == app.current_version,
            )
        )

    if not version_obj:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to resolve active configuration version for application.",
        )

    config = version_obj.configuration or {}
    base_url = config.get("base_url")
    executable_path = config.get("executable_path")

    # 3. Resolve Named Endpoint if requested
    effective_url = base_url
    endpoint_meta = None
    if payload.endpoint_key and config.get("named_endpoints"):
        matched_ep = next((ep for ep in config["named_endpoints"] if ep.get("key") == payload.endpoint_key), None)
        if matched_ep:
            endpoint_meta = matched_ep
            ep_path = matched_ep.get("path", "")
            if base_url:
                effective_url = f"{base_url.rstrip('/')}/{ep_path.lstrip('/')}"
            else:
                effective_url = ep_path

    # 4. Resolve Runtime Profile if target_os specified
    resolved_exec_path = executable_path
    if payload.target_os and config.get("runtime_profiles"):
        matched_prof = next(
            (p for p in config["runtime_profiles"] if p.get("os", "").upper() == payload.target_os.upper()),
            None,
        )
        if matched_prof and matched_prof.get("executable_path"):
            resolved_exec_path = matched_prof["executable_path"]

    return {
        "application_id": str(app.id),
        "app_key": app.app_key,
        "application_name": app.name,
        "app_type": app.app_type,
        "resolved_version": version_obj.version,
        "checksum": version_obj.checksum,
        "environment": payload.environment,
        "effective_url": effective_url,
        "base_url": base_url,
        "endpoint": endpoint_meta,
        "executable_path": resolved_exec_path,
        "is_immutable_snapshot": True,
    }


@router.post("/applications/analyze-hardcoding")
def analyze_hardcoded_configuration(
    tenant_id: UUID,
    payload: Dict[str, Any],
    db: Db,
):
    """Scans workflow JSON definitions for hardcoded URLs or executable paths (CFG-001, CFG-002)
    and suggests matching registered applications for instant 1-click remediation.
    """
    raw_nodes = payload.get("nodes", [])
    registered_apps = db.scalars(
        select(ApplicationDefinition).where(
            ApplicationDefinition.tenant_id == tenant_id,
            ApplicationDefinition.status == "ACTIVE",
        )
    ).all()

    findings = []
    for node in raw_nodes:
        node_id = node.get("id", "unknown")
        data = node.get("data", {})
        config = data.get("config", {}) or data.get("properties", {})

        # Check for hardcoded URLs
        for field, val in config.items():
            if isinstance(val, str) and (val.startswith("http://") or val.startswith("https://")):
                matched_app = next(
                    (a for a in registered_apps if a.app_type == "WEB"),
                    None,
                )
                findings.append({
                    "rule_id": "CFG-001",
                    "severity": "WARNING",
                    "node_id": node_id,
                    "field_name": field,
                    "detected_value": val,
                    "message": f"Hardcoded application URL '{val}' detected in field '{field}'.",
                    "suggested_app_key": matched_app.app_key if matched_app else None,
                    "remediation_action": "CONVERT_TO_APPLICATION_REFERENCE",
                })
            elif isinstance(val, str) and (val.endswith(".exe") or val.startswith("C:\\") or val.startswith("/usr/bin/")):
                matched_app = next(
                    (a for a in registered_apps if a.app_type == "DESKTOP"),
                    None,
                )
                findings.append({
                    "rule_id": "CFG-002",
                    "severity": "WARNING",
                    "node_id": node_id,
                    "field_name": field,
                    "detected_value": val,
                    "message": f"Hardcoded executable path '{val}' detected in field '{field}'.",
                    "suggested_app_key": matched_app.app_key if matched_app else None,
                    "remediation_action": "CONVERT_TO_APPLICATION_REFERENCE",
                })

    return {
        "total_findings": len(findings),
        "hardcoded_count": len(findings),
        "findings": findings,
    }
