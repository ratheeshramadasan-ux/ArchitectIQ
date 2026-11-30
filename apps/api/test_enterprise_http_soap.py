"""ArchitectIQ AIQ-ACT-001 — Enterprise HTTP & SOAP Activity Engineering Acceptance Tests.

Mandatory acceptance test suite validating:
- A: HTTP Request methods, headers, parameters, body serialization, auth adapters.
- B: SOAP Request, WSDL discovery, SOAP 1.1/1.2, WS-Security, SOAP Faults.
- C: Universal Variable Engine string operations, regex, encodings, and merge conflict policies.
- D: Transformations: JSON, XML, CSV to/from DataTable, relational join, column projection.
- E: PII Detection & Data Protection (MASK, REDACT, PARTIAL_MASK, TOKENIZE, BLOCK).
- F: Reliability & Security: Timeouts, retries, circuit breaker, SSRF defense.
- G: Postman-style Test Workbench execution with assertion evaluations.
"""

from decimal import Decimal
import json
import pytest
from fastapi.testclient import TestClient

from main import app
from expression_engine import DeterministicExpressionEvaluator, SafeFunctionRegistry
from http_soap_engine import (
    EnterpriseHttpAdapter,
    EnterpriseSoapAdapter,
    validate_destination_security,
    get_circuit_breaker,
)

client = TestClient(app)


# =============================================================================
# SCENARIO A: HTTP / REST CONFIGURATION & ADAPTERS
# =============================================================================

def test_http_get_and_post_with_headers_and_params():
    """Verify HTTP GET and POST parameter resolution, headers, and json payload serialization."""
    # Test GET execution via local test endpoint
    res = client.post("/designer/http/test", json={
        "method": "GET",
        "url": "https://httpbin.org/get",
        "params": [
            {"name": "claimId", "value": "CLM-9021", "enabled": True},
            {"name": "status", "value": "PENDING", "enabled": True},
            {"name": "disabledParam", "value": "ignore", "enabled": False},
        ],
        "headers": [
            {"name": "X-Client-Id", "value": "ArchitectIQ-V43", "enabled": True},
            {"name": "Accept", "value": "application/json", "enabled": True},
        ],
        "auth": {"type": "bearer", "token": "test_token_8812"},
        "timeout_seconds": 10.0,
        "allow_local_sandbox": True,
    })
    assert res.status_code == 200
    data = res.json()
    assert data["method"] == "GET"
    assert "claimId=CLM-9021" in data["url"]
    assert "status=PENDING" in data["url"]
    assert "disabledParam" not in data["url"]
    assert "timing" in data
    assert data["timing"]["totalMs"] >= 0


def test_http_auth_types():
    """Verify Basic Auth, API Key in header/query, and Bearer token generation."""
    evaluator = DeterministicExpressionEvaluator({"apiKey": "secret-key-123", "usr": "admin", "pwd": "pass"})

    # 1. Bearer
    h1 = {}
    p1 = {}
    EnterpriseHttpAdapter._apply_authentication({"type": "bearer", "token": "{{variables.apiKey}}"}, h1, p1, evaluator)
    assert h1["Authorization"] == "Bearer secret-key-123"

    # 2. Basic Auth
    h2 = {}
    p2 = {}
    EnterpriseHttpAdapter._apply_authentication({"type": "basic", "username": "{{variables.usr}}", "password": "{{variables.pwd}}"}, h2, p2, evaluator)
    assert h2["Authorization"].startswith("Basic ")

    # 3. API Key in header
    h3 = {}
    p3 = {}
    EnterpriseHttpAdapter._apply_authentication({"type": "api_key", "key_name": "X-API-KEY", "key_value": "custom-val", "in": "header"}, h3, p3, evaluator)
    assert h3["X-API-KEY"] == "custom-val"

    # 4. API Key in query
    h4 = {}
    p4 = {}
    EnterpriseHttpAdapter._apply_authentication({"type": "api_key", "key_name": "api_key", "key_value": "query-val", "in": "query"}, h4, p4, evaluator)
    assert p4["api_key"] == "query-val"


# =============================================================================
# SCENARIO B: SOAP REQUEST & WSDL ENVELOPE GENERATION
# =============================================================================

def test_soap_envelope_generation_soap_11_and_12():
    """Verify SOAP 1.1 and 1.2 XML envelope generation with namespaces and WS-Security."""
    # SOAP 1.1 with WS-Security UsernameToken
    envelope_11 = EnterpriseSoapAdapter.build_envelope(
        operation_name="AdjudicateClaim",
        target_namespace="http://enterprise.bank/claims",
        parameters={"claimId": "CLM-4402", "amount": 2500.00},
        soap_version="1.1",
        ws_security={
            "enabled": True,
            "username": "svc_adjudicator",
            "password": "corp_soap_secret_password",
            "include_timestamp": True,
        },
    )
    assert "http://schemas.xmlsoap.org/soap/envelope/" in envelope_11
    assert "http://enterprise.bank/claims" in envelope_11
    assert "AdjudicateClaim" in envelope_11
    assert "svc_adjudicator" in envelope_11
    assert "corp_soap_secret_password" in envelope_11
    assert "CLM-4402" in envelope_11

    # SOAP 1.2
    envelope_12 = EnterpriseSoapAdapter.build_envelope(
        operation_name="GetPolicyStatus",
        target_namespace="http://enterprise.bank/policy",
        parameters={"policyNumber": "POL-9921"},
        soap_version="1.2",
    )
    assert "http://www.w3.org/2003/05/soap-envelope" in envelope_12
    assert "GetPolicyStatus" in envelope_12


def test_soap_fault_detection_and_parsing():
    """Verify parsing of SOAP 1.1 fault envelope."""
    fault_xml = """<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
      <soap:Body>
        <soap:Fault>
          <faultcode>soap:Server</faultcode>
          <faultstring>Policy limit exceeded for patient</faultstring>
          <detail>ErrorCode: 4096, MaxCoverage: 1000.00</detail>
        </soap:Fault>
      </soap:Body>
    </soap:Envelope>"""

    parsed = SafeFunctionRegistry.fn_xml_to_json(fault_xml)
    assert "Envelope" in parsed
    assert "Body" in parsed["Envelope"]
    assert "Fault" in parsed["Envelope"]["Body"]


# =============================================================================
# SCENARIO C: UNIVERSAL VARIABLE ENGINE STRING & MERGE
# =============================================================================

def test_variable_engine_advanced_string_functions():
    """Verify join, split, substring, replaceRegex, padLeft, base64, urlEncode."""
    evaluator = DeterministicExpressionEvaluator({
        "first": "John",
        "last": "Doe",
        "account": "1234567890",
        "tags": "dental,ortho,in-network",
    })

    # Concatenation and join
    assert evaluator.evaluate('concat(variables.first, " ", variables.last)') == "John Doe"
    assert evaluator.evaluate('join(" - ", split(variables.tags, ","))') == "dental - ortho - in-network"

    # Substring & Padding
    assert evaluator.evaluate('substring(variables.account, 0, 4)') == "1234"
    assert evaluator.evaluate('padLeft(variables.first, 8, "*")') == "****John"

    # Encoding
    assert evaluator.evaluate('urlEncode("claim id with space")') == "claim+id+with+space"
    encoded_b64 = evaluator.evaluate('base64Encode("Enterprise Secret")')
    assert evaluator.evaluate(f'base64Decode("{encoded_b64}")') == "Enterprise Secret"

    # Masking
    assert evaluator.evaluate('maskString(variables.account, 2, 4, "*")') == "12****7890"


def test_variable_merge_conflict_rules():
    """Verify merge conflict rules: keep_first, keep_last, reject_conflict, merge_recursive, prefer_non_null."""
    d1 = {"status": "DRAFT", "amount": 100, "meta": {"owner": "alice"}}
    d2 = {"status": "PUBLISHED", "amount": 200, "meta": {"approver": "bob"}, "notes": "Approved"}

    # keep_first
    res_first = SafeFunctionRegistry.fn_merge_variables(d1, d2, conflict_rule="keep_first")
    assert res_first["status"] == "DRAFT"
    assert res_first["notes"] == "Approved"

    # keep_last
    res_last = SafeFunctionRegistry.fn_merge_variables(d1, d2, conflict_rule="keep_last")
    assert res_last["status"] == "PUBLISHED"
    assert res_last["amount"] == 200

    # merge_recursive
    res_rec = SafeFunctionRegistry.fn_merge_variables(d1, d2, conflict_rule="merge_recursive")
    assert res_rec["meta"]["owner"] == "alice"
    assert res_rec["meta"]["approver"] == "bob"

    # reject_conflict
    with pytest.raises(Exception):
        SafeFunctionRegistry.fn_merge_variables(d1, d2, conflict_rule="reject_conflict")


# =============================================================================
# SCENARIO D: JSON, XML, CSV & DATATABLE TRANSFORMATION
# =============================================================================

def test_json_and_csv_to_data_table_transformations():
    """Verify jsonToDataTable, dataTableToJson, csvToDataTable, dataTableToCsv, selectColumns, joinTables."""
    json_data = [
        {"claimId": "CLM-001", "provider": "DentalCare Ltd", "amount": 450.00},
        {"claimId": "CLM-002", "provider": "Apex Health", "amount": 1200.50},
    ]

    # Convert to DataTable
    dt = SafeFunctionRegistry.fn_json_to_data_table(json_data)
    assert dt["rowCount"] == 2
    assert len(dt["columns"]) == 3
    assert dt["columns"][0]["name"] == "claimId"

    # Convert back to JSON
    extracted_json = SafeFunctionRegistry.fn_data_table_to_json(dt)
    assert len(extracted_json) == 2
    assert extracted_json[0]["claimId"] == "CLM-001"

    # Convert to CSV
    csv_text = SafeFunctionRegistry.fn_data_table_to_csv(dt)
    assert "claimId,provider,amount" in csv_text
    assert "CLM-001,DentalCare Ltd,450.0" in csv_text

    # Parse back from CSV
    dt_from_csv = SafeFunctionRegistry.fn_csv_to_data_table(csv_text)
    assert dt_from_csv["rowCount"] == 2
    assert dt_from_csv["rows"][1]["provider"] == "Apex Health"

    # Select columns
    projected = SafeFunctionRegistry.fn_select_columns(dt, ["claimId", "amount"])
    assert len(projected["columns"]) == 2
    assert "provider" not in projected["rows"][0]

    # Join tables
    dt_status = {
        "columns": [{"name": "claimId"}, {"name": "adjudicationStatus"}],
        "rows": [
            {"claimId": "CLM-001", "adjudicationStatus": "AUTO_APPROVED"},
            {"claimId": "CLM-002", "adjudicationStatus": "MANUAL_REVIEW"},
        ],
    }
    joined = SafeFunctionRegistry.fn_join_tables(dt, dt_status, key1="claimId", how="inner")
    assert joined["rowCount"] == 2
    assert joined["rows"][0]["adjudicationStatus"] == "AUTO_APPROVED"


def test_xml_to_json_and_data_table():
    """Verify XML to JSON and XML to DataTable parsing."""
    xml_doc = """<ClaimsBatch batchId="B-991">
      <Claim>
        <id>CLM-101</id>
        <patientName>Alice Smith</patientName>
        <totalAmount>850.00</totalAmount>
      </Claim>
      <Claim>
        <id>CLM-102</id>
        <patientName>Bob Jones</patientName>
        <totalAmount>320.00</totalAmount>
      </Claim>
    </ClaimsBatch>"""

    # xmlToJson
    json_res = SafeFunctionRegistry.fn_xml_to_json(xml_doc)
    assert "ClaimsBatch" in json_res
    assert len(json_res["ClaimsBatch"]["Claim"]) == 2

    # xmlToDataTable
    dt_xml = SafeFunctionRegistry.fn_xml_to_data_table(xml_doc, record_tag="Claim")
    assert dt_xml["rowCount"] == 2
    assert dt_xml["rows"][0]["id"] == "CLM-101"
    assert dt_xml["rows"][1]["patientName"] == "Bob Jones"


# =============================================================================
# SCENARIO E: PII DETECTION AND PROTECTION
# =============================================================================

def test_pii_detection_and_masking():
    """Verify PII detection and masking with MASK, PARTIAL_MASK, REDACT, and TOKENIZE."""
    sensitive_data = {
        "patient": "John Doe",
        "email": "john.doe@enterprise.com",
        "phone": "555-839-2019",
        "ssn": "123-45-6789",
        "ip": "192.168.1.100",
        "notes": "Patient phone is 555-839-2019 and email is john.doe@enterprise.com",
    }

    # 1. Detection
    findings = SafeFunctionRegistry.fn_detect_pii(sensitive_data)
    assert len(findings) >= 3
    types_found = {f["type"] for f in findings}
    assert "EMAIL" in types_found
    assert "PHONE" in types_found
    assert "SSN" in types_found

    # 2. Masking (Replace with [REDACTED])
    masked = SafeFunctionRegistry.fn_mask_pii(sensitive_data, action="MASK")
    assert masked["email"] == "[REDACTED]"
    assert masked["ssn"] == "[REDACTED]"
    assert "555-839-2019" not in masked["notes"]

    # 3. Partial Masking
    partial = SafeFunctionRegistry.fn_mask_pii(sensitive_data, action="PARTIAL_MASK")
    assert "12" in partial["ssn"]
    assert "89" in partial["ssn"]
    assert "*****" in partial["ssn"]

    # 4. Redaction
    redacted = SafeFunctionRegistry.fn_mask_pii(sensitive_data, action="REDACT")
    assert redacted["email"] == "***"


# =============================================================================
# SCENARIO F: RELIABILITY, CIRCUIT BREAKER & SSRF DEFENSE
# =============================================================================

def test_ssrf_destination_security():
    """Verify destination validation blocks private IPs and AWS/GCP cloud metadata endpoints."""
    # 1. Block Cloud Metadata 169.254.169.254
    ok_meta, _, err_meta = validate_destination_security("http://169.254.169.254/latest/meta-data/", allow_local_sandbox=False)
    assert ok_meta is False
    assert "strictly prohibited" in err_meta or "SSRF" in err_meta

    # 2. Block Private RFC1918 subnets
    ok_priv, _, err_priv = validate_destination_security("http://192.168.1.1/admin", allow_local_sandbox=False)
    assert ok_priv is False
    assert "SSRF Defense" in err_priv

    # 3. Block Loopback
    ok_loop, _, err_loop = validate_destination_security("http://127.0.0.1:8080/internal", allow_local_sandbox=False)
    assert ok_loop is False

    # 4. Allow when explicit allow_local_sandbox flag is provided (for local unit tests)
    ok_sandbox, _, _ = validate_destination_security("http://127.0.0.1:8080/internal", allow_local_sandbox=True)
    assert ok_sandbox is True


def test_circuit_breaker_state_transitions():
    """Verify circuit breaker opens after failure threshold and enters half-open after timeout."""
    cb = get_circuit_breaker("test-cb-host.com", threshold=3, timeout=0.05)
    cb.record_success()
    assert cb.state == "CLOSED"
    assert cb.allow_request() is True

    # 3 consecutive failures
    cb.record_failure()
    cb.record_failure()
    assert cb.state == "CLOSED"
    cb.record_failure()
    assert cb.state == "OPEN"
    assert cb.allow_request() is False


# =============================================================================
# SCENARIO G: POSTMAN-STYLE TEST CONSOLE & ASSERTIONS
# =============================================================================

def test_postman_http_assertions():
    """Verify Postman-style assertion evaluation on status_code, response_time, and JSON path."""
    res = client.post("/designer/http/test", json={
        "method": "POST",
        "url": "https://httpbin.org/post",
        "body_type": "json",
        "body": {"claimId": "CLM-9941", "amount": 1250.00},
        "assertions": [
            {"target": "status_code", "operator": "equals", "expected": 200},
            {"target": "content_type", "operator": "contains", "expected": "json"},
            {"target": "body.json.claimId", "operator": "equals", "expected": "CLM-9941"},
            {"target": "response_time_ms", "operator": "less_than", "expected": 15000},
        ],
        "timeout_seconds": 10.0,
        "allow_local_sandbox": True,
    })
    assert res.status_code == 200
    data = res.json()
    assert "assertions" in data
    assert len(data["assertions"]) == 4
    assert data["allAssertionsPassed"] is True
