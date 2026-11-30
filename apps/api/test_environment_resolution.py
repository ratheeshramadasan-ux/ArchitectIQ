"""Unit and Integration Tests for G4 Canonical Environment Resolution Service.

Covers:
1. Legacy-only resolution (with dual-write flag disabled and enabled).
2. Canonical-only resolution (with dual-write flag disabled and enabled).
3. Matching dual-reference resolution.
4. Conflicting reference detection (rejection with EnvironmentConflictError).
5. Cross-tenant mismatch detection (rejection with EnvironmentTenantMismatchError).
6. Non-existent environment handling (rejection with EnvironmentNotFoundError).
"""

import uuid
import pytest
from sqlalchemy import select

from database import SessionLocal
from models import DeploymentEnvironment, EnvironmentIdMap, Tenant, TenantEnvironment
from environment_resolution_service import (
    EnvironmentResolutionService,
    EnvironmentConflictError,
    EnvironmentTenantMismatchError,
    EnvironmentNotFoundError,
    ResolvedEnvironment,
)


@pytest.fixture(scope="module")
def resolution_fixtures():
    """Create isolated test tenants and environments for resolution tests."""
    db = SessionLocal()
    tenant_a_id = uuid.uuid4()
    tenant_b_id = uuid.uuid4()

    # Tenants
    t_a = Tenant(id=tenant_a_id, name="Resolution Test Tenant A", slug=f"res-a-{uuid.uuid4().hex[:6]}")
    t_b = Tenant(id=tenant_b_id, name="Resolution Test Tenant B", slug=f"res-b-{uuid.uuid4().hex[:6]}")
    db.add_all([t_a, t_b])
    db.flush()

    # Legacy Tenant Environments
    legacy_a_dev_id = uuid.uuid4()
    legacy_a_prod_id = uuid.uuid4()
    legacy_b_dev_id = uuid.uuid4()

    lte_a_dev = TenantEnvironment(id=legacy_a_dev_id, tenant_id=tenant_a_id, name="DEV", display_name="Tenant A DEV")
    lte_a_prod = TenantEnvironment(id=legacy_a_prod_id, tenant_id=tenant_a_id, name="PROD", display_name="Tenant A PROD")
    lte_b_dev = TenantEnvironment(id=legacy_b_dev_id, tenant_id=tenant_b_id, name="DEV", display_name="Tenant B DEV")
    db.add_all([lte_a_dev, lte_a_prod, lte_b_dev])
    db.flush()

    # Canonical Deployment Environments
    canonical_a_dev_id = uuid.uuid4()
    canonical_a_prod_id = uuid.uuid4()
    canonical_b_dev_id = uuid.uuid4()

    cde_a_dev = DeploymentEnvironment(
        id=canonical_a_dev_id,
        tenant_id=tenant_a_id,
        name="DEV",
        display_name="Canonical A DEV",
        classification="DEV",
        legacy_tenant_env_id=legacy_a_dev_id,
    )
    cde_a_prod = DeploymentEnvironment(
        id=canonical_a_prod_id,
        tenant_id=tenant_a_id,
        name="PROD",
        display_name="Canonical A PROD",
        classification="PROD",
        legacy_tenant_env_id=legacy_a_prod_id,
    )
    cde_b_dev = DeploymentEnvironment(
        id=canonical_b_dev_id,
        tenant_id=tenant_b_id,
        name="DEV",
        display_name="Canonical B DEV",
        classification="DEV",
        legacy_tenant_env_id=legacy_b_dev_id,
    )
    db.add_all([cde_a_dev, cde_a_prod, cde_b_dev])
    db.flush()

    # Environment ID Mappings
    map_a_dev = EnvironmentIdMap(
        source_system="TENANT_ENVIRONMENTS",
        source_environment_id=legacy_a_dev_id,
        canonical_environment_id=canonical_a_dev_id,
        tenant_id=tenant_a_id,
        mapping_status="ACTIVE",
        mapping_justification="Test fixture mapping A DEV",
    )
    map_a_prod = EnvironmentIdMap(
        source_system="TENANT_ENVIRONMENTS",
        source_environment_id=legacy_a_prod_id,
        canonical_environment_id=canonical_a_prod_id,
        tenant_id=tenant_a_id,
        mapping_status="ACTIVE",
        mapping_justification="Test fixture mapping A PROD",
    )
    map_b_dev = EnvironmentIdMap(
        source_system="TENANT_ENVIRONMENTS",
        source_environment_id=legacy_b_dev_id,
        canonical_environment_id=canonical_b_dev_id,
        tenant_id=tenant_b_id,
        mapping_status="ACTIVE",
        mapping_justification="Test fixture mapping B DEV",
    )
    db.add_all([map_a_dev, map_a_prod, map_b_dev])
    db.commit()

    fixtures = {
        "tenant_a_id": tenant_a_id,
        "tenant_b_id": tenant_b_id,
        "legacy_a_dev_id": legacy_a_dev_id,
        "legacy_a_prod_id": legacy_a_prod_id,
        "legacy_b_dev_id": legacy_b_dev_id,
        "canonical_a_dev_id": canonical_a_dev_id,
        "canonical_a_prod_id": canonical_a_prod_id,
        "canonical_b_dev_id": canonical_b_dev_id,
    }
    yield fixtures
    db.close()


def test_legacy_only_resolution_without_dual_write(resolution_fixtures):
    """When dual-write is disabled, legacy-only request resolves legacy and keeps canonical None."""
    db = SessionLocal()
    service = EnvironmentResolutionService(db)

    f = resolution_fixtures
    res = service.resolve(
        tenant_id=f["tenant_a_id"],
        legacy_id=f["legacy_a_dev_id"],
        canonical_id=None,
        enforce_dual_write_flag=True,  # settings default is False
    )

    assert res.legacy_id == f["legacy_a_dev_id"]
    assert res.canonical_id is None
    assert res.name == "DEV"
    db.close()


def test_legacy_only_resolution_with_dual_write(resolution_fixtures):
    """When dual-write is enabled, legacy-only request resolves and populates canonical ID."""
    db = SessionLocal()
    service = EnvironmentResolutionService(db)

    f = resolution_fixtures
    res = service.resolve(
        tenant_id=f["tenant_a_id"],
        legacy_id=f["legacy_a_dev_id"],
        canonical_id=None,
        enforce_dual_write_flag=False,  # forces dual_write_enabled=True
    )

    assert res.legacy_id == f["legacy_a_dev_id"]
    assert res.canonical_id == f["canonical_a_dev_id"]
    assert res.classification == "DEV"
    db.close()


def test_canonical_only_resolution_with_dual_write(resolution_fixtures):
    """When canonical-only is provided and dual-write is enabled, resolves matching legacy ID."""
    db = SessionLocal()
    service = EnvironmentResolutionService(db)

    f = resolution_fixtures
    res = service.resolve(
        tenant_id=f["tenant_a_id"],
        legacy_id=None,
        canonical_id=f["canonical_a_prod_id"],
        enforce_dual_write_flag=False,
    )

    assert res.canonical_id == f["canonical_a_prod_id"]
    assert res.legacy_id == f["legacy_a_prod_id"]
    assert res.classification == "PROD"
    db.close()


def test_matching_dual_reference_resolution(resolution_fixtures):
    """When both canonical and legacy IDs match, resolution succeeds without conflict."""
    db = SessionLocal()
    service = EnvironmentResolutionService(db)

    f = resolution_fixtures
    res = service.resolve(
        tenant_id=f["tenant_a_id"],
        legacy_id=f["legacy_a_dev_id"],
        canonical_id=f["canonical_a_dev_id"],
    )

    assert res.canonical_id == f["canonical_a_dev_id"]
    assert res.legacy_id == f["legacy_a_dev_id"]
    assert res.classification == "DEV"
    db.close()


def test_conflicting_reference_rejection(resolution_fixtures):
    """When legacy DEV is passed with canonical PROD, rejects with EnvironmentConflictError."""
    db = SessionLocal()
    service = EnvironmentResolutionService(db)

    f = resolution_fixtures
    with pytest.raises(EnvironmentConflictError, match="Conflicting environment references detected"):
        service.resolve(
            tenant_id=f["tenant_a_id"],
            legacy_id=f["legacy_a_dev_id"],        # DEV
            canonical_id=f["canonical_a_prod_id"],  # PROD (Conflict!)
        )
    db.close()


def test_cross_tenant_mismatch_rejection(resolution_fixtures):
    """Passing Tenant B's environment for Tenant A must be rejected immediately."""
    db = SessionLocal()
    service = EnvironmentResolutionService(db)

    f = resolution_fixtures
    # Canonical cross-tenant mismatch
    with pytest.raises(EnvironmentTenantMismatchError, match="belongs to tenant"):
        service.resolve(
            tenant_id=f["tenant_a_id"],
            legacy_id=None,
            canonical_id=f["canonical_b_dev_id"],
        )

    # Legacy cross-tenant mismatch
    with pytest.raises(EnvironmentTenantMismatchError, match="belongs to tenant"):
        service.resolve(
            tenant_id=f["tenant_a_id"],
            legacy_id=f["legacy_b_dev_id"],
            canonical_id=None,
        )
    db.close()


def test_nonexistent_environment_rejection(resolution_fixtures):
    """Passing non-existent random UUIDs raises EnvironmentNotFoundError."""
    db = SessionLocal()
    service = EnvironmentResolutionService(db)

    fake_id = uuid.uuid4()
    f = resolution_fixtures
    with pytest.raises(EnvironmentNotFoundError, match="not found"):
        service.resolve(
            tenant_id=f["tenant_a_id"],
            legacy_id=fake_id,
            canonical_id=None,
        )
    db.close()
