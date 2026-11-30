file_path = "apps/api/control_plane.py"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Make sure field_validator is imported from pydantic
if "field_validator" not in content:
    content = content.replace("from pydantic import BaseModel, Field", "from pydantic import BaseModel, Field, field_validator")

# Add validator to AssetCreateIn
asset_target = '''class AssetCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    artifact_type: str = Field("DATASET", max_length=50)
    version: str = Field("1.0.0", max_length=50)
    scope_level: str | None = None
    scope_id: UUID | None = None
    folder_id: UUID | None = None
    content: str | None = None
    metadata: dict | None = None
    description: str | None = None
    is_library: bool = False'''

asset_replacement = '''class AssetCreateIn(BaseModel):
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

    @field_validator("scope_id", "folder_id", mode="before")
    @classmethod
    def empty_uuid_to_none(cls, v):
        return None if isinstance(v, str) and not v.strip() else v'''

if asset_target in content:
    content = content.replace(asset_target, asset_replacement)
    print("Patched AssetCreateIn!")

# Add validator to JobTriggerIn
job_target = '''class JobTriggerIn(BaseModel):
    project_id: UUID | None = None
    trigger_type: str = "MANUAL"
    trigger_payload: dict | None = None
    folder_id: UUID | None = None'''

job_replacement = '''class JobTriggerIn(BaseModel):
    project_id: UUID | None = None
    trigger_type: str = "MANUAL"
    trigger_payload: dict | None = None
    folder_id: UUID | None = None

    @field_validator("project_id", "folder_id", mode="before")
    @classmethod
    def empty_uuid_to_none(cls, v):
        return None if isinstance(v, str) and not v.strip() else v'''

if job_target in content:
    content = content.replace(job_target, job_replacement)
    print("Patched JobTriggerIn!")

# Add validator to ScheduleCreateIn
sched_target = '''class ScheduleCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    project_id: UUID | None = None
    cron_expression: str = Field("0 0 * * *", max_length=100)
    timezone: str = Field("America/Denver", max_length=50)
    is_enabled: bool = True
    folder_id: UUID | None = None'''

sched_replacement = '''class ScheduleCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    project_id: UUID | None = None
    cron_expression: str = Field("0 0 * * *", max_length=100)
    timezone: str = Field("America/Denver", max_length=50)
    is_enabled: bool = True
    folder_id: UUID | None = None

    @field_validator("project_id", "folder_id", mode="before")
    @classmethod
    def empty_uuid_to_none(cls, v):
        return None if isinstance(v, str) and not v.strip() else v'''

if sched_target in content:
    content = content.replace(sched_target, sched_replacement)
    print("Patched ScheduleCreateIn!")

# Add validator to AccessGrantIn
access_target = '''class AccessGrantIn(BaseModel):
    user_email: str
    principal_name: str
    role: str = "EDITOR"
    scope_type: str = "FOLDER"
    scope_id: UUID | None = None
    environment_overrides: str = "DEV (Author)"'''

access_replacement = '''class AccessGrantIn(BaseModel):
    user_email: str
    principal_name: str
    role: str = "EDITOR"
    scope_type: str = "FOLDER"
    scope_id: UUID | None = None
    environment_overrides: str = "DEV (Author)"

    @field_validator("scope_id", mode="before")
    @classmethod
    def empty_uuid_to_none(cls, v):
        return None if isinstance(v, str) and not v.strip() else v'''

if access_target in content:
    content = content.replace(access_target, access_replacement)
    print("Patched AccessGrantIn!")

# Also check MaintenanceCreateIn
maint_target = '''class MaintenanceCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: str | None = None
    start_time: datetime
    end_time: datetime
    timezone: str = Field("UTC", max_length=50)
    scope: str = Field("FOLDER", max_length=50)
    policy: str = Field("BLOCK_NEW", max_length=50)
    status: str = Field("SCHEDULED", max_length=50)
    folder_id: UUID | None = None'''

maint_replacement = '''class MaintenanceCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: str | None = None
    start_time: datetime
    end_time: datetime
    timezone: str = Field("UTC", max_length=50)
    scope: str = Field("FOLDER", max_length=50)
    policy: str = Field("BLOCK_NEW", max_length=50)
    status: str = Field("SCHEDULED", max_length=50)
    folder_id: UUID | None = None

    @field_validator("folder_id", mode="before")
    @classmethod
    def empty_uuid_to_none(cls, v):
        return None if isinstance(v, str) and not v.strip() else v'''

if maint_target in content:
    content = content.replace(maint_target, maint_replacement)
    print("Patched MaintenanceCreateIn!")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Finished applying validators!")
