"""G4 Canonical Environment Resolution Service for ArchitectIQ.

Provides typed environment resolution, strict tenant validation, conflict detection,
and transactional dual-write coordination behind disabled-by-default feature flags.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from models import DeploymentEnvironment, EnvironmentIdMap, TenantEnvironment
from settings import get_settings


class EnvironmentResolutionError(Exception):
    """Base exception for environment resolution failures."""
    pass


class EnvironmentNotFoundError(EnvironmentResolutionError):
    """Raised when an environment cannot be located in the database."""
    pass


class EnvironmentTenantMismatchError(EnvironmentResolutionError):
    """Raised when an environment belongs to a different tenant than requested."""
    pass


class EnvironmentConflictError(EnvironmentResolutionError):
    """Raised when canonical and legacy environment references contradict each other."""
    pass


@dataclass(frozen=True)
class ResolvedEnvironment:
    """Immutable resolved environment tuple containing both IDs and verified metadata."""
    legacy_id: Optional[uuid.UUID]
    canonical_id: Optional[uuid.UUID]
    classification: str
    name: str
    tenant_id: uuid.UUID


class EnvironmentResolutionService:
    """Service to coordinate canonical and legacy environment resolution and dual-write."""

    def __init__(self, db: Session):
        self.db = db
        self.settings = get_settings()

    def resolve(
        self,
        tenant_id: uuid.UUID,
        legacy_id: Optional[uuid.UUID] = None,
        canonical_id: Optional[uuid.UUID] = None,
        enforce_dual_write_flag: bool = True,
    ) -> ResolvedEnvironment:
        """Resolve and validate environment references for a given tenant.

        Validates tenant isolation, detects conflicts between references, and computes
        dual-write assignments when the feature flag is enabled.
        """
        if legacy_id is None and canonical_id is None:
            raise EnvironmentResolutionError("At least one environment reference (legacy or canonical) must be provided.")

        dual_write_enabled = (
            self.settings.enable_canonical_env_dual_write
            if enforce_dual_write_flag
            else True
        )

        resolved_canonical_id: Optional[uuid.UUID] = None
        resolved_legacy_id: Optional[uuid.UUID] = None
        resolved_name: str = ""
        resolved_class: str = ""

        # Case 1: Canonical-Only provided
        if canonical_id is not None and legacy_id is None:
            c_env = self.db.get(DeploymentEnvironment, canonical_id)
            if not c_env:
                raise EnvironmentNotFoundError(f"Canonical environment {canonical_id} not found.")
            if c_env.tenant_id != tenant_id:
                raise EnvironmentTenantMismatchError(
                    f"Canonical environment {canonical_id} belongs to tenant {c_env.tenant_id}, not {tenant_id}."
                )

            resolved_canonical_id = c_env.id
            resolved_name = c_env.name
            resolved_class = c_env.classification

            if dual_write_enabled:
                # Find matching legacy ID from mapping table or legacy column
                resolved_legacy_id = c_env.legacy_tenant_env_id
                if not resolved_legacy_id:
                    mapping = self.db.scalar(
                        select(EnvironmentIdMap).where(
                            EnvironmentIdMap.canonical_environment_id == canonical_id,
                            EnvironmentIdMap.tenant_id == tenant_id,
                            EnvironmentIdMap.source_system == "TENANT_ENVIRONMENTS",
                        )
                    )
                    if mapping:
                        resolved_legacy_id = mapping.source_environment_id

        # Case 2: Legacy-Only provided
        elif legacy_id is not None and canonical_id is None:
            # Check tenant_environments
            t_env = self.db.get(TenantEnvironment, legacy_id)
            if not t_env:
                raise EnvironmentNotFoundError(f"Legacy environment {legacy_id} not found.")
            if t_env.tenant_id != tenant_id:
                raise EnvironmentTenantMismatchError(
                    f"Legacy environment {legacy_id} belongs to tenant {t_env.tenant_id}, not {tenant_id}."
                )

            resolved_legacy_id = t_env.id
            resolved_name = t_env.name
            resolved_class = getattr(t_env, "classification", t_env.name.upper())

            # Look up canonical mapping
            mapping = self.db.scalar(
                select(EnvironmentIdMap).where(
                    EnvironmentIdMap.source_environment_id == legacy_id,
                    EnvironmentIdMap.tenant_id == tenant_id,
                )
            )
            if mapping:
                resolved_canonical_id = mapping.canonical_environment_id
                c_env = self.db.get(DeploymentEnvironment, resolved_canonical_id)
                if c_env:
                    resolved_class = c_env.classification
            elif dual_write_enabled:
                # Also check direct legacy_tenant_env_id on deployment_environments
                c_env = self.db.scalar(
                    select(DeploymentEnvironment).where(
                        DeploymentEnvironment.legacy_tenant_env_id == legacy_id,
                        DeploymentEnvironment.tenant_id == tenant_id,
                    )
                )
                if c_env:
                    resolved_canonical_id = c_env.id
                    resolved_class = c_env.classification

            if not dual_write_enabled:
                # Without dual-write enabled, do not populate canonical reference
                resolved_canonical_id = None

        # Case 3: Both provided (Dual-Reference) -> Validate for conflicts
        else:
            assert legacy_id is not None and canonical_id is not None

            # Verify canonical environment
            c_env = self.db.get(DeploymentEnvironment, canonical_id)
            if not c_env:
                raise EnvironmentNotFoundError(f"Canonical environment {canonical_id} not found.")
            if c_env.tenant_id != tenant_id:
                raise EnvironmentTenantMismatchError(
                    f"Canonical environment {canonical_id} belongs to tenant {c_env.tenant_id}, not {tenant_id}."
                )

            # Verify legacy environment
            t_env = self.db.get(TenantEnvironment, legacy_id)
            if not t_env:
                raise EnvironmentNotFoundError(f"Legacy environment {legacy_id} not found.")
            if t_env.tenant_id != tenant_id:
                raise EnvironmentTenantMismatchError(
                    f"Legacy environment {legacy_id} belongs to tenant {t_env.tenant_id}, not {tenant_id}."
                )

            # Check mapping consistency
            mapping = self.db.scalar(
                select(EnvironmentIdMap).where(
                    EnvironmentIdMap.source_environment_id == legacy_id,
                    EnvironmentIdMap.tenant_id == tenant_id,
                )
            )

            is_match = False
            if mapping and mapping.canonical_environment_id == canonical_id:
                is_match = True
            elif c_env.legacy_tenant_env_id == legacy_id:
                is_match = True

            if not is_match:
                raise EnvironmentConflictError(
                    f"Conflicting environment references detected: legacy {legacy_id} "
                    f"does not map to canonical {canonical_id} for tenant {tenant_id}."
                )

            resolved_canonical_id = canonical_id
            resolved_legacy_id = legacy_id
            resolved_name = c_env.name
            resolved_class = c_env.classification

        return ResolvedEnvironment(
            legacy_id=resolved_legacy_id,
            canonical_id=resolved_canonical_id,
            classification=resolved_class,
            name=resolved_name,
            tenant_id=tenant_id,
        )
