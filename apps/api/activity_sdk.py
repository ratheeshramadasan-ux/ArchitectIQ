"""ArchitectIQ Flow Studio V4.3 — Activity Definition SDK & 6-Section Registry.

Provides full schemas, contextual editors, and execution contracts for all 134 activities
across 12 categories, structured strictly into the 6 standard configurable areas:
1. Design
2. Inputs / Outputs
3. Variables & Expressions
4. Governance
5. Reliability
6. Testing & Execution
"""

from __future__ import annotations

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from activity_registry import ACTIVITIES_CATALOG, ActivityContract, PropertyFieldSpec
from activity_classification import classify_activity, TOOLSETS_CATALOG, ModeVisibility
from capture_activity_catalog import build_capture_contracts, CAPTURE_CATEGORIES
from multi_studio_catalog import build_multi_studio_contracts, STUDIO_CATEGORIES
from reliability_policies import TENANT_RELIABILITY_BASELINE, EffectiveReliabilityResolver, ReliabilityPolicyObject


class DataClassification(str, Enum):
    PUBLIC = "PUBLIC"
    INTERNAL = "INTERNAL"
    CONFIDENTIAL = "CONFIDENTIAL"
    RESTRICTED_PII = "RESTRICTED_PII"


class AuditRequirement(str, Enum):
    NONE = "NONE"
    STANDARD = "STANDARD"
    MANDATORY = "MANDATORY"
    IMMUTABLE_FULL_PAYLOAD = "IMMUTABLE_FULL_PAYLOAD"


class TestAssertion(BaseModel):
    field_path: str
    operator: str = "equals"  # equals, contains, json_schema, status_completed, duration_lt
    expected_value: Any


class ActivityTestSpec(BaseModel):
    supports_mock: bool = True
    supports_sandbox: bool = True
    default_mock_output: Dict[str, Any] = Field(default_factory=dict)
    sample_inputs: Dict[str, Any] = Field(default_factory=dict)
    default_assertions: List[TestAssertion] = Field(default_factory=list)
    supports_virtual_timer: bool = False


class EnhancedActivityContract(BaseModel):
    id: str
    name: str
    category: str
    studio: str = "flow"
    icon: str
    description: str
    reference_platform: str
    execution_handler: str

    # 1. Design & Contextual Properties
    properties: List[PropertyFieldSpec] = Field(default_factory=list)

    # 2. Inputs & Outputs
    inputs: List[Dict[str, Any]] = Field(default_factory=list)
    outputs: List[Dict[str, Any]] = Field(default_factory=list)
    fault_ports: List[Dict[str, Any]] = Field(
        default_factory=lambda: [{"name": "fault", "type": "error", "description": "Technical or business fault"}]
    )

    # 3. Variables & Expressions
    allowed_binding_modes: List[str] = Field(
        default_factory=lambda: ["literal", "variable", "activity_output", "expression", "secret_ref"]
    )
    supports_expressions: bool = True

    # 4. Governance
    data_classification: DataClassification = DataClassification.CONFIDENTIAL
    audit_requirement: AuditRequirement = AuditRequirement.STANDARD
    mask_pii_in_logs: bool = True
    authorized_roles: List[str] = Field(default_factory=lambda: ["AutomationOperator", "FlowDesigner"])
    network_egress_allowlist: List[str] = Field(default_factory=list)

    # 5. Reliability
    reliability_policy: ReliabilityPolicyObject = Field(
        default_factory=lambda: ReliabilityPolicyObject(
            policy_id="default-activity-reliability",
            name="Default Activity Reliability",
            scope="ACTIVITY",
            timeout_seconds=300,
            max_attempts=3,
        )
    )

    # 6. Testing & Execution
    testing: ActivityTestSpec = Field(default_factory=ActivityTestSpec)

    # 7. Adaptive Designer Modes V5.0
    supported_modes: Dict[str, Any] = Field(default_factory=dict)
    toolsets: List[str] = Field(default_factory=list)
    architecture_dimensions: List[str] = Field(default_factory=list)
    complexity_level: str = "INTERMEDIATE"


# Build Enhanced Registry mapping all 134 activities
ENHANCED_ACTIVITY_REGISTRY: Dict[str, EnhancedActivityContract] = {}


def _build_enhanced_activity(raw: ActivityContract) -> EnhancedActivityContract:
    category = raw.category
    act_id = raw.id

    # Determine Governance defaults based on category
    classification = DataClassification.CONFIDENTIAL
    audit = AuditRequirement.STANDARD
    if category in ("Reliability & Security", "Human Tasks"):
        audit = AuditRequirement.MANDATORY
        classification = DataClassification.RESTRICTED_PII
    elif category == "Documents":
        classification = DataClassification.RESTRICTED_PII

    # Determine testing mock fixtures and virtual timers
    is_timer = "TIME_" in act_id or "DELAY" in act_id
    mock_output: Dict[str, Any] = {}
    sample_inputs: Dict[str, Any] = {}
    assertions: List[TestAssertion] = []

    if act_id == "INT_HTTP_REQUEST":
        sample_inputs = {
            "method": "POST",
            "endpoint": "https://api.enterprise.internal/v1/claims/adjudicate",
            "body": {"claimId": "CLM-9092", "amount": 1425.75},
        }
        mock_output = {
            "status_code": 200,
            "body": {"status": "ADJUDICATED", "approvedAmount": 1425.75, "adjudicationId": "ADJ-881"},
            "headers": {"content-type": "application/json"},
        }
        assertions = [
            TestAssertion(field_path="status_code", operator="equals", expected_value=200),
            TestAssertion(field_path="body.status", operator="equals", expected_value="ADJUDICATED"),
        ]
    elif act_id == "INT_SOAP_REQUEST":
        sample_inputs = {
            "endpoint": "https://api.enterprise.internal/soap/v1/ClaimService",
            "operation": "AdjudicateClaim",
            "soap_version": "1.1",
            "parameters": {"claimId": "CLM-9092", "amount": 1425.75},
        }
        mock_output = {
            "statusCode": 200,
            "statusText": "OK",
            "bodyXml": {
                "AdjudicateClaimResponse": {
                    "adjudicationId": "ADJ-SOAP-9901",
                    "status": "APPROVED",
                    "approvedAmount": 1425.75,
                }
            },
            "bodyJson": {
                "adjudicationId": "ADJ-SOAP-9901",
                "status": "APPROVED",
                "approvedAmount": 1425.75,
            },
            "dataTable": {
                "columns": [{"name": "claimId", "type": "string"}, {"name": "status", "type": "string"}],
                "rows": [{"claimId": "CLM-9092", "status": "APPROVED"}],
                "rowCount": 1,
            },
            "soapFault": None,
        }
        assertions = [
            TestAssertion(field_path="statusCode", operator="equals", expected_value=200),
            TestAssertion(field_path="bodyJson.status", operator="equals", expected_value="APPROVED"),
        ]
    elif act_id == "FLOW_DECISION":
        sample_inputs = {"operand_left": 1425.75, "operator": ">", "operand_right": 1000}
        mock_output = {"outcome": True, "selected_port": "true"}
        assertions = [TestAssertion(field_path="outcome", operator="equals", expected_value=True)]
    elif act_id == "CAP_MOUSE_CLICK":
        sample_inputs = {
            "target_application": "excel.exe",
            "selector_strategy": "UIA",
            "target_element": "AutomationId: btnReconcile",
            "mouse_button": "Left",
            "click_type": "Single",
            "wait_timeout": "30s",
            "screenshot_on_failure": True,
        }
        mock_output = {
            "click_success": True,
            "element_found": True,
            "coordinates": {"x": 450, "y": 320},
        }
        assertions = [TestAssertion(field_path="click_success", operator="equals", expected_value=True)]
    elif act_id == "TIME_DELAY_TIMER":
        sample_inputs = {"duration_iso": "PT30M", "reason": "Awaiting batch window"}
        mock_output = {"timer_scheduled": True, "virtual_elapsed_seconds": 1800, "status": "COMPLETED"}
        assertions = [TestAssertion(field_path="status", operator="equals", expected_value="COMPLETED")]
    elif act_id == "HUMAN_APPROVAL":
        sample_inputs = {"claim_id": "CLM-9092", "approval_role": "Senior Claims Officer"}
        mock_output = {"decision": "APPROVED", "approver_id": "usr-officer-9", "approval_timestamp": "2026-11-11T20:00:00Z"}
        assertions = [TestAssertion(field_path="decision", operator="equals", expected_value="APPROVED")]
    elif act_id == "FLOW_SUBFLOW_CALL":
        sample_inputs = {
            "target_studio": "flow",
            "subflow_id": "art-flow-dental-eligibility",
            "version_policy": "latest",
            "execution_mode": "synchronous",
            "input_payload": {"claim_id": "CLM-9092", "amount": 1425.75},
        }
        mock_output = {
            "status": "COMPLETED",
            "child_run_id": "run-subflow-101",
            "adjudication_status": "AUTO_APPROVED",
            "settlement_amount": 1425.75,
        }
        assertions = [TestAssertion(field_path="status", operator="equals", expected_value="COMPLETED")]
    elif act_id == "FLOW_JOIN_SYNC":
        sample_inputs = {"join_mode": "all", "timeout_seconds": 120}
        mock_output = {
            "all_branches_completed": True,
            "branch_results": {"branch_eligibility": "PASSED", "branch_fraud_check": "CLEAN"},
        }
        assertions = [TestAssertion(field_path="all_branches_completed", operator="equals", expected_value=True)]
    else:
        # Default mock output derived from defined outputs
        for out in raw.outputs:
            mock_output[out.get("name", "result")] = f"mock_{out.get('name', 'val')}"
        assertions = [TestAssertion(field_path="status", operator="status_completed", expected_value="COMPLETED")]

    testing_spec = ActivityTestSpec(
        supports_mock=True,
        supports_sandbox=True,
        default_mock_output=mock_output,
        sample_inputs=sample_inputs,
        default_assertions=assertions,
        supports_virtual_timer=is_timer,
    )

    return EnhancedActivityContract(
        id=raw.id,
        name=raw.name,
        category=raw.category,
        studio=getattr(raw, "studio", "flow") or "flow",
        icon=raw.icon,
        description=raw.description,
        reference_platform=raw.reference_platform,
        execution_handler=raw.execution_handler,
        properties=raw.properties,
        inputs=raw.inputs,
        outputs=raw.outputs,
        data_classification=classification,
        audit_requirement=audit,
        reliability_policy=ReliabilityPolicyObject(
            policy_id=f"policy-{raw.id.lower()}",
            name=f"{raw.name} Reliability",
            scope="ACTIVITY",
            timeout_seconds=raw.default_timeout_seconds,
            max_attempts=3 if raw.supports_retry else 1,
        ),
        testing=testing_spec,
        supported_modes=classify_activity(raw.id, raw.name, raw.category).get("supported_modes", {}),
        toolsets=classify_activity(raw.id, raw.name, raw.category).get("toolsets", []),
        architecture_dimensions=classify_activity(raw.id, raw.name, raw.category).get("architecture_dimensions", []),
        complexity_level=classify_activity(raw.id, raw.name, raw.category).get("complexity_level", "INTERMEDIATE"),
    )


# Populate catalog with Flow (134), Process Capture (61), and multi-studio activities
for raw_contract in ACTIVITIES_CATALOG:
    ENHANCED_ACTIVITY_REGISTRY[raw_contract.id] = _build_enhanced_activity(raw_contract)

for cap_contract in build_capture_contracts():
    ENHANCED_ACTIVITY_REGISTRY[cap_contract.id] = _build_enhanced_activity(cap_contract)

for multi_contract in build_multi_studio_contracts():
    ENHANCED_ACTIVITY_REGISTRY[multi_contract.id] = _build_enhanced_activity(multi_contract)


def get_enhanced_activity(activity_id: str) -> Optional[EnhancedActivityContract]:
    return ENHANCED_ACTIVITY_REGISTRY.get(activity_id)


def list_enhanced_activities(
    category: Optional[str] = None,
    studio: Optional[str] = None,
) -> List[EnhancedActivityContract]:
    activities = list(ENHANCED_ACTIVITY_REGISTRY.values())
    if studio:
        s = studio.lower()
        activities = [a for a in activities if a.studio.lower() == s]
    elif not category:
        # Default for unparameterized backward-compatible endpoint calls: canonical 134 Flow activities
        activities = [a for a in activities if a.studio.lower() == "flow"]

    if category and category.upper() != "ALL":
        activities = [a for a in activities if a.category.lower() == category.lower()]

    return activities
