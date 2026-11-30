/**
 * ArchitectIQ Flow Studio V4.4 — Visual Flow Debugger Models & Types.
 */

export type DebugStatus = 'IDLE' | 'READY' | 'RUNNING' | 'PAUSED' | 'STEPPING' | 'COMPLETED' | 'FAILED' | 'STOPPED'

export type DebugMode = 'FULL_FLOW' | 'SELECTED_RANGE' | 'SINGLE_ACTIVITY'

export type DebugStepAction =
  | 'STEP_OVER'
  | 'STEP_INTO'
  | 'STEP_OUT'
  | 'STEP_BACKWARD'
  | 'STEP_FORWARD'
  | 'JUMP_TO_STEP'
  | 'RETURN_TO_LIVE'
  | 'TOGGLE_FOLLOW'
  | 'RESUME'
  | 'PAUSE'
  | 'RESTART'
  | 'STOP'

export type DebugSpeedMode = 'MANUAL' | '0.25X' | '0.5X' | '1X' | '2X' | '4X' | 'MAX'

export interface BreakpointConfig {
  nodeId: string
  enabled: boolean
  condition?: string
  hitCount?: number
}

export interface DebugVariable {
  name: string
  scope: 'Global' | 'Project' | 'Flow' | 'Activity' | 'Connector'
  type: string
  currentValue: any
  previousValue?: any
  initialValue?: any
  sourceActivity?: string
  lastUpdated: string
  isChanged?: boolean
  isSecret?: boolean
  isPinned?: boolean
}

export interface VariableChangeItem {
  name: string
  before: any
  after: any
}

export interface CallStackFrame {
  frameId: string
  flowName: string
  nodeId: string
  nodeLabel: string
  type: string
  depth: number
}

export interface DebugStepRecord {
  stepIndex: number
  nodeId: string
  nodeLabel: string
  type: string
  durationMs: number
  status: 'COMPLETED' | 'FAILED' | 'SKIPPED' | 'PAUSED'
  timestamp: string
  changes?: VariableChangeItem[]
  error?: string
}

export interface ExecutionSnapshot {
  stepIndex: number
  nodeId: string
  nodeLabel: string
  nodeType: string
  timestamp: string
  durationMs: number
  status: 'COMPLETED' | 'PAUSED' | 'FAILED' | 'READY'
  variables: Record<string, DebugVariable>
  changes: VariableChangeItem[]
  callStack: CallStackFrame[]
  sourceEdgeId?: string
  targetEdgeId?: string
  error?: string
}

export interface DebugSessionState {
  sessionId: string | null
  status: DebugStatus
  mode: DebugMode
  flowName: string
  currentStepIndex: number
  totalSteps: number
  currentNodeId: string | null
  currentNodeLabel: string | null
  completedNodeIds: string[]
  planNodeIds: string[]
  selectedRangeNodeIds: string[]
  variables: Record<string, DebugVariable>
  changesInCurrentStep: VariableChangeItem[]
  callStack: CallStackFrame[]
  stepRecords: DebugStepRecord[]
  breakpoints: Record<string, BreakpointConfig>
  executionSpeedMs: number
  speedMode: DebugSpeedMode
  pauseReason: 'BREAKPOINT' | 'CONDITIONAL_BREAKPOINT' | 'STEP' | 'ERROR' | 'USER_PAUSE' | null
  failedDetails: { nodeId: string; error: string; screenshotUri?: string } | null
  isHistoricalInspection: boolean
  inspectionStepIndex: number
  liveStepIndex: number
  executionHistory: ExecutionSnapshot[]
  followExecution: boolean
  activeEdgeId: string | null
}

export const DEFAULT_DEBUG_STATE: DebugSessionState = {
  sessionId: null,
  status: 'IDLE',
  mode: 'FULL_FLOW',
  flowName: 'Active Flow',
  currentStepIndex: 0,
  totalSteps: 0,
  currentNodeId: null,
  currentNodeLabel: null,
  completedNodeIds: [],
  planNodeIds: [],
  selectedRangeNodeIds: [],
  variables: {},
  changesInCurrentStep: [],
  callStack: [],
  stepRecords: [],
  breakpoints: {},
  executionSpeedMs: 1000,
  speedMode: '1X',
  pauseReason: null,
  failedDetails: null,
  isHistoricalInspection: false,
  inspectionStepIndex: 0,
  liveStepIndex: 0,
  executionHistory: [],
  followExecution: true,
  activeEdgeId: null,
}
