/**
 * ArchitectIQ Universal Designer Framework V5.0
 * Activity Classification, Toolsets Catalog, and Mode Visibility Engine
 */

export type DesignerMode = 'BUSINESS' | 'DEVELOPER' | 'ARCHITECT'
export type ModeVisibility = 'PRIMARY' | 'SIMPLIFIED' | 'ADVANCED' | 'HIDDEN'
export type PropertyProfile = 'guided' | 'technical' | 'architecture' | 'standard'

export interface ToolsetDefinition {
  id: string
  name: string
  description: string
  iconName: string
  defaultBusiness: boolean
  defaultDeveloper: boolean
  defaultArchitect: boolean
}

export const STANDARD_TOOLSETS: ToolsetDefinition[] = [
  {
    id: 'core-flow',
    name: 'Core Flow',
    description: 'Flow control, branching, loops, subflows, and reusable modules',
    iconName: 'GitFork',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'business-rules',
    name: 'Business Rules & Approvals',
    description: 'Decision tables, approvals, human tasks, and input forms',
    iconName: 'UserCheck',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'app-automation',
    name: 'Application Automation',
    description: 'Desktop UIA, browser automation, keyboard/mouse, and terminal mainframe',
    iconName: 'AppWindow',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: false,
  },
  {
    id: 'variables-data',
    name: 'Data & Variables',
    description: 'Variable assignments, object schemas, data mapping, and DataTable operations',
    iconName: 'Variable',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'files-documents',
    name: 'Files & Documents',
    description: 'File systems, folder operations, PDF manipulation, and document AI OCR',
    iconName: 'FileText',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: false,
  },
  {
    id: 'email-communication',
    name: 'Email & Communication',
    description: 'Outlook mail, notifications, messaging, and attachment management',
    iconName: 'Mail',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: false,
  },
  {
    id: 'api-integration',
    name: 'API & Integration',
    description: 'REST APIs, HTTP endpoints, SOAP, GraphQL, webhooks, and MCP connectors',
    iconName: 'Network',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'database',
    name: 'Database',
    description: 'SQL queries, stored procedures, transactions, and project Data Manager',
    iconName: 'Database',
    defaultBusiness: false,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'ai-agents',
    name: 'AI & Agents',
    description: 'AI agents, LLM prompts, RAG retrieval, tool calling, and cognitive tasks',
    iconName: 'Bot',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'security-protection',
    name: 'Security & Data Protection',
    description: 'Vault credential retrieval, encryption, digital signing, and PII masking',
    iconName: 'Lock',
    defaultBusiness: false,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'reliability-recovery',
    name: 'Reliability & Recovery',
    description: 'Rate limiting, circuit breakers, idempotency locks, and health checks',
    iconName: 'ShieldCheck',
    defaultBusiness: false,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'code-scripting',
    name: 'Code & Scripting',
    description: 'PowerShell, JavaScript, VBScript, and custom script execution',
    iconName: 'Code2',
    defaultBusiness: false,
    defaultDeveloper: true,
    defaultArchitect: false,
  },
  {
    id: 'infrastructure',
    name: 'Infrastructure Automation',
    description: 'Windows services, command line shells, and system process controls',
    iconName: 'Terminal',
    defaultBusiness: false,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'queues-transactions',
    name: 'Queues & Transactions',
    description: 'Queue triggers, message queuing, deferred transactions, and status updates',
    iconName: 'Layers',
    defaultBusiness: true,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
  {
    id: 'monitoring-observability',
    name: 'Monitoring & Observability',
    description: 'Testing assertions, mocks, benchmark timers, chaos testing, and telemetry',
    iconName: 'BarChart3',
    defaultBusiness: false,
    defaultDeveloper: true,
    defaultArchitect: true,
  },
]

export function getDefaultToolsetsForMode(mode: DesignerMode): string[] {
  switch (mode) {
    case 'BUSINESS':
      return STANDARD_TOOLSETS.filter((t) => t.defaultBusiness).map((t) => t.id)
    case 'ARCHITECT':
      return STANDARD_TOOLSETS.filter((t) => t.defaultArchitect).map((t) => t.id)
    case 'DEVELOPER':
    default:
      return STANDARD_TOOLSETS.map((t) => t.id)
  }
}

export function getStoredToolsetsForMode(mode: DesignerMode): string[] {
  try {
    const raw = localStorage.getItem(`architectiq_toolsets_${mode.toLowerCase()}`)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {}
  return getDefaultToolsetsForMode(mode)
}

export function saveStoredToolsetsForMode(mode: DesignerMode, toolsets: string[]): void {
  try {
    localStorage.setItem(`architectiq_toolsets_${mode.toLowerCase()}`, JSON.stringify(toolsets))
  } catch {}
}

export function getStoredShowAdvanced(mode: DesignerMode): boolean {
  try {
    const raw = localStorage.getItem(`architectiq_show_advanced_${mode.toLowerCase()}`)
    if (raw !== null) {
      return JSON.parse(raw) === true
    }
  } catch {}
  return false
}

export function saveStoredShowAdvanced(mode: DesignerMode, show: boolean): void {
  try {
    localStorage.setItem(`architectiq_show_advanced_${mode.toLowerCase()}`, JSON.stringify(show))
  } catch {}
}

/**
 * Resolves activity visibility in the palette according to Designer Mode, enabled toolsets, and advanced toggle.
 */
export function isActivityVisibleInMode(
  activity: any,
  mode: DesignerMode,
  enabledToolsets: string[],
  showAdvanced: boolean
): { visible: boolean; isGuided: boolean; isAdvanced: boolean; visibility: ModeVisibility } {
  const modeKey = mode.toLowerCase()
  const suppModes = activity.supported_modes || {}
  const modeConfig = suppModes[modeKey] || {}
  const visibility: ModeVisibility = modeConfig.visibility || 'PRIMARY'
  const isGuided = visibility === 'SIMPLIFIED'
  const isAdvanced = visibility === 'ADVANCED'

  // Toolset membership check:
  // Activity must belong to at least one enabled toolset (if toolsets metadata present)
  const actToolsets: string[] = activity.toolsets || []
  if (actToolsets.length > 0 && enabledToolsets.length > 0) {
    const hasEnabledToolset = actToolsets.some((t) => enabledToolsets.includes(t))
    if (!hasEnabledToolset) {
      return { visible: false, isGuided, isAdvanced, visibility }
    }
  }

  // Mode-specific visibility logic
  if (mode === 'BUSINESS') {
    if (visibility === 'HIDDEN') {
      return { visible: false, isGuided, isAdvanced, visibility }
    }
    if (visibility === 'ADVANCED') {
      return { visible: showAdvanced, isGuided, isAdvanced, visibility }
    }
    return { visible: true, isGuided, isAdvanced, visibility }
  }

  if (mode === 'ARCHITECT') {
    if (visibility === 'ADVANCED') {
      return { visible: showAdvanced, isGuided, isAdvanced, visibility }
    }
    return { visible: true, isGuided, isAdvanced, visibility }
  }

  // DEVELOPER mode: all activities visible by default
  return { visible: true, isGuided, isAdvanced, visibility }
}

/**
 * Resolves the presentation property profile for an activity in a given mode.
 */
export function getModePropertyProfile(
  activityId: string,
  mode: DesignerMode
): PropertyProfile {
  const idUpper = (activityId || '').toUpperCase()
  if (mode === 'BUSINESS') {
    if (
      idUpper.includes('HTTP') ||
      idUpper.includes('SET_VARIABLE') ||
      idUpper.includes('DECISION') ||
      idUpper.includes('MESSAGE_BOX') ||
      idUpper.includes('SWITCH')
    ) {
      return 'guided'
    }
    return 'standard'
  }
  if (mode === 'ARCHITECT') {
    return 'architecture'
  }
  return 'technical'
}
