"""M187: Universal Activity Registry (Definition, Implementation, Installation).

Implements Gate G10 Phase 3:
- registry_packages: Versioned packages for ACTIVITIES, TOOLS, SKILLS, MODULES.
- registry_items: Stable activity definitions with canonical keys.
- registry_item_releases: Immutable semantic version releases with execution contracts and digests.
- registry_installation_grants: Tenant/environment availability grants.
- Row-Level Security (RLS) policies for cross-tenant isolation and official package discovery.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "m187_universal_activity_registry"
down_revision = "m186_canonical_environments"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 0. Enforce strict lock timeout to prevent blocking concurrent transactions
    op.execute("SET lock_timeout = '5s';")

    # 1. Create registry_packages table
    op.execute("""
        CREATE TABLE IF NOT EXISTS public.registry_packages (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id UUID NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            package_slug VARCHAR(150) NOT NULL,
            display_name VARCHAR(200) NOT NULL,
            package_type VARCHAR(40) NOT NULL DEFAULT 'ACTIVITY_PACK',
            is_official BOOLEAN NOT NULL DEFAULT false,
            is_air_gapped BOOLEAN NOT NULL DEFAULT false,
            review_status VARCHAR(30) NOT NULL DEFAULT 'APPROVED',
            signing_fingerprint VARCHAR(255) NULL,
            description TEXT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT ck_reg_pkg_type CHECK (package_type IN ('ACTIVITY_PACK', 'TOOL_PACK', 'SKILL_PACK', 'MODULE_PACK')),
            CONSTRAINT ck_reg_pkg_review CHECK (review_status IN ('DRAFT', 'PENDING_SCAN', 'APPROVED', 'REJECTED', 'REVOKED'))
        );
        CREATE UNIQUE INDEX IF NOT EXISTS uq_reg_pkg_tenant_slug 
            ON public.registry_packages (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), package_slug);
        CREATE INDEX IF NOT EXISTS ix_reg_packages_tenant ON public.registry_packages(tenant_id, package_type);
        CREATE INDEX IF NOT EXISTS ix_reg_packages_official ON public.registry_packages(is_official);
    """)

    # 2. Create registry_items table (Activity / Tool / Skill / Module Definition)
    op.execute("""
        CREATE TABLE IF NOT EXISTS public.registry_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            package_id UUID NOT NULL REFERENCES public.registry_packages(id) ON DELETE CASCADE,
            item_kind VARCHAR(30) NOT NULL DEFAULT 'ACTIVITY',
            item_key VARCHAR(150) NOT NULL,
            display_name VARCHAR(200) NOT NULL,
            category VARCHAR(80) NOT NULL,
            primary_studio VARCHAR(40) NOT NULL DEFAULT 'flow',
            compatible_studios JSONB NOT NULL DEFAULT '["flow"]'::jsonb,
            icon_name VARCHAR(80) NOT NULL DEFAULT 'Layers',
            description TEXT NULL,
            governance_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
            is_deprecated BOOLEAN NOT NULL DEFAULT false,
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT ck_reg_item_kind CHECK (item_kind IN ('ACTIVITY', 'TOOL', 'SKILL', 'MODULE')),
            CONSTRAINT uq_reg_item_package_key UNIQUE(package_id, item_key)
        );
        CREATE INDEX IF NOT EXISTS ix_reg_items_key ON public.registry_items(item_key);
        CREATE INDEX IF NOT EXISTS ix_reg_items_studio_category ON public.registry_items(primary_studio, category);
    """)

    # 3. Create registry_item_releases table (Activity Implementation / Version)
    op.execute("""
        CREATE TABLE IF NOT EXISTS public.registry_item_releases (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            item_id UUID NOT NULL REFERENCES public.registry_items(id) ON DELETE CASCADE,
            semver VARCHAR(40) NOT NULL DEFAULT '1.0.0',
            package_sha256 VARCHAR(64) NOT NULL,
            signature VARCHAR(255) NOT NULL,
            artifact_storage_uri VARCHAR(512) NULL,
            execution_status VARCHAR(30) NOT NULL DEFAULT 'DECLARATIVE',
            execution_contract JSONB NOT NULL DEFAULT '{}'::jsonb,
            input_contract JSONB NOT NULL DEFAULT '[]'::jsonb,
            output_contract JSONB NOT NULL DEFAULT '[]'::jsonb,
            property_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
            reliability_policy JSONB NOT NULL DEFAULT '{}'::jsonb,
            review_status VARCHAR(30) NOT NULL DEFAULT 'APPROVED',
            created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            CONSTRAINT ck_reg_release_exec_status CHECK (execution_status IN ('EXECUTABLE', 'DECLARATIVE', 'MOCK', 'UNAVAILABLE')),
            CONSTRAINT ck_reg_release_review CHECK (review_status IN ('DRAFT', 'PENDING_SCAN', 'APPROVED', 'REJECTED', 'REVOKED')),
            CONSTRAINT uq_reg_release_item_semver UNIQUE(item_id, semver)
        );
        CREATE INDEX IF NOT EXISTS ix_reg_releases_item_status ON public.registry_item_releases(item_id, execution_status);
        CREATE INDEX IF NOT EXISTS ix_reg_releases_sha256 ON public.registry_item_releases(package_sha256);
    """)

    # 4. Create registry_installation_grants table (Activity Installation / Availability Grant)
    op.execute("""
        CREATE TABLE IF NOT EXISTS public.registry_installation_grants (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            item_id UUID NOT NULL REFERENCES public.registry_items(id) ON DELETE CASCADE,
            release_id UUID NULL REFERENCES public.registry_item_releases(id) ON DELETE CASCADE,
            tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
            environment_id UUID NULL REFERENCES public.deployment_environments(id) ON DELETE CASCADE,
            is_enabled BOOLEAN NOT NULL DEFAULT true,
            granted_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
            granted_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
            CONSTRAINT uq_reg_grant_item_tenant_env UNIQUE(item_id, tenant_id, environment_id)
        );
        CREATE INDEX IF NOT EXISTS ix_reg_grants_tenant_env ON public.registry_installation_grants(tenant_id, environment_id);
    """)

    # 5. Row-Level Security (RLS) setup
    op.execute("""
        ALTER TABLE public.registry_packages ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.registry_items ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.registry_item_releases ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.registry_installation_grants ENABLE ROW LEVEL SECURITY;

        ALTER TABLE public.registry_packages FORCE ROW LEVEL SECURITY;
        ALTER TABLE public.registry_items FORCE ROW LEVEL SECURITY;
        ALTER TABLE public.registry_item_releases FORCE ROW LEVEL SECURITY;
        ALTER TABLE public.registry_installation_grants FORCE ROW LEVEL SECURITY;

        -- RLS Policies for registry_packages
        DROP POLICY IF EXISTS p_reg_packages_select ON public.registry_packages;
        CREATE POLICY p_reg_packages_select ON public.registry_packages
            FOR SELECT USING (
                is_official = true 
                OR tenant_id IS NULL
                OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
            );

        DROP POLICY IF EXISTS p_reg_packages_modify ON public.registry_packages;
        CREATE POLICY p_reg_packages_modify ON public.registry_packages
            FOR ALL USING (
                tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
            );

        -- RLS Policies for registry_items
        DROP POLICY IF EXISTS p_reg_items_select ON public.registry_items;
        CREATE POLICY p_reg_items_select ON public.registry_items
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM public.registry_packages p
                    WHERE p.id = registry_items.package_id
                    AND (
                        p.is_official = true
                        OR p.tenant_id IS NULL
                        OR p.tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
                    )
                )
            );

        -- RLS Policies for registry_item_releases
        DROP POLICY IF EXISTS p_reg_releases_select ON public.registry_item_releases;
        CREATE POLICY p_reg_releases_select ON public.registry_item_releases
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM public.registry_items i
                    JOIN public.registry_packages p ON p.id = i.package_id
                    WHERE i.id = registry_item_releases.item_id
                    AND (
                        p.is_official = true
                        OR p.tenant_id IS NULL
                        OR p.tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
                    )
                )
            );

        -- RLS Policies for registry_installation_grants
        DROP POLICY IF EXISTS p_reg_grants_select ON public.registry_installation_grants;
        CREATE POLICY p_reg_grants_select ON public.registry_installation_grants
            FOR SELECT USING (
                tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
            );

        DROP POLICY IF EXISTS p_reg_grants_modify ON public.registry_installation_grants;
        CREATE POLICY p_reg_grants_modify ON public.registry_installation_grants
            FOR ALL USING (
                tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
            );

        -- Grants for application tenant role
        GRANT SELECT, INSERT, UPDATE, DELETE ON 
            public.registry_packages, 
            public.registry_items, 
            public.registry_item_releases, 
            public.registry_installation_grants 
        TO architectiq_app;
    """)


def downgrade() -> None:
    op.execute("SET lock_timeout = '5s';")
    op.execute("""
        DROP TABLE IF EXISTS public.registry_installation_grants CASCADE;
        DROP TABLE IF EXISTS public.registry_item_releases CASCADE;
        DROP TABLE IF EXISTS public.registry_items CASCADE;
        DROP TABLE IF EXISTS public.registry_packages CASCADE;
    """)
