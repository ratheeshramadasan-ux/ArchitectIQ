"""Test Suite for Activity Classification Framework and Toolsets V5.0."""

import pytest
from fastapi.testclient import TestClient
from main import app
from activity_classification import TOOLSETS_CATALOG, classify_activity

client = TestClient(app)


def test_toolsets_endpoint():
    """Verify all 15 standard toolsets are registered and accessible via API."""
    res = client.get("/designer/toolsets")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 15
    assert len(data["toolsets"]) == 15

    toolset_ids = [t["id"] for t in data["toolsets"]]
    assert "core-flow" in toolset_ids
    assert "business-rules" in toolset_ids
    assert "api-integration" in toolset_ids
    assert "ai-agents" in toolset_ids
    assert "security-protection" in toolset_ids
    assert "reliability-recovery" in toolset_ids


def test_activity_classification_overview_endpoint():
    """Verify zero unclassified activities and proper mode breakdown."""
    res = client.get("/designer/activities/classification")
    assert res.status_code == 200
    data = res.json()
    assert data["unclassified_count"] == 0
    assert data["total_registered_activities"] >= 308

    # Developer mode must have all activities in PRIMARY
    assert data["developer_breakdown"]["PRIMARY"] >= 308

    # Business mode must have PRIMARY, SIMPLIFIED, and ADVANCED
    assert data["business_breakdown"]["PRIMARY"] > 100
    assert data["business_breakdown"]["SIMPLIFIED"] > 50

    # Architect mode must have PRIMARY and ADVANCED
    assert data["architect_breakdown"]["PRIMARY"] > 100


def test_activities_endpoint_mode_filtering():
    """Verify /designer/activities filters accurately by Designer Mode."""
    # 1. Developer mode: returns complete catalog
    res_dev = client.get("/designer/activities?mode=developer")
    assert res_dev.status_code == 200
    dev_data = res_dev.json()
    assert dev_data["total"] >= 308

    # 2. Business mode without advanced: excludes HIDDEN and ADVANCED
    res_biz = client.get("/designer/activities?mode=business")
    assert res_biz.status_code == 200
    biz_data = res_biz.json()
    assert biz_data["total"] < dev_data["total"]

    # Verify no HIDDEN activity is present in default business mode
    biz_act_ids = [a["id"] for a in biz_data["activities"]]
    assert "SYS_CMD_EXECUTE" not in biz_act_ids  # Hidden shell command
    assert "SCRIPT_POWERSHELL_EXECUTE" not in biz_act_ids  # Hidden script

    # Verify Start and Decision are in business mode
    assert "FLOW_START" in biz_act_ids
    assert "FLOW_DECISION" in biz_act_ids

    # 3. Architect mode: focuses on orchestration & governance
    res_arch = client.get("/designer/activities?mode=architect")
    assert res_arch.status_code == 200
    arch_data = res_arch.json()
    arch_act_ids = [a["id"] for a in arch_data["activities"]]
    assert "INT_HTTP_REQUEST" in arch_act_ids
    assert "AI_AGENT_RUN" in arch_act_ids


def test_activities_endpoint_toolset_filtering():
    """Verify /designer/activities filters by toolset parameter."""
    res_api = client.get("/designer/activities?mode=developer&toolsets=api-integration")
    assert res_api.status_code == 200
    api_data = res_api.json()
    for a in api_data["activities"]:
        assert "api-integration" in a["toolsets"]


def test_http_request_activity_contracts():
    """Verify HTTP Request activity has distinct mode profiles."""
    res = client.get("/designer/activities/INT_HTTP_REQUEST")
    assert res.status_code == 200
    act = res.json()
    assert "supported_modes" in act
    assert act["supported_modes"]["business"]["property_profile"] == "guided"
    assert act["supported_modes"]["developer"]["property_profile"] == "technical"
    assert act["supported_modes"]["architect"]["property_profile"] == "architecture"
    assert "api-integration" in act["toolsets"]
