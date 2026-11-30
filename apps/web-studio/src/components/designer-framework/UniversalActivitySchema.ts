/**
 * ArchitectIQ V4.3 — Universal Activity Property Schema & Canonical Contracts
 * Single source of truth for parameter directions, property layouts, and enterprise capabilities.
 */

export type ParameterDirection =
  | 'INPUT'
  | 'OUTPUT'
  | 'INOUT'
  | 'CONFIGURATION'

export type BindingMode =
  | 'LITERAL'
  | 'VARIABLE'
  | 'EXPRESSION'
  | 'ARGUMENT'
  | 'ASSET'
  | 'CREDENTIAL_REFERENCE'

export type PropertyLayout =
  | 'INPUT_ONLY'
  | 'OUTPUT_ONLY'
  | 'INPUT_OUTPUT'
  | 'ASSIGNMENT'
  | 'INPLACE_MUTATION'
  | 'CONTROL_FLOW'
  | 'STRUCTURAL'
  | 'INVOCATION'
  | 'TRIGGER'

export interface PropertyCondition {
  field: string
  operator: 'equals' | 'not_equals' | 'contains' | 'truthy' | 'falsy' | 'in'
  value?: any
}

export interface ValidationRule {
  type: 'required' | 'pattern' | 'range' | 'custom'
  pattern?: string
  min?: number
  max?: number
  message: string
}

export interface ActivityPropertyDefinition {
  id: string
  label: string
  direction: ParameterDirection
  group: string
  dataType: string
  editorType: string
  required: boolean
  writableTargetRequired?: boolean
  supportedBindingModes: BindingMode[]
  allowedScopes?: string[]
  defaultValue?: unknown
  displayOrder: number
  sensitive?: boolean
  readOnly?: boolean
  options?: Array<{ label: string; value: string }>
  visibilityRule?: PropertyCondition
  requiredRule?: PropertyCondition
  validationRules?: ValidationRule[]
  helpReference?: string
  migrationAliases?: string[]
}

export interface ActivityCapabilityDefinition {
  supportsErrorHandling: boolean
  supportsScreenshot: boolean
  supportsRetry: boolean
  supportsIdempotency: boolean
  supportsCompensation: boolean
  supportsTimeout: boolean
  supportsAsyncExecution: boolean
  supportsAgentOverride: boolean
  supportsConcurrencyOverride: boolean
  supportsGovernance: boolean
  supportedScreenshotProviders?: string[]
  requiredRuntimeCapabilities?: string[]
}

export interface ActivityDefinition {
  id: string
  schemaVersion: string
  displayName: string
  category: string
  studio: string
  icon?: string
  description?: string
  layout: PropertyLayout
  properties: ActivityPropertyDefinition[]
  capabilities: ActivityCapabilityDefinition
  runtimeHandlerReference: string
  referencePlatform?: string
  upstreamPattern?: string
}

/**
 * Enterprise Common Activity Properties State
 * Canonical owner mapping (No Duplication principle)
 */
export interface CommonPropertiesState {
  // Error Handling (Canonical owner of terminal failure action & logging)
  errorHandling: {
    policySource: 'inherit' | 'override'
    failureAction: 'STOP_FLOW' | 'STOP_EXECUTION' | 'CONTINUE' | 'PROPAGATE_FAULT' | 'FAULT_PORT'
    exceptionVariable?: string
    logFailure: boolean
    logSeverity: 'ERROR' | 'WARN' | 'INFO'
  }

  // Screenshot — Dedicated Common Activity Property (Canonical owner of visual evidence capture)
  screenshot: {
    enabled: 'inherit' | 'enabled' | 'disabled'
    captureTrigger:
      | 'ON_FAILURE'
      | 'BEFORE_EXECUTION'
      | 'AFTER_SUCCESS'
      | 'AFTER_EXECUTION'
      | 'BEFORE_AND_AFTER'
      | 'ON_CONDITION'
    captureCondition?: string
    retryCaptureBehavior: 'FINAL_ATTEMPT_ONLY' | 'EVERY_ATTEMPT'
    captureSource:
      | 'FULL_DESKTOP'
      | 'ACTIVE_WINDOW'
      | 'APPLICATION_WINDOW'
      | 'SCREEN_REGION'
      | 'UI_ELEMENT'
      | 'BROWSER_VIEWPORT'
      | 'FULL_WEBPAGE'
      | 'IBM_TERMINAL'
    destination: 'ENVIRONMENT_MANAGED' | 'AGENT_LOCAL' | 'PERSISTENT_VOLUME'
    folderPath?: string
    fileName?: string
    collisionBehavior: 'GENERATE_UNIQUE' | 'FAIL_IF_EXISTS' | 'OVERWRITE'
    imageFormat: 'PNG' | 'JPEG'
    jpegQuality?: number
    outputArtifactUriVariable?: string
    outputLocalPathVariable?: string
    maskSensitiveElements: boolean
    redactRegions?: string
  }

  // Reliability (Canonical owner of retries, backoff, idempotency, compensation)
  reliability: {
    policySource: 'inherit' | 'override'
    retryEnabled: boolean
    maxRetries: number
    retryInterval: string
    backoffStrategy: 'FIXED' | 'LINEAR' | 'EXPONENTIAL'
    maxBackoff?: string
    jitter: boolean
    idempotencyClassification: 'NATURALLY_IDEMPOTENT' | 'SAFEGUARDS_REQUIRED' | 'NON_IDEMPOTENT'
    idempotencyKey?: string
    recoveryBehavior: 'RETRY_ACTIVITY' | 'DURABLE_CHECKPOINT' | 'TERMINAL_FAILURE'
    compensationEnabled: boolean
    compensationFlowId?: string
  }

  // Governance (Canonical owner of data classification, PII protection, audit, retention)
  governance: {
    policySource: 'inherit' | 'override'
    dataClassification: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED_PII'
    piiProtection: 'INHERIT' | 'MASK' | 'REDACT' | 'TOKENIZE' | 'BLOCK'
    auditRequirement: 'NONE' | 'STANDARD' | 'MANDATORY' | 'IMMUTABLE_FULL_PAYLOAD'
    artifactRetention: string
    networkEgressAllowlist?: string[]
  }

  // Execution (Canonical owner of runtime mode, activity timeout, agent selection, run condition)
  execution: {
    policySource: 'inherit' | 'override'
    executionMode: 'SYNC' | 'ASYNC'
    timeoutSeconds: number
    agentSelection: 'INHERIT' | 'DEFAULT_POOL' | 'RUNTIME_PROFILE' | 'SPECIFIC_AGENT'
    agentProfile?: string
    runCondition?: string
    concurrencyLimit?: number
  }

  // Comments (User-authored collaborative annotations)
  comments: Array<{
    id: string
    author: string
    timestamp: string
    text: string
    resolved: boolean
  }>
}

export const DEFAULT_COMMON_PROPERTIES: CommonPropertiesState = {
  errorHandling: {
    policySource: 'inherit',
    failureAction: 'STOP_FLOW',
    exceptionVariable: '',
    logFailure: true,
    logSeverity: 'ERROR',
  },
  screenshot: {
    enabled: 'inherit',
    captureTrigger: 'ON_FAILURE',
    retryCaptureBehavior: 'FINAL_ATTEMPT_ONLY',
    captureSource: 'ACTIVE_WINDOW',
    destination: 'ENVIRONMENT_MANAGED',
    folderPath: '',
    fileName: '',
    collisionBehavior: 'GENERATE_UNIQUE',
    imageFormat: 'PNG',
    maskSensitiveElements: true,
  },
  reliability: {
    policySource: 'inherit',
    retryEnabled: true,
    maxRetries: 2,
    retryInterval: '5s',
    backoffStrategy: 'EXPONENTIAL',
    jitter: true,
    idempotencyClassification: 'NATURALLY_IDEMPOTENT',
    recoveryBehavior: 'RETRY_ACTIVITY',
    compensationEnabled: false,
  },
  governance: {
    policySource: 'inherit',
    dataClassification: 'CONFIDENTIAL',
    piiProtection: 'INHERIT',
    auditRequirement: 'STANDARD',
    artifactRetention: '30_DAYS',
  },
  execution: {
    policySource: 'inherit',
    executionMode: 'SYNC',
    timeoutSeconds: 300,
    agentSelection: 'INHERIT',
  },
  comments: [],
}

/**
 * Infers canonical layout pattern and parameter direction based on activity category and contract.
 */
export function inferLayoutAndDirection(
  rawActivity: any
): {
  layout: PropertyLayout
  properties: ActivityPropertyDefinition[]
  capabilities: ActivityCapabilityDefinition
} {
  const actId = String(rawActivity.id || '').toUpperCase()
  const name = String(rawActivity.name || '').toUpperCase()
  const category = String(rawActivity.category || '').toUpperCase()

  // 1. Layout classification
  let layout: PropertyLayout = 'INPUT_OUTPUT'

  if (
    actId.includes('SET_VARIABLE') ||
    actId.includes('ASSIGN') ||
    actId.includes('INCREMENT') ||
    actId.includes('DECREMENT') ||
    actId.includes('RESET_VARIABLE') ||
    name.includes('SET VARIABLE') ||
    name.includes('ASSIGN')
  ) {
    layout = 'ASSIGNMENT'
  } else if (
    actId.includes('ADD_ROW') ||
    actId.includes('REMOVE_ROW') ||
    actId.includes('APPEND_ITEM') ||
    actId.includes('UPDATE_DICT') ||
    actId.includes('CLEAR_COLLECTION') ||
    actId.includes('EXCEL_SET_CELL') ||
    name.includes('ADD DATA ROW') ||
    name.includes('REMOVE DATA ROW') ||
    name.includes('EXCEL CELL UPDATE')
  ) {
    layout = 'INPLACE_MUTATION'
  } else if (
    category.includes('CONTROL') ||
    actId.includes('IF') ||
    actId.includes('SWITCH') ||
    actId.includes('WHILE') ||
    actId.includes('FOR') ||
    name.includes('DECISION') ||
    name.includes('SWITCH') ||
    name.includes('LOOP')
  ) {
    layout = 'CONTROL_FLOW'
  } else if (
    category.includes('TRIGGER') ||
    actId.startsWith('TRG_') ||
    actId.includes('START') ||
    name.includes('TRIGGER') ||
    name.includes('WEBHOOK') ||
    name.includes('SCHEDULE')
  ) {
    layout = 'TRIGGER'
  } else if (
    actId.includes('INVOKE_') ||
    actId.includes('CALL_') ||
    name.includes('INVOKE') ||
    category.includes('REUSABLE')
  ) {
    layout = 'INVOCATION'
  } else if (
    actId.includes('SEQUENCE') ||
    actId.includes('PARALLEL') ||
    actId.includes('TRY_CATCH') ||
    actId.includes('RETRY_SCOPE') ||
    actId.includes('JOIN') ||
    name.includes('SEQUENCE') ||
    name.includes('PARALLEL') ||
    name.includes('TRY CATCH')
  ) {
    layout = 'STRUCTURAL'
  } else if (
    actId.includes('GET_CURRENT_DATE') ||
    actId.includes('GET_USERNAME') ||
    actId.includes('GET_MACHINE_NAME') ||
    actId.includes('GET_PID') ||
    actId.includes('GENERATE_GUID') ||
    name.includes('GET USERNAME') ||
    name.includes('GET MACHINE NAME') ||
    name.includes('GET CURRENT DATE')
  ) {
    layout = 'OUTPUT_ONLY'
  } else if (
    actId.includes('LOG_') ||
    actId.includes('DELAY') ||
    (actId.includes('MESSAGE_BOX') && !rawActivity.outputs?.length) ||
    name.includes('LOG MESSAGE') ||
    name.includes('DELAY')
  ) {
    layout = 'INPUT_ONLY'
  }

  // 2. Classify properties
  const rawProps: any[] = rawActivity.properties || []
  const properties: ActivityPropertyDefinition[] = rawProps.map((p, idx) => {
    const pName = String(p.name || '').toLowerCase()
    let direction: ParameterDirection = 'INPUT'
    let group = 'Activity Configuration'

    if (
      pName.includes('output') ||
      pName.includes('result') ||
      pName.startsWith('out_') ||
      pName.endsWith('_out')
    ) {
      direction = 'OUTPUT'
      group = 'Output'
    } else if (
      layout === 'ASSIGNMENT' &&
      (pName.includes('target') || pName.includes('variable') || pName.includes('name'))
    ) {
      direction = 'INOUT'
      group = 'Assignment'
    } else if (
      layout === 'ASSIGNMENT' &&
      (pName.includes('value') || pName.includes('expression'))
    ) {
      direction = 'INPUT'
      group = 'Assignment'
    } else if (
      layout === 'CONTROL_FLOW' &&
      (pName.includes('condition') || pName.includes('expression') || pName.includes('case'))
    ) {
      direction = 'INPUT'
      group = 'Condition'
    } else if (
      pName === 'method' ||
      pName === 'auth_method' ||
      pName === 'mode' ||
      pName === 'encoding' ||
      pName === 'format' ||
      pName === 'overwrite'
    ) {
      direction = 'CONFIGURATION'
      group = 'Activity Configuration'
    } else {
      direction = 'INPUT'
      group = 'Input'
    }

    const supportedBindingModes: BindingMode[] = ['LITERAL', 'VARIABLE', 'EXPRESSION']
    if (pName.includes('credential') || pName.includes('secret') || pName.includes('auth')) {
      supportedBindingModes.push('CREDENTIAL_REFERENCE')
    }
    if (pName.includes('asset') || pName.includes('message')) {
      supportedBindingModes.push('ASSET')
    }

    return {
      id: p.name,
      label: p.label || p.name,
      direction,
      group,
      dataType: p.type === 'integer' ? 'number' : p.type || 'string',
      editorType: p.type || 'string',
      required: Boolean(p.required),
      writableTargetRequired: direction === 'OUTPUT' || direction === 'INOUT',
      supportedBindingModes,
      defaultValue: p.default_value,
      displayOrder: idx + 1,
      options: p.options
        ? p.options.map((o: any) => ({
            label: o.label || o.value || o,
            value: o.value || o.label || o,
          }))
        : undefined,
      helpReference: p.description,
    }
  })

  // 3. Capabilities definition
  const isVisual =
    category.includes('DESKTOP') ||
    category.includes('BROWSER') ||
    category.includes('CAPTURE') ||
    category.includes('KEYBOARD') ||
    category.includes('SCREENSHOT') ||
    actId.includes('CLICK') ||
    actId.includes('TYPE') ||
    actId.includes('MESSAGE_BOX')

  const capabilities: ActivityCapabilityDefinition = {
    supportsGovernance: true,
    supportsErrorHandling: layout !== 'STRUCTURAL',
    supportsScreenshot: isVisual,
    supportsRetry:
      layout !== 'STRUCTURAL' &&
      layout !== 'CONTROL_FLOW' &&
      layout !== 'TRIGGER' &&
      !actId.includes('DELETE'),
    supportsIdempotency:
      actId.includes('READ') ||
      actId.includes('GET') ||
      actId.includes('EXISTS') ||
      actId.includes('CHECK'),
    supportsCompensation:
      actId.includes('WRITE') ||
      actId.includes('CREATE') ||
      actId.includes('DELETE') ||
      actId.includes('INSERT'),
    supportsTimeout: layout !== 'STRUCTURAL' && layout !== 'CONTROL_FLOW',
    supportsAsyncExecution: layout !== 'CONTROL_FLOW',
    supportsAgentOverride: isVisual,
    supportsConcurrencyOverride: layout === 'STRUCTURAL',
    supportedScreenshotProviders: isVisual
      ? ['FULL_DESKTOP', 'ACTIVE_WINDOW', 'BROWSER_VIEWPORT', 'SCREEN_REGION', 'UI_ELEMENT']
      : [],
    requiredRuntimeCapabilities: isVisual
      ? ['interactive_display']
      : category.includes('OFFICE')
      ? ['mso_suite']
      : [],
  }

  return { layout, properties, capabilities }
}
