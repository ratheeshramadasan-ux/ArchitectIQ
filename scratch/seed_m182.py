import os
import uuid
import sqlalchemy as sa
from sqlalchemy import create_engine, text

DATABASE_URL = "postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test"
engine = create_engine(DATABASE_URL)

BANKING_TENANT_ID = uuid.UUID("242c817b-d701-4583-8e29-c22c99b381e6")
BANKING_ORG_ID = uuid.UUID("aa9c5e57-d10b-4526-8078-addae2c6df6a")
RATHEESH_USER_ID = uuid.UUID("a0000000-0000-4000-8000-000000000002")
ANITHA_USER_ID = uuid.UUID("a0000000-0000-4000-8000-000000000003")
VIKRAM_USER_ID = uuid.UUID("a0000000-0000-4000-8000-000000000004")
DEV_ENV_ID = uuid.UUID("955f80d9-ee6d-46c9-8f04-fff721e9e7f0")

with engine.begin() as conn:
    # 0. Ensure Org & Tenant
    conn.execute(text(f"""
        INSERT INTO organizations (id, tenant_id, name, slug, created_at, folder_hierarchy_strategy)
        VALUES ('{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', 'Banking Operations Org', 'banking-operations-org', now(), 'INDEPENDENT')
        ON CONFLICT (id) DO NOTHING;
    """))

    conn.execute(text(f"""
        INSERT INTO tenants (id, organization_id, name, slug, created_at)
        VALUES ('{BANKING_TENANT_ID}', '{BANKING_ORG_ID}', 'Banking Operations', 'banking-operations', now())
        ON CONFLICT (id) DO UPDATE SET organization_id = '{BANKING_ORG_ID}';
    """))

    # 1. Ensure Default Workspace
    ws_id = uuid.UUID("8762aeba-6ff9-4075-b0ac-9d6e85b6d0d5")
    conn.execute(text(f"""
        INSERT INTO workspaces (id, tenant_id, name, slug, is_default, lifecycle_status, created_at, updated_at)
        VALUES ('{ws_id}', '{BANKING_TENANT_ID}', 'Default Workspace', 'default', true, 'ACTIVE', now(), now())
        ON CONFLICT (id) DO UPDATE SET is_default = true, lifecycle_status = 'ACTIVE';
    """))

    # Ensure DEV environment
    conn.execute(text(f"""
        INSERT INTO tenant_environments (id, tenant_id, name, display_name, is_enabled, is_default, created_at)
        VALUES ('{DEV_ENV_ID}', '{BANKING_TENANT_ID}', 'DEV', 'DEV - Development', true, true, now())
        ON CONFLICT (id) DO NOTHING;
    """))

    # Seed Users
    conn.execute(text(f"""
        INSERT INTO users (id, display_name, status, created_at)
        VALUES 
            ('{RATHEESH_USER_ID}', 'Ratheesh Ramadasan', 'ACTIVE', now()),
            ('{ANITHA_USER_ID}', 'Anitha K.', 'ACTIVE', now()),
            ('{VIKRAM_USER_ID}', 'Vikram S.', 'ACTIVE', now())
        ON CONFLICT (id) DO NOTHING;
    """))

    # Folders
    conn.execute(text(f"""
        INSERT INTO folders (id, name, organization_id, tenant_id, workspace_id, description, settings, created_at)
        VALUES 
            ('11111111-2222-3333-4444-555555555551', 'Claims Automation', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', 'End-to-end claims intake, validation and adjudication', '{{}}'::jsonb, now())
        ON CONFLICT (id) DO UPDATE SET workspace_id = '{ws_id}', tenant_id = '{BANKING_TENANT_ID}';

        INSERT INTO folders (id, name, organization_id, tenant_id, workspace_id, parent_folder_id, description, created_at)
        VALUES 
            ('11111111-2222-3333-4444-555555555552', 'Inbound', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', '11111111-2222-3333-4444-555555555551', 'Inbound claims data pipelines', now()),
            ('11111111-2222-3333-4444-555555555553', 'Outbound', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', '11111111-2222-3333-4444-555555555551', 'Outbound clearinghouse submissions', now()),
            ('11111111-2222-3333-4444-555555555554', 'Validations', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', '11111111-2222-3333-4444-555555555551', 'Claim eligibility & fraud validation rules', now()),
            ('11111111-2222-3333-4444-555555555555', 'Compliance', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', NULL, 'Regulatory compliance and audit artifacts', now()),
            ('11111111-2222-3333-4444-555555555556', 'SOX 404', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', '11111111-2222-3333-4444-555555555555', 'SOX 404 key financial control automation', now()),
            ('11111111-2222-3333-4444-555555555557', 'Insurance Operations', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', NULL, 'Life, health, and casualty policy workflows', now()),
            ('11111111-2222-3333-4444-555555555558', 'Wealth & Investment', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', NULL, 'Portfolio rebalancing and wealth management', now()),
            ('11111111-2222-3333-4444-555555555559', 'Digital Channels', '{BANKING_ORG_ID}', '{BANKING_TENANT_ID}', '{ws_id}', NULL, 'Mobile and online banking integration flows', now())
        ON CONFLICT (id) DO UPDATE SET workspace_id = '{ws_id}', tenant_id = '{BANKING_TENANT_ID}';
    """))

    # Seed Projects in Claims Automation
    conn.execute(text(f"""
        INSERT INTO projects (id, folder_id, tenant_id, name, project_type, owner_id, lifecycle_status, description, tags, criticality, data_classification, cost_center, created_at)
        VALUES 
            ('22222222-3333-4444-5555-666666666661', '11111111-2222-3333-4444-555555555551', '{BANKING_TENANT_ID}', 'ClaimsProcessingFlow', 'FLOW', '{RATHEESH_USER_ID}', 'ACTIVE', 'End-to-end claims intake, validation and adjudication.', '["Claims", "Automation", "RPA", "Banking"]'::jsonb, 'CRITICAL', 'RESTRICTED', 'CC-BANKING-CLAIMS', now()),
            ('22222222-3333-4444-5555-666666666662', '11111111-2222-3333-4444-555555555551', '{BANKING_TENANT_ID}', 'ProviderValidation', 'AGENT', '{ANITHA_USER_ID}', 'ACTIVE', 'Provider data validation and eligibility check', '["Agent", "Provider", "Validation"]'::jsonb, 'HIGH', 'CONFIDENTIAL', 'CC-BANKING-CLAIMS', now()),
            ('22222222-3333-4444-5555-666666666663', '11111111-2222-3333-4444-555555555551', '{BANKING_TENANT_ID}', 'ClaimsReconciliation', 'FLOW', '{VIKRAM_USER_ID}', 'ACTIVE', 'Daily claims and payment reconciliation', '["Reconciliation", "Finance"]'::jsonb, 'HIGH', 'RESTRICTED', 'CC-BANKING-CLAIMS', now())
        ON CONFLICT (id) DO UPDATE SET tenant_id = '{BANKING_TENANT_ID}', folder_id = '11111111-2222-3333-4444-555555555551';
    """))

    # Workflows
    conn.execute(text(f"""
        INSERT INTO workflow_definitions (id, tenant_id, project_id, name, slug, description, current_version, status, created_at, updated_at)
        VALUES 
            ('d31d7a6a-3a88-4f1f-8312-7403c489fca9', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666661', 'ClaimsProcessingFlow', 'claims-processing-flow', 'Claims Processing Flow', 4, 'PUBLISHED', now(), now()),
            ('fc788356-4455-4160-abf2-fc2805013b9c', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666662', 'ProviderValidation', 'provider-validation', 'Provider Validation Agent', 2, 'PUBLISHED', now(), now()),
            ('b61a76fa-f42e-41d3-9665-836cfc323bfd', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666663', 'ClaimsReconciliation', 'claims-reconciliation', 'Claims Reconciliation Flow', 3, 'PUBLISHED', now(), now())
        ON CONFLICT (id) DO NOTHING;
    """))

    # Deployments
    conn.execute(text(f"""
        INSERT INTO workflow_deployments (id, tenant_id, project_id, workflow_id, workflow_version, source_environment, target_environment, environment_id, status, canary_weight_pct, package_digest, signature, impact_analysis, created_at, updated_at)
        VALUES 
            ('33333333-4444-5555-6666-777777777771', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666661', 'd31d7a6a-3a88-4f1f-8312-7403c489fca9', 4, 'DEV', 'DEV', '{DEV_ENV_ID}', 'ACTIVE', 100, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'sig_sha256_claims_v4', '{{}}'::jsonb, now() - interval '2 hours', now() - interval '2 hours'),
            ('33333333-4444-5555-6666-777777777772', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666662', 'fc788356-4455-4160-abf2-fc2805013b9c', 2, 'DEV', 'DEV', '{DEV_ENV_ID}', 'ACTIVE', 100, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'sig_sha256_provider_v2', '{{}}'::jsonb, now() - interval '1 day', now() - interval '1 day'),
            ('33333333-4444-5555-6666-777777777773', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666663', 'b61a76fa-f42e-41d3-9665-836cfc323bfd', 3, 'DEV', 'DEV', '{DEV_ENV_ID}', 'ACTIVE', 100, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'sig_sha256_reconcile_v3', '{{}}'::jsonb, now() - interval '2 days', now() - interval '2 days')
        ON CONFLICT (id) DO NOTHING;
    """))

    # Release Package
    conn.execute(text(f"""
        INSERT INTO release_packages (id, tenant_id, project_id, version, checksum, package_manifest, created_by, created_at)
        VALUES 
            ('44444444-5555-6666-7777-888888888881', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666661', 'v4.4.0', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', '{{"package_name": "R-2026-014", "approval_status": "APPROVED", "approver": "VP Governance Approver"}}'::jsonb, '{RATHEESH_USER_ID}', now())
        ON CONFLICT (project_id, version) DO NOTHING;
    """))

    # Runtime Pool
    conn.execute(text(f"""
        INSERT INTO runtime_pools (id, tenant_id, name, pool_type, min_workers, max_workers, current_workers, status, created_at, updated_at)
        VALUES 
            ('55555555-6666-7777-8888-999999999991', '{BANKING_TENANT_ID}', 'ClaimsPool-01', 'WORKER', 2, 8, 4, 'HEALTHY', now(), now())
        ON CONFLICT (tenant_id, name) DO NOTHING;
    """))

    # Runtime Resources
    conn.execute(text("""
        INSERT INTO runtime_resources (id, pool_id, hostname, ip_address, cpu_usage_pct, memory_usage_pct, status, last_heartbeat)
        VALUES 
            ('66666666-7777-8888-9999-000000000001', '55555555-6666-7777-8888-999999999991', 'claims-wrk-01.corp.local', '10.240.12.11', 28.00, 41.00, 'ONLINE', now()),
            ('66666666-7777-8888-9999-000000000002', '55555555-6666-7777-8888-999999999991', 'claims-wrk-02.corp.local', '10.240.12.12', 26.50, 39.50, 'ONLINE', now()),
            ('66666666-7777-8888-9999-000000000003', '55555555-6666-7777-8888-999999999991', 'claims-wrk-03.corp.local', '10.240.12.13', 29.10, 42.00, 'ONLINE', now()),
            ('66666666-7777-8888-9999-000000000004', '55555555-6666-7777-8888-999999999991', 'claims-wrk-04.corp.local', '10.240.12.14', 27.80, 40.80, 'ONLINE', now())
        ON CONFLICT (id) DO NOTHING;
    """))

    # Runtime Assignment
    conn.execute(text(f"""
        INSERT INTO runtime_assignments (id, pool_id, project_id, environment_id, assigned_at)
        VALUES 
            ('77777777-8888-9999-0000-111111111111', '55555555-6666-7777-8888-999999999991', '22222222-3333-4444-5555-666666666661', '{DEV_ENV_ID}', now())
        ON CONFLICT (pool_id, project_id, environment_id) DO NOTHING;
    """))

    # Schedule
    conn.execute(text(f"""
        INSERT INTO workflow_schedules (id, tenant_id, project_id, environment_id, name, cron_expression, timezone, is_enabled, next_run_at, created_at, updated_at)
        VALUES 
            ('88888888-9999-0000-1111-222222222221', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666661', '{DEV_ENV_ID}', 'Claims Intake Daily (6:00 AM MT)', '0 6 * * *', 'America/Denver', true, '2026-11-18 06:00:00-07', now(), now())
        ON CONFLICT (id) DO NOTHING;
    """))

    # Maintenance Window
    conn.execute(text(f"""
        INSERT INTO maintenance_windows (id, tenant_id, name, description, start_time, end_time, recurrence_rule, timezone, scope, policy, status, created_by, created_at)
        VALUES 
            ('99999999-0000-1111-2222-333333333331', '{BANKING_TENANT_ID}', 'Claims Automation Infrastructure Upgrade', 'Scheduled database index optimization and worker patching', '2026-11-20 22:00:00-07', '2026-11-21 02:00:00-07', 'FREQ=MONTHLY;BYDAY=3FR', 'America/Denver', 'FOLDER', 'BLOCK_NEW', 'SCHEDULED', '{RATHEESH_USER_ID}', now())
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO maintenance_targets (id, window_id, target_type, target_id)
        VALUES 
            ('aaaaaaaa-1111-2222-3333-444444444441', '99999999-0000-1111-2222-333333333331', 'FOLDER', '11111111-2222-3333-4444-555555555551')
        ON CONFLICT (id) DO NOTHING;
    """))

    # Errors
    conn.execute(text(f"""
        INSERT INTO error_records (id, tenant_id, project_id, environment_id, error_code, message, stack_trace, root_cause, severity, status, occurred_at, retry_count)
        VALUES 
            ('bbbbbbbb-1111-2222-3333-444444444441', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666661', '{DEV_ENV_ID}', 'ERR_PAYMENT_GATEWAY_TIMEOUT', 'EDI 837D Parser & OCR timeout after 30000ms', 'HttpTimeoutException: Connection to clearinghouse endpoint timed out\\n  at TemporalPipeline.executeStep(pipeline.ts:142)', 'Clearinghouse upstream latency spike', 'ERROR', 'UNRESOLVED', now() - interval '45 minutes', 2),
            ('bbbbbbbb-1111-2222-3333-444444444442', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666662', '{DEV_ENV_ID}', 'ERR_VALIDATION_SCHEMA_MISMATCH', 'Provider NPI schema mismatch on field tax_id', 'SchemaValidationError: Missing required field tax_id in NPI envelope\\n  at ProviderValidationAgent.validate(agent.py:88)', 'Provider registry payload missing optional tax identifier', 'ERROR', 'INVESTIGATING', now() - interval '3 hours', 1),
            ('bbbbbbbb-1111-2222-3333-444444444443', '{BANKING_TENANT_ID}', '22222222-3333-4444-5555-666666666663', '{DEV_ENV_ID}', 'ERR_DB_DEADLOCK_RETRY', 'PostgreSQL transaction lock contention during batch settlement', 'psycopg.errors.DeadlockDetected: deadlock detected in settlement_ledger\\n  at batch_settlement.py:214', 'Concurrent ledger updates resolved by automatic retry', 'WARNING', 'RESOLVED', now() - interval '6 hours', 3)
        ON CONFLICT (id) DO NOTHING;
    """))

print("Seeded M182 test fixtures successfully!")
