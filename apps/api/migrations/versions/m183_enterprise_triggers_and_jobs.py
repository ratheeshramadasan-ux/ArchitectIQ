"""M183: Enterprise Trigger, Job & Scheduling Orchestration Schema.

Creates tables for:
- trigger_definitions
- trigger_revisions
- trigger_sources
- trigger_conditions
- trigger_schedules
- trigger_events
- job_definitions
- job_executions
- job_attempts
- dead_letter_events
- trigger_audit_events
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "m183_triggers_and_jobs"
down_revision = "m182_workspace_backfill"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()

    # 1. trigger_definitions
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS trigger_definitions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
            project_id UUID NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
            folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            trigger_type VARCHAR(50) NOT NULL DEFAULT 'TIME_SCHEDULE',
            status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
            health_status VARCHAR(50) NOT NULL DEFAULT 'HEALTHY',
            version INTEGER NOT NULL DEFAULT 1,
            target_type VARCHAR(50) NOT NULL DEFAULT 'FLOW',
            target_id UUID NOT NULL,
            target_version VARCHAR(50) NOT NULL DEFAULT 'LATEST',
            entry_point VARCHAR(100),
            environment_name VARCHAR(50) NOT NULL DEFAULT 'DEV',
            concurrency_policy VARCHAR(50) NOT NULL DEFAULT 'ALLOW_PARALLEL',
            max_parallel_jobs INTEGER NOT NULL DEFAULT 1,
            retry_policy JSONB NOT NULL DEFAULT '{"max_attempts": 3, "backoff_seconds": 5, "multiplier": 2.0}'::jsonb,
            timeout_seconds INTEGER NOT NULL DEFAULT 3600,
            is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
            deleted_at TIMESTAMP WITH TIME ZONE,
            created_by UUID REFERENCES users(id) ON DELETE SET NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_triggers_tenant_project ON trigger_definitions(tenant_id, project_id);
        CREATE INDEX IF NOT EXISTS ix_triggers_folder ON trigger_definitions(folder_id);
        CREATE INDEX IF NOT EXISTS ix_triggers_status ON trigger_definitions(status);
        CREATE INDEX IF NOT EXISTS ix_triggers_type ON trigger_definitions(trigger_type);
    """))

    # 2. trigger_revisions
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS trigger_revisions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            trigger_id UUID NOT NULL REFERENCES trigger_definitions(id) ON DELETE CASCADE,
            version INTEGER NOT NULL,
            configuration_json JSONB NOT NULL,
            change_summary TEXT,
            created_by UUID REFERENCES users(id) ON DELETE SET NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            CONSTRAINT uq_trigger_revision_version UNIQUE (trigger_id, version)
        );
    """))

    # 3. trigger_sources
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS trigger_sources (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            trigger_id UUID NOT NULL UNIQUE REFERENCES trigger_definitions(id) ON DELETE CASCADE,
            source_system VARCHAR(100) NOT NULL,
            connector_id UUID,
            event_type VARCHAR(100) NOT NULL,
            subscription_config JSONB NOT NULL DEFAULT '{}'::jsonb,
            auth_type VARCHAR(50) NOT NULL DEFAULT 'NONE',
            auth_secret_ref VARCHAR(255),
            webhook_secret VARCHAR(255),
            webhook_url_slug VARCHAR(255) UNIQUE,
            polling_interval_seconds INTEGER
        );
    """))

    # 4. trigger_conditions
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS trigger_conditions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            trigger_id UUID NOT NULL REFERENCES trigger_definitions(id) ON DELETE CASCADE,
            condition_type VARCHAR(50) NOT NULL DEFAULT 'FIELD_MATCH',
            field_path VARCHAR(255) NOT NULL,
            operator VARCHAR(50) NOT NULL DEFAULT 'EQUALS',
            expected_value VARCHAR(255) NOT NULL,
            logical_operator VARCHAR(10) NOT NULL DEFAULT 'AND',
            is_active BOOLEAN NOT NULL DEFAULT TRUE
        );
    """))

    # 5. trigger_schedules
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS trigger_schedules (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            trigger_id UUID NOT NULL UNIQUE REFERENCES trigger_definitions(id) ON DELETE CASCADE,
            schedule_type VARCHAR(50) NOT NULL DEFAULT 'CRON',
            cron_expression VARCHAR(100),
            interval_seconds INTEGER,
            timezone VARCHAR(50) NOT NULL DEFAULT 'America/Denver',
            start_date TIMESTAMP WITH TIME ZONE,
            end_date TIMESTAMP WITH TIME ZONE,
            misfire_policy VARCHAR(50) NOT NULL DEFAULT 'SKIP',
            overlap_policy VARCHAR(50) NOT NULL DEFAULT 'SKIP',
            business_calendar_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
            blackout_windows JSONB NOT NULL DEFAULT '[]'::jsonb,
            next_run_at TIMESTAMP WITH TIME ZONE,
            last_run_at TIMESTAMP WITH TIME ZONE
        );
    """))

    # 6. trigger_events
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS trigger_events (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
            trigger_id UUID REFERENCES trigger_definitions(id) ON DELETE SET NULL,
            source_system VARCHAR(100) NOT NULL,
            event_type VARCHAR(100) NOT NULL,
            idempotency_key VARCHAR(255),
            correlation_id VARCHAR(255) NOT NULL,
            headers JSONB NOT NULL DEFAULT '{}'::jsonb,
            payload JSONB NOT NULL DEFAULT '{}'::jsonb,
            status VARCHAR(50) NOT NULL DEFAULT 'RECEIVED',
            error_message TEXT,
            received_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_trigger_events_tenant_time ON trigger_events(tenant_id, received_at);
        CREATE INDEX IF NOT EXISTS ix_trigger_events_idempotency ON trigger_events(tenant_id, idempotency_key);
        CREATE INDEX IF NOT EXISTS ix_trigger_events_correlation ON trigger_events(correlation_id);
    """))

    # 7. job_definitions
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS job_definitions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
            project_id UUID NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
            trigger_id UUID REFERENCES trigger_definitions(id) ON DELETE SET NULL,
            name VARCHAR(255) NOT NULL,
            target_type VARCHAR(50) NOT NULL,
            target_id UUID NOT NULL,
            target_version VARCHAR(50) NOT NULL DEFAULT 'LATEST',
            entry_point VARCHAR(100),
            runtime_pool_id UUID REFERENCES runtime_pools(id) ON DELETE SET NULL,
            priority INTEGER NOT NULL DEFAULT 50,
            timeout_seconds INTEGER NOT NULL DEFAULT 3600,
            max_retries INTEGER NOT NULL DEFAULT 3,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_job_definitions_tenant_proj ON job_definitions(tenant_id, project_id);
    """))

    # 8. job_executions
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS job_executions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
            project_id UUID NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
            trigger_id UUID REFERENCES trigger_definitions(id) ON DELETE SET NULL,
            job_definition_id UUID REFERENCES job_definitions(id) ON DELETE SET NULL,
            correlation_id VARCHAR(255) NOT NULL,
            status VARCHAR(50) NOT NULL DEFAULT 'CREATED',
            priority INTEGER NOT NULL DEFAULT 50,
            inputs JSONB NOT NULL DEFAULT '{}'::jsonb,
            outputs JSONB NOT NULL DEFAULT '{}'::jsonb,
            worker_id VARCHAR(255),
            runtime_pool_id UUID REFERENCES runtime_pools(id) ON DELETE SET NULL,
            queued_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            started_at TIMESTAMP WITH TIME ZONE,
            completed_at TIMESTAMP WITH TIME ZONE,
            duration_ms INTEGER,
            retry_count INTEGER NOT NULL DEFAULT 0,
            error_message TEXT,
            stack_trace TEXT,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_job_executions_tenant_status ON job_executions(tenant_id, status);
        CREATE INDEX IF NOT EXISTS ix_job_executions_project ON job_executions(project_id);
        CREATE INDEX IF NOT EXISTS ix_job_executions_trigger ON job_executions(trigger_id);
        CREATE INDEX IF NOT EXISTS ix_job_executions_correlation ON job_executions(correlation_id);
    """))

    # 9. job_attempts
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS job_attempts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            job_execution_id UUID NOT NULL REFERENCES job_executions(id) ON DELETE CASCADE,
            attempt_number INTEGER NOT NULL,
            worker_id VARCHAR(255),
            status VARCHAR(50) NOT NULL,
            started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            completed_at TIMESTAMP WITH TIME ZONE,
            error_message TEXT
        );
    """))

    # 10. dead_letter_events
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS dead_letter_events (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
            trigger_id UUID REFERENCES trigger_definitions(id) ON DELETE SET NULL,
            event_id UUID REFERENCES trigger_events(id) ON DELETE SET NULL,
            reason TEXT NOT NULL,
            payload JSONB NOT NULL DEFAULT '{}'::jsonb,
            failure_count INTEGER NOT NULL DEFAULT 1,
            status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            last_attempt_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_dlq_tenant_status ON dead_letter_events(tenant_id, status);
        CREATE INDEX IF NOT EXISTS ix_dlq_trigger ON dead_letter_events(trigger_id);
    """))

    # 11. trigger_audit_events
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS trigger_audit_events (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
            trigger_id UUID REFERENCES trigger_definitions(id) ON DELETE SET NULL,
            project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
            action VARCHAR(100) NOT NULL,
            actor_email VARCHAR(255) NOT NULL,
            actor_role VARCHAR(100) NOT NULL DEFAULT 'TENANT_ADMIN',
            details JSONB NOT NULL DEFAULT '{}'::jsonb,
            outcome VARCHAR(50) NOT NULL DEFAULT 'SUCCESS',
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_trigger_audit_tenant_time ON trigger_audit_events(tenant_id, created_at);
        CREATE INDEX IF NOT EXISTS ix_trigger_audit_trigger ON trigger_audit_events(trigger_id);
    """))


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("""
        DROP TABLE IF EXISTS trigger_audit_events CASCADE;
        DROP TABLE IF EXISTS dead_letter_events CASCADE;
        DROP TABLE IF EXISTS job_attempts CASCADE;
        DROP TABLE IF EXISTS job_executions CASCADE;
        DROP TABLE IF EXISTS job_definitions CASCADE;
        DROP TABLE IF EXISTS trigger_events CASCADE;
        DROP TABLE IF EXISTS trigger_schedules CASCADE;
        DROP TABLE IF EXISTS trigger_conditions CASCADE;
        DROP TABLE IF EXISTS trigger_sources CASCADE;
        DROP TABLE IF EXISTS trigger_revisions CASCADE;
        DROP TABLE IF EXISTS trigger_definitions CASCADE;
    """))
