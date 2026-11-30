/**
 * ARCHITECTIQ — UNIVERSAL GROUP ACTIVITY & COMPOSITE ORCHESTRATION CONTRACT (V5.0)
 *
 * Canonical contracts for Group Activities:
 * - Sequential: executes activities according to their dependency order
 * - Parallel: executes independent branches concurrently with completion & join policies
 * - 3 display modes: Expanded, Collapsed, and Focused Workspace
 * - Canonical 6-tab configuration & variable scoping
 */

export type GroupExecutionMode = 'sequential' | 'parallel'

export type GroupDisplayMode = 'expanded' | 'collapsed' | 'focused'

export type GroupFailurePolicy =
  | 'FAIL_GROUP'
  | 'CONTINUE_INDEPENDENT'
  | 'COLLECT_FAILURES'
  | 'COMPENSATE'

export type GroupCompletionPolicy =
  | 'WAIT_ALL'
  | 'ALL_SUCCESSFUL'
  | 'FIRST_SUCCESSFUL'
  | 'FIRST_COMPLETED'
  | 'MIN_SUCCESSFUL'
  | 'CUSTOM_CONDITION'

export type GroupCancellationPolicy = 'CANCEL_REMAINING' | 'ALLOW_COMPLETION' | 'COMPENSATE'

export type GroupAggregationStrategy =
  | 'collect'
  | 'merge_objects'
  | 'append_rows'
  | 'first_successful'
  | 'sum'
  | 'custom_expression'
  | 'explicit_mapping'

export interface GroupPortDefinition {
  id: string
  label: string
  dataType?: string
  connectedActivityId?: string
  description?: string
}

export interface GroupScopedVariable {
  id: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'datatable'
  defaultValue?: any
  scope: 'GROUP' | 'BRANCH'
  description?: string
}

export interface GroupBranchDefinition {
  id: string
  name: string
  entryNodeId: string
  exitNodeId?: string
  nodeIds: string[]
  timeoutMs?: number
  executionOrder?: number
}

export interface CompositeGroupData {
  groupId: string
  label: string
  name?: string
  description?: string
  executionMode: GroupExecutionMode
  displayMode: GroupDisplayMode
  enabled: boolean
  executionCondition?: string
  failurePolicy: GroupFailurePolicy
  completionPolicy: GroupCompletionPolicy
  cancellationPolicy: GroupCancellationPolicy
  minSuccessfulBranches?: number
  maxConcurrency?: number
  groupTimeoutMs?: number
  branchTimeoutMs?: number
  retryScope: 'FAILED_ACTIVITY' | 'FAILED_BRANCH' | 'ENTIRE_GROUP'
  maxRetries: number
  retryIntervalMs: number
  backoffPolicy: 'FIXED' | 'EXPONENTIAL'
  compensationEnabled: boolean
  exceptionOutputVariable?: string
  aggregationStrategy: GroupAggregationStrategy
  customAggregationExpression?: string
  childNodeIds: string[]
  inputPorts: GroupPortDefinition[]
  outputPorts: GroupPortDefinition[]
  groupVariables: GroupScopedVariable[]
  branchDefinitions: GroupBranchDefinition[]
  dataClassification: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED'
  piiProtectionEnabled: boolean
  auditLogged: boolean
  comments?: string
  schemaVersion: '5.0'
}

export const DEFAULT_GROUP_CONFIG: CompositeGroupData = {
  groupId: '',
  label: 'New Group Activity',
  description: 'Composite orchestration activity encapsulating coordinated steps',
  executionMode: 'sequential',
  displayMode: 'expanded',
  enabled: true,
  executionCondition: '',
  failurePolicy: 'FAIL_GROUP',
  completionPolicy: 'WAIT_ALL',
  cancellationPolicy: 'CANCEL_REMAINING',
  minSuccessfulBranches: 1,
  maxConcurrency: 4,
  groupTimeoutMs: 300000,
  branchTimeoutMs: 60000,
  retryScope: 'FAILED_ACTIVITY',
  maxRetries: 3,
  retryIntervalMs: 2000,
  backoffPolicy: 'EXPONENTIAL',
  compensationEnabled: false,
  exceptionOutputVariable: 'group_exception',
  aggregationStrategy: 'collect',
  childNodeIds: [],
  inputPorts: [{ id: 'in', label: 'In', dataType: 'any' }],
  outputPorts: [{ id: 'out', label: 'Out', dataType: 'any' }],
  groupVariables: [],
  branchDefinitions: [],
  dataClassification: 'INTERNAL',
  piiProtectionEnabled: true,
  auditLogged: true,
  comments: '',
  schemaVersion: '5.0',
}
