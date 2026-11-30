import os
import uuid
import json
from datetime import datetime, timezone
import psycopg

raw_url = os.environ.get("DATABASE_URL", "postgresql://architectiq:Mad%407878@postgres:5432/architectiq_test")
DB_URL = raw_url.replace("postgresql+psycopg://", "postgresql://")

def run_phase_b():
    print("=== EXECUTING PHASE B: DATABASE QUARANTINE & REFERENCE WORKFLOW SETUP ===")
    conn = psycopg.connect(DB_URL)
    conn.autocommit = False
    cur = conn.cursor()

    try:
        # 1. Create quarantine schema
        print("Creating quarantine_archive schema...")
        cur.execute("CREATE SCHEMA IF NOT EXISTS quarantine_archive;")
        
        # 2. Archive dummy workflows into quarantine_archive before cleaning
        print("Archiving workflow_definitions and workflow_versions to quarantine_archive...")
        cur.execute("""
            CREATE TABLE IF NOT EXISTS quarantine_archive.workflow_definitions AS 
            SELECT * FROM public.workflow_definitions WHERE false;
        """)
        cur.execute("""
            CREATE TABLE IF NOT EXISTS quarantine_archive.workflow_versions AS 
            SELECT * FROM public.workflow_versions WHERE false;
        """)
        
        # Copy demo/fixture workflows to quarantine
        cur.execute("""
            INSERT INTO quarantine_archive.workflow_definitions
            SELECT * FROM public.workflow_definitions
            ON CONFLICT DO NOTHING;
        """)
        cur.execute("""
            INSERT INTO quarantine_archive.workflow_versions
            SELECT * FROM public.workflow_versions
            ON CONFLICT DO NOTHING;
        """)
        print("Quarantine archive populated successfully.")

        # 3. Clean dummy workflows from public.workflow_definitions
        # Retain only real items or start completely fresh with the reference project
        print("Cleaning dummy workflows from public schema...")
        cur.execute("DELETE FROM public.workflow_runs;")
        cur.execute("DELETE FROM public.workflow_versions;")
        cur.execute("DELETE FROM public.workflow_definitions;")
        print("Public workflow tables cleaned.")

        # 4. Ensure Banking Operations Tenant and Citibank Global Org exist
        cur.execute("SELECT id FROM organizations WHERE name IN ('Citibank Global', 'Citigroup Global') LIMIT 1;")
        org_row = cur.fetchone()
        if org_row:
            org_id = org_row[0]
        else:
            org_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO organizations (id, name, slug, status, created_at)
                VALUES (%s, 'Citibank Global', 'citibank-global', 'ACTIVE', clock_timestamp());
            """, (org_id,))

        cur.execute("SELECT id FROM tenants WHERE name = 'Banking Operations' LIMIT 1;")
        tenant_row = cur.fetchone()
        if tenant_row:
            tenant_id = tenant_row[0]
        else:
            tenant_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO tenants (id, organization_id, name, slug, status, created_at)
                VALUES (%s, %s, 'Banking Operations', 'banking-operations', 'ACTIVE', clock_timestamp());
            """, (tenant_id, org_id))

        print(f"Target Org ID: {org_id}, Tenant ID: {tenant_id}")

        # 5. Clean test capture folders and their projects under Banking Operations
        cur.execute("""
            DELETE FROM projects
            WHERE folder_id IN (SELECT id FROM folders WHERE tenant_id = %s AND name LIKE 'Test Capture Folder%%');
        """, (tenant_id,))
        cur.execute("""
            DELETE FROM folders 
            WHERE tenant_id = %s AND name LIKE 'Test Capture Folder%%';
        """, (tenant_id,))

        # 6. Ensure 'API Integrations' folder exists
        cur.execute("""
            SELECT id FROM folders WHERE tenant_id = %s AND name = 'API Integrations' LIMIT 1;
        """, (tenant_id,))
        folder_row = cur.fetchone()
        if folder_row:
            folder_id = folder_row[0]
        else:
            folder_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO folders (id, organization_id, parent_folder_id, name, created_at, tenant_id, environment_name, description, settings)
                VALUES (%s, %s, NULL, 'API Integrations', clock_timestamp(), %s, 'DEV', 'Enterprise API & Subflow Integrations', '{"inheritance": true}'::jsonb);
            """, (folder_id, org_id, tenant_id))

        # 7. Ensure 'Claims Automation Project' exists under API Integrations
        cur.execute("""
            SELECT id FROM projects WHERE folder_id = %s AND name = 'Claims Automation Project' LIMIT 1;
        """, (folder_id,))
        proj_row = cur.fetchone()
        if proj_row:
            project_id = proj_row[0]
        else:
            project_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO projects (id, folder_id, name, created_at, lifecycle_status, description, tags, criticality, data_classification)
                VALUES (%s, %s, 'Claims Automation Project', clock_timestamp(), 'ACTIVE', 
                        'Reference end-to-end integration project demonstrating HTTP, SOAP, PII masking, DataTables, and modular subflows.', 
                        '["reference", "aiq-ref-001", "claims"]'::jsonb, 'HIGH', 'CONFIDENTIAL');
            """, (project_id, folder_id))

        print(f"Project 'Claims Automation Project' ID: {project_id}")

        # 8. Define AIQ-REF-001 Reference Workflows
        ref_workflows = [
            {
                "name": "MainClaimsOrchestrator",
                "slug": "main-claims-orchestrator",
                "description": "Master claims orchestration workflow coordinating Intake, Validation, Settlement, and external services.",
                "status": "PUBLISHED",
                "definition": {
                    "nodes": [
                        {
                            "id": "node-start",
                            "type": "triggerNode",
                            "position": {"x": 100, "y": 200},
                            "data": {
                                "label": "Start: Claim Ingestion Trigger",
                                "nodeType": "TRIGGER",
                                "config": {"trigger_type": "WEBHOOK_EVENT", "event_topic": "claims.submitted"}
                            }
                        },
                        {
                            "id": "node-intake-subflow",
                            "type": "reuseNode",
                            "position": {"x": 340, "y": 200},
                            "data": {
                                "label": "Invoke: ClaimIntakeFlow",
                                "nodeType": "SUBFLOW",
                                "config": {
                                    "target_flow": "ClaimIntakeFlow",
                                    "arguments": {
                                        "in_ClaimId": "${variables.claim_id}",
                                        "out_ClaimPayload": "${variables.raw_payload}"
                                    }
                                }
                            }
                        },
                        {
                            "id": "node-validation-subflow",
                            "type": "reuseNode",
                            "position": {"x": 600, "y": 200},
                            "data": {
                                "label": "Invoke: ClaimValidationFlow",
                                "nodeType": "SUBFLOW",
                                "config": {
                                    "target_flow": "ClaimValidationFlow",
                                    "arguments": {
                                        "in_Payload": "${variables.raw_payload}",
                                        "out_IsValid": "${variables.is_valid}",
                                        "out_ProtectedTable": "${variables.claim_data_table}"
                                    }
                                }
                            }
                        },
                        {
                            "id": "node-decision",
                            "type": "decisionNode",
                            "position": {"x": 860, "y": 200},
                            "data": {
                                "label": "Decision: Is Claim Approved?",
                                "nodeType": "DECISION",
                                "config": {
                                    "condition": "variables.is_valid == true && variables.amount_usd <= 5000"
                                }
                            }
                        },
                        {
                            "id": "node-settlement-subflow",
                            "type": "reuseNode",
                            "position": {"x": 1120, "y": 140},
                            "data": {
                                "label": "Invoke: ClaimSettlementFlow",
                                "nodeType": "SUBFLOW",
                                "config": {
                                    "target_flow": "ClaimSettlementFlow",
                                    "arguments": {
                                        "in_ClaimTable": "${variables.claim_data_table}"
                                    }
                                }
                            }
                        },
                        {
                            "id": "node-review-human",
                            "type": "approvalNode",
                            "position": {"x": 1120, "y": 280},
                            "data": {
                                "label": "Human Specialist Review",
                                "nodeType": "APPROVAL",
                                "config": {
                                    "role": "Claims Compliance Officer",
                                    "timeout_hours": 24
                                }
                            }
                        },
                        {
                            "id": "node-end",
                            "type": "terminalNode",
                            "position": {"x": 1380, "y": 200},
                            "data": {
                                "label": "End: Claim Finalized",
                                "nodeType": "TERMINAL",
                                "config": {"audit_trail": True}
                            }
                        }
                    ],
                    "edges": [
                        {"id": "e-start-intake", "source": "node-start", "target": "node-intake-subflow", "type": "advancedFlowEdge"},
                        {"id": "e-intake-val", "source": "node-intake-subflow", "target": "node-validation-subflow", "type": "advancedFlowEdge"},
                        {"id": "e-val-dec", "source": "node-validation-subflow", "target": "node-decision", "type": "advancedFlowEdge"},
                        {"id": "e-dec-settle", "source": "node-decision", "target": "node-settlement-subflow", "sourceHandle": "true", "type": "advancedFlowEdge"},
                        {"id": "e-dec-review", "source": "node-decision", "target": "node-review-human", "sourceHandle": "false", "type": "advancedFlowEdge"},
                        {"id": "e-settle-end", "source": "node-settlement-subflow", "target": "node-end", "type": "advancedFlowEdge"},
                        {"id": "e-review-end", "source": "node-review-human", "target": "node-end", "type": "advancedFlowEdge"}
                    ],
                    "variables": [
                        {"id": "v1", "name": "claim_id", "type": "string", "scope": "WORKFLOW", "defaultValue": "CLM-2026-9901", "description": "Canonical claim ID"},
                        {"id": "v2", "name": "amount_usd", "type": "decimal", "scope": "WORKFLOW", "defaultValue": 1850.50, "description": "Total claim value"},
                        {"id": "v3", "name": "is_valid", "type": "boolean", "scope": "WORKFLOW", "defaultValue": False, "description": "Adjudication validation status"},
                        {"id": "v4", "name": "raw_payload", "type": "object", "scope": "WORKFLOW", "defaultValue": {}, "description": "Ingested claim JSON body"},
                        {"id": "v5", "name": "claim_data_table", "type": "datatable", "scope": "WORKFLOW", "defaultValue": [], "description": "Structured line items table"}
                    ],
                    "arguments": [
                        {"name": "in_ClaimId", "direction": "IN", "type": "string", "description": "Input claim reference ID"},
                        {"name": "out_FinalStatus", "direction": "OUT", "type": "string", "description": "Final settlement disposition"}
                    ]
                }
            },
            {
                "name": "ClaimIntakeFlow",
                "slug": "claim-intake-flow",
                "description": "Child flow handling HTTP/SOAP claim ingestion and schema normalization.",
                "status": "PUBLISHED",
                "definition": {
                    "nodes": [
                        {"id": "in-start", "type": "triggerNode", "position": {"x": 100, "y": 180}, "data": {"label": "Start: Intake", "nodeType": "TRIGGER"}},
                        {"id": "in-http", "type": "actionNode", "position": {"x": 340, "y": 180}, "data": {"label": "HTTP Request: Fetch Claim Details", "nodeType": "HTTP_REQUEST", "config": {"method": "GET", "url": "https://api.healthcare-provider.com/v1/claims/${arguments.in_ClaimId}"}}},
                        {"id": "in-end", "type": "terminalNode", "position": {"x": 600, "y": 180}, "data": {"label": "End: Return Normalized Claim", "nodeType": "TERMINAL"}}
                    ],
                    "edges": [
                        {"id": "ein-1", "source": "in-start", "target": "in-http", "type": "advancedFlowEdge"},
                        {"id": "ein-2", "source": "in-http", "target": "in-end", "type": "advancedFlowEdge"}
                    ],
                    "arguments": [
                        {"name": "in_ClaimId", "direction": "IN", "type": "string"},
                        {"name": "out_ClaimPayload", "direction": "OUT", "type": "object"}
                    ]
                }
            },
            {
                "name": "ClaimValidationFlow",
                "slug": "claim-validation-flow",
                "description": "Child flow executing DataTable line-item transformation and PII masking (SSN, MRN, DOB).",
                "status": "PUBLISHED",
                "definition": {
                    "nodes": [
                        {"id": "val-start", "type": "triggerNode", "position": {"x": 100, "y": 180}, "data": {"label": "Start: Validation", "nodeType": "TRIGGER"}},
                        {"id": "val-pii", "type": "actionNode", "position": {"x": 320, "y": 180}, "data": {"label": "PII Protection: Mask Sensitive Entities", "nodeType": "SECURITY", "config": {"mask_ssn": True, "mask_dob": True, "mask_credit_card": True}}},
                        {"id": "val-dt", "type": "actionNode", "position": {"x": 580, "y": 180}, "data": {"label": "DataTable: Transform Line Items", "nodeType": "DATA_TRANSFORM", "config": {"target_format": "DATATABLE"}}},
                        {"id": "val-end", "type": "terminalNode", "position": {"x": 840, "y": 180}, "data": {"label": "End: Validation Complete", "nodeType": "TERMINAL"}}
                    ],
                    "edges": [
                        {"id": "eval-1", "source": "val-start", "target": "val-pii", "type": "advancedFlowEdge"},
                        {"id": "eval-2", "source": "val-pii", "target": "val-dt", "type": "advancedFlowEdge"},
                        {"id": "eval-3", "source": "val-dt", "target": "val-end", "type": "advancedFlowEdge"}
                    ],
                    "arguments": [
                        {"name": "in_Payload", "direction": "IN", "type": "object"},
                        {"name": "out_IsValid", "direction": "OUT", "type": "boolean"},
                        {"name": "out_ProtectedTable", "direction": "OUT", "type": "datatable"}
                    ]
                }
            },
            {
                "name": "ClaimSettlementFlow",
                "slug": "claim-settlement-flow",
                "description": "Child flow issuing settlement disbursements via SOAP/WS-Security gateway.",
                "status": "PUBLISHED",
                "definition": {
                    "nodes": [
                        {"id": "stl-start", "type": "triggerNode", "position": {"x": 100, "y": 180}, "data": {"label": "Start: Settlement", "nodeType": "TRIGGER"}},
                        {"id": "stl-soap", "type": "actionNode", "position": {"x": 340, "y": 180}, "data": {"label": "SOAP Request: IssueDisbursement", "nodeType": "SOAP_REQUEST", "config": {"soap_action": "DisburseSettlement", "version": "SOAP_1_2"}}},
                        {"id": "stl-end", "type": "terminalNode", "position": {"x": 600, "y": 180}, "data": {"label": "End: Settlement Dispatched", "nodeType": "TERMINAL"}}
                    ],
                    "edges": [
                        {"id": "estl-1", "source": "stl-start", "target": "stl-soap", "type": "advancedFlowEdge"},
                        {"id": "estl-2", "source": "stl-soap", "target": "stl-end", "type": "advancedFlowEdge"}
                    ],
                    "arguments": [
                        {"name": "in_ClaimTable", "direction": "IN", "type": "datatable"},
                        {"name": "out_DisbursementId", "direction": "OUT", "type": "string"}
                    ]
                }
            },
            {
                "name": "ReusableHTTPService",
                "slug": "reusable-http-service",
                "description": "Reusable service activity wrapper for enterprise RESTful invocations.",
                "status": "PUBLISHED",
                "definition": {
                    "nodes": [
                        {"id": "svc-h-start", "type": "triggerNode", "position": {"x": 100, "y": 180}, "data": {"label": "Start", "nodeType": "TRIGGER"}},
                        {"id": "svc-h-call", "type": "actionNode", "position": {"x": 320, "y": 180}, "data": {"label": "Enterprise HTTP Client", "nodeType": "HTTP_REQUEST"}},
                        {"id": "svc-h-end", "type": "terminalNode", "position": {"x": 560, "y": 180}, "data": {"label": "Return Response", "nodeType": "TERMINAL"}}
                    ],
                    "edges": [
                        {"id": "esvc-h-1", "source": "svc-h-start", "target": "svc-h-call", "type": "advancedFlowEdge"},
                        {"id": "esvc-h-2", "source": "svc-h-call", "target": "svc-h-end", "type": "advancedFlowEdge"}
                    ]
                }
            },
            {
                "name": "ReusableSOAPService",
                "slug": "reusable-soap-service",
                "description": "Reusable service activity wrapper for enterprise SOAP/WCF invocations.",
                "status": "PUBLISHED",
                "definition": {
                    "nodes": [
                        {"id": "svc-s-start", "type": "triggerNode", "position": {"x": 100, "y": 180}, "data": {"label": "Start", "nodeType": "TRIGGER"}},
                        {"id": "svc-s-call", "type": "actionNode", "position": {"x": 320, "y": 180}, "data": {"label": "Enterprise SOAP Client", "nodeType": "SOAP_REQUEST"}},
                        {"id": "svc-s-end", "type": "terminalNode", "position": {"x": 560, "y": 180}, "data": {"label": "Return XML", "nodeType": "TERMINAL"}}
                    ],
                    "edges": [
                        {"id": "esvc-s-1", "source": "svc-s-start", "target": "svc-s-call", "type": "advancedFlowEdge"},
                        {"id": "esvc-s-2", "source": "svc-s-call", "target": "svc-s-end", "type": "advancedFlowEdge"}
                    ]
                }
            }
        ]

        # Insert reference workflows
        for wf_data in ref_workflows:
            wf_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO workflow_definitions (id, tenant_id, project_id, name, slug, description, current_version, status, created_at, updated_at)
                VALUES (%s, %s, %s, %s, %s, %s, 1, %s, clock_timestamp(), clock_timestamp());
            """, (wf_id, tenant_id, project_id, wf_data["name"], wf_data["slug"], wf_data["description"], wf_data["status"]))

            ver_id = uuid.uuid4()
            cur.execute("""
                INSERT INTO workflow_versions (id, tenant_id, workflow_id, version, definition, status, change_summary, created_at)
                VALUES (%s, %s, %s, 1, %s, %s, 'Initial reference baseline AIQ-REF-001', clock_timestamp());
            """, (ver_id, tenant_id, wf_id, json.dumps(wf_data["definition"]), wf_data["status"]))
            print(f"Created Reference Workflow: {wf_data['name']} (ID: {wf_id})")

        conn.commit()
        print("=== PHASE B QUARANTINE & SETUP COMPLETED SUCCESSFULLY ===")

    except Exception as e:
        conn.rollback()
        print(f"Error during Phase B execution: {e}")
        raise
    finally:
        conn.close()

if __name__ == "__main__":
    run_phase_b()
