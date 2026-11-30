import { describe, it, expect } from 'vitest'
import {
  MASTER_PROPERTY_CATALOGUE,
  L1_ORGANIZATION_MANDATORY_POLICIES,
  REUSABLE_CONFIGURATION_PROFILES,
  resolveEffectiveConfiguration,
  generateProfileReviewDiff,
  calculatePolicyChangeImpact,
  composeGovernanceConstraints,
} from './UniversalCanvasPolicyContract'

describe('Universal Canvas Policy Framework — V4.3 Governance & Hardening', () => {
  it('enforces 4 distinct policy classifications across the property catalogue', () => {
    // 1. Mandatory
    expect(MASTER_PROPERTY_CATALOGUE.sensitive_data_redaction.classification).toBe('MANDATORY')
    expect(MASTER_PROPERTY_CATALOGUE.encryption_requirements.classification).toBe('MANDATORY')
    expect(MASTER_PROPERTY_CATALOGUE.audit_requirements.classification).toBe('MANDATORY')

    // 2. Constrained
    expect(MASTER_PROPERTY_CATALOGUE.max_retry_attempts.classification).toBe('CONSTRAINED')
    expect(MASTER_PROPERTY_CATALOGUE.max_retry_attempts.constraintBounds).toEqual({ min: 0, max: 5 })
    expect(MASTER_PROPERTY_CATALOGUE.default_activity_timeout.classification).toBe('CONSTRAINED')
    expect(MASTER_PROPERTY_CATALOGUE.default_activity_timeout.constraintBounds).toEqual({ min: 5, max: 300 })
    expect(MASTER_PROPERTY_CATALOGUE.logging_level.classification).toBe('CONSTRAINED')

    // 3. Default
    expect(MASTER_PROPERTY_CATALOGUE.canvas_name.classification).toBe('DEFAULT')
    expect(MASTER_PROPERTY_CATALOGUE.retry_strategy.classification).toBe('DEFAULT')
    expect(MASTER_PROPERTY_CATALOGUE.execution_mode.classification).toBe('DEFAULT')
  })

  it('rejects unauthorized local overrides on mandatory organization policies', () => {
    const activityNode = {
      id: 'act-pii-bypass',
      type: 'ACTION',
      data: {
        config: {
          sensitive_data_redaction: false, // Attempt override
          __override_sensitive_data_redaction: true,
        },
      },
    }

    const result = resolveEffectiveConfiguration({
      activityId: 'act-pii-bypass',
      activityType: 'ACTION',
      localConfig: activityNode.data.config,
      allNodes: [activityNode],
    })

    const redactionProp = result.properties.sensitive_data_redaction
    expect(redactionProp.state).toBe('ENFORCED')
    expect(redactionProp.classification).toBe('MANDATORY')
    expect(redactionProp.value).toBe(true) // Hard locked to true
    expect(redactionProp.canOverride).toBe(false)
    expect(redactionProp.isConstraintViolated).toBe(true)
    expect(redactionProp.constraintViolationMessage).toContain('Unauthorized override rejected')
    expect(result.mandatoryViolationsCount).toBe(1)
  })

  it('validates constrained boundary limits and flags violations', () => {
    // Attempt to set 10 retries (max permitted is 5)
    const outOfBoundsNode = {
      id: 'act-retries-excessive',
      type: 'ACTION',
      data: {
        config: {
          max_retry_attempts: 10,
          __override_max_retry_attempts: true,
        },
      },
    }

    const result = resolveEffectiveConfiguration({
      activityId: 'act-retries-excessive',
      activityType: 'ACTION',
      localConfig: outOfBoundsNode.data.config,
      allNodes: [outOfBoundsNode],
    })

    const retryProp = result.properties.max_retry_attempts
    expect(retryProp.classification).toBe('CONSTRAINED')
    expect(retryProp.isConstraintViolated).toBe(true)
    expect(retryProp.constraintViolationMessage).toContain('violates maximum permitted boundary (5)')
    expect(result.constraintViolationsCount).toBe(1)
  })

  it('resolves deterministic hierarchy across Org, Tenant, Environment, Folder, Canvas, and Scope levels', () => {
    const scopeNode = {
      id: 'scope-1',
      type: 'FLOW_RETRY_SCOPE',
      data: {
        label: 'Order Processing Scope',
        config: {
          childActivityDefaults: {
            default_activity_timeout: 45,
          },
        },
      },
    }
    const childNode = {
      id: 'act-1',
      type: 'ACTION',
      data: {
        parentContainerId: 'scope-1',
        config: {},
      },
    }

    const result = resolveEffectiveConfiguration({
      activityId: 'act-1',
      activityType: 'ACTION',
      localConfig: childNode.data.config,
      activeScopeId: 'scope-1',
      allNodes: [scopeNode, childNode],
      canvasProperties: {
        canvas_name: 'Master Flow Canvas',
        default_activity_timeout: 120,
      },
      folderPolicies: [{ name: 'Logistics Folder', support_group: 'Logistics Ops' }],
      environmentPolicies: { criticality: 'HIGH' },
    })

    // Timeout inherited from Scope (45s overrides canvas 120s)
    expect(result.properties.default_activity_timeout.value).toBe(45)
    expect(result.properties.default_activity_timeout.level).toBe('L7_NESTED_SCOPE')

    // Canvas name inherited from Main Canvas
    expect(result.properties.canvas_name.value).toBe('Master Flow Canvas')
    expect(result.properties.canvas_name.level).toBe('L6_MAIN_CANVAS')

    // Support group inherited from Folder (L4)
    expect(result.properties.support_group.value).toBe('Logistics Ops')
    expect(result.properties.support_group.level).toBe('L4_FOLDER')
  })

  it('calculates theoretical retry amplification and enforces shared retry budget', () => {
    const outerScope = {
      id: 'scope-outer',
      data: { config: { scope_max_retries: 2 } },
    }
    const innerScope = {
      id: 'scope-inner',
      data: { parentContainerId: 'scope-outer', config: { scope_max_retries: 2 } },
    }
    const activity = {
      id: 'act-leaf',
      data: {
        parentContainerId: 'scope-inner',
        config: { max_retry_attempts: 2, __override_max_retry_attempts: true },
      },
    }

    const result = resolveEffectiveConfiguration({
      activityId: 'act-leaf',
      activeScopeId: 'scope-inner',
      localConfig: { ...activity.data.config, parentContainerId: 'scope-inner' },
      allNodes: [outerScope, innerScope, activity],
      canvasProperties: { shared_retry_budget: 10 },
    })

    // Theoretical amplification: (2+1) * (2+1) * (2+1) = 27 attempts!
    expect(result.effectiveRetryAmplification).toBe(27)
    // Exceeds shared retry budget of 10
    expect(result.isRetryAmplificationExceeded).toBe(true)
  })

  it('generates profile review diff identifying conflicts and preserving overrides', () => {
    const diff = generateProfileReviewDiff({
      profileKey: 'high_security',
      currentCanvasProperties: {
        logging_level: 'DEBUG',
      },
      existingOverrides: {
        default_activity_timeout: 45, // Existing local override
      },
      preserveOverrides: true,
    })

    expect(diff.canApply).toBe(true)
    expect(diff.changes.length).toBeGreaterThan(0)
    // Redaction and encryption are included in profile
    const redactionChange = diff.changes.find((c) => c.key === 'sensitive_data_redaction')
    expect(redactionChange?.classification).toBe('MANDATORY')
  })

  it('calculates policy change impact differentiating direct vs recursive affected nodes', () => {
    const nodes = [
      { id: 'act-main-1', type: 'ACTION', data: { label: 'Direct Main Activity' } },
      { id: 'act-main-2', type: 'ACTION', data: { label: 'Direct Override', config: { inheritanceOverrides: { max_retry_attempts: 1 } } } },
      { id: 'act-nested-1', type: 'ACTION', data: { label: 'Nested Activity', parentContainerId: 'scope-1' } },
    ]

    const impact = calculatePolicyChangeImpact({
      propertyKey: 'max_retry_attempts',
      proposedValue: 4,
      allNodes: nodes,
      canvasProperties: { max_retry_attempts: 3 },
      isDeployed: false,
    })

    expect(impact.totalActivitiesCount).toBe(3)
    expect(impact.directlyAffectedCount).toBe(1) // act-main-1
    expect(impact.recursivelyAffectedCount).toBe(1) // act-nested-1
    expect(impact.retainedOverridesCount).toBe(1) // act-main-2
    expect(impact.isDraftOnly).toBe(true)
  })

  it('composes governance constraints across hierarchical levels without weakening upstream controls', () => {
    const hierarchy = [
      {
        level: 'L1_ORGANIZATION' as const,
        name: 'Enterprise Organization',
        constraints: {
          max_retry_attempts: { max: 5, min: 0 },
          default_activity_timeout: { max: 300, min: 5 },
          logging_level: { allowedOptions: ['DEBUG', 'INFO', 'WARNING', 'ERROR'] },
          sensitive_data_redaction: { mandatory: true, mandatoryValue: true },
        },
      },
      {
        level: 'L2_TENANT' as const,
        name: 'Banking Tenant',
        constraints: {
          max_retry_attempts: { max: 3 }, // Tightens to 3
          default_activity_timeout: { min: 2 }, // Attempt to lower floor ignored
          logging_level: { allowedOptions: ['INFO', 'WARNING', 'ERROR'] },
        },
      },
      {
        level: 'L4_FOLDER' as const,
        name: 'Domain Folder',
        constraints: {
          max_retry_attempts: { max: 8 }, // Attempt to weaken ceiling to 8 rejected -> clamped to 3!
          sensitive_data_redaction: { mandatory: false }, // Cannot weaken upstream mandatory
        },
      },
    ]

    const composed = composeGovernanceConstraints(hierarchy)

    expect(composed.max_retry_attempts.max).toBe(3)
    expect(composed.max_retry_attempts.min).toBe(0)
    expect(composed.max_retry_attempts.isConflicting).toBe(false)
    expect(composed.default_activity_timeout.min).toBe(5) // Org floor preserved
    expect(composed.logging_level.allowedOptions).toEqual(['INFO', 'WARNING', 'ERROR'])
    expect(composed.sensitive_data_redaction.isMandatory).toBe(true)
  })

  it('detects conflicting constraints preventing ambiguous resolution', () => {
    const conflicting = [
      {
        level: 'L1_ORGANIZATION' as const,
        name: 'Enterprise Org',
        constraints: {
          timeout_seconds: { min: 100, max: 200 },
          environment_mode: { allowedOptions: ['PROD', 'STAGING'] },
        },
      },
      {
        level: 'L2_TENANT' as const,
        name: 'Tenant Level',
        constraints: {
          timeout_seconds: { max: 50 }, // min 100 > max 50 conflict!
          environment_mode: { allowedOptions: ['DEV', 'LOCAL'] }, // disjoint intersection
        },
      },
    ]

    const composed = composeGovernanceConstraints(conflicting)
    expect(composed.timeout_seconds.isConflicting).toBe(true)
    expect(composed.timeout_seconds.conflictMessage).toContain('exceeds maximum')
    expect(composed.environment_mode.isConflicting).toBe(true)
    expect(composed.environment_mode.conflictMessage).toContain('allowed-value intersection is empty')
  })

  it('preserves user entered values in editing session while setting effective bounded values and violation flags', () => {
    const outOfBoundsNode = {
      id: 'act-editing-session',
      type: 'ACTION',
      data: {
        config: {
          max_retry_attempts: 12, // User entered 12
          __override_max_retry_attempts: true,
        },
      },
    }

    const result = resolveEffectiveConfiguration({
      activityId: 'act-editing-session',
      localConfig: outOfBoundsNode.data.config,
      allNodes: [outOfBoundsNode],
    })

    const retryProp = result.properties.max_retry_attempts
    // User entered value is preserved for editing session:
    expect(retryProp.requestedValue).toBe(12)
    expect(retryProp.value).toBe(12)
    // Effective runtime value is bounded:
    expect(retryProp.effectiveValue).toBe(5)
    expect(retryProp.enforcementOutcome).toBe('CLAMPED_BY_GOVERNANCE')
    expect(retryProp.isConstraintViolated).toBe(true)
  })
})
