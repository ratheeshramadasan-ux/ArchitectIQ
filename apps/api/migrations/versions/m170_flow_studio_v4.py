"""Milestone M17: Flow Studio V4.0 Enterprise Orchestration, Compiler, CRDT Collaboration & Debugger.

Specification: Flow Studio V4.0 (FS-01 to FS-16)
Delivers:
- flow_registry_items (Unified versioned registry for ACTIVITY, SKILL, TOOL, CONNECTOR, AGENT)
- workflow_compiled_plans (Immutable signed 7-stage compiler plans and dependency lockfiles)
- workflow_collaboration_sessions (Yjs-class CRDT state vector, document, and presence)
- workflow_comments (Anchored canvas/node/edge comments with @mentions)
- workflow_debug_sessions (Breakpoints, step-by-step trace, variable watches, side-effect-free MOCK_DEBUG)
- workflow_test_cases (Regression test cases with fixtures, mock outputs, and contract assertions)
- workflow_deployments (Signed environment promotion DEV->TEST->UAT->CANARY->PROD, canary weight, rollback)
- workflow_typed_events (Transactional domain events for flows, runs, activities, approvals, deployments)
- Full PostgreSQL Row-Level Security (RLS) policies and IAM grants
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "m170_flow_studio_v4"
down_revision = "m160_org_tenant_governance"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS public.flow_registry_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            item_kind VARCHAR(30) NOT NULL DEFAULT 'ACTIVITY',
            slug VARCHAR(150) NOT NULL,
            display_name VARCHAR(200) NOT NULL,
            category VARCHAR(80) NOT NULL,
            semver VARCHAR(40) NOT NULL DEFAULT '1.0.0',
            package_digest VARCHAR(64) NOT NULL,
            signature VARCHAR(255) NOT NULL,
            review_status VARCHAR(30) NOT NULL DEFAULT 'APPROVED',
            is_privileged BOOLEAN NOT NULL DEFAULT false,
            adapter_status VARCHAR(40) NOT NULL DEFAULT 'AVAILABLE',
            manifest JSONB NOT NULL DEFAULT '{}'::jsonb,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT uq_flow_registry_tenant_kind_slug_ver UNIQUE(tenant_id, item_kind, slug, semver),
            CONSTRAINT ck_flow_registry_item_kind CHECK (item_kind IN ('ACTIVITY', 'SKILL', 'TOOL', 'CONNECTOR', 'AGENT')),
            CONSTRAINT ck_flow_registry_review_status CHECK (review_status IN ('APPROVED', 'UNREVIEWED', 'REVOKED'))
        );
        CREATE INDEX IF NOT EXISTS ix_flow_registry_items_tenant ON public.flow_registry_items(tenant_id, item_kind);
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS public.workflow_compiled_plans (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            workflow_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
            version INTEGER NOT NULL,
            plan_sha256 VARCHAR(64) NOT NULL,
            signature VARCHAR(255) NOT NULL,
            compiler_version VARCHAR(30) NOT NULL DEFAULT '4.0.0',
            lockfile JSONB NOT NULL DEFAULT '{}'::jsonb,
            execution_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
            diagnostics JSONB NOT NULL DEFAULT '[]'::jsonb,
            policy_verdict VARCHAR(20) NOT NULL DEFAULT 'PASS',
            created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT uq_workflow_compiled_plan_version UNIQUE(workflow_id, version)
        );
        CREATE INDEX IF NOT EXISTS ix_workflow_compiled_plans_tenant ON public.workflow_compiled_plans(tenant_id, workflow_id);
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS public.workflow_collaboration_sessions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            workflow_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
            state_vector JSONB NOT NULL DEFAULT '{}'::jsonb,
            crdt_document JSONB NOT NULL DEFAULT '{}'::jsonb,
            presence_peers JSONB NOT NULL DEFAULT '[]'::jsonb,
            revision_number INTEGER NOT NULL DEFAULT 1,
            semantic_valid BOOLEAN NOT NULL DEFAULT true,
            last_diagnostics JSONB NOT NULL DEFAULT '[]'::jsonb,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT uq_workflow_collab_workflow UNIQUE(workflow_id)
        );
        CREATE INDEX IF NOT EXISTS ix_workflow_collab_tenant ON public.workflow_collaboration_sessions(tenant_id);
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS public.workflow_comments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            workflow_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
            anchor_type VARCHAR(20) NOT NULL DEFAULT 'NODE',
            anchor_id VARCHAR(100) NULL,
            position JSONB NOT NULL DEFAULT '{"x": 0, "y": 0}'::jsonb,
            content TEXT NOT NULL,
            mentions JSONB NOT NULL DEFAULT '[]'::jsonb,
            status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
            author_id UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
            author_email VARCHAR(200) NOT NULL DEFAULT 'architect@architectiq.io',
            resolved_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
            resolved_at TIMESTAMPTZ NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT ck_workflow_comments_anchor_type CHECK (anchor_type IN ('NODE', 'EDGE', 'CANVAS')),
            CONSTRAINT ck_workflow_comments_status CHECK (status IN ('OPEN', 'RESOLVED'))
        );
        CREATE INDEX IF NOT EXISTS ix_workflow_comments_workflow ON public.workflow_comments(tenant_id, workflow_id);
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS public.workflow_debug_sessions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
            workflow_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
            execution_mode VARCHAR(30) NOT NULL DEFAULT 'MOCK_DEBUG',
            status VARCHAR(30) NOT NULL DEFAULT 'STEPPING',
            breakpoints JSONB NOT NULL DEFAULT '[]'::jsonb,
            current_node_id VARCHAR(100) NULL,
            cursor_index INTEGER NOT NULL DEFAULT 0,
            execution_order JSONB NOT NULL DEFAULT '[]'::jsonb,
            variable_state JSONB NOT NULL DEFAULT '{}'::jsonb,
            watches JSONB NOT NULL DEFAULT '[]'::jsonb,
            step_trace JSONB NOT NULL DEFAULT '[]'::jsonb,
            side_effects_blocked INTEGER NOT NULL DEFAULT 0,
            created_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT ck_workflow_debug_mode CHECK (execution_mode IN ('MOCK_DEBUG', 'TEST')),
            CONSTRAINT ck_workflow_debug_status CHECK (status IN ('PAUSED_BREAKPOINT', 'STEPPING', 'COMPLETED', 'ABORTED'))
        );
        CREATE INDEX IF NOT EXISTS ix_workflow_debug_sessions_workflow ON public.workflow_debug_sessions(tenant_id, workflow_id);
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS public.workflow_test_cases (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
            workflow_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
            name VARCHAR(200) NOT NULL,
            fixture_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
            mock_node_outputs JSONB NOT NULL DEFAULT '{}'::jsonb,
            assertions JSONB NOT NULL DEFAULT '[]'::jsonb,
            last_status VARCHAR(20) NOT NULL DEFAULT 'UNTESTED',
            last_result JSONB NOT NULL DEFAULT '{}'::jsonb,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
        );
        CREATE INDEX IF NOT EXISTS ix_workflow_test_cases_workflow ON public.workflow_test_cases(tenant_id, workflow_id);
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS public.workflow_deployments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
            workflow_id UUID NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
            workflow_version INTEGER NOT NULL,
            compiled_plan_id UUID NULL REFERENCES public.workflow_compiled_plans(id) ON DELETE SET NULL,
            source_environment VARCHAR(20) NOT NULL DEFAULT 'DEV',
            target_environment VARCHAR(20) NOT NULL DEFAULT 'TEST',
            status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
            canary_weight_pct INTEGER NOT NULL DEFAULT 100,
            package_digest VARCHAR(64) NOT NULL,
            signature VARCHAR(255) NOT NULL,
            impact_analysis JSONB NOT NULL DEFAULT '{}'::jsonb,
            promoted_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
            approved_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
            rolled_back_from_id UUID NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT ck_workflow_deployments_target_env CHECK (target_environment IN ('DEV', 'TEST', 'UAT', 'CANARY', 'PROD')),
            CONSTRAINT ck_workflow_deployments_status CHECK (status IN ('ACTIVE', 'ROLLED_BACK', 'SUPERSEDED', 'PENDING_APPROVAL'))
        );
        CREATE INDEX IF NOT EXISTS ix_workflow_deployments_workflow_env ON public.workflow_deployments(tenant_id, workflow_id, target_environment);
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS public.workflow_typed_events (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            workflow_id UUID NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
            run_id UUID NULL REFERENCES public.workflow_runs(id) ON DELETE CASCADE,
            event_type VARCHAR(80) NOT NULL,
            correlation_id VARCHAR(100) NOT NULL,
            payload JSONB NOT NULL DEFAULT '{}'::jsonb,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
        );
        CREATE INDEX IF NOT EXISTS ix_workflow_typed_events_tenant ON public.workflow_typed_events(tenant_id, event_type, created_at DESC);
    """)

    tables = [
        "flow_registry_items",
        "workflow_compiled_plans",
        "workflow_collaboration_sessions",
        "workflow_comments",
        "workflow_debug_sessions",
        "workflow_test_cases",
        "workflow_deployments",
        "workflow_typed_events",
    ]
    for tbl in tables:
        op.execute(f"ALTER TABLE public.{tbl} ENABLE ROW LEVEL SECURITY;")
        op.execute(f"DROP POLICY IF EXISTS {tbl}_tenant_isolation ON public.{tbl};")
        op.execute(f"""
            CREATE POLICY {tbl}_tenant_isolation ON public.{tbl}
            FOR ALL TO architectiq_app
            USING (tenant_id = public.architectiq_current_tenant_id())
            WITH CHECK (tenant_id = public.architectiq_current_tenant_id());
        """)
        op.execute(f"GRANT ALL ON TABLE public.{tbl} TO architectiq;")
        op.execute(f"""
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'architectiq_app') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.{tbl} TO architectiq_app;
                END IF;
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'architectiq_audit_writer') THEN
                    GRANT SELECT ON TABLE public.{tbl} TO architectiq_audit_writer;
                END IF;
            END $$;
        """)


def downgrade() -> None:
    tables = [
        "workflow_typed_events",
        "workflow_deployments",
        "workflow_test_cases",
        "workflow_debug_sessions",
        "workflow_comments",
        "workflow_collaboration_sessions",
        "workflow_compiled_plans",
        "flow_registry_items",
    ]
    for tbl in tables:
        op.execute(f"DROP POLICY IF EXISTS {tbl}_tenant_isolation ON public.{tbl};")
        op.execute(f"DROP TABLE IF EXISTS public.{tbl} CASCADE;")
