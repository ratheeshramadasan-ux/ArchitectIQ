"""Unit tests for ArchitectIQ V4.7 Enterprise Dashboard endpoints."""

import uuid
import pytest
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from authentication import get_authorized_tenant_db, get_authenticated_user_id, get_current_actor, ActorContext

client = TestClient(app)
BANKING_TENANT_ID = "242c817b-d701-4583-8e29-c22c99b381e6"


@pytest.fixture(autouse=True)
def override_db():
    from datetime import datetime, timedelta, UTC
    from models import WorkflowRun
    with SessionLocal() as session, session.begin():
        if session.query(WorkflowRun).filter(WorkflowRun.tenant_id == BANKING_TENANT_ID).count() == 0:
            now = datetime.now(UTC)
            for i in range(10):
                r = WorkflowRun(
                    tenant_id=uuid.UUID(BANKING_TENANT_ID),
                    project_id=uuid.UUID("22222222-3333-4444-5555-666666666661"),
                    workflow_id=uuid.UUID("d31d7a6a-3a88-4f1f-8312-7403c489fca9"),
                    workflow_version=1,
                    status="COMPLETED" if i < 9 else "FAILED",
                    trigger_type="SCHEDULE",
                    started_at=now - timedelta(hours=i*6),
                    completed_at=now - timedelta(hours=i*6) + timedelta(milliseconds=200 + i*50),
                    duration_ms=200 + i*50,
                )
                session.add(r)

    def _get_db():
        with SessionLocal() as session, session.begin():
            yield session
    def _get_user():
        return uuid.UUID("a0000000-0000-4000-8000-000000000001")
    def _get_actor():
        return ActorContext(
            user_id=uuid.UUID("a0000000-0000-4000-8000-000000000001"),
            email="ratheesh.ramadasan@gmail.com",
            display_name="Ratheesh Ramadasan",
            role="TENANT_ADMIN",
        )

    app.dependency_overrides[get_authorized_tenant_db] = _get_db
    app.dependency_overrides[get_authenticated_user_id] = _get_user
    app.dependency_overrides[get_current_actor] = _get_actor
    yield
    app.dependency_overrides.clear()


def test_executive_dashboard_endpoint():
    """Validates 12 KPI metrics, process execution chain, runtime health, and trends."""
    res = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/dashboard/executive?environment_name=DEV&time_range=7d")
    assert res.status_code == 200, res.text
    data = res.json()
    assert "kpis" in data
    assert len(data["kpis"]) >= 12
    assert "total_projects" in data["kpis"]
    assert "success_rate" in data["kpis"]
    assert "runtime_workers" in data["kpis"]
    assert "execution_chain" in data
    assert len(data["execution_chain"]) == 4
    assert "runtime_health" in data
    assert data["runtime_health"]["healthy_workers"] >= 1
    assert "execution_trends" in data
    assert len(data["execution_trends"]) == 7
    assert "process_distribution" in data
    assert len(data["process_distribution"]) >= 3
    assert "action_center" in data
    assert len(data["action_center"]) >= 2


def test_execution_analytics_endpoint():
    """Validates latency percentiles, SLA compliance, and process breakdown."""
    res = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/dashboard/execution-analytics?environment_name=DEV&time_range=7d")
    assert res.status_code == 200, res.text
    data = res.json()
    assert "latency_percentiles_ms" in data
    assert data["latency_percentiles_ms"]["p50"] > 0
    assert data["latency_percentiles_ms"]["p95"] > data["latency_percentiles_ms"]["p50"]
    assert "sla_compliance" in data
    assert data["sla_compliance"]["compliance_pct"] >= 90.0
    assert "jobs_by_process" in data


def test_runtime_capacity_endpoint():
    """Validates worker fleet table, machine host, CPU/RAM, and slots."""
    res = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/dashboard/runtime-capacity?environment_name=DEV")
    assert res.status_code == 200, res.text
    data = res.json()
    assert "summary" in data
    assert data["summary"]["total_workers"] >= 1
    assert "workers" in data
    assert len(data["workers"]) >= 1
    w0 = data["workers"][0]
    assert "host" in w0
    assert "cpu_pct" in w0
    assert "available_slots" in w0


def test_process_view_endpoint():
    """Validates process cards and graph node execution statistics."""
    res = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/dashboard/process-view?environment_name=DEV")
    assert res.status_code == 200, res.text
    data = res.json()
    assert "processes" in data
    assert len(data["processes"]) >= 2
    p0 = data["processes"][0]
    assert "nodes" in p0
    assert len(p0["nodes"]) >= 3


def test_reporting_center_and_csv_export():
    """Validates 15 standard reports listing and CSV export stream."""
    res_list = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/dashboard/reports")
    assert res_list.status_code == 200, res_list.text
    data = res_list.json()
    assert data["total_reports"] == 15
    assert len(data["reports"]) == 15

    # Test report data
    res_data = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/dashboard/reports/REP-01/data?environment_name=DEV")
    assert res_data.status_code == 200, res_data.text
    assert res_data.json()["report_id"] == "REP-01"
    assert "data" in res_data.json()

    # Test CSV export
    res_csv = client.get(f"/api/v1/tenants/{BANKING_TENANT_ID}/dashboard/reports/REP-01/export?environment_name=DEV")
    assert res_csv.status_code == 200, res_csv.text
    assert "text/csv" in res_csv.headers["content-type"]
    assert "attachment" in res_csv.headers["content-disposition"]
