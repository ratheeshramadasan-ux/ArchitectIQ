from tenant_discovery import router as tenant_discovery_router
from native_auth import router as native_router
from workspace import router as workspace_router
from control_plane import router as control_plane_router, global_router as control_plane_global_router
from platform_control import router as platform_control_router
from process_capture import router as process_capture_router
from universal_designer import router as universal_designer_router
from trigger_router import router as trigger_router
from webhook_receiver import webhook_router
from dashboard_router import router as dashboard_router
from execution_engine import router as execution_router
from workflow_designer import router as workflow_designer_router
from application_registry import router as application_registry_router
from request_audit import RequestAuditMiddleware
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(
    title="ArchitectIQ Enterprise AI & Automation Studio",
    version="0.1.0",
    description="Enterprise AI and Automation Control Plane API",
)


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health() -> HealthResponse:
    return HealthResponse(
        status="healthy",
        service="architectiq-api",
        version="0.1.0",
    )

app.include_router(workspace_router)
app.include_router(control_plane_router)
app.include_router(control_plane_global_router)

app.include_router(native_router)

app.include_router(tenant_discovery_router)

app.include_router(platform_control_router)

app.include_router(process_capture_router)

app.include_router(universal_designer_router)
app.include_router(universal_designer_router, prefix="/api")
app.include_router(trigger_router)
app.include_router(webhook_router)
app.include_router(dashboard_router)
app.include_router(execution_router)
app.include_router(workflow_designer_router)
app.include_router(application_registry_router)

app.add_middleware(RequestAuditMiddleware)
