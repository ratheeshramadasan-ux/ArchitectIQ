import React from 'react'
import type { LucideIcon } from 'lucide-react'

export type StudioId =
  | 'flow'
  | 'agent'
  | 'document'
  | 'knowledge'
  | 'app'
  | 'capture'
  | 'skills'
  | 'test'

export type AdaptiveMode = 'BUSINESS' | 'DEVELOPER' | 'ARCHITECT'

export type WorkspacePreset = 'DESIGNER' | 'EXECUTION' | 'SPLIT' | 'MINIMAL'

export interface WorkspaceLayoutState {
  preset: WorkspacePreset
  // Independent Left Panels
  explorerOpen: boolean
  explorerWidth: number
  paletteOpen: boolean
  paletteWidth: number
  leftDockOpen: boolean
  rightDockOpen: boolean
  bottomDockOpen: boolean
  leftDockWidth: number
  rightDockWidth: number
  bottomDockHeight: number
  activeLeftTab: 'explorer' | 'palette'
  explorerExpanded?: boolean
  paletteExpanded?: boolean
  explorerHeight?: number
  activeRightTab: 'properties' | 'variables' | 'governance' | 'reliability' | 'execution' | 'comments' | 'scope'
  activeBottomTab: 'console' | 'trace' | 'tests' | 'diagnostics' | 'history' | 'execution' | 'variables' | 'logs' | 'problems' | 'ai_insight' | 'http_soap' | 'breakpoints' | 'call_stack'
  adaptiveMode: AdaptiveMode
  snapToGrid: boolean
}

export interface PaletteItemDefinition {
  type: string
  label: string
  category: string
  icon: LucideIcon
  description: string
  id?: string
  name?: string
  color?: string
  initialConfig?: Record<string, unknown>
  inputs?: Array<{ name: string; type: string; required?: boolean }>
  outputs?: Array<{ name: string; type: string }>
}

export interface PaletteCategoryDefinition {
  id: string
  title: string
  name?: string
  items: PaletteItemDefinition[]
}

export interface PropertyFieldHelp {
  title?: string
  purpose?: string
  syntax?: string
  expectedType?: string
  rules?: string
  examples?: Array<{ usage: string; description: string; result?: string }>
}

export interface PropertyFieldDefinition {
  name: string
  label: string
  type: 'string' | 'number' | 'boolean' | 'select' | 'textarea' | 'json' | 'binding' | 'variable' | 'secret' | 'asset' | 'expression'
  options?: Array<{ label: string; value: string }>
  description?: string
  placeholder?: string
  defaultValue?: unknown
  required?: boolean
  bindingModeAllowed?: boolean
  supportsAsset?: boolean
  supportsVariable?: boolean
  supportsExpression?: boolean
  supportsCredential?: boolean
  help?: PropertyFieldHelp
}

export interface PropertySchemaDefinition {
  type: string
  title: string
  description?: string
  fields: PropertyFieldDefinition[]
}

export interface ExecutionLogItem {
  timestamp: string
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
  message: string
  stepId?: string
}

export interface ExecutionTraceStep {
  stepId: string
  name: string
  durationMs: number
  status: 'COMPLETED' | 'RUNNING' | 'FAILED' | 'SKIPPED'
  startTime?: string
  endTime?: string
  executedAt?: string
  started_at?: string
  completed_at?: string
  offsetMs?: number
  inputs?: Record<string, unknown>
  outputs?: Record<string, unknown>
  error?: string
}

export interface ExecutionRunItem {
  id: string
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SUSPENDED' | 'SKIPPED'
  startTime: string
  endTime?: string
  durationMs: number
  runtime: string
  logs: ExecutionLogItem[]
  trace?: ExecutionTraceStep[]
  diagnostics?: string[]
  // Audit & Context Metadata
  executedBy?: string
  executedByEmail?: string
  executedByRole?: string
  projectName?: string
  projectId?: string
  folderName?: string
  folderId?: string
  workflowName?: string
  workflowId?: string
  environment?: string
  triggerType?: string
  errorMessage?: string
  version?: string | number
}

export interface TestCaseItem {
  id: string
  name: string
  description?: string
  input: Record<string, unknown>
  expectedOutput?: Record<string, unknown>
  lastRunStatus?: 'PASSED' | 'FAILED' | 'SKIPPED'
  lastRunDuration?: string
  score?: number
}

export interface StudioArtifact {
  id: string
  name: string
  fileName?: string
  fileExtension?: string
  studioId: StudioId
  kind: string
  version: number
  status: 'DRAFT' | 'PUBLISHED' | 'ACTIVE' | 'ARCHIVED' | 'DEPRECATED' | 'READY' | 'PASSED'
  description?: string
  projectId?: string
  projectName?: string
  folderPath?: string
  updatedAt?: string
  data?: Record<string, unknown>
  definition?: any
  provenance?: Record<string, any>
}

export interface StudioAdapter<TArtifact = StudioArtifact, TComponent = Record<string, unknown>> {
  id: StudioId
  displayName: string
  tagline: string
  icon: LucideIcon
  category: string
  runtimeType: string
  supportedArtifactTypes: string[]

  // Component catalog / palette
  paletteCategories: PaletteCategoryDefinition[]

  // Component property schemas for inspector
  propertySchemas: Record<string, PropertySchemaDefinition>

  // Supported variable scopes
  supportedVariableScopes: Array<'workflow' | 'agent' | 'node' | 'environment' | 'activity' | 'group' | 'subflow' | 'project' | 'shared_asset'>

  // Default Governance & Reliability settings
  defaultGovernance: {
    classification: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED'
    executionIdentity: string
    policyInheritance: boolean
  }
  defaultReliability: {
    timeoutSeconds: number
    retryCount: number
    backoffStrategy: 'exponential' | 'fixed' | 'linear'
  }

  // Pre-configured Test Cases
  defaultTestCases: TestCaseItem[]

  // Execution runner adapter
  executeArtifact: (
    artifact: TArtifact,
    inputs: Record<string, unknown>,
    options?: Record<string, unknown>
  ) => Promise<ExecutionRunItem>

  // Custom Designer Center Canvas/Editor
  renderEditor: (props: {
    artifact: TArtifact
    selectedComponent: TComponent | null
    onSelectComponent: (comp: TComponent | null) => void
    onUpdateArtifact: (updated: TArtifact) => void
    onDropPaletteItem?: (item: PaletteItemDefinition, position: { x: number; y: number }) => void
    layout: WorkspaceLayoutState
    onOpenConfigModal?: (comp: TComponent) => void
  }) => React.ReactNode
}
