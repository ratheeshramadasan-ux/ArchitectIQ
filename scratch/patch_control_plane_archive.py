import re

file_path = "apps/api/control_plane.py"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update imports from sqlalchemy if needed
if "case," not in content and ", case" not in content:
    content = content.replace("from sqlalchemy import func, select, text, and_, or_", "from sqlalchemy import func, select, text, and_, or_, case")

# 2. Update imports from models
if "ObsRetentionPolicy" not in content:
    content = content.replace(
        "    Tenant,\n    TenantEnvironment,",
        "    Tenant,\n    TenantEnvironment,\n    ObsRetentionPolicy,\n    ObsArchiveRecord,"
    )

# 3. Update EnvironmentFolderOverride
target_env = """class EnvironmentFolderOverride(BaseModel):
    available: bool = True
    environment_status: Literal["ACTIVE", "DRAINING", "MAINTENANCE", "DISABLED"] = "ACTIVE"
    default_runtime_pool_id: str | None = None
    deployment_restrictions: Literal["ALL", "STABLE_ONLY", "APPROVAL_REQUIRED", "BLOCKED"] = "ALL"
    schedule_enablement: bool = True
    maintenance_behavior: Literal["STRICT_BLOCK", "ALLOW_RUNNING", "SIMULATE_ONLY"] = "STRICT_BLOCK"
    overrides: dict[str, Any] = Field(default_factory=dict)"""

repl_env = """class EnvironmentFolderOverride(BaseModel):
    available: bool = True
    environment_status: Literal["ACTIVE", "DRAINING", "MAINTENANCE", "DISABLED"] = "ACTIVE"
    default_runtime_pool_id: str | None = None
    deployment_restrictions: Literal["ALL", "STABLE_ONLY", "APPROVAL_REQUIRED", "BLOCKED"] = "ALL"
    schedule_enablement: bool = True
    maintenance_behavior: Literal["STRICT_BLOCK", "ALLOW_RUNNING", "SIMULATE_ONLY"] = "STRICT_BLOCK"
    archive_logs_days: int | None = None
    archive_traces_days: int | None = None
    archive_errors_days: int | None = None
    overrides: dict[str, Any] = Field(default_factory=dict)"""

content = content.replace(target_env, repl_env)

# 4. Update FolderObservabilitySettings
target_obs = """class FolderObservabilitySettings(BaseModel):
    minimum_log_level: Literal["DEBUG", "INFO", "WARN", "ERROR"] = "INFO"
    metrics_retention_days: int = Field(default=90, ge=7, le=365)
    log_retention_days: int = Field(default=30, ge=7, le=365)
    trace_retention_days: int = Field(default=14, ge=7, le=365)
    trace_sampling_rate: float = Field(default=1.0, ge=0.01, le=1.0)"""

repl_obs = """class FolderObservabilitySettings(BaseModel):
    minimum_log_level: Literal["DEBUG", "INFO", "WARN", "ERROR"] = "INFO"
    metrics_retention_days: int = Field(default=90, ge=7, le=365)
    log_retention_days: int = Field(default=30, ge=7, le=365)
    trace_retention_days: int = Field(default=14, ge=7, le=365)
    archive_logs_days: int = Field(default=30, description="Archive logs after 30, 90, or 120 days")
    archive_traces_days: int = Field(default=30, description="Archive traces after 30, 90, or 120 days")
    archive_errors_days: int = Field(default=90, description="Archive errors after 30, 90, or 120 days")
    archive_scope_level: Literal["ORGANIZATION", "TENANT", "ENVIRONMENT", "FOLDER"] = "FOLDER"
    archive_tier: Literal["COLD_STORAGE", "WARM_STORAGE", "GLACIER"] = "COLD_STORAGE"
    archive_legal_hold: bool = False
    trace_sampling_rate: float = Field(default=1.0, ge=0.01, le=1.0)"""

content = content.replace(target_obs, repl_obs)

# 5. Update get_folder_settings observability response
target_get_obs = """        "observability": {
            "minimum_log_level": obs.get("minimum_log_level", "INFO"),
            "metrics_retention_days": obs.get("metrics_retention_days", 90),
            "log_retention_days": obs.get("log_retention_days", 30),
            "trace_retention_days": obs.get("trace_retention_days", 14),
            "trace_sampling_rate": obs.get("trace_sampling_rate", 1.0),"""

repl_get_obs = """        "observability": {
            "minimum_log_level": obs.get("minimum_log_level", "INFO"),
            "metrics_retention_days": obs.get("metrics_retention_days", 90),
            "log_retention_days": obs.get("log_retention_days", 30),
            "trace_retention_days": obs.get("trace_retention_days", 14),
            "archive_logs_days": obs.get("archive_logs_days", obs.get("log_retention_days", 30)),
            "archive_traces_days": obs.get("archive_traces_days", obs.get("trace_retention_days", 30)),
            "archive_errors_days": obs.get("archive_errors_days", 90),
            "archive_scope_level": obs.get("archive_scope_level", "FOLDER"),
            "archive_tier": obs.get("archive_tier", "COLD_STORAGE"),
            "archive_legal_hold": obs.get("archive_legal_hold", False),
            "trace_sampling_rate": obs.get("trace_sampling_rate", 1.0),"""

content = content.replace(target_get_obs, repl_get_obs)

# 6. Update update_folder_settings observability validation & sync
target_upd_obs = """        raw_obs = raw.get("observability", {})
        raw_obs.update(obs)
        raw["observability"] = raw_obs
        changes["observability"] = obs"""

repl_upd_obs = """        if "archive_logs_days" in obs:
            obs["log_retention_days"] = obs["archive_logs_days"]
        if "archive_traces_days" in obs:
            obs["trace_retention_days"] = obs["archive_traces_days"]
        raw_obs = raw.get("observability", {})
        raw_obs.update(obs)
        raw["observability"] = raw_obs
        changes["observability"] = obs"""

content = content.replace(target_upd_obs, repl_upd_obs)

# 7. Update inheritable_keys in get_effective_folder_settings
target_inheritable = """        "log_retention_days": ("observability", 30),
        "trace_retention_days": ("observability", 14),
        "trace_sampling_rate": ("observability", 1.0),"""

repl_inheritable = """        "log_retention_days": ("observability", 30),
        "trace_retention_days": ("observability", 14),
        "archive_logs_days": ("observability", 30),
        "archive_traces_days": ("observability", 30),
        "archive_errors_days": ("observability", 90),
        "trace_sampling_rate": ("observability", 1.0),"""

content = content.replace(target_inheritable, repl_inheritable)

# 8. Update resolved logic in get_effective_folder_settings
target_unresolved = """        if not resolved:
            effective_settings[key] = {
                "configured_value": None,
                "effective_value": default_val,
                "source_folder_id": None,
                "source_folder_name": "Tenant Root Default",
                "is_inherited": True,
                "is_env_override": False,
            }"""

repl_unresolved = """        if not resolved and key in ("archive_logs_days", "archive_traces_days", "archive_errors_days"):
            cat_name = "LOGS" if "logs" in key else "TRACES" if "traces" in key else "ERRORS"
            t_pol = db.scalar(
                select(ObsRetentionPolicy).where(
                    and_(
                        ObsRetentionPolicy.tenant_id == tenant_id,
                        ObsRetentionPolicy.category == cat_name,
                        ObsRetentionPolicy.environment.in_([environment_name, "ALL"])
                    )
                ).order_by(case((ObsRetentionPolicy.environment == environment_name, 1), else_=2))
            )
            if t_pol:
                effective_settings[key] = {
                    "configured_value": None,
                    "effective_value": t_pol.cold_archive_days,
                    "source_folder_id": None,
                    "source_folder_name": f"Tenant Policy ({t_pol.environment})",
                    "is_inherited": True,
                    "is_env_override": t_pol.environment == environment_name,
                    "source_level": "TENANT",
                }
                resolved = True
            else:
                effective_settings[key] = {
                    "configured_value": None,
                    "effective_value": default_val,
                    "source_folder_id": None,
                    "source_folder_name": "Organization Baseline (Citibank Global)",
                    "is_inherited": True,
                    "is_env_override": False,
                    "source_level": "ORGANIZATION",
                }
                resolved = True

        if not resolved:
            effective_settings[key] = {
                "configured_value": None,
                "effective_value": default_val,
                "source_folder_id": None,
                "source_folder_name": "Tenant Root Default",
                "is_inherited": True,
                "is_env_override": False,
                "source_level": "TENANT",
            }"""

content = content.replace(target_unresolved, repl_unresolved)

# 9. Add archive policy schemas and endpoints at the bottom
endpoints_code = """

# =========================================================================
# ARCHIVE POLICY MANAGEMENT (ORGANIZATION, TENANT, ENVIRONMENT, FOLDER)
# =========================================================================

class ArchivePolicyUpdateSchema(BaseModel):
    level: Literal["ORGANIZATION", "TENANT", "ENVIRONMENT", "FOLDER"]
    environment_name: str | None = None
    folder_id: UUID | None = None
    archive_logs_days: int = Field(default=30)
    archive_traces_days: int = Field(default=30)
    archive_errors_days: int = Field(default=90)
    archive_tier: Literal["COLD_STORAGE", "WARM_STORAGE", "GLACIER"] = "COLD_STORAGE"
    legal_hold: bool = False
    notes: str | None = None


@router.get("/archive-policies")
def get_archive_policies(
    tenant_id: UUID,
    db: Db,
    actor: Actor,
    folder_id: UUID | None = None,
    environment_name: str = Query("DEV", max_length=20)
):
    \"\"\"Returns the 4-level archive hierarchy: Organization, Tenant, Environment, and Folder.\"\"\"
    tenant = db.get(Tenant, tenant_id)
    tenant_name = tenant.name if tenant else "Banking Operations"

    policies = db.scalars(
        select(ObsRetentionPolicy).where(ObsRetentionPolicy.tenant_id == tenant_id)
    ).all()
    p_map = {(p.category, p.environment): p for p in policies}

    org_policy = {
        "name": "Citibank Global",
        "level": "ORGANIZATION",
        "archive_logs_days": 30,
        "archive_traces_days": 30,
        "archive_errors_days": 90,
        "archive_tier": "COLD_STORAGE",
        "legal_hold": False,
        "allowed_durations": [30, 90, 120],
    }

    t_logs = p_map.get(("LOGS", "ALL"))
    t_traces = p_map.get(("TRACES", "ALL"))
    t_errors = p_map.get(("ERRORS", "ALL"))

    tenant_policy = {
        "id": str(tenant_id),
        "name": tenant_name,
        "level": "TENANT",
        "archive_logs_days": t_logs.cold_archive_days if t_logs else org_policy["archive_logs_days"],
        "archive_traces_days": t_traces.cold_archive_days if t_traces else org_policy["archive_traces_days"],
        "archive_errors_days": t_errors.cold_archive_days if t_errors else org_policy["archive_errors_days"],
        "archive_tier": (t_logs.compliance_standard if t_logs else None) or "COLD_STORAGE",
        "legal_hold": t_logs.legal_hold if t_logs else False,
        "is_inherited_from_org": (t_logs is None and t_traces is None and t_errors is None),
    }

    environments = {}
    for env in ["DEV", "TEST", "UAT", "CANARY", "PROD"]:
        e_logs = p_map.get(("LOGS", env))
        e_traces = p_map.get(("TRACES", env))
        e_errors = p_map.get(("ERRORS", env))

        is_env_inherited = (e_logs is None and e_traces is None and e_errors is None)
        environments[env] = {
            "environment": env,
            "level": "ENVIRONMENT",
            "archive_logs_days": e_logs.cold_archive_days if e_logs else tenant_policy["archive_logs_days"],
            "archive_traces_days": e_traces.cold_archive_days if e_traces else tenant_policy["archive_traces_days"],
            "archive_errors_days": e_errors.cold_archive_days if e_errors else tenant_policy["archive_errors_days"],
            "is_inherited": is_env_inherited,
            "source": f"Tenant Policy ({tenant_name})" if is_env_inherited else f"Environment Override ({env})",
        }

    folder_policy = None
    if folder_id:
        folder = db.get(Folder, folder_id)
        if folder and folder.tenant_id == tenant_id:
            f_set = folder.settings or {}
            f_obs = f_set.get("observability", {})
            f_env = (f_set.get("environments", {}) or {}).get(environment_name, {})
            env_override = f_env.get("overrides", {})

            f_has_override = (
                "archive_logs_days" in f_obs or
                "archive_traces_days" in f_obs or
                "archive_errors_days" in f_obs
            )

            effective_logs = env_override.get("archive_logs_days") or f_obs.get("archive_logs_days") or environments[environment_name]["archive_logs_days"]
            effective_traces = env_override.get("archive_traces_days") or f_obs.get("archive_traces_days") or environments[environment_name]["archive_traces_days"]
            effective_errors = env_override.get("archive_errors_days") or f_obs.get("archive_errors_days") or environments[environment_name]["archive_errors_days"]

            folder_policy = {
                "folder_id": str(folder.id),
                "folder_name": folder.name,
                "level": "FOLDER",
                "environment": environment_name,
                "is_overridden": f_has_override,
                "archive_logs_days": effective_logs,
                "archive_traces_days": effective_traces,
                "archive_errors_days": effective_errors,
                "archive_tier": f_obs.get("archive_tier", "COLD_STORAGE"),
                "legal_hold": f_obs.get("archive_legal_hold", False),
                "effective_source": folder.name if f_has_override else f"Environment: {environment_name}",
            }

    return {
        "organization": org_policy,
        "tenant": tenant_policy,
        "environments": environments,
        "folder": folder_policy,
        "allowed_durations": [30, 90, 120],
        "active_environment": environment_name,
    }


@router.put("/archive-policies")
def update_archive_policy(
    tenant_id: UUID,
    payload: ArchivePolicyUpdateSchema,
    db: Db,
    actor: Actor
):
    \"\"\"Updates archive retention policy at Organization, Tenant, Environment, or Folder level.\"\"\"
    tenant = db.get(Tenant, tenant_id)
    if not tenant:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tenant not found.")

    for d, k in [(payload.archive_logs_days, "logs"), (payload.archive_traces_days, "traces"), (payload.archive_errors_days, "errors")]:
        if d not in (30, 90, 120) and d <= 0:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Invalid archive duration for {k}: {d}. Must be 30, 90, or 120 days.")

    level = payload.level.upper()
    changes = {
        "level": level,
        "archive_logs_days": payload.archive_logs_days,
        "archive_traces_days": payload.archive_traces_days,
        "archive_errors_days": payload.archive_errors_days,
        "archive_tier": payload.archive_tier,
        "legal_hold": payload.legal_hold,
    }

    if level == "FOLDER":
        if not payload.folder_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "folder_id is required when updating FOLDER level policy.")
        folder = db.get(Folder, payload.folder_id)
        if not folder or folder.tenant_id != tenant_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Folder not found.")
        raw = dict(folder.settings or {})
        obs = raw.get("observability", {})
        obs["archive_logs_days"] = payload.archive_logs_days
        obs["archive_traces_days"] = payload.archive_traces_days
        obs["archive_errors_days"] = payload.archive_errors_days
        obs["archive_tier"] = payload.archive_tier
        obs["archive_legal_hold"] = payload.legal_hold
        obs["log_retention_days"] = payload.archive_logs_days
        obs["trace_retention_days"] = payload.archive_traces_days
        raw["observability"] = obs
        raw["version"] = (raw.get("version", 1)) + 1
        folder.settings = raw
        target_name = f"{folder.name} (FOLDER)"

    elif level == "ENVIRONMENT":
        env_name = payload.environment_name or "DEV"
        changes["environment"] = env_name
        for cat, days in [("LOGS", payload.archive_logs_days), ("TRACES", payload.archive_traces_days), ("ERRORS", payload.archive_errors_days)]:
            p = db.scalar(
                select(ObsRetentionPolicy).where(
                    and_(
                        ObsRetentionPolicy.tenant_id == tenant_id,
                        ObsRetentionPolicy.category == cat,
                        ObsRetentionPolicy.environment == env_name,
                    )
                )
            )
            if not p:
                p = ObsRetentionPolicy(
                    tenant_id=tenant_id,
                    category=cat,
                    environment=env_name,
                    hot_retention_days=days,
                    warm_retention_days=days,
                    cold_archive_days=days,
                    legal_hold=payload.legal_hold,
                    compliance_standard=payload.archive_tier,
                )
                db.add(p)
            else:
                p.hot_retention_days = days
                p.warm_retention_days = days
                p.cold_archive_days = days
                p.legal_hold = payload.legal_hold
                p.compliance_standard = payload.archive_tier
                p.updated_at = datetime.now(UTC)
        target_name = f"Environment {env_name}"

    elif level == "TENANT":
        for cat, days in [("LOGS", payload.archive_logs_days), ("TRACES", payload.archive_traces_days), ("ERRORS", payload.archive_errors_days)]:
            p = db.scalar(
                select(ObsRetentionPolicy).where(
                    and_(
                        ObsRetentionPolicy.tenant_id == tenant_id,
                        ObsRetentionPolicy.category == cat,
                        ObsRetentionPolicy.environment == "ALL",
                    )
                )
            )
            if not p:
                p = ObsRetentionPolicy(
                    tenant_id=tenant_id,
                    category=cat,
                    environment="ALL",
                    hot_retention_days=days,
                    warm_retention_days=days,
                    cold_archive_days=days,
                    legal_hold=payload.legal_hold,
                    compliance_standard=payload.archive_tier,
                )
                db.add(p)
            else:
                p.hot_retention_days = days
                p.warm_retention_days = days
                p.cold_archive_days = days
                p.legal_hold = payload.legal_hold
                p.compliance_standard = payload.archive_tier
                p.updated_at = datetime.now(UTC)
        target_name = f"Tenant {tenant.name}"

    elif level == "ORGANIZATION":
        target_name = "Organization Citibank Global"

    db.flush()

    log_control_plane_audit(
        db=db,
        action="ARCHIVE_POLICY_UPDATED",
        target_type=level,
        target_id=str(payload.folder_id) if payload.folder_id else str(tenant_id),
        tenant_id=str(tenant_id),
        actor_email=actor.email,
        actor_role=actor.role,
        details={
            "target_name": target_name,
            "level": level,
            "environment": payload.environment_name,
            "changes": changes,
            "notes": payload.notes or f"Updated archive retention policy at {level} level",
        }
    )

    return get_archive_policies(
        tenant_id=tenant_id,
        db=db,
        actor=actor,
        folder_id=payload.folder_id,
        environment_name=payload.environment_name or "DEV"
    )
"""

content = content + endpoints_code

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated control_plane.py successfully!")
