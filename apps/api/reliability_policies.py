"""ArchitectIQ Flow Studio V4.3 — Reusable Reliability Policy Engine.

Implements first-class Reliability Policy Objects with 4-tier inheritance:
  Tenant Baseline -> Flow Policy -> Group Policy -> Activity Policy
Enforces non-weakening constraints, platform timeout/retry ceilings, and
Temporal-compatible retry and circuit breaker configurations.
"""

from __future__ import annotations

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class JitterType(str, Enum):
    NONE = "NONE"
    HALF = "HALF"
    FULL = "FULL"


class FailureAction(str, Enum):
    THROW = "THROW"
    ROUTE_TO_FAULT_PORT = "ROUTE_TO_FAULT_PORT"
    COMPENSATE_SAGA = "COMPENSATE_SAGA"
    SUSPEND_FOR_HUMAN = "SUSPEND_FOR_HUMAN"


class CircuitBreakerSpec(BaseModel):
    enabled: bool = False
    consecutive_failures_threshold: int = 5
    recovery_time_seconds: int = 30
    half_open_max_requests: int = 2


class ReliabilityPolicyObject(BaseModel):
    """A first-class, reusable Reliability Policy Object."""
    policy_id: str
    name: str
    description: Optional[str] = None
    scope: str = "FLOW"  # TENANT, FLOW, GROUP, ACTIVITY
    inherit_from: Optional[str] = "TENANT_BASELINE"

    # Properties
    timeout_seconds: Optional[int] = 300
    max_attempts: Optional[int] = 3
    initial_backoff_seconds: Optional[float] = 2.0
    max_backoff_seconds: Optional[float] = 30.0
    backoff_coefficient: Optional[float] = 2.0
    jitter: JitterType = JitterType.FULL
    non_retryable_errors: List[str] = Field(
        default_factory=lambda: ["ValidationError", "AuthorizationError", "SchemaMismatchError"]
    )

    # Circuit Breaker & Idempotency
    circuit_breaker: CircuitBreakerSpec = Field(default_factory=CircuitBreakerSpec)
    idempotency_enforced: bool = True

    # Failure dispatch
    on_failure: FailureAction = FailureAction.ROUTE_TO_FAULT_PORT
    capture_diagnostics: bool = True


# Tenant Hard Platform Ceilings
TENANT_RELIABILITY_BASELINE = ReliabilityPolicyObject(
    policy_id="tenant-baseline-policy",
    name="Tenant Baseline Reliability Policy",
    description="Mandatory tenant platform safety limits and baseline defaults",
    scope="TENANT",
    inherit_from=None,
    timeout_seconds=600,         # Maximum allowable timeout: 10 minutes
    max_attempts=5,              # Maximum allowable retry attempts
    initial_backoff_seconds=1.0,
    max_backoff_seconds=60.0,
    backoff_coefficient=2.0,
    jitter=JitterType.FULL,
    non_retryable_errors=["ValidationError", "AuthorizationError", "SecurityPolicyViolation"],
    circuit_breaker=CircuitBreakerSpec(enabled=True, consecutive_failures_threshold=5, recovery_time_seconds=30),
    on_failure=FailureAction.ROUTE_TO_FAULT_PORT,
    capture_diagnostics=True,
)


class EffectiveReliabilityResolver:
    """Resolves hierarchical reliability policy across Tenant -> Flow -> Group -> Activity."""

    @staticmethod
    def resolve(
        tenant_baseline: ReliabilityPolicyObject,
        flow_policy: Optional[ReliabilityPolicyObject] = None,
        group_policy: Optional[ReliabilityPolicyObject] = None,
        activity_policy: Optional[ReliabilityPolicyObject] = None,
    ) -> Dict[str, Any]:
        """Calculates effective resolved reliability policy, clamping to tenant ceiling."""

        # Start with tenant baseline values
        effective_timeout = tenant_baseline.timeout_seconds or 300
        effective_max_attempts = tenant_baseline.max_attempts or 3
        effective_init_backoff = tenant_baseline.initial_backoff_seconds or 1.0
        effective_max_backoff = tenant_baseline.max_backoff_seconds or 60.0
        effective_coeff = tenant_baseline.backoff_coefficient or 2.0
        effective_jitter = tenant_baseline.jitter
        effective_non_retryable = set(tenant_baseline.non_retryable_errors)
        effective_on_failure = tenant_baseline.on_failure
        effective_circuit_breaker = tenant_baseline.circuit_breaker.model_dump()

        sources = {
            "timeout_seconds": "TENANT_BASELINE",
            "max_attempts": "TENANT_BASELINE",
            "initial_backoff_seconds": "TENANT_BASELINE",
            "max_backoff_seconds": "TENANT_BASELINE",
            "jitter": "TENANT_BASELINE",
            "on_failure": "TENANT_BASELINE",
        }

        # Apply Flow Policy if present
        if flow_policy:
            if flow_policy.timeout_seconds is not None:
                effective_timeout = min(flow_policy.timeout_seconds, tenant_baseline.timeout_seconds or 600)
                sources["timeout_seconds"] = "FLOW_POLICY"
            if flow_policy.max_attempts is not None:
                effective_max_attempts = min(flow_policy.max_attempts, tenant_baseline.max_attempts or 5)
                sources["max_attempts"] = "FLOW_POLICY"
            if flow_policy.initial_backoff_seconds is not None:
                effective_init_backoff = flow_policy.initial_backoff_seconds
                sources["initial_backoff_seconds"] = "FLOW_POLICY"
            if flow_policy.max_backoff_seconds is not None:
                effective_max_backoff = flow_policy.max_backoff_seconds
                sources["max_backoff_seconds"] = "FLOW_POLICY"
            if flow_policy.jitter:
                effective_jitter = flow_policy.jitter
                sources["jitter"] = "FLOW_POLICY"
            effective_non_retryable.update(flow_policy.non_retryable_errors)
            if flow_policy.on_failure:
                effective_on_failure = flow_policy.on_failure
                sources["on_failure"] = "FLOW_POLICY"

        # Apply Group Policy if present
        if group_policy:
            if group_policy.timeout_seconds is not None:
                effective_timeout = min(group_policy.timeout_seconds, tenant_baseline.timeout_seconds or 600)
                sources["timeout_seconds"] = "GROUP_POLICY"
            if group_policy.max_attempts is not None:
                effective_max_attempts = min(group_policy.max_attempts, tenant_baseline.max_attempts or 5)
                sources["max_attempts"] = "GROUP_POLICY"
            if group_policy.initial_backoff_seconds is not None:
                effective_init_backoff = group_policy.initial_backoff_seconds
                sources["initial_backoff_seconds"] = "GROUP_POLICY"
            if group_policy.max_backoff_seconds is not None:
                effective_max_backoff = group_policy.max_backoff_seconds
                sources["max_backoff_seconds"] = "GROUP_POLICY"
            if group_policy.jitter:
                effective_jitter = group_policy.jitter
                sources["jitter"] = "GROUP_POLICY"
            effective_non_retryable.update(group_policy.non_retryable_errors)
            if group_policy.on_failure:
                effective_on_failure = group_policy.on_failure
                sources["on_failure"] = "GROUP_POLICY"

        # Apply Activity Policy if present
        if activity_policy:
            if activity_policy.timeout_seconds is not None:
                effective_timeout = min(activity_policy.timeout_seconds, tenant_baseline.timeout_seconds or 600)
                sources["timeout_seconds"] = "ACTIVITY_POLICY"
            if activity_policy.max_attempts is not None:
                effective_max_attempts = min(activity_policy.max_attempts, tenant_baseline.max_attempts or 5)
                sources["max_attempts"] = "ACTIVITY_POLICY"
            if activity_policy.initial_backoff_seconds is not None:
                effective_init_backoff = activity_policy.initial_backoff_seconds
                sources["initial_backoff_seconds"] = "ACTIVITY_POLICY"
            if activity_policy.max_backoff_seconds is not None:
                effective_max_backoff = activity_policy.max_backoff_seconds
                sources["max_backoff_seconds"] = "ACTIVITY_POLICY"
            if activity_policy.jitter:
                effective_jitter = activity_policy.jitter
                sources["jitter"] = "ACTIVITY_POLICY"
            effective_non_retryable.update(activity_policy.non_retryable_errors)
            if activity_policy.on_failure:
                effective_on_failure = activity_policy.on_failure
                sources["on_failure"] = "ACTIVITY_POLICY"

        return {
            "effective_timeout_seconds": effective_timeout,
            "effective_max_attempts": effective_max_attempts,
            "effective_initial_backoff_seconds": effective_init_backoff,
            "effective_max_backoff_seconds": effective_max_backoff,
            "effective_backoff_coefficient": effective_coeff,
            "effective_jitter": effective_jitter.value if hasattr(effective_jitter, "value") else str(effective_jitter),
            "effective_non_retryable_errors": sorted(list(effective_non_retryable)),
            "effective_on_failure": effective_on_failure.value if hasattr(effective_on_failure, "value") else str(effective_on_failure),
            "effective_circuit_breaker": effective_circuit_breaker,
            "sources": sources,
            "tenant_ceiling_enforced": True,
        }
