/**
 * ArchitectIQ V4.3 — Universal Scope Framework Contract & Capability Registry
 * Single authoritative source of truth for all container-based scope activities in Universal Designer.
 */

export type ScopeClassification =
  | 'SINGLE_BODY'     // Single execution section (e.g. For Each, While, Sequence)
  | 'MULTI_SECTION'   // Multiple distinct lifecycle sections (e.g. Try/Catch/Finally, Retry, Transaction)
  | 'MULTI_BRANCH'    // Dynamic or multiple parallel branches (e.g. Parallel, Switch)
  | 'CONTAINER_ONLY'  // Visual grouping without execution semantics

export interface ScopeCapabilityDefinition {
  activityId: string
  displayName: string
  studio?: string
  classification: ScopeClassification
  sections: string[]
  primarySection: string
  canNestScopes: boolean
  supportsBreak?: boolean
  supportsContinue?: boolean
  boundaryConnectors: {
    hasInput: boolean
    hasOutput: boolean
  }
  runtimeStrategy: 'sequential' | 'parallel' | 'retry' | 'guarded' | 'iterative' | 'transactional'
  iconName: string
  defaultConfig?: Record<string, any>
}

export const UNIVERSAL_SCOPE_REGISTRY: Record<string, ScopeCapabilityDefinition> = {
  // 1. Exception & Guarded Scopes
  FLOW_TRY_CATCH: {
    activityId: 'FLOW_TRY_CATCH',
    displayName: 'Try / Catch Scope',
    classification: 'MULTI_SECTION',
    sections: ['TRY', 'CATCH', 'FINALLY'],
    primarySection: 'TRY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'ShieldAlert',
    defaultConfig: { catch_filter: '*', finally_behavior: 'always' },
  },
  TRY_CATCH_SCOPE: {
    activityId: 'TRY_CATCH_SCOPE',
    displayName: 'Try / Catch Scope',
    classification: 'MULTI_SECTION',
    sections: ['TRY', 'CATCH', 'FINALLY'],
    primarySection: 'TRY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'ShieldAlert',
    defaultConfig: { catch_filter: '*', finally_behavior: 'always' },
  },
  TRY_CATCH: {
    activityId: 'TRY_CATCH',
    displayName: 'Try / Catch Scope',
    classification: 'MULTI_SECTION',
    sections: ['TRY', 'CATCH', 'FINALLY'],
    primarySection: 'TRY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'ShieldAlert',
  },

  // 2. Collection Iteration Scopes
  FLOW_FOR_EACH: {
    activityId: 'FLOW_FOR_EACH',
    displayName: 'For Each Collection',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Repeat',
    defaultConfig: { item_variable: 'currentItem', index_variable: 'itemIndex', execution_strategy: 'sequential' },
  },
  FOR_EACH_COLLECTION: {
    activityId: 'FOR_EACH_COLLECTION',
    displayName: 'For Each Collection',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Repeat',
  },
  FOR_EACH: {
    activityId: 'FOR_EACH',
    displayName: 'For Each Collection',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Repeat',
  },

  // 3. Key / Value Dictionary Iteration
  FLOW_FOR_EACH_KEY_VALUE: {
    activityId: 'FLOW_FOR_EACH_KEY_VALUE',
    displayName: 'For Each Key / Value',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Braces',
    defaultConfig: { key_alias: 'key', val_alias: 'val' },
  },
  FOR_EACH_KEY_VALUE: {
    activityId: 'FOR_EACH_KEY_VALUE',
    displayName: 'For Each Key / Value',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Braces',
  },

  // 4. DataTable Row Iteration
  DATA_FOR_EACH_ROW: {
    activityId: 'DATA_FOR_EACH_ROW',
    displayName: 'For Each Row in DataTable',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Table',
    defaultConfig: { current_row_variable: 'CurrentRow', row_index_variable: 'RowIndex' },
  },
  FOR_EACH_ROW: {
    activityId: 'FOR_EACH_ROW',
    displayName: 'For Each Row in DataTable',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Table',
  },

  // 5. Numerical For Loop
  FLOW_FOR_LOOP: {
    activityId: 'FLOW_FOR_LOOP',
    displayName: 'For Loop',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Repeat',
    defaultConfig: { start_value: '0', end_value: '10', step_value: '1' },
  },
  FOR_LOOP: {
    activityId: 'FOR_LOOP',
    displayName: 'For Loop',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'Repeat',
  },

  // 6. Conditional Loops (While & Do While)
  FLOW_WHILE: {
    activityId: 'FLOW_WHILE',
    displayName: 'While Loop',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'RotateCw',
    defaultConfig: { condition_expression: 'true', max_iterations: 10000 },
  },
  WHILE_LOOP: {
    activityId: 'WHILE_LOOP',
    displayName: 'While Loop',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'RotateCw',
  },
  FLOW_DO_WHILE: {
    activityId: 'FLOW_DO_WHILE',
    displayName: 'Do While Loop',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'RotateCw',
    defaultConfig: { condition_expression: 'true', max_iterations: 10000 },
  },
  DO_WHILE_LOOP: {
    activityId: 'DO_WHILE_LOOP',
    displayName: 'Do While Loop',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'RotateCw',
  },

  // 7. Repeat N Times
  FLOW_REPEAT_N: {
    activityId: 'FLOW_REPEAT_N',
    displayName: 'Repeat N Times',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'RefreshCw',
    defaultConfig: { repeat_count: 5, indexing_base: '0' },
  },
  REPEAT_N: {
    activityId: 'REPEAT_N',
    displayName: 'Repeat N Times',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    supportsBreak: true,
    supportsContinue: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'RefreshCw',
  },

  // 8. Resilient Retry Scopes
  FLOW_RETRY_SCOPE: {
    activityId: 'FLOW_RETRY_SCOPE',
    displayName: 'Retry Scope',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'CONDITION'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'retry',
    iconName: 'RotateCcw',
    defaultConfig: { max_attempts: 3, initial_delay_seconds: 2, backoff_multiplier: 2.0 },
  },
  RETRY_SCOPE: {
    activityId: 'RETRY_SCOPE',
    displayName: 'Retry Scope',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'CONDITION'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'retry',
    iconName: 'RotateCcw',
  },
  FLOW_RETRY_BLOCK: {
    activityId: 'FLOW_RETRY_BLOCK',
    displayName: 'Retry Scope',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'CONDITION'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'retry',
    iconName: 'RotateCcw',
  },

  // 9. Parallel Execution Scopes
  FLOW_PARALLEL_SCOPE: {
    activityId: 'FLOW_PARALLEL_SCOPE',
    displayName: 'Parallel Scope',
    classification: 'MULTI_BRANCH',
    sections: ['BRANCH_1', 'BRANCH_2'],
    primarySection: 'BRANCH_1',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'parallel',
    iconName: 'GitBranch',
    defaultConfig: { execution_mode: 'parallel', completion_policy: 'wait_all' },
  },
  PARALLEL_SCOPE: {
    activityId: 'PARALLEL_SCOPE',
    displayName: 'Parallel Scope',
    classification: 'MULTI_BRANCH',
    sections: ['BRANCH_1', 'BRANCH_2'],
    primarySection: 'BRANCH_1',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'parallel',
    iconName: 'GitBranch',
  },
  FLOW_PARALLEL_FOR_EACH: {
    activityId: 'FLOW_PARALLEL_FOR_EACH',
    displayName: 'Parallel For Each',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'parallel',
    iconName: 'RefreshCw',
    defaultConfig: { concurrency_limit: 5 },
  },

  // 10. Pipeline Sequence Container
  FLOW_SEQUENCE: {
    activityId: 'FLOW_SEQUENCE',
    displayName: 'Sequence',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Layers',
  },
  SEQ_CONTAINER: {
    activityId: 'SEQ_CONTAINER',
    displayName: 'Sequence Container',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Layers',
  },
  SEQUENCE: {
    activityId: 'SEQUENCE',
    displayName: 'Sequence',
    classification: 'SINGLE_BODY',
    sections: ['BODY'],
    primarySection: 'BODY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Layers',
  },

  // 11. Transaction Scope
  FLOW_TRANSACTION_SCOPE: {
    activityId: 'FLOW_TRANSACTION_SCOPE',
    displayName: 'Transaction Scope',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'COMPENSATION'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'transactional',
    iconName: 'Lock',
    defaultConfig: { timeout_seconds: 60, auto_rollback: true },
  },
  TRANSACTION_SCOPE: {
    activityId: 'TRANSACTION_SCOPE',
    displayName: 'Transaction Scope',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'COMPENSATION'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'transactional',
    iconName: 'Lock',
  },

  // 12. Timeout Scope
  FLOW_TIMEOUT_SCOPE: {
    activityId: 'FLOW_TIMEOUT_SCOPE',
    displayName: 'Timeout Scope',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'TIMEOUT_HANDLER'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'Clock',
    defaultConfig: { timeout_duration_seconds: 60 },
  },
  TIMEOUT_SCOPE: {
    activityId: 'TIMEOUT_SCOPE',
    displayName: 'Timeout Scope',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'TIMEOUT_HANDLER'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'Clock',
  },

  // 13. Resource Management Scope
  FLOW_RESOURCE_SCOPE: {
    activityId: 'FLOW_RESOURCE_SCOPE',
    displayName: 'Resource Scope',
    studio: 'flow',
    classification: 'MULTI_SECTION',
    sections: ['ACQUIRE', 'BODY', 'CLEANUP'],
    primarySection: 'BODY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'ShieldCheck',
  },
  FLOW_RESOURCE_LOCK_SCOPE: {
    activityId: 'FLOW_RESOURCE_LOCK_SCOPE',
    displayName: 'Resource Lock Scope',
    studio: 'flow',
    classification: 'MULTI_SECTION',
    sections: ['ACQUIRE', 'BODY', 'CLEANUP'],
    primarySection: 'BODY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'ShieldCheck',
  },
  RESOURCE_SCOPE: {
    activityId: 'RESOURCE_SCOPE',
    displayName: 'Resource Scope',
    studio: 'flow',
    classification: 'MULTI_SECTION',
    sections: ['ACQUIRE', 'BODY', 'CLEANUP'],
    primarySection: 'BODY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'ShieldCheck',
  },

  // 14. Switch / Multi-Case Scope
  FLOW_SWITCH: {
    activityId: 'FLOW_SWITCH',
    displayName: 'Switch',
    studio: 'flow',
    classification: 'MULTI_BRANCH',
    sections: ['CASES', 'DEFAULT'],
    primarySection: 'CASES',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Split',
  },
  FLOW_SWITCH_CASE: {
    activityId: 'FLOW_SWITCH_CASE',
    displayName: 'Switch / Case',
    studio: 'flow',
    classification: 'MULTI_BRANCH',
    sections: ['CASES', 'DEFAULT'],
    primarySection: 'CASES',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Split',
  },
  SWITCH_SCOPE: {
    activityId: 'SWITCH_SCOPE',
    displayName: 'Switch Scope',
    studio: 'flow',
    classification: 'MULTI_BRANCH',
    sections: ['CASES', 'DEFAULT'],
    primarySection: 'CASES',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Split',
  },

  // 15. Conditional Scope (If / Else)
  FLOW_IF_ELSE: {
    activityId: 'FLOW_IF_ELSE',
    displayName: 'If / Else Scope',
    studio: 'flow',
    classification: 'MULTI_BRANCH',
    sections: ['TRUE', 'FALSE'],
    primarySection: 'TRUE',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'GitFork',
    defaultConfig: { condition_expression: 'true' },
  },
  CONDITIONAL_SCOPE: {
    activityId: 'CONDITIONAL_SCOPE',
    displayName: 'Conditional Scope',
    studio: 'flow',
    classification: 'MULTI_BRANCH',
    sections: ['TRUE', 'FALSE'],
    primarySection: 'TRUE',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'GitFork',
  },

  // 16. Compensation Scope
  FLOW_COMPENSATION_SCOPE: {
    activityId: 'FLOW_COMPENSATION_SCOPE',
    displayName: 'Compensation Scope',
    studio: 'flow',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'COMPENSATION'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'transactional',
    iconName: 'RotateCcw',
  },
  COMPENSATION_SCOPE: {
    activityId: 'COMPENSATION_SCOPE',
    displayName: 'Compensation Scope',
    studio: 'flow',
    classification: 'MULTI_SECTION',
    sections: ['ACTION', 'COMPENSATION'],
    primarySection: 'ACTION',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'transactional',
    iconName: 'RotateCcw',
  },

  // 17. Cross-Studio Container Scopes
  CAPTURE_SESSION_BLOCK: {
    activityId: 'CAPTURE_SESSION_BLOCK',
    displayName: 'Capture Session Scope',
    studio: 'capture',
    classification: 'SINGLE_BODY',
    sections: ['STEPS'],
    primarySection: 'STEPS',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Video',
  },
  AGENT_PLAN_EXECUTION: {
    activityId: 'AGENT_PLAN_EXECUTION',
    displayName: 'Plan Execution Scope',
    studio: 'agent',
    classification: 'MULTI_SECTION',
    sections: ['PLAN', 'REFLECT', 'EXEC'],
    primarySection: 'PLAN',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'Bot',
  },
  APP_FORM_INTERACTION: {
    activityId: 'APP_FORM_INTERACTION',
    displayName: 'App Form Interaction Scope',
    studio: 'app',
    classification: 'MULTI_SECTION',
    sections: ['INPUT', 'VALIDATE', 'SUBMIT'],
    primarySection: 'INPUT',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'AppWindow',
  },
  BATCH_EXTRACTION_SCOPE: {
    activityId: 'BATCH_EXTRACTION_SCOPE',
    displayName: 'Batch Document Scope',
    studio: 'document',
    classification: 'MULTI_SECTION',
    sections: ['EXTRACT', 'VALIDATE'],
    primarySection: 'EXTRACT',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'iterative',
    iconName: 'FileText',
  },
  SKILL_EXECUTION_SCOPE: {
    activityId: 'SKILL_EXECUTION_SCOPE',
    displayName: 'Skill Execution Scope',
    studio: 'skills',
    classification: 'MULTI_SECTION',
    sections: ['SETUP', 'INVOKE', 'TEARDOWN'],
    primarySection: 'INVOKE',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'guarded',
    iconName: 'Wrench',
  },
  KNOWLEDGE_RETRIEVAL_SCOPE: {
    activityId: 'KNOWLEDGE_RETRIEVAL_SCOPE',
    displayName: 'Knowledge Retrieval Scope',
    studio: 'knowledge',
    classification: 'MULTI_SECTION',
    sections: ['QUERY', 'RANK', 'SYNTHESIZE'],
    primarySection: 'QUERY',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'Database',
  },
  TEST_SUITE_SCOPE: {
    activityId: 'TEST_SUITE_SCOPE',
    displayName: 'Test Suite Scope',
    studio: 'test',
    classification: 'MULTI_SECTION',
    sections: ['SETUP', 'TEST', 'TEARDOWN'],
    primarySection: 'TEST',
    canNestScopes: true,
    boundaryConnectors: { hasInput: true, hasOutput: true },
    runtimeStrategy: 'sequential',
    iconName: 'TestTube',
  },
}

/**
 * Normalizes activity type, id, or node definition to resolve its scope capability.
 */
export function getScopeCapability(identifierOrNode: any): ScopeCapabilityDefinition | null {
  if (!identifierOrNode) return null

  let key = ''
  if (typeof identifierOrNode === 'string') {
    key = identifierOrNode.toUpperCase().trim()
  } else if (typeof identifierOrNode === 'object') {
    const rawType = String(
      identifierOrNode.data?.nodeType ||
      identifierOrNode.data?.activity_id ||
      identifierOrNode.type ||
      identifierOrNode.id ||
      ''
    ).toUpperCase().trim()

    const rawLabel = String(
      identifierOrNode.data?.label ||
      identifierOrNode.label ||
      ''
    ).toLowerCase().trim()

    // 1. Direct registry key match
    if (UNIVERSAL_SCOPE_REGISTRY[rawType]) {
      return UNIVERSAL_SCOPE_REGISTRY[rawType]
    }

    // 2. Exact label match
    if (rawLabel === 'for each collection' || rawLabel === 'for each loop' || rawLabel === 'for each') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_FOR_EACH
    }
    if (rawLabel === 'for each key / value' || rawLabel === 'for each key value') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_FOR_EACH_KEY_VALUE
    }
    if (rawLabel === 'for each row in datatable' || rawLabel === 'for each row') {
      return UNIVERSAL_SCOPE_REGISTRY.DATA_FOR_EACH_ROW
    }
    if (rawLabel === 'try / catch scope' || rawLabel === 'try / catch' || rawLabel === 'try catch') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_TRY_CATCH
    }
    if (rawLabel === 'retry scope' || rawLabel === 'retry block') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_RETRY_SCOPE
    }
    if (rawLabel === 'while' || rawLabel === 'while loop') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_WHILE
    }
    if (rawLabel === 'do while' || rawLabel === 'do while loop') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_DO_WHILE
    }
    if (rawLabel === 'repeat n times') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_REPEAT_N
    }
    if (rawLabel === 'for loop') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_FOR_LOOP
    }
    if (rawLabel === 'sequence' || rawLabel === 'sequence container') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_SEQUENCE
    }
    if (rawLabel === 'parallel scope' || rawLabel === 'parallel split') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_PARALLEL_SCOPE
    }
    if (rawLabel === 'transaction scope') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_TRANSACTION_SCOPE
    }
    if (rawLabel === 'timeout scope') {
      return UNIVERSAL_SCOPE_REGISTRY.FLOW_TIMEOUT_SCOPE
    }

    key = rawType
  }

  // Fallback pattern matching
  if (UNIVERSAL_SCOPE_REGISTRY[key]) {
    return UNIVERSAL_SCOPE_REGISTRY[key]
  }

  if (key.includes('FOR_EACH_KEY_VALUE')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_FOR_EACH_KEY_VALUE
  if (key.includes('FOR_EACH_ROW')) return UNIVERSAL_SCOPE_REGISTRY.DATA_FOR_EACH_ROW
  if (key.includes('FOR_EACH')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_FOR_EACH
  if (key.includes('TRY_CATCH') || key.includes('TRY')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_TRY_CATCH
  if (key.includes('RETRY')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_RETRY_SCOPE
  if (key.includes('DO_WHILE')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_DO_WHILE
  if (key.includes('WHILE')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_WHILE
  if (key.includes('REPEAT_N')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_REPEAT_N
  if (key.includes('FOR_LOOP')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_FOR_LOOP
  if (key.includes('SEQUENCE') || key.includes('SEQ_CONTAINER')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_SEQUENCE
  if (key.includes('PARALLEL')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_PARALLEL_SCOPE
  if (key.includes('TRANSACTION')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_TRANSACTION_SCOPE
  if (key.includes('TIMEOUT')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_TIMEOUT_SCOPE
  if (key.includes('RESOURCE')) return UNIVERSAL_SCOPE_REGISTRY.FLOW_RESOURCE_SCOPE

  // Dynamic metadata-driven scope capability generation for any Studio-registered activity
  if (typeof identifierOrNode === 'object') {
    const d = identifierOrNode.data || {}
    if (
      d.isScopeContainer ||
      d.config?.is_scope ||
      (Array.isArray(d.capabilities) && d.capabilities.includes('scope')) ||
      (Array.isArray(d.sections) && d.sections.length > 0)
    ) {
      const customSections = Array.isArray(d.sections) && d.sections.length > 0 ? d.sections : ['BODY']
      return {
        activityId: d.nodeType || identifierOrNode.type || 'CUSTOM_SCOPE',
        displayName: d.label || 'Execution Scope',
        classification: customSections.length > 1 ? 'MULTI_SECTION' : 'SINGLE_BODY',
        sections: customSections,
        primarySection: customSections[0],
        canNestScopes: true,
        boundaryConnectors: { hasInput: true, hasOutput: true },
        runtimeStrategy: 'sequential',
        iconName: 'Layers',
      }
    }
  }

  return null
}

/**
 * Checks whether an activity type or node supports an internal execution scope.
 */
export function isScopeCapableActivity(identifierOrNode: any): boolean {
  if (!identifierOrNode) return false
  if (typeof identifierOrNode === 'object') {
    if (identifierOrNode.type === 'compositeNode') return true
    if ((identifierOrNode.data as any)?.isIntentionalContainer) return true
    if ((identifierOrNode.data as any)?.isScopeContainer) return true
    if ((identifierOrNode.data as any)?.config?.is_scope) return true
    if (Array.isArray((identifierOrNode.data as any)?.capabilities) && (identifierOrNode.data as any).capabilities.includes('scope')) return true
  }
  return getScopeCapability(identifierOrNode) !== null
}

/**
 * Returns the supported execution sections/regions for a scope activity (e.g. ['TRY', 'CATCH', 'FINALLY'] or ['BODY']).
 */
export function getScopeSections(identifierOrNode: any): string[] {
  const cap = getScopeCapability(identifierOrNode)
  if (cap) return cap.sections
  if (typeof identifierOrNode === 'object' && (identifierOrNode.data as any)?.config?.regions) {
    return (identifierOrNode.data as any).config.regions
  }
  return ['BODY']
}

/**
 * Returns the primary execution section (e.g. 'TRY' or 'BODY' or 'ACTION').
 */
export function getPrimaryScopeSection(identifierOrNode: any): string {
  const cap = getScopeCapability(identifierOrNode)
  if (cap) return cap.primarySection
  if (typeof identifierOrNode === 'object' && (identifierOrNode.data as any)?.config?.primary_region) {
    return (identifierOrNode.data as any).config.primary_region
  }
  return 'BODY'
}

/**
 * ArchitectIQ — Centralized Scope Depth Governance Policy
 * Governs maximum nesting limits, maintainability warnings, and recursion controls.
 */
export interface ScopeDepthGovernancePolicy {
  defaultMaxCanvasDepth: number           // Default: 20 levels
  maintainabilityWarningThreshold: number // Default: 10 levels
  maxConfigurableCanvasDepth: number      // Admin ceiling: 50 levels
  allowNestedTryCatch: boolean            // true
  allowNestedLoops: boolean               // true
  allowMixedScopeTypes: boolean           // true
  preventCircularOwnership: boolean       // true
  preserveIndividualViewports: boolean    // true
  recursiveValidation: boolean            // true
  scopeAwareDebugging: boolean            // true
}

export const DEFAULT_SCOPE_DEPTH_POLICY: ScopeDepthGovernancePolicy = {
  defaultMaxCanvasDepth: 20,
  maintainabilityWarningThreshold: 10,
  maxConfigurableCanvasDepth: 50,
  allowNestedTryCatch: true,
  allowNestedLoops: true,
  allowMixedScopeTypes: true,
  preventCircularOwnership: true,
  preserveIndividualViewports: true,
  recursiveValidation: true,
  scopeAwareDebugging: true,
}

let _currentScopeDepthPolicy: ScopeDepthGovernancePolicy = { ...DEFAULT_SCOPE_DEPTH_POLICY }

export function getScopeDepthPolicy(): ScopeDepthGovernancePolicy {
  return _currentScopeDepthPolicy
}

export function updateScopeDepthPolicy(updates: Partial<ScopeDepthGovernancePolicy>): ScopeDepthGovernancePolicy {
  _currentScopeDepthPolicy = {
    ..._currentScopeDepthPolicy,
    ...updates,
    defaultMaxCanvasDepth: Math.min(
      Math.max(2, updates.defaultMaxCanvasDepth ?? _currentScopeDepthPolicy.defaultMaxCanvasDepth),
      updates.maxConfigurableCanvasDepth ?? _currentScopeDepthPolicy.maxConfigurableCanvasDepth ?? 50
    ),
  }
  return _currentScopeDepthPolicy
}

export function resetScopeDepthPolicy(): void {
  _currentScopeDepthPolicy = { ...DEFAULT_SCOPE_DEPTH_POLICY }
}

/**
 * Calculates current canvas depth from canonical parent-child node hierarchy.
 * Main Canvas = Level 1.
 * Immediate child scope = Level 2.
 * Arbitrary recursive depth = 1 + number of ancestors.
 */
export function calculateScopeDepth(
  targetScopeId: string | null | undefined,
  allNodes: any[]
): number {
  if (!targetScopeId || targetScopeId === 'root') return 1

  let depth = 1
  let currentId: string | undefined = targetScopeId
  const visited = new Set<string>()

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId)
    depth++
    const node = allNodes.find((n) => n.id === currentId)
    if (!node) break
    currentId = (node.data?.parentContainerId || node.data?.parentGroupId || node.parentId) as string | undefined
  }

  return depth
}

/**
 * Detects whether placing or moving a node would create a circular ownership cycle.
 */
export function wouldCreateCircularOwnership(
  candidateNodeId: string,
  targetParentId: string | null | undefined,
  allNodes: any[]
): boolean {
  if (!targetParentId || !candidateNodeId) return false
  if (candidateNodeId === targetParentId) return true

  let currentId: string | undefined = targetParentId
  const visited = new Set<string>()

  while (currentId && !visited.has(currentId)) {
    if (currentId === candidateNodeId) return true
    visited.add(currentId)
    const node = allNodes.find((n) => n.id === currentId)
    if (!node) break
    currentId = (node.data?.parentContainerId || node.data?.parentGroupId || node.parentId) as string | undefined
  }

  return false
}

export interface ScopeValidationResult {
  allowed: boolean
  currentDepth: number
  proposedDepth: number
  warning?: string
  error?: string
}

/**
 * Validates whether an activity can be nested inside targetParentId based on governance policies.
 */
export function validateScopeNesting(
  targetParentId: string | null | undefined,
  candidateActivityOrNode: any,
  allNodes: any[],
  policy: ScopeDepthGovernancePolicy = getScopeDepthPolicy()
): ScopeValidationResult {
  const currentDepth = calculateScopeDepth(targetParentId, allNodes)
  const isCandidateScope = isScopeCapableActivity(candidateActivityOrNode)
  const proposedDepth = isCandidateScope ? currentDepth + 1 : currentDepth

  // 1. Circular ownership check
  const candidateId = typeof candidateActivityOrNode === 'object' ? candidateActivityOrNode.id : null
  if (candidateId && wouldCreateCircularOwnership(candidateId, targetParentId, allNodes)) {
    return {
      allowed: false,
      currentDepth,
      proposedDepth,
      error: `Circular scope ownership detected: scope "${candidateId}" cannot be nested inside its own descendant.`,
    }
  }

  // 2. Ordinary (non-scope) activities are always permitted within the current canvas, even if at max depth
  if (!isCandidateScope) {
    return {
      allowed: true,
      currentDepth,
      proposedDepth: currentDepth,
    }
  }

  // 3. Maximum depth policy enforcement for nested execution scopes
  if (proposedDepth > policy.defaultMaxCanvasDepth) {
    return {
      allowed: false,
      currentDepth,
      proposedDepth,
      error: `Maximum canvas scope depth of ${policy.defaultMaxCanvasDepth} levels reached (current level: ${currentDepth}). Cannot nest an additional execution scope at Level ${proposedDepth}. Consider extracting sub-workflows via Invoke Workflow for modular maintainability.`,
    }
  }

  // 4. Maintainability warning threshold check
  let warning: string | undefined
  if (proposedDepth > policy.maintainabilityWarningThreshold) {
    warning = `Scope depth ${proposedDepth} exceeds maintainability warning threshold (${policy.maintainabilityWarningThreshold} levels). Deep hierarchies increase operational complexity.`
  }

  return {
    allowed: true,
    currentDepth,
    proposedDepth,
    warning,
  }
}

export interface ScopeHierarchyNode {
  id: string
  label: string
  nodeType: string
  depth: number
  region?: string
  childCount: number
  children: ScopeHierarchyNode[]
}

/**
 * Constructs the hierarchical tree of all scopes in the workflow for the Scope Explorer navigation drawer.
 */
export function buildScopeTree(allNodes: any[]): ScopeHierarchyNode {
  const rootNode: ScopeHierarchyNode = {
    id: 'root',
    label: 'Main Canvas',
    nodeType: 'ROOT',
    depth: 1,
    childCount: 0,
    children: [],
  }

  const scopeNodes = allNodes.filter((n) => isScopeCapableActivity(n))
  const nodeMap = new Map<string, ScopeHierarchyNode>()

  // Initialize tree entries
  scopeNodes.forEach((sn) => {
    nodeMap.set(sn.id, {
      id: sn.id,
      label: sn.data?.label || sn.id,
      nodeType: (sn.data?.nodeType || sn.type || 'SCOPE').toUpperCase(),
      depth: calculateScopeDepth(sn.id, allNodes),
      childCount:
        (sn.data?.childActivities as any[])?.length ||
        (sn.data?.childNodeIds as any[])?.length ||
        allNodes.filter((ch) => ch.data?.parentContainerId === sn.id || ch.data?.parentGroupId === sn.id).length ||
        0,
      children: [],
    })
  })

  // Assemble parent-child hierarchy
  scopeNodes.forEach((sn) => {
    const parentId = sn.data?.parentContainerId || sn.data?.parentGroupId || sn.parentId
    const treeNode = nodeMap.get(sn.id)!
    if (parentId && nodeMap.has(parentId)) {
      nodeMap.get(parentId)!.children.push(treeNode)
    } else {
      rootNode.children.push(treeNode)
    }
  })

  rootNode.childCount = allNodes.filter((n) => !n.data?.parentContainerId && !n.data?.parentGroupId).length

  return rootNode
}

export interface HierarchicalVariable {
  name: string
  type: string
  defaultValue?: any
  scopeLevel: number
  scopeId: string
  scopeLabel: string
  isShadowed?: boolean
}

/**
 * Resolves accessible variables lexically from root workflow down to the active scope.
 * Child scopes inherit ancestor variables, with local variables shadowing identical names.
 */
export function resolveHierarchicalVariables(
  activeScopeId: string | null | undefined,
  allNodes: any[],
  rootVariables: any[] = []
): { variables: HierarchicalVariable[]; shadowedNames: string[] } {
  const chain: Array<{ id: string; label: string; variables: any[]; depth: number }> = []

  // 1. Root workflow variables (Level 1)
  chain.push({
    id: 'root',
    label: 'Main Canvas',
    variables: rootVariables,
    depth: 1,
  })

  // 2. Ancestor scopes down to active scope
  if (activeScopeId && activeScopeId !== 'root') {
    const scopeAncestors: any[] = []
    let currentId: string | undefined = activeScopeId
    const visited = new Set<string>()

    while (currentId && !visited.has(currentId)) {
      visited.add(currentId)
      const found = allNodes.find((n) => n.id === currentId)
      if (found) {
        scopeAncestors.unshift(found)
        currentId = (found.data?.parentContainerId || found.data?.parentGroupId || found.parentId) as string | undefined
      } else {
        break
      }
    }

    scopeAncestors.forEach((node) => {
      const vars =
        (node.data?.scopeVariables as any[]) ||
        (node.data?.config?.variables as any[]) ||
        []
      chain.push({
        id: node.id,
        label: node.data?.label || node.id,
        variables: vars,
        depth: calculateScopeDepth(node.id, allNodes),
      })
    })
  }

  // 3. Resolve lexical scoping with shadowing
  const seenMap = new Map<string, HierarchicalVariable>()
  const shadowedNames = new Set<string>()
  const allResolved: HierarchicalVariable[] = []

  // Iterate from innermost scope to root
  for (let i = chain.length - 1; i >= 0; i--) {
    const levelEntry = chain[i]
    for (const v of levelEntry.variables) {
      const varName = v.name || v.id
      if (!varName) continue

      if (seenMap.has(varName)) {
        // Shadowed by an inner scope variable
        shadowedNames.add(varName)
        allResolved.push({
          name: varName,
          type: v.type || 'string',
          defaultValue: v.defaultValue ?? v.value,
          scopeLevel: levelEntry.depth,
          scopeId: levelEntry.id,
          scopeLabel: levelEntry.label,
          isShadowed: true,
        })
      } else {
        const item: HierarchicalVariable = {
          name: varName,
          type: v.type || 'string',
          defaultValue: v.defaultValue ?? v.value,
          scopeLevel: levelEntry.depth,
          scopeId: levelEntry.id,
          scopeLabel: levelEntry.label,
          isShadowed: false,
        }
        seenMap.set(varName, item)
        allResolved.push(item)
      }
    }
  }

  return {
    variables: allResolved,
    shadowedNames: Array.from(shadowedNames),
  }
}

/**
 * Canonical Scope Ownership Engine:
 * Derives the child index on container nodes dynamically from the canonical child `parentContainerId` relationship.
 * Prevents split-brain state where `childNodeIds` and `parentContainerId` conflict.
 */
export function deriveScopeChildrenIndex(nodes: any[]): any[] {
  if (!Array.isArray(nodes) || nodes.length === 0) return nodes

  // Map of containerId -> array of child nodes
  const childrenByContainer = new Map<string, any[]>()
  nodes.forEach((n) => {
    const pId = n.data?.parentContainerId || n.data?.parentGroupId || n.parentId
    if (pId) {
      if (!childrenByContainer.has(pId)) {
        childrenByContainer.set(pId, [])
      }
      childrenByContainer.get(pId)!.push(n)
    }
  })

  // Return nodes with derived child index updated on container nodes
  return nodes.map((node) => {
    if (!isScopeCapableActivity(node)) return node

    const directChildren = childrenByContainer.get(node.id) || []
    const derivedChildIds = directChildren.map((c) => c.id)
    const derivedChildActivities = directChildren.map((c) => ({
      id: c.id,
      label: c.data?.label || c.id,
      nodeType: c.data?.nodeType || c.type || 'ACTION',
      region: c.data?.regionId || c.data?.region || 'BODY',
      config: c.data?.config || {},
    }))

    return {
      ...node,
      data: {
        ...node.data,
        childNodeIds: derivedChildIds,
        childActivities: derivedChildActivities,
        childCount: derivedChildIds.length,
      },
    }
  })
}

export interface GraphOwnershipValidationResult {
  isValid: boolean
  orphanedNodes: string[]
  cycles: Array<{ nodeId: string; parentId: string }>
  invalidBranchAssignments: Array<{ nodeId: string; parentId: string; invalidRegion: string }>
  disallowedCrossScopeEdges: Array<{ edgeId: string; source: string; target: string }>
  errors: string[]
  warnings: string[]
  repairedNodes: any[]
}

/**
 * Validates graph ownership integrity across the workflow before persistence or publication.
 * Enforces canonical single-parent ownership, cycle absence, valid branch membership, and structured scope boundaries.
 */
export function validateGraphOwnershipIntegrity(
  nodes: any[],
  edges: any[] = []
): GraphOwnershipValidationResult {
  const nodeMap = new Map<string, any>()
  nodes.forEach((n) => nodeMap.set(n.id, n))

  const orphanedNodes: string[] = []
  const cycles: Array<{ nodeId: string; parentId: string }> = []
  const invalidBranchAssignments: Array<{ nodeId: string; parentId: string; invalidRegion: string }> = []
  const disallowedCrossScopeEdges: Array<{ edgeId: string; source: string; target: string }> = []
  const errors: string[] = []
  const warnings: string[] = []

  // 1. Validate parent references, cycles, and branch assignments
  nodes.forEach((n) => {
    const parentId = (n.data?.parentContainerId || n.data?.parentGroupId || n.parentId) as string | undefined
    if (parentId && parentId !== 'root') {
      const parentNode = nodeMap.get(parentId)
      if (!parentNode) {
        orphanedNodes.push(n.id)
        errors.push(`Orphaned node detected: Activity "${n.data?.label || n.id}" references non-existent parent container "${parentId}".`)
      } else {
        // Check cycle
        if (wouldCreateCircularOwnership(n.id, parentId, nodes)) {
          cycles.push({ nodeId: n.id, parentId })
          errors.push(`Circular containment detected: Activity "${n.id}" forms a cycle with parent "${parentId}".`)
        }

        // Check region validity
        const region = n.data?.regionId || n.data?.region
        if (region) {
          const validSections = getScopeSections(parentNode)
          if (!validSections.includes(region)) {
            invalidBranchAssignments.push({ nodeId: n.id, parentId, invalidRegion: region })
            warnings.push(`Invalid branch assignment: Activity "${n.id}" is assigned to region "${region}", but container "${parentNode.id}" only supports sections [${validSections.join(', ')}].`)
          }
        }
      }
    }
  })

  // 2. Validate structured scope boundaries: no arbitrary cross-scope GOTO edges
  edges.forEach((edge) => {
    const srcNode = nodeMap.get(edge.source)
    const tgtNode = nodeMap.get(edge.target)
    if (srcNode && tgtNode) {
      const srcParent = srcNode.data?.parentContainerId || srcNode.parentId || 'root'
      const tgtParent = tgtNode.data?.parentContainerId || tgtNode.parentId || 'root'
      if (srcParent !== tgtParent) {
        // Disallow direct jump between different scopes unless entering/exiting via structured boundary
        const isStructuredEntry = tgtNode.id === srcParent || srcNode.id === tgtParent
        if (!isStructuredEntry) {
          disallowedCrossScopeEdges.push({ edgeId: edge.id, source: edge.source, target: edge.target })
          errors.push(`Disallowed cross-scope connector detected: Edge "${edge.id}" directly connects from Scope "${srcParent}" to Scope "${tgtParent}" bypassing structured boundary semantics.`)
        }
      }
    }
  })

  // 3. Auto-repair: clear parent pointers for orphaned nodes
  const repairedNodes = nodes.map((n) => {
    const pId = n.data?.parentContainerId || n.data?.parentGroupId || n.parentId
    if (pId && pId !== 'root' && !nodeMap.has(pId)) {
      return {
        ...n,
        parentId: undefined,
        data: {
          ...n.data,
          parentContainerId: undefined,
          parentGroupId: undefined,
          regionId: undefined,
        },
      }
    }
    return n
  })

  return {
    isValid: errors.length === 0,
    orphanedNodes,
    cycles,
    invalidBranchAssignments,
    disallowedCrossScopeEdges,
    errors,
    warnings,
    repairedNodes: deriveScopeChildrenIndex(repairedNodes),
  }
}

if (typeof window !== 'undefined') {
  ;(window as any).__ARCHITECTIQ_SCOPE_CONTRACT__ = {
    UNIVERSAL_SCOPE_REGISTRY,
    getScopeCapability,
    isScopeCapableActivity,
    getScopeSections,
    getPrimaryScopeSection,
    getScopeDepthPolicy,
    updateScopeDepthPolicy,
    resetScopeDepthPolicy,
    calculateScopeDepth,
    wouldCreateCircularOwnership,
    validateScopeNesting,
    buildScopeTree,
    resolveHierarchicalVariables,
    deriveScopeChildrenIndex,
    validateGraphOwnershipIntegrity,
  }
}

