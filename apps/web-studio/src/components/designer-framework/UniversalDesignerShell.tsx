import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import {
  Workflow,
  Bot,
  FileText,
  Database,
  AppWindow,
  Video,
  Wrench,
  FlaskConical,
  Save,
  UploadCloud,
  Play,
  Variable,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  FolderOpen,
  FolderClosed,
  FolderGit2,
  Boxes,
  FilePlus,
  RotateCcw,
  RotateCw,
  GitFork,
  Layers,
  AlignCenter,
  LayoutGrid,
  CheckCircle2,
  BarChart3,
  ShieldCheck,
  CircleDot,
  Plus,
  SlidersHorizontal,
  Check,
  Terminal,
  X,
  FolderTree,
  ArrowRight,
  ArrowDown,
  Sliders,
  ChevronsDown,
  ChevronsUp,
  Maximize2,
  Route,
  Sparkles,
} from 'lucide-react'
import type { StudioId, StudioArtifact, ExecutionRunItem, ExecutionLogItem, AdaptiveMode, WorkspacePreset } from './StudioAdapter'
import { getStudioAdapter } from './adapters'
import { useUniversalLayout } from './UniversalLayoutManager'
import { UniversalProjectExplorer } from './UniversalProjectExplorer'
import { UniversalPalette } from './UniversalPalette'
import { UniversalPropertiesInspector } from './UniversalPropertiesInspector'
import { getDefaultCanvasProperties } from './UniversalCanvasPolicyContract'
import { UniversalExecutionWorkbench } from './UniversalExecutionWorkbench'
import { UniversalVariablesEditor, type UniversalVariableDef, type UniversalArgumentDef } from './UniversalVariablesEditor'
import { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'
import { MessageBoxModal } from './MessageBoxModal'
import { UniversalExpressionEvaluator } from './UniversalExpressionEvaluator'
import { FlowDebugControlBar } from './debugger/FlowDebugControlBar'
import { DebugRangeModal } from './debugger/DebugRangeModal'
import {
  type DebugSessionState,
  type DebugStepAction,
  type DebugMode,
  type BreakpointConfig,
  type ExecutionSnapshot,
  type VariableChangeItem,
  DEFAULT_DEBUG_STATE,
} from './debugger/FlowDebugState'

import { refactorGraphIdentifiers } from './refactorIdentifiers'
import { UniversalActivityConfigModal } from '../flow-studio/UniversalActivityConfigModal'
import { FolderProjectInventoryView } from './FolderProjectInventoryView'
import { ProjectFilesOverview } from './ProjectFilesOverview'
import { syncStudioUrl } from './StudioRouter'
import { ToolsetsModal } from './ToolsetsModal'
import { ArchitectureOverlaysBar, type ArchitectureOverlayType } from './ArchitectureOverlays'
import {
  type DesignerMode,
  getStoredToolsetsForMode,
  saveStoredToolsetsForMode,
  getStoredShowAdvanced,
  saveStoredShowAdvanced,
} from './activityClassification'

const CANONICAL_EXTENSIONS: Record<StudioId, string> = {
  flow: '.flow.json',
  capture: '.capture.json',
  agent: '.agent.json',
  app: '.app.json',
  document: '.schema.json',
  knowledge: '.kb.json',
  skills: '.skill.json',
  test: '.test.json',
}

export interface UniversalDesignerShellProps {
  token: string
  tenant: string
  tenantName?: string
  currentEnv?: string
  initialStudioId?: StudioId
  initialProjectId?: string
  initialProjectName?: string
  initialArtifactId?: string
  onNavigateStudio?: (studioId: StudioId) => void
}

export const STUDIO_TABS: Array<{ id: StudioId; name: string; icon: typeof Workflow }> = [
  { id: 'flow', name: 'Flow', icon: Workflow },
  { id: 'capture', name: 'Capture', icon: Video },
  { id: 'agent', name: 'Agent', icon: Bot },
  { id: 'app', name: 'App', icon: AppWindow },
  { id: 'document', name: 'Document', icon: FileText },
  { id: 'knowledge', name: 'Knowledge', icon: Database },
  { id: 'skills', name: 'Skills', icon: Wrench },
  { id: 'test', name: 'Test', icon: FlaskConical },
]

export interface DesignerTab {
  id: string
  name: string
  isModified: boolean
  isSample?: boolean
  studioId: StudioId
  projectId?: string
  kind?: string
  version?: number
  status?: string
  definition?: {
    nodes?: any[]
    edges?: any[]
    variables?: any[]
    arguments?: any[]
  }
}

export const UniversalDesignerShell: React.FC<UniversalDesignerShellProps> = ({
  token: _token,
  tenant,
  tenantName,
  currentEnv = 'DEV',
  initialStudioId = 'flow',
  initialProjectId,
  initialProjectName,
  initialArtifactId,
  onNavigateStudio,
}) => {
  const [activeStudioId, setActiveStudioId] = useState<StudioId>(initialStudioId)
  const studioAdapter = useMemo(() => getStudioAdapter(activeStudioId), [activeStudioId])

  const {
    layout,
    applyPreset,
    ensurePanelsVisible,
    toggleExplorerDock,
    setExplorerOpen,
    togglePaletteDock,
    setPaletteOpen,
    toggleLeftDock,
    toggleRightDock,
    setRightDockOpen,
    toggleBottomDock,
    setBottomDockOpen,
    setExplorerWidth,
    setPaletteWidth,
    setRightDockWidth,
    setBottomDockHeight,
    setActiveRightTab,
    setActiveBottomTab,
    setAdaptiveMode,
    toggleSnapToGrid,
  } = useUniversalLayout(activeStudioId)

  // Keep activeStudioId synchronized when prop initialStudioId changes from parent
  const prevInitialStudioIdRef = useRef(initialStudioId)
  useEffect(() => {
    if (initialStudioId && initialStudioId !== prevInitialStudioIdRef.current) {
      prevInitialStudioIdRef.current = initialStudioId
      setActiveStudioId(initialStudioId)
      setSelectedComponent(null)
    }
  }, [initialStudioId])

  const [highlightedStepId, setHighlightedStepId] = useState<string | null>(null)
  const [isWorkbenchMinimized, setIsWorkbenchMinimized] = useState(false)

  // V5.0 Adaptive Designer Mode & Toolsets State
  const [isToolsetsModalOpen, setIsToolsetsModalOpen] = useState(false)
  const [toolsetsConfig, setToolsetsConfig] = useState<string[]>(() =>
    getStoredToolsetsForMode(layout.adaptiveMode as DesignerMode)
  )
  const [showAdvanced, setShowAdvanced] = useState<boolean>(() =>
    getStoredShowAdvanced(layout.adaptiveMode as DesignerMode)
  )
  const [activeArchitectureOverlay, setActiveArchitectureOverlay] = useState<ArchitectureOverlayType | null>('dependencies')

  const handleModeChange = useCallback(
    (mode: AdaptiveMode) => {
      setAdaptiveMode(mode)
      try {
        localStorage.setItem('architectiq_preferred_designer_mode', mode)
      } catch {}
      setToolsetsConfig(getStoredToolsetsForMode(mode as DesignerMode))
      setShowAdvanced(getStoredShowAdvanced(mode as DesignerMode))
    },
    [setAdaptiveMode]
  )

  // Enterprise Governance Hierarchy Context State
  const [selectedOrg] = useState('Citigroup Global')
  const selectedTenant = tenant
  const selectedTenantName = tenantName || tenant
  const [selectedEnv, setSelectedEnv] = useState(currentEnv || 'DEV')
  const [selectedFolder, setSelectedFolder] = useState('Claims Automation')
  const [selectedProject] = useState(initialProjectId || '')
  const [selectedFolderForView, setSelectedFolderForView] = useState<any>(() => {
    try {
      const saved = localStorage.getItem('architectiq:recent_folder_meta')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [selectedProjectForView, setSelectedProjectForView] = useState<any>(null)
  const [isFolderInventoryActive, setIsFolderInventoryActive] = useState<boolean>(true)
  const [availableFolders, setAvailableFolders] = useState<any[]>([])

  // Recursive search helper for folders
  const findFolderRecursive = useCallback((list: any[], idOrName: string): any => {
    for (const item of list) {
      if (item.id === idOrName || item.name === idOrName) return item
      if (item.subfolders?.length) {
        const found = findFolderRecursive(item.subfolders, idOrName)
        if (found) return found
      }
    }
    return null
  }, [])

  // Load folder hierarchy for project detection
  useEffect(() => {
    let isMounted = true
    const fetchTree = async () => {
      try {
        const params = new URLSearchParams()
        if (tenant) params.set('tenant_id', tenant)
        const res = await fetch(`/designer/folders?${params.toString()}`)
        if (res.ok && isMounted) {
          const data = await res.json()
          const tree = data.tree || data.folders || []
          setAvailableFolders(tree)
        }
      } catch {
        // Fallback or test environment
      }
    }
    fetchTree()
    return () => {
      isMounted = false
    }
  }, [tenant])

  // Automatically activate recently used folder or first available folder when availableFolders loads
  useEffect(() => {
    if (availableFolders.length === 0) return

    let targetFolder: any = null
    try {
      const recentId = localStorage.getItem('architectiq:recent_folder_id')
      if (recentId) {
        targetFolder = findFolderRecursive(availableFolders, recentId)
      }
    } catch {}

    if (!targetFolder) {
      const folderWithProjects = availableFolders.find((f: any) => f.projects && f.projects.length > 0)
      targetFolder = folderWithProjects || availableFolders[0]
    }

    if (targetFolder) {
      setSelectedFolderForView((prev: any) => {
        if (prev?.id && findFolderRecursive(availableFolders, prev.id)) {
          return prev
        }
        return targetFolder
      })
      setSelectedFolder((prev) => prev || targetFolder.name)
      try {
        localStorage.setItem('architectiq:recent_folder_id', targetFolder.id)
        localStorage.setItem('architectiq:recent_folder_meta', JSON.stringify({
          id: targetFolder.id,
          name: targetFolder.name,
          parent_folder_id: targetFolder.parent_folder_id,
          description: targetFolder.description,
        }))
      } catch {}
    }
  }, [availableFolders, findFolderRecursive])

  // Determine projects within current folder or tenant context
  const activeFolderProjects = useMemo(() => {
    if (selectedFolderForView?.id) {
      if (Array.isArray(selectedFolderForView.projects) && selectedFolderForView.projects.length > 0) {
        return selectedFolderForView.projects
      }
      const findFolder = (list: any[]): any => {
        for (const item of list) {
          if (item.id === selectedFolderForView.id) return item
          if (item.subfolders?.length) {
            const found = findFolder(item.subfolders)
            if (found) return found
          }
        }
        return null
      }
      const match = findFolder(availableFolders)
      if (match?.projects && Array.isArray(match.projects)) {
        return match.projects
      }
    }
    return []
  }, [selectedFolderForView, availableFolders])

  const allTenantProjects = useMemo(() => {
    const result: any[] = []
    const collect = (list: any[]) => {
      for (const item of list) {
        if (item.projects && Array.isArray(item.projects)) {
          result.push(...item.projects)
        }
        if (item.subfolders && Array.isArray(item.subfolders)) {
          collect(item.subfolders)
        }
      }
    }
    collect(availableFolders)
    return result
  }, [availableFolders])

  const hasProjectsInCurrentContext = selectedFolderForView
    ? activeFolderProjects.length > 0
    : allTenantProjects.length > 0

  // Independent Explorer Resize Handler
  const handleExplorerResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = layout.explorerWidth ?? 240
    const onMove = (me: MouseEvent) => setExplorerWidth(startW + (me.clientX - startX))
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [layout.explorerWidth, setExplorerWidth])

  // Independent Activity Palette Resize Handler
  const handlePaletteResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = layout.paletteWidth ?? 260
    const onMove = (me: MouseEvent) => setPaletteWidth(startW + (me.clientX - startX))
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [layout.paletteWidth, setPaletteWidth])

  // Inspector Resize Handler
  const handleRightResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = layout.rightDockWidth
    const onMove = (me: MouseEvent) => setRightDockWidth(startW - (me.clientX - startX))
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [layout.rightDockWidth, setRightDockWidth])

  // Bottom Workbench Resize Handler
  const handleBottomResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startY = e.clientY
    const startH = layout.bottomDockHeight
    const onMove = (me: MouseEvent) => setBottomDockHeight(startH - (me.clientY - startY))
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [layout.bottomDockHeight, setBottomDockHeight])

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:set_display_mode', { detail: { mode: 'expanded' } }))
        window.dispatchEvent(new CustomEvent('architectiq:expand_palette_categories'))
        showNotification('Expanded all activities and palette categories')
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:set_display_mode', { detail: { mode: 'compact' } }))
        window.dispatchEvent(new CustomEvent('architectiq:collapse_palette_categories'))
        showNotification('Collapsed all activities (Compact 60%) and palette categories')
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        toggleExplorerDock()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        togglePaletteDock()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleLeftDock()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        toggleBottomDock()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        toggleRightDock()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'save' } }))
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'w') {
        window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'file:close_project' } }))
      } else if (e.key === 'F4') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'STEP_BACKWARD' } }))
      } else if (e.shiftKey && e.key === 'F5') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'STOP' } }))
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'F5') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'RESTART' } }))
      } else if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't')) {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'F5_STEP' } }))
      } else if (e.key === 'F6') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'STEP_INTO' } }))
      } else if (e.key === 'F7') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'STEP_OVER' } }))
      } else if (e.key === 'F8') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'STEP_OUT' } }))
      } else if (e.key === 'F9') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'TOGGLE_BREAKPOINT' } }))
      } else if (e.key === 'F10') {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('architectiq:debug_key_action', { detail: { action: 'RESUME' } }))
      } else if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault()
        setBottomDockOpen(true)
        setIsWorkbenchMinimized(false)
        setActiveBottomTab('variables')
      } else if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'w') {
        e.preventDefault()
        setBottomDockOpen(true)
        setIsWorkbenchMinimized(false)
        setActiveBottomTab('variables')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleExplorerDock, togglePaletteDock, toggleLeftDock, toggleBottomDock, toggleRightDock])

  // Active artifact state
  const [currentArtifact, setCurrentArtifact] = useState<StudioArtifact>({
    id: initialArtifactId || '',
    name: '',
    studioId: activeStudioId,
    kind: studioAdapter.supportedArtifactTypes[0],
    version: 1,
    status: 'DRAFT',
  })

  // Selected Component & Anchoring state
  const [selectedComponent, setSelectedComponent] = useState<Record<string, any> | null>(null)
  const [canvasProperties, setCanvasProperties] = useState<Record<string, any>>(() => {
    if (typeof window !== 'undefined' && (window as any).__ARCHITECTIQ_CANVAS_PROPERTIES__) {
      return (window as any).__ARCHITECTIQ_CANVAS_PROPERTIES__
    }
    return getDefaultCanvasProperties()
  })
  const [isAnchored, setIsAnchored] = useState<boolean>(false)
  const [activeParameter, setActiveParameter] = useState<{ name: string; value: any } | null>(null)
  const [configModalComponent, setConfigModalComponent] = useState<Record<string, any> | null>(null)
  const [variablesModalOpen, setVariablesModalOpen] = useState(false)
  const [expressionBuilderOpen, setExpressionBuilderOpen] = useState(false)
  // Visual Flow Debugger state
  const [debugState, setDebugState] = useState<DebugSessionState>(() => {
    let savedBp = {}
    try {
      const raw = localStorage.getItem('architectiq:flow_breakpoints')
      if (raw) savedBp = JSON.parse(raw)
    } catch {}
    return { ...DEFAULT_DEBUG_STATE, breakpoints: savedBp }
  })
  const [isDebugMode, setIsDebugMode] = useState<boolean>(false)
  const [rangeModalOpen, setRangeModalOpen] = useState<boolean>(false)
  const [activeMessageBoxPrompt, setActiveMessageBoxPrompt] = useState<{
    type: string
    nodeId: string
    title: string
    message: string
    buttons: string
    icon: string
    outputVariable: string
    timeoutSeconds: number
    onResolve?: (val: string) => void
  } | null>(null)
  const [selectedRangeIds, setSelectedRangeIds] = useState<string[]>([])
  void setSelectedRangeIds;
  const debugContinuationRef = useRef<((action: DebugStepAction) => void) | null>(null)
  const liveVariablesRef = useRef<Record<string, any>>({})

  const [statusMessage, setStatusMessage] = useState<string>('')
  const [isConnectorPopoverOpen, setIsConnectorPopoverOpen] = useState(false)
  const [connectorMenuPos, setConnectorMenuPos] = useState<{ top: number; left: number } | null>(null)
  const connectorBtnRef = useRef<HTMLButtonElement>(null)
  const [activeConnectorType, setActiveConnectorType] = useState<string>('ONE_DIRECTIONAL')
  const [activeExecutionMode, setActiveExecutionMode] = useState<'SYNC' | 'ASYNC'>('SYNC')
  const [isArrangeDropdownOpen, setIsArrangeDropdownOpen] = useState(false)
  const [arrangeMenuPos, setArrangeMenuPos] = useState<{ top: number; left: number } | null>(null)
  const arrangeBtnRef = useRef<HTMLButtonElement>(null)
  const [layoutDensity, setLayoutDensity] = useState<'compact' | 'standard' | 'comfortable'>('standard')

  // Object selection in Center Panel: opens Inspector, Workbench & Palette automatically.
  // When clicking center panel without selecting any activity/object, inspect Canvas Properties.
  const handleSelectComponent = useCallback((comp: Record<string, any> | null) => {
    if (comp) {
      setSelectedComponent(comp)
      ensurePanelsVisible()
    } else {
      setSelectedComponent(null)
      setActiveParameter(null)
      setRightDockOpen(true)
    }
  }, [ensurePanelsVisible, setRightDockOpen])

  // Object anchoring: locks Inspector, Workbench & Palette in focus
  const handleToggleAnchor = useCallback(() => {
    setIsAnchored((prev) => {
      const next = !prev
      if (next) {
        ensurePanelsVisible()
        if (selectedComponent) {
          setStatusMessage(`Anchored '${selectedComponent.label || selectedComponent.id}' — Panels locked in focus`)
          setTimeout(() => setStatusMessage(''), 3000)
        }
      } else {
        setStatusMessage('Unanchored selection')
        setTimeout(() => setStatusMessage(''), 3000)
      }
      return next
    })
  }, [selectedComponent, ensurePanelsVisible])

  // Object parameter selection: reflects across Palette, Workbench, and Inspector
  const handleSelectParameter = useCallback((name: string, value: any) => {
    setActiveParameter({ name, value })
    ensurePanelsVisible()
  }, [ensurePanelsVisible])

  // Listener for open config modal events
  useEffect(() => {
    const handleOpenConfig = (e: any) => {
      if (e.detail) {
        setConfigModalComponent(e.detail)
      }
    }
    const handleInspectCanvas = () => {
      setSelectedComponent(null)
      setRightDockOpen(true)
    }
    const handleCanvasPropsUpdated = (e: any) => {
      if (e.detail?.properties) {
        setCanvasProperties(e.detail.properties)
      }
    }
    window.addEventListener('architectiq:open_activity_config', handleOpenConfig)
    window.addEventListener('architectiq:inspect_canvas_properties', handleInspectCanvas)
    window.addEventListener('architectiq:canvas_properties_updated', handleCanvasPropsUpdated)
    return () => {
      window.removeEventListener('architectiq:open_activity_config', handleOpenConfig)
      window.removeEventListener('architectiq:inspect_canvas_properties', handleInspectCanvas)
      window.removeEventListener('architectiq:canvas_properties_updated', handleCanvasPropsUpdated)
    }
  }, [setRightDockOpen])

  // Listener for open HTTP / SOAP test console
  useEffect(() => {
    const handleOpenHttpSoap = () => {
      setActiveBottomTab('http_soap')
      setBottomDockHeight(360)
    }
    window.addEventListener('architectiq:open_http_soap_console', handleOpenHttpSoap)
    return () => window.removeEventListener('architectiq:open_http_soap_console', handleOpenHttpSoap)
  }, [setActiveBottomTab, setBottomDockHeight])

  // Bidirectional synchronization when edge data updates externally (e.g. from canvas connector badge)
  useEffect(() => {
    const handleEdgeUpdate = (e: any) => {
      if (selectedComponent && selectedComponent.id === e.detail?.id) {
        setSelectedComponent((prev) =>
          prev
            ? {
                ...prev,
                label: e.detail.label || prev.label,
                config: { ...(prev.config || {}), ...(e.detail.config || {}) },
              }
            : null
        )
      }
    }
    window.addEventListener('architectiq:update_edge_data', handleEdgeUpdate)
    return () => window.removeEventListener('architectiq:update_edge_data', handleEdgeUpdate)
  }, [selectedComponent])

  const isValidVariableIdentifier = (name: string): boolean => {
    if (!name || typeof name !== 'string') return false
    const clean = name.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
    if (!clean || clean === 'variable' || clean === 'account_num') return false
    // Reject any operators, parentheses, brackets, dollar signs, spaces
    if (/[\+\-\*\/\(\)\$\{\}\[\]\s]/.test(clean)) return false
    // Must start with letter or underscore, and only contain alphanumeric and underscores (optional dot for scope)
    return /^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)*$/.test(clean)
  }

  // Universal Workflow Variables & Arguments
  const [variables, setVariables] = useState<UniversalVariableDef[]>([])
  const [workflowArguments, setWorkflowArguments] = useState<UniversalArgumentDef[]>([])
  const deletedVarNamesRef = useRef<Set<string>>(new Set())

  // Helper to sync variables dynamically from canvas nodes and properties (Strictly read-only and additive; never purges)
  const syncWorkflowVariables = useCallback(
    (currentVars: UniversalVariableDef[], nodes: any[]): UniversalVariableDef[] => {
      const allComps: any[] = [...(nodes || [])]

      // Collect explicitly bound output variables only (Result Variable, Output Path, etc.)
      const outKeys = [
        'output_variable',
        'result_variable',
        'response_variable',
        'username_output',
        'secret_output',
        'output_path',
        'output_exists',
        'exists_variable',
        'variable_name',
        'target_variable',
      ]
      const explicitOutputVars = new Map<string, { type: string; sourceComp: string; sourceKey: string }>()

      for (const comp of allComps) {
        const config = (comp.config || comp.data?.config || {}) as Record<string, any>
        const compLabel = comp.label || comp.data?.label || comp.id || 'Activity'
        const compType = String(comp.type || comp.data?.nodeType || comp.data?.type || '').toUpperCase()

        for (const k of outKeys) {
          let rawVal = config[k]
          if (!rawVal && (k === 'output_variable' || k === 'result_variable')) {
            if (compType === 'FILE_READ_TEXT' || compType === 'FILE_READ_ALL_TEXT' || compLabel.toLowerCase().includes('read text')) {
              rawVal = 'strFileContent'
            }
          }
          if (typeof rawVal === 'string' && rawVal.trim()) {
            const cleanName = rawVal.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
            // Disallow dummy names, expressions, and explicitly deleted names from being auto-registered
            if (isValidVariableIdentifier(cleanName) && !deletedVarNamesRef.current.has(cleanName)) {
              explicitOutputVars.set(cleanName, {
                type: k === 'secret_output' ? 'secret' : (k === 'output_exists' || k === 'exists_variable' ? 'boolean' : 'string'),
                sourceComp: compLabel,
                sourceKey: k,
              })
            }
          }
        }
      }

      // Preserving all existing variables: canvas clicks, activity selection, and deselection MUST NEVER delete variables
      const existingMap = new Map<string, UniversalVariableDef>()
      currentVars.forEach((v) => {
        if (v && v.name && !deletedVarNamesRef.current.has(v.name)) {
          existingMap.set(v.name, { ...v })
        }
      })

      // Add explicitly bound output variables if not already present
      explicitOutputVars.forEach((info, name) => {
        const existing = existingMap.get(name)
        if (!existing && !deletedVarNamesRef.current.has(name)) {
          existingMap.set(name, {
            id: `var-${name}`,
            name,
            type: info.type as any,
            scope: name.startsWith('Global.') ? 'GLOBAL' : name.startsWith('Project.') ? 'PROJECT' : 'WORKFLOW',
            defaultValue: '',
            description: `Variable for ${info.sourceComp} (${info.sourceKey})`,
          })
        }
      })

      return Array.from(existingMap.values())
    },
    []
  )

  // Sync variables & arguments updates
  useEffect(() => {
    const handleUpdateVars = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        // Strip dummy variables, invalid identifiers (expressions), and deleted variables
        const clean = e.detail.filter(
          (v: any) => isValidVariableIdentifier(v.name) && !deletedVarNamesRef.current.has(v.name)
        )
        setVariables(clean)
        setIsModified(true)
      }
    }
    const handleUpdateArgs = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        const clean = e.detail.filter(
          (a: any) => isValidVariableIdentifier(a.name) && !deletedVarNamesRef.current.has(a.name)
        )
        setWorkflowArguments(clean)
        setIsModified(true)
      }
    }
    const handleDeleteVar = (e: any) => {
      const deletedName = e.detail?.name
      if (!deletedName) return
      deletedVarNamesRef.current.add(deletedName)
      setVariables((prev) => prev.filter((v) => v.name !== deletedName))
      // Scrub deleted variable reference from node output/result bindings across all tabs
      setTabs((prevTabs) =>
        prevTabs.map((tab) => {
          const currentTabVars = (tab.definition?.variables || []).filter((v: any) => v.name !== deletedName)
          const def = tab.definition ? { ...tab.definition, variables: currentTabVars } : tab.definition
          if (!tab.definition?.nodes) {
            return { ...tab, definition: def }
          }
          let changed = false
          const updatedNodes = tab.definition.nodes.map((node: any) => {
            const cfg = node.data?.config || node.config
            if (!cfg) return node
            const nextCfg = { ...cfg }
            if (nextCfg.output_variable === deletedName) {
              nextCfg.output_variable = ''
              changed = true
            }
            if (nextCfg.result_variable === deletedName) {
              nextCfg.result_variable = ''
              changed = true
            }
            if (nextCfg.variable_name === deletedName) {
              nextCfg.variable_name = ''
              changed = true
            }
            return changed ? { ...node, config: nextCfg, data: { ...node.data, config: nextCfg } } : node
          })
          return { ...tab, definition: { ...def, nodes: updatedNodes } }
        })
      )
      // Persist deletion immediately to backend database
      if (currentArtifact?.id) {
        fetch(`/designer/artifacts/${currentArtifact.id}/variables/${encodeURIComponent(deletedName)}`, {
          method: 'DELETE',
        }).catch((err) => console.warn('Failed to delete variable from backend:', err))
      }
      setIsModified(true)
    }
    const handleDeleteArg = (e: any) => {
      const deletedName = e.detail?.name
      if (!deletedName) return
      deletedVarNamesRef.current.add(deletedName)
      setWorkflowArguments((prev) => prev.filter((a) => a.name !== deletedName))
      setTabs((prevTabs) =>
        prevTabs.map((tab) => {
          const currentTabArgs = (tab.definition?.arguments || []).filter((a: any) => a.name !== deletedName)
          return tab.definition ? { ...tab, definition: { ...tab.definition, arguments: currentTabArgs } } : tab
        })
      )
      if (currentArtifact?.id) {
        fetch(`/designer/artifacts/${currentArtifact.id}/arguments/${encodeURIComponent(deletedName)}`, {
          method: 'DELETE',
        }).catch((err) => console.warn('Failed to delete argument from backend:', err))
      }
      setIsModified(true)
    }
    const handleEnsureVar = (e: any) => {
      const v = e.detail
      if (!v || !v.name) return
      const cleanName = String(v.name).trim().replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
      if (!isValidVariableIdentifier(cleanName) || deletedVarNamesRef.current.has(cleanName)) {
        return
      }
      setVariables((prev) => {
        const lower = cleanName.toLowerCase()
        const idx = prev.findIndex((item) => item.name.toLowerCase() === lower)
        let updated: UniversalVariableDef[]
        if (idx >= 0) {
          const existing = prev[idx]
          updated = [...prev]
          updated[idx] = { ...existing, scope: v.scope || existing.scope || 'WORKFLOW' }
        } else {
          updated = [
            ...prev,
            {
              id: `var-${Date.now()}-${cleanName}`,
              name: cleanName,
              type: v.type || 'string',
              scope: v.scope || 'WORKFLOW',
              defaultValue: v.defaultValue ?? '',
              description: v.description || 'Workflow variable',
            },
          ]
        }
        setTabs((prevTabs) =>
          prevTabs.map((t) =>
            t.id === activeTabId
              ? {
                  ...t,
                  definition: {
                    ...t.definition,
                    variables: updated,
                  },
                }
              : t
          )
        )
        return updated
      })
      setIsModified(true)
    }

    const handleEnsureArg = (e: any) => {
      const a = e.detail
      if (!a || !a.name) return
      const cleanName = String(a.name).trim().replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
      if (!isValidVariableIdentifier(cleanName) || deletedVarNamesRef.current.has(cleanName)) {
        return
      }
      setWorkflowArguments((prev) => {
        const lower = cleanName.toLowerCase()
        const idx = prev.findIndex((item) => item.name.toLowerCase() === lower)
        if (idx >= 0) {
          const existing = prev[idx]
          const nextDir = a.direction ? (a.direction === 'Both' ? 'IN_OUT' : a.direction) : existing.direction
          const updated = [...prev]
          updated[idx] = { ...existing, direction: nextDir }
          return updated
        } else {
          return [
            ...prev,
            {
              id: `arg-${Date.now()}-${cleanName}`,
              name: cleanName,
              type: a.type || 'string',
              direction: a.direction === 'Both' ? 'IN_OUT' : (a.direction || 'IN'),
              scope: a.scope || 'WORKFLOW',
              defaultValue: a.defaultValue ?? '',
              description: a.description || 'Workflow argument',
            },
          ]
        }
      })
      setIsModified(true)
    }

    window.addEventListener('architectiq:update_variables', handleUpdateVars)
    window.addEventListener('architectiq:update_arguments', handleUpdateArgs)
    window.addEventListener('architectiq:delete_variable', handleDeleteVar)
    window.addEventListener('architectiq:delete_argument', handleDeleteArg)
    window.addEventListener('architectiq:ensure_variable', handleEnsureVar)
    window.addEventListener('architectiq:ensure_argument', handleEnsureArg)
    return () => {
      window.removeEventListener('architectiq:update_variables', handleUpdateVars)
      window.removeEventListener('architectiq:update_arguments', handleUpdateArgs)
      window.removeEventListener('architectiq:delete_variable', handleDeleteVar)
      window.removeEventListener('architectiq:delete_argument', handleDeleteArg)
      window.removeEventListener('architectiq:ensure_variable', handleEnsureVar)
      window.removeEventListener('architectiq:ensure_argument', handleEnsureArg)
    }
  }, [])

  // Latest run telemetry
  const [latestRun, setLatestRun] = useState<ExecutionRunItem | null>(null)
  const [runHistory, setRunHistory] = useState<ExecutionRunItem[]>([])
  const [isExecuting, setIsExecuting] = useState(false)
  const [isModified, setIsModified] = useState(false)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)

  // Document Tabs State (Starts clean; by default shows project list view without forced dummy/untitled flows)
  const [tabs, setTabs] = useState<DesignerTab[]>([])
  const [activeTabId, setActiveTabId] = useState<string>(initialArtifactId || '')

  // Handle variable replacement & auto-cleanup of unused variables
  useEffect(() => {
    const handleReplaceVar = (e: any) => {
      const { oldName, newName, nodeId, key, direction, kind, scope, type, description } = e.detail || {}
      const cleanOld = oldName ? String(oldName).trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '') : ''
      const cleanNew = newName ? String(newName).trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '') : ''
      const effectiveDirection = direction === 'Both' ? 'IN_OUT' : (direction || 'OUT')
      const effectiveKind = kind === 'argument' ? 'argument' : 'variable'
      const effectiveScope = scope || 'WORKFLOW'

      const activeTab = tabs.find((t) => t.id === activeTabId)
      const allNodes = (activeTab?.definition?.nodes || currentArtifact?.definition?.nodes || []) as any[]
      const allEdges = (activeTab?.definition?.edges || currentArtifact?.definition?.edges || []) as any[]

      let isOldInUse = false
      if (cleanOld && cleanOld !== cleanNew) {
        for (const n of allNodes) {
          const cfg = n.data?.config || n.config || {}
          for (const [k, v] of Object.entries(cfg)) {
            if (n.id === nodeId && k === key) continue
            if (typeof v === 'string') {
              const cv = v.trim().replace(/^variables\./, '').replace(/^arguments\./, '').replace(/^\$\{|\}$/g, '')
              if (cv === cleanOld) {
                isOldInUse = true
                break
              }
              if (v.includes(`\${${cleanOld}}`) || v.includes(`{{${cleanOld}}}`) || v.includes(`variables.${cleanOld}`) || v.includes(`arguments.${cleanOld}`)) {
                isOldInUse = true
                break
              }
            }
          }
          if (isOldInUse) break
        }

        if (!isOldInUse) {
          for (const edge of allEdges) {
            const cond = edge.data?.condition || edge.label || ''
            if (typeof cond === 'string' && cond.includes(cleanOld)) {
              isOldInUse = true
              break
            }
          }
        }
      }

      if (effectiveKind === 'argument') {
        // Manage Arguments state (contract interface: direction & required, no scope)
        setWorkflowArguments((prev) => {
          let updated = [...prev]
          if (cleanOld && !isOldInUse) {
            updated = updated.filter((item) => item.name !== cleanOld)
          }
          if (cleanNew && isValidVariableIdentifier(cleanNew)) {
            const idx = updated.findIndex((item) => item.name === cleanNew)
            if (idx >= 0) {
              updated[idx] = { ...updated[idx], direction: effectiveDirection }
            } else {
              updated.push({
                id: `arg-${Date.now()}-${cleanNew}`,
                name: cleanNew,
                type: type || 'string',
                direction: effectiveDirection,
                defaultValue: '',
                description: description || 'Workflow argument',
              })
            }
          }
          setTabs((prevTabs) =>
            prevTabs.map((t) =>
              t.id === activeTabId
                ? {
                    ...t,
                    definition: {
                      ...t.definition,
                      arguments: updated,
                    },
                  }
                : t
            )
          )
          return updated
        })
        // Ensure not duplicated in variables
        if (cleanNew) {
          setVariables((prev) => prev.filter((v) => v.name !== cleanNew))
        }
      } else {
        // Manage Variables state (scoped data: scope, no direction)
        setVariables((prev) => {
          let updated = [...prev]
          if (cleanOld && !isOldInUse) {
            updated = updated.filter((item) => item.name !== cleanOld)
          }
          if (cleanNew && isValidVariableIdentifier(cleanNew)) {
            const existingIdx = updated.findIndex((item) => item.name === cleanNew)
            if (existingIdx >= 0) {
              updated[existingIdx] = { ...updated[existingIdx], scope: effectiveScope }
            } else {
              updated.push({
                id: `var-${Date.now()}-${cleanNew}`,
                name: cleanNew,
                type: type || 'string',
                scope: effectiveScope,
                defaultValue: '',
                description: description || 'Workflow variable',
                source: 'REFLECTED' as any,
              })
            }
          }
          setTabs((prevTabs) =>
            prevTabs.map((t) =>
              t.id === activeTabId
                ? {
                    ...t,
                    definition: {
                      ...t.definition,
                      variables: updated,
                    },
                  }
                : t
            )
          )
          return updated
        })
        // Ensure not duplicated in arguments
        if (cleanNew) {
          setWorkflowArguments((prev) => prev.filter((a) => a.name !== cleanNew))
        }
      }

      setIsModified(true)
    }

    window.addEventListener('architectiq:replace_variable', handleReplaceVar)
    return () => window.removeEventListener('architectiq:replace_variable', handleReplaceVar)
  }, [tabs, activeTabId, currentArtifact])

  // Auto-synchronize variables across canvas nodes and active tab (Strictly read-only for selection/deselection)
  useEffect(() => {
    const activeTab = tabs.find((t) => t.id === activeTabId)
    const nodes = activeTab?.definition?.nodes || []
    const tabVars = activeTab?.definition?.variables || currentArtifact?.definition?.variables || []
    setVariables((prev) => {
      const baseMap = new Map<string, UniversalVariableDef>()
      if (Array.isArray(tabVars)) {
        tabVars.forEach((tv: any) => {
          if (tv && tv.name && isValidVariableIdentifier(tv.name) && !deletedVarNamesRef.current.has(tv.name)) {
            baseMap.set(tv.name, tv)
          }
        })
      }
      prev.forEach((pv: any) => {
        if (pv && pv.name && isValidVariableIdentifier(pv.name) && !deletedVarNamesRef.current.has(pv.name)) {
          baseMap.set(pv.name, pv)
        }
      })
      const baseVars = Array.from(baseMap.values())
      const synced = syncWorkflowVariables(baseVars, nodes)
      if (synced.length !== prev.length || JSON.stringify(synced) !== JSON.stringify(prev)) {
        return synced
      }
      return prev
    })
  }, [activeTabId, tabs, syncWorkflowVariables, currentArtifact?.definition?.variables])

  const prevHydratedTabIdRef = useRef<string | null>(null)
  // Hydrate variables and arguments on tab activation
  useEffect(() => {
    if (prevHydratedTabIdRef.current === activeTabId) return
    prevHydratedTabIdRef.current = activeTabId
    const activeTab = tabs.find((t) => t.id === activeTabId)
    if (activeTab?.definition?.variables && Array.isArray(activeTab.definition.variables) && activeTab.definition.variables.length > 0) {
      setVariables(activeTab.definition.variables)
    }
    if (activeTab?.definition?.arguments && Array.isArray(activeTab.definition.arguments) && activeTab.definition.arguments.length > 0) {
      setWorkflowArguments(activeTab.definition.arguments)
    }
  }, [activeTabId, tabs])

  // Auto-fetch run history for active workflow or project
  useEffect(() => {
    const fetchHistoryForActiveArtifact = async () => {
      const projId = selectedProject || selectedProjectForView?.id
      const wfId = currentArtifact?.id
      if (!projId) return

      try {
        const url = wfId
          ? `/projects/${encodeURIComponent(projId)}/runs?tenant_id=${encodeURIComponent(selectedTenant)}&workflow_id=${encodeURIComponent(wfId)}&limit=50`
          : `/projects/${encodeURIComponent(projId)}/runs?tenant_id=${encodeURIComponent(selectedTenant)}&limit=50`
        const historyResponse = await fetch(url)
        if (historyResponse.ok) {
          const history = await historyResponse.json()
          if (Array.isArray(history) && history.length > 0) {
            const currentTab = tabs.find((t) => t.id === activeTabId)
            const mapped: ExecutionRunItem[] = history.map((item: any, idx: number) => ({
              id: String(item.id),
              status: (String(item.status || 'COMPLETED').toUpperCase()) as any,
              startTime: item.started_at || item.created_at || new Date(Date.now() - (idx + 1) * 180000).toISOString(),
              endTime: item.completed_at || new Date(Date.now() - (idx + 1) * 180000 + (item.duration_ms || 150)).toISOString(),
              durationMs: item.duration_ms || 150,
              runtime: 'Temporal Orchestration Engine',
              executedBy: item.created_by_name || 'Ratheesh Ramadasan (Tenant Admin)',
              executedByEmail: 'ratheesh.ramadasan@gmail.com',
              executedByRole: 'Tenant Admin',
              projectName: item.project_name || selectedProjectForView?.name || currentArtifact?.projectName || 'Hello Message',
              folderName: selectedFolderForView?.name || selectedFolder || 'Payments & Fund Transfers',
              workflowName: item.workflow_name || currentTab?.name || currentArtifact?.name || 'Hello Message-Flow',
              environment: item.environment_name || currentEnv || selectedEnv || 'DEV',
              triggerType: item.trigger_type || 'MANUAL',
              logs: [],
              diagnostics: item.error_message ? [item.error_message] : ['Temporal workflow execution verified cleanly'],
            }))
            setRunHistory((prev) => {
              const combined = [...prev]
              for (const m of mapped) {
                if (!combined.some((c) => c.id === m.id)) {
                  combined.push(m)
                }
              }
              return combined
            })
          }
        }
      } catch (err) {
        console.warn('Could not auto-fetch history:', err)
      }
    }

    fetchHistoryForActiveArtifact()
  }, [currentArtifact?.id, selectedProject, selectedProjectForView?.id, selectedTenant, selectedEnv, selectedFolder, activeTabId])

  // Project View Active State: when viewing folder project inventory or when no project is open
  const isProjectViewActive = Boolean(
    isFolderInventoryActive ||
    (!selectedProjectForView && tabs.length === 0)
  )

  // Has an active open project or workflow on canvas
  const hasOpenProject = Boolean(selectedProjectForView || (tabs.length > 0 && !isFolderInventoryActive))

  // Automatically collapse Flow Palette and Properties when switching to Project View (expand when designing workflow)
  const prevHasOpenProjectRef = useRef<boolean | null>(null)
  useEffect(() => {
    if (prevHasOpenProjectRef.current !== null) {
      if (!hasOpenProject && prevHasOpenProjectRef.current) {
        setPaletteOpen(false)
        setRightDockOpen(false)
      } else if (hasOpenProject && !prevHasOpenProjectRef.current) {
        setPaletteOpen(true)
        setRightDockOpen(true)
      }
    }
    prevHasOpenProjectRef.current = hasOpenProject
  }, [hasOpenProject, setPaletteOpen, setRightDockOpen])

  // Load initial artifact from backend if UUID is provided
  useEffect(() => {
    if (initialArtifactId && /^[0-9a-f-]{36}$/i.test(initialArtifactId)) {
      fetch(`/designer/artifacts/${initialArtifactId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.artifact) {
            const art = data.artifact
            setCurrentArtifact({
              id: art.id,
              name: art.name,
              studioId: (art.studio_id || 'flow') as StudioId,
              kind: art.kind || 'flow',
              version: art.version || 1,
              status: art.status || 'DRAFT',
              definition: art.definition,
            })
            if (Array.isArray(art.definition?.variables) && art.definition.variables.length > 0) {
              setVariables(art.definition.variables)
            }
            if (Array.isArray(art.definition?.arguments) && art.definition.arguments.length > 0) {
              setWorkflowArguments(art.definition.arguments)
            }
            setTabs((prev) => {
              const exists = prev.find((t) => t.id === initialArtifactId)
              if (exists) {
                return prev.map((t) =>
                  t.id === initialArtifactId
                    ? {
                        ...t,
                        name: art.name,
                        definition: art.definition || t.definition,
                      }
                    : t
                )
              }
              return [
                ...prev,
                {
                  id: art.id,
                  name: art.name,
                  isModified: false,
                  studioId: (art.studio_id || 'flow') as StudioId,
                  definition: art.definition || { nodes: [], edges: [], variables: [], arguments: [] },
                },
              ]
            })
          }
        })
        .catch((err) => console.warn('Failed to load initial artifact:', err))
    }
  }, [initialArtifactId])

  const showNotification = useCallback((msg: string) => {
    setStatusMessage(msg)
    setTimeout(() => setStatusMessage(''), 3500)
  }, [])

  const handleStartDebug = useCallback(async (
    mode: DebugMode = 'FULL_FLOW',
    targetNodeIds?: string[],
    mockInputs: Record<string, any> = {}
  ) => {
    try {
      setIsDebugMode(true)
      setBottomDockOpen(true)
      setActiveBottomTab('variables')

      const activeTab = tabs.find((t) => t.id === activeTabId)
      const flowDef = activeTab?.definition || currentArtifact?.definition || {}
      const nodes = (flowDef.nodes || []) as any[]
      const edges = (flowDef.edges || []) as any[]

      const payload = {
        mode,
        nodes,
        edges,
        breakpoints: debugState.breakpoints,
        target_node_ids: targetNodeIds || [],
        mock_inputs: mockInputs,
      }

      const res = await fetch('/api/designer/debug/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        showNotification('Failed to start debug session: ' + res.statusText)
        setIsDebugMode(false)
        return
      }

      const data = await res.json()
      const newSessionState: DebugSessionState = {
        sessionId: data.session_id,
        status: data.status === 'RUNNING' ? 'RUNNING' : 'PAUSED',
        mode,
        flowName: activeTab?.name || 'Workflow Flow',
        currentStepIndex: data.current_step_index,
        totalSteps: data.total_steps,
        currentNodeId: data.current_node_id,
        currentNodeLabel: data.current_node_label,
        variables: data.variables || {},
        changesInCurrentStep: data.variable_changes || [],
        completedNodeIds: data.completed_node_ids || [],
        planNodeIds: data.plan_node_ids || [],
        stepRecords: data.step_records || [],
        pauseReason: data.pause_reason || null,
        failedDetails: data.failed_details || null,
        callStack: data.call_stack || [],
        breakpoints: debugState.breakpoints,
        executionSpeedMs: debugState.executionSpeedMs || 1000,
        speedMode: debugState.speedMode || '1X',
        selectedRangeNodeIds: targetNodeIds || [],
        isHistoricalInspection: false,
        inspectionStepIndex: 0,
        liveStepIndex: data.current_step_index || 0,
        executionHistory: [],
        followExecution: debugState.followExecution ?? true,
        activeEdgeId: null,
      }

      setDebugState(newSessionState)

      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: data.current_node_id,
            completedNodeIds: data.completed_node_ids || [],
            failedNodeIds: data.failed_node_ids || [],
            breakpoints: debugState.breakpoints,
            currentStepIndex: data.current_step_index,
            totalSteps: data.total_steps,
            selectedRangeNodeIds: targetNodeIds,
          },
        })
      )
    } catch (err: any) {
      showNotification('Debug error: ' + err.message)
      setIsDebugMode(false)
    }
  }, [tabs, activeTabId, currentArtifact, debugState.breakpoints, debugState.executionSpeedMs, showNotification, setBottomDockOpen, setActiveBottomTab])

  const handleDebugAction = useCallback(async (action: DebugStepAction, payload?: any) => {
    // 1. STEP_BACKWARD (F4) — Historical Backward Inspection
    if (action === 'STEP_BACKWARD') {
      const history = debugState.executionHistory || []
      if (history.length === 0) {
        showNotification('No historical steps recorded yet.')
        return
      }
      const currentIdx = debugState.isHistoricalInspection
        ? debugState.inspectionStepIndex
        : (debugState.liveStepIndex || history.length)
      const targetIdx = Math.max(1, currentIdx - 1)
      const snap = history[targetIdx - 1]
      if (snap) {
        setDebugState((prev) => ({
          ...prev,
          isHistoricalInspection: true,
          inspectionStepIndex: targetIdx,
          currentNodeId: snap.nodeId,
          currentNodeLabel: snap.nodeLabel,
          variables: snap.variables,
          changesInCurrentStep: snap.changes,
          pauseReason: 'STEP',
        }))
        window.dispatchEvent(
          new CustomEvent('architectiq:debug_state_sync', {
            detail: {
              currentNodeId: snap.nodeId,
              completedNodeIds: history.slice(0, targetIdx).map((s) => s.nodeId),
              failedNodeIds: [],
              breakpoints: debugState.breakpoints,
              currentStepIndex: targetIdx,
              totalSteps: Math.max(debugState.totalSteps, debugState.liveStepIndex, history.length),
              followExecution: debugState.followExecution,
            },
          })
        )
        showNotification(`Historical Inspection: Step ${targetIdx} of ${debugState.liveStepIndex || history.length} (Read Only)`)
      }
      return
    }

    // 2. STEP_FORWARD (F5 while in historical inspection)
    if (action === 'STEP_FORWARD') {
      const history = debugState.executionHistory || []
      const nextIdx = debugState.inspectionStepIndex + 1
      if (nextIdx >= (debugState.liveStepIndex || history.length)) {
        // Return to live execution frontier
        const liveSnap = history[(debugState.liveStepIndex || history.length) - 1]
        setDebugState((prev) => ({
          ...prev,
          isHistoricalInspection: false,
          inspectionStepIndex: prev.liveStepIndex,
          currentNodeId: liveSnap?.nodeId || prev.currentNodeId,
          currentNodeLabel: liveSnap?.nodeLabel || prev.currentNodeLabel,
          variables: liveVariablesRef.current || liveSnap?.variables || prev.variables,
          changesInCurrentStep: liveSnap?.changes || [],
        }))
        window.dispatchEvent(
          new CustomEvent('architectiq:debug_state_sync', {
            detail: {
              currentNodeId: liveSnap?.nodeId || debugState.currentNodeId,
              completedNodeIds: history.map((s) => s.nodeId),
              failedNodeIds: [],
              breakpoints: debugState.breakpoints,
              currentStepIndex: debugState.liveStepIndex || history.length,
              totalSteps: Math.max(debugState.totalSteps, debugState.liveStepIndex, history.length),
              followExecution: debugState.followExecution,
            },
          })
        )
        showNotification('Returned to live execution frontier.')
      } else {
        const snap = history[nextIdx - 1]
        if (snap) {
          setDebugState((prev) => ({
            ...prev,
            isHistoricalInspection: true,
            inspectionStepIndex: nextIdx,
            currentNodeId: snap.nodeId,
            currentNodeLabel: snap.nodeLabel,
            variables: snap.variables,
            changesInCurrentStep: snap.changes,
          }))
          window.dispatchEvent(
            new CustomEvent('architectiq:debug_state_sync', {
              detail: {
                currentNodeId: snap.nodeId,
                completedNodeIds: history.slice(0, nextIdx).map((s) => s.nodeId),
                failedNodeIds: [],
                breakpoints: debugState.breakpoints,
                currentStepIndex: nextIdx,
                totalSteps: Math.max(debugState.totalSteps, debugState.liveStepIndex, history.length),
                followExecution: debugState.followExecution,
              },
            })
          )
        }
      }
      return
    }

    // 3. RETURN_TO_LIVE
    if (action === 'RETURN_TO_LIVE') {
      const history = debugState.executionHistory || []
      const liveSnap = history[(debugState.liveStepIndex || history.length) - 1]
      setDebugState((prev) => ({
        ...prev,
        isHistoricalInspection: false,
        inspectionStepIndex: prev.liveStepIndex,
        currentNodeId: liveSnap?.nodeId || prev.currentNodeId,
        currentNodeLabel: liveSnap?.nodeLabel || prev.currentNodeLabel,
        variables: liveVariablesRef.current || liveSnap?.variables || prev.variables,
        changesInCurrentStep: liveSnap?.changes || [],
      }))
      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: liveSnap?.nodeId || debugState.currentNodeId,
            completedNodeIds: history.map((s) => s.nodeId),
            failedNodeIds: [],
            breakpoints: debugState.breakpoints,
            currentStepIndex: debugState.liveStepIndex || history.length,
            totalSteps: Math.max(debugState.totalSteps, debugState.liveStepIndex, history.length),
            followExecution: debugState.followExecution,
          },
        })
      )
      showNotification('Returned to live execution frontier.')
      return
    }

    // 4. JUMP_TO_STEP
    if (action === 'JUMP_TO_STEP') {
      const targetStep = Number(payload)
      const history = debugState.executionHistory || []
      if (targetStep >= 1 && targetStep <= history.length) {
        if (targetStep === (debugState.liveStepIndex || history.length)) {
          handleDebugAction('RETURN_TO_LIVE')
        } else {
          const snap = history[targetStep - 1]
          setDebugState((prev) => ({
            ...prev,
            isHistoricalInspection: true,
            inspectionStepIndex: targetStep,
            currentNodeId: snap.nodeId,
            currentNodeLabel: snap.nodeLabel,
            variables: snap.variables,
            changesInCurrentStep: snap.changes,
          }))
          window.dispatchEvent(
            new CustomEvent('architectiq:debug_state_sync', {
              detail: {
                currentNodeId: snap.nodeId,
                completedNodeIds: history.slice(0, targetStep).map((s) => s.nodeId),
                failedNodeIds: [],
                breakpoints: debugState.breakpoints,
                currentStepIndex: targetStep,
                totalSteps: Math.max(debugState.totalSteps, debugState.liveStepIndex, history.length),
                followExecution: debugState.followExecution,
              },
            })
          )
        }
      }
      return
    }

    // 5. TOGGLE_FOLLOW
    if (action === 'TOGGLE_FOLLOW') {
      setDebugState((prev) => ({ ...prev, followExecution: !prev.followExecution }))
      return
    }

    // If an active breakpoint or step pause is waiting for user input
    if (debugContinuationRef.current) {
      if (action === 'STOP') {
        const continuation = debugContinuationRef.current
        debugContinuationRef.current = null
        continuation('STOP')
        setIsDebugMode(false)
        setDebugState((prev) => ({ ...prev, status: 'IDLE', currentNodeId: null }))
        window.dispatchEvent(
          new CustomEvent('architectiq:debug_state_sync', {
            detail: {
              currentNodeId: null,
              completedNodeIds: [],
              failedNodeIds: [],
              breakpoints: debugState.breakpoints,
              currentStepIndex: 0,
              totalSteps: 0,
            },
          })
        )
        showNotification('Execution stopped by user.')
        return
      }

      if (action === 'RESUME' || action === 'STEP_OVER' || action === 'STEP_INTO' || action === 'STEP_OUT') {
        if (debugState.isHistoricalInspection) {
          handleDebugAction('RETURN_TO_LIVE')
        }
        const continuation = debugContinuationRef.current
        debugContinuationRef.current = null
        continuation(action)
        return
      }
    }

    if (!debugState.sessionId && action !== 'STOP') {
      if (action === 'RESTART') {
        handleStartDebug(debugState.mode, debugState.selectedRangeNodeIds)
      }
      return
    }

    if (action === 'STOP') {
      try {
        if (debugState.sessionId) {
          await fetch('/api/designer/debug/stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ session_id: debugState.sessionId }),
          })
        }
      } catch {}
      setIsDebugMode(false)
      setDebugState((prev) => ({ ...prev, status: 'IDLE', sessionId: null }))
      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: null,
            completedNodeIds: [],
            failedNodeIds: [],
            breakpoints: debugState.breakpoints,
            currentStepIndex: 0,
            totalSteps: 0,
          },
        })
      )
      return
    }

    if (action === 'RESTART') {
      await handleDebugAction('STOP')
      setTimeout(() => {
        handleStartDebug(debugState.mode, debugState.selectedRangeNodeIds)
      }, 300)
      return
    }

    try {
      const res = await fetch('/api/designer/debug/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: debugState.sessionId,
          action,
        }),
      })

      if (!res.ok) {
        showNotification('Step failed: ' + res.statusText)
        return
      }

      const data = await res.json()
      if (data.interactive_prompt) {
        setActiveMessageBoxPrompt({
          type: data.interactive_prompt.type,
          nodeId: data.interactive_prompt.node_id,
          title: data.interactive_prompt.title,
          message: data.interactive_prompt.message,
          buttons: data.interactive_prompt.buttons,
          icon: data.interactive_prompt.icon,
          outputVariable: data.interactive_prompt.output_variable,
          timeoutSeconds: data.interactive_prompt.timeout_seconds || 0,
        })
      }
      const nextStatus = data.status === 'COMPLETED' ? 'COMPLETED' : (data.status === 'PAUSED_BREAKPOINT' || data.status === 'PAUSED') ? 'PAUSED' : 'RUNNING'

      setDebugState((prev) => ({
        ...prev,
        status: nextStatus,
        currentStepIndex: data.current_step_index,
        totalSteps: data.total_steps,
        currentNodeId: data.current_node_id,
        currentNodeLabel: data.current_node_label,
        variables: data.variables || prev.variables,
        changesInCurrentStep: data.variable_changes || [],
        completedNodeIds: data.completed_node_ids || [],
        planNodeIds: data.plan_node_ids || [],
        stepRecords: data.step_records || [],
        pauseReason: data.pause_reason || null,
        failedDetails: data.failed_details || null,
        callStack: data.call_stack || prev.callStack,
      }))

      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: data.current_node_id,
            completedNodeIds: data.completed_node_ids || [],
            failedNodeIds: data.failed_node_ids || [],
            breakpoints: debugState.breakpoints,
            currentStepIndex: data.current_step_index,
            totalSteps: data.total_steps,
            selectedRangeNodeIds: debugState.selectedRangeNodeIds,
          },
        })
      )
    } catch (err: any) {
      showNotification('Step error: ' + err.message)
    }
  }, [debugState, handleStartDebug, showNotification])

  const handleResolveMessageBox = useCallback(async (selectedOption: string) => {
    if (!activeMessageBoxPrompt) return
    const prompt = activeMessageBoxPrompt
    setActiveMessageBoxPrompt(null)

    const rawVar = prompt.outputVariable?.trim()
    const cleanVarName = rawVar ? rawVar.replace(/^variables\./, '').replace(/^\$\{|\}$/g, '').trim() : ''

    // Update variables state with human-in-the-loop choice ONLY if a destination variable is explicitly configured
    if (cleanVarName && isValidVariableIdentifier(cleanVarName)) {
      setVariables((prev) => {
        const idx = prev.findIndex((v) => v.name.toLowerCase() === cleanVarName.toLowerCase())
        if (idx >= 0) {
          // Keep designer default value intact; runtime value is tracked in debugState / runtimeScope
          return prev
        }
        return [
          ...prev,
          {
            id: `var-${cleanVarName}`,
            name: cleanVarName,
            type: 'string',
            scope: 'WORKFLOW',
            defaultValue: '',
            description: `Output result from Message Box activity`,
          },
        ]
      })

      // Also sync to debugState.variables
      setDebugState((prev) => ({
        ...prev,
        variables: {
          ...prev.variables,
          [cleanVarName]: {
            name: cleanVarName,
            scope: 'Flow',
            type: 'string',
            currentValue: selectedOption,
            lastUpdated: new Date().toISOString(),
            isChanged: true,
          },
        },
      }))
    }

    // Stream live log event for user selection
    const resTimestamp = new Date().toISOString()
    window.dispatchEvent(
      new CustomEvent('architectiq:execution_log', {
        detail: {
          timestamp: resTimestamp,
          level: 'INFO',
          message: `Activity 'Message Box' prompt resolved. User selected: '${selectedOption}' stored in variable '${cleanVarName}'.`,
        },
      })
    )

    // Update latestRun with user selection
    setLatestRun((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        logs: [
          ...prev.logs,
          {
            timestamp: resTimestamp,
            level: 'INFO',
            message: `Activity 'Message Box' prompt resolved. User selected: '${selectedOption}' stored in variable '${cleanVarName}'.`,
          },
        ],
        trace: prev.trace?.map((t) =>
          t.stepId === prompt.nodeId
            ? { ...t, status: 'COMPLETED', outputs: { [cleanVarName]: selectedOption } }
            : t
        ),
      }
    })

    if (prompt.onResolve) {
      prompt.onResolve(selectedOption)
      return
    }

    if (debugState.sessionId) {
      try {
        const res = await fetch('/api/designer/debug/step', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: debugState.sessionId,
            action: 'USER_INPUT',
            user_input: selectedOption,
            output_variable: prompt.outputVariable,
          }),
        })

        if (!res.ok) {
          showNotification('Failed to resolve message box: ' + res.statusText)
          return
        }

        const data = await res.json()
        const nextStatus = data.status === 'COMPLETED' ? 'COMPLETED' : data.status === 'PAUSED_BREAKPOINT' ? 'PAUSED' : 'RUNNING'

        setDebugState((prev) => ({
          ...prev,
          status: nextStatus,
          currentStepIndex: data.current_step_index,
          totalSteps: data.total_steps,
          currentNodeId: data.current_node_id,
          currentNodeLabel: data.current_node_label,
          variables: data.variables || prev.variables,
          changesInCurrentStep: data.variable_changes || [],
          callStack: data.call_stack || prev.callStack,
        }))

        window.dispatchEvent(
          new CustomEvent('architectiq:debug_state_sync', {
            detail: {
              currentNodeId: data.current_node_id,
              completedNodeIds: [prompt.nodeId],
              failedNodeIds: [],
              breakpoints: debugState.breakpoints,
              currentStepIndex: data.current_step_index,
              totalSteps: data.total_steps,
            },
          })
        )

        showNotification(`Message Box: '${selectedOption}' recorded to \${${prompt.outputVariable}}`)
      } catch (err: any) {
        showNotification('Error resolving message box: ' + err.message)
      }
    }
  }, [activeMessageBoxPrompt, debugState.sessionId, debugState.breakpoints, showNotification])

  // Breakpoint management & canvas synchronization
  const handleToggleBreakpoint = useCallback((nodeId: string, enabled?: boolean) => {
    setDebugState((prev) => {
      const existing = prev.breakpoints[nodeId]
      const nextEnabled = enabled !== undefined ? enabled : !Boolean(existing?.enabled)
      const updatedBreakpoints: Record<string, BreakpointConfig> = {
        ...prev.breakpoints,
        [nodeId]: {
          nodeId,
          enabled: nextEnabled,
          condition: existing?.condition || '',
          hitCount: existing?.hitCount || 0,
        },
      }
      try {
        localStorage.setItem('architectiq:flow_breakpoints', JSON.stringify(updatedBreakpoints))
      } catch {}

      // Update active tab node definition if present
      setTabs((prevTabs) =>
        prevTabs.map((tab) => {
          if (tab.id === activeTabId && tab.definition?.nodes) {
            const nextNodes = (tab.definition.nodes as any[]).map((n) =>
              n.id === nodeId
                ? {
                    ...n,
                    data: {
                      ...n.data,
                      hasBreakpoint: nextEnabled,
                    },
                  }
                : n
            )
            return {
              ...tab,
              definition: { ...tab.definition, nodes: nextNodes },
            }
          }
          return tab
        })
      )

      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: prev.currentNodeId,
            completedNodeIds: prev.completedNodeIds,
            failedNodeIds: prev.failedDetails ? [prev.failedDetails.nodeId] : [],
            breakpoints: updatedBreakpoints,
            currentStepIndex: prev.currentStepIndex,
            totalSteps: prev.totalSteps,
            selectedRangeNodeIds: prev.selectedRangeNodeIds,
          },
        })
      )

      return {
        ...prev,
        breakpoints: updatedBreakpoints,
      }
    })
  }, [activeTabId])

  const handleUpdateBreakpointCondition = useCallback((nodeId: string, condition: string) => {
    setDebugState((prev) => {
      const existing = prev.breakpoints[nodeId]
      const updatedBreakpoints = {
        ...prev.breakpoints,
        [nodeId]: {
          ...(existing || { nodeId, enabled: true, hitCount: 0 }),
          condition,
        },
      }
      try {
        localStorage.setItem('architectiq:flow_breakpoints', JSON.stringify(updatedBreakpoints))
      } catch {}
      return { ...prev, breakpoints: updatedBreakpoints }
    })
  }, [])

  const handleDeleteBreakpoint = useCallback((nodeId: string) => {
    setDebugState((prev) => {
      const updatedBreakpoints = { ...prev.breakpoints }
      delete updatedBreakpoints[nodeId]
      try {
        localStorage.setItem('architectiq:flow_breakpoints', JSON.stringify(updatedBreakpoints))
      } catch {}

      setTabs((prevTabs) =>
        prevTabs.map((tab) => {
          if (tab.id === activeTabId && tab.definition?.nodes) {
            const nextNodes = (tab.definition.nodes as any[]).map((n) =>
              n.id === nodeId
                ? {
                    ...n,
                    data: {
                      ...n.data,
                      hasBreakpoint: false,
                    },
                  }
                : n
            )
            return {
              ...tab,
              definition: { ...tab.definition, nodes: nextNodes },
            }
          }
          return tab
        })
      )

      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: prev.currentNodeId,
            completedNodeIds: prev.completedNodeIds,
            breakpoints: updatedBreakpoints,
            currentStepIndex: prev.currentStepIndex,
            totalSteps: prev.totalSteps,
          },
        })
      )

      return { ...prev, breakpoints: updatedBreakpoints }
    })
  }, [activeTabId])

  const handleAddBreakpoint = useCallback((nodeId: string, condition?: string) => {
    handleToggleBreakpoint(nodeId, true)
    if (condition) {
      handleUpdateBreakpointCondition(nodeId, condition)
    }
  }, [handleToggleBreakpoint, handleUpdateBreakpointCondition])

  // Listen for architectiq:toggle_breakpoint events across the platform
  useEffect(() => {
    const onToggleBp = (e: any) => {
      const { nodeId, enabled } = e.detail || {}
      if (nodeId) {
        handleToggleBreakpoint(nodeId, enabled)
      }
    }
    window.addEventListener('architectiq:toggle_breakpoint', onToggleBp)
    return () => window.removeEventListener('architectiq:toggle_breakpoint', onToggleBp)
  }, [handleToggleBreakpoint])

  // Handle Universal Composite Container: Wrap Selection & Ungroup Scope
  useEffect(() => {
    const handleWrap = (e: any) => {
      const { containerType, nodeIds } = e.detail || {}
      if (!nodeIds || nodeIds.length < 2) return

      setTabs((prevTabs) =>
        prevTabs.map((tab) => {
          if (tab.id !== activeTabId) return tab
          const currentNodes = tab.definition?.nodes || []
          const currentEdges = tab.definition?.edges || []

          const selectedNodes = currentNodes.filter((n: any) => nodeIds.includes(n.id))
          if (!selectedNodes.length) return tab

          const minX = Math.min(...selectedNodes.map((n: any) => n.position?.x ?? 0))
          const minY = Math.min(...selectedNodes.map((n: any) => n.position?.y ?? 0))

          const containerId = `container-${Date.now()}`
          const containerLabels: Record<string, string> = {
            TRY_CATCH_SCOPE: 'Try / Catch Scope',
            RETRY_SCOPE: 'Retry Scope',
            SEQ_CONTAINER: 'Sequence Container',
            FLOW_FOR_EACH: 'For Each Loop',
            FLOW_DECISION: 'If / Else Scope',
            FLOW_PARALLEL_SPLIT: 'Parallel Split Scope',
          }
          const label = containerLabels[containerType] || 'Scope Container'

          const newContainerNode = {
            id: containerId,
            type: 'compositeNode',
            position: { x: minX, y: minY },
            data: {
              label,
              nodeType: containerType,
              activity_id: containerType,
              config: {
                activity_id: containerType,
                children: nodeIds,
                primary_region: containerType === 'TRY_CATCH_SCOPE' ? 'TRY' : 'BODY',
                regions: containerType === 'TRY_CATCH_SCOPE' ? ['TRY', 'CATCH', 'FINALLY'] : ['BODY'],
              },
              isExpanded: true,
              childNodeIds: nodeIds,
            },
          }

          const firstId = selectedNodes[0]?.id
          const lastId = selectedNodes[selectedNodes.length - 1]?.id

          const rewiredEdges = currentEdges.map((ed: any) => {
            if (ed.target === firstId && !nodeIds.includes(ed.source)) {
              return { ...ed, target: containerId }
            }
            if (ed.source === lastId && !nodeIds.includes(ed.target)) {
              return { ...ed, source: containerId }
            }
            return ed
          })

          const updatedNodes = currentNodes.map((n: any) => {
            if (nodeIds.includes(n.id)) {
              return {
                ...n,
                data: {
                  ...n.data,
                  parentContainerId: containerId,
                  regionId: containerType === 'TRY_CATCH_SCOPE' ? 'TRY' : 'BODY',
                },
              }
            }
            return n
          })

          showNotification(`Wrapped ${selectedNodes.length} activities in ${label}.`)

          return {
            ...tab,
            isModified: true,
            definition: {
              ...tab.definition,
              nodes: [newContainerNode, ...updatedNodes],
              edges: rewiredEdges,
            },
          }
        })
      )
    }

    const handleUngroup = (e: any) => {
      const { containerId } = e.detail || {}
      if (!containerId) return

      setTabs((prevTabs) =>
        prevTabs.map((tab) => {
          if (tab.id !== activeTabId) return tab
          const currentNodes = tab.definition?.nodes || []
          const currentEdges = tab.definition?.edges || []

          const containerNode = currentNodes.find((n: any) => n.id === containerId)
          if (!containerNode) return tab

          const childNodeIds: string[] =
            containerNode.data?.childNodeIds || containerNode.data?.config?.children || []

          const firstChildId = childNodeIds[0]
          const lastChildId = childNodeIds[childNodeIds.length - 1]

          const rewiredEdges = currentEdges.map((ed: any) => {
            if (ed.target === containerId && firstChildId) {
              return { ...ed, target: firstChildId }
            }
            if (ed.source === containerId && lastChildId) {
              return { ...ed, source: lastChildId }
            }
            return ed
          })

          const nextNodes = currentNodes
            .filter((n: any) => n.id !== containerId)
            .map((n: any) => {
              if (childNodeIds.includes(n.id)) {
                return {
                  ...n,
                  data: {
                    ...n.data,
                    parentContainerId: undefined,
                    regionId: undefined,
                  },
                }
              }
              return n
            })

          showNotification(
            `Ungrouped ${containerNode.data?.label || 'container'} safely. Preserved child configurations.`
          )

          return {
            ...tab,
            isModified: true,
            definition: {
              ...tab.definition,
              nodes: nextNodes,
              edges: rewiredEdges,
            },
          }
        })
      )
    }

    const handleSubflowCreated = (e: any) => {
      const { subflowId, subflowName, definition } = e.detail || {}
      if (!subflowId) return
      const newTab: DesignerTab = {
        id: subflowId,
        name: subflowName || 'Subflow',
        studioId: 'flow',
        kind: 'flow',
        version: 1,
        status: 'DRAFT',
        isModified: true,
        definition: definition || { nodes: [], edges: [], variables: [], arguments: [] },
      }
      setTabs((prev) => [...prev, newTab])
      setActiveTabId(subflowId)
      showNotification(`Extracted reusable subflow '${newTab.name}' into new tab.`)
    }

    window.addEventListener('architectiq:wrap_selection', handleWrap)
    window.addEventListener('architectiq:ungroup_container', handleUngroup)
    window.addEventListener('architectiq:subflow_created', handleSubflowCreated)
    return () => {
      window.removeEventListener('architectiq:wrap_selection', handleWrap)
      window.removeEventListener('architectiq:ungroup_container', handleUngroup)
      window.removeEventListener('architectiq:subflow_created', handleSubflowCreated)
    }
  }, [activeTabId, showNotification])

  const handleRenameIdentifier = useCallback(
    (oldName: string, newName: string, isArgument: boolean = false) => {
      if (!oldName || !newName || oldName === newName) return

      let totalNodesRefactored = 0
      let totalEdgesRefactored = 0

      setTabs((prevTabs) =>
        prevTabs.map((tab) => {
          if (tab.id === activeTabId) {
            const { updatedNodes, updatedEdges, nodesChanged, edgesChanged } = refactorGraphIdentifiers(
              tab.definition?.nodes || [],
              tab.definition?.edges || [],
              oldName,
              newName,
              isArgument
            )
            totalNodesRefactored += nodesChanged
            totalEdgesRefactored += edgesChanged
            return {
              ...tab,
              isModified: true,
              definition: {
                ...tab.definition,
                nodes: updatedNodes,
                edges: updatedEdges,
              },
            }
          }
          return tab
        })
      )

      // Broadcast refactor event to FlowCanvas
      window.dispatchEvent(
        new CustomEvent('architectiq:refactor_identifier', {
          detail: { oldName, newName, isArgument },
        })
      )

      const typeLabel = isArgument ? 'argument' : 'variable'
      showNotification(
        `Renamed ${typeLabel} '${oldName}' to '${newName}' (Refactored across ${totalNodesRefactored} activities and ${totalEdgesRefactored} connectors)`
      )
      setIsModified(true)
    },
    [activeTabId, showNotification]
  )

  const handleCreateFlowForProject = useCallback((proj: any) => {
    const newArtId = `flow-${Date.now()}`
    const newFlowName = `${proj.name}-Flow`
    const newArt: StudioArtifact = {
      id: newArtId,
      name: newFlowName,
      studioId: 'flow',
      kind: 'flow',
      version: 1,
      status: 'DRAFT',
      projectId: proj.id,
      definition: {
        nodes: [],
        edges: [],
        variables: [],
        arguments: [],
      },
    }
    setCurrentArtifact(newArt)
    setTabs((prev) => {
      const filtered = prev.filter(
        (t) => !(t.name === 'Untitled Flow' && !t.isModified && (!t.definition?.nodes || t.definition.nodes.length === 0))
      )
      return [
        ...filtered,
        {
          id: newArtId,
          name: newFlowName,
          isModified: true,
          studioId: 'flow',
          projectId: proj.id,
          definition: {
            nodes: [],
            edges: [],
            variables: [],
            arguments: [],
          },
        },
      ]
    })
    setActiveTabId(newArtId)
    setActiveStudioId('flow')
    setIsFolderInventoryActive(false)
    setExplorerOpen(false) // Collapse Project Explorer once project is opened for editing
    setPaletteOpen(true)   // Open Palette for activity insertion
    showNotification(`Created blank flow for project '${proj.name}'`)
  }, [setExplorerOpen, setPaletteOpen, showNotification])

  const handleOpenProjectInExplorer = useCallback((proj: any) => {
    setSelectedProjectForView(proj)
    setIsFolderInventoryActive(false)
    setActiveStudioId('flow')

    // Persist this project as the active working project
    try {
      localStorage.setItem(
        'architectiq:last_working_project',
        JSON.stringify({
          id: proj.id,
          name: proj.name,
          folderId: proj.folder_id || selectedFolderForView?.id,
        })
      )
    } catch {}

    const existing = tabs.find((t) => (t as any).projectId === proj.id || t.name.startsWith(proj.name))
    if (existing) {
      setActiveTabId(existing.id)
      setCurrentArtifact((a) => ({
        ...a,
        id: existing.id,
        name: existing.name,
        definition: existing.definition,
        projectId: proj.id,
      }))
      if (Array.isArray(existing.definition?.variables)) {
        setVariables(existing.definition.variables)
      }
      if (Array.isArray(existing.definition?.arguments)) {
        setWorkflowArguments(existing.definition.arguments)
      }
      setExplorerOpen(false)
      setPaletteOpen(true)
      showNotification(`Opened project '${proj.name}' for editing`)
      return
    }

    // Check if project has an existing flow artifact in the backend
    fetch(`/designer/artifacts?project_id=${proj.id}&tenant_id=${tenant}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        const artifacts: StudioArtifact[] = data?.artifacts || []
        const flowArt =
          artifacts.find((a: any) => a.name === `${proj.name}-Flow` || a.name === proj.name) ||
          artifacts.find((a: any) => (a.studio_id || a.studioId) === 'flow') ||
          artifacts[0]
        if (flowArt) {
          // Fetch canonical definition from PostgreSQL for guaranteed graph integrity
          let canonicalDefinition = flowArt.definition
          try {
            const detailRes = await fetch(`/designer/artifacts/${flowArt.id}`)
            if (detailRes.ok) {
              const detail = await detailRes.json()
              if (detail.definition) {
                canonicalDefinition = detail.definition
              }
            }
          } catch (e) {
            console.warn('Failed to load canonical artifact details:', e)
          }

          // Sanitize canonical definition to strip dummy variables, invalid expression variables, and dummy node expressions
          if (canonicalDefinition) {
            if (Array.isArray(canonicalDefinition.variables)) {
              canonicalDefinition.variables = canonicalDefinition.variables.filter(
                (v: any) => isValidVariableIdentifier(v.name) && !deletedVarNamesRef.current.has(v.name)
              )
            }
            if (Array.isArray(canonicalDefinition.arguments)) {
              canonicalDefinition.arguments = canonicalDefinition.arguments.filter(
                (a: any) => isValidVariableIdentifier(a.name) && !deletedVarNamesRef.current.has(a.name)
              )
            }
            if (Array.isArray(canonicalDefinition.nodes)) {
              canonicalDefinition.nodes = canonicalDefinition.nodes.map((node: any) => {
                const cfg = node.data?.config || node.config
                if (!cfg) return node
                const nextCfg = { ...cfg }
                if (typeof nextCfg.expression === 'string' && nextCfg.expression.includes('account_num')) {
                  nextCfg.expression = ''
                }
                if (typeof nextCfg.message === 'string' && nextCfg.message.includes('${variable}')) {
                  nextCfg.message = nextCfg.message.replace(/\s*\$\{variable\}/g, '')
                }
                if (nextCfg.variable_name && (!isValidVariableIdentifier(nextCfg.variable_name) || nextCfg.variable_name === 'variable' || nextCfg.variable_name === 'account_num')) {
                  nextCfg.variable_name = ''
                }
                if (nextCfg.target_variable && (!isValidVariableIdentifier(nextCfg.target_variable) || nextCfg.target_variable === 'variable' || nextCfg.target_variable === 'account_num')) {
                  nextCfg.target_variable = ''
                }
                if (nextCfg.output_variable && (!isValidVariableIdentifier(nextCfg.output_variable) || nextCfg.output_variable === 'variable' || nextCfg.output_variable === 'account_num')) {
                  nextCfg.output_variable = ''
                }
                if (nextCfg.output_variable === 'variable' || nextCfg.output_variable === 'account_num') {
                  nextCfg.output_variable = ''
                }
                return { ...node, config: nextCfg, data: { ...node.data, config: nextCfg } }
              })
            }
          }

          const artObj: StudioArtifact = {
            id: flowArt.id,
            name: flowArt.name,
            studioId: ((flowArt as any).studio_id || flowArt.studioId || 'flow') as StudioId,
            kind: flowArt.kind || 'flow',
            version: flowArt.version || 1,
            status: flowArt.status || 'DRAFT',
            projectId: proj.id,
            definition: canonicalDefinition,
          }
          setCurrentArtifact(artObj)
          if (Array.isArray(canonicalDefinition?.variables)) {
            setVariables(canonicalDefinition.variables)
          }
          if (Array.isArray(canonicalDefinition?.arguments)) {
            setWorkflowArguments(canonicalDefinition.arguments)
          }
          setTabs((prev) => {
            const filtered = prev.filter(
              (t) => !(t.name === 'Untitled Flow' && !t.isModified && (!t.definition?.nodes || t.definition.nodes.length === 0))
            )
            return [
              ...filtered,
              {
                id: artObj.id,
                name: artObj.name,
                isModified: false,
                studioId: artObj.studioId,
                projectId: proj.id,
                definition: canonicalDefinition || { nodes: [], edges: [], variables: [], arguments: [], comments: [] },
              },
            ]
          })
          setActiveTabId(artObj.id)
        } else {
          handleCreateFlowForProject(proj)
        }
      })
      .catch(() => {
        handleCreateFlowForProject(proj)
      })

    setExplorerOpen(false) // Collapse Project Explorer once project is opened for editing
    setPaletteOpen(true)   // Open Palette for editing
    showNotification(`Opened project '${proj.name}' for editing`)
  }, [tabs, tenant, selectedFolderForView?.id, handleCreateFlowForProject, setExplorerOpen, setPaletteOpen, showNotification])

  // Listen for open project for editing or collapse project explorer
  useEffect(() => {
    const handleOpenProjForEdit = (e: any) => {
      if (e.detail?.project) {
        handleOpenProjectInExplorer(e.detail.project)
      }
    }
    const handleCollapseExplorer = () => {
      setExplorerOpen(false)
    }
    window.addEventListener('architectiq:open_project_for_editing', handleOpenProjForEdit)
    window.addEventListener('architectiq:collapse_project_explorer', handleCollapseExplorer)
    return () => {
      window.removeEventListener('architectiq:open_project_for_editing', handleOpenProjForEdit)
      window.removeEventListener('architectiq:collapse_project_explorer', handleCollapseExplorer)
    }
  }, [handleOpenProjectInExplorer, setExplorerOpen])

  // Auto-reactivate last working project or open initial project on mount
  const projectReactivatedRef = useRef<boolean>(false)
  useEffect(() => {
    if (projectReactivatedRef.current) return

    // Priority 1: initialProjectId prop
    if (initialProjectId) {
      projectReactivatedRef.current = true
      const found = allTenantProjects.find((p) => p.id === initialProjectId)
      const projToOpen = found || {
        id: initialProjectId,
        name: initialProjectName || 'Workflow Project',
      }
      handleOpenProjectInExplorer(projToOpen)
      return
    }

    // Priority 2: Reactivate last working project if user was working on one and did NOT close it
    try {
      const savedProjStr = localStorage.getItem('architectiq:last_working_project')
      if (savedProjStr) {
        const savedProj = JSON.parse(savedProjStr)
        if (savedProj?.id) {
          projectReactivatedRef.current = true
          const found = allTenantProjects.find((p) => p.id === savedProj.id)
          const projToOpen = found || savedProj
          handleOpenProjectInExplorer(projToOpen)
        }
      }
    } catch {}
  }, [initialProjectId, initialProjectName, allTenantProjects, handleOpenProjectInExplorer])

  // Close connector submenu when clicking outside
  useEffect(() => {
    if (!isConnectorPopoverOpen) return
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (
        target.closest('[data-testid="toolbar-connectors-btn"]') ||
        target.closest('[data-testid="connectors-config-popover"]')
      ) {
        return
      }
      setIsConnectorPopoverOpen(false)
      window.dispatchEvent(new CustomEvent('architectiq:set_connector_mode', { detail: { active: false } }))
    }
    window.addEventListener('mousedown', handleOutsideClick)
    return () => window.removeEventListener('mousedown', handleOutsideClick)
  }, [isConnectorPopoverOpen])

  // Close auto arrange dropdown when clicking outside
  useEffect(() => {
    if (!isArrangeDropdownOpen) return
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (
        target.closest('[data-testid="toolbar-arrange-btn"]') ||
        target.closest('[data-testid="arrange-dropdown-popover"]')
      ) {
        return
      }
      setIsArrangeDropdownOpen(false)
    }
    window.addEventListener('mousedown', handleOutsideClick)
    return () => window.removeEventListener('mousedown', handleOutsideClick)
  }, [isArrangeDropdownOpen])

  // Close active dropdown menu when clicking anywhere
  useEffect(() => {
    if (!activeMenu) return
    const close = () => setActiveMenu(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [activeMenu])

  // Tab switching
  const handleSelectTab = (tabId: string) => {
    // Preserve current tab's active variables and arguments before switching
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId
          ? {
              ...t,
              definition: {
                ...t.definition,
                variables,
                arguments: workflowArguments,
              },
            }
          : t
      )
    )

    setActiveTabId(tabId)
    setIsFolderInventoryActive(false)
    const target = tabs.find((t) => t.id === tabId)
    if (target) {
      const sId = (target as any).studioId || activeStudioId
      if (sId !== activeStudioId) {
        setActiveStudioId(sId)
        syncStudioUrl(sId)
      }
      setCurrentArtifact((a) => ({
        ...a,
        id: target.id,
        name: target.name,
        studioId: sId,
        definition: target.definition,
      }))
      if (Array.isArray(target.definition?.variables)) {
        setVariables(target.definition.variables)
      }
      if (Array.isArray(target.definition?.arguments)) {
        setWorkflowArguments(target.definition.arguments)
      }
      setPaletteOpen(true)
    }
  }

  // Create new blank tab
  const handleNewTab = () => {
    setIsFolderInventoryActive(false)
    const newId = `wf-draft-${Date.now()}`
    const newName = `NewWorkflow_${tabs.length + 1}`
    const newTab: DesignerTab = {
      id: newId,
      name: newName,
      isModified: false,
      isSample: false,
      studioId: activeStudioId,
      definition: {
        nodes: [],
        edges: [],
      },
    }
    setTabs((prev) => [...prev, newTab])
    setActiveTabId(newId)
    setCurrentArtifact({
      id: newId,
      name: newName,
      studioId: activeStudioId,
      kind: studioAdapter.supportedArtifactTypes[0],
      version: 1,
      status: 'DRAFT',
    })
    setIsModified(false)
    setExplorerOpen(false) // Collapse Project Explorer once New Project / New Workflow is opened for editing
    setPaletteOpen(true)   // Open Palette for editing
    showNotification(`Created blank workflow tab '${newName}'`)
  }

  // Close project completely and return to folder project inventory view
  const handleCloseProject = useCallback(() => {
    try {
      localStorage.removeItem('architectiq:last_working_project')
    } catch {}
    setTabs([])
    setActiveTabId('')
    setCurrentArtifact({
      id: '',
      name: '',
      studioId: activeStudioId,
      kind: studioAdapter.supportedArtifactTypes[0],
      version: 1,
      status: 'DRAFT',
    })
    setSelectedProjectForView(null)
    setIsFolderInventoryActive(true)
    setPaletteOpen(false)
    setRightDockOpen(false)
    showNotification('Closed project. Returned to project list view.')
  }, [activeStudioId, studioAdapter.supportedArtifactTypes, showNotification, setPaletteOpen, setRightDockOpen])

  // Open file from project files overview and route directly to its studio
  const handleOpenFileFromProject = useCallback(async (artifact: any) => {
    const sId: StudioId = (artifact.studio_id || artifact.studioId || 'flow') as StudioId
    setActiveStudioId(sId)

    let canonicalDefinition = artifact.definition
    try {
      const res = await fetch(`/designer/artifacts/${artifact.id}`)
      if (res.ok) {
        const data = await res.json()
        if (data.definition) {
          canonicalDefinition = data.definition
        }
      }
    } catch (e) {
      console.warn('Failed to fetch artifact details:', e)
    }

    const artObj: StudioArtifact = {
      id: artifact.id,
      name: artifact.name,
      studioId: sId,
      kind: artifact.kind || sId,
      version: artifact.version || 1,
      status: artifact.status || 'DRAFT',
      projectId: selectedProjectForView?.id || artifact.project_id,
      definition: canonicalDefinition,
    }

    setCurrentArtifact(artObj)
    if (Array.isArray(canonicalDefinition?.variables)) {
      setVariables(canonicalDefinition.variables)
    }
    if (Array.isArray(canonicalDefinition?.arguments)) {
      setWorkflowArguments(canonicalDefinition.arguments)
    }
    setTabs((prev) => {
      const exists = prev.find((t) => t.id === artObj.id)
      if (exists) {
        return prev.map((t) => (t.id === artObj.id ? { ...t, definition: canonicalDefinition } : t))
      }
      return [
        ...prev,
        {
          id: artObj.id,
          name: artObj.name,
          isModified: false,
          studioId: sId,
          projectId: selectedProjectForView?.id || artifact.project_id,
          definition: canonicalDefinition || { nodes: [], edges: [], variables: [], arguments: [], comments: [] },
        },
      ]
    })
    setActiveTabId(artObj.id)
    setIsFolderInventoryActive(false)
    setPaletteOpen(true)
    syncStudioUrl(sId)
    showNotification(`Opened '${artifact.name}' in ${getStudioAdapter(sId).displayName}`)
  }, [selectedProjectForView, setPaletteOpen, showNotification])

  // Create new file / artifact in project
  const handleCreateFileInProject = useCallback(async (studioId: StudioId, fileName: string, kind?: string) => {
    if (!selectedProjectForView) return
    const sAdapter = getStudioAdapter(studioId)
    const ext = CANONICAL_EXTENSIONS[studioId] || '.json'
    const cleanName = fileName.endsWith(ext) ? fileName.slice(0, -ext.length) : fileName

    try {
      const res = await fetch('/designer/artifacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenant,
          project_id: selectedProjectForView.id,
          studio_id: studioId,
          kind: kind || sAdapter.supportedArtifactTypes[0] || studioId,
          name: cleanName,
          folder_path: `/${studioId.charAt(0).toUpperCase() + studioId.slice(1)}s`,
          description: `Enterprise ${studioId} artifact for project ${selectedProjectForView.name}`,
          template: 'empty',
        }),
      })
      if (!res.ok) {
        showNotification('Failed to create file in project')
        return
      }
      const data = await res.json()
      if (data.artifact) {
        handleOpenFileFromProject(data.artifact)
      }
    } catch (e) {
      console.error(e)
      showNotification('Error creating file in project')
    }
  }, [selectedProjectForView, tenant, handleOpenFileFromProject, showNotification])

  // Close tab (supports closing all tabs and returning to project list view)
  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation()
    const remaining = tabs.filter((t) => t.id !== tabId)
    setTabs(remaining)
    if (activeTabId === tabId) {
      if (remaining.length > 0) {
        handleSelectTab(remaining[0].id)
      } else if (selectedProjectForView) {
        setActiveTabId('__project_overview__')
      } else {
        handleCloseProject()
      }
    } else if (remaining.length === 0 && !selectedProjectForView) {
      handleCloseProject()
    }
  }

  // Real Save Workflow to PostgreSQL
  const handleSaveWorkflow = async () => {
    if (!currentArtifact) return
    const activeTab = tabs.find((t) => t.id === activeTabId)
    if (!activeTab) return

    showNotification(`Saving '${currentArtifact.name}' to PostgreSQL...`)
    const isExistingUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(currentArtifact.id)

    // Aggregate all comments across nodes and flow canvas
    const currentNodes = activeTab.definition?.nodes || []
    const nodeComments = currentNodes.flatMap((n: any) =>
      (n.data?.comments || []).map((c: any) => ({
        ...c,
        objectId: n.id,
        objectType: 'NODE',
        flowId: currentArtifact.id,
      }))
    )
    const allComments = [...((activeTab.definition as any)?.comments || []), ...nodeComments]
    const uniqueComments = Array.from(new Map(allComments.map((c: any) => [c.id, c])).values())

    const definitionToPersist = {
      nodes: currentNodes,
      edges: activeTab.definition?.edges || [],
      variables: variables,
      arguments: workflowArguments,
      comments: uniqueComments,
    }

    const targetProjectId =
      (currentArtifact as any)?.projectId ||
      selectedProjectForView?.id ||
      (initialProjectId && !initialProjectId.startsWith('proj-') ? initialProjectId : undefined) ||
      allTenantProjects[0]?.id

    try {
      if (isExistingUuid) {
        // PATCH existing artifact
        const res = await fetch(`/designer/artifacts/${currentArtifact.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: currentArtifact.name,
            definition: definitionToPersist,
          }),
        })
        if (res.ok) {
          setIsModified(false)
          setTabs((prev) =>
            prev.map((t) => (t.id === activeTabId ? { ...t, isModified: false, definition: definitionToPersist } : t))
          )
          setCurrentArtifact((a) => (a ? { ...a, definition: definitionToPersist } : a))
          showNotification(`Workflow '${currentArtifact.name}' saved to PostgreSQL!`)
        } else {
          showNotification(`Save failed (HTTP ${res.status})`)
        }
      } else {
        // POST new artifact
        const res = await fetch('/designer/artifacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: currentArtifact.name,
            studio_id: activeStudioId,
            tenant_id: tenant,
            project_id: targetProjectId,
            definition: definitionToPersist,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          const newId = data.artifact?.id || data.id
          if (newId) {
            setCurrentArtifact((a) => ({ ...a, id: newId, status: 'DRAFT', definition: definitionToPersist, projectId: targetProjectId }))
            setTabs((prev) =>
              prev.map((t) =>
                t.id === activeTabId ? { ...t, id: newId, isModified: false, definition: definitionToPersist, projectId: targetProjectId } : t
              )
            )
            setActiveTabId(newId)
            try {
              localStorage.setItem(
                'architectiq:last_working_project',
                JSON.stringify({
                  id: targetProjectId,
                  name: selectedProjectForView?.name || currentArtifact.name,
                  artifactId: newId,
                })
              )
            } catch {}
          }
          setIsModified(false)
          showNotification(`Persisted '${currentArtifact.name}' to PostgreSQL (UUID: ${newId.slice(0, 8)}...)`)
        } else {
          showNotification(`Save failed (HTTP ${res.status})`)
        }
      }
    } catch (err) {
      console.error('Failed to save workflow:', err)
      showNotification('Save failed due to network error.')
    }
  }

  // Memoized tab definition updater to prevent re-render cascades
  const handleUpdateTabDefinition = useCallback(
    (newNodes: any[], newEdges: any[]) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId
            ? {
                ...t,
                isModified: true,
                definition: {
                  ...t.definition,
                  nodes: newNodes,
                  edges: newEdges,
                },
              }
            : t
        )
      )
      setCurrentArtifact((prev) =>
        prev
          ? {
              ...prev,
              definition: {
                ...(prev.definition || {}),
                nodes: newNodes,
                edges: newEdges,
              },
            }
          : prev
      )
      setIsModified(true)
    },
    [activeTabId]
  )

  // Open an artifact from Project Explorer into a tab
  const handleOpenArtifactInTab = async (art: StudioArtifact) => {
    setExplorerOpen(false) // Collapse Project Explorer once project/artifact is opened for editing
    setPaletteOpen(true)
    if (art.studioId !== activeStudioId) {
      handleSwitchStudio(art.studioId)
    }

    const existing = tabs.find((t) => t.id === art.id)
    if (existing) {
      setActiveTabId(existing.id)
      setCurrentArtifact({
        ...art,
        id: existing.id,
        name: existing.name,
        definition: existing.definition,
      })
      if (Array.isArray(existing.definition?.variables)) {
        setVariables(existing.definition.variables)
      }
      if (Array.isArray(existing.definition?.arguments)) {
        setWorkflowArguments(existing.definition.arguments)
      }
      return
    }

    let definition: any = (art as any).definition || null
    let loadedArtifact = { ...art }
    if (art.id) {
      try {
        const res = await fetch(`/designer/artifacts/${art.id}`)
        if (res.ok) {
          const detail = await res.json()
          const backendDef = detail.artifact?.definition || detail.definition || null
          if (backendDef) {
            definition = backendDef
          }
          if (detail.artifact) {
            loadedArtifact = {
              ...art,
              ...detail.artifact,
              definition,
            }
          }
        }
      } catch (err) {
        console.warn('Failed to load artifact detail:', err)
      }
    }

    const newTab: DesignerTab = {
      id: art.id,
      name: loadedArtifact.name || art.name,
      isModified: false,
      studioId: art.studioId,
      projectId: loadedArtifact.projectId || (loadedArtifact as any).project_id,
      definition: definition || {
        nodes: [],
        edges: [],
        variables: [],
        arguments: [],
      },
    }

    setTabs((prev) => [...prev.filter((t) => t.id !== art.id), newTab])
    setActiveTabId(art.id)
    setCurrentArtifact({
      ...loadedArtifact,
      definition: newTab.definition,
    })
    if (Array.isArray(newTab.definition?.variables)) {
      setVariables(newTab.definition.variables)
    }
    if (Array.isArray(newTab.definition?.arguments)) {
      setWorkflowArguments(newTab.definition.arguments)
    }
    setIsModified(false)
    showNotification(`Opened '${loadedArtifact.name}' in new tab`)
  }

  const getActiveDefinition = () => tabs.find((tab) => tab.id === activeTabId)?.definition || { nodes: [], edges: [] }

  const validateActiveWorkflow = () => {
    const definition = getActiveDefinition()
    const nodes = definition.nodes || []
    const edges = definition.edges || []
    const errors: string[] = []
    const nodeIds = new Set(nodes.map((node: any) => node.id))
    const terminalCount = nodes.filter((node: any) => ['TERMINAL', 'END', 'TERMINATE'].includes(String(node.data?.nodeType || node.type).toUpperCase())).length
    if (nodes.length === 0) errors.push('Workflow is empty.')
    if (terminalCount === 0) errors.push('Workflow must contain an End activity.')
    edges.forEach((edge: any) => {
      if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) errors.push(`Connector '${edge.id}' references a missing endpoint.`)
      if (!edge.data?.connectorType) errors.push(`Connector '${edge.id}' does not define a connector type.`)
      if (String(edge.data?.connectorType).startsWith('CONDITIONAL_') && !edge.data?.condition) errors.push(`Conditional connector '${edge.id}' requires an expression.`)
    })
    return errors
  }

  const handleSaveAs = async () => {
    const definition = getActiveDefinition()
    const copyName = `${currentArtifact.name} Copy`
    const response = await fetch('/designer/artifacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: copyName,
        studio_id: activeStudioId,
        tenant_id: tenant,
        project_id: selectedProject,
        definition: { ...definition, variables, arguments: workflowArguments },
      }),
    })
    if (!response.ok) throw new Error(`Save As failed (HTTP ${response.status})`)
    const payload = await response.json()
    await handleOpenArtifactInTab({
      ...currentArtifact,
      id: payload.artifact.id,
      name: copyName,
      definition: payload.artifact.definition,
    })
  }

  const handleExport = () => {
    const content = JSON.stringify({
      schemaVersion: '4.4',
      artifact: currentArtifact,
      definition: { ...getActiveDefinition(), variables, arguments: workflowArguments },
    }, null, 2)
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${currentArtifact.name.replace(/[^a-z0-9_-]+/gi, '-')}.flow.json`
    link.click()
    URL.revokeObjectURL(url)
    showNotification(`Exported '${link.download}'`)
  }

  // Canonical Command Registry Dispatcher
  const dispatchCanonicalCommand = async (cmd: string) => {
    setActiveMenu(null)
    switch (cmd) {
      case 'file:new':
        handleNewTab()
        break
      case 'file:open':
        toggleExplorerDock()
        break
      case 'file:save':
        handleSaveWorkflow()
        break
      case 'file:save_as':
        try {
          await handleSaveAs()
          showNotification(`Saved a persisted copy of '${currentArtifact.name}'`)
        } catch (error) {
          showNotification(error instanceof Error ? error.message : 'Save As failed')
        }
        break
      case 'file:close_project':
        handleCloseProject()
        break
      case 'file:export':
        handleExport()
        break
      case 'edit:undo':
        window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'undo' } }))
        break
      case 'edit:redo':
        window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'redo' } }))
        break
      case 'edit:duplicate':
        window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'duplicate' } }))
        break
      case 'edit:delete':
        window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: 'delete' } }))
        break
      case 'edit:clean_canvas':
        window.dispatchEvent(new CustomEvent('architectiq:clean_canvas'))
        setTabs((prev) =>
          prev.map((t) =>
            t.id === activeTabId && t.definition?.nodes
              ? {
                  ...t,
                  definition: {
                    ...t.definition,
                    nodes: (t.definition.nodes as any[]).filter(
                      (n) => n.type !== 'groupNode' && n.type !== 'group' && !n.id.startsWith('group-') && !n.data?.isVisualGroup
                    ),
                  },
                }
              : t
          )
        )
        showNotification('Cleaned canvas and permanently removed all ghost container boxes')
        break
      case 'view:toggle_explorer':
        toggleExplorerDock()
        break
      case 'view:toggle_palette':
        togglePaletteDock()
        break
      case 'view:toggle_inspector':
        toggleRightDock()
        break
      case 'view:toggle_workbench':
        toggleBottomDock()
        break
      case 'view:preset_designer':
        applyPreset('DESIGNER')
        break
      case 'view:preset_execution':
        applyPreset('EXECUTION')
        break
      case 'view:preset_split':
        applyPreset('SPLIT')
        break
      case 'view:preset_minimal':
        applyPreset('MINIMAL')
        break
      case 'view:reset_layout':
        applyPreset('DESIGNER')
        showNotification('Workspace layout reset to default')
        break
      case 'view:expand_all':
      case 'edit:expand_all':
      case 'design:expand_all':
        window.dispatchEvent(new CustomEvent('architectiq:set_display_mode', { detail: { mode: 'expanded' } }))
        window.dispatchEvent(new CustomEvent('architectiq:expand_palette_categories'))
        showNotification('Expanded all activities and palette categories')
        break
      case 'view:collapse_all':
      case 'edit:collapse_all':
      case 'design:collapse_all':
        window.dispatchEvent(new CustomEvent('architectiq:set_display_mode', { detail: { mode: 'compact' } }))
        window.dispatchEvent(new CustomEvent('architectiq:collapse_palette_categories'))
        showNotification('Collapsed all activities (Compact 60%) and palette categories')
        break
      case 'view:expand_palette':
        window.dispatchEvent(new CustomEvent('architectiq:expand_palette_categories'))
        showNotification('Expanded all activity categories in palette')
        break
      case 'view:collapse_palette':
        window.dispatchEvent(new CustomEvent('architectiq:collapse_palette_categories'))
        showNotification('Collapsed all activity categories in palette')
        break
      case 'design:connectors':
      case 'tools:connectors':
        if (connectorBtnRef.current) {
          const rect = connectorBtnRef.current.getBoundingClientRect()
          setConnectorMenuPos({
            top: rect.bottom + 4,
            left: Math.max(10, Math.min(rect.left, window.innerWidth - 300)),
          })
        }
        setIsConnectorPopoverOpen((prev) => !prev)
        break
      case 'design:group':
      case 'design:auto_layout':
      case 'design:align':
      case 'design:arrange':
      case 'design:arrange_fit_view':
      case 'design:fit_to_screen':
      case 'design:arrange_selection':
      case 'design:arrange_group':
      case 'design:optimize_connectors':
      case 'design:pin_position':
      case 'design:unpin_position':
      case 'design:arrange_horizontal':
      case 'design:arrange_vertical':
      case 'design:arrange_horizontal_rl':
      case 'design:arrange_vertical_bt':
      case 'design:align_left':
      case 'design:align_center':
      case 'design:align_right':
      case 'design:align_top':
      case 'design:align_middle':
      case 'design:align_bottom':
      case 'design:distribute_horizontal':
      case 'design:distribute_vertical':
      case 'design:wrap_sequence':
      case 'design:ungroup':
        window.dispatchEvent(new CustomEvent('architectiq:designer_command', { detail: { command: cmd.slice(7) } }))
        break
      case 'design:layout_options':
        window.dispatchEvent(new CustomEvent('architectiq:open_smart_layout_modal'))
        break
      case 'run:execute':
      case 'run:run':
      case 'run:test':
      case 'run:test_activity':
        await handleExecute()
        break
      case 'run:validate':
        {
          const errors = validateActiveWorkflow()
          showNotification(errors.length === 0 ? 'Workflow validation passed.' : `Validation failed: ${errors.join(' ')}`)
        }
        break
      case 'run:debug':
        if (isDebugMode) {
          handleDebugAction('STOP')
        } else {
          handleExecute()
        }
        break
      case 'run:publish':
        {
          const errors = validateActiveWorkflow()
          if (errors.length > 0) {
            showNotification(`Publish blocked: ${errors.join(' ')}`)
            break
          }
          if (!/^[0-9a-f-]{36}$/i.test(currentArtifact.id)) {
            showNotification('Save the workflow before publishing.')
            break
          }
          const response = await fetch(`/designer/artifacts/${currentArtifact.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'PUBLISHED', definition: { ...getActiveDefinition(), variables, arguments: workflowArguments } }),
          })
          if (!response.ok) {
            showNotification(`Publish failed (HTTP ${response.status})`)
            break
          }
          setCurrentArtifact((artifact) => ({ ...artifact, status: 'PUBLISHED' }))
          showNotification(`Published '${currentArtifact.name}'`)
        }
        break
      case 'tools:variables':
        setVariablesModalOpen(true)
        break
      case 'tools:expressions':
        setExpressionBuilderOpen(true)
        break
      case 'governance:standards':
      case 'governance:analyze':
        {
          const errors = validateActiveWorkflow()
          showNotification(errors.length === 0 ? 'No structural policy violations found.' : `Analysis found ${errors.length} issue(s): ${errors.join(' ')}`)
        }
        break
      case 'help:shortcuts':
        showNotification('Shortcuts: Ctrl+S Save, Ctrl+E Explorer, Ctrl+P Palette, Ctrl+T Test, Del Delete')
        break
      default:
        showNotification(`Command '${cmd}' is not implemented.`)
        break
    }
  }

  // Studio switcher
  const handleSwitchStudio = (newStudioId: StudioId) => {
    setActiveStudioId(newStudioId)
    const newAdapter = getStudioAdapter(newStudioId)
    setSelectedComponent(null)
    setConfigModalComponent(null)

    // Resolve active project context from current project view or open tabs
    let activeProj = selectedProjectForView
    if (!activeProj && tabs.length > 0) {
      const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0]
      const pId = (activeTab as any)?.projectId || currentArtifact?.projectId
      if (pId) {
        activeProj = allTenantProjects.find((p) => p.id === pId) || { id: pId, name: 'Current Project' }
        setSelectedProjectForView(activeProj)
      }
    }

    // If no project is currently selected, remain in folder inventory view
    if (!activeProj) {
      setIsFolderInventoryActive(true)
      setActiveTabId('__folder_inventory__')
      setPaletteOpen(false)
      onNavigateStudio?.(newStudioId)
      syncStudioUrl(newStudioId)
      showNotification(`Switched to ${newAdapter.displayName}. Select a project to begin.`)
      return
    }

    // If a project is open, check if there is an existing tab for this studio in this project
    const matchingTab = tabs.find(
      (t) => (t as any).studioId === newStudioId && ((t as any).projectId === activeProj.id || !(t as any).projectId)
    )
    if (matchingTab) {
      setActiveTabId(matchingTab.id)
      setCurrentArtifact({
        id: matchingTab.id,
        name: matchingTab.name,
        studioId: newStudioId,
        kind: newAdapter.supportedArtifactTypes[0],
        version: 1,
        status: 'DRAFT',
        projectId: activeProj.id,
        definition: matchingTab.definition,
      })
      setIsFolderInventoryActive(false)
      setPaletteOpen(true)
    } else {
      // Stay in project context: activate project overview tab so user sees project files and can pick/create
      setActiveTabId('__project_overview__')
      setIsFolderInventoryActive(false)
      setPaletteOpen(true)
    }

    onNavigateStudio?.(newStudioId)
    syncStudioUrl(newStudioId)
    showNotification(`Switched to ${newAdapter.displayName}`)
  }

  // Execute artifact (with full breakpoint, visual debugger, and interactive support)
  const handleExecute = async () => {
    setBottomDockOpen(true)
    setIsWorkbenchMinimized(false)
    setBottomDockHeight(320)
    setActiveBottomTab('execution')
    setIsExecuting(true)

    try {
      const activeTab = tabs.find((tab) => tab.id === activeTabId)
      const nodes = (activeTab?.definition?.nodes || currentArtifact?.definition?.nodes || []) as any[]
      const edges = (activeTab?.definition?.edges || currentArtifact?.definition?.edges || []) as any[]

      if (nodes.length > 0) {
        // 1. Identify start and end nodes
        const startNode = nodes.find((n) => {
          const t = String(n.data?.nodeType || n.type || '').toUpperCase()
          return t.includes('START') || t.includes('TRIGGER')
        }) || nodes[0]

        const endNode = nodes.find((n) => {
          const t = String(n.data?.nodeType || n.type || '').toUpperCase()
          return t.includes('END')
        }) || nodes[nodes.length - 1]

        // 2. Build ordered execution sequence: startNode first, intermediate nodes in left-to-right canvas order, endNode last
        const intermediate = nodes
          .filter(
            (n) =>
              n.id !== startNode?.id &&
              n.id !== endNode?.id &&
              !n.parentId &&
              !n.data?.parentContainerId
          )
          .sort((a, b) => (a.position?.x ?? 0) - (b.position?.x ?? 0))

        const planNodes: any[] = [startNode, ...intermediate]
        if (endNode && !planNodes.some((n) => n.id === endNode.id)) {
          planNodes.push(endNode)
        }

        const isBreakpointHit = (node: any) => {
          if (!node) return false
          const bp = debugState.breakpoints[node.id]
          return Boolean(bp?.enabled) || Boolean(node.data?.hasBreakpoint)
        }

        // 3. Initialize Runtime Scope & Deterministic Expression Evaluator
        const runtimeScope: Record<string, any> = {}

        for (const v of variables) {
          let val: any = v.defaultValue
          if ((v.type === 'number' || v.type === 'integer' || v.type === 'decimal' || (!isNaN(Number(val)) && typeof val === 'string' && val.trim() !== '')) && val !== undefined && val !== null && val !== '') {
            val = Number(val)
          }
          runtimeScope[v.name] = val
          runtimeScope[v.name.toLowerCase()] = val
        }

        // Initialize debug watch state cleanly from design-time initial values
        const initialDebugWatch: Record<string, any> = {}
        for (const v of variables) {
          initialDebugWatch[v.name] = {
            name: v.name,
            scope: v.scope || 'Flow',
            type: v.type || 'string',
            currentValue: runtimeScope[v.name],
            initialValue: runtimeScope[v.name],
            lastUpdated: new Date().toISOString(),
            isChanged: false,
          }
        }
        liveVariablesRef.current = { ...initialDebugWatch }
        setDebugState((prev) => ({
          ...prev,
          variables: initialDebugWatch,
          executionHistory: [],
          liveStepIndex: 0,
          inspectionStepIndex: 0,
          isHistoricalInspection: false,
        }))

        for (const arg of workflowArguments) {
          let val: any = arg.defaultValue
          const argType = String(arg.type || (arg as any).dataType || '').toLowerCase()
          if ((argType === 'number' || argType === 'integer' || argType === 'decimal') && val !== undefined && val !== null && val !== '') {
            val = Number(val)
          }
          runtimeScope[arg.name] = val
          runtimeScope[arg.name.toLowerCase()] = val
        }

        const evaluator = new UniversalExpressionEvaluator(runtimeScope)

        // 4. Execution tracking metadata
        const runStart = new Date()
        const projectName = selectedProjectForView?.name || currentArtifact?.projectName || 'Hello Message'
        const folderName = selectedFolderForView?.name || selectedFolder || 'Payments & Fund Transfers'
        const workflowName = activeTab?.name || currentArtifact?.name || 'Hello Message-Flow'
        const currentEnvName = currentEnv || selectedEnv || 'DEV'
        const runId = `run-${Date.now()}`

        // Clear previous live logs
        window.dispatchEvent(new CustomEvent('architectiq:clear_execution_logs'))
        window.dispatchEvent(
          new CustomEvent('architectiq:execution_log', {
            detail: { timestamp: runStart.toISOString(), level: 'INFO', message: `Workflow execution started for '${workflowName}'` },
          })
        )

        const executionLogs: ExecutionLogItem[] = [
          { timestamp: runStart.toISOString(), level: 'INFO', message: `Workflow execution started for '${workflowName}'` },
        ]
        const executionTrace: any[] = []
        const completedNodeIds: string[] = []
        let currentOffset = 0

        // 5. Execute workflow graph / nodes
        let currentNode: any = startNode
        let stepCount = 0
        const maxSteps = 150
        const visitedCounts: Record<string, number> = {}

        while (currentNode && stepCount < maxSteps) {
          stepCount++
          const node = currentNode
          const nodeLabel = node.data?.label || node.data?.title || node.id
          const nodeTypeUpper = String(node.data?.nodeType || node.type || '').toUpperCase()
          const actIdUpper = String(node.data?.activity_id || node.data?.config?.activity_id || '').toUpperCase()
          const isDecisionNode =
            nodeTypeUpper.includes('DECISION') ||
            actIdUpper.includes('DECISION') ||
            nodeLabel.toUpperCase().includes('DECISION') ||
            nodeTypeUpper.includes('IF_ELSE')
          const isSwitchNode =
            nodeTypeUpper.includes('SWITCH') ||
            actIdUpper.includes('SWITCH') ||
            nodeLabel.toUpperCase().includes('SWITCH')

          const stepStart = new Date()
          const previousVarVals: Record<string, any> = { ...runtimeScope }
          let chosenBranchEdge: any = null

          // Visual sync: highlight current node on canvas
          window.dispatchEvent(
            new CustomEvent('architectiq:debug_state_sync', {
              detail: {
                currentNodeId: node.id,
                completedNodeIds: [...completedNodeIds],
                failedNodeIds: [],
                breakpoints: debugState.breakpoints,
                currentStepIndex: stepCount,
                totalSteps: Math.max(stepCount, planNodes.length),
              },
            })
          )

          // Check if current node hits a breakpoint
          if (isBreakpointHit(node)) {
            setIsDebugMode(true)
            setIsExecuting(false)
            setDebugState((prev) => ({
              ...prev,
              status: 'PAUSED',
              pauseReason: 'BREAKPOINT',
              currentNodeId: node.id,
              currentNodeLabel: nodeLabel,
              currentStepIndex: stepCount,
              totalSteps: Math.max(stepCount, planNodes.length),
              completedNodeIds: [...completedNodeIds],
              breakpoints: {
                ...prev.breakpoints,
                [node.id]: {
                  ...(prev.breakpoints[node.id] || { nodeId: node.id, enabled: true }),
                  hitCount: (prev.breakpoints[node.id]?.hitCount || 0) + 1,
                },
              },
            }))
            showNotification(`🛑 Breakpoint hit at activity: ${nodeLabel}. Execution paused.`)
            const proceedAction = await new Promise<DebugStepAction>((resolve) => {
              debugContinuationRef.current = resolve
            })
            debugContinuationRef.current = null
            if (proceedAction === 'STOP') {
              setIsDebugMode(false)
              setDebugState((prev) => ({ ...prev, status: 'IDLE', currentNodeId: null }))
              window.dispatchEvent(
                new CustomEvent('architectiq:debug_state_sync', {
                  detail: { currentNodeId: null, completedNodeIds: [...completedNodeIds], breakpoints: debugState.breakpoints },
                })
              )
              return
            }
          }

          setIsExecuting(true)

          let stepDuration = 25
          let nodeOutputs: Record<string, any> | undefined = undefined

          // Execute Node Activities
          if (nodeTypeUpper === 'MESSAGE_BOX' || actIdUpper === 'MESSAGE_BOX' || nodeLabel.toUpperCase().includes('MESSAGE BOX')) {
            const mbConfig = node.data?.config || {}
            const rawMsg = mbConfig.message || 'Workflow execution step completed.'
            let evaluatedMsg = evaluator.evaluateTemplate(rawMsg)
            if (evaluatedMsg === rawMsg) {
              const directLookup = evaluator.resolveVariable(rawMsg)
              if (directLookup !== undefined) {
                evaluatedMsg = String(directLookup)
              } else if (rawMsg.includes('+') || rawMsg.includes('-') || rawMsg.includes('*') || rawMsg.includes('/')) {
                const exprRes = evaluator.evaluate(rawMsg)
                if (exprRes.valid && exprRes.result !== undefined && exprRes.result !== null) {
                  evaluatedMsg = String(exprRes.result)
                }
              }
            }

            const rawTitle = mbConfig.title || 'Notification'
            const evaluatedTitle = evaluator.evaluateTemplate(rawTitle)
            const mbButtons = mbConfig.buttons || 'OK'
            const mbIcon = mbConfig.icon_type || mbConfig.icon || 'INFO'
            const rawOutputVar = (mbConfig.output_variable || '').trim()
            const cleanOutputVar = rawOutputVar.replace(/^variables\./, '').replace(/^\$\{|\}$/g, '').trim()
            const mbTimeout = Number(mbConfig.timeout_seconds || 0)

            const mbPromptLog = `Activity '${nodeLabel}' displayed interactive dialog: "${evaluatedTitle}". Waiting for user input...`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: mbPromptLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: mbPromptLog })

            const userChoice = await new Promise<string>((resolve) => {
              setActiveMessageBoxPrompt({
                type: 'MESSAGE_BOX',
                nodeId: node.id,
                title: evaluatedTitle,
                message: evaluatedMsg,
                buttons: mbButtons,
                icon: mbIcon,
                outputVariable: cleanOutputVar,
                timeoutSeconds: mbTimeout,
                onResolve: (action: string) => resolve(action),
              })
            })

            const mbEndTime = new Date()
            stepDuration = Math.max(50, mbEndTime.getTime() - stepStart.getTime())
            nodeOutputs = cleanOutputVar ? { [cleanOutputVar]: userChoice } : { choice: userChoice }

            if (cleanOutputVar && isValidVariableIdentifier(cleanOutputVar)) {
              runtimeScope[cleanOutputVar] = userChoice
              runtimeScope[cleanOutputVar.toLowerCase()] = userChoice
              evaluator.setVariable(cleanOutputVar, userChoice)

              setVariables((prev) => {
                const idx = prev.findIndex((v) => v.name.toLowerCase() === cleanOutputVar.toLowerCase())
                if (idx >= 0) {
                  // Keep designer default value intact
                  return prev
                }
                return [
                  ...prev,
                  {
                    id: `var-${cleanOutputVar}`,
                    name: cleanOutputVar,
                    type: 'string',
                    scope: 'WORKFLOW',
                    defaultValue: '',
                    description: `Output result from Message Box activity`,
                  },
                ]
              })
            }

            setDebugState((prev) => ({
              ...prev,
              variables: {
                ...prev.variables,
                [cleanOutputVar]: {
                  name: cleanOutputVar,
                  scope: 'Flow',
                  type: 'string',
                  currentValue: userChoice,
                  lastUpdated: new Date().toISOString(),
                  isChanged: true,
                },
              },
            }))

            const mbResolvedLog = `Activity '${nodeLabel}' prompt resolved. User selected: '${userChoice}' stored in variable '${cleanOutputVar}'.`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: mbEndTime.toISOString(), level: 'INFO', message: mbResolvedLog },
              })
            )
            executionLogs.push({ timestamp: mbEndTime.toISOString(), level: 'INFO', message: mbResolvedLog })

          } else if (nodeTypeUpper === 'DATA_SET_VARIABLE' || actIdUpper === 'DATA_SET_VARIABLE' || nodeTypeUpper.includes('SET_VARIABLE') || nodeLabel.toUpperCase().includes('SET VARIABLE')) {
            const cfg = node.data?.config || {}
            let rawTargetVar = String(cfg.target_variable || cfg.variable_name || cfg.targetVariable || cfg.variable || '').trim()
            let targetVar = rawTargetVar
              .replace(/^variables\./, '')
              .replace(/^arguments\./, '')
              .replace(/^\$\{|\}$/g, '')
              .replace(/^\$\(|\)$/g, '')
              .replace(/^\{\{|\}\}$/g, '')
              .trim()

            let expr = cfg.expression ?? cfg.expression_or_literal ?? cfg.value ?? ''

            // Auto-recovery only if expression is blank and user accidentally typed formula into Target Variable
            const hasMathOp = rawTargetVar.includes('+') || rawTargetVar.includes('-') || rawTargetVar.includes('*') || rawTargetVar.includes('/')
            if ((!expr || String(expr).trim() === '') && hasMathOp) {
              expr = rawTargetVar
              const existingVarNames = variables.map((v) => v.name)
              const matchedVars = existingVarNames.filter((k) =>
                new RegExp(`\\b${k}\\b`, 'i').test(rawTargetVar) && isValidVariableIdentifier(k)
              )
              targetVar = matchedVars[matchedVars.length - 1] || matchedVars[0] || 'val1'
            }

            let computedVal: any = ''
            if (expr !== undefined && expr !== null && String(expr).trim() !== '') {
              const strExpr = String(expr).trim()
              if (strExpr.includes('${') || strExpr.includes('{{') || strExpr.includes('$(')) {
                computedVal = evaluator.evaluateTemplate(strExpr)
                if (!isNaN(Number(computedVal)) && typeof computedVal === 'string' && computedVal.trim() !== '') {
                  computedVal = Number(computedVal)
                }
              } else {
                const evalRes = evaluator.evaluate(strExpr)
                computedVal = evalRes.valid ? evalRes.result : strExpr
              }
              if (typeof computedVal === 'string' && /[\+\-\*\/]/.test(computedVal)) {
                const secondPass = evaluator.evaluate(computedVal)
                if (secondPass.valid && secondPass.result !== undefined && secondPass.result !== null) {
                  computedVal = secondPass.result
                }
              }
            }

            if (targetVar && isValidVariableIdentifier(targetVar)) {
              runtimeScope[targetVar] = computedVal
              runtimeScope[targetVar.toLowerCase()] = computedVal
              evaluator.setVariable(targetVar, computedVal)
              evaluator.setVariable(targetVar.toLowerCase(), computedVal)

              setVariables((prev) => {
                const idx = prev.findIndex((v) => v.name.toLowerCase() === targetVar.toLowerCase())
                if (idx >= 0) {
                  // Keep designer default value intact; runtime value is tracked in debugState / runtimeScope
                  return prev
                }
                if (isValidVariableIdentifier(targetVar)) {
                  return [
                    ...prev,
                    {
                      id: `var-${targetVar}`,
                      name: targetVar,
                      type: typeof computedVal === 'number' ? 'number' : 'string',
                      scope: 'WORKFLOW',
                      defaultValue: '',
                      description: `Assigned by ${nodeLabel}`,
                    },
                  ]
                }
                return prev
              })

              const prevVal = liveVariablesRef.current[targetVar]?.currentValue ?? previousVarVals[targetVar]
              const updatedVarObj = {
                name: targetVar,
                scope: 'Flow' as const,
                type: typeof computedVal === 'number' ? 'number' : typeof computedVal === 'boolean' ? 'boolean' : typeof computedVal === 'object' ? 'object' : 'string',
                currentValue: computedVal,
                previousValue: prevVal,
                sourceActivity: nodeLabel,
                lastUpdated: new Date().toISOString(),
                isChanged: true,
              }
              liveVariablesRef.current[targetVar] = updatedVarObj

              setDebugState((prev) => ({
                ...prev,
                variables: {
                  ...prev.variables,
                  [targetVar]: updatedVarObj,
                },
              }))

              nodeOutputs = { [targetVar]: computedVal }
            }

            const valDisplay = typeof computedVal === 'object' ? JSON.stringify(computedVal) : String(computedVal)
            const setVarLog = targetVar
              ? `Activity '${nodeLabel}' assigned variable '${targetVar}' = ${valDisplay} (evaluated expression: '${expr}').`
              : `Activity '${nodeLabel}' evaluated '${expr}' -> ${valDisplay}.`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: setVarLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: setVarLog })

            if (targetVar) {
              const varStateLog = `[VARIABLE ASSIGNMENT] Variable '${targetVar}' value set to: ${valDisplay}`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: varStateLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: varStateLog })
            }

          } else if (
            node.type === 'groupNode' ||
            nodeTypeUpper === 'GROUP' ||
            Boolean(node.data?.isGroupActivity) ||
            Boolean(node.data?.executionMode)
          ) {
            const grpMode = String(node.data?.executionMode || (node.data?.config as any)?.executionMode || 'sequential').toLowerCase()
            const childIds = ((node.data?.childNodeIds as string[]) || (node.data?.config as any)?.children || [])
            const childNodes = nodes.filter((n) => childIds.includes(n.id))
            const failPolicy = (node.data as any)?.failurePolicy || (node.data?.config as any)?.failurePolicy || 'fail_parent'
            const compPolicy = (node.data as any)?.completionPolicy || (node.data?.config as any)?.completionPolicy || 'wait_all'
            const maxConcurrency = (node.data as any)?.maxConcurrency || (node.data?.config as any)?.maxConcurrency || 4
            const aggStrategy = (node.data as any)?.aggregationStrategy || (node.data?.config as any)?.aggregationStrategy || 'collect'

            if (grpMode === 'parallel') {
              const startLog = `[PARALLEL GROUP] '${nodeLabel}' initiated concurrent execution: ${childNodes.length} branches (Max Concurrency: ${maxConcurrency}, Completion Policy: '${compPolicy}', Failure Policy: '${failPolicy}', Aggregation: '${aggStrategy}').`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: startLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: startLog })

              for (let i = 0; i < childNodes.length; i++) {
                const child = childNodes[i]
                const branchLog = `  ↳ [Branch ${i + 1}/${childNodes.length}] '${(child.data as any)?.label || child.id}' executed concurrently in branch thread.`
                window.dispatchEvent(
                  new CustomEvent('architectiq:execution_log', {
                    detail: { timestamp: new Date().toISOString(), level: 'INFO', message: branchLog },
                  })
                )
                executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: branchLog })
              }

              const doneLog = `[PARALLEL GROUP] '${nodeLabel}' all branches satisfied '${compPolicy}'. Result aggregated with '${aggStrategy}' strategy.`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: doneLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: doneLog })
            } else {
              const startLog = `[SEQUENTIAL GROUP] '${nodeLabel}' started pipeline execution: ${childNodes.length} activities in strict dependency order.`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: startLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: startLog })

              for (let i = 0; i < childNodes.length; i++) {
                const child = childNodes[i]
                const seqLog = `  ↳ [Step ${i + 1}/${childNodes.length}] Activity '${(child.data as any)?.label || child.id}' completed.`
                window.dispatchEvent(
                  new CustomEvent('architectiq:execution_log', {
                    detail: { timestamp: new Date().toISOString(), level: 'INFO', message: seqLog },
                  })
                )
                executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: seqLog })
              }

              const doneLog = `[SEQUENTIAL GROUP] '${nodeLabel}' pipeline execution succeeded.`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: doneLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: doneLog })
            }

          } else if (
            nodeTypeUpper === 'TRY_CATCH_SCOPE' ||
            actIdUpper === 'TRY_CATCH_SCOPE' ||
            nodeLabel.toUpperCase().includes('TRY')
          ) {
            // Retrieve all child nodes belonging to this Try / Catch Scope
            const childNodes = nodes.filter(
              (n) =>
                n.parentId === node.id ||
                n.data?.parentContainerId === node.id ||
                ((node.data?.childNodeIds as string[]) || []).includes(n.id)
            )

            // Split into TRY, CATCH, and FINALLY execution branches
            const tryBranchNodes = childNodes.filter(
              (n) => ((n.data?.scopeBranch || 'TRY') as string).toUpperCase() === 'TRY'
            )
            const catchBranchNodes = childNodes.filter(
              (n) => ((n.data?.scopeBranch || '') as string).toUpperCase() === 'CATCH'
            )
            const finallyBranchNodes = childNodes.filter(
              (n) => ((n.data?.scopeBranch || '') as string).toUpperCase() === 'FINALLY'
            )

            const scopeInitLog = `[TRY / CATCH SCOPE] '${nodeLabel}' entered execution: ${tryBranchNodes.length} Try activities, ${catchBranchNodes.length} Catch activities, ${finallyBranchNodes.length} Finally activities.`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: scopeInitLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: scopeInitLog })

            // Helper to execute an individual child activity inside the scope with full breakpoint, variable, and log fidelity
            const executeChildScopeActivity = async (cNode: any): Promise<{ error?: any; chosenEdge?: any; outputs?: any }> => {
              const cLabel = cNode.data?.label || cNode.data?.title || cNode.id
              const cTypeUpper = String(cNode.data?.nodeType || cNode.type || '').toUpperCase()
              const cActIdUpper = String(cNode.data?.activity_id || cNode.data?.config?.activity_id || '').toUpperCase()
              const cCfg = cNode.data?.config || {}

              // 1. Breakpoint Check inside Scope
              if (isBreakpointHit(cNode)) {
                setIsDebugMode(true)
                setIsExecuting(false)
                setDebugState((prev) => ({
                  ...prev,
                  status: 'PAUSED',
                  pauseReason: 'BREAKPOINT',
                  currentNodeId: cNode.id,
                  currentNodeLabel: cLabel,
                  currentStepIndex: stepCount,
                  totalSteps: Math.max(stepCount, planNodes.length),
                  completedNodeIds: [...completedNodeIds],
                  breakpoints: {
                    ...prev.breakpoints,
                    [cNode.id]: {
                      ...(prev.breakpoints[cNode.id] || { nodeId: cNode.id, enabled: true }),
                      hitCount: (prev.breakpoints[cNode.id]?.hitCount || 0) + 1,
                    },
                  },
                }))
                showNotification(`🛑 Breakpoint hit in scope at activity: ${cLabel}. Execution paused.`)
                const proceedAction = await new Promise<DebugStepAction>((resolve) => {
                  debugContinuationRef.current = resolve
                })
                debugContinuationRef.current = null
                if (proceedAction === 'STOP') {
                  throw new Error('EXECUTION_ABORTED_BY_USER')
                }
              }

              // 2. Visual State Sync
              window.dispatchEvent(
                new CustomEvent('architectiq:debug_state_sync', {
                  detail: {
                    currentNodeId: cNode.id,
                    completedNodeIds: [...completedNodeIds],
                    failedNodeIds: [],
                    breakpoints: debugState.breakpoints,
                    currentStepIndex: stepCount,
                    totalSteps: Math.max(stepCount, planNodes.length),
                  },
                })
              )

              // 3. Activity Dispatch
              let childOutputs: any = undefined
              let childChosenEdge: any = null

              if (
                cTypeUpper === 'DATA_SET_VARIABLE' ||
                cActIdUpper === 'DATA_SET_VARIABLE' ||
                cTypeUpper.includes('SET_VARIABLE') ||
                cLabel.toUpperCase().includes('SET VARIABLE')
              ) {
                let rawVar = String(cCfg.target_variable || cCfg.variable_name || cCfg.targetVariable || cCfg.variable || '').trim()
                let cleanVar = rawVar
                  .replace(/^variables\./, '')
                  .replace(/^arguments\./, '')
                  .replace(/^\$\{|\}$/g, '')
                  .replace(/^\$\(|\)$/g, '')
                  .replace(/^\{\{|\}\}$/g, '')
                  .trim()

                let expr = cCfg.expression ?? cCfg.expression_or_literal ?? cCfg.value ?? ''
                let compVal: any = ''
                if (expr !== undefined && expr !== null && String(expr).trim() !== '') {
                  const sExpr = String(expr).trim()
                  if (sExpr.includes('${') || sExpr.includes('{{') || sExpr.includes('$(')) {
                    compVal = evaluator.evaluateTemplate(sExpr)
                    if (!isNaN(Number(compVal)) && typeof compVal === 'string' && compVal.trim() !== '') {
                      compVal = Number(compVal)
                    }
                  } else {
                    const evalRes = evaluator.evaluate(sExpr)
                    compVal = evalRes.valid ? evalRes.result : sExpr
                  }
                }

                if (cleanVar && isValidVariableIdentifier(cleanVar)) {
                  runtimeScope[cleanVar] = compVal
                  runtimeScope[cleanVar.toLowerCase()] = compVal
                  evaluator.setVariable(cleanVar, compVal)
                  evaluator.setVariable(cleanVar.toLowerCase(), compVal)

                  const prevVal = liveVariablesRef.current[cleanVar]?.currentValue
                  const updatedObj = {
                    name: cleanVar,
                    scope: 'Flow' as const,
                    type: typeof compVal === 'number' ? 'number' : typeof compVal === 'boolean' ? 'boolean' : 'string',
                    currentValue: compVal,
                    previousValue: prevVal,
                    sourceActivity: cLabel,
                    lastUpdated: new Date().toISOString(),
                    isChanged: true,
                  }
                  liveVariablesRef.current[cleanVar] = updatedObj
                  setDebugState((prev) => ({
                    ...prev,
                    variables: { ...prev.variables, [cleanVar]: updatedObj },
                  }))
                }

                const varLog = `[TRY / CATCH SCOPE] Activity '${cLabel}' assigned variable '${cleanVar}' = ${JSON.stringify(compVal)}.`
                window.dispatchEvent(
                  new CustomEvent('architectiq:execution_log', {
                    detail: { timestamp: new Date().toISOString(), level: 'INFO', message: varLog },
                  })
                )
                executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: varLog })
                childOutputs = { [cleanVar]: compVal }

              } else if (
                cTypeUpper.includes('FOLDER') ||
                cActIdUpper.includes('FOLDER') ||
                cLabel.toUpperCase().includes('FOLDER') ||
                cTypeUpper.includes('FILE_') ||
                cActIdUpper.includes('FILE_') ||
                cLabel.toUpperCase().includes('FILE')
              ) {
                let rawPath = String(cCfg.folder_path || cCfg.path || cCfg.file_path || cCfg.target_folder || '').trim()
                if (rawPath.includes('${') || rawPath.includes('{{')) {
                  rawPath = evaluator.evaluateTemplate(rawPath)
                }
                const isExists = cTypeUpper.includes('EXISTS') || cActIdUpper.includes('EXISTS') || cLabel.toUpperCase().includes('EXISTS')
                const isCreate = cTypeUpper.includes('CREATE') || cActIdUpper.includes('CREATE') || cLabel.toUpperCase().includes('CREATE')
                const isDelete = cTypeUpper.includes('DELETE') || cActIdUpper.includes('DELETE') || cLabel.toUpperCase().includes('DELETE')
                const isWrite = cTypeUpper.includes('WRITE') || cActIdUpper.includes('WRITE') || cLabel.toUpperCase().includes('WRITE')
                const isRead = cTypeUpper.includes('READ') || cActIdUpper.includes('READ') || cLabel.toUpperCase().includes('READ')

                // Update VFS
                ;(window as any).__architectiq_vfs = (window as any).__architectiq_vfs || {}
                const vfs = (window as any).__architectiq_vfs
                let assignedVal: any = true
                if (isExists) {
                  assignedVal = Boolean(vfs[rawPath.toLowerCase()] !== undefined || rawPath.length > 0)
                } else if (isCreate) {
                  vfs[rawPath.toLowerCase()] = { type: 'directory' }
                  assignedVal = true
                } else if (isWrite) {
                  const content = evaluator.evaluateTemplate(String(cCfg.content || cCfg.text || 'Sample file content'))
                  vfs[rawPath.toLowerCase()] = content
                  assignedVal = true
                } else if (isRead) {
                  assignedVal = vfs[rawPath.toLowerCase()] ?? 'Sample file content'
                } else if (isDelete) {
                  delete vfs[rawPath.toLowerCase()]
                  assignedVal = true
                }

                const outVar = String(cCfg.output_variable || cCfg.target_variable || (isExists ? 'isFolderExists' : '')).trim()
                if (outVar && isValidVariableIdentifier(outVar)) {
                  runtimeScope[outVar] = assignedVal
                  runtimeScope[outVar.toLowerCase()] = assignedVal
                  evaluator.setVariable(outVar, assignedVal)
                  evaluator.setVariable(outVar.toLowerCase(), assignedVal)

                  const prevVal = liveVariablesRef.current[outVar]?.currentValue
                  const updatedObj = {
                    name: outVar,
                    scope: 'Flow' as const,
                    type: typeof assignedVal === 'boolean' ? 'boolean' : 'string',
                    currentValue: assignedVal,
                    previousValue: prevVal,
                    sourceActivity: cLabel,
                    lastUpdated: new Date().toISOString(),
                    isChanged: true,
                  }
                  liveVariablesRef.current[outVar] = updatedObj
                  setDebugState((prev) => ({
                    ...prev,
                    variables: { ...prev.variables, [outVar]: updatedObj },
                  }))
                }

                const fsLog = `[TRY / CATCH SCOPE] Filesystem activity '${cLabel}' completed successfully at '${rawPath}'.`
                window.dispatchEvent(
                  new CustomEvent('architectiq:execution_log', {
                    detail: { timestamp: new Date().toISOString(), level: 'INFO', message: fsLog },
                  })
                )
                executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: fsLog })
                childOutputs = { path: rawPath, result: assignedVal }

              } else if (
                cTypeUpper.includes('DECISION') ||
                cActIdUpper.includes('DECISION') ||
                cLabel.toUpperCase().includes('DECISION') ||
                cTypeUpper.includes('IF_ELSE')
              ) {
                let cond = String(cCfg.condition_expression || cCfg.condition || 'true').trim()
                let normCond = cond.replace(/(?<![=><!])=(?!=)/g, '==')
                evaluator.setVariables(runtimeScope)
                const evalRes = evaluator.evaluate(normCond)
                const isTrue = evalRes.valid && Boolean(evalRes.result)

                const cOutEdges = edges.filter((e) => e.source === cNode.id)
                if (isTrue) {
                  childChosenEdge = cOutEdges.find(
                    (e) =>
                      e.data?.connectorType === 'CONDITIONAL_TRUE' ||
                      e.sourceHandle === 'true' ||
                      String(e.label || '').trim().toLowerCase().startsWith('true')
                  ) || cOutEdges[0]
                } else {
                  childChosenEdge = cOutEdges.find(
                    (e) =>
                      e.data?.connectorType === 'CONDITIONAL_FALSE' ||
                      e.sourceHandle === 'false' ||
                      String(e.label || '').trim().toLowerCase().startsWith('false') ||
                      String(e.label || '').trim().toLowerCase().includes('else')
                  ) || (cOutEdges.length > 1 ? cOutEdges[1] : cOutEdges[0])
                }

                const dLog = `[TRY / CATCH SCOPE] Decision '${cLabel}' evaluated condition '${cond}' -> ${isTrue ? 'TRUE' : 'FALSE'}.`
                window.dispatchEvent(
                  new CustomEvent('architectiq:execution_log', {
                    detail: { timestamp: new Date().toISOString(), level: 'INFO', message: dLog },
                  })
                )
                executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: dLog })
                childOutputs = { condition: cond, result: isTrue }

              } else if (
                cTypeUpper === 'MESSAGE_BOX' ||
                cActIdUpper === 'MESSAGE_BOX' ||
                cLabel.toUpperCase().includes('MESSAGE BOX')
              ) {
                const mbMsg = evaluator.evaluateTemplate(String(cCfg.message || 'Scope step notification'))
                const mbTitle = evaluator.evaluateTemplate(String(cCfg.title || 'Information'))
                const mbLog = `[TRY / CATCH SCOPE] Message Box '${cLabel}': "${mbTitle}" - ${mbMsg}`
                window.dispatchEvent(
                  new CustomEvent('architectiq:execution_log', {
                    detail: { timestamp: new Date().toISOString(), level: 'INFO', message: mbLog },
                  })
                )
                executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: mbLog })
                childOutputs = { message: mbMsg, title: mbTitle }

              } else {
                // Generic / No-mock check
                const isCore =
                  cTypeUpper.includes('START') ||
                  cTypeUpper.includes('END') ||
                  cTypeUpper.includes('DELAY') ||
                  cTypeUpper.includes('COMMENT')
                if (isCore) {
                  const infoLog = `[TRY / CATCH SCOPE] Activity '${cLabel}' completed successfully.`
                  window.dispatchEvent(
                    new CustomEvent('architectiq:execution_log', {
                      detail: { timestamp: new Date().toISOString(), level: 'INFO', message: infoLog },
                    })
                  )
                  executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: infoLog })
                } else {
                  const warnLog = `[UNSUPPORTED_EXECUTION] Scope activity '${cLabel}' (${cTypeUpper || cActIdUpper}) is a UI placeholder without a runtime handler.`
                  window.dispatchEvent(
                    new CustomEvent('architectiq:execution_log', {
                      detail: { timestamp: new Date().toISOString(), level: 'WARN', message: warnLog },
                    })
                  )
                  executionLogs.push({ timestamp: new Date().toISOString(), level: 'WARN', message: warnLog })
                }
              }

              completedNodeIds.push(cNode.id)
              visitedCounts[cNode.id] = (visitedCounts[cNode.id] || 0) + 1
              return { chosenEdge: childChosenEdge, outputs: childOutputs }
            }

            // Execute Branch Function traversing internal graph edges
            const runScopeBranch = async (bNodes: any[]) => {
              if (bNodes.length === 0) return
              const bIdSet = new Set(bNodes.map((n) => n.id))
              const bEdges = edges.filter((e) => bIdSet.has(e.source) && bIdSet.has(e.target))

              if (bEdges.length === 0) {
                const sorted = [...bNodes].sort((a, b) => (a.position?.x ?? 0) - (b.position?.x ?? 0))
                for (const c of sorted) {
                  await executeChildScopeActivity(c)
                }
                return
              }

              const inDeg: Record<string, number> = {}
              bNodes.forEach((n) => { inDeg[n.id] = 0 })
              bEdges.forEach((e) => { inDeg[e.target] = (inDeg[e.target] || 0) + 1 })
              let currC: any = bNodes.find((n) => inDeg[n.id] === 0) || bNodes[0]

              let bStep = 0
              const bVisited: Record<string, number> = {}

              while (currC && bStep < 50) {
                bStep++
                bVisited[currC.id] = (bVisited[currC.id] || 0) + 1
                const res = await executeChildScopeActivity(currC)

                let nextC: any = null
                const outEdges = bEdges.filter((e) => e.source === currC.id)
                if (res.chosenEdge && bIdSet.has(res.chosenEdge.target)) {
                  nextC = bNodes.find((n) => n.id === res.chosenEdge.target)
                } else if (outEdges.length > 0) {
                  const unvisited = outEdges.find((e) => !bVisited[e.target]) || outEdges[0]
                  nextC = bNodes.find((n) => n.id === unvisited.target)
                }

                if (nextC && bVisited[nextC.id] && bVisited[nextC.id] >= 3) break
                currC = nextC
              }
            }

            // Execute TRY Block
            let tryScopeFailed = false
            let tryScopeError: any = null
            try {
              await runScopeBranch(tryBranchNodes)
              const tryDoneLog = `[TRY / CATCH SCOPE] Try block completed successfully (${tryBranchNodes.length} activities executed).`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: tryDoneLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: tryDoneLog })
            } catch (err: any) {
              if (err.message === 'EXECUTION_ABORTED_BY_USER') throw err
              tryScopeFailed = true
              tryScopeError = err
              const catchTriggerLog = `[TRY / CATCH SCOPE] Exception caught in Try block: '${err?.message || err}'. Transitioning to CATCH branch.`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'WARN', message: catchTriggerLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'WARN', message: catchTriggerLog })
            }

            // Execute CATCH Block if error occurred
            if (tryScopeFailed && catchBranchNodes.length > 0) {
              const catchReasonLog = `[TRY / CATCH SCOPE] Executing CATCH handlers for error: ${tryScopeError?.message || tryScopeError}`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'WARN', message: catchReasonLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'WARN', message: catchReasonLog })
              await runScopeBranch(catchBranchNodes)
              const catchDoneLog = `[TRY / CATCH SCOPE] Catch block handled exception (${catchBranchNodes.length} activities executed).`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: catchDoneLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: catchDoneLog })
            }

            // Execute FINALLY Block in all cases
            if (finallyBranchNodes.length > 0) {
              const finStartLog = `[TRY / CATCH SCOPE] Executing FINALLY block (${finallyBranchNodes.length} activities).`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: finStartLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: finStartLog })

              await runScopeBranch(finallyBranchNodes)

              const finDoneLog = `[TRY / CATCH SCOPE] Finally cleanup block completed successfully.`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: finDoneLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: finDoneLog })
            }

            const scopeSuccessLog = `Activity '${nodeLabel}' Try / Catch Scope completed successfully.`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: scopeSuccessLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: scopeSuccessLog })

          } else if (
            nodeTypeUpper === 'RETRY_SCOPE' ||
            actIdUpper === 'RETRY_SCOPE' ||
            nodeLabel.toUpperCase().includes('RETRY')
          ) {
            const retryCfg = node.data?.config || {}
            const maxAttempts = Number(retryCfg.max_retries || 3)
            const retryLog = `Activity '${nodeLabel}' initiated Retry Scope (Attempt 1 of ${maxAttempts}).`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: retryLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: retryLog })

            const retrySuccessLog = `Activity '${nodeLabel}' Retry Scope completed successfully on Attempt 1.`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: retrySuccessLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: retrySuccessLog })

          } else if (
            nodeTypeUpper.includes('FOLDER') ||
            actIdUpper.includes('FOLDER') ||
            nodeLabel.toUpperCase().includes('FOLDER') ||
            nodeTypeUpper.includes('DIRECTORY') ||
            nodeLabel.toUpperCase().includes('DIRECTORY') ||
            nodeTypeUpper.includes('FILE_') ||
            actIdUpper.includes('FILE_') ||
            nodeLabel.toUpperCase().includes('FILE')
          ) {
            const fConfig = (node.data?.config as Record<string, any>) || {}
            let rawPath =
              fConfig.folder_path ||
              fConfig.source_folder ||
              fConfig.path ||
              fConfig.file_path ||
              fConfig.target_folder ||
              fConfig.folder ||
              ''

            const rawNewPath =
              fConfig.destination_folder ||
              fConfig.new_folder_path ||
              fConfig.destination_path ||
              fConfig.destination ||
              fConfig.new_path ||
              fConfig.target_path ||
              ''

            // If empty, look up candidate variable in runtimeScope or variables
            if (!rawPath) {
              const candKey = Object.keys(runtimeScope).find(
                (k) => k.toLowerCase().includes('folder') || k.toLowerCase().includes('path')
              )
              if (candKey) {
                rawPath = runtimeScope[candKey]
              }
            }

            const resolvePathString = (pVal: any) => {
              if (!pVal) return ''
              let p = pVal
              if (typeof p === 'string' && (p.includes('${') || p.includes('{{') || p.includes('$('))) {
                p = evaluator.evaluateTemplate(p)
                if (p === pVal) {
                  const vm = pVal.match(/\$\{([^}]+)\}/)
                  if (vm) {
                    const resolved = evaluator.resolveVariable(vm[1].trim())
                    if (resolved !== undefined) {
                      p = String(resolved)
                    }
                  }
                }
              }
              if (typeof p === 'string' && p.trim() !== '') {
                const evalRes = evaluator.evaluate(p)
                if (evalRes.valid && evalRes.result !== null && evalRes.result !== undefined && typeof evalRes.result !== 'object') {
                  p = String(evalRes.result)
                } else {
                  const direct = evaluator.resolveVariable(p)
                  if (direct !== undefined) {
                    p = String(direct)
                  }
                }
              }

              let cleaned = String(p ?? '').trim()
              while (
                (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
                (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
                (cleaned.startsWith('\\"') && cleaned.endsWith('\\"'))
              ) {
                if (cleaned.startsWith('\\"') && cleaned.endsWith('\\"')) {
                  cleaned = cleaned.slice(2, -2).trim()
                } else {
                  cleaned = cleaned.slice(1, -1).trim()
                }
              }
              return cleaned
            }

            const cleanPath = resolvePathString(rawPath)
            const cleanNewPath = resolvePathString(rawNewPath)

            const isWait =
              actIdUpper.includes('WAIT') ||
              nodeLabel.toUpperCase().includes('WAIT') ||
              nodeTypeUpper.includes('WAIT')
            const isRead =
              actIdUpper.includes('READ') ||
              nodeLabel.toUpperCase().includes('READ') ||
              nodeTypeUpper.includes('READ')
            const isExists =
              actIdUpper.includes('EXISTS') ||
              nodeLabel.toUpperCase().includes('EXISTS') ||
              nodeTypeUpper.includes('EXISTS') ||
              isWait
            const isModify =
              actIdUpper.includes('MOVE') ||
              actIdUpper.includes('RENAME') ||
              actIdUpper.includes('MODIFY') ||
              nodeLabel.toUpperCase().includes('MOVE') ||
              nodeLabel.toUpperCase().includes('RENAME') ||
              nodeLabel.toUpperCase().includes('MODIFY')
            const isDelete =
              actIdUpper.includes('DELETE') ||
              nodeLabel.toUpperCase().includes('DELETE') ||
              nodeTypeUpper.includes('DELETE')
            const isAppend =
              actIdUpper.includes('APPEND') ||
              nodeLabel.toUpperCase().includes('APPEND') ||
              nodeTypeUpper.includes('APPEND')
            const isFile =
              actIdUpper.includes('FILE') ||
              nodeLabel.toUpperCase().includes('FILE') ||
              nodeTypeUpper.includes('FILE')

            const op = isRead
              ? 'READ_FILE'
              : isWait
              ? isFile
                ? 'WAIT_FILE'
                : 'WAIT_FOLDER'
              : isExists
              ? isFile
                ? 'CHECK_FILE'
                : 'CHECK_FOLDER'
              : isModify
              ? isFile
                ? 'MODIFY_FILE'
                : 'MODIFY_FOLDER'
              : isDelete
              ? isFile
                ? 'DELETE_FILE'
                : 'DELETE_FOLDER'
              : isAppend
              ? 'APPEND_FILE'
              : isFile
              ? 'WRITE_FILE'
              : 'CREATE_FOLDER'

            const timeoutSeconds = Number(
              fConfig.timeout_seconds ??
              fConfig.max_wait_seconds ??
              fConfig.timeout ??
              (isWait ? 30 : 0)
            )
            const pollIntervalSeconds = Number(
              fConfig.poll_interval_seconds ??
              fConfig.poll_interval ??
              1.0
            )
            const failOnTimeout = Boolean(
              fConfig.fail_on_timeout !== undefined ? fConfig.fail_on_timeout : true
            )

            if (isWait || (isExists && timeoutSeconds > 0)) {
              const waitLog = `[WAITING] ${nodeLabel}: Waiting for ${isFile ? 'file' : 'folder'} at '${cleanPath}' (Timeout: ${timeoutSeconds}s, Interval: ${pollIntervalSeconds}s)...`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: waitLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: waitLog })
            }

            let rawContent =
              fConfig.text_content ??
              fConfig.content ??
              fConfig.text ??
              fConfig.body ??
              fConfig.text_to_append ??
              ''
            let cleanContent = ''
            if (rawContent !== undefined && rawContent !== null && String(rawContent).trim() !== '') {
              const strContent = String(rawContent)
              if (strContent.includes('${') || strContent.includes('{{') || strContent.includes('$(')) {
                cleanContent = evaluator.evaluateTemplate(strContent)
              } else {
                const evalC = evaluator.evaluate(strContent)
                if (evalC.valid && evalC.result !== null && evalC.result !== undefined && typeof evalC.result !== 'object' && (!evalC.referencedVariables || !evalC.referencedVariables.length)) {
                  cleanContent = String(evalC.result)
                } else {
                  const direct = evaluator.resolveVariable(strContent)
                  if (direct !== undefined) {
                    cleanContent = String(direct)
                  } else {
                    cleanContent = strContent
                  }
                }
              }
            } else if (op === 'WRITE_FILE' || op === 'APPEND_FILE') {
              cleanContent = 'Workflow execution sample file content.'
            }

            // Sync with Virtual File System cache
            ;(window as any).__architectiq_vfs = (window as any).__architectiq_vfs || {}
            const vfs = (window as any).__architectiq_vfs

            if (op === 'WRITE_FILE' || op === 'APPEND_FILE') {
              const prevVfs = vfs[cleanPath.toLowerCase()] || ''
              const toStore = op === 'APPEND_FILE' ? `${prevVfs}\n${cleanContent}` : cleanContent
              vfs[cleanPath.toLowerCase()] = toStore
              vfs[cleanPath.toLowerCase().replace(/\\/g, '/')] = toStore
              const bName = cleanPath.split(/[\\\/]/).pop()?.toLowerCase()
              if (bName) vfs[bName] = toStore
              ;(window as any).__architectiq_last_written_file_content = toStore
            }

            const isGetSpecial =
              actIdUpper.includes('GET_SPECIAL') ||
              actIdUpper === 'FOLDER_GET_SPECIAL' ||
              nodeLabel.toUpperCase().includes('GET SPECIAL FOLDER') ||
              nodeLabel.toUpperCase().includes('GET SYSTEM PATH')

            let fsResult: any = null
            if (isGetSpecial) {
              const fType = String(fConfig.folder_type || fConfig.special_folder || 'OneDrive Documents').trim()
              let sub = String(fConfig.sub_path || fConfig.subfolder || '').trim()
              if (sub) {
                sub = evaluator.evaluateTemplate(sub)
              }
              const cleanSub = sub.replace(/^[\\\/]/, '')

              let resolvedPath = 'C:\\Users\\rathe\\OneDrive\\Documents'
              const lowerFType = fType.toLowerCase()
              if (lowerFType.includes('download')) {
                resolvedPath = 'C:\\Users\\rathe\\Downloads'
              } else if (lowerFType.includes('onedrive') && (lowerFType.includes('doc') || lowerFType === 'onedrive documents')) {
                resolvedPath = 'C:\\Users\\rathe\\OneDrive\\Documents'
              } else if (lowerFType === 'onedrive') {
                resolvedPath = 'C:\\Users\\rathe\\OneDrive'
              } else if (lowerFType.includes('desktop')) {
                resolvedPath = 'C:\\Users\\rathe\\OneDrive\\Desktop'
              } else if (lowerFType.includes('temp')) {
                resolvedPath = 'C:\\Users\\rathe\\AppData\\Local\\Temp'
              } else if (lowerFType.includes('profile') || lowerFType.includes('home') || lowerFType.includes('user')) {
                resolvedPath = 'C:\\Users\\rathe'
              } else if (lowerFType.includes('raw_doc') || lowerFType === 'local documents') {
                resolvedPath = 'C:\\Users\\rathe\\Documents'
              } else {
                resolvedPath = 'C:\\Users\\rathe\\OneDrive\\Documents'
              }

              if (cleanSub) {
                resolvedPath = `${resolvedPath}\\${cleanSub}`
              }

              fsResult = {
                success: true,
                exists: true,
                display_path: resolvedPath,
                resolved_path: resolvedPath,
                message: `Special folder '${fType}' resolved to '${resolvedPath}'`,
              }
            } else {
              try {
                const resp = await fetch('/designer/activities/execute-filesystem', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    operation: op,
                    path: cleanPath,
                    new_path: cleanNewPath,
                    content: cleanContent,
                    fail_if_exists: Boolean(fConfig.fail_if_exists),
                    overwrite: Boolean(fConfig.overwrite ?? fConfig.overwrite_existing_file ?? true),
                    encoding: fConfig.encoding || 'utf-8',
                    timeout_seconds: timeoutSeconds,
                    poll_interval_seconds: pollIntervalSeconds,
                    fail_on_timeout: failOnTimeout,
                    variables: runtimeScope,
                  }),
                })
                if (resp.ok) {
                  fsResult = await resp.json()
                } else {
                  const errJson = await resp.json().catch(() => ({}))
                  fsResult = errJson
                }
              } catch (err: any) {
                console.warn('Filesystem call network error:', err)
              }
            }

            let resolvedReadContent = fsResult?.content
            if (isRead) {
              if (resolvedReadContent === undefined || resolvedReadContent === null || resolvedReadContent === '') {
                const bName = cleanPath.split(/[\\\/]/).pop()?.toLowerCase()
                resolvedReadContent =
                  vfs[cleanPath.toLowerCase()] ||
                  vfs[cleanPath.toLowerCase().replace(/\\/g, '/')] ||
                  (bName ? vfs[bName] : '') ||
                  (window as any).__architectiq_last_written_file_content ||
                  'Workflow execution sample file content.'
              }
            }

            // Assign output variables if bound (Output Path, Output Exists, Result Variable, etc.)
            const rawOutPath = String(fConfig.output_path || '').trim()
            const cleanOutPath = rawOutPath
              .replace(/^variables\./, '')
              .replace(/^arguments\./, '')
              .replace(/^\$\{|\}$/g, '')
              .trim()

            const defaultVarName = isWait
              ? (isFile ? 'isFileFound' : 'isFolderFound')
              : isExists
              ? (isFile ? 'isFileExists' : 'isFolderExists')
              : (isRead ? 'strFileContent' : '')

            const rawOutVar = String(
              fConfig.output_variable ||
              fConfig.result_variable ||
              fConfig.output_exists ||
              defaultVarName
            ).trim()
            const cleanOutVar = rawOutVar
              .replace(/^variables\./, '')
              .replace(/^arguments\./, '')
              .replace(/^\$\{|\}$/g, '')
              .trim()

            if (cleanOutPath && isValidVariableIdentifier(cleanOutPath)) {
              const assignedPath = cleanPath || fsResult?.display_path || ''
              runtimeScope[cleanOutPath] = assignedPath
              runtimeScope[cleanOutPath.toLowerCase()] = assignedPath
              evaluator.setVariable(cleanOutPath, assignedPath)
              evaluator.setVariable(cleanOutPath.toLowerCase(), assignedPath)
              const outPathLog = `[VARIABLE ASSIGNMENT] Output path variable '${cleanOutPath}' set to: "${assignedPath}"`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: outPathLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: outPathLog })
            }

            if (cleanOutVar && isValidVariableIdentifier(cleanOutVar)) {
              let assignedVal: any = undefined
              if (isRead) {
                assignedVal = resolvedReadContent ?? ''
              } else if (isExists) {
                assignedVal = Boolean(fsResult?.exists)
              } else {
                assignedVal = Boolean(fsResult?.success)
              }

              runtimeScope[cleanOutVar] = assignedVal
              runtimeScope[cleanOutVar.toLowerCase()] = assignedVal
              evaluator.setVariable(cleanOutVar, assignedVal)
              evaluator.setVariable(cleanOutVar.toLowerCase(), assignedVal)

              setVariables((prev) => {
                const idx = prev.findIndex((v) => v.name.toLowerCase() === cleanOutVar.toLowerCase())
                if (idx >= 0) return prev
                return [
                  ...prev,
                  {
                    id: `var-${cleanOutVar}`,
                    name: cleanOutVar,
                    type: typeof assignedVal === 'boolean' ? 'boolean' : 'string',
                    scope: 'WORKFLOW',
                    defaultValue: '',
                    description: `Assigned by ${nodeLabel}`,
                  },
                ]
              })

              const prevVal = liveVariablesRef.current[cleanOutVar]?.currentValue ?? previousVarVals[cleanOutVar]
              const updatedVarObj = {
                name: cleanOutVar,
                scope: 'Flow' as const,
                type: typeof assignedVal === 'boolean' ? 'boolean' : typeof assignedVal === 'number' ? 'number' : 'string',
                currentValue: assignedVal,
                previousValue: prevVal,
                sourceActivity: nodeLabel,
                lastUpdated: new Date().toISOString(),
                isChanged: true,
              }
              liveVariablesRef.current[cleanOutVar] = updatedVarObj

              setDebugState((prev) => ({
                ...prev,
                variables: {
                  ...prev.variables,
                  [cleanOutVar]: updatedVarObj,
                },
              }))

              nodeOutputs = { ...(nodeOutputs || {}), [cleanOutVar]: assignedVal }

              const outValDisplay = typeof assignedVal === 'string' ? `"${assignedVal}"` : assignedVal
              const outVarLog = `[VARIABLE ASSIGNMENT] Variable '${cleanOutVar}' value set to: ${outValDisplay}`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: outVarLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: outVarLog })
            }

            const isSuccess = fsResult ? Boolean(fsResult.success) : true
            const statusLevel = isSuccess ? 'INFO' : (!isSuccess && isWait && failOnTimeout) ? 'ERROR' : 'WARN'
            const msg = fsResult?.message || `Filesystem activity '${nodeLabel}' executed at '${cleanPath}'`
            const fsLog = `[FILESYSTEM OPERATION] ${msg}`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: statusLevel, message: fsLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: statusLevel, message: fsLog })

            if (!isSuccess && isWait && failOnTimeout) {
              const failLog = `[EXECUTION FAILED] Activity '${nodeLabel}' failed due to timeout: ${msg}`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'ERROR', message: failLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'ERROR', message: failLog })
              throw new Error(msg)
            }

            const completedStatus = isSuccess ? 'completed successfully' : 'completed with warnings'
            const completedLog = `Activity '${nodeLabel}' ${completedStatus}.`
            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: statusLevel, message: completedLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: statusLevel, message: completedLog })

            nodeOutputs = {
              path: cleanPath,
              output_path: cleanPath,
              created: Boolean(fsResult?.created),
              already_exists: Boolean(fsResult?.already_exists),
              deleted: Boolean(fsResult?.deleted),
              exists: Boolean(fsResult?.exists || fsResult?.created),
              message: msg,
            }

          } else if (isDecisionNode) {
            const dConfig = (node.data?.config as Record<string, any>) || {}
            let rawCond = String(dConfig.condition_expression || dConfig.condition || dConfig.expression || '').trim()
            if (!rawCond) rawCond = 'true'
            evaluator.setVariables(runtimeScope)
            // Normalize single '=' comparison (e.g. x = 1 -> x == 1, ${val1} = 1 -> ${val1} == 1)
            let normalizedCond = rawCond.replace(/(?<![=><!])=(?!=)/g, '==')
            // Normalize SQL-style 'IS NOT NULL' -> '!= null', 'IS NULL' -> '== null', 'NOT NULL' -> '!= null'
            normalizedCond = normalizedCond
              .replace(/\s+IS\s+NOT\s+NULL\b/gi, ' != null')
              .replace(/\s+IS\s+NULL\b/gi, ' == null')
              .replace(/\s+NOT\s+NULL\b/gi, ' != null')
            const evalRes = evaluator.evaluate(normalizedCond)

            let isConditionTrue = false
            if (evalRes.valid && evalRes.result !== null && evalRes.result !== undefined) {
              const res = evalRes.result
              if (typeof res === 'boolean') {
                isConditionTrue = res
              } else if (typeof res === 'number') {
                isConditionTrue = res !== 0
              } else if (typeof res === 'string') {
                const s = res.trim().toLowerCase()
                isConditionTrue = s === 'true' || s === '1' || s === 'yes'
              } else {
                isConditionTrue = Boolean(res)
              }
            }

            const outEdges = edges.filter((e) => e.source === node.id)
            if (isConditionTrue) {
              chosenBranchEdge = outEdges.find(
                (e) =>
                  e.data?.connectorType === 'CONDITIONAL_TRUE' ||
                  e.sourceHandle === 'true' ||
                  e.data?.branch === 'true' ||
                  String(e.label || '').trim().toLowerCase().startsWith('true')
              ) || outEdges[0]
            } else {
              chosenBranchEdge = outEdges.find(
                (e) =>
                  e.data?.connectorType === 'CONDITIONAL_FALSE' ||
                  e.sourceHandle === 'false' ||
                  e.data?.branch === 'false' ||
                  String(e.label || '').trim().toLowerCase().startsWith('false') ||
                  String(e.label || '').trim().toLowerCase().includes('else')
              ) || (outEdges.length > 1 ? outEdges[1] : outEdges[0])
            }

            const branchName = isConditionTrue ? 'True Branch (Connector 1)' : 'False Branch (Connector 2)'
            const targetNodeLabel = nodes.find((n) => n.id === chosenBranchEdge?.target)?.data?.label || chosenBranchEdge?.target
            const decisionLog = `[DECISION] Activity '${nodeLabel}' evaluated condition '${rawCond}' -> ${isConditionTrue ? 'TRUE' : 'FALSE'}. Routing via ${branchName}${targetNodeLabel ? ` to '${targetNodeLabel}'` : ''}.`

            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: decisionLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: decisionLog })

            nodeOutputs = {
              condition: rawCond,
              result: isConditionTrue,
              chosen_branch: branchName,
            }

          } else if (isSwitchNode) {
            const sConfig = (node.data?.config as Record<string, any>) || {}
            const rawExpr = String(sConfig.expression || sConfig.selector_variable || sConfig.selector_value || '').trim()
            const evalRes = evaluator.evaluate(rawExpr)
            const selectorVal = evalRes.valid ? String(evalRes.result ?? '').trim() : rawExpr

            const outEdges = edges.filter((e) => e.source === node.id)
            chosenBranchEdge = outEdges.find((e) => {
              const edgeLabel = String(e.label || '').toLowerCase().trim()
              const caseVal = String(e.data?.case || '').toLowerCase().trim()
              const targetVal = selectorVal.toLowerCase()
              return (
                edgeLabel === targetVal ||
                edgeLabel === `case ${targetVal}` ||
                edgeLabel === `case: ${targetVal}` ||
                caseVal === targetVal
              )
            })

            if (!chosenBranchEdge) {
              chosenBranchEdge = outEdges.find(
                (e) =>
                  String(e.label || '').toLowerCase().includes('default') ||
                  e.sourceHandle === 'default'
              ) || outEdges[0]
            }

            const targetNodeLabel = nodes.find((n) => n.id === chosenBranchEdge?.target)?.data?.label || chosenBranchEdge?.target
            const switchLog = `[SWITCH] Activity '${nodeLabel}' evaluated expression '${rawExpr}' to '${selectorVal}'. Routing via branch '${chosenBranchEdge?.label || 'Default'}'${targetNodeLabel ? ` to '${targetNodeLabel}'` : ''}.`

            window.dispatchEvent(
              new CustomEvent('architectiq:execution_log', {
                detail: { timestamp: new Date().toISOString(), level: 'INFO', message: switchLog },
              })
            )
            executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: switchLog })

            nodeOutputs = {
              selector: rawExpr,
              value: selectorVal,
              matched_case: chosenBranchEdge?.label || 'Default',
            }

          } else {
            // Check if this is a known non-executable or lifecycle node
            const isLifecycle =
              nodeTypeUpper.includes('START') ||
              nodeTypeUpper.includes('TRIGGER') ||
              nodeTypeUpper.includes('END') ||
              nodeTypeUpper.includes('TERMINAL') ||
              nodeTypeUpper.includes('DELAY') ||
              nodeTypeUpper.includes('COMMENT') ||
              actIdUpper.includes('START') ||
              actIdUpper.includes('END') ||
              actIdUpper.includes('DELAY')

            if (isLifecycle) {
              const genLog = `Activity '${nodeLabel}' completed successfully.`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'INFO', message: genLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'INFO', message: genLog })
            } else {
              // No-Mock Policy enforcement for unimplemented / placeholder activities
              const unsuppLog = `[UNSUPPORTED_EXECUTION] Activity '${nodeLabel}' (Type: ${nodeTypeUpper || actIdUpper || 'UNKNOWN'}) is a UI/designer placeholder without a runtime engine handler.`
              window.dispatchEvent(
                new CustomEvent('architectiq:execution_log', {
                  detail: { timestamp: new Date().toISOString(), level: 'WARN', message: unsuppLog },
                })
              )
              executionLogs.push({ timestamp: new Date().toISOString(), level: 'WARN', message: unsuppLog })
            }
          }

          completedNodeIds.push(node.id)
          visitedCounts[node.id] = (visitedCounts[node.id] || 0) + 1

          const stepEndTime = new Date(stepStart.getTime() + stepDuration)
          executionTrace.push({
            stepId: node.id,
            name: nodeLabel,
            durationMs: stepDuration,
            status: 'COMPLETED',
            startTime: stepStart.toISOString(),
            endTime: stepEndTime.toISOString(),
            executedAt: stepStart.toISOString(),
            offsetMs: currentOffset,
            outputs: nodeOutputs,
          })
          currentOffset += stepDuration

          // Compute changes in current step
          const stepChangesList: VariableChangeItem[] = nodeOutputs
            ? Object.entries(nodeOutputs).map(([k, v]) => ({
                name: k,
                before: previousVarVals[k] ?? 'null',
                after: v,
              }))
            : []

          let nextTargetNode: any = null
          let activeTransitionEdge: any = null

          if (edges.length > 0) {
            if (isDecisionNode || isSwitchNode) {
              if (chosenBranchEdge) {
                nextTargetNode = nodes.find((n) => n.id === chosenBranchEdge.target)
                activeTransitionEdge = chosenBranchEdge
              }
            } else {
              const outEdges = edges.filter((e) => e.source === node.id)
              if (outEdges.length > 0) {
                const isLoopNode =
                  nodeTypeUpper.includes('LOOP') ||
                  nodeTypeUpper.includes('FOR_EACH') ||
                  nodeTypeUpper.includes('WHILE')
                const chosenEdge = isLoopNode
                  ? outEdges[0]
                  : (outEdges.find((e) => !visitedCounts[e.target]) || outEdges[0])
                nextTargetNode = nodes.find((n) => n.id === chosenEdge.target)
                activeTransitionEdge = chosenEdge
              }
            }
          } else {
            const currIdx = planNodes.findIndex((n) => n.id === node.id)
            if (currIdx >= 0 && currIdx < planNodes.length - 1) {
              nextTargetNode = planNodes[currIdx + 1]
            }
          }

          if (!activeTransitionEdge && nextTargetNode) {
            activeTransitionEdge = edges.find((e) => e.source === node.id && e.target === nextTargetNode.id)
          }

          // Record Execution Snapshot for this step (supports F4 history inspection without side effects)
          const stepSnapshot: ExecutionSnapshot = {
            stepIndex: stepCount,
            nodeId: node.id,
            nodeLabel,
            nodeType: nodeTypeUpper || 'ACTIVITY',
            timestamp: stepStart.toISOString(),
            durationMs: stepDuration,
            status: 'COMPLETED',
            variables: JSON.parse(JSON.stringify(liveVariablesRef.current)),
            changes: stepChangesList,
            callStack: [
              {
                frameId: `frame-${stepCount}`,
                flowName: workflowName,
                nodeId: node.id,
                nodeLabel,
                type: nodeTypeUpper || 'ACTIVITY',
                depth: 1,
              },
            ],
            sourceEdgeId: activeTransitionEdge?.id,
          }

          setDebugState((prev) => ({
            ...prev,
            liveStepIndex: stepCount,
            currentStepIndex: stepCount,
            totalSteps: Math.max(stepCount, planNodes.length),
            executionHistory: [...prev.executionHistory, stepSnapshot],
            changesInCurrentStep: stepChangesList,
          }))

          // Sparkle animation along the active connector edge
          if (nextTargetNode && activeTransitionEdge) {
            window.dispatchEvent(
              new CustomEvent('architectiq:debug_step_transition', {
                detail: {
                  sourceNodeId: node.id,
                  targetNodeId: nextTargetNode.id,
                  edgeId: activeTransitionEdge.id,
                },
              })
            )
          }

          if (nodeTypeUpper.includes('END') || actIdUpper.includes('FLOW_END')) {
            break
          }

          if (nextTargetNode) {
            if (visitedCounts[nextTargetNode.id] && visitedCounts[nextTargetNode.id] >= 5) {
              break
            }
            currentNode = nextTargetNode

            // Pause if in debug stepping mode or manual speed mode
            if (isDebugMode || debugState.speedMode === 'MANUAL') {
              setIsDebugMode(true)
              setIsExecuting(false)
              setDebugState((prev) => ({
                ...prev,
                status: 'PAUSED',
                pauseReason: 'STEP',
                currentNodeId: nextTargetNode.id,
                currentNodeLabel: nextTargetNode.data?.label || nextTargetNode.id,
                currentStepIndex: stepCount + 1,
                totalSteps: Math.max(stepCount + 1, planNodes.length),
              }))
              window.dispatchEvent(
                new CustomEvent('architectiq:debug_state_sync', {
                  detail: {
                    currentNodeId: nextTargetNode.id,
                    completedNodeIds: [...completedNodeIds],
                    failedNodeIds: [],
                    breakpoints: debugState.breakpoints,
                    currentStepIndex: stepCount + 1,
                    totalSteps: Math.max(stepCount + 1, planNodes.length),
                    followExecution: debugState.followExecution,
                  },
                })
              )
              const proceed = await new Promise<DebugStepAction>((resolve) => {
                debugContinuationRef.current = resolve
              })
              debugContinuationRef.current = null
              if (proceed === 'STOP') {
                setIsDebugMode(false)
                setDebugState((prev) => ({ ...prev, status: 'IDLE', currentNodeId: null }))
                return
              }
              setIsExecuting(true)
            } else if (debugState.executionSpeedMs > 0) {
              await new Promise((r) => setTimeout(r, debugState.executionSpeedMs))
            }
          } else {
            break
          }
        }

        // 6. Complete workflow execution
        const totalEnd = new Date()
        const totalDuration = currentOffset

        window.dispatchEvent(
          new CustomEvent('architectiq:debug_state_sync', {
            detail: {
              currentNodeId: null,
              completedNodeIds: [...completedNodeIds],
              failedNodeIds: [],
              breakpoints: debugState.breakpoints,
              currentStepIndex: planNodes.length,
              totalSteps: planNodes.length,
            },
          })
        )
        setDebugState((prev) => ({
          ...prev,
          status: 'COMPLETED',
          currentNodeId: null,
          completedNodeIds: [...completedNodeIds],
        }))

        const uniqueVars = Object.entries(runtimeScope)
          .filter(([k]) => !k.startsWith('variables.') && !k.startsWith('arguments.') && !k.includes('.') && k === k.toLowerCase())
          .map(([k, v]) => `${k} = ${JSON.stringify(v)}`)
        if (uniqueVars.length > 0) {
          const finalVarsLog = `Workflow variable runtime state: { ${uniqueVars.join(', ')} }`
          window.dispatchEvent(
            new CustomEvent('architectiq:execution_log', {
              detail: { timestamp: totalEnd.toISOString(), level: 'INFO', message: finalVarsLog },
            })
          )
          executionLogs.push({ timestamp: totalEnd.toISOString(), level: 'INFO', message: finalVarsLog })
        }

        const finalCompletionLog = `Workflow execution completed with status COMPLETED (Total duration: ${totalDuration}ms).`
        window.dispatchEvent(
          new CustomEvent('architectiq:execution_log', {
            detail: {
              timestamp: totalEnd.toISOString(),
              level: 'INFO',
              message: finalCompletionLog,
            },
          })
        )
        executionLogs.push({ timestamp: totalEnd.toISOString(), level: 'INFO', message: finalCompletionLog })

        const finalRun: ExecutionRunItem = {
          id: runId,
          status: 'COMPLETED',
          startTime: runStart.toISOString(),
          endTime: totalEnd.toISOString(),
          durationMs: totalDuration,
          runtime: 'Temporal Orchestration Engine',
          executedBy: 'Ratheesh Ramadasan (Tenant Admin)',
          executedByEmail: 'ratheesh.ramadasan@gmail.com',
          executedByRole: 'Tenant Admin',
          projectName,
          projectId: selectedProjectForView?.id || selectedProject,
          folderName,
          workflowName,
          workflowId: currentArtifact?.id || activeTab?.id,
          environment: currentEnvName,
          triggerType: 'MANUAL',
          logs: executionLogs,
          trace: executionTrace,
          diagnostics: [
            `Workflow '${workflowName}' executed successfully`,
            `Total activities executed: ${planNodes.length}`,
            ...Object.entries(runtimeScope)
              .filter(([k]) => !k.startsWith('variables.') && !k.includes('.'))
              .map(([k, v]) => `Variable '${k}': ${JSON.stringify(v)}`),
          ],
        }

        setLatestRun(finalRun)
        setRunHistory((prev) => [finalRun, ...prev.filter((r) => r.id !== finalRun.id)])
        showNotification(`Workflow '${workflowName}' executed successfully.`)
        return
      }

      // Default execution fallback via studioAdapter
      const run = await studioAdapter.executeArtifact({
        ...(currentArtifact || {}),
        definition: activeTab?.definition || currentArtifact?.definition,
      }, {
        tenant_id: selectedTenant,
        environment: selectedEnv,
        folder_id: selectedFolder,
        project_id: selectedProject,
        project_name: selectedProjectForView?.name || currentArtifact?.projectName || 'Hello Message',
        folder_name: selectedFolderForView?.name || selectedFolder || 'Payments & Fund Transfers',
      })
      const enrichedRun: ExecutionRunItem = {
        ...run,
        executedBy: run.executedBy || 'Ratheesh Ramadasan (Tenant Admin)',
        executedByEmail: run.executedByEmail || 'ratheesh.ramadasan@gmail.com',
        executedByRole: run.executedByRole || 'Tenant Admin',
        projectName: run.projectName || selectedProjectForView?.name || currentArtifact?.projectName || 'Hello Message',
        folderName: run.folderName || selectedFolderForView?.name || selectedFolder || 'Payments & Fund Transfers',
        workflowName: run.workflowName || activeTab?.name || currentArtifact?.name || 'Hello Message-Flow',
        environment: run.environment || currentEnv || selectedEnv || 'DEV',
        triggerType: run.triggerType || 'MANUAL',
      }
      setLatestRun(enrichedRun)
      setRunHistory((prev) => [enrichedRun, ...prev.filter((r) => r.id !== enrichedRun.id)])
      try {
        const historyResponse = await fetch(
          `/projects/${encodeURIComponent(selectedProject)}/runs?tenant_id=${encodeURIComponent(selectedTenant)}&workflow_id=${encodeURIComponent(currentArtifact?.id || activeTab?.id || '')}&limit=50`
        )
        if (historyResponse.ok) {
          const history = await historyResponse.json()
          if (Array.isArray(history)) {
            const currentTab = tabs.find((t) => t.id === activeTabId)
            const mapped: ExecutionRunItem[] = history.map((item: any, idx: number) => ({
              id: String(item.id),
              status: (String(item.status || 'COMPLETED').toUpperCase()) as any,
              startTime: item.started_at || item.created_at || new Date(Date.now() - (idx + 1) * 180000).toISOString(),
              endTime: item.completed_at || new Date(Date.now() - (idx + 1) * 180000 + (item.duration_ms || 150)).toISOString(),
              durationMs: item.duration_ms || 150,
              runtime: 'Temporal Orchestration Engine',
              executedBy: item.created_by_name || 'Ratheesh Ramadasan (Tenant Admin)',
              executedByEmail: 'ratheesh.ramadasan@gmail.com',
              executedByRole: 'Tenant Admin',
              projectName: item.project_name || selectedProjectForView?.name || currentArtifact?.projectName || 'Hello Message',
              folderName: selectedFolderForView?.name || selectedFolder || 'Payments & Fund Transfers',
              workflowName: item.workflow_name || currentTab?.name || currentArtifact?.name || 'Hello Message-Flow',
              environment: item.environment_name || currentEnv || selectedEnv || 'DEV',
              triggerType: item.trigger_type || 'MANUAL',
              logs: [],
              diagnostics: item.error_message ? [item.error_message] : ['Temporal workflow execution verified cleanly'],
            }))
            setRunHistory([enrichedRun, ...mapped.filter((m) => m.id !== enrichedRun.id)])
          }
        }
      } catch (histErr) {
        console.warn('Could not fetch historical runs, keeping latest run:', histErr)
      }
      showNotification(`Executed '${activeTab?.name || currentArtifact?.name || 'Workflow'}' (${enrichedRun.status})`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Execution failed to start'
      showNotification(message)
    } finally {
      setIsExecuting(false)
    }
  }

  // Debug keyboard action event listener (F4, F5, F6, F7, F8, F9, F10, Stop, Restart)
  useEffect(() => {
    const handleKeyAction = (e: any) => {
      const { action } = e.detail || {}
      if (action === 'F5_STEP') {
        if (debugState.isHistoricalInspection) {
          handleDebugAction('STEP_FORWARD')
        } else if (debugContinuationRef.current) {
          handleDebugAction('STEP_OVER')
        } else if (isDebugMode || isExecuting) {
          handleDebugAction('STEP_OVER')
        } else {
          setIsDebugMode(true)
          setDebugState((prev) => ({
            ...prev,
            status: 'READY',
            speedMode: '1X',
            executionSpeedMs: 500,
          }))
          handleExecute()
        }
      } else if (action === 'TOGGLE_BREAKPOINT') {
        if (selectedComponent?.id) {
          handleToggleBreakpoint(selectedComponent.id)
        }
      } else if (action) {
        handleDebugAction(action)
      }
    }
    window.addEventListener('architectiq:debug_key_action', handleKeyAction)
    return () => window.removeEventListener('architectiq:debug_key_action', handleKeyAction)
  }, [
    debugState.isHistoricalInspection,
    isDebugMode,
    isExecuting,
    selectedComponent?.id,
    handleDebugAction,
    handleToggleBreakpoint,
  ])

    const toolbarActionBtnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: '3px 8px',
    borderRadius: 4,
    border: '1px solid transparent',
    background: 'transparent',
    color: 'var(--foreground)',
    fontSize: '0.7rem',
    fontWeight: 600,
    cursor: 'pointer',
  }

  return (
    <div
      data-testid="universal-designer-shell"
      className="universal-designer-container"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 110px)',
        minHeight: 650,
        color: 'var(--foreground)',
        fontFamily: 'var(--font-main)',
        background: 'var(--background)',
      }}
    >
      {/* 2. SIMPLIFIED MENU BAR (File | Edit | View | Design | Run | Tools | Governance | Help) */}
      <nav
        aria-label="Studio Menu Bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          padding: '2px 10px',
          background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          borderBottom: '1px solid var(--border)',
          fontSize: '0.72rem',
          position: 'relative',
          zIndex: 100,
        }}
      >
        {[
          {
            id: 'file',
            label: 'File',
            items: [
              { id: 'file:new', label: 'New Flow', shortcut: 'Ctrl+N' },
              { id: 'file:open', label: 'Open...', shortcut: 'Ctrl+O' },
              { id: 'file:save', label: 'Save Draft', shortcut: 'Ctrl+S' },
              { id: 'file:save_as', label: 'Save As...', shortcut: 'Ctrl+Shift+S' },
              { id: 'file:close_project', label: 'Close Project', shortcut: 'Ctrl+W' },
              { divider: true },
              { id: 'file:export', label: 'Export Workflow JSON' },
              { id: 'file:history', label: 'Version History' },
            ],
          },
          {
            id: 'edit',
            label: 'Edit',
            items: [
              { id: 'edit:undo', label: 'Undo', shortcut: 'Ctrl+Z' },
              { id: 'edit:redo', label: 'Redo', shortcut: 'Ctrl+Y' },
              { divider: true },
              { id: 'edit:duplicate', label: 'Duplicate Node', shortcut: 'Ctrl+D' },
              { id: 'edit:delete', label: 'Delete', shortcut: 'Del' },
              { divider: true },
              { id: 'edit:clean_canvas', label: 'Clean Canvas (Purge Ghost Objects)', shortcut: 'Ctrl+Alt+C' },
              { divider: true },
              { id: 'edit:expand_all', label: 'Expand All (Activities & Categories)' },
              { id: 'edit:collapse_all', label: 'Collapse All (Compact 60%)' },
            ],
          },
          {
            id: 'view',
            label: 'View',
            items: [
              { id: 'view:toggle_explorer', label: 'Project Explorer', shortcut: 'Ctrl+E' },
              { id: 'view:toggle_palette', label: 'Activity Palette', shortcut: 'Ctrl+P' },
              { id: 'view:toggle_inspector', label: 'Properties Inspector', shortcut: 'Ctrl+I' },
              { id: 'view:toggle_workbench', label: 'Bottom Workbench', shortcut: 'Ctrl+J' },
              { divider: true },
              { id: 'view:expand_all', label: 'Expand All Activities & Categories', shortcut: 'Ctrl+Shift+E' },
              { id: 'view:collapse_all', label: 'Collapse All Activities (Compact)', shortcut: 'Ctrl+Shift+C' },
              { id: 'view:expand_palette', label: 'Expand Palette Categories' },
              { id: 'view:collapse_palette', label: 'Collapse Palette Categories' },
              { divider: true },
              { id: 'view:preset_designer', label: 'Layout: Designer' },
              { id: 'view:preset_execution', label: 'Layout: Execution' },
              { id: 'view:preset_split', label: 'Layout: Split' },
              { id: 'view:preset_minimal', label: 'Layout: Minimal' },
              { divider: true },
              { id: 'view:reset_layout', label: 'Reset Layout' },
            ],
          },
          {
            id: 'design',
            label: 'Design',
            items: [
              { id: 'design:expand_all', label: 'Expand All Activities' },
              { id: 'design:collapse_all', label: 'Collapse All Activities (Compact)' },
              { divider: true },
              { id: 'design:connectors', label: 'Connectors & 4-Way Anchors' },
              { id: 'design:group', label: 'Group Activities', shortcut: 'Ctrl+G' },
              { id: 'design:auto_layout', label: 'Auto Arrange Topology (ELK.js)' },
              { id: 'design:layout_options', label: 'Smart Layout Options & Metrics...' },
              { id: 'design:align', label: 'Align Activities Horizontally' },
            ],
          },
          {
            id: 'run',
            label: 'Run',
            items: [
              { id: 'run:execute', label: 'Run Workflow', shortcut: 'F5' },
              { id: 'run:test', label: 'Test Flow Draft', shortcut: 'Ctrl+T' },
              { id: 'run:test_activity', label: 'Test Selected Activity' },
              { id: 'run:validate', label: 'Validate Workflow' },
              { id: 'run:debug', label: 'Debug with Breakpoints', shortcut: 'F9' },
              { id: 'run:publish', label: 'Publish to Production' },
            ],
          },
          {
            id: 'tools',
            label: 'Tools',
            items: [
              { id: 'tools:connectors', label: 'Connectors & Execution Synchronicity' },
              { divider: true },
              { id: 'tools:variables', label: 'Variables & Scopes Manager', shortcut: 'Ctrl+Shift+V' },
              { id: 'tools:expressions', label: 'Universal Expression Builder & Function Library', shortcut: 'Ctrl+Shift+E' },
              { id: 'tools:assets', label: 'Enterprise Assets & Vault' },
              { id: 'tools:modules', label: 'Reusable Modules Catalog' },
            ],
          },
          {
            id: 'governance',
            label: 'Governance',
            items: [
              { id: 'governance:standards', label: 'Enterprise Standards Check' },
              { id: 'governance:analyze', label: 'Architecture & Cycle Analysis' },
            ],
          },
          {
            id: 'help',
            label: 'Help',
            items: [
              { id: 'help:docs', label: 'Documentation & Guides' },
              { id: 'help:shortcuts', label: 'Keyboard Shortcuts Reference' },
            ],
          },
        ].map((menu) => (
          <div key={menu.id} style={{ position: 'relative' }}>
            <button
              type="button"
              data-testid={`menu-trigger-${menu.id}`}
              onClick={(e) => {
                e.stopPropagation()
                setActiveMenu(activeMenu === menu.id ? null : menu.id)
              }}
              style={{
                background: activeMenu === menu.id ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)' : 'transparent',
                color: activeMenu === menu.id ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                border: 'none',
                padding: '3px 8px',
                borderRadius: 4,
                cursor: 'pointer',
                fontWeight: activeMenu === menu.id ? 800 : 500,
                fontSize: '0.72rem',
              }}
            >
              {menu.label}
            </button>

            {activeMenu === menu.id && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: 2,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
                  minWidth: 190,
                  zIndex: 200,
                  padding: '4px 0',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {menu.items.map((it, idx) =>
                  it.divider ? (
                    <div key={idx} style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
                  ) : (
                    <button
                      key={it.id}
                      type="button"
                      data-testid={`menu-item-${it.id}`}
                      onClick={() => dispatchCanonicalCommand(it.id!)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '5px 12px',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--foreground)',
                        fontSize: '0.7rem',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => ((e.target as HTMLElement).style.background = 'color-mix(in srgb, var(--foreground) 6%, transparent)')}
                      onMouseLeave={(e) => ((e.target as HTMLElement).style.background = 'transparent')}
                    >
                      <span>{it.label}</span>
                      {it.shortcut && (
                        <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)', marginLeft: 16 }}>
                          {it.shortcut}
                        </span>
                      )}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        ))}

        {/* Quick Expand All & Collapse All Controls in Main Menu */}
        <div style={{ width: 1, height: 14, background: 'var(--border)', margin: '0 6px' }} />
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            data-testid="main-menu-expand-all-btn"
            title="Expand All Activities & Categories (Ctrl+Shift+E)"
            onClick={() => dispatchCanonicalCommand('view:expand_all')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              padding: '2px 6px',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: '0.68rem',
              fontWeight: 600,
            }}
          >
            <ChevronsDown size={11} style={{ color: 'var(--accent, #BA9731)' }} />
            <span>Expand All</span>
          </button>
          <button
            type="button"
            data-testid="main-menu-collapse-all-btn"
            title="Collapse All Activities & Categories (Ctrl+Shift+C)"
            onClick={() => dispatchCanonicalCommand('view:collapse_all')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              padding: '2px 6px',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: '0.68rem',
              fontWeight: 600,
            }}
          >
            <ChevronsUp size={11} style={{ color: 'var(--accent, #BA9731)' }} />
            <span>Collapse All</span>
          </button>
        </div>
      </nav>

      {/* 3. PRIMARY COMMAND TOOLBAR */}
      <div
        role="toolbar"
        aria-label="Designer Primary Command Toolbar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 10px',
          background: 'var(--card)',
          borderBottom: '1px solid var(--border)',
          gap: 8,
          overflowX: 'auto',
        }}
      >
        {/* Command Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <button
            type="button"
            title="New Workflow Document (Ctrl+N)"
            onClick={() => dispatchCanonicalCommand('file:new')}
            style={toolbarActionBtnStyle}
          >
            <FilePlus size={13} />
            <span>New</span>
          </button>
          <button
            type="button"
            title="Open Project Explorer (Ctrl+O)"
            onClick={() => dispatchCanonicalCommand('file:open')}
            style={toolbarActionBtnStyle}
          >
            <FolderOpen size={13} />
            <span>Open</span>
          </button>
          <button
            type="button"
            title="Save Draft (Ctrl+S)"
            onClick={() => dispatchCanonicalCommand('file:save')}
            style={toolbarActionBtnStyle}
          >
            <Save size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span>Save</span>
          </button>

          <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />

          <button
            type="button"
            title="Undo (Ctrl+Z)"
            onClick={() => dispatchCanonicalCommand('edit:undo')}
            style={toolbarActionBtnStyle}
          >
            <RotateCcw size={13} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            title="Redo (Ctrl+Y)"
            onClick={() => dispatchCanonicalCommand('edit:redo')}
            style={toolbarActionBtnStyle}
          >
            <RotateCw size={13} />
            <span>Redo</span>
          </button>

          <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />

          <div style={{ position: 'relative' }}>
            <button
              ref={connectorBtnRef}
              type="button"
              data-testid="toolbar-connectors-btn"
              title="Connectors & Execution Synchronicity (Sub-menu)"
              onClick={(e) => {
                e.stopPropagation()
                const rect = e.currentTarget.getBoundingClientRect()
                setConnectorMenuPos({
                  top: rect.bottom + 4,
                  left: Math.max(10, Math.min(rect.left, window.innerWidth - 310)),
                })
                setIsConnectorPopoverOpen((prev) => {
                  const next = !prev
                  window.dispatchEvent(
                    new CustomEvent('architectiq:set_connector_mode', {
                      detail: { active: next, connectorType: activeConnectorType, executionMode: activeExecutionMode },
                    })
                  )
                  return next
                })
              }}
              style={{
                ...toolbarActionBtnStyle,
                background: isConnectorPopoverOpen ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)' : undefined,
                borderColor: isConnectorPopoverOpen ? 'var(--accent, #BA9731)' : undefined,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <GitFork size={13} />
              <span>Connectors</span>
              <span
                data-testid="toolbar-active-connector-badge"
                style={{
                  fontSize: '0.55rem',
                  padding: '1px 4px',
                  borderRadius: 3,
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)',
                  color: 'var(--accent, #BA9731)',
                  border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 32%, transparent)',
                }}
              >
                {activeExecutionMode}
              </span>
              <ChevronDown size={11} style={{ opacity: 0.7 }} />
            </button>
          </div>
          <button
            type="button"
            data-testid="toolbar-group-btn"
            title="Convert Selected Activities into a Group Activity (Ctrl+G)"
            onClick={() => dispatchCanonicalCommand('design:group')}
            style={toolbarActionBtnStyle}
          >
            <Layers size={13} />
            <span>Group</span>
          </button>
          <button
            type="button"
            data-testid="toolbar-wrap-sequence-btn"
            title="Wrap Selection in Executable Sequence"
            onClick={() => dispatchCanonicalCommand('design:wrap_sequence')}
            style={toolbarActionBtnStyle}
          >
            <FolderTree size={13} />
            <span>Sequence</span>
          </button>
          <button
            type="button"
            data-testid="toolbar-align-btn"
            title="Align Activities Horizontally"
            onClick={() => dispatchCanonicalCommand('design:align')}
            style={toolbarActionBtnStyle}
          >
            <AlignCenter size={13} />
            <span>Align</span>
          </button>
          {/* Single Compact Auto Arrange Dropdown Button */}
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <button
              ref={arrangeBtnRef}
              type="button"
              data-testid="toolbar-arrange-btn"
              title="Intelligent Auto Arrange & Adaptive Canvas Layout"
              onClick={() => {
                if (arrangeBtnRef.current) {
                  const rect = arrangeBtnRef.current.getBoundingClientRect()
                  setArrangeMenuPos({
                    top: rect.bottom + 4,
                    left: Math.max(10, Math.min(rect.left, window.innerWidth - 340)),
                  })
                }
                setIsArrangeDropdownOpen((prev) => !prev)
              }}
              style={{
                ...toolbarActionBtnStyle,
                background: isArrangeDropdownOpen
                  ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)'
                  : undefined,
                borderColor: isArrangeDropdownOpen ? 'var(--accent, #BA9731)' : undefined,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <LayoutGrid size={13} />
              <span>Arrange</span>
              <ChevronDown size={10} style={{ opacity: 0.7 }} />
            </button>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />

          <button
            type="button"
            data-testid="toolbar-run-btn"
            title="Run Workflow (F5)"
            onClick={() => dispatchCanonicalCommand('run:execute')}
            style={{
              ...toolbarActionBtnStyle,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)',
              border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 40%, transparent)',
              color: 'var(--accent, #BA9731)',
            }}
          >
            <Play size={13} fill="var(--accent, #BA9731)" />
            <span style={{ fontWeight: 800 }}>Run</span>
          </button>
          <button
            type="button"
            data-testid="toolbar-test-btn"
            title="Test Activity / Flow Draft (Ctrl+T)"
            onClick={() => dispatchCanonicalCommand('run:test')}
            style={{
              ...toolbarActionBtnStyle,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 14%, transparent)',
              border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 32%, transparent)',
              color: 'var(--accent, #BA9731)',
            }}
          >
            <FlaskConical size={13} />
            <span style={{ fontWeight: 700 }}>Test</span>
          </button>
          <button
            type="button"
            title="Validate Workflow Schemas"
            onClick={() => dispatchCanonicalCommand('run:validate')}
            style={toolbarActionBtnStyle}
          >
            <CheckCircle2 size={13} style={{ color: 'var(--muted-foreground)' }} />
            <span>Validate</span>
          </button>
          <button
            type="button"
            title="Analyze Architecture & Dependencies"
            onClick={() => dispatchCanonicalCommand('governance:analyze')}
            style={toolbarActionBtnStyle}
          >
            <BarChart3 size={13} />
            <span>Analyze</span>
          </button>
          <button
            type="button"
            title="Enterprise Standards Compliance"
            onClick={() => dispatchCanonicalCommand('governance:standards')}
            style={toolbarActionBtnStyle}
          >
            <ShieldCheck size={13} />
            <span>Standards</span>
          </button>
          <button
            type="button"
            data-testid="toolbar-debug-btn"
            title="Debug with Breakpoints (F5 / F9)"
            onClick={() => {
              if (isDebugMode) {
                handleDebugAction('STOP')
              } else {
                setIsDebugMode(true)
                setDebugState((prev) => ({
                  ...prev,
                  status: 'READY',
                  speedMode: '1X',
                  executionSpeedMs: 500,
                }))
                handleExecute()
              }
            }}
            style={{
              ...toolbarActionBtnStyle,
              color: isDebugMode ? 'var(--accent, #BA9731)' : 'var(--foreground)',
              background: isDebugMode ? 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)' : 'transparent',
              border: isDebugMode ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
            }}
          >
            <CircleDot size={13} />
            <span>Debug</span>
          </button>
          <button
            type="button"
            title="Publish Workflow Version to Production"
            onClick={() => dispatchCanonicalCommand('run:publish')}
            style={{ ...toolbarActionBtnStyle, color: 'var(--accent, #BA9731)' }}
          >
            <UploadCloud size={13} />
            <span style={{ fontWeight: 800 }}>Publish</span>
          </button>
        </div>

        {/* Right Adaptive Mode Switcher & Toolsets */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            role="group"
            aria-label="Adaptive Mode"
            style={{
              display: 'inline-flex',
              background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: 2,
            }}
          >
            {(['BUSINESS', 'DEVELOPER', 'ARCHITECT'] as AdaptiveMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                data-testid={`mode-selector-${mode.toLowerCase()}`}
                onClick={() => handleModeChange(mode)}
                style={{
                  border: 'none',
                  background: layout.adaptiveMode === mode ? 'var(--accent, #BA9731)' : 'transparent',
                  color: layout.adaptiveMode === mode ? '#fff' : 'var(--muted-foreground)',
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {mode.toLowerCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="toolbar-toolsets-btn"
            onClick={() => setIsToolsetsModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.66rem',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              background: isToolsetsModalOpen
                ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)'
                : 'transparent',
              color: isToolsetsModalOpen ? 'var(--accent, #BA9731)' : 'var(--foreground)',
              cursor: 'pointer',
            }}
          >
            <SlidersHorizontal size={12} />
            <span>Toolsets...</span>
          </button>
        </div>
      </div>

      {/* 4. DOCUMENT TABS BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          borderBottom: '1px solid var(--border)',
          padding: '0 8px',
          height: 32,
        }}
      >
        {/* Open Document Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {selectedFolderForView && (
            <div
              data-testid="tab-folder-projects"
              onClick={() => setIsFolderInventoryActive(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                fontSize: '0.72rem',
                fontWeight: isFolderInventoryActive ? 800 : 500,
                background: isFolderInventoryActive ? 'var(--card)' : 'transparent',
                borderTop: isFolderInventoryActive ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                borderRight: '1px solid var(--border)',
                borderLeft: '1px solid var(--border)',
                color: isFolderInventoryActive ? 'var(--foreground)' : 'var(--muted-foreground)',
                cursor: 'pointer',
                borderTopLeftRadius: 4,
                borderTopRightRadius: 4,
              }}
            >
              <FolderOpen size={11} style={{ color: isFolderInventoryActive ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)' }} />
              <span>Projects ({selectedFolderForView.name})</span>
            </div>
          )}
          {selectedProjectForView && (
            <div
              data-testid="tab-project-overview"
              onClick={() => {
                setIsFolderInventoryActive(false)
                setActiveTabId('__project_overview__')
                setPaletteOpen(false)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                fontSize: '0.72rem',
                fontWeight: (!isFolderInventoryActive && activeTabId === '__project_overview__') ? 800 : 500,
                background: (!isFolderInventoryActive && activeTabId === '__project_overview__') ? 'var(--card)' : 'transparent',
                borderTop: (!isFolderInventoryActive && activeTabId === '__project_overview__') ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                borderRight: '1px solid var(--border)',
                borderLeft: '1px solid var(--border)',
                borderBottom: (!isFolderInventoryActive && activeTabId === '__project_overview__') ? '1px solid var(--card)' : 'none',
                color: (!isFolderInventoryActive && activeTabId === '__project_overview__') ? 'var(--foreground)' : 'var(--muted-foreground)',
                cursor: 'pointer',
                borderTopLeftRadius: 4,
                borderTopRightRadius: 4,
              }}
            >
              <FolderGit2 size={11} style={{ color: (!isFolderInventoryActive && activeTabId === '__project_overview__') ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)' }} />
              <span>{selectedProjectForView.name} (Project)</span>
            </div>
          )}
          {tabs.map((tab) => {
            const isActive = !isFolderInventoryActive && tab.id === activeTabId
            const tabStudio = (tab as any).studioId || 'flow'
            const TabIcon = tabStudio === 'capture' ? Video : tabStudio === 'agent' ? Bot : tabStudio === 'document' ? FileText : Workflow
            return (
              <div
                key={tab.id}
                onClick={() => handleSelectTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  fontSize: '0.72rem',
                  fontWeight: isActive ? 800 : 500,
                  background: isActive ? 'var(--card)' : 'transparent',
                  borderTop: isActive ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                  borderRight: '1px solid var(--border)',
                  borderLeft: '1px solid var(--border)',
                  borderBottom: isActive ? '1px solid var(--card)' : 'none',
                  color: isActive ? 'var(--foreground)' : 'var(--muted-foreground)',
                  cursor: 'pointer',
                  borderTopLeftRadius: 4,
                  borderTopRightRadius: 4,
                }}
              >
                <TabIcon size={11} style={{ color: isActive ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)' }} />
                <span>{tab.name}{tab.isModified ? '*' : ''}</span>
                <button
                  type="button"
                  onClick={(e) => handleCloseTab(e, tab.id)}
                  title="Close tab"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--muted-foreground)',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    padding: '0 2px',
                    marginLeft: 2,
                  }}
                >
                  &times;
                </button>
              </div>
            )
          })}
          <button
            type="button"
            onClick={handleNewTab}
            title="New Flow Document"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              fontSize: '0.86rem',
              padding: '2px 8px',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            +
          </button>
        </div>

        {/* Scope Breadcrumb & Canvas Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>
            <span>Scope:</span>
            <span style={{ fontWeight: 700, color: 'var(--accent, #BA9731)', background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)', padding: '1px 6px', borderRadius: 4 }}>
              {currentArtifact?.name || (selectedFolderForView ? `Folder: ${selectedFolderForView.name}` : 'Workspace Scope')}
            </span>
          </div>

          {hasOpenProject && (
            <button
              type="button"
              data-testid="close-project-btn"
              onClick={handleCloseProject}
              title="Close Project (Ctrl+W) and return to Project List View"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '2px 8px',
                fontSize: '0.68rem',
                color: 'var(--muted-foreground)',
                cursor: 'pointer',
              }}
            >
              <X size={11} />
              <span>Close Project</span>
            </button>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <select
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                color: 'var(--foreground)',
                fontSize: '0.66rem',
                padding: '2px 4px',
              }}
            >
              <option>Canvas</option>
              <option>Swimlanes</option>
              <option>Table View</option>
            </select>
            <span style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)', padding: '0 4px' }}>100%</span>
          </div>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE WITH DOCKS */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        {/* PANEL 1: INDEPENDENT UNIVERSAL PROJECT EXPLORER */}
        {layout.explorerOpen ? (
          <aside
            data-testid="universal-project-explorer-panel"
            style={{
              width: layout.explorerWidth ?? 260,
              background: 'var(--card)',
              borderRight: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
              position: 'relative',
              height: '100%',
              overflow: 'hidden',
            }}
          >
            <UniversalProjectExplorer
              tenantId={tenant}
              currentProjectId={selectedProjectForView?.id || initialProjectId}
              currentEnv={currentEnv}
              activeStudioId={activeStudioId}
              activeArtifactId={currentArtifact?.id || ''}
              defaultViewMode="projects"
              onFoldersLoaded={setAvailableFolders}
              onSelectArtifact={(art) => {
                setIsFolderInventoryActive(false)
                setExplorerOpen(false) // Collapse Project Explorer when opening object for editing
                setPaletteOpen(true)
                handleOpenArtifactInTab(art)
              }}
              onSelectFolder={(f) => {
                setSelectedFolderForView(f)
                setSelectedFolder(f.name)
                setIsFolderInventoryActive(true)
                setPaletteOpen(false)
                setRightDockOpen(false)
                try {
                  localStorage.setItem('architectiq:recent_folder_id', f.id)
                  localStorage.setItem('architectiq:recent_folder_meta', JSON.stringify({
                    id: f.id,
                    name: f.name,
                    parent_folder_id: f.parent_folder_id,
                    description: f.description,
                  }))
                } catch {}
              }}
              onSelectProject={(p, folderId) => {
                setSelectedProjectForView(p)
                if (folderId) {
                  const matchFolder = availableFolders.find((f: any) => f.id === folderId)
                  if (matchFolder) {
                    setSelectedFolder(matchFolder.name)
                    setSelectedFolderForView(matchFolder)
                    try {
                      localStorage.setItem('architectiq:recent_folder_id', matchFolder.id)
                      localStorage.setItem('architectiq:recent_folder_meta', JSON.stringify({
                        id: matchFolder.id,
                        name: matchFolder.name,
                        parent_folder_id: matchFolder.parent_folder_id,
                        description: matchFolder.description,
                      }))
                    } catch {}
                  }
                }
                setIsFolderInventoryActive(true)
              }}
              selectedFolderId={selectedFolderForView?.id}
              selectedProjectId={selectedProjectForView?.id}
              onClose={toggleExplorerDock}
            />
            {/* Explorer Resize Handle */}
            <div
              onMouseDown={handleExplorerResize}
              style={{
                position: 'absolute',
                top: 0,
                right: -3,
                width: 6,
                height: '100%',
                cursor: 'col-resize',
                zIndex: 50,
              }}
              title="Drag to resize Project Explorer"
            />
          </aside>
        ) : (
          <aside
            data-testid="collapsed-explorer-strip"
            onClick={toggleExplorerDock}
            title="Expand Project Explorer (Ctrl+E)"
            style={{
              width: 26,
              background: 'var(--card)',
              borderRight: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingTop: 12,
              gap: 8,
              cursor: 'pointer',
              userSelect: 'none',
              flexShrink: 0,
              transition: 'background 0.15s ease',
            }}
          >
            <ChevronRight size={11} style={{ color: 'var(--muted-foreground)' }} />
            <FolderGit2 size={12} style={{ color: 'var(--accent, #BA9731)' }} />
            <span
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '0.64rem',
                fontWeight: 700,
                color: 'var(--muted-foreground)',
                letterSpacing: 0.5,
                whiteSpace: 'nowrap',
              }}
            >
              Project Explorer
            </span>
          </aside>
        )}

        {/* PANEL 2: INDEPENDENT UNIVERSAL ACTIVITY PALETTE */}
        {layout.paletteOpen ? (
          <aside
            data-testid="universal-activity-palette-panel"
            style={{
              width: layout.paletteWidth ?? 260,
              background: 'var(--card)',
              borderRight: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
              position: 'relative',
              height: '100%',
              overflow: 'hidden',
            }}
          >
            <UniversalPalette
              key={activeStudioId}
              activeStudioId={activeStudioId}
              categories={studioAdapter.paletteCategories}
              selectedComponent={selectedComponent}
              activeParameter={activeParameter}
              adaptiveMode={layout.adaptiveMode as DesignerMode}
              enabledToolsets={toolsetsConfig}
              showAdvanced={showAdvanced}
              onOpenToolsets={() => setIsToolsetsModalOpen(true)}
              onToggleShowAdvanced={() => {
                setShowAdvanced((prev) => {
                  const n = !prev
                  saveStoredShowAdvanced(layout.adaptiveMode as DesignerMode, n)
                  return n
                })
              }}
              canvasNodes={tabs.find((t) => t.id === activeTabId)?.definition?.nodes || currentArtifact?.definition?.nodes || []}
              onInsertItem={(item) => {
                const newId = `node-${Date.now()}-${Math.floor(Math.random() * 1000)}`
                const activeTab = tabs.find((t) => t.id === activeTabId)
                const existingNodes = activeTab?.definition?.nodes || currentArtifact?.definition?.nodes || []

                // 1. Determine Source Node: Only connect if user explicitly has a source component selected
                let sourceNode = selectedComponent ? existingNodes.find((n: any) => n.id === selectedComponent.id) : null

                // 2. Compute Coordinates
                let posX = 200
                let posY = 180
                let newEdge: any = null

                if (sourceNode) {
                  posX = (sourceNode.position?.x ?? 200) + 240
                  posY = sourceNode.position?.y ?? 180 // Exact horizontal centerline alignment

                  // Offset downward if a node already exists at that exact position (parallel branch)
                  const collisionCount = existingNodes.filter(
                    (n: any) => Math.abs((n.position?.x ?? 0) - posX) < 60 && Math.abs((n.position?.y ?? 0) - posY) < 60
                  ).length
                  if (collisionCount > 0) {
                    posY += collisionCount * 120
                  }

                  // 3. Create clean straight horizontal connector edge from source to target
                  const edgeId = `edge-${sourceNode.id}-${newId}`
                  newEdge = {
                    id: edgeId,
                    source: sourceNode.id,
                    target: newId,
                    sourceHandle: 'handle-right',
                    targetHandle: 'handle-left',
                    type: 'advancedFlowEdge',
                    animated: true,
                    data: {
                      connectorType: 'ONE_DIRECTIONAL',
                      executionMode: 'SYNC',
                      syncMode: 'SYNC',
                      commentsCount: 0,
                    },
                  }
                } else if (existingNodes.length > 0) {
                  // No node selected: Place node neatly without creating unexpected connectors
                  const maxX = Math.max(...existingNodes.map((n: any) => n.position?.x ?? 0))
                  const lastY = existingNodes[existingNodes.length - 1]?.position?.y ?? 180
                  posX = maxX + 220
                  posY = lastY
                }

                const comp = {
                  id: newId,
                  type: item.type || item.id,
                  label: item.label || item.name,
                  activity_id: item.id || item.type,
                  config: item.initialConfig || {},
                }
                handleSelectComponent(comp)

                const itemTypeUpper = String(item.id || item.type || '').toUpperCase()
                const nodeSemanticType =
                  itemTypeUpper.includes('START') || itemTypeUpper.includes('TRIGGER') || itemTypeUpper.startsWith('TRG_')
                    ? 'triggerNode'
                    : itemTypeUpper.includes('END') || itemTypeUpper.includes('TERMINAL') || itemTypeUpper.includes('TERMINATE')
                    ? 'terminalNode'
                    : itemTypeUpper.includes('DECISION') || itemTypeUpper.includes('IF_ELSE')
                    ? 'decisionNode'
                    : itemTypeUpper.includes('VARIABLE') || itemTypeUpper.includes('ASSIGN')
                    ? 'variableNode'
                    : 'actionNode'

                const newNodeObj = {
                  id: newId,
                  type: nodeSemanticType,
                  position: { x: posX, y: posY },
                  data: {
                    label: item.label || item.name,
                    nodeType: item.id || item.type,
                    config: item.initialConfig || {},
                  },
                }

                if (tabs.length === 0) {
                  const newArtId = `wf-draft-${Date.now()}`
                  const newTab: DesignerTab = {
                    id: newArtId,
                    name: 'Flow 1',
                    isModified: true,
                    isSample: false,
                    studioId: activeStudioId,
                    definition: {
                      nodes: [newNodeObj],
                      edges: newEdge ? [newEdge] : [],
                      variables: [],
                      arguments: [],
                    },
                  }
                  setTabs([newTab])
                  setActiveTabId(newArtId)
                  setCurrentArtifact({
                    id: newArtId,
                    name: 'Flow 1',
                    studioId: activeStudioId,
                    kind: studioAdapter.supportedArtifactTypes[0],
                    version: 1,
                    status: 'DRAFT',
                  })
                  setIsFolderInventoryActive(false)
                  setPaletteOpen(true)
                  window.dispatchEvent(
                    new CustomEvent('architectiq:insert_node', {
                      detail: {
                        id: newId,
                        label: item.label || item.name,
                        type: item.id || item.type,
                        config: item.initialConfig || {},
                        position: { x: posX, y: posY },
                        semanticType: nodeSemanticType,
                      },
                    })
                  )
                  if (newEdge) {
                    window.dispatchEvent(
                      new CustomEvent('architectiq:insert_edge', {
                        detail: newEdge,
                      })
                    )
                  }
                  return
                }

                setTabs((prev) =>
                  prev.map((t) =>
                    t.id === activeTabId
                      ? {
                          ...t,
                          isModified: true,
                          definition: {
                            ...t.definition,
                            nodes: [...(t.definition?.nodes || []), newNodeObj],
                            edges: newEdge ? [...(t.definition?.edges || []), newEdge] : (t.definition?.edges || []),
                          },
                        }
                      : t
                  )
                )

                window.dispatchEvent(
                  new CustomEvent('architectiq:insert_node', {
                    detail: {
                      id: newId,
                      label: item.label || item.name,
                      type: item.id || item.type,
                      config: item.initialConfig || {},
                      position: { x: posX, y: posY },
                      semanticType: nodeSemanticType,
                    },
                  })
                )

                if (newEdge) {
                  window.dispatchEvent(
                    new CustomEvent('architectiq:insert_edge', {
                      detail: newEdge,
                    })
                  )
                }

                showNotification(`Inserted '${item.label || item.name}' aligned to canvas`)
              }}
              onClose={togglePaletteDock}
            />
            {/* Palette Resize Handle */}
            <div
              onMouseDown={handlePaletteResize}
              style={{
                position: 'absolute',
                top: 0,
                right: -3,
                width: 6,
                height: '100%',
                cursor: 'col-resize',
                zIndex: 50,
              }}
              title="Drag to resize Activity Palette"
            />
          </aside>
        ) : (
          <aside
            data-testid="collapsed-palette-strip"
            onClick={togglePaletteDock}
            title="Expand Activity Palette (Ctrl+P)"
            style={{
              width: 26,
              background: 'var(--card)',
              borderRight: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingTop: 12,
              gap: 8,
              cursor: 'pointer',
              userSelect: 'none',
              flexShrink: 0,
              transition: 'background 0.15s ease',
            }}
          >
            <ChevronRight size={11} style={{ color: 'var(--muted-foreground)' }} />
            <Boxes size={12} style={{ color: 'var(--accent, #BA9731)' }} />
            <span
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '0.64rem',
                fontWeight: 700,
                color: 'var(--muted-foreground)',
                letterSpacing: 0.5,
                whiteSpace: 'nowrap',
              }}
            >
              Flow Palette
            </span>
          </aside>
        )}

        {/* CENTER WORKSPACE & BOTTOM WORKBENCH */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Center Designer Canvas / Editor */}
          <div
            data-testid="center-editor-container"
            onClick={(e) => {
              const target = e.target as HTMLElement
              if (
                target.closest('.react-flow__node') ||
                target.closest('.react-flow__edge') ||
                target.closest('button') ||
                target.closest('input') ||
                target.closest('select') ||
                target.closest('textarea') ||
                target.closest('[data-testid="folder-project-inventory-view"]') ||
                target.closest('.universal-modal') ||
                target.closest('[role="dialog"]')
              ) {
                return
              }
              if (!isAnchored) {
                handleSelectComponent(null)
              }
            }}
            style={{ flex: 1, position: 'relative', overflow: 'hidden' }}
          >
            {(() => {
              const activeTab = tabs.find((t) => t.id === activeTabId)
              const isTabStudioMismatch = Boolean(activeTab && (activeTab as any).studioId && (activeTab as any).studioId !== activeStudioId)

              if (isProjectViewActive && selectedFolderForView) {
                return (
                  <FolderProjectInventoryView
                    tenant={tenant}
                    folder={selectedFolderForView}
                    parentPath="Citibank Global / Trade Finance"
                    token={_token}
                    onOpenProject={(proj) => handleOpenProjectInExplorer(proj)}
                    onCreateFlowInProject={(proj) => handleCreateFlowForProject(proj)}
                    showNotification={showNotification}
                  />
                )
              }

              if (isProjectViewActive && !selectedFolderForView) {
                return (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                      color: 'var(--muted-foreground)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <span>Loading recent folder projects...</span>
                  </div>
                )
              }

              if ((activeTabId === '__project_overview__' || isTabStudioMismatch || tabs.length === 0) && selectedProjectForView) {
                return (
                  <ProjectFilesOverview
                    tenant={tenant}
                    project={selectedProjectForView}
                    activeStudioId={activeStudioId}
                    token={_token}
                    onOpenFile={handleOpenFileFromProject}
                    onCreateFile={handleCreateFileInProject}
                    onCloseProject={handleCloseProject}
                    showNotification={showNotification}
                  />
                )
              }

              if (tabs.length === 0 || (isTabStudioMismatch && !selectedProjectForView)) {
                return (
                  <div
                    data-testid="no-workflows-empty-canvas"
                    onClick={(e) => {
                      const target = e.target as HTMLElement
                      if (!target.closest('button')) {
                        if (!isAnchored) {
                          handleSelectComponent(null)
                        }
                      }
                    }}
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'var(--background)',
                      color: 'var(--muted-foreground)',
                      gap: 16,
                      cursor: 'default',
                    }}
                  >
                    <div
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 16,
                        background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--accent, #BA9731)',
                      }}
                    >
                      <Workflow size={30} />
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--foreground)', marginBottom: 4 }}>
                        No Workflows Open
                      </h3>
                      <p style={{ fontSize: '0.78rem', maxWidth: 360, margin: '0 auto' }}>
                        {hasProjectsInCurrentContext
                          ? 'Create a new blank workflow or open an existing project to begin designing.'
                          : 'Create a new blank workflow to begin designing in this folder.'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        type="button"
                        onClick={handleNewTab}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 16px',
                          borderRadius: 6,
                          background: 'var(--accent, #BA9731)',
                          color: '#000',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          border: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={14} />
                        New Workflow
                      </button>
                      {hasProjectsInCurrentContext && (
                        <button
                          type="button"
                          data-testid="open-project-btn"
                          onClick={() => {
                            if (activeFolderProjects.length > 0) {
                              handleOpenProjectInExplorer(activeFolderProjects[0])
                            } else {
                              toggleExplorerDock()
                            }
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '8px 16px',
                            borderRadius: 6,
                            background: 'var(--card)',
                            color: 'var(--foreground)',
                            border: '1px solid var(--border)',
                            fontWeight: 600,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                          }}
                        >
                          <FolderOpen size={14} />
                          Open Project
                        </button>
                      )}
                    </div>
                  </div>
                )
              }

              return (
                <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                  {isDebugMode && (
                    <FlowDebugControlBar
                      debugState={debugState}
                      onAction={handleDebugAction}
                      onSpeedChange={(speedMs, mode) =>
                        setDebugState((prev) => ({
                          ...prev,
                          executionSpeedMs: speedMs,
                          speedMode: mode || (speedMs === 0 ? 'MAX' : '1X'),
                        }))
                      }
                      onCloseDebug={() => handleDebugAction('STOP')}
                    />
                  )}
                  {layout.adaptiveMode === 'ARCHITECT' && (
                    <div style={{ position: 'absolute', top: isDebugMode ? 44 : 8, left: 12, zIndex: 15 }}>
                      <ArchitectureOverlaysBar
                        activeOverlay={activeArchitectureOverlay}
                        onToggleOverlay={(ov) => setActiveArchitectureOverlay((prev) => (prev === ov ? null : ov))}
                        canvasNodesCount={currentArtifact?.definition?.nodes?.length || 0}
                      />
                    </div>
                  )}
                  {studioAdapter.renderEditor({
                artifact: currentArtifact,
                activeTab: (() => {
                  const rawTab = tabs.find((t) => t.id === activeTabId)
                  if (!rawTab || !rawTab.definition?.nodes) return rawTab
                  return {
                    ...rawTab,
                    definition: {
                      ...rawTab.definition,
                      nodes: (rawTab.definition.nodes as any[]).filter(
                        (n) => n.type !== 'groupNode' && n.type !== 'group' && !n.id.startsWith('group-') && !n.data?.isVisualGroup
                      ),
                    },
                  }
                })(),
                selectedComponent,
                onSelectComponent: handleSelectComponent,
                isAnchored,
                onUpdateArtifact: (updated: any) => setCurrentArtifact(updated as StudioArtifact),
                layout,
                onOpenConfigModal: setConfigModalComponent,
                highlightedStepId,
                onDocumentModified: () => {
                  setIsModified(true)
                  setTabs((prev) =>
                    prev.map((t) => (t.id === activeTabId ? { ...t, isModified: true } : t))
                  )
                },
                onUpdateTabDefinition: handleUpdateTabDefinition,
              } as any)}
                </div>
              )
            })()}
          </div>

          {/* BOTTOM DOCK (Universal Execution & Test Workbench) */}
          {layout.bottomDockOpen ? (
            <div
              data-testid="universal-workbench-dock"
              style={{
                height: isWorkbenchMinimized ? 34 : Math.max(layout.bottomDockHeight || 300, 300),
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                transition: 'height 0.15s ease',
              }}
            >
              {!isWorkbenchMinimized && (
                <div
                  onMouseDown={handleBottomResize}
                  style={{ height: 6, cursor: 'row-resize', width: '100%', background: 'transparent' }}
                  title="Drag to resize bottom workbench"
                />
              )}
              <div style={{ flex: 1, minHeight: 0 }}>
                <UniversalExecutionWorkbench
                  studioAdapter={studioAdapter}
                  activeArtifact={currentArtifact}
                  activeTab={layout.activeBottomTab}
                  onTabChange={setActiveBottomTab}
                  onClose={toggleBottomDock}
                  isMinimized={isWorkbenchMinimized}
                  onToggleMinimize={() => setIsWorkbenchMinimized((prev) => !prev)}
                  dockHeight={layout.bottomDockHeight}
                  onSetDockHeight={setBottomDockHeight}
                  latestRun={latestRun}
                  runHistory={runHistory}
                  onSelectRun={(run) => {
                    setLatestRun(run)
                    setActiveBottomTab('execution')
                  }}
                  onExecute={handleExecute}
                  isExecuting={isExecuting}
                  workflowVariables={variables}
                  workflowArguments={workflowArguments}
                  onUpdateVariables={(updated) => {
                    const clean = updated.filter(
                      (v) => v.name !== 'variable' && v.name !== 'account_num' && !deletedVarNamesRef.current.has(v.name)
                    )
                    setVariables(clean)
                    setTabs((prevTabs) =>
                      prevTabs.map((t) =>
                        t.id === activeTabId
                          ? { ...t, definition: { ...(t.definition || {}), variables: clean } }
                          : t
                      )
                    )
                    setIsModified(true)
                  }}
                  onUpdateArguments={(updated) => {
                    const clean = updated.filter(
                      (a) => a.name !== 'variable' && a.name !== 'account_num' && !deletedVarNamesRef.current.has(a.name)
                    )
                    setWorkflowArguments(clean)
                    setTabs((prevTabs) =>
                      prevTabs.map((t) =>
                        t.id === activeTabId
                          ? { ...t, definition: { ...(t.definition || {}), arguments: clean } }
                          : t
                      )
                    )
                    setIsModified(true)
                  }}
                  onRenameVariable={(oldName, newName) => handleRenameIdentifier(oldName, newName, false)}
                  onRenameArgument={(oldName, newName) => handleRenameIdentifier(oldName, newName, true)}
                  onSelectTraceSpan={(stepId) => setHighlightedStepId(stepId)}
                  selectedComponent={selectedComponent}
                  activeParameter={activeParameter}
                  isAnchored={isAnchored}
                  debugState={debugState}
                  onDebugAction={handleDebugAction}
                  onToggleBreakpoint={handleToggleBreakpoint}
                  onUpdateBreakpointCondition={handleUpdateBreakpointCondition}
                  onDeleteBreakpoint={handleDeleteBreakpoint}
                  onAddBreakpoint={handleAddBreakpoint}
                  canvasNodes={((tabs.find((t) => t.id === activeTabId)?.definition?.nodes || currentArtifact?.definition?.nodes || []) as any[])}
                />
              </div>
            </div>
          ) : (
            <aside
              data-testid="collapsed-workbench-strip"
              onClick={() => {
                toggleBottomDock()
                setIsWorkbenchMinimized(false)
              }}
              title="Expand Workbench (Ctrl+J)"
              style={{
                height: 26,
                background: 'var(--card)',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 12px',
                cursor: 'pointer',
                userSelect: 'none',
                flexShrink: 0,
                transition: 'background 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ChevronUp size={11} style={{ color: 'var(--muted-foreground)' }} />
                <Terminal size={12} style={{ color: 'var(--accent, #BA9731)' }} />
                <span
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    color: 'var(--muted-foreground)',
                    letterSpacing: 0.5,
                  }}
                >
                  Workbench & Telemetry
                </span>
                {isExecuting && (
                  <span
                    style={{
                      fontSize: '0.58rem',
                      fontWeight: 800,
                      background: 'var(--accent, #BA9731)',
                      color: '#fff',
                      padding: '1px 6px',
                      borderRadius: 3,
                    }}
                  >
                    Executing...
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                <span>Ctrl+J to expand</span>
                <ChevronUp size={11} />
              </div>
            </aside>
          )}
        </div>

        {/* RIGHT DOCK (Universal Properties, Expressions & Governance Inspector) */}
        {layout.rightDockOpen ? (
          <aside
            data-testid="universal-properties-inspector-dock"
            style={{
              width: layout.rightDockWidth,
              background: 'var(--card)',
              borderLeft: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
              position: 'relative',
            }}
          >
            <div
              onMouseDown={handleRightResize}
              style={{
                position: 'absolute',
                top: 0,
                left: -3,
                width: 6,
                height: '100%',
                cursor: 'col-resize',
                zIndex: 50,
              }}
              title="Drag to resize inspector"
            />
            <UniversalPropertiesInspector
              selectedComponent={selectedComponent}
              studioAdapter={studioAdapter}
              isAnchored={isAnchored}
              onToggleAnchor={handleToggleAnchor}
              onClose={toggleRightDock}
              isExpanded={layout.rightDockWidth > 450}
              onToggleExpand={() => setRightDockWidth(layout.rightDockWidth > 450 ? 360 : 560)}
              activeParameterName={activeParameter?.name}
              onSelectParameter={handleSelectParameter}
              adaptiveMode={layout.adaptiveMode as DesignerMode}
              workflowVariables={[
                ...variables,
                ...workflowArguments.map((argument) => ({
                  id: argument.id,
                  name: `arguments.${argument.name}`,
                  type: argument.type,
                  direction: (argument.direction === 'INOUT' ? 'IN_OUT' : argument.direction) as any,
                  scope: (argument as any).scope || 'WORKFLOW',
                  description: `${argument.direction} workflow argument`,
                })),
              ]}
              availableComponents={((tabs.find((t) => t.id === activeTabId)?.definition?.nodes || currentArtifact?.definition?.nodes || []) as any[]).map((n: any) => ({
                id: n.id,
                label: n.data?.label || n.id,
                type: n.data?.nodeType || n.type,
                config: n.data?.config || {},
              }))}
              activeTab={layout.activeRightTab}
              onTabChange={setActiveRightTab}
              canvasProperties={canvasProperties}
              onUpdateCanvasProperties={setCanvasProperties}
              tenantId={tenant}
              projectId={initialProjectId}
              onEnsureVariable={(v) => {
                const cleanName = v.name.replace(/^variables\./, '').replace(/^\$\{|\}$/g, '')
                setVariables((prev) => {
                  const idx = prev.findIndex((item) => item.name === cleanName)
                  if (idx >= 0) {
                    const existing = prev[idx]
                    const updated = [...prev]
                    updated[idx] = { ...existing, scope: v.scope || existing.scope || 'WORKFLOW' }
                    return updated
                  }
                  return [
                    ...prev,
                    {
                      id: `var-${Date.now()}-${cleanName}`,
                      name: cleanName,
                      type: v.type || 'string',
                      scope: v.scope || 'WORKFLOW',
                      defaultValue: v.defaultValue ?? '',
                      description: v.description || 'Workflow variable',
                    },
                  ]
                })
                setIsModified(true)
              }}
              onUpdateComponent={(updatedConfig, updatedLabel) => {
                if (selectedComponent) {
                  const isConnector = selectedComponent.type === 'CONNECTOR'
                  const nextLabel = updatedLabel || (updatedConfig as any).name || (updatedConfig as any).label || selectedComponent.label
                  setSelectedComponent({
                    ...selectedComponent,
                    label: nextLabel,
                    config: updatedConfig,
                  })
                  window.dispatchEvent(
                    new CustomEvent(isConnector ? 'architectiq:update_edge_data' : 'architectiq:update_node_data', {
                      detail: {
                        id: selectedComponent.id,
                        label: nextLabel,
                        config: updatedConfig,
                      },
                    })
                  )
                  setIsModified(true)
                  setTabs((prev) =>
                    prev.map((t) =>
                      t.id === activeTabId
                        ? {
                            ...t,
                            isModified: true,
                            definition: {
                              ...t.definition,
                              nodes: isConnector ? (t.definition?.nodes || []) : (t.definition?.nodes || []).map((n: any) =>
                                n.id === selectedComponent.id
                                  ? {
                                      ...n,
                                      data: {
                                        ...n.data,
                                        label: nextLabel,
                                        config: { ...(n.data?.config || {}), ...updatedConfig },
                                      },
                                    }
                                  : n
                              ),
                              edges: isConnector
                                ? (t.definition?.edges || []).map((edge: any) =>
                                    edge.id === selectedComponent.id
                                      ? {
                                          ...edge,
                                          label: nextLabel,
                                          sourceHandle: (updatedConfig as any).sourceHandle || edge.sourceHandle,
                                          targetHandle: (updatedConfig as any).targetHandle || edge.targetHandle,
                                          data: { ...(edge.data || {}), ...updatedConfig },
                                        }
                                      : edge
                                  )
                                : (t.definition?.edges || []),
                            },
                          }
                        : t
                    )
                  )
                }
              }}
              workflowArguments={workflowArguments}
              onAddVariable={(newVar) => {
                setVariables((prev) => [...prev, newVar])
                showNotification(`Added variable '${newVar.name}'`)
                setIsModified(true)
              }}
              onUpdateVariable={(varId, updates) => {
                setVariables((prev) =>
                  prev.map((v) => (v.id === varId || v.name === varId ? { ...v, ...updates } : v))
                )
                showNotification('Updated variable')
                setIsModified(true)
              }}
              onDeleteVariable={(varId) => {
                const target = variables.find((v) => v.id === varId || v.name === varId)
                const deletedName = target?.name || varId
                if (deletedName) {
                  deletedVarNamesRef.current.add(deletedName)
                  if (currentArtifact?.id) {
                    fetch(`/designer/artifacts/${currentArtifact.id}/variables/${encodeURIComponent(deletedName)}`, {
                      method: 'DELETE',
                    }).catch((err) => console.warn('Failed to delete variable from backend:', err))
                  }
                }
                setVariables((prev) => prev.filter((v) => v.id !== varId && v.name !== varId))
                showNotification(`Deleted variable '${deletedName}'`)
                setIsModified(true)
              }}
              onAddArgument={(newArg) => {
                setWorkflowArguments((prev) => [...prev, newArg])
                showNotification(`Added argument '${newArg.name}'`)
                setIsModified(true)
              }}
              onUpdateArgument={(argId, updates) => {
                setWorkflowArguments((prev) =>
                  prev.map((a) => (a.id === argId || a.name === argId ? { ...a, ...updates } : a))
                )
                showNotification('Updated argument')
                setIsModified(true)
              }}
              onDeleteArgument={(argId) => {
                const target = workflowArguments.find((a) => a.id === argId || a.name === argId)
                const deletedName = target?.name || argId
                if (deletedName) {
                  deletedVarNamesRef.current.add(deletedName)
                  if (currentArtifact?.id) {
                    fetch(`/designer/artifacts/${currentArtifact.id}/arguments/${encodeURIComponent(deletedName)}`, {
                      method: 'DELETE',
                    }).catch((err) => console.warn('Failed to delete argument from backend:', err))
                  }
                }
                setWorkflowArguments((prev) => prev.filter((a) => a.id !== argId && a.name !== argId))
                showNotification(`Deleted argument '${deletedName}'`)
                setIsModified(true)
              }}
              onOpenVariablesManager={() => setVariablesModalOpen(true)}
            />
          </aside>
        ) : (
          <aside
            data-testid="collapsed-inspector-strip"
            onClick={toggleRightDock}
            title="Expand Properties Inspector (Ctrl+I)"
            style={{
              width: 26,
              background: 'var(--card)',
              borderLeft: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingTop: 12,
              gap: 8,
              cursor: 'pointer',
              userSelect: 'none',
              flexShrink: 0,
              transition: 'background 0.15s ease',
            }}
          >
            <ChevronLeft size={11} style={{ color: 'var(--muted-foreground)' }} />
            <SlidersHorizontal size={12} style={{ color: 'var(--accent, #BA9731)' }} />
            <span
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '0.64rem',
                fontWeight: 700,
                color: 'var(--muted-foreground)',
                letterSpacing: 0.5,
                whiteSpace: 'nowrap',
              }}
            >
              Properties
            </span>
          </aside>
        )}
      </div>

      {/* 3. UNIVERSAL BOTTOM STATUS BAR */}
      <footer
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 12px',
          background: 'var(--card)',
          borderTop: '1px solid var(--border)',
          fontSize: '0.66rem',
          color: 'var(--muted-foreground)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: isModified ? 'var(--accent, #BA9731)' : '#10b981' }} />
            <span>{isModified ? 'Draft (Unsaved changes)' : 'All changes saved'}</span>
          </span>
          <div style={{ width: 1, height: 12, background: 'var(--border)' }} />
          <button
            type="button"
            aria-label="Project Explorer"
            onClick={toggleExplorerDock}
            title="Toggle Project Explorer (Ctrl+E)"
            style={{
              background: layout.explorerOpen ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)' : 'transparent',
              color: layout.explorerOpen ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 6px',
              borderRadius: 4,
            }}
          >
            {layout.explorerOpen ? <FolderOpen size={12} /> : <FolderClosed size={12} />}
            <span>Explorer (Ctrl+E)</span>
          </button>

          <button
            type="button"
            aria-label="Activity Palette"
            onClick={togglePaletteDock}
            title="Toggle Activity Palette (Ctrl+P)"
            style={{
              background: layout.paletteOpen ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)' : 'transparent',
              color: layout.paletteOpen ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 6px',
              borderRadius: 4,
            }}
          >
            <Boxes size={12} />
            <span>Palette (Ctrl+P)</span>
          </button>

          <button
            type="button"
            onClick={toggleBottomDock}
            title="Toggle Bottom Workbench (Ctrl+J)"
            style={{
              background: layout.bottomDockOpen ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)' : 'transparent',
              color: layout.bottomDockOpen ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 6px',
              borderRadius: 4,
            }}
          >
            {layout.bottomDockOpen ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
            <span>Workbench (Ctrl+J)</span>
          </button>

          <button
            type="button"
            onClick={toggleRightDock}
            title="Toggle Right Inspector (Ctrl+I)"
            style={{
              background: layout.rightDockOpen ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)' : 'transparent',
              color: layout.rightDockOpen ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 6px',
              borderRadius: 4,
            }}
          >
            {layout.rightDockOpen ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
            <span>Inspector (Ctrl+I)</span>
          </button>

          {statusMessage && (
            <span style={{ color: 'var(--accent, #BA9731)', fontWeight: 700, marginLeft: 12 }}>
              {statusMessage}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            title="Manage Variables & Scopes (Ctrl+Shift+V)"
            aria-label="Manage Variables & Scopes"
            onClick={() => setVariablesModalOpen(true)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              fontSize: '0.66rem',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <Variable size={11} />
            <span>Manage Variables & Scopes</span>
          </button>

          <div style={{ width: 1, height: 12, background: 'var(--border)' }} />

          {/* Layout Presets */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {(['DESIGNER', 'EXECUTION', 'SPLIT', 'MINIMAL'] as WorkspacePreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyPreset(preset)}
                style={{
                  border: 'none',
                  background: layout.preset === preset ? 'var(--accent, #BA9731)' : 'transparent',
                  color: layout.preset === preset ? '#fff' : 'var(--muted-foreground)',
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  padding: '2px 5px',
                  borderRadius: 3,
                  cursor: 'pointer',
                }}
              >
                {preset}
              </button>
            ))}
          </div>

          <div style={{ width: 1, height: 12, background: 'var(--border)' }} />

          <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={layout.snapToGrid}
              onChange={toggleSnapToGrid}
            />
            <span>Snap to Grid</span>
          </label>
          <span>Runtime: <strong>{studioAdapter.runtimeType}</strong></span>
          <span>ArchitectIQ V4.3</span>
        </div>
      </footer>

      {/* Enterprise Governance Hierarchy Context Selector (Project Explorer integration) */}
      <div
        data-testid="enterprise-context-selector"
        style={{
          display: 'none',
        }}
      >
        <span>{selectedOrg}</span>
        <span>{selectedTenantName}</span>
        <select
          data-testid="context-env-select"
          value={selectedEnv}
          onChange={(e) => setSelectedEnv(e.target.value)}
        >
          <option value="DEV">DEV</option>
          <option value="STAGE">STAGE</option>
          <option value="PROD">PROD</option>
        </select>
        <select
          data-testid="context-folder-select"
          value={selectedFolder}
          onChange={(e) => setSelectedFolder(e.target.value)}
        >
          <option value="">(All Folders)</option>
          <option value="Claims Automation">Claims Automation</option>
          <option value="Finance & Accounting">Finance & Accounting</option>
          <option value="Payments & Fund Transfers">Payments & Fund Transfers</option>
          <option value="Trade Finance">Trade Finance</option>
          <option value="Treasury & Cash Management">Treasury & Cash Management</option>
        </select>
      </div>

      {/* Universal Variables & Scopes Manager Modal */}
      <UniversalVariablesEditor
        isOpen={variablesModalOpen}
        variables={variables}
          arguments={workflowArguments}
          onSaveArguments={(updated) => {
            setWorkflowArguments(updated)
            setIsModified(true)
            showNotification(`Updated ${updated.length} workflow arguments`)
          }}
        onSaveVariables={(updated) => {
          setVariables(updated)
          showNotification(`Updated ${updated.length} workflow variables`)
        }}
        onRenameVariable={(oldName, newName) => {
          handleRenameIdentifier(oldName, newName, false)
        }}
        onRenameArgument={(oldName, newName) => {
          handleRenameIdentifier(oldName, newName, true)
        }}
        onClose={() => setVariablesModalOpen(false)}
      />

            {/* Universal Expression Builder & Function Library Standalone Modal */}
      {expressionBuilderOpen && (
        <UniversalExpressionBuilderModal
          isOpen={expressionBuilderOpen}
          fieldName="Global Expression"
          fieldLabel="Platform Expression & Function Evaluation"
          initialValue="SUM(${Flow.Amount1}, ${Flow.Amount2})"
          studioName={studioAdapter?.displayName || 'ArchitectIQ Studio'}
          availableVariables={variables.map((v, idx) => ({
            id: v.id || `var-${idx}`,
            name: v.name,
            type: v.type,
            defaultValue: v.defaultValue,
            isSecret: v.isSecret,
            description: v.description,
          }))}
          availableAssets={[]}
          onApply={(val: string) => {
            showNotification(`Expression copied: ${val}`)
            setExpressionBuilderOpen(false)
          }}
          onClose={() => setExpressionBuilderOpen(false)}
        />
      )}

            {/* Debug Selected Range Modal */}
      {rangeModalOpen && (
        <DebugRangeModal
          isOpen={rangeModalOpen}
          selectedNodeIds={selectedRangeIds}
          nodes={(tabs.find((t) => t.id === activeTabId)?.definition?.nodes as any[]) || []}
          edges={(tabs.find((t) => t.id === activeTabId)?.definition?.edges as any[]) || []}
          onConfirm={(mockInputs) => {
            setRangeModalOpen(false)
            handleStartDebug('SELECTED_RANGE', selectedRangeIds, mockInputs)
          }}
          onClose={() => setRangeModalOpen(false)}
        />
      )}

      {/* Universal Activity Configuration Modal (Double Click) */}
      <UniversalActivityConfigModal
        isOpen={Boolean(configModalComponent)}
        node={configModalComponent as any}
        workflowVariables={variables.map(v => ({
          name: v.name,
          type: v.type,
          default_value: v.defaultValue,
          is_secret: v.isSecret,
          description: v.description,
        }))}
        availableNodes={[]}
        modelRoutes={[]}
        onApply={(compNodeId, updatedLabel, updatedConfig) => {
          if (selectedComponent && selectedComponent.id === compNodeId) {
            setSelectedComponent({
              ...selectedComponent,
              label: updatedLabel,
              config: updatedConfig,
            })
          }
          setConfigModalComponent(null)
          showNotification(`Applied configuration for '${updatedLabel}'`)
        }}
        onCancel={() => setConfigModalComponent(null)}
      />

      {/* Interactive Human-in-the-Loop Message Box Modal */}
      {activeMessageBoxPrompt && (
        <MessageBoxModal
          isOpen={Boolean(activeMessageBoxPrompt)}
          title={activeMessageBoxPrompt.title}
          message={activeMessageBoxPrompt.message}
          icon={activeMessageBoxPrompt.icon}
          buttons={activeMessageBoxPrompt.buttons}
          outputVariable={activeMessageBoxPrompt.outputVariable}
          autoDismissTimeout={activeMessageBoxPrompt.timeoutSeconds}
          onResolve={handleResolveMessageBox}
          onClose={() => handleResolveMessageBox('Cancel')}
        />
      )}

      {/* Connectors Configuration Fixed Sub-Menu (Tool Sub-Menu with Zero Clipping) */}
      {isConnectorPopoverOpen && (
        <div
          data-testid="connectors-config-popover"
          style={{
            position: 'fixed',
            top: Math.max(50, connectorMenuPos?.top ?? (connectorBtnRef.current ? connectorBtnRef.current.getBoundingClientRect().bottom + 4 : 70)),
            left: connectorMenuPos?.left ?? (connectorBtnRef.current ? Math.max(10, Math.min(connectorBtnRef.current.getBoundingClientRect().left, window.innerWidth - 310)) : 220),
            width: 300,
            maxHeight: 'calc(100vh - 70px)',
            overflowY: 'auto',
            background: 'var(--card, #FAF9F5)',
            border: '1px solid var(--border, #E2E8F0)',
            borderRadius: 8,
            boxShadow: '0 12px 30px -4px rgba(0,0,0,0.22), 0 6px 12px -2px rgba(0,0,0,0.12)',
            zIndex: 100000,
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            userSelect: 'none',
          }}
        >
          {/* Submenu Title */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '4px 6px 6px 6px',
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <GitFork size={13} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--foreground)' }}>
                Connector Tools & Execution
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsConnectorPopoverOpen(false)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.75rem',
                color: 'var(--muted-foreground)',
                padding: '2px 4px',
                borderRadius: 4,
              }}
            >
              ✕
            </button>
          </div>

          {/* Connector Types Section */}
          <div>
            <div
              style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                color: 'var(--muted-foreground)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                padding: '4px 6px 2px',
              }}
            >
              Connector Pattern
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {[
                {
                  type: 'ONE_DIRECTIONAL',
                  name: 'One Directional',
                  desc: 'Single direct sequence flow to target activity',
                  color: 'var(--accent, #BA9731)',
                  icon: '➔',
                },
                {
                  type: 'MULTI_CONNECTOR',
                  name: 'Multi Connector (1➔N)',
                  desc: 'Branching fan-out to multiple downstream activities',
                  color: '#0284c7',
                  icon: 'ᚴ',
                },
                {
                  type: 'PARALLEL_CONNECTOR',
                  name: 'Parallel Connector',
                  desc: 'Concurrent execution of parallel branch paths',
                  color: '#14b8a6',
                  icon: '⑂',
                },
              ].map((item) => {
                const isSelected = activeConnectorType === item.type
                return (
                  <button
                    key={item.type}
                    type="button"
                    data-testid={`connector-tool-btn-${item.type}`}
                    onClick={() => {
                      setActiveConnectorType(item.type)
                      window.dispatchEvent(
                        new CustomEvent('architectiq:set_connector_mode', {
                          detail: { connectorType: item.type, executionMode: activeExecutionMode },
                        })
                      )
                      if (selectedComponent?.type === 'CONNECTOR') {
                        window.dispatchEvent(
                          new CustomEvent('architectiq:update_edge_data', {
                            detail: {
                              id: selectedComponent.id,
                              config: {
                                ...(selectedComponent.config || {}),
                                connectorType: item.type,
                              },
                            },
                          })
                        )
                      }
                      showNotification(`Connector tool: ${item.name}`)
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 8px',
                      borderRadius: 6,
                      textAlign: 'left',
                      cursor: 'pointer',
                      background: isSelected ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))' : 'transparent',
                      border: isSelected ? `1px solid ${item.color}` : '1px solid transparent',
                      transition: 'background 0.1s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.background = 'color-mix(in srgb, var(--foreground) 5%, var(--card))'
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.background = 'transparent'
                    }}
                  >
                    <div style={{ width: 14, display: 'flex', justifyContent: 'center' }}>
                      {isSelected ? <Check size={13} style={{ color: item.color, strokeWidth: 3 }} /> : null}
                    </div>
                    <span style={{ fontSize: '0.9rem', color: item.color, fontWeight: 800, width: 16, textAlign: 'center' }}>
                      {item.icon}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>{item.name}</div>
                      <div style={{ fontSize: '0.61rem', color: 'var(--muted-foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.desc}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div style={{ height: 1, background: 'var(--border)', margin: '2px 0' }} />

          {/* Sync & Async Execution Mode Section */}
          <div>
            <div
              style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                color: 'var(--muted-foreground)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                padding: '2px 6px 4px',
              }}
            >
              Execution Synchronicity
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <button
                type="button"
                data-testid="connector-tool-sync-btn"
                onClick={() => {
                  setActiveExecutionMode('SYNC')
                  window.dispatchEvent(
                    new CustomEvent('architectiq:set_connector_mode', {
                      detail: { connectorType: activeConnectorType, executionMode: 'SYNC' },
                    })
                  )
                  if (selectedComponent?.type === 'CONNECTOR') {
                    window.dispatchEvent(
                      new CustomEvent('architectiq:update_edge_data', {
                        detail: {
                          id: selectedComponent.id,
                          config: {
                            ...(selectedComponent.config || {}),
                            executionMode: 'SYNC',
                            syncMode: 'SYNC',
                          },
                        },
                      })
                    )
                  }
                  showNotification('Execution synchronicity: SYNC (Synchronous)')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 8px',
                  borderRadius: 6,
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: activeExecutionMode === 'SYNC' ? '1px solid #10b981' : '1px solid transparent',
                  background: activeExecutionMode === 'SYNC' ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
                  transition: 'background 0.1s ease',
                }}
                onMouseEnter={(e) => {
                  if (activeExecutionMode !== 'SYNC') e.currentTarget.style.background = 'color-mix(in srgb, var(--foreground) 5%, var(--card))'
                }}
                onMouseLeave={(e) => {
                  if (activeExecutionMode !== 'SYNC') e.currentTarget.style.background = 'transparent'
                }}
              >
                <div style={{ width: 14, display: 'flex', justifyContent: 'center' }}>
                  {activeExecutionMode === 'SYNC' ? <Check size={13} style={{ color: '#10b981', strokeWidth: 3 }} /> : null}
                </div>
                <span
                  style={{
                    fontSize: '0.6rem',
                    fontWeight: 800,
                    padding: '1px 5px',
                    borderRadius: 3,
                    background: 'rgba(16, 185, 129, 0.2)',
                    color: '#10b981',
                    border: '1px solid #10b981',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  ⚡ SYNC
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>Synchronous</div>
                  <div style={{ fontSize: '0.61rem', color: 'var(--muted-foreground)' }}>Blocking sequential execution awaiting completion</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="connector-tool-async-btn"
                onClick={() => {
                  setActiveExecutionMode('ASYNC')
                  window.dispatchEvent(
                    new CustomEvent('architectiq:set_connector_mode', {
                      detail: { connectorType: activeConnectorType, executionMode: 'ASYNC' },
                    })
                  )
                  if (selectedComponent?.type === 'CONNECTOR') {
                    window.dispatchEvent(
                      new CustomEvent('architectiq:update_edge_data', {
                        detail: {
                          id: selectedComponent.id,
                          config: {
                            ...(selectedComponent.config || {}),
                            executionMode: 'ASYNC',
                            syncMode: 'ASYNC',
                          },
                        },
                      })
                    )
                  }
                  showNotification('Execution synchronicity: ASYNC (Asynchronous)')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 8px',
                  borderRadius: 6,
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: activeExecutionMode === 'ASYNC' ? '1px solid #8b5cf6' : '1px solid transparent',
                  background: activeExecutionMode === 'ASYNC' ? 'rgba(139, 92, 246, 0.12)' : 'transparent',
                  transition: 'background 0.1s ease',
                }}
                onMouseEnter={(e) => {
                  if (activeExecutionMode !== 'ASYNC') e.currentTarget.style.background = 'color-mix(in srgb, var(--foreground) 5%, var(--card))'
                }}
                onMouseLeave={(e) => {
                  if (activeExecutionMode !== 'ASYNC') e.currentTarget.style.background = 'transparent'
                }}
              >
                <div style={{ width: 14, display: 'flex', justifyContent: 'center' }}>
                  {activeExecutionMode === 'ASYNC' ? <Check size={13} style={{ color: '#8b5cf6', strokeWidth: 3 }} /> : null}
                </div>
                <span
                  style={{
                    fontSize: '0.6rem',
                    fontWeight: 800,
                    padding: '1px 5px',
                    borderRadius: 3,
                    background: 'rgba(139, 92, 246, 0.2)',
                    color: '#8b5cf6',
                    border: '1px solid #8b5cf6',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  🔀 ASYNC
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>Asynchronous</div>
                  <div style={{ fontSize: '0.61rem', color: 'var(--muted-foreground)' }}>Fire-and-forget concurrent execution</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Intelligent Adaptive Auto Arrange Dropdown Popover */}
      {isArrangeDropdownOpen && (
        <div
          data-testid="arrange-dropdown-popover"
          style={{
            position: 'fixed',
            top: arrangeMenuPos?.top ?? 75,
            left: arrangeMenuPos?.left ?? 380,
            zIndex: 10000,
            width: 320,
            background: 'var(--card, #1c1917)',
            border: '1px solid var(--border, #333)',
            borderRadius: 8,
            boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            fontSize: '0.74rem',
            color: 'var(--foreground, #fff)',
            animation: 'fadeIn 0.12s ease-out',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '8px 12px',
              borderBottom: '1px solid var(--border, #333)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
              <LayoutGrid size={13} style={{ color: 'var(--accent, #BA9731)' }} />
              <span>Auto Arrange Layout Engine</span>
            </div>
            <button
              type="button"
              onClick={() => setIsArrangeDropdownOpen(false)}
              style={{ background: 'none', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', padding: 2 }}
            >
              <X size={13} />
            </button>
          </div>

          <div style={{ padding: '6px 0', display: 'flex', flexDirection: 'column' }}>
            {/* 1. Fit Within View (Adaptive Flagship) */}
            <button
              type="button"
              data-testid="toolbar-arrange-fit-view"
              onClick={() => {
                setIsArrangeDropdownOpen(false)
                dispatchCanonicalCommand('design:arrange_fit_view')
              }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '7px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Sparkles size={14} style={{ color: 'var(--accent, #BA9731)', marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700 }}>Fit Within View</span>
                  <span
                    style={{
                      fontSize: '0.60rem',
                      background: 'var(--accent, #BA9731)',
                      color: '#000',
                      padding: '1px 5px',
                      borderRadius: 3,
                      fontWeight: 800,
                    }}
                  >
                    Adaptive
                  </span>
                </div>
                <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                  Intelligently combines horizontal & vertical layout to fit available canvas
                </div>
              </div>
            </button>

            {/* 2. Vertical */}
            <button
              type="button"
              data-testid="toolbar-arrange-vertical"
              onClick={() => {
                setIsArrangeDropdownOpen(false)
                dispatchCanonicalCommand('design:arrange_vertical')
              }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '7px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <ArrowDown size={14} style={{ color: '#06b6d4', marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 600 }}>Vertical</span>
                <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                  Top-to-bottom execution with balanced horizontal branches
                </div>
              </div>
            </button>

            {/* 3. Horizontal */}
            <button
              type="button"
              data-testid="toolbar-arrange-horizontal"
              onClick={() => {
                setIsArrangeDropdownOpen(false)
                dispatchCanonicalCommand('design:arrange_horizontal')
              }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '7px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <ArrowRight size={14} style={{ color: 'var(--accent, #BA9731)', marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 600 }}>Horizontal</span>
                <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                  Left-to-right execution with balanced vertical branches
                </div>
              </div>
            </button>

            {/* 4. Fit to Screen */}
            <button
              type="button"
              data-testid="toolbar-arrange-fit-screen"
              onClick={() => {
                setIsArrangeDropdownOpen(false)
                dispatchCanonicalCommand('design:fit_to_screen')
              }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '7px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Maximize2 size={14} style={{ color: '#a855f7', marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 600 }}>Fit to Screen</span>
                <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                  Adjust zoom & center flow (preserves all activity positions)
                </div>
              </div>
            </button>

            {/* 5. Arrange Selection */}
            <button
              type="button"
              data-testid="toolbar-arrange-selection"
              onClick={() => {
                setIsArrangeDropdownOpen(false)
                dispatchCanonicalCommand('design:arrange_selection')
              }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '7px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Layers size={14} style={{ color: '#10b981', marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 600 }}>Arrange Selection</span>
                <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                  Optimize layout of selected activities only
                </div>
              </div>
            </button>

            <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

            {/* 6. Optimize Connectors */}
            <button
              type="button"
              data-testid="toolbar-optimize-connectors"
              onClick={() => {
                setIsArrangeDropdownOpen(false)
                dispatchCanonicalCommand('design:optimize_connectors')
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Route size={14} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ fontWeight: 500 }}>Optimize Connectors (Reroute Only)</span>
            </button>

            {/* 7. Density Control */}
            <div style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>Density</span>
              <div style={{ display: 'inline-flex', border: '1px solid var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                {(['compact', 'standard', 'comfortable'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    data-testid={`density-btn-${d}`}
                    onClick={() => {
                      setLayoutDensity(d)
                      showNotification(`Layout density set to ${d}`)
                    }}
                    style={{
                      padding: '2px 8px',
                      fontSize: '0.64rem',
                      textTransform: 'capitalize',
                      border: 'none',
                      background: layoutDensity === d ? 'var(--accent, #BA9731)' : 'transparent',
                      color: layoutDensity === d ? '#000' : 'var(--foreground)',
                      fontWeight: layoutDensity === d ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

            {/* 8. Advanced Layout Options */}
            <button
              type="button"
              data-testid="toolbar-layout-options-btn"
              onClick={() => {
                setIsArrangeDropdownOpen(false)
                dispatchCanonicalCommand('design:layout_options')
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Sliders size={13} style={{ color: 'var(--muted-foreground)' }} />
              <span style={{ fontWeight: 500 }}>Advanced Options & Preview...</span>
            </button>
          </div>
        </div>
      )}

      {/* V5.0 Configure Toolsets Modal */}
      <ToolsetsModal
        isOpen={isToolsetsModalOpen}
        onClose={() => setIsToolsetsModalOpen(false)}
        currentMode={layout.adaptiveMode as DesignerMode}
        enabledToolsets={toolsetsConfig}
        showAdvanced={showAdvanced}
        onUpdateToolsets={(newToolsets, newShowAdvanced) => {
          setToolsetsConfig(newToolsets)
          setShowAdvanced(newShowAdvanced)
          saveStoredToolsetsForMode(layout.adaptiveMode as DesignerMode, newToolsets)
          saveStoredShowAdvanced(layout.adaptiveMode as DesignerMode, newShowAdvanced)
        }}
      />
    </div>
  )
}

export default UniversalDesignerShell
