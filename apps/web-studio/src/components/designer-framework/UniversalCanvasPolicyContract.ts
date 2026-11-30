/**
 * ArchitectIQ V4.3 — Universal Canvas Properties, Policy Inheritance & Effective Configuration Framework
 * 
 * Provides an 8-level hierarchical configuration architecture:
 * L1: Organization  -> Enterprise governance, security and mandatory policies
 * L2: Tenant        -> Tenant-specific operational policies
 * L3: Environment   -> DEV, TEST, UAT, CANARY, PROD policies
 * L4: Folder        -> Inherited operational and domain standards (recursive subfolders supported)
 * L5: Project       -> Project-specific configuration defaults
 * L6: Main Canvas   -> Master flow execution, retry, reliability, timeout, logging, screenshots
 * L7: Nested Scope  -> Scope execution properties & child activity defaults (recursive scopes supported)
 * L8: Activity      -> Individual property overrides (Mandatory, Constrained, Default, Not Applicable)
 */

export type HierarchyLevel =
  | 'L1_ORGANIZATION'
  | 'L2_TENANT'
  | 'L3_ENVIRONMENT'
  | 'L4_FOLDER'
  | 'L5_PROJECT'
  | 'L6_MAIN_CANVAS'
  | 'L7_NESTED_SCOPE'
  | 'L8_ACTIVITY'

export type PropertyInheritanceState =
  | 'INHERIT'
  | 'OVERRIDE'
  | 'ENFORCED'
  | 'NOT_APPLICABLE'
  | 'MANDATORY'
  | 'CONSTRAINED'
  | 'DEFAULT'

export type PolicyClassification = 'MANDATORY' | 'CONSTRAINED' | 'DEFAULT' | 'NOT_APPLICABLE'

export interface ConstraintBounds {
  min?: number
  max?: number
  allowedOptions?: any[]
}

export interface GovernanceConstraintLevel {
  level: HierarchyLevel
  name: string
  constraints: Record<
    string,
    {
      min?: number
      max?: number
      allowedOptions?: any[]
      mandatory?: boolean
      mandatoryValue?: any
      requiredCapabilities?: string[]
      prohibitedCapabilities?: string[]
    }
  >
}

export interface ComposedConstraint {
  propertyKey: string
  min?: number
  max?: number
  allowedOptions?: any[]
  isMandatory: boolean
  mandatoryValue?: any
  requiredCapabilities: string[]
  prohibitedCapabilities: string[]
  enforcingLevel: HierarchyLevel
  isConflicting: boolean
  conflictMessage?: string
}

/**
 * Property-Specific Constraint Composition:
 * Composes governance constraints across upstream & downstream organizational levels.
 * Downstream policies must never weaken upstream mandatory controls.
 * Supports: Numeric maximums (min), Numeric minimums (max), Allowed-value intersections,
 * Boolean enforcement, and conflict detection.
 */
export function composeGovernanceConstraints(
  levels: GovernanceConstraintLevel[]
): Record<string, ComposedConstraint> {
  const result: Record<string, ComposedConstraint> = {}

  for (const lvl of levels) {
    for (const [propKey, c] of Object.entries(lvl.constraints)) {
      if (!result[propKey]) {
        result[propKey] = {
          propertyKey: propKey,
          min: c.min,
          max: c.max,
          allowedOptions: c.allowedOptions ? [...c.allowedOptions] : undefined,
          isMandatory: Boolean(c.mandatory),
          mandatoryValue: c.mandatoryValue,
          requiredCapabilities: c.requiredCapabilities ? [...c.requiredCapabilities] : [],
          prohibitedCapabilities: c.prohibitedCapabilities ? [...c.prohibitedCapabilities] : [],
          enforcingLevel: lvl.level,
          isConflicting: false,
        }
      } else {
        const cur = result[propKey]

        // 1. Numeric Maximums: Downstream can only tighten (decrease) max, never weaken (increase) upstream max
        if (c.max !== undefined) {
          if (cur.max === undefined) {
            cur.max = c.max
          } else {
            cur.max = Math.min(cur.max, c.max)
          }
        }

        // 2. Numeric Minimums: Downstream can only raise min, never lower upstream min
        if (c.min !== undefined) {
          if (cur.min === undefined) {
            cur.min = c.min
          } else {
            cur.min = Math.max(cur.min, c.min)
          }
        }

        // 3. Allowed-value intersections
        if (c.allowedOptions) {
          if (cur.allowedOptions === undefined) {
            cur.allowedOptions = [...c.allowedOptions]
          } else {
            cur.allowedOptions = cur.allowedOptions.filter((opt) => c.allowedOptions!.includes(opt))
          }
        }

        // 4. Mandatory boolean enforcement: Downstream cannot weaken upstream mandatory lock
        if (c.mandatory) {
          cur.isMandatory = true
          cur.mandatoryValue = c.mandatoryValue !== undefined ? c.mandatoryValue : cur.mandatoryValue
          cur.enforcingLevel = lvl.level
        }

        // 5. Capabilities
        if (c.requiredCapabilities) {
          for (const cap of c.requiredCapabilities) {
            if (!cur.requiredCapabilities.includes(cap)) {
              cur.requiredCapabilities.push(cap)
            }
          }
        }
        if (c.prohibitedCapabilities) {
          for (const cap of c.prohibitedCapabilities) {
            if (!cur.prohibitedCapabilities.includes(cap)) {
              cur.prohibitedCapabilities.push(cap)
            }
          }
        }

        // 6. Conflict Detection
        if (cur.min !== undefined && cur.max !== undefined && cur.min > cur.max) {
          cur.isConflicting = true
          cur.conflictMessage = `Conflicting constraints for '${propKey}': effective minimum (${cur.min}) exceeds maximum (${cur.max}) across ${lvl.name}`
        }
        if (cur.allowedOptions !== undefined && cur.allowedOptions.length === 0) {
          cur.isConflicting = true
          cur.conflictMessage = `Conflicting constraints for '${propKey}': allowed-value intersection is empty across ${lvl.name}`
        }
        for (const reqCap of cur.requiredCapabilities) {
          if (cur.prohibitedCapabilities.includes(reqCap)) {
            cur.isConflicting = true
            cur.conflictMessage = `Capability conflict for '${propKey}': required capability '${reqCap}' is prohibited by upstream governance`
          }
        }
      }
    }
  }

  return result
}

export interface PropertyMetadataDefinition {
  key: string
  label: string
  category:
    | 'general'
    | 'execution'
    | 'retry'
    | 'reliability'
    | 'exception'
    | 'governance'
    | 'logging'
    | 'evidence'
    | 'designer'
  type: 'string' | 'number' | 'boolean' | 'select' | 'multiselect'
  options?: Array<{ label: string; value: any }>
  defaultValue: any
  description: string
  classification: PolicyClassification
  constraintBounds?: ConstraintBounds
  isMandatoryPolicySupported?: boolean
  applicableCapabilities?: string[]
}

/**
 * Complete Master Catalogue of Canvas & Inheritable Properties
 * Governed with 4 distinct Policy Classifications:
 * - MANDATORY: Cannot be overridden by descendants at any level.
 * - CONSTRAINED: Can be overridden within defined constraint boundaries (min/max/options).
 * - DEFAULT: Can be overridden at an authorized lower level.
 * - NOT_APPLICABLE: Dynamically excluded based on activity capabilities.
 */
export const MASTER_PROPERTY_CATALOGUE: Record<string, PropertyMetadataDefinition> = {
  // 1. General Properties (L6 Main Canvas & L8 Activity)
  canvas_name: {
    key: 'canvas_name',
    label: 'Canvas Name',
    category: 'general',
    type: 'string',
    defaultValue: 'Root Flow Canvas',
    description: 'Identifies the current execution canvas or master workflow.',
    classification: 'DEFAULT',
  },
  description: {
    key: 'description',
    label: 'Description',
    category: 'general',
    type: 'string',
    defaultValue: '',
    description: 'Purpose and functional documentation of this canvas.',
    classification: 'DEFAULT',
  },
  owner: {
    key: 'owner',
    label: 'Owner',
    category: 'general',
    type: 'string',
    defaultValue: 'Enterprise Automation COE',
    description: 'Responsible workflow owner or technical lead.',
    classification: 'DEFAULT',
  },
  support_group: {
    key: 'support_group',
    label: 'Support Group',
    category: 'general',
    type: 'string',
    defaultValue: 'IT Ops Automation Support',
    description: 'Operational support team for incident response.',
    classification: 'DEFAULT',
  },
  criticality: {
    key: 'criticality',
    label: 'Criticality',
    category: 'general',
    type: 'select',
    options: [
      { label: 'Low', value: 'LOW' },
      { label: 'Medium', value: 'MEDIUM' },
      { label: 'High', value: 'HIGH' },
      { label: 'Mission Critical', value: 'MISSION_CRITICAL' },
    ],
    defaultValue: 'HIGH',
    description: 'Business and operational importance tier.',
    classification: 'DEFAULT',
  },
  data_classification: {
    key: 'data_classification',
    label: 'Data Classification',
    category: 'general',
    type: 'select',
    options: [
      { label: 'Public', value: 'PUBLIC' },
      { label: 'Internal', value: 'INTERNAL' },
      { label: 'Confidential', value: 'CONFIDENTIAL' },
      { label: 'Restricted', value: 'RESTRICTED' },
    ],
    defaultValue: 'CONFIDENTIAL',
    description: 'Applicable enterprise data sensitivity classification.',
    classification: 'DEFAULT',
  },
  configuration_profile: {
    key: 'configuration_profile',
    label: 'Configuration Profile',
    category: 'general',
    type: 'select',
    options: [
      { label: 'Standard Execution Profile', value: 'standard' },
      { label: 'High Reliability Profile', value: 'high_reliability' },
      { label: 'High Security & Compliance', value: 'high_security' },
      { label: 'High Volume Batch', value: 'high_volume' },
      { label: 'Financial Critical Profile', value: 'financial_critical' },
      { label: 'AI & Agent Execution', value: 'ai_agent' },
    ],
    defaultValue: 'standard',
    description: 'Associated reusable policy profile baseline.',
    classification: 'DEFAULT',
  },

  // 2. Execution Properties
  default_activity_timeout: {
    key: 'default_activity_timeout',
    label: 'Default Activity Timeout (sec)',
    category: 'execution',
    type: 'number',
    defaultValue: 60,
    description: 'Maximum execution time for applicable activities before timing out.',
    classification: 'CONSTRAINED',
    constraintBounds: { min: 5, max: 300 },
  },
  canvas_execution_timeout: {
    key: 'canvas_execution_timeout',
    label: 'Canvas Execution Timeout (sec)',
    category: 'execution',
    type: 'number',
    defaultValue: 3600,
    description: 'Maximum overall duration for the entire canvas execution.',
    classification: 'CONSTRAINED',
    constraintBounds: { min: 60, max: 86400 },
  },
  execution_mode: {
    key: 'execution_mode',
    label: 'Execution Strategy',
    category: 'execution',
    type: 'select',
    options: [
      { label: 'Sequential Execution', value: 'sequential' },
      { label: 'Concurrent / Parallel', value: 'parallel' },
    ],
    defaultValue: 'sequential',
    description: 'Default execution strategy for activities on this canvas.',
    classification: 'DEFAULT',
  },
  cancellation_policy: {
    key: 'cancellation_policy',
    label: 'Cancellation Policy',
    category: 'execution',
    type: 'select',
    options: [
      { label: 'Graceful Termination', value: 'graceful' },
      { label: 'Immediate Stop', value: 'immediate' },
      { label: 'Compensate & Rollback', value: 'compensate' },
    ],
    defaultValue: 'graceful',
    description: 'Behaviour when workflow execution cancellation is requested.',
    classification: 'DEFAULT',
  },
  maximum_concurrency: {
    key: 'maximum_concurrency',
    label: 'Maximum Concurrency',
    category: 'execution',
    type: 'number',
    defaultValue: 10,
    description: 'Limits simultaneous activity executions to preserve system resources.',
    classification: 'CONSTRAINED',
    constraintBounds: { min: 1, max: 50 },
  },
  idempotency_policy: {
    key: 'idempotency_policy',
    label: 'Idempotency Requirement',
    category: 'execution',
    type: 'select',
    options: [
      { label: 'Strict (Require Idempotency Key)', value: 'strict' },
      { label: 'Best Effort', value: 'best_effort' },
      { label: 'None', value: 'none' },
    ],
    defaultValue: 'best_effort',
    description: 'Guarantees that safe operations produce identical results without duplicate side-effects.',
    classification: 'DEFAULT',
  },

  // 3. Retry Policy
  retry_enabled: {
    key: 'retry_enabled',
    label: 'Auto-Retry Enabled',
    category: 'retry',
    type: 'boolean',
    defaultValue: true,
    description: 'Enables automatic retry execution for applicable transient failures.',
    classification: 'DEFAULT',
  },
  max_retry_attempts: {
    key: 'max_retry_attempts',
    label: 'Maximum Retry Attempts',
    category: 'retry',
    type: 'number',
    defaultValue: 3,
    description: 'Number of automatic retries after the initial attempt fails.',
    classification: 'CONSTRAINED',
    constraintBounds: { min: 0, max: 5 },
  },
  retry_strategy: {
    key: 'retry_strategy',
    label: 'Retry Backoff Strategy',
    category: 'retry',
    type: 'select',
    options: [
      { label: 'Exponential Backoff', value: 'exponential_backoff' },
      { label: 'Linear Incremental', value: 'linear' },
      { label: 'Fixed Interval', value: 'fixed' },
    ],
    defaultValue: 'exponential_backoff',
    description: 'Backoff rate between consecutive retry attempts.',
    classification: 'DEFAULT',
  },
  initial_retry_interval: {
    key: 'initial_retry_interval',
    label: 'Initial Retry Delay (sec)',
    category: 'retry',
    type: 'number',
    defaultValue: 2,
    description: 'Delay in seconds before the first retry attempt.',
    classification: 'CONSTRAINED',
    constraintBounds: { min: 1, max: 60 },
  },
  max_retry_interval: {
    key: 'max_retry_interval',
    label: 'Maximum Retry Delay (sec)',
    category: 'retry',
    type: 'number',
    defaultValue: 30,
    description: 'Upper clamp limit for exponential retry delay.',
    classification: 'CONSTRAINED',
    constraintBounds: { min: 5, max: 300 },
  },
  backoff_multiplier: {
    key: 'backoff_multiplier',
    label: 'Backoff Multiplier',
    category: 'retry',
    type: 'number',
    defaultValue: 2.0,
    description: 'Multiplier applied to retry delay on consecutive failures.',
    classification: 'DEFAULT',
  },
  jitter: {
    key: 'jitter',
    label: 'Apply Jitter',
    category: 'retry',
    type: 'boolean',
    defaultValue: true,
    description: 'Applies randomized jitter to prevent simultaneous thundering-herd retries.',
    classification: 'DEFAULT',
  },
  retryable_exceptions: {
    key: 'retryable_exceptions',
    label: 'Retryable Exceptions Pattern',
    category: 'retry',
    type: 'string',
    defaultValue: 'NetworkError, TimeoutError, ServiceUnavailable, 503, 504',
    description: 'Exceptions or error codes eligible for automated retry.',
    classification: 'DEFAULT',
  },
  shared_retry_budget: {
    key: 'shared_retry_budget',
    label: 'Shared Scope Retry Budget',
    category: 'retry',
    type: 'number',
    defaultValue: 10,
    description: 'Caps cumulative execution attempts across nested scopes to prevent exponential retry amplification.',
    classification: 'CONSTRAINED',
    constraintBounds: { min: 1, max: 20 },
  },

  // 4. Reliability Properties
  reliability_profile: {
    key: 'reliability_profile',
    label: 'Reliability Tier',
    category: 'reliability',
    type: 'select',
    options: [
      { label: 'Standard Tier (99.9%)', value: 'standard' },
      { label: 'High Availability (99.99%)', value: 'high_availability' },
      { label: 'Mission Critical (Active-Active)', value: 'mission_critical' },
    ],
    defaultValue: 'standard',
    description: 'Approved operational reliability profile.',
    classification: 'DEFAULT',
  },
  recovery_strategy: {
    key: 'recovery_strategy',
    label: 'Recovery Strategy',
    category: 'reliability',
    type: 'select',
    options: [
      { label: 'Resume at Nearest Checkpoint', value: 'resume_at_checkpoint' },
      { label: 'Restart Current Scope', value: 'restart_scope' },
      { label: 'Restart Entire Workflow', value: 'restart_workflow' },
      { label: 'Suspend for Manual Intervention', value: 'manual_intervention' },
    ],
    defaultValue: 'resume_at_checkpoint',
    description: 'Automated recovery behaviour on fatal process interruption.',
    classification: 'DEFAULT',
  },
  circuit_breaker_enabled: {
    key: 'circuit_breaker_enabled',
    label: 'Circuit Breaker Protection',
    category: 'reliability',
    type: 'boolean',
    defaultValue: true,
    description: 'Trips circuit breaker to prevent hammering downstream failing services.',
    classification: 'DEFAULT',
  },
  failure_notification: {
    key: 'failure_notification',
    label: 'Send Operational Failure Alerts',
    category: 'reliability',
    type: 'boolean',
    defaultValue: true,
    description: 'Dispatches incident alerts to configured support groups upon fatal failure.',
    classification: 'DEFAULT',
  },

  // 5. Exception Handling
  default_error_action: {
    key: 'default_error_action',
    label: 'Default Error Action',
    category: 'exception',
    type: 'select',
    options: [
      { label: 'Propagate to Parent Scope', value: 'propagate_to_parent' },
      { label: 'Continue on Error (Skip)', value: 'continue_on_error' },
      { label: 'Exit Current Scope', value: 'exit_current_scope' },
      { label: 'Terminate Workflow', value: 'terminate_workflow' },
      { label: 'Suspend for Intervention', value: 'suspend_for_intervention' },
    ],
    defaultValue: 'propagate_to_parent',
    description: 'Default action when an activity encounters an unhandled exception.',
    classification: 'DEFAULT',
  },
  capture_error_details: {
    key: 'capture_error_details',
    label: 'Capture Error Metadata & Stack',
    category: 'exception',
    type: 'boolean',
    defaultValue: true,
    description: 'Captures full exception stack, payload snapshot, and state diagnostics.',
    classification: 'DEFAULT',
  },
  fail_fast_policy: {
    key: 'fail_fast_policy',
    label: 'Fail-Fast on Critical Errors',
    category: 'exception',
    type: 'boolean',
    defaultValue: false,
    description: 'Halts execution immediately if an unrecoverable system exception occurs.',
    classification: 'DEFAULT',
  },

  // 6. Governance & Security (Mandatory Standards)
  sensitive_data_redaction: {
    key: 'sensitive_data_redaction',
    label: 'Sensitive Data Redaction',
    category: 'governance',
    type: 'boolean',
    defaultValue: true,
    classification: 'MANDATORY',
    isMandatoryPolicySupported: true,
    description: 'Mandatory masking of PII, credentials, tokens, and confidential fields in all execution logs.',
  },
  encryption_requirements: {
    key: 'encryption_requirements',
    label: 'Encryption Standard',
    category: 'governance',
    type: 'select',
    options: [
      { label: 'AES-256 (In-Transit & At-Rest)', value: 'aes_256' },
      { label: 'FIPS 140-3 Compliant', value: 'fips_140_3' },
    ],
    defaultValue: 'aes_256',
    classification: 'MANDATORY',
    isMandatoryPolicySupported: true,
    description: 'Mandatory encryption standard for payload persistence and communication.',
  },
  audit_requirements: {
    key: 'audit_requirements',
    label: 'Audit Logging Tier',
    category: 'governance',
    type: 'select',
    options: [
      { label: 'Mandatory Complete Audit Trail', value: 'mandatory' },
      { label: 'Standard Operational Logs', value: 'standard' },
    ],
    defaultValue: 'mandatory',
    classification: 'MANDATORY',
    isMandatoryPolicySupported: true,
    description: 'Regulatory compliance audit evidence requirements.',
  },

  // 7. Logging & Observability
  logging_level: {
    key: 'logging_level',
    label: 'Default Logging Level',
    category: 'logging',
    type: 'select',
    options: [
      { label: 'TRACE (Full Diagnostics)', value: 'TRACE' },
      { label: 'DEBUG (Development)', value: 'DEBUG' },
      { label: 'INFO (Standard Production)', value: 'INFO' },
      { label: 'WARNING (Exceptions & Warnings)', value: 'WARNING' },
      { label: 'ERROR (Failures Only)', value: 'ERROR' },
    ],
    defaultValue: 'INFO',
    classification: 'CONSTRAINED',
    constraintBounds: { allowedOptions: ['TRACE', 'DEBUG', 'INFO'] },
    description: 'Default diagnostic logging verbosity (minimum INFO required by governance).',
  },
  activity_start_logging: {
    key: 'activity_start_logging',
    label: 'Log Activity Start',
    category: 'logging',
    type: 'boolean',
    defaultValue: true,
    classification: 'DEFAULT',
    description: 'Emits a structured log event when each activity commences.',
  },
  activity_completion_logging: {
    key: 'activity_completion_logging',
    label: 'Log Activity Completion',
    category: 'logging',
    type: 'boolean',
    defaultValue: true,
    classification: 'DEFAULT',
    description: 'Emits completion timing and success status upon activity completion.',
  },
  telemetry_destination: {
    key: 'telemetry_destination',
    label: 'Telemetry Destination',
    category: 'logging',
    type: 'select',
    options: [
      { label: 'Internal Platform Console', value: 'internal_console' },
      { label: 'OpenTelemetry (OTLP Collector)', value: 'opentelemetry' },
      { label: 'Datadog / Splunk Forwarder', value: 'datadog' },
    ],
    defaultValue: 'internal_console',
    classification: 'DEFAULT',
    description: 'Target sink for telemetry, traces, and execution events.',
  },

  // 8. Evidence & Screenshots
  screenshot_enabled: {
    key: 'screenshot_enabled',
    label: 'Capture Screenshot Evidence',
    category: 'evidence',
    type: 'boolean',
    defaultValue: true,
    classification: 'DEFAULT',
    description: 'Automatically captures graphical screen evidence for visual & UI activities.',
  },
  screenshot_trigger: {
    key: 'screenshot_trigger',
    label: 'Screenshot Capture Trigger',
    category: 'evidence',
    type: 'select',
    options: [
      { label: 'On Failure Only', value: 'on_failure' },
      { label: 'On Success & Failure', value: 'always' },
    ],
    defaultValue: 'on_failure',
    classification: 'DEFAULT',
    description: 'Condition under which visual screenshot evidence is captured.',
  },
  screenshot_destination: {
    key: 'screenshot_destination',
    label: 'Evidence Storage Destination',
    category: 'evidence',
    type: 'string',
    defaultValue: '${env.EVIDENCE_DIR}/screenshots',
    classification: 'DEFAULT',
    description: 'Target filesystem directory or cloud storage path for screenshot artifacts.',
  },
  screenshot_redaction: {
    key: 'screenshot_redaction',
    label: 'Mask Sensitive Visual Areas',
    category: 'evidence',
    type: 'boolean',
    defaultValue: true,
    classification: 'MANDATORY',
    isMandatoryPolicySupported: true,
    description: 'Applies automated OCR bounding-box redaction to sensitive visual data.',
  },

  // 9. Designer Preferences
  default_display_mode: {
    key: 'default_display_mode',
    label: 'Canvas Default Display Mode',
    category: 'designer',
    type: 'select',
    options: [
      { label: 'Compact (Optimized Footprint)', value: 'compact' },
      { label: 'Standard (Detailed Badges)', value: 'standard' },
      { label: 'Expanded (Full Inline Data)', value: 'expanded' },
    ],
    defaultValue: 'compact',
    classification: 'DEFAULT',
    description: 'Visual density mode applied by default across this canvas.',
  },
  snap_to_grid: {
    key: 'snap_to_grid',
    label: 'Snap Activities to Grid',
    category: 'designer',
    type: 'boolean',
    defaultValue: true,
    classification: 'DEFAULT',
    description: 'Automatically aligns activities to grid intersections upon movement.',
  },
}

/**
 * Baseline Organization-Level Mandatory Security Standards (L1)
 * Enforced across all tenants, environments, folders, canvases and activities.
 */
export const L1_ORGANIZATION_MANDATORY_POLICIES: Record<
  string,
  { value: any; enforcedBy: string; classification: PolicyClassification }
> = {
  sensitive_data_redaction: {
    value: true,
    enforcedBy: 'Global Enterprise Security Standard — Section 4.2 (Zero-PII Exposure)',
    classification: 'MANDATORY',
  },
  encryption_requirements: {
    value: 'aes_256',
    enforcedBy: 'Corporate Cryptographic Standard — AES-256 Mandatory',
    classification: 'MANDATORY',
  },
  audit_requirements: {
    value: 'mandatory',
    enforcedBy: 'Regulatory Compliance Audit Standard — Section 8.1',
    classification: 'MANDATORY',
  },
  screenshot_redaction: {
    value: true,
    enforcedBy: 'Enterprise Visual Data Privacy Policy',
    classification: 'MANDATORY',
  },
}

/**
 * Reusable Configuration Profiles (Catalog of standard execution baselines)
 */
export const REUSABLE_CONFIGURATION_PROFILES: Record<
  string,
  { name: string; description: string; properties: Record<string, any> }
> = {
  standard: {
    name: 'Standard Execution Profile',
    description: 'Balanced default configuration for general automation workflows.',
    properties: {
      default_activity_timeout: 60,
      retry_enabled: true,
      max_retry_attempts: 3,
      retry_strategy: 'exponential_backoff',
      logging_level: 'INFO',
      screenshot_enabled: true,
      screenshot_trigger: 'on_failure',
      shared_retry_budget: 10,
    },
  },
  high_reliability: {
    name: 'High Reliability Profile',
    description: 'Aggressive retry backoff, checkpointing, and durable circuit-breaker recovery.',
    properties: {
      default_activity_timeout: 90,
      retry_enabled: true,
      max_retry_attempts: 5,
      retry_strategy: 'exponential_backoff',
      initial_retry_interval: 3,
      max_retry_interval: 60,
      circuit_breaker_enabled: true,
      recovery_strategy: 'resume_at_checkpoint',
      logging_level: 'DEBUG',
      screenshot_enabled: true,
      screenshot_trigger: 'on_failure',
      shared_retry_budget: 12,
    },
  },
  high_security: {
    name: 'High Security & Compliance',
    description: 'Strict validation, audit trails, and mandatory redaction.',
    properties: {
      data_classification: 'RESTRICTED',
      sensitive_data_redaction: true,
      encryption_requirements: 'aes_256',
      audit_requirements: 'mandatory',
      logging_level: 'INFO',
      screenshot_redaction: true,
    },
  },
  high_volume: {
    name: 'High Volume Batch',
    description: 'Streamlined logging and increased concurrency for high-throughput pipelines.',
    properties: {
      maximum_concurrency: 25,
      logging_level: 'INFO',
      activity_start_logging: false,
      screenshot_enabled: false,
      default_activity_timeout: 30,
      shared_retry_budget: 6,
    },
  },
}

/**
 * Default Master Canvas Properties (L6)
 */
export function getDefaultCanvasProperties(): Record<string, any> {
  const defaults: Record<string, any> = {}
  for (const [key, def] of Object.entries(MASTER_PROPERTY_CATALOGUE)) {
    defaults[key] = def.defaultValue
  }
  return defaults
}

export interface EffectivePropertyResolution {
  key: string
  label: string
  category: string
  value: any
  requestedValue?: any
  effectiveValue?: any
  enforcementOutcome?: string
  state: PropertyInheritanceState
  classification: PolicyClassification
  source: string
  level: HierarchyLevel
  isEnforced: boolean
  enforcedReason?: string
  canOverride: boolean
  constraintBounds?: ConstraintBounds
  isConstraintViolated?: boolean
  constraintViolationMessage?: string
  revisionId?: string
}

export interface EffectiveConfigurationResult {
  properties: Record<string, EffectivePropertyResolution>
  overridesCount: number
  inheritedCount: number
  enforcedCount: number
  constrainedCount: number
  mandatoryViolationsCount: number
  constraintViolationsCount: number
  effectiveRetryAmplification: number
  sharedRetryBudget: number
  isRetryAmplificationExceeded: boolean
  revisionId: string
}

/**
 * Policy Resolution Engine:
 * Resolves deterministic effective configuration for any activity or scope canvas across all 8 hierarchy levels:
 * L1 Org Mandatory -> L2 Tenant -> L3 Environment -> L4 Folder (recursive) -> L8 Activity Override (if valid)
 * -> L7 Nested Scopes (recursive) -> L6 Main Canvas -> L5 Project -> L4 Folder Defaults -> L3/L2/L1 Baselines.
 */
export function resolveEffectiveConfiguration(params: {
  activityId?: string
  activityType?: string
  localConfig?: Record<string, any>
  activeScopeId?: string | null
  allNodes?: any[]
  canvasProperties?: Record<string, any>
  organizationPolicies?: Record<string, any>
  tenantPolicies?: Record<string, any>
  environmentPolicies?: Record<string, any>
  folderPolicies?: Record<string, any>[]
  projectPolicies?: Record<string, any>
  revisionId?: string
}): EffectiveConfigurationResult {
  const {
    activityId,
    activityType = 'ACTION',
    localConfig = {},
    activeScopeId,
    allNodes = [],
    canvasProperties = getDefaultCanvasProperties(),
    organizationPolicies = {},
    tenantPolicies = {},
    environmentPolicies = {},
    folderPolicies = [],
    projectPolicies = {},
    revisionId = 'rev-4.3.0-governed',
  } = params

  const resolvedMap: Record<string, EffectivePropertyResolution> = {}
  let overridesCount = 0
  let inheritedCount = 0
  let enforcedCount = 0
  let constrainedCount = 0
  let mandatoryViolationsCount = 0
  let constraintViolationsCount = 0

  // 1. Determine Scope Ancestry Chain for this activity (arbitrary depth supported)
  const ancestorScopes: any[] = []
  let currentParentId =
    (localConfig as any)?.parentContainerId ||
    (localConfig as any)?.parentGroupId ||
    activeScopeId

  const visited = new Set<string>()
  while (currentParentId && currentParentId !== 'root' && !visited.has(currentParentId)) {
    visited.add(currentParentId)
    const scopeNode = allNodes.find((n) => n.id === currentParentId)
    if (scopeNode) {
      ancestorScopes.unshift(scopeNode)
      currentParentId = scopeNode.data?.parentContainerId || scopeNode.data?.parentGroupId
    } else {
      break
    }
  }

  // Activity capability check (evidence properties only applicable to visual activities)
  const isVisualActivity =
    activityType.includes('UI_') ||
    activityType.includes('CLICK') ||
    activityType.includes('TYPE') ||
    activityType.includes('SCREENSHOT') ||
    activityType.includes('BROWSER') ||
    activityType.includes('APP_') ||
    activityType.includes('PROCESS_CAPTURE')

  // Calculate cumulative retry product across ancestor scopes
  let retryProduct = 1
  ancestorScopes.forEach((s) => {
    const scopeRetries = Number(s.data?.config?.scope_max_retries ?? 0)
    if (scopeRetries > 0) {
      retryProduct *= scopeRetries + 1
    }
  })

  // Explicit local overrides recorded in activity config
  const localOverrides: Record<string, any> = (localConfig as any)?.inheritanceOverrides || {}
  const localInheritanceMode: Record<string, PropertyInheritanceState> =
    (localConfig as any)?.inheritanceMode || {}

  // Resolve each catalogue property deterministically
  for (const [key, def] of Object.entries(MASTER_PROPERTY_CATALOGUE)) {
    const classification = def.classification || 'DEFAULT'

    // Check if Not Applicable based on activity capabilities
    if (def.category === 'evidence' && !isVisualActivity && activityId) {
      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: def.defaultValue,
        state: 'NOT_APPLICABLE',
        classification: 'NOT_APPLICABLE',
        source: 'Not Supported by Activity Type',
        level: 'L8_ACTIVITY',
        isEnforced: false,
        canOverride: false,
        revisionId,
      }
      continue
    }

    // 1. Check L1 Organization Mandatory Policies
    if (L1_ORGANIZATION_MANDATORY_POLICIES[key] || organizationPolicies[`mandatory_${key}`] !== undefined) {
      const orgPolicy = L1_ORGANIZATION_MANDATORY_POLICIES[key] || {
        value: organizationPolicies[`mandatory_${key}`],
        enforcedBy: 'Organization Dynamic Security Standard',
        classification: 'MANDATORY' as const,
      }
      const hasAttemptedOverride =
        localInheritanceMode[key] === 'OVERRIDE' ||
        localOverrides[key] !== undefined ||
        (localConfig[key] !== undefined && (localConfig as any)[`__override_${key}`] === true)

      let violationMsg: string | undefined = undefined
      let isViolated = false
      if (hasAttemptedOverride && (localOverrides[key] !== orgPolicy.value && localConfig[key] !== orgPolicy.value)) {
        isViolated = true
        violationMsg = `Unauthorized override rejected: Property '${def.label}' is protected by mandatory Organization policy`
        mandatoryViolationsCount++
      }

      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: orgPolicy.value,
        requestedValue: hasAttemptedOverride ? (localOverrides[key] ?? localConfig[key]) : orgPolicy.value,
        effectiveValue: orgPolicy.value,
        enforcementOutcome: hasAttemptedOverride ? 'OVERRIDE_REJECTED_MANDATORY_ENFORCED' : 'GOVERNANCE_ENFORCED',
        state: 'ENFORCED',
        classification: 'MANDATORY',
        source: 'Organization Mandatory Policy',
        level: 'L1_ORGANIZATION',
        isEnforced: true,
        enforcedReason: orgPolicy.enforcedBy,
        canOverride: false,
        isConstraintViolated: isViolated,
        constraintViolationMessage: violationMsg,
        revisionId,
      }
      enforcedCount++
      continue
    }

    // Check upstream tenant / environment / folder mandatory locks
    if (tenantPolicies[`mandatory_${key}`] !== undefined) {
      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: tenantPolicies[`mandatory_${key}`],
        requestedValue: localOverrides[key] ?? localConfig[key] ?? tenantPolicies[`mandatory_${key}`],
        effectiveValue: tenantPolicies[`mandatory_${key}`],
        enforcementOutcome: 'GOVERNANCE_ENFORCED',
        state: 'ENFORCED',
        classification: 'MANDATORY',
        source: 'Tenant Mandatory Policy',
        level: 'L2_TENANT',
        isEnforced: true,
        enforcedReason: 'Enforced by Tenant Administrator',
        canOverride: false,
        revisionId,
      }
      enforcedCount++
      continue
    }

    // 2. Check Activity Local Override (L8)
    const isExplicitOverride =
      localInheritanceMode[key] === 'OVERRIDE' ||
      localOverrides[key] !== undefined ||
      (localConfig[key] !== undefined && (localConfig as any)[`__override_${key}`] === true)

    if (isExplicitOverride) {
      const rawVal = localOverrides[key] ?? localConfig[key] ?? def.defaultValue
      let finalVal = rawVal
      let isViolated = false
      let violationMsg: string | undefined = undefined

      // Validate constraints if property is CONSTRAINED
      if (classification === 'CONSTRAINED' && def.constraintBounds) {
        constrainedCount++
        const bounds = def.constraintBounds
        if (typeof rawVal === 'number') {
          if (bounds.min !== undefined && rawVal < bounds.min) {
            isViolated = true
            violationMsg = `Value ${rawVal} violates minimum permitted boundary (${bounds.min})`
            finalVal = bounds.min
            constraintViolationsCount++
          } else if (bounds.max !== undefined && rawVal > bounds.max) {
            isViolated = true
            violationMsg = `Value ${rawVal} violates maximum permitted boundary (${bounds.max})`
            finalVal = bounds.max
            constraintViolationsCount++
          }
        } else if (bounds.allowedOptions && !bounds.allowedOptions.includes(rawVal)) {
          isViolated = true
          violationMsg = `Option '${rawVal}' is not permitted by governance constraints (Allowed: ${bounds.allowedOptions.join(', ')})`
          finalVal = def.defaultValue
          constraintViolationsCount++
        }
      }

      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: rawVal,
        requestedValue: rawVal,
        effectiveValue: finalVal,
        enforcementOutcome: isViolated ? 'CLAMPED_BY_GOVERNANCE' : 'PERMITTED_LOCAL_OVERRIDE',
        state: 'OVERRIDE',
        classification,
        source: 'Activity Local Override',
        level: 'L8_ACTIVITY',
        isEnforced: false,
        canOverride: true,
        constraintBounds: def.constraintBounds,
        isConstraintViolated: isViolated,
        constraintViolationMessage: violationMsg,
        revisionId,
      }
      overridesCount++
      continue
    }

    // 3. Check Nested Scope Child Defaults (L7) - Walk nearest scope ancestors backwards
    let resolvedScopeVal: any = undefined
    let resolvedScopeName = ''

    for (let i = ancestorScopes.length - 1; i >= 0; i--) {
      const s = ancestorScopes[i]
      const childDefaults = (s.data?.config as any)?.childActivityDefaults || {}
      if (childDefaults[key] !== undefined) {
        resolvedScopeVal = childDefaults[key]
        resolvedScopeName = s.data?.label || s.id
        break
      }
    }

    if (resolvedScopeVal !== undefined) {
      if (classification === 'CONSTRAINED') constrainedCount++
      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: resolvedScopeVal,
        state: 'INHERIT',
        classification,
        source: `Inherited from Scope: ${resolvedScopeName}`,
        level: 'L7_NESTED_SCOPE',
        isEnforced: false,
        canOverride: true,
        constraintBounds: def.constraintBounds,
        revisionId,
      }
      inheritedCount++
      continue
    }

    // 4. Check Main Canvas Master Defaults (L6)
    if (canvasProperties[key] !== undefined) {
      if (classification === 'CONSTRAINED') constrainedCount++
      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: canvasProperties[key],
        state: 'INHERIT',
        classification,
        source: 'Inherited from Main Canvas',
        level: 'L6_MAIN_CANVAS',
        isEnforced: false,
        canOverride: true,
        constraintBounds: def.constraintBounds,
        revisionId,
      }
      inheritedCount++
      continue
    }

    // 5. Check Project Defaults (L5)
    if (projectPolicies[key] !== undefined) {
      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: projectPolicies[key],
        state: 'INHERIT',
        classification,
        source: 'Inherited from Project',
        level: 'L5_PROJECT',
        isEnforced: false,
        canOverride: true,
        constraintBounds: def.constraintBounds,
        revisionId,
      }
      inheritedCount++
      continue
    }

    // 6. Check Recursive Folder Hierarchy (L4)
    let folderVal: any = undefined
    let folderName = ''
    for (let i = folderPolicies.length - 1; i >= 0; i--) {
      const fp = folderPolicies[i]
      if (fp[key] !== undefined) {
        folderVal = fp[key]
        folderName = fp.name || `Folder Level ${i + 1}`
        break
      }
    }
    if (folderVal !== undefined) {
      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: folderVal,
        state: 'INHERIT',
        classification,
        source: `Inherited from ${folderName}`,
        level: 'L4_FOLDER',
        isEnforced: false,
        canOverride: true,
        constraintBounds: def.constraintBounds,
        revisionId,
      }
      inheritedCount++
      continue
    }

    // 7. Check Environment (L3)
    if (environmentPolicies[key] !== undefined) {
      resolvedMap[key] = {
        key,
        label: def.label,
        category: def.category,
        value: environmentPolicies[key],
        state: 'INHERIT',
        classification,
        source: 'Inherited from Environment',
        level: 'L3_ENVIRONMENT',
        isEnforced: false,
        canOverride: true,
        constraintBounds: def.constraintBounds,
        revisionId,
      }
      inheritedCount++
      continue
    }

    // 8. Fallback Schema Default (L1 Baseline)
    const baselineVal = organizationPolicies[key] ?? def.defaultValue
    resolvedMap[key] = {
      key,
      label: def.label,
      category: def.category,
      value: baselineVal,
      state: 'INHERIT',
      classification,
      source: organizationPolicies[key] !== undefined ? 'Inherited from Organization Baseline' : 'System Schema Default',
      level: 'L1_ORGANIZATION',
      isEnforced: false,
      canOverride: true,
      constraintBounds: def.constraintBounds,
      revisionId,
    }
    inheritedCount++
  }

  // Calculate potential nested retry amplification
  const activityRetryAttempts = Number(resolvedMap.max_retry_attempts?.value ?? 0)
  const totalMaxExecutions = retryProduct * (activityRetryAttempts + 1)
  const sharedRetryBudget = Number(canvasProperties.shared_retry_budget ?? 10)
  const isRetryAmplificationExceeded = totalMaxExecutions > sharedRetryBudget

  return {
    properties: resolvedMap,
    overridesCount,
    inheritedCount,
    enforcedCount,
    constrainedCount,
    mandatoryViolationsCount,
    constraintViolationsCount,
    effectiveRetryAmplification: totalMaxExecutions,
    sharedRetryBudget,
    isRetryAmplificationExceeded,
    revisionId,
  }
}

export interface ProfileReviewDiffItem {
  key: string
  label: string
  currentValue: any
  proposedValue: any
  classification: PolicyClassification
  isConflicting: boolean
  conflictReason?: string
  isPreservedOverride: boolean
}

export interface ProfileReviewDiff {
  profileKey: string
  profileName: string
  changes: ProfileReviewDiffItem[]
  canApply: boolean
  conflictCount: number
  preservedOverridesCount: number
}

/**
 * Generates an auditable Diff Review before applying any Configuration Profile.
 * Detects conflicts with mandatory policies and preserves existing local overrides.
 */
export function generateProfileReviewDiff(params: {
  profileKey: string
  currentCanvasProperties: Record<string, any>
  existingOverrides?: Record<string, any>
  preserveOverrides?: boolean
}): ProfileReviewDiff {
  const {
    profileKey,
    currentCanvasProperties,
    existingOverrides = {},
    preserveOverrides = true,
  } = params

  const profile = REUSABLE_CONFIGURATION_PROFILES[profileKey]
  if (!profile) {
    return {
      profileKey,
      profileName: 'Unknown Profile',
      changes: [],
      canApply: false,
      conflictCount: 1,
      preservedOverridesCount: 0,
    }
  }

  const changes: ProfileReviewDiffItem[] = []
  let conflictCount = 0
  let preservedOverridesCount = 0

  for (const [key, propVal] of Object.entries(profile.properties)) {
    const meta = MASTER_PROPERTY_CATALOGUE[key]
    const curVal = currentCanvasProperties[key] ?? meta?.defaultValue
    const classification = meta?.classification || 'DEFAULT'

    let isConflicting = false
    let conflictReason: string | undefined = undefined

    // Check mandatory locks
    if (L1_ORGANIZATION_MANDATORY_POLICIES[key]) {
      const orgMandatory = L1_ORGANIZATION_MANDATORY_POLICIES[key]
      if (propVal !== orgMandatory.value) {
        isConflicting = true
        conflictReason = `Conflicts with Mandatory Organization Security Policy: ${orgMandatory.enforcedBy}`
        conflictCount++
      }
    }

    // Check constrained bounds
    if (meta?.constraintBounds) {
      const b = meta.constraintBounds
      if (typeof propVal === 'number') {
        if ((b.min !== undefined && propVal < b.min) || (b.max !== undefined && propVal > b.max)) {
          isConflicting = true
          conflictReason = `Violates permitted bounds [${b.min ?? 0} - ${b.max ?? 'Inf'}]`
          conflictCount++
        }
      } else if (b.allowedOptions && !b.allowedOptions.includes(propVal)) {
        isConflicting = true
        conflictReason = `Option '${propVal}' not in allowed set: ${b.allowedOptions.join(', ')}`
        conflictCount++
      }
    }

    const hasOverride = existingOverrides[key] !== undefined
    const isPreserved = preserveOverrides && hasOverride
    if (isPreserved) {
      preservedOverridesCount++
    }

    changes.push({
      key,
      label: meta?.label || key,
      currentValue: curVal,
      proposedValue: propVal,
      classification,
      isConflicting,
      conflictReason,
      isPreservedOverride: isPreserved,
    })
  }

  return {
    profileKey,
    profileName: profile.name,
    changes,
    canApply: conflictCount === 0,
    conflictCount,
    preservedOverridesCount,
  }
}

export interface PolicyChangeImpactItem {
  activityId: string
  activityLabel: string
  scopePath: string
  previousValue: any
  proposedValue: any
  isOverrideRetained: boolean
  isApplicable: boolean
  isRecursive: boolean
}

export interface PolicyChangeImpactReport {
  propertyKey: string
  propertyLabel: string
  previousMasterValue: any
  proposedMasterValue: any
  totalActivitiesCount: number
  affectedActivitiesCount: number
  retainedOverridesCount: number
  notApplicableCount: number
  directlyAffectedCount: number
  recursivelyAffectedCount: number
  affectedItems: PolicyChangeImpactItem[]
  requiresRepublish: boolean
  isDraftOnly: boolean
}

/**
 * Calculates comprehensive impact analysis before committing master Canvas Property changes.
 * Differentiates directly affected from recursively affected activities and preserves local overrides.
 */
export function calculatePolicyChangeImpact(params: {
  propertyKey: string
  proposedValue: any
  allNodes: any[]
  canvasProperties: Record<string, any>
  isDeployed?: boolean
}): PolicyChangeImpactReport {
  const { propertyKey, proposedValue, allNodes, canvasProperties, isDeployed = false } = params
  const meta = MASTER_PROPERTY_CATALOGUE[propertyKey]
  const prevVal = canvasProperties[propertyKey] ?? meta?.defaultValue

  const activityNodes = allNodes.filter(
    (n) => n.type !== 'compositeNode' && !String(n.data?.nodeType || '').includes('SCOPE')
  )

  const items: PolicyChangeImpactItem[] = []
  let affectedActivitiesCount = 0
  let retainedOverridesCount = 0
  let notApplicableCount = 0
  let directlyAffectedCount = 0
  let recursivelyAffectedCount = 0

  for (const n of activityNodes) {
    const actType = (n.data?.nodeType || n.type || '').toUpperCase()
    const isVisual =
      actType.includes('UI_') ||
      actType.includes('CLICK') ||
      actType.includes('TYPE') ||
      actType.includes('SCREENSHOT')

    if (meta?.category === 'evidence' && !isVisual) {
      notApplicableCount++
      continue
    }

    const localOverrides = (n.data?.config as any)?.inheritanceOverrides || {}
    const hasOverride = localOverrides[propertyKey] !== undefined
    const parentContainerId = (n.data as any)?.parentContainerId
    const isRecursive = Boolean(parentContainerId && parentContainerId !== 'root')

    if (hasOverride) {
      retainedOverridesCount++
      items.push({
        activityId: n.id,
        activityLabel: n.data?.label || n.id,
        scopePath: parentContainerId || 'Main Canvas',
        previousValue: localOverrides[propertyKey],
        proposedValue: localOverrides[propertyKey], // Retains local override
        isOverrideRetained: true,
        isApplicable: true,
        isRecursive,
      })
    } else {
      affectedActivitiesCount++
      if (isRecursive) {
        recursivelyAffectedCount++
      } else {
        directlyAffectedCount++
      }
      items.push({
        activityId: n.id,
        activityLabel: n.data?.label || n.id,
        scopePath: parentContainerId || 'Main Canvas',
        previousValue: prevVal,
        proposedValue,
        isOverrideRetained: false,
        isApplicable: true,
        isRecursive,
      })
    }
  }

  return {
    propertyKey,
    propertyLabel: meta?.label || propertyKey,
    previousMasterValue: prevVal,
    proposedMasterValue: proposedValue,
    totalActivitiesCount: activityNodes.length,
    affectedActivitiesCount,
    retainedOverridesCount,
    notApplicableCount,
    directlyAffectedCount,
    recursivelyAffectedCount,
    affectedItems: items,
    requiresRepublish: isDeployed,
    isDraftOnly: !isDeployed,
  }
}

if (typeof window !== 'undefined') {
  ;(window as any).__ARCHITECTIQ_CANVAS_POLICY_CONTRACT__ = {
    MASTER_PROPERTY_CATALOGUE,
    L1_ORGANIZATION_MANDATORY_POLICIES,
    REUSABLE_CONFIGURATION_PROFILES,
    getDefaultCanvasProperties,
    resolveEffectiveConfiguration,
    generateProfileReviewDiff,
    calculatePolicyChangeImpact,
    composeGovernanceConstraints,
  }
}
