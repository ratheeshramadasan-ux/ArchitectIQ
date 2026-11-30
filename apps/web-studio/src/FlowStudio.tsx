import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  ControlButton,
  Panel,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
} from '@xyflow/react'
import type { Node, Edge, Connection } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import ELK from 'elkjs/lib/elk.bundled.js'
import {
  Activity,
  AlertCircle,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Compass,
  Cpu,
  FileText,
  GitBranch,
  Layers3,
  Maximize,
  Network,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  UploadCloud,
  X,
  Zap,
  Sliders,
  Variable,
  RotateCcw,
  Copy,
  AlignCenter,
} from 'lucide-react'
import {
  UnifiedArchitectNode,
  TriggerNode,
  TerminalNode,
  DecisionNode,
  SwitchNode,
  LoopNode,
  AgentNode,
  ApprovalNode,
  DocumentNode,
  DatabaseNode,
  DelayNode,
  ReuseNode,
  ActionNode,
} from './components/flow-studio/SemanticNodeRenderers'
import { UniversalActivityConfigModal } from './components/flow-studio/UniversalActivityConfigModal'
import { ProjectExplorer } from './components/flow-studio/ProjectExplorer'
import { VariablesManagerModal } from './components/flow-studio/VariablesManagerModal'

const elk = new ELK()

export type WorkflowNodeData = {
  label: string
  nodeType:
    | 'TRIGGER'
    | 'ACTION'
    | 'DECISION'
    | 'AI_AGENT'
    | 'APPROVAL'
    | 'INTEGRATION'
    | 'DOCUMENT_AI'
    | 'RULE'
    | 'NOTIFICATION'
    | 'TERMINAL'
    | 'MCP_TOOL'
    | 'PARALLEL_SPLIT'
    | 'TRY_CATCH'
    | 'FOR_EACH'
    | 'DELAY'
  config: Record<string, unknown>
  executionStatus?: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SUSPENDED' | 'SKIPPED'
}

export type VariableDef = {
  name: string
  type: 'string' | 'number' | 'boolean' | 'json'
  default_value: unknown
  is_secret: boolean
  description?: string
}

export type ValidationReport = {
  is_valid: boolean
  errors: string[]
  warnings: string[]
  stats?: {
    node_count: number
    edge_count: number
    variable_count: number
    trigger_count: number
  }
}

export type AiModelRoute = {
  id: string
  route_key: string
  display_name: string
  primary_provider: string
  primary_model: string
  fallback_model?: string
  timeout_ms: number
  max_retries: number
  cost_limit_daily?: number
  is_active: boolean
}

export type TelemetrySpan = {
  span_id: string
  parent_span_id?: string
  node_id: string
  node_type: string
  status: string
  duration_ms: number
  started_at?: string
  completed_at?: string
  metrics?: { tokens?: number; cost_usd?: number }
  logs?: { timestamp: string; level: string; message: string }[]
  input_payload?: Record<string, unknown>
  output_payload?: Record<string, unknown>
  error_message?: string
}

export type ExecutionTelemetry = {
  run_id: string
  otel_trace_id?: string
  status: string
  started_at?: string
  completed_at?: string
  duration_ms: number
  metrics?: { total_tokens?: number; estimated_cost_usd?: number; latency_ms?: number }
  spans: TelemetrySpan[]
}

export type HumanTask = {
  id: string
  run_id: string
  step_run_id?: string
  node_id: string
  title: string
  description?: string
  required_role: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED'
  task_payload?: Record<string, unknown>
  created_at: string
}


const nodeTypes = {
  architectNode: UnifiedArchitectNode,
  triggerNode: TriggerNode,
  terminalNode: TerminalNode,
  decisionNode: DecisionNode,
  switchNode: SwitchNode,
  loopNode: LoopNode,
  agentNode: AgentNode,
  approvalNode: ApprovalNode,
  documentNode: DocumentNode,
  databaseNode: DatabaseNode,
  delayNode: DelayNode,
  reuseNode: ReuseNode,
  actionNode: ActionNode,
}

export default function FlowStudio({
  token,
  tenant,
  projectId,
  workflowId: initialWorkflowId,
}: {
  token: string
  tenant: string
  projectId?: string
  workflowId?: string
}) {
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(projectId || null)
  const effectiveProjectId = projectId || selectedProjectId

  const [workflows, setWorkflows] = useState<{ id: string; name: string; current_version: number; status: string }[]>([])
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(initialWorkflowId || null)
  const [activeWorkflowName, setActiveWorkflowName] = useState('New Workflow')
  const [currentVersion, setCurrentVersion] = useState(1)
  const [workflowStatus, setWorkflowStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('DRAFT')

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [variables, setVariables] = useState<VariableDef[]>([])
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)

  const [inspectorTab, setInspectorTab] = useState<'Properties' | 'Governance' | 'Reliability' | 'Variables' | 'Validation' | 'Versions'>('Properties')
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // AI Model Routes Catalog
  const [modelRoutes, setModelRoutes] = useState<AiModelRoute[]>([])

  // Live Telemetry & Execution State
  const [traceDrawerOpen, setTraceDrawerOpen] = useState(false)
  const [activeRunId, setActiveRunId] = useState<string | null>(null)
  const [executionTelemetry, setExecutionTelemetry] = useState<ExecutionTelemetry | null>(null)
  const [humanTasks, setHumanTasks] = useState<HumanTask[]>([])
  const [approvalNotes, setApprovalNotes] = useState('')
  const [telemetryTab, setTelemetryTab] = useState<'Waterfall' | 'Logs'>('Waterfall')

  // Versioning state
  const [versions, setVersions] = useState<{ id: string; version: number; status: string; change_summary: string }[]>([])
  const [publishModal, setPublishModal] = useState(false)
  const [publishSummary, setPublishSummary] = useState('')

  // Create workflow modal
  const [createModal, setCreateModal] = useState(false)
  const [newWorkflowName, setNewWorkflowName] = useState('')
  const [newWorkflowDesc, setNewWorkflowDesc] = useState('')

  // Node Palette search & accordion state
  const [paletteSearch, setPaletteSearch] = useState('')
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    triggers: true,
    control: true,
    timing: true,
    data: true,
    integrations: true,
    ai: true,
    documents: false,
    human: true,
    desktop: false,
    browser: false,
    communications: false,
    reliability: false,
    security: false,
    development: false,
    reuse: false,
    testing: false,
  })

  // Flow Studio V4.0 State (FS-01 to FS-16)
  const [adaptiveMode, setAdaptiveMode] = useState<'BUSINESS' | 'DEVELOPER' | 'ARCHITECT'>('DEVELOPER')
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [commandQuery, setCommandQuery] = useState('')
  const [accessibleTableMode, setAccessibleTableMode] = useState(false)
  const [snapToGrid, setSnapToGrid] = useState(true)
  const [showMiniMap, setShowMiniMap] = useState(false)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const [templateModalOpen, setTemplateModalOpen] = useState(false)
  const [compilePlanInfo, setCompilePlanInfo] = useState<{
    plan_sha256: string
    policy_verdict: string
    diagnostics: { severity: string; code: string; message: string; node_id?: string }[]
  } | null>(null)
  const [debugSessionInfo, setDebugSessionInfo] = useState<{
    session_id: string
    status: string
    current_node_id?: string | null
    side_effects_blocked: number
    step_trace: { step_index: number; node_id: string; node_type: string; side_effect_blocked: boolean }[]
  } | null>(null)

  // Flow Studio V4.1 State
  const [leftSidebarTab, setLeftSidebarTab] = useState<'palette' | 'explorer'>('palette')
  const [configModalNode, setConfigModalNode] = useState<Node | null>(null)
  const [variablesModalOpen, setVariablesModalOpen] = useState(false)
  const [undoStack, setUndoStack] = useState<Array<{ nodes: Node[]; edges: Edge[] }>>([])
  const [redoStack, setRedoStack] = useState<Array<{ nodes: Node[]; edges: Edge[] }>>([])
  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null)

  const base = `/api/v1/tenants/${tenant}/workspace`

  const callApi = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${base}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...init?.headers,
        },
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(`API Error (${res.status}): ${text.slice(0, 200)}`)
      }
      return res.json()
    },
    [base, token]
  )

  const nodeCounterRef = useRef(1)

  // Load Projects
  useEffect(() => {
    let cancelled = false
    if (projectId || !token) return

    type TreeItemRaw = { id: string; name: string; kind: string; children?: TreeItemRaw[] }
    callApi('/tree')
      .then((tree: TreeItemRaw[]) => {
        if (cancelled) return
        const found: { id: string; name: string }[] = []
        const walk = (items: TreeItemRaw[]) => {
          for (const item of items) {
            if (item.kind === 'project') found.push({ id: item.id, name: item.name })
            if (item.children) walk(item.children)
          }
        }
        if (Array.isArray(tree)) walk(tree)
        setProjects(found)
        if (found.length > 0 && !selectedProjectId) {
          setSelectedProjectId(found[0].id)
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [callApi, projectId, token, selectedProjectId])

  // Load Workflows
  useEffect(() => {
    let cancelled = false
    if (!effectiveProjectId || !token) return
    callApi(`/projects/${effectiveProjectId}/workflows`)
      .then((data) => {
        if (!cancelled) {
          setWorkflows(data)
          if (data.length > 0 && !activeWorkflowId) {
            setActiveWorkflowId(data[0].id)
          }
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [callApi, effectiveProjectId, token, activeWorkflowId])

  // Load Model Routes
  useEffect(() => {
    if (!token) return
    callApi('/ai-model-routes')
      .then((routes) => setModelRoutes(routes))
      .catch(() => {})
  }, [callApi, token])

  // Load Active Workflow
  useEffect(() => {
    let cancelled = false
    if (!activeWorkflowId || !token) return

    callApi(`/workflows/${activeWorkflowId}`)
      .then((data) => {
        if (cancelled) return
        setActiveWorkflowName(data.name)
        setCurrentVersion(data.current_version)
        setWorkflowStatus(data.status)

        const def = data.definition || {}
        const topComments = Array.isArray(def.comments) ? def.comments : []
        const loadedNodes: Node[] = (def.nodes || []).map((n: any) => {
          const nodeData = n.data || {}
          const existingComments = Array.isArray(nodeData.comments)
            ? nodeData.comments
            : Array.isArray(n.comments)
            ? n.comments
            : []
          const matchingTop = topComments.filter((c: any) => c.objectId === n.id)
          const allComments = [...existingComments, ...matchingTop]
          const dedupedComments = Array.from(new Map(allComments.map((c: any) => [c.id, c])).values())
          return {
            id: n.id,
            type: 'architectNode',
            position: n.position || { x: 100, y: 100 },
            data: {
              ...nodeData,
              label: n.label || nodeData.label,
              nodeType: n.type || nodeData.nodeType,
              config: n.config || nodeData.config || {},
              comments: dedupedComments,
              comment: dedupedComments.length > 0 ? dedupedComments[0].text : (n.comment || nodeData.comment),
            },
          }
        })
        const loadedEdges: Edge[] = (def.edges || []).map((e: { id: string; source: string; target: string; label?: string }) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
          animated: true,
          style: { stroke: 'var(--accent, #BA9731)', strokeWidth: 2 },
        }))

        setNodes(loadedNodes)
        setEdges(loadedEdges)
        setVariables(def.variables || [])
      })
      .catch((e) => {
        if (!cancelled) {
          setErrorMessage(e instanceof Error ? e.message : 'Failed to load workflow')
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeWorkflowId, callApi, token, setNodes, setEdges])

  // Connect new edge
  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            animated: true,
            style: { stroke: 'var(--accent, #BA9731)', strokeWidth: 2 },
          },
          eds
        )
      )
    },
    [setEdges]
  )

  const pushUndoState = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-30), { nodes: [...nodes], edges: [...edges] }])
    setRedoStack([])
  }, [nodes, edges])

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return
    const prev = undoStack[undoStack.length - 1]
    setRedoStack((r) => [...r, { nodes: [...nodes], edges: [...edges] }])
    setUndoStack((u) => u.slice(0, -1))
    setNodes(prev.nodes)
    setEdges(prev.edges)
    setSelectedNode(null)
    setStatusMessage('Undo performed')
    setTimeout(() => setStatusMessage(''), 2000)
  }, [undoStack, nodes, edges, setNodes, setEdges])

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setUndoStack((u) => [...u, { nodes: [...nodes], edges: [...edges] }])
    setRedoStack((r) => r.slice(0, -1))
    setNodes(next.nodes)
    setEdges(next.edges)
    setSelectedNode(null)
    setStatusMessage('Redo performed')
    setTimeout(() => setStatusMessage(''), 2000)
  }, [redoStack, nodes, edges, setNodes, setEdges])

  const handleDuplicateNode = useCallback((nodeToDup: Node | null = selectedNode) => {
    if (!nodeToDup) return
    pushUndoState()
    const d = nodeToDup.data as unknown as WorkflowNodeData
    const newId = `${d.nodeType.toLowerCase()}-${nodeCounterRef.current++}`
    const dupNode: Node = {
      id: newId,
      type: nodeToDup.type,
      position: { x: nodeToDup.position.x + 40, y: nodeToDup.position.y + 40 },
      data: {
        ...d,
        label: `${d.label} (Copy)`,
        config: { ...d.config },
      },
    }
    setNodes((nds) => [...nds, dupNode])
    setSelectedNode(dupNode)
    setStatusMessage(`Duplicated node '${dupNode.data.label}'`)
    setTimeout(() => setStatusMessage(''), 2500)
  }, [selectedNode, pushUndoState, setNodes])

  const alignNodes = useCallback((direction: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (nodes.length < 2) return
    pushUndoState()
    setNodes((nds) => {
      if (direction === 'left') {
        const minX = Math.min(...nds.map((n) => n.position.x))
        return nds.map((n) => ({ ...n, position: { ...n.position, x: minX } }))
      }
      if (direction === 'center') {
        const avgX = nds.reduce((sum, n) => sum + n.position.x, 0) / nds.length
        return nds.map((n) => ({ ...n, position: { ...n.position, x: avgX } }))
      }
      if (direction === 'right') {
        const maxX = Math.max(...nds.map((n) => n.position.x))
        return nds.map((n) => ({ ...n, position: { ...n.position, x: maxX } }))
      }
      if (direction === 'top') {
        const minY = Math.min(...nds.map((n) => n.position.y))
        return nds.map((n) => ({ ...n, position: { ...n.position, y: minY } }))
      }
      if (direction === 'middle') {
        const avgY = nds.reduce((sum, n) => sum + n.position.y, 0) / nds.length
        return nds.map((n) => ({ ...n, position: { ...n.position, y: avgY } }))
      }
      if (direction === 'bottom') {
        const maxY = Math.max(...nds.map((n) => n.position.y))
        return nds.map((n) => ({ ...n, position: { ...n.position, y: maxY } }))
      }
      return nds
    })
    setStatusMessage(`Aligned nodes ${direction}`)
    setTimeout(() => setStatusMessage(''), 2000)
  }, [nodes, pushUndoState, setNodes])

  const handleNodeDoubleClick = useCallback((_e: React.MouseEvent, node: Node) => {
    setSelectedNode(node)
    setConfigModalNode(node)
  }, [])

  const handleCanvasDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const handleCanvasDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const rawData = e.dataTransfer.getData('application/architectiq-node')
    if (!rawData) return

    let nodePayload: { type: string; label: string; category?: string; config?: Record<string, unknown> }
    try {
      nodePayload = JSON.parse(rawData)
    } catch {
      return
    }

    const bounds = reactFlowWrapper.current?.getBoundingClientRect()
    let dropPosition = { x: 200, y: 150 }
    if (reactFlowInstance && bounds) {
      if (typeof reactFlowInstance.screenToFlowPosition === 'function') {
        dropPosition = reactFlowInstance.screenToFlowPosition({ x: e.clientX, y: e.clientY })
      } else if (typeof reactFlowInstance.project === 'function') {
        dropPosition = reactFlowInstance.project({
          x: e.clientX - bounds.left,
          y: e.clientY - bounds.top,
        })
      }
    }

    const id = `${nodePayload.type.toLowerCase()}-${nodeCounterRef.current++}`
    const newNode: Node = {
      id,
      type: 'architectNode',
      position: dropPosition,
      data: {
        label: nodePayload.label,
        nodeType: nodePayload.type as any,
        config: nodePayload.config || {},
      },
    }

    // Check edge connection split
    let edgeToSplit: Edge | null = null
    for (const edge of edges) {
      const sNode = nodes.find((n) => n.id === edge.source)
      const tNode = nodes.find((n) => n.id === edge.target)
      if (sNode && tNode) {
        const minX = Math.min(sNode.position.x, tNode.position.x) - 40
        const maxX = Math.max(sNode.position.x, tNode.position.x) + 200
        const minY = Math.min(sNode.position.y, tNode.position.y) - 40
        const maxY = Math.max(sNode.position.y, tNode.position.y) + 120
        if (dropPosition.x >= minX && dropPosition.x <= maxX && dropPosition.y >= minY && dropPosition.y <= maxY) {
          edgeToSplit = edge
          break
        }
      }
    }

    pushUndoState()

    if (edgeToSplit) {
      const edge1: Edge = {
        id: `e-${edgeToSplit.source}-${newNode.id}`,
        source: edgeToSplit.source,
        target: newNode.id,
      }
      const edge2: Edge = {
        id: `e-${newNode.id}-${edgeToSplit.target}`,
        source: newNode.id,
        target: edgeToSplit.target,
      }
      setEdges((eds) => eds.filter((ed) => ed.id !== edgeToSplit!.id).concat([edge1, edge2]))
    }

    setNodes((nds) => [...nds, newNode])
    setSelectedNode(newNode)
    setStatusMessage(`Added activity '${newNode.data.label}'`)
    setTimeout(() => setStatusMessage(''), 3000)
  }, [reactFlowInstance, edges, nodes, pushUndoState, setEdges, setNodes])

  // Highlight connections & compute styled edges
  const styledEdges = useMemo(() => {
    return edges.map((e) => {
      const isConnected = selectedNode ? e.source === selectedNode.id || e.target === selectedNode.id : false
      const sourceNode = nodes.find((n) => n.id === e.source)
      const isDecision = sourceNode && ((sourceNode.data as unknown as WorkflowNodeData).nodeType === 'DECISION')

      let edgeLabel = e.label
      let strokeColor = 'var(--border-strong, #64748b)'
      let animated = false
      let strokeDasharray: string | undefined = undefined

      if ((e.data as any)?.edgeType === 'DATA') {
        strokeDasharray = '5 5'
        strokeColor = 'var(--accent, #BA9731)'
      } else if ((e.data as any)?.edgeType === 'ERROR') {
        strokeColor = '#ef4444'
      } else if ((e.data as any)?.edgeType === 'COMPENSATION') {
        strokeColor = '#f59e0b'
        strokeDasharray = '4 4'
      }

      if (isDecision) {
        if (e.sourceHandle === 'true' || e.label === 'True' || e.label === 'Yes') {
          strokeColor = '#10b981'
          edgeLabel = edgeLabel || 'True / Yes'
        } else if (e.sourceHandle === 'false' || e.label === 'False' || e.label === 'No') {
          strokeColor = '#ef4444'
          edgeLabel = edgeLabel || 'False / No'
        }
      }

      if (isConnected) {
        strokeColor = 'var(--accent, #BA9731)'
        animated = true
      }

      return {
        ...e,
        label: edgeLabel,
        animated,
        style: {
          ...e.style,
          stroke: strokeColor,
          strokeWidth: isConnected ? 2.5 : 1.5,
          strokeDasharray,
        },
      }
    })
  }, [edges, nodes, selectedNode])

  // Add node from palette
  const addNodeFromPalette = (type: WorkflowNodeData['nodeType'], label: string, initialConfig: Record<string, unknown> = {}) => {
    pushUndoState()
    const id = `${type.toLowerCase()}-${nodeCounterRef.current++}`
    const newNode: Node = {
      id,
      type: 'architectNode',
      position: { x: 140 + (nodes.length % 5) * 40, y: 120 + (nodes.length % 5) * 35 },
      data: {
        label,
        nodeType: type,
        config: initialConfig,
      },
    }
    setNodes((nds) => [...nds, newNode])
    setSelectedNode(newNode)
  }

  // Keyboard shortcuts (Undo, Redo, Duplicate, Configure, Nudge)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault()
        handleRedo()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        handleDuplicateNode()
      } else if (e.key === 'Enter' && selectedNode && !configModalNode && !commandPaletteOpen) {
        const activeElem = document.activeElement
        if (!activeElem || !['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElem.tagName)) {
          setConfigModalNode(selectedNode)
        }
      } else if (selectedNode && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const activeElem = document.activeElement
        if (activeElem && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElem.tagName)) return
        e.preventDefault()
        const step = e.shiftKey ? 40 : 10
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        setNodes((nds) =>
          nds.map((n) =>
            n.id === selectedNode.id
              ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } }
              : n
          )
        )
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedNode, handleUndo, handleRedo, handleDuplicateNode, configModalNode, commandPaletteOpen, setNodes])

  // Listen for canvas event updates (node comments, clear canvas, etc.)
  useEffect(() => {
    const handleUpdateNodeData = (e: any) => {
      const targetId = e.detail?.id || e.detail?.nodeId
      if (!targetId) return
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === targetId) {
            const currentData = (n.data || {}) as any
            const updatedComments = e.detail.comments !== undefined ? e.detail.comments : currentData.comments
            const updatedComment = e.detail.comment !== undefined ? e.detail.comment : currentData.comment
            return {
              ...n,
              data: {
                ...currentData,
                ...(e.detail.data || {}),
                label: e.detail.label || currentData.label,
                config: { ...(currentData.config || {}), ...(e.detail.config || {}) },
                comments: updatedComments,
                comment: updatedComment,
              },
            }
          }
          return n
        })
      )
    }

    const handleDeleteAllNodes = () => {
      setNodes([])
      setEdges([])
      setSelectedNode(null)
    }

    window.addEventListener('architectiq:update_node_data', handleUpdateNodeData)
    window.addEventListener('architectiq:delete_all_nodes', handleDeleteAllNodes)
    return () => {
      window.removeEventListener('architectiq:update_node_data', handleUpdateNodeData)
      window.removeEventListener('architectiq:delete_all_nodes', handleDeleteAllNodes)
    }
  }, [setNodes, setEdges])

  // Auto-layout using ELK.js
  const autoLayout = async () => {
    if (!nodes.length) return
    setBusy(true)
    try {
      const elkGraph = {
        id: 'root',
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': 'RIGHT',
          'elk.spacing.nodeNode': '45',
          'elk.layered.spacing.nodeNodeBetweenLayers': '65',
        },
        children: nodes.map((n) => ({
          id: n.id,
          width: 185,
          height: 80,
        })),
        edges: edges.map((e) => ({
          id: e.id,
          sources: [e.source],
          targets: [e.target],
        })),
      }

      const layout = await elk.layout(elkGraph)
      if (layout.children) {
        setNodes((nds) =>
          nds.map((node) => {
            const elkNode = layout.children?.find((c) => c.id === node.id)
            return elkNode
              ? {
                  ...node,
                  position: { x: elkNode.x || 0, y: elkNode.y || 0 },
                }
              : node
          })
        )
      }
      setStatusMessage('Layout organized with ELK.js')
      setTimeout(() => setStatusMessage(''), 3000)
    } catch {
      setErrorMessage('Auto-layout failed')
    } finally {
      setBusy(false)
    }
  }

  // Graph serialization helper
  const getSerializedDefinition = () => {
    const nodeComments = nodes.flatMap((n: any) =>
      ((n.data as any)?.comments || []).map((c: any) => ({
        ...c,
        objectId: n.id,
        objectType: 'NODE',
        flowId: activeWorkflowId,
      }))
    )
    return {
      nodes: nodes.map((n) => {
        const d = (n.data || {}) as any
        return {
          id: n.id,
          type: d.nodeType || 'ACTION',
          label: d.label || 'Node',
          config: d.config || {},
          position: n.position,
          comments: d.comments || [],
          comment: d.comment || (d.comments && d.comments[0]?.text) || undefined,
          data: d,
        }
      }),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
        label: typeof e.label === 'string' ? e.label : undefined,
        data: e.data,
      })),
      variables,
      comments: nodeComments,
      metadata: {
        updated_at: new Date().toISOString(),
      },
    }
  }

  // Validate graph
  const validateGraph = async () => {
    if (!activeWorkflowId) return
    setBusy(true)
    setErrorMessage('')
    try {
      const def = getSerializedDefinition()
      const report: ValidationReport = await callApi(`/workflows/${activeWorkflowId}/validate`, {
        method: 'POST',
        body: JSON.stringify(def),
      })
      setValidationReport(report)
      setInspectorTab('Validation')
      if (report.is_valid) {
        setStatusMessage('Workflow graph is valid')
      } else {
        setErrorMessage(`Graph validation found ${report.errors.length} error(s)`)
      }
      setTimeout(() => setStatusMessage(''), 4000)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Validation failed')
    } finally {
      setBusy(false)
    }
  }

  // Save Draft
  const saveDraft = async () => {
    if (!activeWorkflowId) return
    setBusy(true)
    setErrorMessage('')
    try {
      const def = getSerializedDefinition()
      const res = await callApi(`/workflows/${activeWorkflowId}/draft`, {
        method: 'PUT',
        body: JSON.stringify({
          definition: def,
          change_summary: `Draft saved from Flow Studio at ${new Date().toLocaleTimeString()}`,
        }),
      })
      setCurrentVersion(res.current_version)
      setWorkflowStatus(res.status)
      setStatusMessage(`Saved draft v${res.current_version}`)
      setTimeout(() => setStatusMessage(''), 4000)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to save draft')
    } finally {
      setBusy(false)
    }
  }

  // Publish Workflow
  const handlePublish = async () => {
    if (!activeWorkflowId || !publishSummary.trim()) return
    setBusy(true)
    setErrorMessage('')
    try {
      const def = getSerializedDefinition()
      await callApi(`/workflows/${activeWorkflowId}/draft`, {
        method: 'PUT',
        body: JSON.stringify({ definition: def }),
      })

      const res = await callApi(`/workflows/${activeWorkflowId}/publish`, {
        method: 'POST',
        body: JSON.stringify({ change_summary: publishSummary.trim() }),
      })

      setWorkflowStatus('PUBLISHED')
      setPublishModal(false)
      setPublishSummary('')
      setStatusMessage(`Successfully published v${res.version}!`)
      setTimeout(() => setStatusMessage(''), 4000)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Publish failed')
    } finally {
      setBusy(false)
    }
  }

  // Trigger Run & Stream Telemetry
  const triggerTestRun = async () => {
    if (!effectiveProjectId || !activeWorkflowId) return
    setBusy(true)
    setErrorMessage('')
    try {
      const res = await callApi(`/projects/${effectiveProjectId}/workflows/${activeWorkflowId}/runs`, {
        method: 'POST',
        body: JSON.stringify({ trigger_type: 'MANUAL', trigger_payload: { initiated_by: 'flow_studio_designer' } }),
      })
      setActiveRunId(res.id)
      setTraceDrawerOpen(true)
      setStatusMessage(`Execution ${res.status}: ${res.id.slice(0, 8)}`)

      // Fetch telemetry and tasks
      await refreshExecutionState(res.id)
      setTimeout(() => setStatusMessage(''), 5000)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Execution failed')
    } finally {
      setBusy(false)
    }
  }

  // Refresh Execution State
  const refreshExecutionState = async (runId: string) => {
    if (!effectiveProjectId || !activeWorkflowId || !runId) return
    try {
      const [telem, tasks] = await Promise.all([
        callApi(`/projects/${effectiveProjectId}/workflows/${activeWorkflowId}/runs/${runId}/telemetry`),
        callApi(`/projects/${effectiveProjectId}/workflows/${activeWorkflowId}/runs/${runId}/tasks`).catch(() => []),
      ])
      setExecutionTelemetry(telem)
      setHumanTasks(tasks)

      // Annotate nodes on canvas with live status
      if (telem?.spans) {
        const statusMap = new Map<string, WorkflowNodeData['executionStatus']>()
        for (const s of telem.spans) {
          statusMap.set(s.node_id, s.status as WorkflowNodeData['executionStatus'])
        }
        setNodes((nds) =>
          nds.map((n) => ({
            ...n,
            data: {
              ...(n.data as unknown as WorkflowNodeData),
              executionStatus: statusMap.get(n.id),
            },
          }))
        )
      }
    } catch {}
  }

  // Resolve Human Task
  const resolveTask = async (taskId: string, decision: 'APPROVED' | 'REJECTED') => {
    if (!activeRunId) return
    setBusy(true)
    try {
      await callApi(`/runs/${activeRunId}/tasks/${taskId}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision, notes: approvalNotes || `Decided ${decision} in Flow Studio` }),
      })
      setStatusMessage(`Human task marked ${decision}`)
      setApprovalNotes('')
      await refreshExecutionState(activeRunId)
      setTimeout(() => setStatusMessage(''), 4000)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Task resolution failed')
    } finally {
      setBusy(false)
    }
  }

  // Create new workflow
  const handleCreateWorkflow = async () => {
    if (!effectiveProjectId || !newWorkflowName.trim()) return
    setBusy(true)
    setErrorMessage('')
    try {
      const res = await callApi(`/projects/${effectiveProjectId}/workflows`, {
        method: 'POST',
        body: JSON.stringify({
          name: newWorkflowName.trim(),
          description: newWorkflowDesc.trim() || undefined,
        }),
      })
      setCreateModal(false)
      setNewWorkflowName('')
      setNewWorkflowDesc('')
      const updated = await callApi(`/projects/${effectiveProjectId}/workflows`)
      setWorkflows(updated)
      setActiveWorkflowId(res.id)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to create workflow')
    } finally {
      setBusy(false)
    }
  }

  // Load versions
  const loadVersions = async () => {
    if (!activeWorkflowId) return
    try {
      const data = await callApi(`/workflows/${activeWorkflowId}/versions`)
      setVersions(data)
      setInspectorTab('Versions')
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to load versions')
    }
  }

  // V4: 7-Stage Compiler
  const runV4Compiler = async () => {
    if (!activeWorkflowId) return
    setBusy(true)
    setErrorMessage('')
    try {
      const res = await callApi(`/workflows/${activeWorkflowId}/compile`, {
        method: 'POST',
        body: JSON.stringify(getSerializedDefinition()),
      })
      setCompilePlanInfo(res)
      setValidationReport({
        is_valid: res.is_valid,
        errors: (res.diagnostics || []).filter((d: { severity: string }) => d.severity === 'ERROR').map((d: { code: string; message: string }) => `[${d.code}] ${d.message}`),
        warnings: (res.diagnostics || []).filter((d: { severity: string }) => d.severity === 'WARNING').map((d: { code: string; message: string }) => `[${d.code}] ${d.message}`),
        stats: {
          node_count: nodes.length,
          edge_count: edges.length,
          variable_count: variables.length,
          trigger_count: 1,
        },
      })
      setInspectorTab('Validation')
      setStatusMessage(`Compiled V4 Plan (${res.policy_verdict}) · SHA-256: ${String(res.plan_sha256 || '').slice(0, 12)}`)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'V4 compilation failed')
    } finally {
      setBusy(false)
    }
  }

  // V4: Start Side-Effect-Free Mock Debug Session
  const startMockDebug = async () => {
    if (!activeWorkflowId) return
    setBusy(true)
    setErrorMessage('')
    try {
      const res = await callApi(`/workflows/${activeWorkflowId}/debug/sessions`, {
        method: 'POST',
        body: JSON.stringify({
          execution_mode: 'MOCK_DEBUG',
          breakpoints: selectedNode ? [selectedNode.id] : [],
          watches: variables.map((v) => v.name),
          trigger_payload: { simulated: true },
        }),
      })
      setDebugSessionInfo(res)
      setStatusMessage(`Mock Debug (${res.status}) · Blocked ${res.side_effects_blocked} side effects`)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to start debug session')
    } finally {
      setBusy(false)
    }
  }

  // V4: Instantiate Enterprise Reference Workflow Template
  const instantiateReferenceTemplate = async (templateSlug: string) => {
    if (!effectiveProjectId) return
    setBusy(true)
    setErrorMessage('')
    try {
      const res = await callApi(`/projects/${effectiveProjectId}/workflows/from-template`, {
        method: 'POST',
        body: JSON.stringify({ template_slug: templateSlug }),
      })
      setTemplateModalOpen(false)
      const updated = await callApi(`/projects/${effectiveProjectId}/workflows`)
      setWorkflows(updated)
      setActiveWorkflowId(res.id)
      setStatusMessage(`Loaded reference template: ${res.name}`)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to instantiate reference template')
    } finally {
      setBusy(false)
    }
  }

  // V4: Generate 1,000-node Virtualized Scale Graph
  const generateVirtualizedScaleNodes = (count: number) => {
    const generatedNodes: Node[] = Array.from({ length: count }, (_, idx) => ({
      id: `scale-node-${idx + 1}`,
      type: 'architectNode',
      position: { x: 80 + (idx % 10) * 230, y: 100 + Math.floor(idx / 10) * 110 },
      data: {
        label: idx === 0 ? '1. Scale Trigger' : `Step ${idx + 1}`,
        nodeType: idx === 0 ? 'TRIGGER' : 'ACTION',
        config: { batch_index: idx + 1 },
      },
    }))
    const generatedEdges: Edge[] = Array.from({ length: Math.max(0, count - 1) }, (_, idx) => ({
      id: `scale-edge-${idx + 1}`,
      source: `scale-node-${idx + 1}`,
      target: `scale-node-${idx + 2}`,
    }))
    setNodes(generatedNodes)
    setEdges(generatedEdges)
    setStatusMessage(`Virtualized ${count} nodes on canvas`)
  }

  // Palette Categories definition (All 12 Mandatory Flow Studio V4 Categories)
  type PaletteItem = {
    type: WorkflowNodeData['nodeType']
    label: string
    icon: typeof Zap
    color: string
    desc: string
    initialConfig?: Record<string, unknown>
  }

  type PaletteCategory = {
    id: string
    title: string
    items: PaletteItem[]
  }

  const paletteCategories: PaletteCategory[] = [
    {
      id: 'triggers',
      title: '1. Triggers',
      items: [
        { type: 'TRIGGER' as const, label: 'Trigger', icon: Zap, color: 'var(--accent)', desc: 'Webhook, cron, document, or manual trigger' },
        { type: 'TRIGGER' as const, label: 'Scheduled Cron', icon: Clock, color: 'var(--accent)', desc: 'Temporal cron schedule or recurring timer' },
      ],
    },
    {
      id: 'control',
      title: '2. Control Flow',
      items: [
        { type: 'DECISION' as const, label: 'Decision', icon: GitBranch, color: 'var(--accent)', desc: 'If/Else, Switch, Split, Join, Loop' },
        { type: 'PARALLEL_SPLIT' as const, label: 'Parallel Split', icon: GitBranch, color: 'var(--accent)', desc: 'Fork concurrent branches' },
        { type: 'FOR_EACH' as const, label: 'For Each Loop', icon: RefreshCw, color: 'var(--accent)', desc: 'Bounded collection iteration' },
        { type: 'TERMINAL' as const, label: 'End / Terminal', icon: Terminal, color: 'var(--text-muted)', desc: 'Final process exit' },
      ],
    },
    {
      id: 'timing',
      title: '3. Timing & Delays',
      items: [
        { type: 'DELAY' as const, label: 'Delay / Wait Duration', icon: Clock, color: 'var(--accent)', desc: 'Durable Temporal timer duration' },
        { type: 'DELAY' as const, label: 'Wait Until Timestamp', icon: Clock, color: 'var(--accent)', desc: 'Pause until exact wall-clock datetime' },
        { type: 'DELAY' as const, label: 'Wait for Event', icon: Clock, color: 'var(--accent)', desc: 'Pause until external webhook or signal event' },
      ],
    },
    {
      id: 'data',
      title: '4. Data & Mapping',
      items: [
        { type: 'ACTION' as const, label: 'Data Transform', icon: Layers3, color: 'var(--accent)', desc: 'Assign, Map, Schema Validate, Redact' },
        { type: 'ACTION' as const, label: 'Variable Assignment', icon: Variable, color: 'var(--accent)', desc: 'Set or update local and workflow variables' },
      ],
    },
    {
      id: 'integrations',
      title: '5. Integration',
      items: [
        { type: 'INTEGRATION' as const, label: 'Integration', icon: Network, color: 'var(--accent)', desc: 'REST, GraphQL, gRPC, SQL, Kafka, SFTP' },
        { type: 'MCP_TOOL' as const, label: 'MCP Tool', icon: Cpu, color: 'var(--accent)', desc: 'Invoke governed MCP tool' },
        { type: 'ACTION' as const, label: 'Action', icon: Play, color: 'var(--accent)', desc: 'Deterministic system action' },
      ],
    },
    {
      id: 'ai',
      title: '6. AI & Agents',
      items: [
        { type: 'AI_AGENT' as const, label: 'AI Agent', icon: Bot, color: 'var(--accent)', desc: 'Version-pinned LangGraph agent subgraph', initialConfig: { route_key: 'claims-classifier-prod', model: 'gemini-1.5-pro' } },
        { type: 'RULE' as const, label: 'Business Rule', icon: ClipboardCheck, color: 'var(--accent)', desc: 'Decision table rules' },
      ],
    },
    {
      id: 'documents',
      title: '7. Documents',
      items: [
        { type: 'DOCUMENT_AI' as const, label: 'Document AI', icon: FileText, color: 'var(--accent)', desc: 'OCR, Table Extract & Redaction' },
      ],
    },
    {
      id: 'human',
      title: '8. Human Tasks',
      items: [
        { type: 'APPROVAL' as const, label: 'Approval Gate', icon: ShieldCheck, color: 'var(--accent)', desc: 'Suspends run for SoD human sign-off', initialConfig: { required_role: 'ADMIN', timeout_hours: 24 } },
      ],
    },
    {
      id: 'desktop',
      title: '9. Desktop',
      items: [
        { type: 'ACTION' as const, label: 'Desktop UI Action', icon: Play, color: 'var(--accent)', desc: 'Windows UIA & Desktop automation' },
      ],
    },
    {
      id: 'browser',
      title: '10. Browser',
      items: [
        { type: 'ACTION' as const, label: 'Browser Action', icon: Play, color: 'var(--accent)', desc: 'Playwright web interaction & scraping' },
      ],
    },
    {
      id: 'communications',
      title: '11. Communications',
      items: [
        { type: 'NOTIFICATION' as const, label: 'Send Notification', icon: Zap, color: 'var(--accent)', desc: 'Email, Slack, Teams, SMS notifications' },
      ],
    },
    {
      id: 'reliability',
      title: '12. Reliability',
      items: [
        { type: 'TRY_CATCH' as const, label: 'Retry / Compensation', icon: ShieldCheck, color: 'var(--accent)', desc: 'Circuit breaker, Checkpoint & Saga' },
      ],
    },
    {
      id: 'security',
      title: '13. Security',
      items: [
        { type: 'INTEGRATION' as const, label: 'CyberArk / Vault Secret', icon: ShieldCheck, color: 'var(--accent)', desc: 'Vault secret fetch, DLP & Audit Event' },
      ],
    },
    {
      id: 'development',
      title: '14. Development',
      items: [
        { type: 'ACTION' as const, label: 'Sandboxed Script', icon: Terminal, color: 'var(--accent)', desc: 'Governed Python / TypeScript transform' },
      ],
    },
    {
      id: 'reuse',
      title: '15. Reuse',
      items: [
        { type: 'ACTION' as const, label: 'Reusable Module', icon: Layers3, color: 'var(--accent)', desc: 'Reference pinned subflows and modules' },
      ],
    },
    {
      id: 'testing',
      title: '16. Testing',
      items: [
        { type: 'RULE' as const, label: 'Contract Assertion', icon: ClipboardCheck, color: 'var(--accent)', desc: 'Fixture input, Fault inject & SLA assert' },
      ],
    },
  ]

  const selectedNodeData = selectedNode ? (selectedNode.data as unknown as WorkflowNodeData) : null

  return (
    <div
      className="flow-studio-container"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 120px)',
        minHeight: 650,
        color: 'var(--foreground)',
        fontFamily: 'var(--font-main)',
      }}
    >
      {/* Top Studio Control Bar */}
      <header
        className="glass-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 18px',
          borderRadius: 12,
          marginBottom: 10,
          background: 'var(--card)',
          border: '1px solid var(--border)',
          color: 'var(--foreground)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 34,
              height: 34,
              borderRadius: 9,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)',
              border: '1px solid var(--border)',
              color: 'var(--accent, #BA9731)',
            }}
          >
            <Layers3 size={19} />
          </span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: '1.02rem', margin: 0, fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.02em' }}>
                {activeWorkflowName}
              </h2>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: 6,
                  background:
                    workflowStatus === 'PUBLISHED'
                      ? 'color-mix(in srgb, var(--status-success) 14%, transparent)'
                      : 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
                  color: workflowStatus === 'PUBLISHED' ? 'var(--status-success)' : 'var(--foreground)',
                  border: `1px solid ${workflowStatus === 'PUBLISHED' ? 'var(--status-success)' : 'var(--border)'}`,
                }}
              >
                v{currentVersion} · {workflowStatus}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 3 }}>
              {projects.length > 0 && !projectId && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)', fontWeight: 800, letterSpacing: '0.06em' }}>
                    PROJECT:
                  </span>
                  <select
                    aria-label="Select project"
                    value={selectedProjectId || ''}
                    onChange={(e) => {
                      setSelectedProjectId(e.target.value)
                      setActiveWorkflowId(null)
                    }}
                    style={{
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      borderRadius: 6,
                      padding: '2px 8px',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-main)',
                    }}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {workflows.length > 1 && (
                <select
                  aria-label="Select active workflow"
                  value={activeWorkflowId || ''}
                  onChange={(e) => setActiveWorkflowId(e.target.value)}
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 600,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    borderRadius: 6,
                    padding: '2px 8px',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-main)',
                  }}
                >
                  {workflows.map((w) => (
                    <option key={w.id} value={w.id} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
                      {w.name} (v{w.current_version})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Global Toolbar Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {/* FS-01 & ADR-002: Adaptive Mode Switcher (Business / Developer / Architect) */}
          <div
            role="group"
            aria-label="Adaptive Studio Mode"
            style={{
              display: 'inline-flex',
              background: 'color-mix(in srgb, var(--foreground) 6%, var(--card))',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 2,
            }}
          >
            {(['BUSINESS', 'DEVELOPER', 'ARCHITECT'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={adaptiveMode === m}
                onClick={() => setAdaptiveMode(m)}
                style={{
                  border: 'none',
                  background: adaptiveMode === m ? 'var(--accent, #BA9731)' : 'transparent',
                  color: adaptiveMode === m ? 'var(--accent-foreground, #ffffff)' : 'var(--muted-foreground)',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  padding: '4px 9px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-main)',
                }}
              >
                {m}
              </button>
            ))}
          </div>

          {statusMessage && (
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Check size={14} /> {statusMessage}
            </span>
          )}
          {errorMessage && (
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--status-danger)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <AlertCircle size={14} /> {errorMessage}
            </span>
          )}

          {projectId && (
            <button
              type="button"
              className="icon-button"
              title="Create new workflow in project"
              onClick={() => setCreateModal(true)}
            >
              <Plus size={16} />
            </button>
          )}

          <button
            type="button"
            className="secondary-button"
            onClick={() => setCommandPaletteOpen(true)}
            style={{ fontSize: '0.74rem', padding: '6px 10px' }}
          >
            Commands (Ctrl+K)
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => setTemplateModalOpen(true)}
            style={{ fontSize: '0.74rem', padding: '6px 10px' }}
          >
            Reference Templates
          </button>

          <button
            type="button"
            className="secondary-button"
            aria-pressed={accessibleTableMode}
            onClick={() => setAccessibleTableMode((v) => !v)}
            style={{
              fontSize: '0.74rem',
              padding: '6px 10px',
              borderColor: accessibleTableMode ? 'var(--accent, #BA9731)' : undefined,
            }}
          >
            Accessible Table
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo (Ctrl+Z)"
            style={{ fontSize: '0.74rem', padding: '6px 9px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <RotateCcw size={13} /> Undo
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Y)"
            style={{ fontSize: '0.74rem', padding: '6px 9px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <RefreshCw size={13} /> Redo
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => handleDuplicateNode(selectedNode)}
            disabled={!selectedNode}
            title="Duplicate Selected (Ctrl+D)"
            style={{ fontSize: '0.74rem', padding: '6px 9px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <Copy size={13} /> Duplicate
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => alignNodes('center')}
            disabled={nodes.length < 2}
            title="Align Center"
            style={{ fontSize: '0.74rem', padding: '6px 9px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <AlignCenter size={13} /> Align
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={autoLayout}
            disabled={busy || !nodes.length}
            style={{ fontSize: '0.75rem', padding: '6px 11px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Sparkles size={14} /> Auto Layout
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={validateGraph}
            disabled={busy || !nodes.length}
            style={{ fontSize: '0.75rem', padding: '6px 11px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <ClipboardCheck size={14} /> Validate
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={runV4Compiler}
            disabled={busy || !activeWorkflowId}
            style={{ fontSize: '0.75rem', padding: '6px 11px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            Compile V4
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={startMockDebug}
            disabled={busy || !activeWorkflowId}
            style={{ fontSize: '0.75rem', padding: '6px 11px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            Mock Debug
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={loadVersions}
            disabled={busy || !activeWorkflowId}
            style={{ fontSize: '0.75rem', padding: '6px 11px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} /> Versions
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={saveDraft}
            disabled={busy || !activeWorkflowId}
            style={{ fontSize: '0.75rem', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Save size={14} /> Save Draft
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() => setPublishModal(true)}
            disabled={busy || !activeWorkflowId}
            style={{
              fontSize: '0.75rem',
              padding: '6px 12px',
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <UploadCloud size={14} /> Publish
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={triggerTestRun}
            disabled={busy || !activeWorkflowId}
            style={{
              fontSize: '0.75rem',
              padding: '6px 12px',
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Play size={14} /> Run
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => setTraceDrawerOpen(!traceDrawerOpen)}
            style={{
              fontSize: '0.75rem',
              padding: '6px 12px',
              border: traceDrawerOpen ? '1px solid var(--accent, #BA9731)' : undefined,
              color: traceDrawerOpen ? 'var(--accent, #BA9731)' : undefined,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Activity size={14} /> Live Trace
          </button>
        </div>
      </header>

      {/* Main Studio Area: Palette -> Canvas -> Inspector */}
      <div style={{ display: 'grid', gridTemplateColumns: '235px 1fr 330px', gap: 10, flex: 1, minHeight: 0 }}>
        {/* Left Palette: Categorized Accordion */}
        <aside
          className="glass-card"
          style={{
            padding: 12,
            borderRadius: 12,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: 'var(--foreground)',
          }}
        >
          {/* Left Sidebar Tab Selector: Palette vs Project Explorer */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: 8, gap: 4 }}>
            <button
              type="button"
              onClick={() => setLeftSidebarTab('palette')}
              style={{
                flex: 1,
                padding: '6px 8px',
                fontSize: '0.72rem',
                fontWeight: leftSidebarTab === 'palette' ? 800 : 600,
                background: leftSidebarTab === 'palette' ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)' : 'transparent',
                color: leftSidebarTab === 'palette' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                border: 'none',
                borderRadius: 5,
                cursor: 'pointer',
              }}
            >
              Activity Palette
            </button>
            <button
              type="button"
              onClick={() => setLeftSidebarTab('explorer')}
              style={{
                flex: 1,
                padding: '6px 8px',
                fontSize: '0.72rem',
                fontWeight: leftSidebarTab === 'explorer' ? 800 : 600,
                background: leftSidebarTab === 'explorer' ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)' : 'transparent',
                color: leftSidebarTab === 'explorer' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                border: 'none',
                borderRadius: 5,
                cursor: 'pointer',
              }}
            >
              Project Explorer
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                margin: 0,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--foreground)',
              }}
            >
              Node Palette
            </h3>
            <span style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>Studio v4.1</span>
          </div>

          {leftSidebarTab === 'explorer' ? (
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <ProjectExplorer
                tenantId={tenant}
                currentProjectId={effectiveProjectId || 'proj-enterprise-core'}
                onSelectFlow={(fid) => setActiveWorkflowId(fid)}
              />
            </div>
          ) : (
            <>
          {/* Palette Search */}
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 9, top: 8, color: 'var(--muted-foreground)' }} />
            <input
              type="text"
              placeholder="Search nodes..."
              value={paletteSearch}
              onChange={(e) => setPaletteSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 8px 6px 28px',
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                border: '1px solid var(--border)',
                color: 'var(--foreground)',
                fontSize: '0.75rem',
                fontFamily: 'var(--font-main)',
              }}
            />
          </div>

          {/* Categorized Node Palette */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {paletteCategories.map((cat) => {
              const filteredItems = cat.items.filter((item) =>
                item.label.toLowerCase().includes(paletteSearch.toLowerCase()) ||
                item.desc.toLowerCase().includes(paletteSearch.toLowerCase())
              )
              if (!filteredItems.length) return null

              const isExpanded = expandedCategories[cat.id] ?? true
              return (
                <div key={cat.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => setExpandedCategories((prev) => ({ ...prev, [cat.id]: !isExpanded }))}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--foreground)',
                      fontSize: '0.73rem',
                      fontWeight: 800,
                      padding: '4px 2px',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-main)',
                    }}
                  >
                    <span>{cat.title}</span>
                    {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>

                  {isExpanded && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingLeft: 4 }}>
                      {filteredItems.map(({ type, label, icon: Icon, color, desc, initialConfig }) => (
                        <button
                          key={type + label}
                          type="button"
                          draggable={true}
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/architectiq-node',
                              JSON.stringify({ type, label, config: initialConfig || {} })
                            )
                            e.dataTransfer.effectAllowed = 'copy'
                          }}
                          onClick={() => addNodeFromPalette(type, label, initialConfig)}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            padding: '7px 9px',
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                            color: 'var(--foreground)',
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.15s ease',
                            fontFamily: 'var(--font-main)',
                          }}
                        >
                          <span
                            style={{
                              display: 'grid',
                              placeItems: 'center',
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              background: `color-mix(in srgb, ${color} 16%, transparent)`,
                              color,
                              flexShrink: 0,
                              marginTop: 1,
                            }}
                          >
                            <Icon size={13} />
                          </span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--foreground)', fontSize: '0.75rem' }}>{label}</div>
                            <div
                              style={{
                                fontSize: '0.66rem',
                                color: 'var(--muted-foreground)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {desc}
                            </div>
                          </div>
                          <Plus size={12} style={{ color: 'var(--muted-foreground)', marginTop: 4 }} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
            </>
          )}
        </aside>

        {/* Center Canvas (with WCAG 2.2 AA Accessible Table Toggle, Viewport-Safe Context Menu & Virtualization) */}
        <main
          className="glass-card"
          onContextMenu={(e) => {
            e.preventDefault()
            const safeX = Math.max(12, Math.min(e.clientX, (window.innerWidth || 1280) - 220))
            const safeY = Math.max(12, Math.min(e.clientY, (window.innerHeight || 800) - 220))
            setContextMenu({ x: safeX, y: safeY })
          }}
          onClick={() => {
            if (contextMenu) setContextMenu(null)
          }}
          style={{
            position: 'relative',
            borderRadius: 12,
            overflow: 'hidden',
            border: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--background) 65%, var(--card))',
          }}
        >
          {/* Adaptive Mode & Virtualization Status Pill */}
          <div
            style={{
              position: 'absolute',
              top: 10,
              left: 12,
              zIndex: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 10px',
              borderRadius: 8,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              fontSize: '0.68rem',
              fontWeight: 600,
              color: 'var(--foreground)',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.06)',
            }}
          >
            <span>Mode: <strong>{adaptiveMode}</strong></span>
            <span>· Nodes: <strong>{nodes.length}</strong></span>
            {nodes.length >= 100 && <span style={{ color: '#10b981', fontWeight: 700 }}>· Virtualized Viewport Active</span>}
            {compilePlanInfo && <span style={{ color: 'var(--accent, #BA9731)', fontWeight: 700 }}>· Plan: {compilePlanInfo.policy_verdict}</span>}
            {debugSessionInfo && <span style={{ color: '#d97706', fontWeight: 700 }}>· Debug: {debugSessionInfo.status} (Blocked: {debugSessionInfo.side_effects_blocked})</span>}
          </div>

          {accessibleTableMode ? (
            <div style={{ padding: '44px 16px 16px 16px', height: '100%', overflowY: 'auto' }}>
              <table
                aria-label="Accessible Workflow Graph Table"
                style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', color: 'var(--foreground)' }}
              >
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted-foreground)' }}>
                    <th style={{ padding: 8 }}>Node ID</th>
                    <th style={{ padding: 8 }}>Label</th>
                    <th style={{ padding: 8 }}>Type</th>
                    <th style={{ padding: 8 }}>Outgoing Connections</th>
                  </tr>
                </thead>
                <tbody>
                  {nodes.map((n) => {
                    const nd = n.data as unknown as WorkflowNodeData
                    const outs = edges.filter((e) => e.source === n.id).map((e) => e.target).join(', ') || 'None'
                    return (
                      <tr
                        key={n.id}
                        tabIndex={0}
                        onClick={() => setSelectedNode(n)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setSelectedNode(n)
                        }}
                        style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
                      >
                        <td style={{ padding: 8 }}>{n.id}</td>
                        <td style={{ padding: 8, fontWeight: 700 }}>{nd.label}</td>
                        <td style={{ padding: 8 }}>{nd.nodeType}</td>
                        <td style={{ padding: 8 }}>{outs}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              ref={reactFlowWrapper}
              onDragOver={handleCanvasDragOver}
              onDrop={handleCanvasDrop}
              style={{ width: '100%', height: '100%', position: 'relative' }}
            >
            <ReactFlow
              nodes={nodes}
              edges={styledEdges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              onNodeClick={(_e, node) => setSelectedNode(node)}
              onNodeDoubleClick={handleNodeDoubleClick}
              onInit={setReactFlowInstance}
              snapToGrid={snapToGrid}
              snapGrid={[15, 15]}
              onlyRenderVisibleElements={nodes.length >= 100}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background color="var(--muted-foreground)" gap={20} size={1} style={{ opacity: 0.35 }} />
              <Controls position="bottom-left">
                <ControlButton
                  onClick={() => setShowMiniMap((m) => !m)}
                  title={showMiniMap ? 'Hide Canvas Navigator' : 'Show Canvas Navigator / MiniMap'}
                  aria-label="Toggle Navigator MiniMap"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: showMiniMap ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                  }}
                >
                  <Compass size={14} />
                </ControlButton>
              </Controls>
              {showMiniMap && (
                <Panel
                  position="bottom-right"
                  style={{
                    margin: 16,
                    width: 250,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.22)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    zIndex: 25,
                  }}
                >
                  {/* Navigator Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                      borderBottom: '1px solid var(--border)',
                      userSelect: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Compass size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        Flow Navigator
                      </span>
                      <span
                        style={{
                          fontSize: '0.62rem',
                          fontWeight: 600,
                          padding: '1px 5px',
                          borderRadius: 4,
                          background: 'color-mix(in srgb, var(--accent, #BA9731) 14%, transparent)',
                          color: 'var(--accent, #BA9731)',
                        }}
                      >
                        MiniMap
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button
                        type="button"
                        title="Fit All Nodes in View"
                        onClick={() => reactFlowInstance?.fitView({ duration: 350 })}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: '3px 5px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          color: 'var(--muted-foreground)',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Maximize size={12} />
                      </button>
                      <button
                        type="button"
                        title="Close Navigator (Hide Box)"
                        onClick={() => setShowMiniMap(false)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: '3px 5px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          color: 'var(--muted-foreground)',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Interactive MiniMap Canvas */}
                  <MiniMap
                    style={{
                      position: 'relative',
                      margin: 0,
                      bottom: 'auto',
                      right: 'auto',
                      width: '100%',
                      height: 140,
                      background: 'var(--card)',
                      border: 'none',
                    }}
                    pannable={true}
                    zoomable={true}
                    maskColor="rgba(15, 23, 42, 0.45)"
                    maskStrokeColor="var(--accent, #BA9731)"
                    maskStrokeWidth={2}
                    nodeColor="var(--accent, #BA9731)"
                    nodeStrokeColor="transparent"
                    nodeBorderRadius={4}
                    onNodeClick={(_e, node) => {
                      if (reactFlowInstance) {
                        reactFlowInstance.setCenter(node.position.x + 80, node.position.y + 35, { zoom: 1.1, duration: 400 })
                        setSelectedNode(node)
                      }
                    }}
                    ariaLabel="Interactive Flow MiniMap - Click node or drag highlight lens to focus viewport"
                  />

                  {/* Focus Lens Guide Footer */}
                  <div
                    style={{
                      padding: '5px 10px',
                      fontSize: '0.63rem',
                      color: 'var(--muted-foreground)',
                      textAlign: 'center',
                      borderTop: '1px solid var(--border)',
                      background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
                    }}
                  >
                    Drag lens or click node to focus
                  </div>
                </Panel>
              )}
            </ReactFlow>
            </div>
          )}

          {/* Viewport-Clamped Right-Click Context Menu */}
          {contextMenu && (
            <div
              role="menu"
              aria-label="Canvas Context Menu"
              style={{
                position: 'fixed',
                left: contextMenu.x,
                top: contextMenu.y,
                width: 215,
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 6,
                zIndex: 9999,
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.18)',
                color: 'var(--foreground)',
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  addNodeFromPalette('ACTION', 'Action Step')
                  setContextMenu(null)
                }}
                style={{ width: '100%', textAlign: 'left', padding: '6px 10px', background: 'transparent', border: 'none', color: 'var(--foreground)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
              >
                + Quick Add Action Node
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSnapToGrid((s) => !s)
                  setContextMenu(null)
                }}
                style={{ width: '100%', textAlign: 'left', padding: '6px 10px', background: 'transparent', border: 'none', color: 'var(--foreground)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Toggle Snap to Grid ({snapToGrid ? 'ON' : 'OFF'})
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowMiniMap((m) => !m)
                  setContextMenu(null)
                }}
                style={{ width: '100%', textAlign: 'left', padding: '6px 10px', background: 'transparent', border: 'none', color: 'var(--foreground)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Toggle MiniMap ({showMiniMap ? 'ON' : 'OFF'})
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  generateVirtualizedScaleNodes(1000)
                  setContextMenu(null)
                }}
                style={{ width: '100%', textAlign: 'left', padding: '6px 10px', background: 'transparent', border: 'none', color: 'var(--accent, #BA9731)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Benchmark 1,000 Virtualized Nodes
              </button>
            </div>
          )}
        </main>

        {/* Right Inspector & Governance Drawer */}
        <aside
          className="glass-card"
          style={{
            padding: 12,
            borderRadius: 12,
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: 'var(--foreground)',
          }}
        >
          {/* Inspector Tabs */}
          <div style={{ display: 'flex', gap: 3, borderBottom: '1px solid var(--border)', paddingBottom: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            {(['Properties', 'Governance', 'Reliability', 'Variables', 'Validation', 'Versions'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setInspectorTab(tab)}
                style={{
                  border: 'none',
                  background: inspectorTab === tab ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)' : 'transparent',
                  color: inspectorTab === tab ? 'var(--foreground)' : 'var(--muted-foreground)',
                  padding: '4px 8px',
                  borderRadius: 6,
                  fontSize: '0.73rem',
                  fontWeight: inspectorTab === tab ? 800 : 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-main)',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Properties Tab */}
          {inspectorTab === 'Properties' && (
            <div>
              {selectedNode && selectedNodeData ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          padding: '2px 7px',
                          borderRadius: 5,
                          background: 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
                          color: 'var(--foreground)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        {selectedNodeData.nodeType}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>{selectedNode.id}</span>
                    </div>
                    <button
                      type="button"
                      className="icon-button"
                      title="Delete Node"
                      onClick={() => {
                        setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id))
                        setEdges((eds) => eds.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id))
                        setSelectedNode(null)
                      }}
                      style={{ color: '#ef4444' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfigModalNode(selectedNode)}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      borderRadius: 6,
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, var(--card))',
                      border: '1px solid var(--accent, #BA9731)',
                      color: 'var(--accent, #BA9731)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <Sliders size={13} />
                    Configure Activity (Double-Click)
                  </button>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.74rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                    Node Label
                    <input
                      value={selectedNodeData.label || ''}
                      onChange={(e) => {
                        const val = e.target.value
                        setNodes((nds) =>
                          nds.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, data: { ...(n.data as unknown as WorkflowNodeData), label: val } }
                              : n
                          )
                        )
                        setSelectedNode((prev) => (prev ? { ...prev, data: { ...(prev.data as unknown as WorkflowNodeData), label: val } } : null))
                      }}
                      style={{
                        background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                        border: '1px solid var(--border)',
                        padding: '6px 8px',
                        borderRadius: 6,
                        color: 'var(--foreground)',
                        fontSize: '0.76rem',
                        fontFamily: 'var(--font-main)',
                      }}
                    />
                  </label>

                  {/* AI Agent Node Properties */}
                  {selectedNodeData.nodeType === 'AI_AGENT' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10, borderRadius: 8, background: 'color-mix(in srgb, #a855f7 8%, var(--card))', border: '1px solid rgba(168, 85, 247, 0.25)' }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--accent)' }}>Agent Configuration</div>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.7rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                        Logical AI Model Route
                        <select
                          value={String(selectedNodeData.config.route_key || 'claims-classifier-prod')}
                          onChange={(e) => {
                            const val = e.target.value
                            const updatedConfig = { ...selectedNodeData.config, route_key: val }
                            setNodes((nds) =>
                              nds.map((n) =>
                                n.id === selectedNode.id
                                  ? { ...n, data: { ...selectedNodeData, config: updatedConfig } }
                                  : n
                              )
                            )
                            setSelectedNode((prev) => (prev ? { ...prev, data: { ...selectedNodeData, config: updatedConfig } } : null))
                          }}
                          style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '5px 7px', borderRadius: 6, fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                        >
                          {modelRoutes.map((r) => (
                            <option key={r.route_key} value={r.route_key} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
                              {r.display_name} ({r.primary_model})
                            </option>
                          ))}
                          <option value="custom" style={{ background: 'var(--card)', color: 'var(--foreground)' }}>Custom Logical Alias...</option>
                        </select>
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.7rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                        System Instructions / Prompt
                        <textarea
                          rows={3}
                          value={String(selectedNodeData.config.system_prompt || '')}
                          placeholder="You are an autonomous decision agent..."
                          onChange={(e) => {
                            const val = e.target.value
                            const updatedConfig = { ...selectedNodeData.config, system_prompt: val }
                            setNodes((nds) =>
                              nds.map((n) =>
                                n.id === selectedNode.id
                                  ? { ...n, data: { ...selectedNodeData, config: updatedConfig } }
                                  : n
                              )
                            )
                            setSelectedNode((prev) => (prev ? { ...prev, data: { ...selectedNodeData, config: updatedConfig } } : null))
                          }}
                          style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '6px 8px', borderRadius: 6, color: 'var(--foreground)', fontSize: '0.73rem', fontFamily: 'var(--font-main)' }}
                        />
                      </label>
                    </div>
                  )}

                  {/* Decision Node Properties */}
                  {selectedNodeData.nodeType === 'DECISION' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10, borderRadius: 8, background: 'color-mix(in srgb, #0284c7 8%, var(--card))', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--accent)' }}>Branch Logic</div>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.7rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                        Condition Field
                        <input
                          placeholder="e.g. amount, risk_score"
                          value={String(selectedNodeData.config.field || 'status')}
                          onChange={(e) => {
                            const val = e.target.value
                            const updatedConfig = { ...selectedNodeData.config, field: val }
                            setNodes((nds) =>
                              nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...selectedNodeData, config: updatedConfig } } : n))
                            )
                            setSelectedNode((prev) => (prev ? { ...prev, data: { ...selectedNodeData, config: updatedConfig } } : null))
                          }}
                          style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '5px 7px', borderRadius: 6, color: 'var(--foreground)', fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                        />
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.7rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                          Operator
                          <select
                            value={String(selectedNodeData.config.operator || '==')}
                            onChange={(e) => {
                              const val = e.target.value
                              const updatedConfig = { ...selectedNodeData.config, operator: val }
                              setNodes((nds) =>
                                nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...selectedNodeData, config: updatedConfig } } : n))
                              )
                              setSelectedNode((prev) => (prev ? { ...prev, data: { ...selectedNodeData, config: updatedConfig } } : null))
                            }}
                            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '5px 7px', borderRadius: 6, fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                          >
                            <option value="==">== (Equals)</option>
                            <option value="!=">!= (Not Equal)</option>
                            <option value=">">&gt; (Greater)</option>
                            <option value="<">&lt; (Less)</option>
                          </select>
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.7rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                          Compare Value
                          <input
                            placeholder="true, 5000"
                            value={String(selectedNodeData.config.value ?? 'true')}
                            onChange={(e) => {
                              const val = e.target.value
                              const updatedConfig = { ...selectedNodeData.config, value: val }
                              setNodes((nds) =>
                                nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...selectedNodeData, config: updatedConfig } } : n))
                              )
                              setSelectedNode((prev) => (prev ? { ...prev, data: { ...selectedNodeData, config: updatedConfig } } : null))
                            }}
                            style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '5px 7px', borderRadius: 6, color: 'var(--foreground)', fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Approval Node Properties */}
                  {selectedNodeData.nodeType === 'APPROVAL' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10, borderRadius: 8, background: 'color-mix(in srgb, #ec4899 8%, var(--card))', border: '1px solid rgba(236, 72, 153, 0.25)' }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--accent)' }}>Human Gate Settings</div>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.7rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                        Required Approver Role
                        <select
                          value={String(selectedNodeData.config.required_role || 'ADMIN')}
                          onChange={(e) => {
                            const val = e.target.value
                            const updatedConfig = { ...selectedNodeData.config, required_role: val }
                            setNodes((nds) =>
                              nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...selectedNodeData, config: updatedConfig } } : n))
                            )
                            setSelectedNode((prev) => (prev ? { ...prev, data: { ...selectedNodeData, config: updatedConfig } } : null))
                          }}
                          style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '5px 7px', borderRadius: 6, fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                        >
                          <option value="ADMIN">ADMIN (Workspace Admin)</option>
                          <option value="FINANCE_APPROVER">FINANCE_APPROVER</option>
                          <option value="SECURITY_LEAD">SECURITY_LEAD</option>
                          <option value="OPERATIONS_MANAGER">OPERATIONS_MANAGER</option>
                        </select>
                      </label>
                    </div>
                  )}

                  {/* MCP Tool Node Properties */}
                  {selectedNodeData.nodeType === 'MCP_TOOL' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10, borderRadius: 8, background: 'color-mix(in srgb, #0891b2 8%, var(--card))', border: '1px solid rgba(6, 182, 212, 0.25)' }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--accent)' }}>MCP Tool Connector</div>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.7rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                        Tool Name
                        <input
                          placeholder="e.g. fetch_policy_balance"
                          value={String(selectedNodeData.config.tool_name || '')}
                          onChange={(e) => {
                            const val = e.target.value
                            const updatedConfig = { ...selectedNodeData.config, tool_name: val }
                            setNodes((nds) =>
                              nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...selectedNodeData, config: updatedConfig } } : n))
                            )
                            setSelectedNode((prev) => (prev ? { ...prev, data: { ...selectedNodeData, config: updatedConfig } } : null))
                          }}
                          style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '5px 7px', borderRadius: 6, color: 'var(--foreground)', fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                        />
                      </label>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', lineHeight: 1.45 }}>
                  Select any node on the canvas to configure its properties.
                </p>
              )}
            </div>
          )}

          {/* Governance Tab */}
          {inspectorTab === 'Governance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h4 style={{ margin: 0, fontSize: '0.78rem', fontWeight: 800, color: 'var(--foreground)' }}>RBAC &amp; Environment Locks</h4>
              <div style={{ padding: 10, borderRadius: 8, background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>Execution Permission Baseline</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)', marginTop: 3 }}>
                  Inherits from parent Project &amp; Folder security perimeter.
                </div>
              </div>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                Environment Promotion Gate
                <select
                  style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                  defaultValue="DEV"
                >
                  <option value="DEV">DEV Only (Testing &amp; Prototyping)</option>
                  <option value="UAT">UAT Certified (Pre-Production)</option>
                  <option value="PROD">PROD Ready (Strict Change Approval)</option>
                </select>
              </label>
            </div>
          )}

          {/* Reliability Tab */}
          {inspectorTab === 'Reliability' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h4 style={{ margin: 0, fontSize: '0.78rem', fontWeight: 800, color: 'var(--foreground)' }}>Fault Tolerance &amp; Retry</h4>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                Max Automatic Retries
                <select
                  style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                  defaultValue="3"
                >
                  <option value="0">0 (Fail Immediately)</option>
                  <option value="1">1 Retry</option>
                  <option value="3">3 Retries (Exponential Backoff)</option>
                  <option value="5">5 Retries (Durable Queue)</option>
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                Execution Timeout (Seconds)
                <input
                  type="number"
                  defaultValue="60"
                  style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '6px 8px', borderRadius: 6, color: 'var(--foreground)', fontSize: '0.74rem', fontFamily: 'var(--font-main)' }}
                />
              </label>
            </div>
          )}

          {/* Variables Tab */}
          {inspectorTab === 'Variables' && (
            <div>
              <button
                type="button"
                onClick={() => setVariablesModalOpen(true)}
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 6,
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, var(--card))',
                  border: '1px solid var(--accent, #BA9731)',
                  color: 'var(--accent, #BA9731)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                <Variable size={13} />
                Manage Variables & Scopes
              </button>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <h4 style={{ margin: 0, fontSize: '0.78rem', fontWeight: 800, color: 'var(--foreground)' }}>Workflow Variables</h4>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() =>
                    setVariables((prev) => [
                      ...prev,
                      { name: `var_${prev.length + 1}`, type: 'string', default_value: '', is_secret: false },
                    ])
                  }
                >
                  <Plus size={13} />
                </button>
              </div>

              {variables.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {variables.map((v, i) => (
                    <div key={v.name + i} style={{ padding: 8, borderRadius: 8, background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <code style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent, #BA9731)' }}>{v.name}</code>
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => setVariables((prev) => prev.filter((_, idx) => idx !== i))}
                          style={{ color: '#ef4444' }}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                      <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', marginTop: 3 }}>
                        Type: {v.type} · Secret: {v.is_secret ? 'Yes' : 'No'}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.74rem', color: 'var(--muted-foreground)' }}>No variables declared. Click + to add typed variables.</p>
              )}
            </div>
          )}

          {/* Validation Tab */}
          {inspectorTab === 'Validation' && (
            <div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.78rem', fontWeight: 800, color: 'var(--foreground)' }}>Structural Integrity</h4>
              {validationReport ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: 8, borderRadius: 8, background: validationReport.is_valid ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)', border: `1px solid ${validationReport.is_valid ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}` }}>
                    {validationReport.is_valid ? <Check size={14} color="#10b981" /> : <AlertCircle size={14} color="#ef4444" />}
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: validationReport.is_valid ? '#10b981' : '#ef4444' }}>
                      {validationReport.is_valid ? 'Graph is Valid for Publishing' : `${validationReport.errors.length} Issue(s) Detected`}
                    </span>
                  </div>

                  {validationReport.errors.map((err, i) => (
                    <div key={i} style={{ fontSize: '0.7rem', color: '#ef4444', background: 'rgba(239, 68, 68, 0.08)', padding: 6, borderRadius: 6 }}>
                      • {err}
                    </div>
                  ))}
                  {validationReport.warnings.map((warn, i) => (
                    <div key={i} style={{ fontSize: '0.7rem', color: '#d97706', background: 'rgba(217, 119, 6, 0.08)', padding: 6, borderRadius: 6 }}>
                      ⚠ {warn}
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.74rem', color: 'var(--muted-foreground)' }}>Click Validate on the toolbar to check graph integrity.</p>
              )}
            </div>
          )}

          {/* Versions Tab */}
          {inspectorTab === 'Versions' && (
            <div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.78rem', fontWeight: 800, color: 'var(--foreground)' }}>Version History</h4>
              {versions.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {versions.map((ver) => (
                    <div key={ver.id} style={{ padding: 8, borderRadius: 8, background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.75rem', color: 'var(--foreground)' }}>v{ver.version}</span>
                        <span
                          style={{
                            fontSize: '0.62rem',
                            fontWeight: 800,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: ver.status === 'PUBLISHED' ? 'rgba(16, 185, 129, 0.16)' : 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
                            color: ver.status === 'PUBLISHED' ? '#10b981' : 'var(--foreground)',
                          }}
                        >
                          {ver.status}
                        </span>
                      </div>
                      <small style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)', display: 'block', marginTop: 3 }}>
                        {ver.change_summary || 'No summary'}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.74rem', color: 'var(--muted-foreground)' }}>No historical versions loaded.</p>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Live Execution Trace Drawer */}
      {traceDrawerOpen && (
        <div
          className="glass-card"
          style={{
            marginTop: 10,
            borderRadius: 12,
            padding: 12,
            border: '1px solid var(--border)',
            background: 'var(--card)',
            color: 'var(--foreground)',
            boxShadow: '0 -6px 24px rgba(0, 0, 0, 0.12)',
            maxHeight: 250,
            overflowY: 'auto',
          }}
        >
          {/* Drawer Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 8, marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Activity size={15} color="var(--accent, #BA9731)" />
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--foreground)' }}>
                Execution Telemetry Drawer
              </span>
              {executionTelemetry && (
                <>
                  <span
                    style={{
                      fontSize: '0.64rem',
                      fontWeight: 800,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background:
                        executionTelemetry.status === 'COMPLETED'
                          ? 'rgba(16, 185, 129, 0.16)'
                          : executionTelemetry.status === 'SUSPENDED'
                          ? 'rgba(245, 158, 11, 0.16)'
                          : 'rgba(59, 130, 246, 0.16)',
                      color:
                        executionTelemetry.status === 'COMPLETED'
                          ? '#10b981'
                          : executionTelemetry.status === 'SUSPENDED'
                          ? '#d97706'
                          : '#2563eb',
                    }}
                  >
                    {executionTelemetry.status}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>
                    Run: <code>{executionTelemetry.run_id.slice(0, 8)}</code>
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>
                    Latency: {executionTelemetry.duration_ms}ms
                  </span>
                  {Boolean(executionTelemetry.metrics?.total_tokens) && (
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9333ea' }}>
                      Tokens: {executionTelemetry.metrics?.total_tokens}
                    </span>
                  )}
                  {Boolean(executionTelemetry.otel_trace_id) && (
                    <span style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)' }}>
                      OTel: {executionTelemetry.otel_trace_id?.slice(0, 12)}...
                    </span>
                  )}
                </>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setTelemetryTab('Waterfall')}
                style={{
                  border: 'none',
                  background: telemetryTab === 'Waterfall' ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)' : 'transparent',
                  color: telemetryTab === 'Waterfall' ? 'var(--foreground)' : 'var(--muted-foreground)',
                  padding: '3px 9px',
                  borderRadius: 6,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Waterfall
              </button>
              <button
                type="button"
                onClick={() => setTelemetryTab('Logs')}
                style={{
                  border: 'none',
                  background: telemetryTab === 'Logs' ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)' : 'transparent',
                  color: telemetryTab === 'Logs' ? 'var(--foreground)' : 'var(--muted-foreground)',
                  padding: '3px 9px',
                  borderRadius: 6,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Logs
              </button>
              {activeRunId && (
                <button
                  type="button"
                  className="icon-button"
                  title="Refresh Telemetry"
                  onClick={() => refreshExecutionState(activeRunId)}
                >
                  <RefreshCw size={12} />
                </button>
              )}
              <button
                type="button"
                className="icon-button"
                title="Close Drawer"
                onClick={() => setTraceDrawerOpen(false)}
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Human Task Suspension Resolution Banner */}
          {humanTasks.length > 0 && humanTasks.some((t) => t.status === 'PENDING') && (
            <div
              style={{
                marginBottom: 10,
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(245, 158, 11, 0.12)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} color="#d97706" />
                  <strong style={{ fontSize: '0.76rem', color: 'var(--foreground)' }}>
                    Human Sign-off Gate Suspended: {humanTasks.find((t) => t.status === 'PENDING')?.title}
                  </strong>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                  Role: <code style={{ color: '#d97706', fontWeight: 700 }}>{humanTasks.find((t) => t.status === 'PENDING')?.required_role}</code> · {humanTasks.find((t) => t.status === 'PENDING')?.description}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  placeholder="Decision notes..."
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '4px 8px', borderRadius: 6, color: 'var(--foreground)', fontSize: '0.72rem' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const task = humanTasks.find((t) => t.status === 'PENDING')
                    if (task) resolveTask(task.id, 'APPROVED')
                  }}
                  style={{ background: '#16a34a', border: 'none', color: '#fff', borderRadius: 6, padding: '4px 10px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  ✓ Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const task = humanTasks.find((t) => t.status === 'PENDING')
                    if (task) resolveTask(task.id, 'REJECTED')
                  }}
                  style={{ background: '#dc2626', border: 'none', color: '#fff', borderRadius: 6, padding: '4px 10px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  ✕ Reject
                </button>
              </div>
            </div>
          )}

          {/* Telemetry Waterfall Content */}
          {telemetryTab === 'Waterfall' && executionTelemetry?.spans && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {executionTelemetry.spans.map((span, idx) => (
                <div
                  key={span.span_id + idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>#{idx + 1}</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--foreground)' }}>{span.node_id}</span>
                    <span style={{ fontSize: '0.64rem', padding: '1px 6px', borderRadius: 4, background: 'color-mix(in srgb, var(--foreground) 6%, var(--card))', color: 'var(--muted-foreground)' }}>
                      {span.node_type}
                    </span>
                    {span.metrics?.tokens ? (
                      <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#9333ea' }}>{span.metrics.tokens} tok</span>
                    ) : null}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 3 }}>
                      <Clock size={11} /> {span.duration_ms}ms
                    </span>
                    <span
                      style={{
                        fontSize: '0.64rem',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 4,
                        background:
                          span.status === 'COMPLETED'
                            ? 'rgba(16, 185, 129, 0.15)'
                            : span.status === 'SUSPENDED'
                            ? 'rgba(245, 158, 11, 0.15)'
                            : 'rgba(239, 68, 68, 0.15)',
                        color:
                          span.status === 'COMPLETED'
                            ? '#10b981'
                            : span.status === 'SUSPENDED'
                            ? '#d97706'
                            : '#ef4444',
                      }}
                    >
                      {span.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Telemetry Logs Content */}
          {telemetryTab === 'Logs' && executionTelemetry?.spans && (
            <div style={{ fontSize: '0.7rem', background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', padding: 8, borderRadius: 6, maxHeight: 150, overflowY: 'auto', color: 'var(--foreground)' }}>
              {executionTelemetry.spans.flatMap((s) => s.logs || []).map((log, i) => (
                <div key={i} style={{ marginBottom: 2 }}>
                  <span style={{ color: 'var(--muted-foreground)' }}>[{log.timestamp.slice(11, 19)}]</span>{' '}
                  <span style={{ fontWeight: 700, color: log.level === 'WARN' ? '#d97706' : 'var(--accent, #BA9731)' }}>{log.level}:</span> {log.message}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Publish Modal */}
      {publishModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
          }}
        >
          <div className="glass-card" style={{ width: 440, padding: 22, borderRadius: 14, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.02rem', fontWeight: 800, color: 'var(--foreground)' }}>Publish Workflow Version</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', margin: '0 0 14px 0', lineHeight: 1.45 }}>
              Publishing promotes the active draft into an immutable, versioned release ready for execution and environment promotion.
            </p>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: 'var(--foreground)' }}>
              Change Summary
              <textarea
                rows={3}
                aria-label="Change summary"
                placeholder="Describe what was changed in this version..."
                value={publishSummary}
                onChange={(e) => setPublishSummary(e.target.value)}
                style={{
                  background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 8,
                  color: 'var(--foreground)',
                  fontFamily: 'var(--font-main)',
                }}
              />
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="secondary-button" onClick={() => setPublishModal(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={busy || !publishSummary.trim()}
                onClick={handlePublish}
                style={{ background: '#16a34a', color: '#ffffff' }}
              >
                Confirm Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Workflow Modal */}
      {createModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
          }}
        >
          <div className="glass-card" style={{ width: 420, padding: 22, borderRadius: 14, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.02rem', fontWeight: 800, color: 'var(--foreground)' }}>Create New Workflow</h3>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: 'var(--foreground)', marginBottom: 12 }}>
              Workflow Name
              <input
                aria-label="Workflow name"
                placeholder="e.g. Accounts Payable Approval"
                value={newWorkflowName}
                onChange={(e) => setNewWorkflowName(e.target.value)}
                style={{
                  background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 8,
                  color: 'var(--foreground)',
                  fontFamily: 'var(--font-main)',
                }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: 'var(--foreground)' }}>
              Description
              <textarea
                rows={2}
                placeholder="Optional description"
                value={newWorkflowDesc}
                onChange={(e) => setNewWorkflowDesc(e.target.value)}
                style={{
                  background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 8,
                  color: 'var(--foreground)',
                  fontFamily: 'var(--font-main)',
                }}
              />
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="secondary-button" onClick={() => setCreateModal(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={busy || !newWorkflowName.trim()}
                onClick={handleCreateWorkflow}
              >
                Create Workflow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal Activity Configuration Modal (Double-Click) */}
      <UniversalActivityConfigModal
        isOpen={Boolean(configModalNode)}
        node={configModalNode as any}
        workflowVariables={variables}
        availableNodes={nodes.map((n) => ({
          id: n.id,
          label: (n.data as unknown as WorkflowNodeData).label || n.id,
        }))}
        modelRoutes={modelRoutes}
        onApply={(nodeId, updatedLabel, updatedConfig) => {
          pushUndoState()
          setNodes((nds) =>
            nds.map((n) =>
              n.id === nodeId
                ? {
                    ...n,
                    data: {
                      ...(n.data as unknown as WorkflowNodeData),
                      label: updatedLabel,
                      config: updatedConfig,
                    },
                  }
                : n
            )
          )
          setSelectedNode((prev) =>
            prev && prev.id === nodeId
              ? {
                  ...prev,
                  data: {
                    ...(prev.data as unknown as WorkflowNodeData),
                    label: updatedLabel,
                    config: updatedConfig,
                  },
                }
              : prev
          )
          setConfigModalNode(null)
          setStatusMessage(`Updated configuration for '${updatedLabel}'`)
          setTimeout(() => setStatusMessage(''), 2500)
        }}
        onCancel={() => setConfigModalNode(null)}
      />

      {/* Variables & Scopes Manager Modal */}
      <VariablesManagerModal
        isOpen={variablesModalOpen}
        variables={variables.map((v) => ({
          name: v.name,
          type: (v.type as any) || 'string',
          scope: 'workflow',
          default_value: v.default_value,
          is_secret: v.is_secret,
          description: v.description,
        }))}
        onSaveVariables={(updated) => {
          setVariables(
            updated.map((u) => ({
              name: u.name,
              type: (['string', 'number', 'boolean', 'json'].includes(u.type) ? u.type : 'string') as any,
              default_value: u.default_value,
              is_secret: u.is_secret,
              description: u.description,
            }))
          )
        }}
        onRefactorVariable={async (oldName, newName) => {
          if (!activeWorkflowId) return { success: false, total_references_updated: 0, updated_nodes: [] }
          const res = await callApi(`/workflows/${activeWorkflowId}/variables/refactor`, {
            method: 'POST',
            body: JSON.stringify({ old_name: oldName, new_name: newName }),
          })
          if (res.ok) {
            const data = await res.json()
            return data
          }
          throw new Error('Refactor failed')
        }}
        onCheckImpact={async (varName) => {
          if (!activeWorkflowId) return { is_used: false, affected_nodes_count: 0, affected_nodes: [] }
          const res = await callApi(`/workflows/${activeWorkflowId}/variables/impact`, {
            method: 'POST',
            body: JSON.stringify({ variable_name: varName }),
          })
          if (res.ok) {
            return await res.json()
          }
          return { is_used: false, affected_nodes_count: 0, affected_nodes: [] }
        }}
        onClose={() => setVariablesModalOpen(false)}
      />

      {/* FS-01: Command Palette Modal */}
      {commandPaletteOpen && (
        <div
          role="dialog"
          aria-label="Flow Studio Command Palette"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
          }}
        >
          <div className="glass-card" style={{ width: 480, padding: 20, borderRadius: 14, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--foreground)' }}>Flow Studio Command Palette</h3>
              <button type="button" className="secondary-button" onClick={() => setCommandPaletteOpen(false)}>
                Close
              </button>
            </div>
            <input
              aria-label="Search studio commands"
              placeholder="Type a command (e.g., Compile, Debug, 1000 Nodes, Accessible Table)..."
              value={commandQuery}
              onChange={(e) => setCommandQuery(e.target.value)}
              style={{
                width: '100%',
                padding: 8,
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                border: '1px solid var(--border)',
                color: 'var(--foreground)',
                marginBottom: 12,
                fontFamily: 'var(--font-main)',
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  generateVirtualizedScaleNodes(1000)
                  setCommandPaletteOpen(false)
                }}
              >
                Generate 1,000 Virtualized Scale Nodes
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setAccessibleTableMode((v) => !v)
                  setCommandPaletteOpen(false)
                }}
              >
                Toggle Accessible Graph Table View (WCAG 2.2 AA)
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  runV4Compiler()
                  setCommandPaletteOpen(false)
                }}
              >
                Run 7-Stage V4 Compiler &amp; Sign Lockfile
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  startMockDebug()
                  setCommandPaletteOpen(false)
                }}
              >
                Start Side-Effect-Free Mock Debug Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FS-16: Enterprise Reference Workflow Templates Modal */}
      {templateModalOpen && (
        <div
          role="dialog"
          aria-label="Enterprise Reference Workflow Templates"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
          }}
        >
          <div className="glass-card" style={{ width: 560, padding: 22, borderRadius: 14, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: 'var(--foreground)' }}>Enterprise Reference Workflow Templates</h3>
              <button type="button" className="secondary-button" onClick={() => setTemplateModalOpen(false)}>
                Close
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                {
                  slug: 'dental-claims-hyperautomation',
                  title: '1. Dental Claims Hyperautomation (EDI 837D / OCR / RPA / DR)',
                  desc: 'Intake -> OCR -> Validation -> Idempotency Queue -> RPA -> Exceptions -> Cutoff -> Reconciliation -> DR Recovery',
                },
                {
                  slug: 'identity-access-provisioning',
                  title: '2. Zero-Trust Identity & Access Provisioning (SoD / CyberArk / Audit)',
                  desc: 'Request -> Policy Validation -> SoD Approval -> CyberArk Secret Read -> SCIM Provisioning -> Evidence -> SOX Audit',
                },
                {
                  slug: 'agentic-commission-operations',
                  title: '3. Agentic Commission Operations (LangGraph / Human Gate / Ledger)',
                  desc: 'SOP Event -> LangGraph Agent Analysis -> VP Approval -> Deterministic Rule Publish -> Batch Execution -> Reconciliation -> Audit',
                },
              ].map((tpl) => (
                <div
                  key={tpl.slug}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--foreground)' }}>{tpl.title}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)', marginTop: 4 }}>{tpl.desc}</div>
                  </div>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => instantiateReferenceTemplate(tpl.slug)}
                  >
                    Use {tpl.slug}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
