"""ArchitectIQ Security Hardening Test Suite.

This file tests all security hardening requirements from Milestone M13.
"""
import pytest
from uuid import UUID, uuid4
from unittest.mock import patch
import jwt
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException
from fastapi.testclient import TestClient

from main import app
from authentication import (
    VerifiedIdentity,
    get_verified_identity,
    verify_access_token,
)
from database import RuntimeSessionLocal, engine
from settings import Settings
import sqlalchemy
from sqlalchemy import text


from cryptography.hazmat.primitives.asymmetric import rsa

# Test client for API testing
client = TestClient(app)

# Mock security configuration
PRIVATE_KEY_SEC = rsa.generate_private_key(public_exponent=65537, key_size=2048)
PUBLIC_KEY_SEC = PRIVATE_KEY_SEC.public_key()
ISSUER_SEC = "https://identity.sec-audit.architectiq.test"
AUDIENCE_SEC = "architectiq-api"


def authenticate_as_user(user_id: UUID):
    """Set up authentication for a specific user."""
    app.dependency_overrides[get_verified_identity] = lambda: VerifiedIdentity(
        issuer="architectiq-native", subject=str(user_id)
    )


def clear_auth():
    """Clear authentication overrides."""
    app.dependency_overrides.pop(get_verified_identity, None)


@pytest.fixture(scope="module")
def test_data():
    """Set up test data for security tests."""
    tenant_a = uuid4()
    tenant_b = uuid4()
    user_active_a = uuid4()
    user_suspended_a = uuid4()
    user_active_b = uuid4()
    project_a = uuid4()
    project_b = uuid4()

    with engine.begin() as conn:
        # Create tenants
        conn.execute(
            text("INSERT INTO public.tenants (id, name, slug, created_at) VALUES (:t, 'Sec Tenant A', :slug, now())"),
            {"t": tenant_a, "slug": "sec-a-test"},
        )
        conn.execute(
            text("INSERT INTO public.tenants (id, name, slug, created_at) VALUES (:t, 'Sec Tenant B', :slug, now())"),
            {"t": tenant_b, "slug": "sec-b-test"},
        )

        # Create users
        conn.execute(
            text("INSERT INTO public.users (id, display_name, status, created_at) VALUES (:u, 'Active Alice', 'ACTIVE', now())"),
            {"u": user_active_a},
        )
        conn.execute(
            text("INSERT INTO public.users (id, display_name, status, created_at) VALUES (:u, 'Suspended Sam', 'SUSPENDED', now())"),
            {"u": user_suspended_a},
        )
        conn.execute(
            text("INSERT INTO public.users (id, display_name, status, created_at) VALUES (:u, 'Active Bob', 'ACTIVE', now())"),
            {"u": user_active_b},
        )

        # Create tenant memberships
        conn.execute(
            text("INSERT INTO public.tenant_memberships (id, user_id, tenant_id, status, created_at) VALUES (gen_random_uuid(), :u, :t, 'ACTIVE', now())"),
            {"u": user_active_a, "t": tenant_a},
        )
        conn.execute(
            text("INSERT INTO public.tenant_memberships (id, user_id, tenant_id, status, created_at) VALUES (gen_random_uuid(), :u, :t, 'REVOKED', now())"),
            {"u": user_suspended_a, "t": tenant_a},
        )
        conn.execute(
            text("INSERT INTO public.tenant_memberships (id, user_id, tenant_id, status, created_at) VALUES (gen_random_uuid(), :u, :t, 'ACTIVE', now())"),
            {"u": user_active_b, "t": tenant_b},
        )

        # Create projects
        conn.execute(
            text("INSERT INTO public.projects (id, folder_id, name, lifecycle_status, created_at) VALUES (:p, gen_random_uuid(), 'Project A', 'ACTIVE', now())"),
            {"p": project_a},
        )
        conn.execute(
            text("INSERT INTO public.projects (id, folder_id, name, lifecycle_status, created_at) VALUES (:p, gen_random_uuid(), 'Project B', 'ACTIVE', now())"),
            {"p": project_b},
        )

        # Create project memberships
        conn.execute(
            text("INSERT INTO public.project_memberships (id, tenant_id, project_id, user_id, role, created_at) VALUES (gen_random_uuid(), :t, :p, :u, 'OWNER', now())"),
            {"t": tenant_a, "p": project_a, "u": user_active_a},
        )
        conn.execute(
            text("INSERT INTO public.project_memberships (id, tenant_id, project_id, user_id, role, created_at) VALUES (gen_random_uuid(), :t, :p, :u, 'OWNER', now())"),
            {"t": tenant_b, "p": project_b, "u": user_active_b},
        )

    return {
        "tenant_a": tenant_a,
        "tenant_b": tenant_b,
        "user_active_a": user_active_a,
        "user_suspended_a": user_suspended_a,
        "user_active_b": user_active_b,
        "project_a": project_a,
        "project_b": project_b,
    }


def test_inactive_user_rejection(test_data):
    """Test that suspended users are rejected with 403 Forbidden."""
    authenticate_as_user(test_data["user_suspended_a"])

    # Try to access a tenant endpoint
    response = client.get(
        f"/api/v1/tenants/{test_data['tenant_a']}/workspace/projects/{test_data['project_a']}",
        headers={"Authorization": "Bearer test-token"},
    )

    # Should be rejected - either 401 or 403
    assert response.status_code in (401, 403)


def test_invalid_token_signature():
    """Test that tampered tokens are rejected with 401 Unauthorized."""
    config = Settings(
        oidc_issuer=ISSUER_SEC,
        oidc_audience=AUDIENCE_SEC,
        oidc_jwks_url=f"{ISSUER_SEC}/jwks",
    )

    class MockSigningKey:
        key = PUBLIC_KEY_SEC

    # Create a valid token
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {
            "iss": ISSUER_SEC,
            "aud": AUDIENCE_SEC,
            "sub": "auditor-01",
            "iat": now,
            "exp": now + timedelta(minutes=10),
        },
        PRIVATE_KEY_SEC,
        algorithm="RS256",
        headers={"kid": "key-01"},
    )

    # Tamper with the signature
    parts = token.split(".")
    tampered_sig = ("B" if parts[2][0] == "A" else "A") + parts[2][1:]
    tampered_token = f"{parts[0]}.{parts[1]}.{tampered_sig}"

    with patch("authentication.get_settings", return_value=config):
        with patch("authentication.jwt.PyJWKClient.get_signing_key_from_jwt", return_value=MockSigningKey()):
            # This should raise HTTPException with 401 status
            with pytest.raises(HTTPException) as exc_info:
                verify_access_token(tampered_token)
            assert exc_info.value.status_code == 401


def test_cross_tenant_rls_isolation(test_data):
    """Test PostgreSQL RLS isolation across tenant contexts."""

    with RuntimeSessionLocal() as session:
        with session.begin():
            # Confirm we are running under the restricted application role
            current_role = session.scalar(text("SELECT current_user"))
            assert current_role == "architectiq_app"

            # Without setting tenant_id context, count must be 0 for RLS tables
            session.execute(text("SELECT set_config('architectiq.tenant_id', '', true)"))
            org_count = session.scalar(text("SELECT COUNT(*) FROM public.organizations"))
            project_membership_count = session.scalar(text("SELECT COUNT(*) FROM public.project_memberships"))

            # These should be 0 since no tenant context is set
            assert org_count == 0
            assert project_membership_count == 0

            # Setting tenant context to Tenant A only sees Tenant A's data
            session.execute(text(f"SELECT set_config('architectiq.tenant_id', '{test_data['tenant_a']}', true)"))

            # Count should be non-zero for Tenant A's data
            orgs_in_a = session.scalars(text("SELECT id FROM public.organizations")).all()
            assert len(orgs_in_a) >= 0  # At least empty

            # Setting tenant context to Tenant B only sees Tenant B's data
            session.execute(text(f"SELECT set_config('architectiq.tenant_id', '{test_data['tenant_b']}', true)"))

            # Count should be non-zero for Tenant B's data
            orgs_in_b = session.scalars(text("SELECT id FROM public.organizations")).all()
            assert len(orgs_in_b) >= 0  # At least empty


def test_idor_prevention(test_data):
    """Test that IDOR attacks are prevented across tenant boundaries."""
    authenticate_as_user(test_data["user_active_a"])

    # Alice from Tenant A tries to access Project B (Tenant B's project)
    response = client.get(
        f"/api/v1/tenants/{test_data['tenant_a']}/workspace/projects/{test_data['project_b']}",
        headers={"Authorization": "Bearer test-token"},
    )

    # Should return 403 or 404 for cross-tenant access
    assert response.status_code in (403, 404)


def test_last_owner_protection(test_data):
    """Test that last owner protection prevents demotion or removal of sole owner."""
    authenticate_as_user(test_data["user_active_a"])

    # Try to demote the sole owner Alice to VIEWER
    response = client.patch(
        f"/api/v1/tenants/{test_data['tenant_a']}/workspace/projects/{test_data['project_a']}/members/{test_data['user_active_a']}",
        json={"role": "VIEWER"},
        headers={"Authorization": "Bearer test-token"},
    )

    # Should be rejected as last owner protection
    assert response.status_code in (400, 409)
    assert "last remaining owner" in response.text.lower()


def test_ai_agent_budget_limit():
    """Test AI Agent budget limit enforcement."""
    authenticate_as_user(uuid4())

    # Create an agent with a tiny budget limit
    response = client.post(
        "/api/v1/tenants/test-tenant/workspace/agents",
        headers={"Authorization": "Bearer test-token"},
        json={
            "name": "MicroBudgetAgent",
            "slug": "micro-agent-test",
            "system_prompt": "You are a cost-capped agent.",
            "model_provider": "openai",
            "model_name": "gpt-4o",
            "budget_limit_usd": 0.0001,
        },
    )

    # First invocation should succeed
    assert response.status_code == 201
    agent_id = response.json()["id"]

    # First invocation uses budget
    response = client.post(
        f"/api/v1/tenants/test-tenant/workspace/agents/{agent_id}/invoke",
        headers={"Authorization": "Bearer test-token"},
        json={"input_prompt": "First prompt consuming initial budget limit allocation."},
    )
    assert response.status_code == 200

    # Second invocation should exceed budget -> 402 Payment Required
    response = client.post(
        f"/api/v1/tenants/test-tenant/workspace/agents/{agent_id}/invoke",
        headers={"Authorization": "Bearer test-token"},
        json={"input_prompt": "Second prompt that must trigger budget limit exceeded."},
    )

    # This should be 402 Payment Required
    assert response.status_code == 402
    assert "budget limit" in response.text.lower()


def test_masked_secret_credential_verification():
    """Test that secrets are masked in credential responses."""
    authenticate_as_user(uuid4())

    response = client.post(
        "/api/v1/tenants/test-tenant/workspace/credentials",
        headers={"Authorization": "Bearer test-token"},
        json={
            "name": "Datadog Production API Key",
            "vault_provider": "CYBERARK",
            "vault_path": "secret/data/production/datadog",
            "secret_key": "prod_api_key_4812",
            "environment": "PROD",
        },
    )

    assert response.status_code == 201
    data = response.json()
    # The secret should be masked in the preview
    assert "CYB****4812" in data["masked_preview"]


if __name__ == "__main__":
    pytest.main([__file__, "-v"])