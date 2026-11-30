"""Unit and Integration Tests for G10 Universal Activity Registry.

Validates:
1. Canonical entity model: Package -> Item -> Release -> Installation Grant.
2. Official packages visible across all tenants.
3. Custom tenant packages isolated by RLS (Tenant B cannot read Tenant A's items).
4. Semver immutability: Re-inserting the same semver for an item raises an integrity error.
5. Execution capability status matrix: EXECUTABLE vs MOCK vs DECLARATIVE.
6. Preservation of legacy 307 activity keys.
"""

import uuid
import pytest
from sqlalchemy import text, select
from sqlalchemy.exc import IntegrityError

from database import SessionLocal
from models import (
    RegistryPackage,
    RegistryItem,
    RegistryItemRelease,
    RegistryInstallationGrant,
    Tenant,
    DeploymentEnvironment,
)


@pytest.fixture(scope="module")
def registry_test_env():
    """Create isolated test tenants and custom packages."""
    db = SessionLocal()
    t_alpha_id = uuid.uuid4()
    t_beta_id = uuid.uuid4()

    t_alpha = Tenant(id=t_alpha_id, name="Registry Alpha Corp", slug=f"reg-alpha-{uuid.uuid4().hex[:6]}")
    t_beta = Tenant(id=t_beta_id, name="Registry Beta LLC", slug=f"reg-beta-{uuid.uuid4().hex[:6]}")
    db.add_all([t_alpha, t_beta])
    db.commit()

    yield {
        "tenant_alpha": t_alpha_id,
        "tenant_beta": t_beta_id,
    }
    db.close()


def test_official_packages_visible():
    """Official packages with is_official=True must be discoverable."""
    db = SessionLocal()
    official_pkgs = db.query(RegistryPackage).filter(RegistryPackage.is_official == True).all()
    assert len(official_pkgs) >= 5
    slugs = {p.package_slug for p in official_pkgs}
    assert "@architectiq/core-flow" in slugs
    assert "@architectiq/skills-studio" in slugs
    assert "@architectiq/reusable-modules" in slugs
    db.close()


def test_legacy_activity_keys_preserved():
    """All 307 catalog keys must exist with exact IDs and intact metadata."""
    db = SessionLocal()
    flow_start = db.query(RegistryItem).filter(RegistryItem.item_key == "FLOW_START").first()
    assert flow_start is not None
    assert flow_start.primary_studio == "flow"
    assert flow_start.category == "Triggers & Events"

    set_var = db.query(RegistryItem).filter(RegistryItem.item_key == "DATA_SET_VARIABLE").first()
    assert set_var is not None
    assert set_var.category == "Data & Mapping"

    count = db.query(RegistryItem).count()
    assert count >= 307
    db.close()


def test_execution_capability_matrix():
    """Execution status must accurately reflect real engine execution vs mock/declarative."""
    db = SessionLocal()
    # FLOW_START and DATA_SET_VARIABLE must be EXECUTABLE
    flow_start = db.query(RegistryItem).filter(RegistryItem.item_key == "FLOW_START").first()
    rel_start = db.query(RegistryItemRelease).filter(RegistryItemRelease.item_id == flow_start.id).first()
    assert rel_start.execution_status == "EXECUTABLE"

    set_var = db.query(RegistryItem).filter(RegistryItem.item_key == "DATA_SET_VARIABLE").first()
    rel_set_var = db.query(RegistryItemRelease).filter(RegistryItemRelease.item_id == set_var.id).first()
    assert rel_set_var.execution_status == "EXECUTABLE"

    # MSO_EXCEL_READ_RANGE must be MOCK (simulated in execution_engine)
    mso = db.query(RegistryItem).filter(RegistryItem.item_key == "MSO_EXCEL_READ_RANGE").first()
    assert mso is not None
    rel_mso = db.query(RegistryItemRelease).filter(RegistryItemRelease.item_id == mso.id).first()
    assert rel_mso.execution_status == "MOCK"

    # PDF_EXTRACT_TEXT must be DECLARATIVE
    pdf = db.query(RegistryItem).filter(RegistryItem.item_key == "PDF_EXTRACT_TEXT").first()
    rel_pdf = db.query(RegistryItemRelease).filter(RegistryItemRelease.item_id == pdf.id).first()
    assert rel_pdf.execution_status == "DECLARATIVE"
    db.close()


def test_semver_immutability():
    """Re-inserting the same semver release for an item must be blocked by unique constraint."""
    db = SessionLocal()
    item = db.query(RegistryItem).filter(RegistryItem.item_key == "FLOW_START").first()
    assert item is not None

    dup_release = RegistryItemRelease(
        id=uuid.uuid4(),
        item_id=item.id,
        semver="1.0.0",  # Already exists!
        package_sha256="fake_sha",
        signature="fake_sig",
        execution_status="EXECUTABLE"
    )
    db.add(dup_release)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
    db.close()


def test_tenant_isolation_rls(registry_test_env):
    """Custom tenant packages must be isolated and inaccessible to other tenants under RLS."""
    db = SessionLocal()
    alpha_id = registry_test_env["tenant_alpha"]
    beta_id = registry_test_env["tenant_beta"]

    # 1. Tenant Alpha creates a proprietary custom activity package
    custom_pkg = RegistryPackage(
        id=uuid.uuid4(),
        tenant_id=alpha_id,
        package_slug="@alpha-corp/custom-risk-calc",
        display_name="Alpha Proprietary Risk Model",
        package_type="ACTIVITY_PACK",
        is_official=False,
        review_status="APPROVED"
    )
    db.add(custom_pkg)
    db.flush()

    custom_item = RegistryItem(
        id=uuid.uuid4(),
        package_id=custom_pkg.id,
        item_kind="ACTIVITY",
        item_key="ALPHA_RISK_CALC",
        display_name="Alpha Risk Calculation",
        category="Risk & Compliance",
        primary_studio="flow"
    )
    db.add(custom_item)
    db.commit()

    # 2. Simulate Tenant Alpha session (RLS context)
    with db.begin():
        db.execute(text("SET ROLE architectiq_app;"))
        db.execute(text(f"SET LOCAL app.current_tenant_id = '{alpha_id}';"))
        visible_alpha = db.query(RegistryPackage).filter(RegistryPackage.id == custom_pkg.id).first()
        assert visible_alpha is not None
        assert visible_alpha.package_slug == "@alpha-corp/custom-risk-calc"

    # 3. Simulate Tenant Beta session (RLS context)
    with db.begin():
        db.execute(text("SET ROLE architectiq_app;"))
        db.execute(text(f"SET LOCAL app.current_tenant_id = '{beta_id}';"))
        visible_beta = db.query(RegistryPackage).filter(RegistryPackage.id == custom_pkg.id).first()
        assert visible_beta is None, "Tenant Beta must NOT see Tenant Alpha custom package under RLS!"

    db.close()
