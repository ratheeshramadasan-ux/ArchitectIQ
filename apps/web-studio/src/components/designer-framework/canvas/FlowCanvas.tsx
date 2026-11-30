import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  ControlButton,
  Panel,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  reconnectEdge,
  MarkerType,
  ConnectionMode,
  SelectionMode,
} from '@xyflow/react'
import type { Connection, Edge, Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Edit3,
  Link2,
  MessageSquare,
  Sliders,
  Copy,
  CircleDot,
  Trash2,
  LayoutGrid,
  Circle,
  Play,
  Layers,
  Shield,
  Repeat,
  ArrowRightLeft,
  Route,
  Spline,
  FolderTree,
  Share2,
  Map as MapIcon,
  Compass,
  Maximize2,
  X,
  Pin,
  PinOff,
  BoxSelect,
  CheckSquare,
} from 'lucide-react'
import { executeSmartLayout, optimizeConnectorsOnly } from '../layout/SmartLayoutEngine'
import { SmartLayoutModal } from '../layout/SmartLayoutModal'
import { AdvancedFlowEdge } from './AdvancedFlowEdge'
import { refactorIdentifierInObject } from '../refactorIdentifiers'
import {
  isScopeCapableActivity,
  getScopeCapability,
  getPrimaryScopeSection,
  validateScopeNesting,
} from '../UniversalScopeContract'
import { useScopeZoom } from './useScopeZoom'
import { ScopeBreadcrumbBar } from './ScopeBreadcrumbBar'
import type { ScopeBranch } from './scopeNavigation'
import { ActivityCommentModal } from '../ActivityCommentModal'
import { ActivityRenameModal } from '../ActivityRenameModal'
import { ActivityConnectModal } from '../ActivityConnectModal'
import { CreateGroupModal } from '../CreateGroupModal'
import type { CompositeGroupData } from '../CompositeGroupDefinition'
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
  VariableNode,
  ActionNode,
  CompositeScopeNode,
  VisualGroupNode,
  SequenceContainerNode,
  useCanvasDisplayMode,
  useCommentVisibilityMode,
  type DisplayMode,
  type CommentVisibilityMode,
  type FlowComment,
} from '../../flow-studio/SemanticNodeRenderers'

const semanticNodeTypes = {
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
  variableNode: VariableNode,
  actionNode: ActionNode,
  compositeNode: CompositeScopeNode,
  groupNode: VisualGroupNode,
  group: VisualGroupNode,
  sequenceNode: SequenceContainerNode,
}

const customEdgeTypes = {
  advancedFlowEdge: AdvancedFlowEdge,
  smoothstep: AdvancedFlowEdge,
  default: AdvancedFlowEdge,
}

function mapCategoryToNodeType(type: string): string {
  const t = (type || '').toUpperCase()
  if (isScopeCapableActivity(type) || isScopeCapableActivity(t)) return 'compositeNode'
  if (t === 'GROUP' || t === 'VISUAL_GROUP') return 'groupNode'
  if (t === 'SEQUENCE' || t === 'SEQ_CONTAINER') return 'compositeNode'
  if (t.includes('TRY_CATCH') || t.includes('RETRY_SCOPE') || t.includes('SCOPE') || t.includes('COMPOSITE')) return 'compositeNode'
  if (t.includes('TRIGGER') || t.startsWith('TRG_') || t.includes('START')) return 'triggerNode'
  if (t.includes('TERMINAL') || t.includes('END') || t.includes('EXIT') || t.includes('TERMINATE')) return 'terminalNode'
  if (t.includes('DECISION') || t.includes('CONDITION') || t.includes('IF_ELSE')) return 'decisionNode'
  if (t.includes('SWITCH')) return 'switchNode'
  if (t.includes('LOOP') || t.includes('FOR_EACH') || t.includes('WHILE')) return 'compositeNode'
  if (t.includes('AGENT') || t.includes('AI_')) return 'agentNode'
  if (t.includes('APPROVAL') || t.includes('HUMAN')) return 'approvalNode'
  if (t.includes('DOCUMENT') || t.includes('DOC_')) return 'documentNode'
  if (t.includes('DATABASE') || t.includes('SQL') || t.includes('DB_')) return 'databaseNode'
  if (t.includes('DELAY') || t.includes('WAIT')) return 'delayNode'
  if (t.includes('REUSE') || t.includes('SUBFLOW')) return 'reuseNode'
  if (t.includes('VARIABLE') || t.includes('ASSIGN')) return 'variableNode'
  return 'actionNode'
}

const INITIAL_FLOW_NODES: Node[] = [
  {
    id: 'node-trigger-1',
    type: 'triggerNode',
    position: { x: 80, y: 160 },
    data: {
      label: 'HTTP Webhook Received',
      nodeType: 'TRIGGER',
      config: {
        method: 'POST',
        path: '/api/v1/claims/edi-837d',
        auth: 'Bearer JWT',
      },
    },
  },
  {
    id: 'node-doc-1',
    type: 'documentNode',
    position: { x: 340, y: 155 },
    data: {
      label: 'EDI 837D Parser & OCR',
      nodeType: 'DOCUMENT',
      config: {
        provider: 'Google DocAI',
        schema: 'DentalForm837D',
        confidence_threshold: 0.92,
        extract_line_items: true,
      },
    },
  },
  {
    id: 'node-dec-1',
    type: 'decisionNode',
    position: { x: 610, y: 145 },
    data: {
      label: 'Eligibility & Auto-Approve?',
      nodeType: 'DECISION',
      config: {
        expression: 'variables.amount_usd <= 2500',
        timeout_seconds: 30,
      },
    },
  },
  {
    id: 'node-group-1',
    type: 'reuseNode',
    position: { x: 890, y: 220 },
    data: {
      label: 'Claim Validation Group (4 internal activities)',
      nodeType: 'GROUP',
      config: {
        scope_type: 'EXECUTION_SCOPE',
        drill_down_supported: true,
        internal_activities_count: 4,
        description: 'Contains 4 nested activities for policy validation and fraud detection',
      },
    },
  },
  {
    id: 'node-agent-1',
    type: 'agentNode',
    position: { x: 890, y: 70 },
    data: {
      label: 'Claims Adjudicator Agent',
      nodeType: 'AGENT',
      config: {
        agent_name: 'Claims Classifier Agent',
        model: 'gemini-1.5-pro',
        temperature: 0.2,
        enable_tools: true,
      },
    },
  },
  {
    id: 'node-approval-1',
    type: 'approvalNode',
    position: { x: 890, y: 260 },
    data: {
      label: 'Human Specialist Review',
      nodeType: 'APPROVAL',
      config: {
        required_role: 'Senior Adjudicator',
        timeout_hours: 24,
        escalation_rule: 'Auto-reassign on 12h idle',
      },
    },
  },
  {
    id: 'node-term-1',
    type: 'terminalNode',
    position: { x: 1190, y: 160 },
    data: {
      label: 'Settlement Finalized',
      nodeType: 'TERMINAL',
      config: {
        notify_webhook: true,
        audit_log: 'SOX-404-Compliant',
      },
    },
  },
]

const INITIAL_FLOW_EDGES: Edge[] = [
  {
    id: 'e-1-2',
    source: 'node-trigger-1',
    target: 'node-doc-1',
    type: 'advancedFlowEdge',
    animated: true,
    data: { connectorType: 'ONE_DIRECTIONAL', executionMode: 'SYNC', syncMode: 'SYNC', commentsCount: 0 },
    markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent, #BA9731)' },
  },
  {
    id: 'e-2-3',
    source: 'node-doc-1',
    target: 'node-dec-1',
    type: 'advancedFlowEdge',
    animated: true,
    data: { connectorType: 'ONE_DIRECTIONAL', executionMode: 'SYNC', syncMode: 'SYNC', commentsCount: 0 },
    markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent, #BA9731)' },
  },
  {
    id: 'e-3-4',
    source: 'node-dec-1',
    sourceHandle: 'true',
    target: 'node-agent-1',
    type: 'advancedFlowEdge',
    label: 'Auto-Approve (≤ $2.5k)',
    data: {
      connectorType: 'CONDITIONAL_TRUE',
      executionMode: 'SYNC',
      syncMode: 'SYNC',
      condition: 'variables.amount_usd <= 2500',
      commentsCount: 1,
    },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#10b981' },
  },
  {
    id: 'e-3-5',
    source: 'node-dec-1',
    sourceHandle: 'false',
    target: 'node-approval-1',
    type: 'advancedFlowEdge',
    label: 'High Value (> $2.5k)',
    data: {
      connectorType: 'CONDITIONAL_FALSE',
      executionMode: 'ASYNC',
      syncMode: 'ASYNC',
      condition: 'variables.amount_usd > 2500',
      commentsCount: 0,
    },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' },
  },
  {
    id: 'e-4-6',
    source: 'node-agent-1',
    target: 'node-term-1',
    type: 'advancedFlowEdge',
    data: { connectorType: 'ONE_DIRECTIONAL', executionMode: 'SYNC', syncMode: 'SYNC', commentsCount: 0 },
    markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--muted-foreground)' },
  },
  {
    id: 'e-5-6',
    source: 'node-approval-1',
    target: 'node-term-1',
    type: 'advancedFlowEdge',
    data: { connectorType: 'ONE_DIRECTIONAL', executionMode: 'ASYNC', syncMode: 'ASYNC', commentsCount: 0 },
    markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--muted-foreground)' },
  },
]

export interface FlowCanvasProps {
  selectedComponent?: { id: string; type: string; label: string; config?: Record<string, unknown>; activity_id?: string; data?: any } | null
  onSelectComponent: (comp: { id: string; type: string; label: string; config?: Record<string, unknown>; activity_id?: string; data?: any } | null) => void
  onOpenConfigModal?: (comp: { id: string; type: string; label: string; config?: Record<string, unknown>; activity_id?: string; data?: any }) => void
  snapToGrid?: boolean
  highlightedStepId?: string | null
  activeArtifactId?: string
  activeArtifactName?: string
  initialDefinition?: { nodes?: Node[]; edges?: Edge[] }
  onDocumentModified?: () => void
  onSaveGraph?: (nodes: Node[], edges: Edge[]) => void
  isAnchored?: boolean
}

const BLANK_FLOW_NODES: Node[] = []

const BLANK_FLOW_EDGES: Edge[] = []

/**
 * Sanitizes flow nodes by removing orphaned, empty, or stray group/container artifacts
 * that could dirty the canvas.
 */
export function sanitizeFlowNodes(rawNodes: Node[]): Node[] {
  if (!Array.isArray(rawNodes)) return []
  const nodeIds = new Set(rawNodes.map((n) => n.id))

  const isLifecycleNode = (n: Node) => {
    const typeStr = String(n.type || (n.data as any)?.nodeType || '').toUpperCase()
    const labelStr = String((n.data as any)?.label || '').toUpperCase()
    return (
      typeStr.includes('START') ||
      typeStr.includes('TRIGGER') ||
      typeStr.includes('END') ||
      typeStr.includes('TERMINAL') ||
      labelStr === 'START' ||
      labelStr === 'END'
    )
  }

  return rawNodes
    .filter((n) => {
      // 1. Purge accidental ghost groups and unwanted visual group boxes (never real activities like reuseNode)
      if (
        n.type === 'groupNode' ||
        n.type === 'group' ||
        n.id.startsWith('group-') ||
        Boolean(n.data?.isVisualGroup)
      ) {
        if (Boolean(n.data?.isGroupActivity) || Boolean(n.data?.isIntentionalContainer)) {
          return true
        }
        const childIds = ((n.data?.childNodeIds as string[]) || (n.data?.config as any)?.children || [])
          .filter((cid: string) => nodeIds.has(cid) && cid !== n.id)
        if (childIds.length === 0) {
          return false
        }
      }
      // 2. Purge unconfigured empty composite scopes
      if (n.type === 'compositeNode') {
        const childIds = ((n.data?.childNodeIds as string[]) || (n.data?.config as any)?.children || [])
          .filter((cid: string) => nodeIds.has(cid) && cid !== n.id)
        if (childIds.length === 0 && !n.data?.label && !n.data?.config) return false
      }
      return true
    })
    .map((n) => {
      // 3. Workflow Lifecycle Integrity: Ensure Start/End are never trapped inside local scope containers
      if (isLifecycleNode(n) && (n.data?.parentContainerId || n.data?.parentGroupId)) {
        return {
          ...n,
          data: {
            ...n.data,
            parentContainerId: undefined,
            parentGroupId: undefined,
            regionId: undefined,
            region: undefined,
          },
        }
      }
      // Ensure composite containers do not include lifecycle nodes in their childNodeIds
      if (n.type === 'compositeNode' || (n.data as any)?.isIntentionalContainer) {
        const rawChildIds: string[] = (n.data as any)?.childNodeIds || (n.data as any)?.config?.children || []
        const rawChildActs: any[] = (n.data as any)?.childActivities || (n.data as any)?.config?.try_activities || []
        const cleanChildIds = rawChildIds.filter((cid) => {
          const target = rawNodes.find((rn) => rn.id === cid)
          return target ? !isLifecycleNode(target) : true
        })
        const cleanChildActs = rawChildActs.filter((act) => {
          const actType = String(act.nodeType || act.type || '').toUpperCase()
          const actLabel = String(act.label || '').toUpperCase()
          return (
            !actType.includes('START') &&
            !actType.includes('TRIGGER') &&
            !actType.includes('END') &&
            !actType.includes('TERMINAL') &&
            actLabel !== 'START' &&
            actLabel !== 'END'
          )
        })
        return {
          ...n,
          data: {
            ...n.data,
            childNodeIds: cleanChildIds,
            childActivities: cleanChildActs,
            childCount: cleanChildIds.length,
            config: {
              ...(n.data as any)?.config,
              children: cleanChildIds,
              try_activities: cleanChildActs,
              childActivities: cleanChildActs,
            },
          },
        }
      }
      return n
    })
}

export const FlowCanvas: React.FC<FlowCanvasProps> = ({
  selectedComponent,
  onSelectComponent,
  onOpenConfigModal,
  snapToGrid = true,
  highlightedStepId,
  activeArtifactId,
  activeArtifactName = 'Flow',
  initialDefinition,
  onDocumentModified,
  onSaveGraph,
  isAnchored = false,
}) => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const reactFlowCanvasWrapper = useRef<HTMLDivElement>(null)
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null)
  const loadedArtifactRef = useRef<string | undefined>(undefined)

  const [viewportDims, setViewportDims] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  })

  useEffect(() => {
    const targetEl = reactFlowCanvasWrapper.current || reactFlowWrapper.current
    if (!targetEl) return
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect
        if (width > 0 && height > 0) {
          setViewportDims({ width, height })
        }
      }
    })
    ro.observe(targetEl)
    return () => ro.disconnect()
  }, [])

  const scopeZoom = useScopeZoom(viewportDims.width, viewportDims.height, reactFlowInstance)

  const isSampleFlow = useMemo(() => {
    return activeArtifactId === 'sample-claim-processing'
  }, [activeArtifactId])

  const initialNodesToUse = useMemo(() => {
    if (initialDefinition?.nodes && initialDefinition.nodes.length > 0) return sanitizeFlowNodes(initialDefinition.nodes)
    if (isSampleFlow) return sanitizeFlowNodes(INITIAL_FLOW_NODES)
    return BLANK_FLOW_NODES
  }, [initialDefinition, isSampleFlow])

  const initialEdgesToUse = useMemo(() => {
    if (initialDefinition?.edges && initialDefinition.edges.length > 0) return initialDefinition.edges
    if (isSampleFlow) return INITIAL_FLOW_EDGES
    return BLANK_FLOW_EDGES
  }, [initialDefinition, isSampleFlow])

  const [canvasDisplayMode, setCanvasDisplayMode] = useCanvasDisplayMode()
  const [commentVisibility, setCommentVisibility] = useCommentVisibilityMode()
  const [nodes, setNodes, onNodesChangeOriginal] = useNodesState(initialNodesToUse)

  // Synchronize container dragging with contained activities in real-time
  const onNodesChange = useCallback(
    (changes: any[]) => {
      const posChanges = changes.filter((c: any) => c.type === 'position' && c.position && c.dragging)
      if (posChanges.length > 0) {
        const childChanges: any[] = []
        posChanges.forEach((pc: any) => {
          const container = nodes.find((n) => n.id === pc.id)
          if (
            container &&
            (container.type === 'compositeNode' ||
              container.type === 'groupNode' ||
              container.type === 'sequenceNode' ||
              Boolean((container.data as any)?.isIntentionalContainer))
          ) {
            const dx = pc.position.x - container.position.x
            const dy = pc.position.y - container.position.y
            if (dx !== 0 || dy !== 0) {
              const childIds = new Set(
                ((container.data as any)?.childNodeIds as string[]) ||
                (container.data as any)?.config?.children ||
                []
              )
              nodes.forEach((n) => {
                if (
                  n.data?.parentContainerId === container.id ||
                  n.data?.parentGroupId === container.id ||
                  childIds.has(n.id)
                ) {
                  childChanges.push({
                    id: n.id,
                    type: 'position',
                    position: {
                      x: n.position.x + dx,
                      y: n.position.y + dy,
                    },
                    dragging: true,
                  })
                }
              })
            }
          }
        })
        if (childChanges.length > 0) {
          onNodesChangeOriginal([...changes, ...childChanges])
          return
        }
      }
      onNodesChangeOriginal(changes)
    },
    [nodes, onNodesChangeOriginal]
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdgesToUse)
  const [undoStack, setUndoStack] = useState<Array<{ nodes: Node[]; edges: Edge[] }>>([])
  const [redoStack, setRedoStack] = useState<Array<{ nodes: Node[]; edges: Edge[] }>>([])
  const [showMiniMap, setShowMiniMap] = useState<boolean>(false)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; node: Node } | null>(null)
  const [activeConnectorType, setActiveConnectorType] = useState<string>('ONE_DIRECTIONAL')
  const [activeExecutionMode, setActiveExecutionMode] = useState<'SYNC' | 'ASYNC'>('SYNC')
  const [isSmartLayoutModalOpen, setIsSmartLayoutModalOpen] = useState<boolean>(false)
  const [edgeContextMenu, setEdgeContextMenu] = useState<{ x: number; y: number; edge: Edge } | null>(null)
  const [isMarqueeSelect, setIsMarqueeSelect] = useState<boolean>(false)

  const selectedNodes = useMemo(() => nodes.filter((n) => n.selected && !n.hidden), [nodes])
  const availableTargetScopes = useMemo(() => {
    const selectedIdSet = new Set(selectedNodes.map((s) => s.id))
    return nodes.filter(
      (n) => !n.hidden && isScopeCapableActivity(n) && !selectedIdSet.has(n.id)
    )
  }, [nodes, selectedNodes])

  // In-platform activity modals state (eliminating browser window.prompt completely)
  const [commentModal, setCommentModal] = useState<{
    isOpen: boolean
    nodeId: string
    nodeLabel: string
    existingComment: string
    existingComments: FlowComment[]
  }>({
    isOpen: false,
    nodeId: '',
    nodeLabel: '',
    existingComment: '',
    existingComments: [],
  })

  const [renameModal, setRenameModal] = useState<{
    isOpen: boolean
    nodeId: string
    currentLabel: string
  }>({
    isOpen: false,
    nodeId: '',
    currentLabel: '',
  })

  const [connectModal, setConnectModal] = useState<{
    isOpen: boolean
    sourceNodeId: string
    sourceNodeLabel: string
    availableNodes: Array<{ id: string; label: string; type?: string }>
  }>({
    isOpen: false,
    sourceNodeId: '',
    sourceNodeLabel: '',
    availableNodes: [],
  })

  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false)
  const [groupSelectionCandidates, setGroupSelectionCandidates] = useState<Node[]>([])

  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([
    { id: 'root', name: activeArtifactName || (isSampleFlow ? 'Claims Processing' : 'Root Flow') },
  ])

  const activeDrillScopeId = scopeZoom.activeScope?.scopeNodeId || (breadcrumbs.length > 1 ? breadcrumbs[breadcrumbs.length - 1].id : null)
  const activeDrillBranch = scopeZoom.activeScope?.branch || 'TRY'

  const activeDrillScopeIdRef = useRef(activeDrillScopeId)
  activeDrillScopeIdRef.current = activeDrillScopeId

  const activeDrillBranchRef = useRef(activeDrillBranch)
  activeDrillBranchRef.current = activeDrillBranch

  // Sync flow definition when active artifact switches OR when initialDefinition loads asynchronously
  const loadedDefinitionKeyRef = useRef<string>('')
  useEffect(() => {
    if (activeArtifactId) {
      const currentDefKey = `${activeArtifactId}_${initialDefinition?.nodes?.length || 0}_${initialDefinition?.edges?.length || 0}`
      const isNewArtifact = activeArtifactId !== loadedArtifactRef.current
      const isAsyncLoaded = initialDefinition?.nodes && initialDefinition.nodes.length > 0 && nodes.length === 0 && currentDefKey !== loadedDefinitionKeyRef.current

      if (isNewArtifact || isAsyncLoaded) {
        loadedArtifactRef.current = activeArtifactId
        loadedDefinitionKeyRef.current = currentDefKey
        if (initialDefinition?.nodes && initialDefinition.nodes.length > 0) {
          setNodes(sanitizeFlowNodes(initialDefinition.nodes))
          setEdges(initialDefinition.edges || [])
        } else if (isSampleFlow) {
          setNodes(sanitizeFlowNodes(INITIAL_FLOW_NODES))
          setEdges(INITIAL_FLOW_EDGES)
        } else {
          setNodes(BLANK_FLOW_NODES)
          setEdges(BLANK_FLOW_EDGES)
        }
        setBreadcrumbs([{ id: 'root', name: activeArtifactName || (isSampleFlow ? 'Claims Processing' : 'Root Flow') }])
      }
    }
  }, [activeArtifactId, initialDefinition, isSampleFlow, activeArtifactName, setNodes, setEdges, nodes.length])

  // Notify parent tab of graph mutations cleanly without infinite loop
  const notifyGraphChange = useCallback(
    (newNodes: Node[], newEdges: Edge[]) => {
      onDocumentModified?.()
      onSaveGraph?.(newNodes, newEdges)
    },
    [onDocumentModified, onSaveGraph]
  )

  // Clean canvas listener: Purge all ghost boxes and unwanted containers
  useEffect(() => {
    const handleCleanCanvas = () => {
      setNodes((currentNodes) => {
        const cleaned = sanitizeFlowNodes(
          currentNodes.filter(
            (n) => n.type !== 'groupNode' && n.type !== 'group' && !n.id.startsWith('group-') && !n.data?.isVisualGroup
          )
        )
        notifyGraphChange(cleaned, edges)
        return cleaned
      })
    }
    window.addEventListener('architectiq:clean_canvas', handleCleanCanvas)
    return () => window.removeEventListener('architectiq:clean_canvas', handleCleanCanvas)
  }, [edges, notifyGraphChange, setNodes])

  // Auto-clean ghost container nodes on canvas mount or artifact change
  useEffect(() => {
    setNodes((currentNodes) => {
      const cleaned = sanitizeFlowNodes(
        currentNodes.filter(
          (n) => n.type !== 'groupNode' && n.type !== 'group' && !n.id.startsWith('group-') && !n.data?.isVisualGroup
        )
      )
      if (cleaned.length !== currentNodes.length) {
        return cleaned
      }
      return currentNodes
    })
  }, [activeArtifactId, setNodes])

  // Listen for component update events from properties inspector
  useEffect(() => {
    const handleCompUpdate = (e: any) => {
      const targetId = e.detail?.id || e.detail?.nodeId
      if (targetId) {
        setNodes((nds) => {
          const next = nds.map((n) =>
            n.id === targetId
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    label: e.detail.label || (n.data as any)?.label,
                    config: { ...((n.data as any)?.config || {}), ...(e.detail.config || {}) },
                    comments: e.detail.comments !== undefined ? e.detail.comments : (n.data as any)?.comments,
                    comment: e.detail.comment !== undefined ? e.detail.comment : (n.data as any)?.comment,
                    ...(e.detail.data || {}),
                  },
                }
              : n
          )
          notifyGraphChange(next, edges)
          return next
        })
        onDocumentModified?.()
      }
    }
    const handleInsertNode = (e: any) => {
      const detail = e.detail || {}
      const nodeId = detail.id || `node-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
      const currentScopeId = detail.parentContainerId || activeDrillScopeIdRef.current
      const currentBranch = detail.region || activeDrillBranchRef.current || 'BODY'
      const isInsideActiveDrill = Boolean(currentScopeId && currentScopeId !== 'root')

      // Governance: Validate scope depth limits & circular ownership
      if (isScopeCapableActivity(detail.type)) {
        const validation = validateScopeNesting(currentScopeId, detail.type, nodes)
        if (!validation.allowed) {
          console.warn('Scope nesting rejected by governance policy:', validation.error)
          window.dispatchEvent(
            new CustomEvent('architectiq:show_toast', {
              detail: { type: 'warning', message: validation.error },
            })
          )
          alert(validation.error)
          return
        }
      }

      const newNode: Node = {
        id: nodeId,
        type: mapCategoryToNodeType(detail.type),
        position: detail.position || { x: 300, y: 220 },
        selected: true,
        data: {
          label: detail.label,
          nodeType: detail.type,
          activity_id: detail.activity_id || detail.type,
          config: detail.config || {},
          ...(isInsideActiveDrill
            ? {
                parentContainerId: currentScopeId,
                regionId: currentBranch,
                region: currentBranch,
              }
            : {}),
        },
      }
      setNodes((nds) => {
        const deselected = nds.map((n) => (n.selected ? { ...n, selected: false } : n))
        let next = [...deselected, newNode]
        if (isInsideActiveDrill) {
          next = next.map((n) => {
            if (n.id === currentScopeId) {
              const prevChildIds = (n.data as any)?.childNodeIds || []
              const prevChildActivities = (n.data as any)?.childActivities || []
              return {
                ...n,
                data: {
                  ...n.data,
                  childNodeIds: [...prevChildIds, nodeId],
                  childActivities: [
                    ...prevChildActivities,
                    {
                      id: nodeId,
                      label: detail.label,
                      nodeType: detail.type,
                      region: currentBranch,
                    },
                  ],
                },
              }
            }
            return n
          })
        }
        notifyGraphChange(next, edges)
        return next
      })
      onSelectComponent({
        id: nodeId,
        type: detail.type,
        label: detail.label,
        activity_id: detail.activity_id || detail.type,
        config: detail.config || {},
        data: newNode.data,
      })
      onDocumentModified?.()
    }
    const handleEdgeUpdate = (e: any) => {
      const edgeId = e.detail?.id || e.detail?.edgeId
      if (!edgeId) return
      setEdges((currentEdges) => {
        const next = currentEdges.map((edge) =>
          edge.id === edgeId
            ? {
                ...edge,
                label: e.detail.label !== undefined ? e.detail.label : edge.label,
                data: {
                  ...(edge.data || {}),
                  ...(e.detail.config || {}),
                  ...(e.detail.passedVariables ? { passedVariables: e.detail.passedVariables } : {}),
                  ...(e.detail.comments ? { comments: e.detail.comments, commentsCount: e.detail.comments.length } : {}),
                },
              }
            : edge
        )
        notifyGraphChange(nodes, next)
        return next
      })
    }
    const handleInsertEdge = (e: any) => {
      if (!e.detail?.id || !e.detail?.source || !e.detail?.target) return
      const assignedType = e.detail?.connectorType || activeConnectorType || 'ONE_DIRECTIONAL'
      const assignedExecMode = e.detail?.executionMode || activeExecutionMode || 'SYNC'
      const newEdge: Edge = {
        id: e.detail.id,
        source: e.detail.source,
        target: e.detail.target,
        sourceHandle: e.detail.sourceHandle || 'handle-right',
        targetHandle: e.detail.targetHandle || 'handle-left',
        type: 'advancedFlowEdge',
        label: e.detail.label,
        animated: true,
        reconnectable: true,
        data: {
          connectorType: assignedType,
          executionMode: assignedExecMode,
          syncMode: assignedExecMode,
          label: e.detail.label,
          condition: e.detail.condition,
          commentsCount: e.detail.commentsCount || 0,
          passedVariables: e.detail.passedVariables,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent, #BA9731)' },
      }
      setEdges((eds) => {
        const next = [...eds, newEdge]
        setNodes((currentNodes) => {
          notifyGraphChange(currentNodes, next)
          return currentNodes
        })
        return next
      })
      onDocumentModified?.()
    }
    const handleSetConnectorMode = (e: any) => {
      if (e.detail?.connectorType) setActiveConnectorType(e.detail.connectorType)
      if (e.detail?.executionMode) setActiveExecutionMode(e.detail.executionMode)
    }
    const handleSelectComponentEvent = (e: any) => {
      if (e.detail) {
        onSelectComponent(e.detail)
      }
    }
    const handleSelectCanvasNode = (e: any) => {
      const { id, activity } = e.detail || {}
      if (!id && !activity) return
      const childId = id || activity?.id
      const foundNode = nodes.find((n) => n.id === childId)
      if (foundNode) {
        setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === childId })))
        onSelectComponent({
          id: foundNode.id,
          type: (foundNode.data as any)?.nodeType || foundNode.type || 'ACTION',
          label: (foundNode.data as any)?.label || foundNode.id,
          config: (foundNode.data as any)?.config || {},
          data: foundNode.data,
        })
      } else if (activity) {
        onSelectComponent({
          id: activity.id,
          type: activity.nodeType || activity.type || 'ACTION',
          label: activity.label || activity.name || activity.id,
          config: activity.config || {},
          data: activity,
        })
      }
    }
    window.addEventListener('architectiq:update_node_data', handleCompUpdate)
    window.addEventListener('architectiq:update_edge_data', handleEdgeUpdate)
    window.addEventListener('architectiq:insert_node', handleInsertNode)
    window.addEventListener('architectiq:insert_edge', handleInsertEdge)
    window.addEventListener('architectiq:set_connector_mode', handleSetConnectorMode)
    window.addEventListener('architectiq:select_component', handleSelectComponentEvent)
    window.addEventListener('architectiq:select_canvas_node', handleSelectCanvasNode)
    return () => {
      window.removeEventListener('architectiq:update_node_data', handleCompUpdate)
      window.removeEventListener('architectiq:update_edge_data', handleEdgeUpdate)
      window.removeEventListener('architectiq:insert_node', handleInsertNode)
      window.removeEventListener('architectiq:insert_edge', handleInsertEdge)
      window.removeEventListener('architectiq:set_connector_mode', handleSetConnectorMode)
      window.removeEventListener('architectiq:select_component', handleSelectComponentEvent)
      window.removeEventListener('architectiq:select_canvas_node', handleSelectCanvasNode)
    }
  }, [setNodes, setEdges, nodes, edges, notifyGraphChange, onDocumentModified])

  // Push graph state to undo stack before mutation
  const pushUndoSnapshot = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-25), { nodes, edges }])
    setRedoStack([])
    onDocumentModified?.()
  }, [nodes, edges, onDocumentModified])

  // Listen for identifier rename refactoring (variables & arguments)
  useEffect(() => {
    const handleRefactorIdentifier = (e: any) => {
      const { oldName, newName, isArgument } = e.detail || {}
      if (!oldName || !newName || oldName === newName) return
      pushUndoSnapshot()
      setNodes((currentNodes) => {
        const nextNodes = currentNodes.map((n) => ({
          ...n,
          data: refactorIdentifierInObject(n.data, oldName, newName, isArgument),
        }))
        setEdges((currentEdges) => {
          const nextEdges = currentEdges.map((ed) => ({
            ...ed,
            label: ed.label ? refactorIdentifierInObject(ed.label, oldName, newName, isArgument) : ed.label,
            data: refactorIdentifierInObject(ed.data, oldName, newName, isArgument),
          }))
          notifyGraphChange(nextNodes, nextEdges)
          return nextEdges
        })
        return nextNodes
      })
      onDocumentModified?.()
    }
    window.addEventListener('architectiq:refactor_identifier', handleRefactorIdentifier)
    return () => window.removeEventListener('architectiq:refactor_identifier', handleRefactorIdentifier)
  }, [pushUndoSnapshot, setNodes, setEdges, notifyGraphChange, onDocumentModified])

  // Handlers for In-Platform Activity Modals (No native window.prompt)
  const handleSaveComment = useCallback(
    (commentText: string, isResolved: boolean) => {
      if (!commentModal.nodeId) return
      pushUndoSnapshot()
      const targetNodeId = commentModal.nodeId

      const newCommentItem: FlowComment = {
        id: `c-${Date.now()}`,
        author: 'Ratheesh Ramadasan',
        timestamp: new Date().toISOString(),
        text: commentText,
        resolved: isResolved,
      }

      const updatedNodes = nodes.map((n) => {
        if (n.id !== targetNodeId) return n
        const prevComments: FlowComment[] = Array.isArray((n.data as any)?.comments)
          ? (n.data as any).comments
          : []
        const nextComments: FlowComment[] = commentText
          ? prevComments.length > 0
            ? [{ ...prevComments[0], text: commentText, resolved: isResolved, timestamp: new Date().toISOString() }, ...prevComments.slice(1)]
            : [newCommentItem]
          : []

        return {
          ...n,
          data: {
            ...n.data,
            comment: commentText,
            comments: nextComments,
            commentsCount: nextComments.length,
            config: {
              ...((n.data as any)?.config || {}),
              comment: commentText,
            },
          },
        }
      })

      setNodes(updatedNodes)
      notifyGraphChange(updatedNodes, edges)
      onDocumentModified?.()
      setCommentModal((prev) => ({ ...prev, isOpen: false }))

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: commentText ? 'Comment note attached to activity.' : 'Comment cleared.',
            type: 'success',
          },
        })
      )
    },
    [commentModal.nodeId, pushUndoSnapshot, nodes, edges, notifyGraphChange, onDocumentModified, setNodes]
  )

  const handleDeleteComment = useCallback(() => {
    if (!commentModal.nodeId) return
    pushUndoSnapshot()
    const targetNodeId = commentModal.nodeId

    const updatedNodes = nodes.map((n) => {
      if (n.id !== targetNodeId) return n
      return {
        ...n,
        data: {
          ...n.data,
          comment: '',
          comments: [],
          commentsCount: 0,
          config: {
            ...((n.data as any)?.config || {}),
            comment: '',
          },
        },
      }
    })

    setNodes(updatedNodes)
    notifyGraphChange(updatedNodes, edges)
    onDocumentModified?.()
    setCommentModal((prev) => ({ ...prev, isOpen: false }))

    window.dispatchEvent(
      new CustomEvent('architectiq:toast', {
        detail: { message: 'Comment note removed from activity.', type: 'info' },
      })
    )
  }, [commentModal.nodeId, pushUndoSnapshot, nodes, edges, notifyGraphChange, onDocumentModified, setNodes])

  const handleSaveRename = useCallback(
    (newLabel: string) => {
      if (!renameModal.nodeId || !newLabel.trim()) return
      pushUndoSnapshot()
      const targetNodeId = renameModal.nodeId
      const trimmed = newLabel.trim()

      const updatedNodes = nodes.map((n) =>
        n.id === targetNodeId
          ? {
              ...n,
              data: {
                ...n.data,
                label: trimmed,
              },
            }
          : n
      )

      setNodes(updatedNodes)
      notifyGraphChange(updatedNodes, edges)
      const target = updatedNodes.find((n) => n.id === targetNodeId)
      if (target) {
        onSelectComponent({
          id: target.id,
          type: (target.data as any)?.nodeType || target.type || 'ACTION',
          label: trimmed,
          config: (target.data as any)?.config || {},
        })
      }
      onDocumentModified?.()
      setRenameModal((prev) => ({ ...prev, isOpen: false }))

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: { message: `Activity renamed to "${trimmed}".`, type: 'success' },
        })
      )
    },
    [renameModal.nodeId, pushUndoSnapshot, nodes, edges, notifyGraphChange, onDocumentModified, onSelectComponent, setNodes]
  )

  const handleConfirmConnect = useCallback(
    (targetNodeId: string) => {
      if (!connectModal.sourceNodeId || !targetNodeId) return
      pushUndoSnapshot()

      const srcNode = nodes.find((n) => n.id === connectModal.sourceNodeId)
      const srcType = String((srcNode?.data as any)?.nodeType || srcNode?.type || '').toUpperCase()
      const isDecision =
        srcType.includes('DECISION') ||
        srcType.includes('IF_ELSE') ||
        (srcNode?.data as any)?.categoryTag === 'DECISION'
      const isSwitch =
        srcType.includes('SWITCH') || (srcNode?.data as any)?.categoryTag === 'SWITCH'

      let assignedType = 'DIRECT'
      let assignedLabel = 'Sequence'
      let edgeColor = 'var(--accent, #BA9731)'
      let srcHandle = 'handle-right'

      if (isDecision) {
        const existingOut = edges.filter((e) => e.source === connectModal.sourceNodeId)
        if (existingOut.length === 0) {
          assignedType = 'CONDITIONAL_TRUE'
          assignedLabel = 'True'
          edgeColor = '#10b981'
          srcHandle = 'true'
        } else {
          assignedType = 'CONDITIONAL_FALSE'
          assignedLabel = 'False'
          edgeColor = '#ef4444'
          srcHandle = 'false'
        }
      } else if (isSwitch) {
        const existingOut = edges.filter((e) => e.source === connectModal.sourceNodeId)
        if (existingOut.length === 0) {
          assignedType = 'ONE_DIRECTIONAL'
          assignedLabel = 'Case 1'
          edgeColor = '#3b82f6'
          srcHandle = 'case_1'
        } else if (existingOut.length === 1) {
          assignedType = 'ONE_DIRECTIONAL'
          assignedLabel = 'Case 2'
          edgeColor = '#14b8a6'
          srcHandle = 'case_2'
        } else {
          assignedType = 'ONE_DIRECTIONAL'
          assignedLabel = 'Default'
          edgeColor = '#a855f7'
          srcHandle = 'default'
        }
      }

      const newEdge: Edge = {
        id: `edge-${connectModal.sourceNodeId}-${targetNodeId}-${Date.now()}`,
        source: connectModal.sourceNodeId,
        target: targetNodeId,
        sourceHandle: srcHandle,
        targetHandle: 'handle-left',
        type: 'advancedFlowEdge',
        label: assignedLabel,
        animated: true,
        style: { stroke: edgeColor, strokeWidth: 2 },
        data: {
          connectorType: assignedType,
          label: assignedLabel,
          executionMode: 'SYNC',
          syncMode: 'SYNC',
          commentsCount: 0,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: edgeColor },
      }

      const updatedEdges = [...edges, newEdge]
      setEdges(updatedEdges)
      notifyGraphChange(nodes, updatedEdges)
      onDocumentModified?.()
      setConnectModal((prev) => ({ ...prev, isOpen: false }))

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: { message: `Activities connected via ${assignedLabel} branch.`, type: 'success' },
        })
      )
    },
    [connectModal.sourceNodeId, pushUndoSnapshot, edges, nodes, notifyGraphChange, onDocumentModified, setEdges]
  )

  // Edge & Connector Manipulation Handlers
  const handleChangeEdgeDirection = useCallback(
    (edge: Edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.source)
      const targetNode = nodes.find((n) => n.id === edge.target)

      // Semantic validation: Start / Trigger activities cannot be the target of an inbound execution flow.
      // Reversing this edge would make sourceNode the new target, which is blocked if it is a Start/Trigger node!
      const sourceType = String((sourceNode?.data as any)?.nodeType || sourceNode?.type || '').toUpperCase()
      if (
        sourceType.includes('START') ||
        sourceType.includes('TRIGGER') ||
        sourceType.startsWith('TRG_')
      ) {
        window.dispatchEvent(
          new CustomEvent('architectiq:toast', {
            detail: {
              message: 'Cannot reverse connector: Start / Trigger activity cannot have inbound execution flows.',
              type: 'error',
            },
          })
        )
        setEdgeContextMenu(null)
        return
      }

      pushUndoSnapshot()

      const newSource = edge.target
      const newTarget = edge.source
      const newSourceHandle = edge.targetHandle || 'handle-right'
      const newTargetHandle = edge.sourceHandle || 'handle-left'

      const updatedEdges = edges.map((e) =>
        e.id === edge.id
          ? {
              ...e,
              source: newSource,
              target: newTarget,
              sourceHandle: newSourceHandle,
              targetHandle: newTargetHandle,
              data: {
                ...(e.data || {}),
                sourceHandle: newSourceHandle,
                targetHandle: newTargetHandle,
              },
            }
          : e
      )

      setEdges(updatedEdges)
      notifyGraphChange(nodes, updatedEdges)
      onDocumentModified?.()
      setEdgeContextMenu(null)

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Reversed connector direction: ${targetNode?.data?.label || newSource} → ${sourceNode?.data?.label || newTarget}.`,
            type: 'success',
          },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setEdges, notifyGraphChange, onDocumentModified]
  )

  const handleChangeEdgeAnchor = useCallback(
    (edge: Edge, which: 'source' | 'target', handleId: string) => {
      pushUndoSnapshot()
      const updatedEdges = edges.map((e) => {
        if (e.id !== edge.id) return e
        if (which === 'source') {
          return {
            ...e,
            sourceHandle: handleId,
            data: { ...(e.data || {}), sourceHandle: handleId, isCustomAnchorPinned: true },
          }
        }
        return {
          ...e,
          targetHandle: handleId,
          data: { ...(e.data || {}), targetHandle: handleId, isCustomAnchorPinned: true },
        }
      })
      setEdges(updatedEdges)
      notifyGraphChange(nodes, updatedEdges)
      onDocumentModified?.()
      setEdgeContextMenu(null)
    },
    [edges, nodes, pushUndoSnapshot, setEdges, notifyGraphChange, onDocumentModified]
  )

  const handleAutoRouteEdge = useCallback(
    (edge: Edge) => {
      const srcNode = nodes.find((n) => n.id === edge.source)
      const tgtNode = nodes.find((n) => n.id === edge.target)
      if (!srcNode || !tgtNode) {
        setEdgeContextMenu(null)
        return
      }

      pushUndoSnapshot()
      const dx = tgtNode.position.x - srcNode.position.x
      const dy = tgtNode.position.y - srcNode.position.y

      let newSourceHandle = 'handle-right'
      let newTargetHandle = 'handle-left'

      if (Math.abs(dx) >= Math.abs(dy)) {
        if (dx >= 0) {
          newSourceHandle = 'handle-right'
          newTargetHandle = 'handle-left'
        } else {
          newSourceHandle = 'handle-left'
          newTargetHandle = 'handle-right'
        }
      } else {
        if (dy >= 0) {
          newSourceHandle = 'handle-bottom'
          newTargetHandle = 'handle-top'
        } else {
          newSourceHandle = 'handle-top'
          newTargetHandle = 'handle-bottom'
        }
      }

      const updatedEdges = edges.map((e) =>
        e.id === edge.id
          ? {
              ...e,
              sourceHandle: newSourceHandle,
              targetHandle: newTargetHandle,
              data: {
                ...(e.data || {}),
                sourceHandle: newSourceHandle,
                targetHandle: newTargetHandle,
                isCustomAnchorPinned: false,
              },
            }
          : e
      )

      setEdges(updatedEdges)
      notifyGraphChange(nodes, updatedEdges)
      onDocumentModified?.()
      setEdgeContextMenu(null)

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Auto-routed connector cleanly without loops.`,
            type: 'success',
          },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setEdges, notifyGraphChange, onDocumentModified]
  )

  const handleToggleRoutingStyle = useCallback(
    (edge: Edge) => {
      pushUndoSnapshot()
      const current = (edge.data as any)?.routingStyle || 'smooth'
      const next = current === 'orthogonal' ? 'smooth' : 'orthogonal'

      const updatedEdges = edges.map((e) =>
        e.id === edge.id
          ? {
              ...e,
              data: {
                ...(e.data || {}),
                routingStyle: next,
              },
            }
          : e
      )

      setEdges(updatedEdges)
      notifyGraphChange(nodes, updatedEdges)
      onDocumentModified?.()
      setEdgeContextMenu(null)
    },
    [edges, nodes, pushUndoSnapshot, setEdges, notifyGraphChange, onDocumentModified]
  )

  const handleDeleteEdge = useCallback(
    (edge: Edge) => {
      pushUndoSnapshot()
      const remaining = edges.filter((e) => e.id !== edge.id)
      setEdges(remaining)
      notifyGraphChange(nodes, remaining)
      onDocumentModified?.()
      if (selectedComponent && selectedComponent.id === edge.id) {
        onSelectComponent(null)
      }
      setEdgeContextMenu(null)
    },
    [edges, nodes, pushUndoSnapshot, setEdges, notifyGraphChange, onDocumentModified, selectedComponent, onSelectComponent]
  )

  // Align & Distribute Handlers
  const handleAlignNodes = useCallback(
    (direction: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
      const selected = nodes.filter((n) => n.selected)
      const targets = selected.length >= 2 ? selected : nodes
      if (targets.length < 2) return

      pushUndoSnapshot()
      const targetIds = new Set(targets.map((n) => n.id))

      let alignFn: (n: Node) => { x: number; y: number }

      if (direction === 'left') {
        const minX = Math.min(...targets.map((n) => n.position.x))
        alignFn = (n) => ({ x: minX, y: n.position.y })
      } else if (direction === 'center') {
        const minX = Math.min(...targets.map((n) => n.position.x))
        const maxX = Math.max(...targets.map((n) => n.position.x + (n.measured?.width || 200)))
        const midX = (minX + maxX) / 2
        alignFn = (n) => ({ x: Math.round(midX - (n.measured?.width || 200) / 2), y: n.position.y })
      } else if (direction === 'right') {
        const maxX = Math.max(...targets.map((n) => n.position.x + (n.measured?.width || 200)))
        alignFn = (n) => ({ x: maxX - (n.measured?.width || 200), y: n.position.y })
      } else if (direction === 'top') {
        const minY = Math.min(...targets.map((n) => n.position.y))
        alignFn = (n) => ({ x: n.position.x, y: minY })
      } else if (direction === 'middle') {
        const minY = Math.min(...targets.map((n) => n.position.y))
        const maxY = Math.max(...targets.map((n) => n.position.y + (n.measured?.height || 64)))
        const midY = (minY + maxY) / 2
        alignFn = (n) => ({ x: n.position.x, y: Math.round(midY - (n.measured?.height || 64) / 2) })
      } else {
        const maxY = Math.max(...targets.map((n) => n.position.y + (n.measured?.height || 64)))
        alignFn = (n) => ({ x: n.position.x, y: maxY - (n.measured?.height || 64) })
      }

      const updatedNodes = nodes.map((n) => (targetIds.has(n.id) ? { ...n, position: alignFn(n) } : n))
      setNodes(updatedNodes)
      notifyGraphChange(updatedNodes, edges)
      onDocumentModified?.()
    },
    [nodes, edges, pushUndoSnapshot, setNodes, notifyGraphChange, onDocumentModified]
  )

  const handleDistributeNodes = useCallback(
    (axis: 'horizontal' | 'vertical') => {
      const selected = nodes.filter((n) => n.selected)
      const targets = selected.length >= 3 ? selected : nodes
      if (targets.length < 3) return

      pushUndoSnapshot()
      const sorted = [...targets].sort((a, b) =>
        axis === 'horizontal' ? a.position.x - b.position.x : a.position.y - b.position.y
      )

      const first = sorted[0]
      const last = sorted[sorted.length - 1]
      const targetMap = new Map<string, { x: number; y: number }>()

      if (axis === 'horizontal') {
        const totalSpan = last.position.x - first.position.x
        const step = totalSpan / (sorted.length - 1)
        sorted.forEach((n, idx) => {
          targetMap.set(n.id, { x: Math.round(first.position.x + idx * step), y: n.position.y })
        })
      } else {
        const totalSpan = last.position.y - first.position.y
        const step = totalSpan / (sorted.length - 1)
        sorted.forEach((n, idx) => {
          targetMap.set(n.id, { x: n.position.x, y: Math.round(first.position.y + idx * step) })
        })
      }

      const updatedNodes = nodes.map((n) => (targetMap.has(n.id) ? { ...n, position: targetMap.get(n.id)! } : n))
      setNodes(updatedNodes)
      notifyGraphChange(updatedNodes, edges)
      onDocumentModified?.()
    },
    [nodes, edges, pushUndoSnapshot, setNodes, notifyGraphChange, onDocumentModified]
  )

  // Composite Group Orchestration Handlers
  const handleGroupSelection = useCallback(() => {
    const selected = nodes.filter((n) => n.selected && n.type !== 'groupNode')
    const candidates =
      selected.length > 0
        ? selected
        : selectedComponent && selectedComponent.type !== 'groupNode'
          ? nodes.filter((n) => n.id === selectedComponent.id)
          : []

    if (candidates.length === 0) {
      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: 'Select one or more activities to convert into a Group Activity.',
            type: 'info',
          },
        })
      )
      return
    }

    setGroupSelectionCandidates(candidates)
    setIsCreateGroupModalOpen(true)
  }, [nodes, selectedComponent])

  const handleConfirmCreateGroup = useCallback(
    (config: Partial<CompositeGroupData>) => {
      if (groupSelectionCandidates.length === 0) return
      pushUndoSnapshot()

      const candidates = groupSelectionCandidates
      const minX = Math.min(...candidates.map((n) => n.position.x))
      const minY = Math.min(...candidates.map((n) => n.position.y))
      const maxX = Math.max(...candidates.map((n) => n.position.x + (n.measured?.width || 200)))
      const maxY = Math.max(...candidates.map((n) => n.position.y + (n.measured?.height || 64)))

      const groupId = `grp_${Date.now()}`
      const candIds = new Set(candidates.map((n) => n.id))
      const gName = config.name || config.label || 'Composite Group'
      const gMode = config.executionMode || 'sequential'

      const groupWidth = Math.max(300, maxX - minX + 64)
      const groupHeight = Math.max(180, maxY - minY + 76)
      const groupNode: Node = {
        id: groupId,
        type: 'groupNode',
        zIndex: -1,
        position: { x: minX - 32, y: minY - 48 },
        style: {
          width: groupWidth,
          height: groupHeight,
          zIndex: -1,
        },
        data: {
          label: gName,
          name: gName,
          width: groupWidth,
          height: groupHeight,
          nodeType: 'GROUP',
          isIntentionalContainer: true,
          isGroupActivity: true,
          executionMode: gMode,
          failurePolicy: config.failurePolicy || 'fail_parent',
          completionPolicy: config.completionPolicy || 'wait_all',
          maxConcurrency: config.maxConcurrency || 4,
          aggregationStrategy: config.aggregationStrategy || 'collect',
          displayMode: 'expanded',
          childNodeIds: candidates.map((n) => n.id),
          childActivities: candidates.map((n) => ({ id: n.id, label: (n.data as any)?.label || n.id })),
          candidateCount: candidates.length,
          config: {
            name: gName,
            executionMode: gMode,
            failurePolicy: config.failurePolicy || 'fail_parent',
            completionPolicy: config.completionPolicy || 'wait_all',
            maxConcurrency: config.maxConcurrency || 4,
            aggregationStrategy: config.aggregationStrategy || 'collect',
            children: candidates.map((n) => n.id),
          },
        },
      }

      // Edge Rewiring:
      // 1. External edges going into any candidate -> rewire target to groupId
      // 2. External edges coming out of any candidate -> rewire source to groupId
      // 3. Internal edges (between candidates) -> keep if sequential, or handle parallel branches
      const updatedEdges: Edge[] = edges.map((e) => {
        const isSourceIn = candIds.has(e.source)
        const isTargetIn = candIds.has(e.target)

        // Internal edge between grouped activities
        if (isSourceIn && isTargetIn) {
          return e
        }

        // External edge leading into the group
        if (!isSourceIn && isTargetIn) {
          return {
            ...e,
            target: groupId,
            targetHandle: 'in',
          }
        }

        // External edge leading out of the group
        if (isSourceIn && !isTargetIn) {
          return {
            ...e,
            source: groupId,
            sourceHandle: 'out',
          }
        }

        return e
      })

      // If sequential and no internal edges exist between candidates, chain them sequentially
      if (gMode === 'sequential' && candidates.length > 1) {
        const sorted = [...candidates].sort((a, b) => a.position.x - b.position.x)
        const hasExistingInternal = updatedEdges.some((e) => candIds.has(e.source) && candIds.has(e.target))
        if (!hasExistingInternal) {
          for (let i = 0; i < sorted.length - 1; i++) {
            const edgeId = `edge-group-internal-${Date.now()}-${i}`
            updatedEdges.push({
              id: edgeId,
              source: sorted[i].id,
              target: sorted[i + 1].id,
              type: 'advancedFlowEdge',
              data: {
                isConnecting: false,
                sourceActivity: (sorted[i].data as any)?.label || sorted[i].id,
                targetActivity: (sorted[i + 1].data as any)?.label || sorted[i + 1].id,
              },
            })
          }
        }
      }

      const updatedNodes: Node[] = [
        groupNode,
        ...nodes.map((n) => {
          if (candIds.has(n.id)) {
            return {
              ...n,
              selected: false,
              data: {
                ...n.data,
                parentGroupId: groupId,
              },
            }
          }
          return n
        }),
      ]

      setNodes(updatedNodes)
      setEdges(updatedEdges)
      notifyGraphChange(updatedNodes, updatedEdges)
      onDocumentModified?.()
      setIsCreateGroupModalOpen(false)
      setGroupSelectionCandidates([])

      // Automatically select the new Group Activity to view its properties in Inspector
      onSelectComponent({
        id: groupId,
        type: 'GROUP',
        label: gName,
        config: (groupNode.data as any).config,
        data: groupNode.data,
      })

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Group Activity '${gName}' created (${gMode.toUpperCase()} mode).`,
            type: 'success',
          },
        })
      )
    },
    [
      groupSelectionCandidates,
      nodes,
      edges,
      pushUndoSnapshot,
      setNodes,
      setEdges,
      notifyGraphChange,
      onDocumentModified,
      onSelectComponent,
    ]
  )

  const handleDissolveGroup = useCallback(
    (groupId: string) => {
      const targetGroup = nodes.find((n) => n.id === groupId)
      if (!targetGroup) return

      pushUndoSnapshot()
      const childIds = new Set(
        ((targetGroup.data?.childNodeIds as string[]) || (targetGroup.data?.config as any)?.children || []).concat(
          nodes.filter((n) => n.data?.parentGroupId === groupId).map((n) => n.id)
        )
      )

      const childNodes = nodes.filter((n) => childIds.has(n.id)).sort((a, b) => a.position.x - b.position.x)
      const firstChild = childNodes[0]
      const lastChild = childNodes[childNodes.length - 1]

      // Rewire edges:
      // Incoming to group -> rewire to first child
      // Outgoing from group -> rewire from last child
      const nextEdges = edges
        .map((e) => {
          if (e.target === groupId && firstChild) {
            return { ...e, target: firstChild.id }
          }
          if (e.source === groupId && lastChild) {
            return { ...e, source: lastChild.id }
          }
          return e
        })
        .filter((e) => e.source !== groupId && e.target !== groupId)

      const nextNodes = nodes
        .filter((n) => n.id !== groupId)
        .map((n) => {
          if (
            childIds.has(n.id) ||
            n.data?.parentGroupId === groupId ||
            n.data?.parentContainerId === groupId
          ) {
            return {
              ...n,
              hidden: false,
              data: {
                ...n.data,
                parentGroupId: undefined,
                parentContainerId: undefined,
                regionId: undefined,
              },
            }
          }
          return n
        })

      setNodes(nextNodes)
      setEdges(nextEdges)
      notifyGraphChange(nextNodes, nextEdges)
      onDocumentModified?.()

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: { message: `Group '${(targetGroup.data as any)?.label || groupId}' dissolved.`, type: 'info' },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setNodes, setEdges, notifyGraphChange, onDocumentModified]
  )

  const handleToggleGroupExpand = useCallback(
    (groupId: string) => {
      const targetGroup = nodes.find((n) => n.id === groupId)
      if (!targetGroup) return

      pushUndoSnapshot()
      const currentMode = targetGroup.data?.displayMode || 'expanded'
      const nextMode = currentMode === 'expanded' ? 'collapsed' : 'expanded'
      const childIds = new Set(
        ((targetGroup.data?.childNodeIds as string[]) || []).concat(
          nodes.filter((n) => n.data?.parentGroupId === groupId).map((n) => n.id)
        )
      )

      const updatedNodes = nodes.map((n) => {
        if (n.id === groupId) {
          return {
            ...n,
            style: {
              ...n.style,
              width: nextMode === 'collapsed' ? 250 : 360,
              height: nextMode === 'collapsed' ? 68 : 220,
            },
            data: {
              ...n.data,
              displayMode: nextMode,
            },
          }
        }
        if (childIds.has(n.id)) {
          return {
            ...n,
            hidden: nextMode === 'collapsed',
          }
        }
        return n
      })

      setNodes(updatedNodes)
      notifyGraphChange(updatedNodes, edges)
      onDocumentModified?.()
    },
    [nodes, edges, pushUndoSnapshot, setNodes, notifyGraphChange, onDocumentModified]
  )

  const handleWrapSequence = useCallback(
    (targetNodeIds?: string[]) => {
      const selected = nodes.filter((n) => n.selected && n.type !== 'sequenceNode')
      const targets = targetNodeIds && targetNodeIds.length > 0
        ? nodes.filter((n) => targetNodeIds.includes(n.id))
        : selected.length > 0
        ? selected
        : []

      if (targets.length < 2) return

      pushUndoSnapshot()
      const minX = Math.min(...targets.map((n) => n.position.x))
      const minY = Math.min(...targets.map((n) => n.position.y))
      const maxX = Math.max(...targets.map((n) => n.position.x + (n.measured?.width || 200)))
      const maxY = Math.max(...targets.map((n) => n.position.y + (n.measured?.height || 64)))

      const seqId = `sequence-${Date.now()}`
      const targetIds = targets.map((n) => n.id)
      const targetIdSet = new Set(targetIds)

      const seqNode: Node = {
        id: seqId,
        type: 'sequenceNode',
        position: { x: minX - 24, y: minY - 44 },
        style: {
          width: Math.max(300, maxX - minX + 48),
          height: Math.max(160, maxY - minY + 64),
        },
        data: {
          label: 'Sequence Container',
          nodeType: 'SEQUENCE',
          isSequence: true,
          isExpanded: true,
          childNodeIds: targetIds,
          sequenceVariables: [],
          inputPorts: [{ id: 'in', label: 'In' }],
          outputPorts: [{ id: 'out', label: 'Out' }],
          config: {
            children: targetIds,
            drill_down_supported: true,
          },
        },
      }

      const updatedNodes = [
        seqNode,
        ...nodes.map((n) => (targetIdSet.has(n.id) ? { ...n, data: { ...n.data, parentContainerId: seqId } } : n)),
      ]

      const firstChildId = targetIds[0]
      const lastChildId = targetIds[targetIds.length - 1]

      const updatedEdges = edges.map((e) => {
        if (!targetIdSet.has(e.source) && e.target === firstChildId) {
          return { ...e, target: seqId, targetHandle: 'handle-left' }
        }
        if (e.source === lastChildId && !targetIdSet.has(e.target)) {
          return { ...e, source: seqId, sourceHandle: 'handle-right' }
        }
        return e
      })

      setNodes(updatedNodes)
      setEdges(updatedEdges)
      notifyGraphChange(updatedNodes, updatedEdges)
      onDocumentModified?.()
    },
    [nodes, edges, pushUndoSnapshot, setNodes, setEdges, notifyGraphChange, onDocumentModified]
  )

  const handleDissolveSequence = useCallback(
    (sequenceId: string) => {
      const seqNode = nodes.find((n) => n.id === sequenceId)
      if (!seqNode) return

      pushUndoSnapshot()
      const childIds: string[] =
        (seqNode.data?.childNodeIds as string[]) || (seqNode.data?.config as any)?.children || []
      const firstChildId = childIds[0]
      const lastChildId = childIds[childIds.length - 1]

      const nextNodes = nodes
        .filter((n) => n.id !== sequenceId)
        .map((n) => {
          if (childIds.includes(n.id)) {
            return {
              ...n,
              data: {
                ...n.data,
                parentContainerId: undefined,
              },
            }
          }
          return n
        })

      const nextEdges = edges.map((e) => {
        if (e.target === sequenceId && firstChildId) {
          return { ...e, target: firstChildId }
        }
        if (e.source === sequenceId && lastChildId) {
          return { ...e, source: lastChildId }
        }
        return e
      })

      setNodes(nextNodes)
      setEdges(nextEdges)
      notifyGraphChange(nextNodes, nextEdges)
      onDocumentModified?.()

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Dissolved ${seqNode.data?.label || 'Sequence'} safely into flow graph.`,
            type: 'info',
          },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setNodes, setEdges, notifyGraphChange, onDocumentModified]
  )

  const handleExtractSubflow = useCallback(
    (sequenceId: string, sequenceLabel?: string) => {
      const seqNode = nodes.find((n) => n.id === sequenceId)
      if (!seqNode) return

      pushUndoSnapshot()
      const childIds: string[] =
        (seqNode.data?.childNodeIds as string[]) || (seqNode.data?.config as any)?.children || []

      const subflowName = sequenceLabel || seqNode.data?.label || 'Subflow'
      const newSubflowId = `subflow-${Date.now()}`

      const subflowNodes = nodes.filter((n) => childIds.includes(n.id))
      const subflowEdges = edges.filter((e) => childIds.includes(e.source) && childIds.includes(e.target))

      const subflowCallNode: Node = {
        id: `call-${Date.now()}`,
        type: 'reuseNode',
        position: { ...seqNode.position },
        data: {
          label: `Invoke: ${subflowName}`,
          nodeType: 'FLOW_SUBFLOW_CALL',
          config: {
            subflow_id: newSubflowId,
            subflow_version: '1.0.0',
            subflow_name: subflowName,
            input_mapping: {},
            output_mapping: {},
          },
        },
      }

      const remainingNodes = [
        subflowCallNode,
        ...nodes.filter((n) => n.id !== sequenceId && !childIds.includes(n.id)),
      ]

      const remainingEdges = edges
        .filter((e) => !(childIds.includes(e.source) && childIds.includes(e.target)))
        .map((e) => {
          if (e.target === sequenceId) return { ...e, target: subflowCallNode.id }
          if (e.source === sequenceId) return { ...e, source: subflowCallNode.id }
          return e
        })

      setNodes(remainingNodes)
      setEdges(remainingEdges)
      notifyGraphChange(remainingNodes, remainingEdges)
      onDocumentModified?.()

      window.dispatchEvent(
        new CustomEvent('architectiq:subflow_created', {
          detail: {
            subflowId: newSubflowId,
            subflowName,
            definition: {
              nodes: subflowNodes,
              edges: subflowEdges,
              variables: (seqNode.data?.sequenceVariables as any[]) || [],
              arguments: [],
            },
          },
        })
      )

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Extracted sequence into reusable Subflow "${subflowName}".`,
            type: 'success',
          },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setNodes, setEdges, notifyGraphChange, onDocumentModified]
  )

  // Canonical Command Handler (handles actions from Contextual Toolbar, Context Menu, Main Toolbar & Shortcuts)
  const executeDesignerCommand = useCallback(
    (command: string, targetNodeId?: string) => {
      const activeId = targetNodeId || selectedComponent?.id
      const canvasCommands = [
        'undo',
        'redo',
        'auto_layout',
        'align',
        'arrange',
        'arrange_fit_view',
        'fit_to_screen',
        'arrange_selection',
        'arrange_group',
        'optimize_connectors',
        'pin_position',
        'unpin_position',
        'arrange_horizontal',
        'arrange_vertical',
        'arrange_horizontal_rl',
        'arrange_vertical_bt',
        'align_left',
        'align_center',
        'align_right',
        'align_top',
        'align_middle',
        'align_bottom',
        'distribute_horizontal',
        'distribute_vertical',
        'group',
        'ungroup',
        'wrap_sequence',
        'dissolve_sequence',
        'extract_subflow',
      ]
      if (!activeId && !canvasCommands.includes(command)) return

      const targetNode = nodes.find((n) => n.id === activeId)
      const targetEdge = edges.find((edge) => edge.id === activeId)
      if (!targetNode && !targetEdge && !canvasCommands.includes(command)) return

      switch (command) {
        case 'auto_layout':
        case 'arrange':
        case 'arrange_fit_view': {
          pushUndoSnapshot()
          const selectedNodes = nodes.filter((n) => n.selected)
          executeSmartLayout(nodes, edges, {
            preferredStrategy: 'FIT_VIEW',
            selectedOnly: selectedNodes.length > 1,
            viewportWidth: reactFlowWrapper.current?.clientWidth || 1200,
            viewportHeight: reactFlowWrapper.current?.clientHeight || 750,
          })
            .then((res) => {
              setNodes(res.nodes)
              setEdges(res.edges)
              notifyGraphChange(res.nodes, res.edges)
              onDocumentModified?.()
              if (reactFlowInstance) {
                const targetZoom = res.recommendedZoom || 1.0
                reactFlowInstance.zoomTo(targetZoom, { duration: 300 })
              }
              window.dispatchEvent(
                new CustomEvent('architectiq:toast', {
                  detail: {
                    message: `Adaptive Layout: ${res.winningCandidate.name} (Score: ${res.metrics.totalScore}/100, 0 overlaps).`,
                    type: 'success',
                  },
                })
              )
            })
            .catch((err) => {
              console.error('Smart layout error:', err)
            })
          break
        }
        case 'fit_to_screen': {
          if (reactFlowInstance) {
            reactFlowInstance.fitView({ padding: 0.2, duration: 400 })
            window.dispatchEvent(
              new CustomEvent('architectiq:toast', {
                detail: {
                  message: 'Fit to Screen: Viewport adjusted (activity positions preserved).',
                  type: 'info',
                },
              })
            )
          }
          break
        }
        case 'arrange_selection': {
          pushUndoSnapshot()
          executeSmartLayout(nodes, edges, {
            preferredStrategy: 'FIT_VIEW',
            selectedOnly: true,
            viewportWidth: reactFlowWrapper.current?.clientWidth || 1200,
            viewportHeight: reactFlowWrapper.current?.clientHeight || 750,
          })
            .then((res) => {
              setNodes(res.nodes)
              setEdges(res.edges)
              notifyGraphChange(res.nodes, res.edges)
              onDocumentModified?.()
              window.dispatchEvent(
                new CustomEvent('architectiq:toast', {
                  detail: {
                    message: `Arranged selected activities (${res.nodes.filter((n) => n.selected).length} activities, 0 overlaps).`,
                    type: 'success',
                  },
                })
              )
            })
            .catch((err) => {
              console.error('Arrange selection error:', err)
            })
          break
        }
        case 'optimize_connectors': {
          pushUndoSnapshot()
          const optimizedEdges = optimizeConnectorsOnly(nodes, edges, 'RIGHT')
          setEdges(optimizedEdges)
          notifyGraphChange(nodes, optimizedEdges)
          onDocumentModified?.()
          window.dispatchEvent(
            new CustomEvent('architectiq:toast', {
              detail: {
                message: 'Connectors optimized (non-overlapping anchors assigned).',
                type: 'success',
              },
            })
          )
          break
        }
        case 'arrange_group': {
          const groupId = activeId || (selectedComponent?.id as string)
          if (groupId) {
            pushUndoSnapshot()
            executeSmartLayout(nodes, edges, {
              targetGroupId: groupId,
              viewportWidth: reactFlowWrapper.current?.clientWidth || 1200,
              viewportHeight: reactFlowWrapper.current?.clientHeight || 750,
            })
              .then((res) => {
                setNodes(res.nodes)
                setEdges(res.edges)
                notifyGraphChange(res.nodes, res.edges)
                onDocumentModified?.()
                window.dispatchEvent(
                  new CustomEvent('architectiq:toast', {
                    detail: {
                      message: 'Group activities rearranged and container boundary optimized.',
                      type: 'success',
                    },
                  })
                )
              })
              .catch((err) => console.error(err))
          }
          break
        }
        case 'pin_position': {
          if (targetNode) {
            pushUndoSnapshot()
            setNodes((prev) =>
              prev.map((n) => (n.id === targetNode.id ? { ...n, data: { ...n.data, isPinned: true } } : n))
            )
            onDocumentModified?.()
            window.dispatchEvent(
              new CustomEvent('architectiq:toast', {
                detail: {
                  message: `Pinned position of '${(targetNode.data as any)?.label || targetNode.id}'. It will remain fixed during Auto Arrange.`,
                  type: 'info',
                },
              })
            )
          }
          break
        }
        case 'unpin_position': {
          if (targetNode) {
            pushUndoSnapshot()
            setNodes((prev) =>
              prev.map((n) => (n.id === targetNode.id ? { ...n, data: { ...n.data, isPinned: false } } : n))
            )
            onDocumentModified?.()
            window.dispatchEvent(
              new CustomEvent('architectiq:toast', {
                detail: {
                  message: `Unpinned '${(targetNode.data as any)?.label || targetNode.id}'.`,
                  type: 'info',
                },
              })
            )
          }
          break
        }
        case 'arrange_horizontal': {
          pushUndoSnapshot()
          const selectedNodes = nodes.filter((n) => n.selected)
          executeSmartLayout(nodes, edges, {
            preferredStrategy: 'HORIZONTAL',
            preferredDirection: 'RIGHT',
            selectedOnly: selectedNodes.length > 1,
            viewportWidth: reactFlowWrapper.current?.clientWidth || 1200,
            viewportHeight: reactFlowWrapper.current?.clientHeight || 750,
          })
            .then((res) => {
              setNodes(res.nodes)
              setEdges(res.edges)
              notifyGraphChange(res.nodes, res.edges)
              onDocumentModified?.()
              window.dispatchEvent(
                new CustomEvent('architectiq:toast', {
                  detail: {
                    message: `Horizontal auto-arranged: ${res.winningCandidate.name} (Score: ${res.metrics.totalScore}/100, 0 overlaps).`,
                    type: 'success',
                  },
                })
              )
            })
            .catch((err) => {
              console.error('Smart layout error:', err)
            })
          break
        }
        case 'arrange_vertical': {
          pushUndoSnapshot()
          const selectedNodes = nodes.filter((n) => n.selected)
          executeSmartLayout(nodes, edges, {
            preferredStrategy: 'VERTICAL',
            preferredDirection: 'DOWN',
            selectedOnly: selectedNodes.length > 1,
            viewportWidth: reactFlowWrapper.current?.clientWidth || 1200,
            viewportHeight: reactFlowWrapper.current?.clientHeight || 750,
          })
            .then((res) => {
              setNodes(res.nodes)
              setEdges(res.edges)
              notifyGraphChange(res.nodes, res.edges)
              onDocumentModified?.()
              window.dispatchEvent(
                new CustomEvent('architectiq:toast', {
                  detail: {
                    message: `Vertical auto-arranged (Score: ${res.metrics.totalScore}/100, 0 overlaps).`,
                    type: 'success',
                  },
                })
              )
            })
            .catch((err) => {
              console.error('Smart layout error:', err)
            })
          break
        }
        case 'arrange_horizontal_rl': {
          pushUndoSnapshot()
          const selectedNodes = nodes.filter((n) => n.selected)
          executeSmartLayout(nodes, edges, {
            preferredStrategy: 'HORIZONTAL_RL',
            preferredDirection: 'LEFT',
            selectedOnly: selectedNodes.length > 1,
            viewportWidth: reactFlowWrapper.current?.clientWidth || 1200,
            viewportHeight: reactFlowWrapper.current?.clientHeight || 750,
          })
            .then((res) => {
              setNodes(res.nodes)
              setEdges(res.edges)
              notifyGraphChange(res.nodes, res.edges)
              onDocumentModified?.()
            })
            .catch((err) => console.error(err))
          break
        }
        case 'arrange_vertical_bt': {
          pushUndoSnapshot()
          const selectedNodes = nodes.filter((n) => n.selected)
          executeSmartLayout(nodes, edges, {
            preferredStrategy: 'VERTICAL_BT',
            preferredDirection: 'UP',
            selectedOnly: selectedNodes.length > 1,
            viewportWidth: reactFlowWrapper.current?.clientWidth || 1200,
            viewportHeight: reactFlowWrapper.current?.clientHeight || 750,
          })
            .then((res) => {
              setNodes(res.nodes)
              setEdges(res.edges)
              notifyGraphChange(res.nodes, res.edges)
              onDocumentModified?.()
            })
            .catch((err) => console.error(err))
          break
        }
        case 'align':
        case 'align_left': {
          handleAlignNodes('left')
          break
        }
        case 'align_center': {
          handleAlignNodes('center')
          break
        }
        case 'align_right': {
          handleAlignNodes('right')
          break
        }
        case 'align_top': {
          handleAlignNodes('top')
          break
        }
        case 'align_middle': {
          handleAlignNodes('middle')
          break
        }
        case 'align_bottom': {
          handleAlignNodes('bottom')
          break
        }
        case 'distribute_horizontal': {
          handleDistributeNodes('horizontal')
          break
        }
        case 'distribute_vertical': {
          handleDistributeNodes('vertical')
          break
        }
        case 'configure': {
          if (targetNode) {
            const comp = {
              id: targetNode.id,
              type: (targetNode.data as any)?.nodeType || targetNode.type || 'ACTION',
              label: (targetNode.data as any)?.label || targetNode.id,
              config: (targetNode.data as any)?.config || {},
              data: targetNode.data,
            }
            onSelectComponent(comp)
            window.dispatchEvent(new CustomEvent('architectiq:switch_inspector_tab', { detail: 'properties' }))
            if (onOpenConfigModal) onOpenConfigModal(comp)
          }
          break
        }

        case 'variables': {
          if (targetNode) {
            onSelectComponent({
              id: targetNode.id,
              type: (targetNode.data as any)?.nodeType || targetNode.type || 'ACTION',
              label: (targetNode.data as any)?.label || targetNode.id,
              config: (targetNode.data as any)?.config || {},
            })
            window.dispatchEvent(new CustomEvent('architectiq:switch_inspector_tab', { detail: 'variables' }))
          }
          break
        }

        case 'expressions': {
          if (targetNode) {
            onSelectComponent({
              id: targetNode.id,
              type: (targetNode.data as any)?.nodeType || targetNode.type || 'ACTION',
              label: (targetNode.data as any)?.label || targetNode.id,
              config: (targetNode.data as any)?.config || {},
            })
            window.dispatchEvent(new CustomEvent('architectiq:switch_inspector_tab', { detail: 'properties' }))
          }
          break
        }

        case 'test': {
          if (targetNode) {
            window.dispatchEvent(
              new CustomEvent('architectiq:designer_command_unavailable', {
                detail: { command: 'test', reason: 'Use Run Workflow for runtime-backed execution.' },
              })
            )
          }
          break
        }

        case 'rename': {
          if (targetNode) {
            const currentLabel = (targetNode.data as any)?.label || targetNode.id
            setRenameModal({
              isOpen: true,
              nodeId: targetNode.id,
              currentLabel,
            })
          }
          break
        }

        case 'connect': {
          if (targetNode) {
            const otherNodes = nodes.filter((n) => n.id !== targetNode.id)
            if (otherNodes.length === 0) {
              window.dispatchEvent(
                new CustomEvent('architectiq:toast', {
                  detail: { message: 'Add another activity to the flow to connect to.', type: 'info' },
                })
              )
            } else {
              setConnectModal({
                isOpen: true,
                sourceNodeId: targetNode.id,
                sourceNodeLabel: (targetNode.data as any)?.label || targetNode.id,
                availableNodes: otherNodes.map((n) => ({
                  id: n.id,
                  label: (n.data as any)?.label || n.id,
                  type: (n.data as any)?.nodeType || n.type || 'Activity',
                })),
              })
            }
          }
          break
        }

        case 'comment':
        case 'add_comment': {
          if (targetNode) {
            const existingComment =
              (targetNode.data as any)?.comment ||
              (targetNode.data as any)?.config?.comment ||
              ''
            const existingComments = Array.isArray((targetNode.data as any)?.comments)
              ? (targetNode.data as any)?.comments
              : []
            setCommentModal({
              isOpen: true,
              nodeId: targetNode.id,
              nodeLabel: (targetNode.data as any)?.label || targetNode.id,
              existingComment,
              existingComments,
            })
          }
          break
        }

        case 'duplicate': {
          if (targetNode) {
            pushUndoSnapshot()
            const newNodeId = `node-${Date.now()}`
            const offset = 35
            const clonedNode: Node = {
              ...targetNode,
              id: newNodeId,
              selected: true,
              position: {
                x: targetNode.position.x + offset,
                y: targetNode.position.y + offset,
              },
              data: {
                ...targetNode.data,
                label: `${(targetNode.data as any)?.label || 'Activity'} (Copy)`,
                executionStatus: undefined,
              },
            }

            setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), clonedNode])
            onSelectComponent({
              id: newNodeId,
              type: (clonedNode.data as any)?.nodeType || clonedNode.type || 'ACTION',
              label: (clonedNode.data as any)?.label || newNodeId,
              config: (clonedNode.data as any)?.config || {},
            })
          }
          break
        }

        case 'breakpoint': {
          if (targetNode) {
            const currentBp = Boolean((targetNode.data as any)?.hasBreakpoint)
            const nextBp = !currentBp
            setNodes((nds) =>
              nds.map((n) =>
                n.id === targetNode.id
                  ? {
                      ...n,
                      data: {
                        ...n.data,
                        hasBreakpoint: nextBp,
                      },
                    }
                  : n
              )
            )
            window.dispatchEvent(
              new CustomEvent('architectiq:toggle_breakpoint', {
                detail: { nodeId: targetNode.id, enabled: nextBp },
              })
            )
            onDocumentModified?.()
          }
          break
        }

        case 'group': {
          handleGroupSelection()
          break
        }

        case 'ungroup': {
          if (targetNode?.id) {
            handleDissolveGroup(targetNode.id)
          }
          break
        }

        case 'wrap_sequence': {
          handleWrapSequence()
          break
        }

        case 'dissolve_sequence': {
          if (targetNode?.id) {
            handleDissolveSequence(targetNode.id)
          }
          break
        }

        case 'extract_subflow': {
          if (targetNode?.id) {
            handleExtractSubflow(targetNode.id)
          }
          break
        }

        case 'delete': {
          if (targetNode) {
            pushUndoSnapshot()
            const nextNodes = nodes.filter((n) => n.id !== targetNode.id)
            const nextEdges = edges.filter((e) => e.source !== targetNode.id && e.target !== targetNode.id)
            setNodes(nextNodes)
            setEdges(nextEdges)
            notifyGraphChange(nextNodes, nextEdges)
            onSelectComponent(null)
          } else if (targetEdge) {
            pushUndoSnapshot()
            const nextEdges = edges.filter((edge) => edge.id !== targetEdge.id)
            setEdges(nextEdges)
            notifyGraphChange(nodes, nextEdges)
            onSelectComponent(null)
          }
          break
        }

        case 'undo': {
          if (undoStack.length > 0) {
            const previous = undoStack[undoStack.length - 1]
            setRedoStack((prev) => [...prev, { nodes, edges }])
            setUndoStack((prev) => prev.slice(0, -1))
            setNodes(previous.nodes)
            setEdges(previous.edges)
            onDocumentModified?.()
          }
          break
        }

        case 'redo': {
          if (redoStack.length > 0) {
            const next = redoStack[redoStack.length - 1]
            setUndoStack((prev) => [...prev, { nodes, edges }])
            setRedoStack((prev) => prev.slice(0, -1))
            setNodes(next.nodes)
            setEdges(next.edges)
            onDocumentModified?.()
          }
          break
        }

        default:
          break
      }
    },
    [nodes, edges, selectedComponent?.id, undoStack, redoStack, pushUndoSnapshot, onSelectComponent, onOpenConfigModal, onDocumentModified, setNodes, setEdges]
  )

  // Listen to Global Command Bus & Keyboard Shortcuts
  useEffect(() => {
    const handleCommandEvent = (e: any) => {
      if (e.detail?.command === 'open_smart_layout_modal' || e.detail?.command === 'layout_options') {
        setIsSmartLayoutModalOpen(true)
        return
      }
      if (e.detail?.command) {
        executeDesignerCommand(e.detail.command, e.detail.nodeId)
      }
    }

    const handleOpenLayoutModal = () => setIsSmartLayoutModalOpen(true)
    window.addEventListener('architectiq:open_smart_layout_modal', handleOpenLayoutModal)

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if focused in text inputs or textareas
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase()
      if (targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select') return

      if (e.key === 'Enter') {
        const selectedScope = nodes.find(
          (n) =>
            (n.selected || n.id === selectedComponent?.id) &&
            (n.type === 'compositeNode' ||
              String((n.data as any)?.nodeType || '').includes('TRY') ||
              String((n.data as any)?.label || '').toLowerCase().includes('scope'))
        )
        if (selectedScope) {
          e.preventDefault()
          scopeZoom.drillIntoScope(
            selectedScope.id,
            ((selectedScope.data as any)?.config?.primary_region || 'TRY') as ScopeBranch
          )
          setBreadcrumbs((prev) => {
            if (prev.some((p) => p.id === selectedScope.id)) return prev
            return [...prev, { id: selectedScope.id, name: `${(selectedScope.data as any)?.label || 'Scope'} (TRY)` }]
          })
          return
        }
      } else if (e.key === 'Escape' || (e.altKey && e.key === 'ArrowLeft')) {
        if (scopeZoom.scopeStack.length > 0) {
          e.preventDefault()
          scopeZoom.stepOutOfScope(false)
          setBreadcrumbs((prev) => (prev.length > 1 ? prev.slice(0, prev.length - 1) : prev))
          return
        }
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('delete', selectedComponent.id)
        }
      } else if (e.key === 'F9') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('breakpoint', selectedComponent.id)
        }
      } else if (e.key === 'F2') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('rename', selectedComponent.id)
        }
      } else if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('comment', selectedComponent.id)
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('duplicate', selectedComponent.id)
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('test', selectedComponent.id)
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('configure', selectedComponent.id)
        }
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'v') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('variables', selectedComponent.id)
        }
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'x') {
        if (selectedComponent?.id) {
          e.preventDefault()
          executeDesignerCommand('expressions', selectedComponent.id)
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        executeDesignerCommand('undo')
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault()
        executeDesignerCommand('redo')
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
        e.preventDefault()
        if (e.shiftKey) {
          executeDesignerCommand('ungroup', selectedComponent?.id)
        } else {
          executeDesignerCommand('group')
        }
      }
    }

    window.addEventListener('architectiq:designer_command', handleCommandEvent)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('architectiq:open_smart_layout_modal', handleOpenLayoutModal)
      window.removeEventListener('architectiq:designer_command', handleCommandEvent)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [executeDesignerCommand, selectedComponent?.id, nodes, scopeZoom])

  // Visual Flow Debugger state sync listener & edge sparkle animation
  useEffect(() => {
    const handleDebugSync = (e: any) => {
      const d = e.detail
      if (!d) return
      setNodes((nds) => {
        if (d.followExecution && d.currentNodeId && reactFlowInstance) {
          const activeNode = nds.find((n) => n.id === d.currentNodeId)
          if (activeNode?.position) {
            reactFlowInstance.setCenter(
              activeNode.position.x + 80,
              activeNode.position.y + 35,
              { duration: 400 }
            )
          }
        }
        return nds.map((n) => {
          const isCurrent = d.currentNodeId === n.id
          const isCompleted = d.completedNodeIds?.includes(n.id)
          const hasBp = d.breakpoints?.[n.id] !== undefined
            ? Boolean(d.breakpoints[n.id]?.enabled)
            : Boolean((n.data as any)?.hasBreakpoint)
          return {
            ...n,
            data: {
              ...n.data,
              executionStatus: isCurrent ? 'RUNNING' : isCompleted ? 'COMPLETED' : undefined,
              hasBreakpoint: hasBp,
              isCurrentDebugStep: isCurrent,
              debugStepIndex: d.currentStepIndex,
              debugTotalSteps: d.totalSteps,
              isSelectedRange: Boolean(d.selectedRangeNodeIds?.includes(n.id)),
            },
          }
        })
      })
    }

    const handleStepTransition = (e: any) => {
      const { sourceNodeId, targetNodeId, edgeId } = e.detail || {}
      setEdges((eds) =>
        eds.map((edge) => {
          const matches =
            (edgeId && edge.id === edgeId) ||
            (sourceNodeId && targetNodeId && edge.source === sourceNodeId && edge.target === targetNodeId)
          return {
            ...edge,
            data: {
              ...edge.data,
              isSparkling: Boolean(matches),
            },
          }
        })
      )
      // Auto-clear sparkle effect after animation period
      setTimeout(() => {
        setEdges((eds) =>
          eds.map((edge) => ({
            ...edge,
            data: {
              ...edge.data,
              isSparkling: false,
            },
          }))
        )
      }, 1200)
    }

    const handleExternalToggleBreakpoint = (e: any) => {
      const { nodeId, enabled } = e.detail || {}
      if (nodeId) {
        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === nodeId) {
              const currentBp = Boolean((n.data as any)?.hasBreakpoint)
              const nextBp = enabled !== undefined ? enabled : !currentBp
              return {
                ...n,
                data: {
                  ...n.data,
                  hasBreakpoint: nextBp,
                },
              }
            }
            return n
          })
        )
      }
    }

    window.addEventListener('architectiq:debug_state_sync', handleDebugSync)
    window.addEventListener('architectiq:debug_step_transition', handleStepTransition)
    window.addEventListener('architectiq:toggle_breakpoint', handleExternalToggleBreakpoint)
    return () => {
      window.removeEventListener('architectiq:debug_state_sync', handleDebugSync)
      window.removeEventListener('architectiq:debug_step_transition', handleStepTransition)
      window.removeEventListener('architectiq:toggle_breakpoint', handleExternalToggleBreakpoint)
    }
  }, [setNodes, setEdges, reactFlowInstance])

  // Sync node selection style and trace highlight
  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        const isSelected = selectedComponent?.id === n.id
        const isHighlighted = highlightedStepId === n.id
        return {
          ...n,
          selected: isSelected,
          data: {
            ...n.data,
            executionStatus: isHighlighted ? 'RUNNING' : (n.data as any)?.executionStatus,
          },
        }
      })
    )
  }, [selectedComponent?.id, highlightedStepId, setNodes])

  const onConnect = useCallback(
    (params: Connection) => {
      // Auto-align target node to source node if near horizontal
      const srcNode = nodes.find((n) => n.id === params.source)
      const tgtNode = nodes.find((n) => n.id === params.target)
      let effectiveNodes = nodes
      if (srcNode && tgtNode && Math.abs(srcNode.position.y - tgtNode.position.y) <= 40) {
        effectiveNodes = nodes.map((n) =>
          n.id === tgtNode.id ? { ...n, position: { ...n.position, y: srcNode.position.y } } : n
        )
        setNodes(effectiveNodes)
      }

      setEdges((eds) => {
        const srcNode = nodes.find((n) => n.id === params.source)
        const srcType = String((srcNode?.data as any)?.nodeType || srcNode?.type || '').toUpperCase()
        const isDecision =
          srcType.includes('DECISION') ||
          srcType.includes('IF_ELSE') ||
          (srcNode?.data as any)?.categoryTag === 'DECISION'
        const isSwitch =
          srcType.includes('SWITCH') || (srcNode?.data as any)?.categoryTag === 'SWITCH'

        let assignedType = activeConnectorType || 'ONE_DIRECTIONAL'
        let assignedLabel = ''
        let edgeColor = 'var(--accent, #BA9731)'
        let effectiveSourceHandle = params.sourceHandle

        if (isDecision) {
          const existingOut = eds.filter((e) => e.source === params.source)
          const isExplicitFalse = params.sourceHandle === 'false' || params.sourceHandle === 'handle-bottom'
          const isExplicitTrue = params.sourceHandle === 'true' || params.sourceHandle === 'handle-right'

          if (isExplicitFalse || (!isExplicitTrue && existingOut.length > 0)) {
            // Connector 2 (False Branch)
            assignedType = 'CONDITIONAL_FALSE'
            assignedLabel = 'False'
            edgeColor = '#ef4444'
            effectiveSourceHandle = 'false'
          } else {
            // Connector 1 (True Branch)
            assignedType = 'CONDITIONAL_TRUE'
            assignedLabel = 'True'
            edgeColor = '#10b981'
            effectiveSourceHandle = 'true'
          }
        } else if (isSwitch) {
          const existingOut = eds.filter((e) => e.source === params.source)
          const isDefault = params.sourceHandle === 'default' || params.sourceHandle === 'handle-bottom'
          if (isDefault) {
            assignedType = 'ONE_DIRECTIONAL'
            assignedLabel = 'Default'
            edgeColor = '#a855f7'
            effectiveSourceHandle = 'default'
          } else {
            const caseIdx = existingOut.length + 1
            assignedType = 'ONE_DIRECTIONAL'
            assignedLabel = `Case ${caseIdx}`
            edgeColor = caseIdx === 1 ? '#3b82f6' : '#14b8a6'
            effectiveSourceHandle = params.sourceHandle || `case_${caseIdx}`
          }
        } else if (params.sourceHandle === 'true') {
          assignedType = 'CONDITIONAL_TRUE'
          assignedLabel = 'True'
          edgeColor = '#10b981'
        } else if (params.sourceHandle === 'false') {
          assignedType = 'CONDITIONAL_FALSE'
          assignedLabel = 'False'
          edgeColor = '#ef4444'
        }

        const assignedExecMode = activeExecutionMode || 'SYNC'

        const nextEds = addEdge(
          {
            ...params,
            sourceHandle: effectiveSourceHandle || params.sourceHandle || 'handle-right',
            targetHandle: params.targetHandle || 'handle-left',
            type: 'advancedFlowEdge',
            label: assignedLabel,
            animated: true,
            reconnectable: true,
            style: { stroke: edgeColor, strokeWidth: 2 },
            data: {
              connectorType: assignedType,
              label: assignedLabel,
              executionMode: assignedExecMode,
              syncMode: assignedExecMode,
              commentsCount: 0,
            },
            markerEnd: { type: MarkerType.ArrowClosed, color: edgeColor },
          },
          eds
        )
        notifyGraphChange(effectiveNodes, nextEds)
        return nextEds
      })
    },
    [nodes, notifyGraphChange, setNodes, setEdges, activeConnectorType, activeExecutionMode]
  )

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      pushUndoSnapshot()
      setEdges((els) => {
        const nextEds = reconnectEdge(oldEdge, newConnection, els)
        notifyGraphChange(nodes, nextEds)
        return nextEds
      })
      onDocumentModified?.()
    },
    [nodes, notifyGraphChange, setEdges, pushUndoSnapshot, onDocumentModified]
  )

  const isValidConnection = useCallback(
    (connection: Connection | Edge) => {
      if (connection.source === connection.target) return false
      const src = nodes.find((n) => n.id === connection.source)
      const tgt = nodes.find((n) => n.id === connection.target)
      if (!src || !tgt) return false

      const srcType = String((src.data as any)?.nodeType || src.type || '').toUpperCase()
      const tgtType = String((tgt.data as any)?.nodeType || tgt.type || '').toUpperCase()

      // Start nodes cannot have incoming connections
      if (tgtType.includes('START') || tgtType.includes('TRIGGER')) {
        return false
      }
      // End nodes cannot have outgoing connections
      if (srcType.includes('END') || srcType.includes('TERMINAL') || srcType.includes('TERMINATE')) {
        return false
      }

      return true
    },
    [nodes]
  )

  const handleEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      const edgeData = (edge.data || {}) as any
      const inferredType =
        edgeData.connectorType ||
        (edge.sourceHandle === 'true' || String(edge.label || '').includes('Auto-Approve')
          ? 'CONDITIONAL_TRUE'
          : edge.sourceHandle === 'false' || String(edge.label || '').includes('High Value')
          ? 'CONDITIONAL_FALSE'
          : 'ONE_DIRECTIONAL')
      const execMode = edgeData.executionMode || edgeData.syncMode || 'SYNC'
      onSelectComponent({
        id: edge.id,
        type: 'CONNECTOR',
        label: edge.label ? String(edge.label) : `Connector (${inferredType})`,
        config: {
          ...edgeData,
          connectorType: inferredType,
          executionMode: execMode,
          syncMode: execMode,
          condition: edgeData.condition || (edge.label ? String(edge.label) : ''),
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle: edge.targetHandle,
        },
      })
    },
    [onSelectComponent]
  )

  const currentHoveredContainerRef = useRef<string | null>(null)

  const getDropTargetContainer = useCallback(
    (
      clientX: number | undefined,
      clientY: number | undefined,
      draggedIds: string[],
      _draggedNode: Node,
      allNodes: Node[]
    ): { containerId: string; activeRegion: string } | null => {
      // Find all OPEN / EXPANDED composite container nodes. Collapsed scopes on Main Canvas are never drop targets.
      const openContainers = allNodes.filter(
        (n) =>
          !n.hidden &&
          !draggedIds.includes(n.id) &&
          (isScopeCapableActivity(n) || n.type === 'compositeNode' || n.type === 'groupNode') &&
          n.data?.isExpanded === true &&
          !n.data?.isCollapsedScope
      )

      if (openContainers.length === 0) return null

      // 1. Exact hit testing within open container dimensions using flow coordinates
      if (typeof clientX === 'number' && typeof clientY === 'number' && reactFlowInstance) {
        let flowPos: { x: number; y: number } | null = null
        try {
          if (typeof reactFlowInstance.screenToFlowPosition === 'function') {
            flowPos = reactFlowInstance.screenToFlowPosition({ x: clientX, y: clientY })
          } else if (typeof reactFlowInstance.project === 'function') {
            const bounds = reactFlowWrapper.current?.getBoundingClientRect()
            if (bounds) {
              flowPos = reactFlowInstance.project({
                x: clientX - bounds.left,
                y: clientY - bounds.top,
              })
            }
          }
        } catch {}

        if (flowPos) {
          for (const c of openContainers) {
            const cX = c.position.x
            const cY = c.position.y
            const cW = Number(c.style?.width) || (c as any).measured?.width || (c as any).width || 480
            const cH = Number(c.style?.height) || (c as any).measured?.height || (c as any).height || 260

            if (flowPos.x >= cX && flowPos.x <= cX + cW && flowPos.y >= cY && flowPos.y <= cY + cH) {
              const activeRegion = String((c.data as any)?.config?.primary_region || 'TRY')
              return { containerId: c.id, activeRegion }
            }
          }
        }
      }

      // 2. DOM elementsFromPoint hit testing for designated tab regions
      if (typeof clientX === 'number' && typeof clientY === 'number') {
        try {
          const elements = document.elementsFromPoint(clientX, clientY)
          for (const el of elements) {
            const tabEl = el.closest('[data-tab-region]') as HTMLElement | null
            const specificRegion = tabEl ? tabEl.getAttribute('data-tab-region') : null

            const compEl = (el.closest('[data-composite-container="true"]') ||
              el.closest('[data-testid^="composite-node-"]')) as HTMLElement | null

            // Collapsed scopes are strictly excluded
            if (compEl && !compEl.hasAttribute('data-scope-collapsed')) {
              const containerId =
                compEl.getAttribute('data-node-id') ||
                compEl.getAttribute('data-id') ||
                compEl.getAttribute('data-container-id')
              const activeRegion =
                specificRegion || compEl.getAttribute('data-active-region') || 'TRY'

              if (containerId && !draggedIds.includes(containerId)) {
                return { containerId, activeRegion }
              }
            }
          }
        } catch {}
      }

      return null
    },
    [reactFlowInstance]
  )

  const fitNodesInsideScopeHelper = useCallback(
    (
      containerNode: Node,
      containedNodes: Node[],
      customWidth?: number,
      customHeight?: number
    ): {
      updatedContainer: Node
      updatedChildNodes: Node[]
    } => {
      const isCompact = canvasDisplayMode === 'compact'
      const getNodeW = (n: Node) =>
        (n as any).measured?.width || (n.style?.width ? Number(n.style.width) : null) || (isCompact ? 84 : 140)
      const getNodeH = (n: Node) =>
        (n as any).measured?.height || (n.style?.height ? Number(n.style.height) : null) || (isCompact ? 56 : 70)

      if (containedNodes.length === 0) {
        return {
          updatedContainer: containerNode,
          updatedChildNodes: [],
        }
      }

      // Compute raw bounding box of contained nodes
      const rawMinX = Math.min(...containedNodes.map((n) => n.position.x))
      const rawMinY = Math.min(...containedNodes.map((n) => n.position.y))
      const rawMaxX = Math.max(...containedNodes.map((n) => n.position.x + getNodeW(n)))
      const rawMaxY = Math.max(...containedNodes.map((n) => n.position.y + getNodeH(n)))
      const rawSpanX = Math.max(1, rawMaxX - rawMinX)
      const rawSpanY = Math.max(1, rawMaxY - rawMinY)

      // Inner drop area padding:
      // Top accounts for container header (36px) + tabs (26px) + dropzone pad (10px) = 72px
      // Bottom accounts for status banner (28px) + footer drop message + pad = 56px
      // Left and Right margins = 44px
      const padLeft = 44
      const padRight = 44
      const padTop = 72
      const padBottom = 56

      // Desired container dimensions to naturally encompass the entire flow without clipping
      const neededW = Math.max(720, Math.round(rawSpanX + padLeft + padRight + 40))
      const neededH = Math.max(280, Math.round(rawSpanY + padTop + padBottom + 40))

      const finalContainerWidth = customWidth ? customWidth : neededW
      const finalContainerHeight = customHeight ? customHeight : neededH

      // Ensure container position surrounds the nodes with inner padding
      const targetContainerX = Math.min(containerNode.position.x, rawMinX - padLeft)
      const targetContainerY = Math.min(containerNode.position.y, rawMinY - padTop)
      const containerX = Math.max(20, targetContainerX)
      const containerY = Math.max(20, targetContainerY)

      // Available interior dimensions
      const availW = Math.max(120, finalContainerWidth - (padLeft + padRight))
      const availH = Math.max(80, finalContainerHeight - (padTop + padBottom))

      // Zoom-to-fit scale factor if customWidth/customHeight is smaller than needed
      const scaleX = rawSpanX > availW ? availW / rawSpanX : 1
      const scaleY = rawSpanY > availH ? availH / rawSpanY : 1
      const scale = Math.min(scaleX, scaleY, 1)

      const usedW = rawSpanX * scale
      const usedH = rawSpanY * scale
      const offsetX = padLeft + Math.max(0, (availW - usedW) / 2)
      const offsetY = padTop + Math.max(0, (availH - usedH) / 2)

      const updatedChildNodes = containedNodes.map((n) => {
        const relX = n.position.x - rawMinX
        const relY = n.position.y - rawMinY
        const targetX = Math.round(containerX + offsetX + relX * scale)
        const targetY = Math.round(containerY + offsetY + relY * scale)
        const nW = getNodeW(n)
        const nH = getNodeH(n)

        // Strict clamp to guarantee no node ever touches or spills over container boundaries
        const clampedX = Math.max(
          containerX + padLeft,
          Math.min(targetX, containerX + finalContainerWidth - nW - padRight)
        )
        const clampedY = Math.max(
          containerY + padTop,
          Math.min(targetY, containerY + finalContainerHeight - nH - padBottom)
        )

        return {
          ...n,
          selected: false,
          hidden: false,
          position: { x: clampedX, y: clampedY },
          data: {
            ...n.data,
            parentContainerId: containerNode.id,
            inScope: true,
          },
        }
      })

      const updatedContainer: Node = {
        ...containerNode,
        type: 'compositeNode',
        position: { x: containerX, y: containerY },
        width: finalContainerWidth,
        height: finalContainerHeight,
        zIndex: -1,
        style: {
          ...containerNode.style,
          width: finalContainerWidth,
          height: finalContainerHeight,
          zIndex: -1,
        },
        data: {
          ...containerNode.data,
          containerWidth: finalContainerWidth,
          containerHeight: finalContainerHeight,
        },
      }

      return {
        updatedContainer,
        updatedChildNodes,
      }
    },
    [canvasDisplayMode]
  )

  const handleDropNodesIntoScope = useCallback(
    (containerId: string, droppedNodes: Node[], targetRegion: string = 'TRY') => {
      const containerNode = nodes.find((n) => n.id === containerId)
      if (!containerNode) return

      const validDropped = droppedNodes.filter((n) => n.id !== containerId && n.id !== 'root')
      if (validDropped.length === 0) return

      const droppedIds = validDropped.map((n) => n.id)
      const droppedIdSet = new Set(droppedIds)

      pushUndoSnapshot()

      const newChildActivities = validDropped.map((n) => ({
        id: n.id,
        label: (n.data as any)?.label || n.id,
        nodeType: (n.data as any)?.nodeType || n.type || 'ACTION',
        category: (n.data as any)?.category || '',
        icon: (n.data as any)?.icon,
        config: (n.data as any)?.config || {},
        region: targetRegion,
      }))

      const existingConfig = (containerNode.data as any)?.config || {}
      const existingChildIds: string[] =
        (containerNode.data as any)?.childNodeIds || existingConfig.children || []
      const combinedChildIds = Array.from(new Set([...existingChildIds, ...droppedIds]))
      const childIdSet = new Set(combinedChildIds)

      const regionKey = `${targetRegion.toLowerCase()}_activities`
      const existingRegionActivities: any[] = existingConfig[regionKey] || []
      const combinedRegionActivities = [
        ...existingRegionActivities.filter((a: any) => !droppedIdSet.has(a.id)),
        ...newChildActivities,
      ]

      const existingAllActivities: any[] = (containerNode.data as any)?.childActivities || []
      const combinedAllActivities = [
        ...existingAllActivities.filter((a: any) => !droppedIdSet.has(a.id)),
        ...newChildActivities,
      ]

      // Gather all contained nodes (existing children + newly dropped nodes)
      const currentChildNodes = nodes.filter((n) => childIdSet.has(n.id) && n.id !== containerId)
      const allContainedNodesMap = new Map<string, Node>()
      currentChildNodes.forEach((n) => allContainedNodesMap.set(n.id, n))
      validDropped.forEach((n) => allContainedNodesMap.set(n.id, n))
      const allContainedNodes = Array.from(allContainedNodesMap.values())

      // Auto-fit and zoom entire flow neatly inside container boundaries
      const { updatedContainer, updatedChildNodes } = fitNodesInsideScopeHelper(
        containerNode,
        allContainedNodes
      )

      const updatedChildMap = new Map<string, Node>()
      updatedChildNodes.forEach((n) => updatedChildMap.set(n.id, n))

      const updatedContainerNode: Node = {
        ...updatedContainer,
        type: 'compositeNode',
        width: updatedContainer.width,
        height: updatedContainer.height,
        data: {
          ...containerNode.data,
          containerWidth: updatedContainer.width,
          containerHeight: updatedContainer.height,
          isIntentionalContainer: true,
          childNodeIds: combinedChildIds,
          childActivities: combinedAllActivities,
          config: {
            ...existingConfig,
            children: combinedChildIds,
            [regionKey]: combinedRegionActivities,
            primary_region: targetRegion,
            childActivities: combinedAllActivities,
          },
        },
      }

      // Mark dropped nodes as contained in scope, RELOCATE them inside container, and KEEP THEM VISIBLE on canvas view
      const updatedNodes = nodes.map((n) => {
        if (n.id === containerId) {
          return updatedContainerNode
        }
        if (updatedChildMap.has(n.id)) {
          return updatedChildMap.get(n.id)!
        }
        return n
      })

      // Rewire outer edges while preserving ALL internal edges (including Decision branches)
      const updatedEdges = edges
        .map((e) => {
          const isSourceIn = childIdSet.has(e.source)
          const isTargetIn = childIdSet.has(e.target)

          // Edges directly between container and dropped nodes -> remove
          if (
            (e.source === containerId && childIdSet.has(e.target)) ||
            (childIdSet.has(e.source) && e.target === containerId)
          ) {
            return null
          }

          // Internal edge between contained activities: PRESERVE INTACT!
          if (isSourceIn && isTargetIn) {
            return e
          }

          // Edge entering contained nodes from outside
          if (!isSourceIn && isTargetIn && e.source !== containerId) {
            return { ...e, target: containerId, targetHandle: 'handle-left' }
          }

          // Edge leaving contained nodes to outside
          if (isSourceIn && !isTargetIn && e.target !== containerId) {
            return { ...e, source: containerId, sourceHandle: 'handle-right' }
          }

          return e
        })
        .filter(Boolean) as Edge[]

      // Deduplicate edges connected to container handles
      const seenEdgeKeys = new Set<string>()
      const dedupedEdges = updatedEdges.filter((e) => {
        const key = `${e.source}-${e.target}-${e.sourceHandle || ''}-${e.targetHandle || ''}`
        if (seenEdgeKeys.has(key)) return false
        seenEdgeKeys.add(key)
        return true
      })

      setNodes(updatedNodes)
      setEdges(dedupedEdges)
      notifyGraphChange(updatedNodes, dedupedEdges)
      onDocumentModified?.()

      // Smoothly animate and fit viewport inside scope
      scopeZoom.fitFlowInScope(containerId, combinedChildIds, targetRegion as ScopeBranch)

      const containerLabel = (containerNode.data as any)?.label || 'Try / Catch Scope'
      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Moved ${validDropped.length} ${validDropped.length === 1 ? 'activity' : 'activities'} into ${containerLabel} (${targetRegion}). Flow zoomed and fitted inside scope.`,
          },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setNodes, setEdges, notifyGraphChange, onDocumentModified, fitNodesInsideScopeHelper]
  )

  const handleDropActivityPayloadIntoScope = useCallback(
    (containerId: string, payload: any, targetRegion: string = 'TRY') => {
      pushUndoSnapshot()

      const newId = payload.id || `node-scope-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
      const newChildActivity = {
        id: newId,
        label: payload.label || 'Activity',
        nodeType: payload.nodeType || payload.type || 'ACTION',
        category: payload.category || '',
        icon: payload.icon,
        config: payload.config || {},
        region: targetRegion,
      }

      setNodes((currentNodes) => {
        const containerNode = currentNodes.find((n) => n.id === containerId)
        if (!containerNode) return currentNodes

        const existingConfig = (containerNode.data as any)?.config || {}
        const existingChildIds: string[] =
          (containerNode.data as any)?.childNodeIds || existingConfig.children || []
        const combinedChildIds = [...existingChildIds, newId]

        const regionKey = `${targetRegion.toLowerCase()}_activities`
        const existingRegionActivities: any[] = existingConfig[regionKey] || []
        const combinedRegionActivities = [...existingRegionActivities, newChildActivity]

        const existingAllActivities: any[] = (containerNode.data as any)?.childActivities || []
        const combinedAllActivities = [...existingAllActivities, newChildActivity]

        const containerX = containerNode.position.x
        const containerY = containerNode.position.y
        const offsetIndex = existingRegionActivities.length
        const col = offsetIndex % 4
        const row = Math.floor(offsetIndex / 4)
        const posX = containerX + 40 + col * 170
        const posY = containerY + 70 + row * 90

        const newWidth = Math.max(Number(containerNode.style?.width) || 720, (col + 1) * 170 + 80)
        const newHeight = Math.max(Number(containerNode.style?.height) || 280, (row + 1) * 90 + 100)

        const updatedContainerNode: Node = {
          ...containerNode,
          style: {
            ...containerNode.style,
            width: newWidth,
            height: newHeight,
          },
          data: {
            ...containerNode.data,
            childNodeIds: combinedChildIds,
            childActivities: combinedAllActivities,
            config: {
              ...existingConfig,
              children: combinedChildIds,
              [regionKey]: combinedRegionActivities,
              primary_region: targetRegion,
              childActivities: combinedAllActivities,
            },
          },
        }

        const internalNode: Node = {
          id: newId,
          type: mapCategoryToNodeType(newChildActivity.nodeType),
          position: { x: posX, y: posY },
          hidden: false,
          data: {
            label: newChildActivity.label,
            nodeType: newChildActivity.nodeType,
            category: newChildActivity.category,
            parentContainerId: containerId,
            regionId: targetRegion,
            config: newChildActivity.config,
          },
        }

        const updatedNodes = [...currentNodes.map((n) => (n.id === containerId ? updatedContainerNode : n)), internalNode]
        notifyGraphChange(updatedNodes, edges)
        return updatedNodes
      })

      onDocumentModified?.()

      const containerLabel = 'Try / Catch Scope'
      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: { message: `Added ${newChildActivity.label} to ${containerLabel} (${targetRegion}).` },
        })
      )
    },
    [edges, pushUndoSnapshot, setNodes, notifyGraphChange, onDocumentModified]
  )

  const handleRemoveChildFromScope = useCallback(
    (containerId: string, childId: string, region: string = 'TRY') => {
      const containerNode = nodes.find((n) => n.id === containerId)
      if (!containerNode) return

      pushUndoSnapshot()

      const targetRegion = region || 'TRY'
      const regionKey = `${targetRegion.toLowerCase()}_activities`
      const existingConfig = (containerNode.data as any)?.config || {}

      const updatedRegionActivities = (existingConfig[regionKey] || []).filter((a: any) => a.id !== childId)
      const updatedChildIds = ((containerNode.data as any)?.childNodeIds || []).filter((id: string) => id !== childId)
      const updatedAllActivities = ((containerNode.data as any)?.childActivities || []).filter((a: any) => a.id !== childId)

      const updatedContainerNode: Node = {
        ...containerNode,
        data: {
          ...containerNode.data,
          childNodeIds: updatedChildIds,
          childActivities: updatedAllActivities,
          config: {
            ...existingConfig,
            children: updatedChildIds,
            [regionKey]: updatedRegionActivities,
            childActivities: updatedAllActivities,
          },
        },
      }

      const containerW = (containerNode as any).measured?.width || (containerNode.style as any)?.width || 360
      const existingNode = nodes.find((n) => n.id === childId)
      let updatedNodes: Node[]

      if (existingNode) {
        // Unhide child node and place it right next to container on root canvas
        updatedNodes = nodes.map((n) => {
          if (n.id === containerId) return updatedContainerNode
          if (n.id === childId) {
            return {
              ...n,
              hidden: false,
              position: {
                x: containerNode.position.x + containerW + 60,
                y: containerNode.position.y + updatedRegionActivities.length * 80,
              },
              data: {
                ...n.data,
                parentContainerId: undefined,
                regionId: undefined,
              },
            }
          }
          return n
        })
      } else {
        const removedActivity =
          (existingConfig[regionKey] || []).find((a: any) => a.id === childId) ||
          ((containerNode.data as any)?.childActivities || []).find((a: any) => a.id === childId) || {
            id: childId,
            label: childId,
            nodeType: 'ACTION',
          }

        const recreatedNode: Node = {
          id: childId,
          type: 'actionNode',
          position: {
            x: containerNode.position.x + containerW + 60,
            y: containerNode.position.y + updatedRegionActivities.length * 80,
          },
          data: {
            label: removedActivity.label || childId,
            nodeType: removedActivity.nodeType || 'ACTION',
            category: removedActivity.category || '',
            config: removedActivity.config || {},
            icon: removedActivity.icon,
          },
        }

        updatedNodes = [
          ...nodes.map((n) => (n.id === containerId ? updatedContainerNode : n)),
          recreatedNode,
        ]
      }

      setNodes(updatedNodes)
      notifyGraphChange(updatedNodes, edges)
      onDocumentModified?.()
      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: { message: `Extracted activity from ${targetRegion} scope back to canvas.` },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setNodes, notifyGraphChange, onDocumentModified]
  )

  const handleExtractAllChildrenFromScope = useCallback(
    (containerId: string, region: string = 'TRY') => {
      const containerNode = nodes.find((n) => n.id === containerId)
      if (!containerNode) return

      pushUndoSnapshot()

      const targetRegion = region || 'TRY'
      const regionKey = `${targetRegion.toLowerCase()}_activities`
      const existingConfig = (containerNode.data as any)?.config || {}
      const regionActivities: any[] = existingConfig[regionKey] || []
      if (regionActivities.length === 0) return

      const extractedIds = new Set(regionActivities.map((a: any) => a.id))
      const updatedChildIds = ((containerNode.data as any)?.childNodeIds || []).filter(
        (id: string) => !extractedIds.has(id)
      )
      const updatedAllActivities = ((containerNode.data as any)?.childActivities || []).filter(
        (a: any) => !extractedIds.has(a.id)
      )

      const updatedContainerNode: Node = {
        ...containerNode,
        data: {
          ...containerNode.data,
          childNodeIds: updatedChildIds,
          childActivities: updatedAllActivities,
          config: {
            ...existingConfig,
            children: updatedChildIds,
            [regionKey]: [],
            childActivities: updatedAllActivities,
          },
        },
      }

      const containerX = containerNode.position.x
      const containerY = containerNode.position.y
      const containerW = (containerNode as any).measured?.width || (containerNode.style as any)?.width || 360

      const existingNodeIds = new Set(nodes.map((n) => n.id))
      const newExtractedNodes: Node[] = []

      regionActivities.forEach((act: any, idx: number) => {
        if (!existingNodeIds.has(act.id)) {
          newExtractedNodes.push({
            id: act.id,
            type: 'actionNode',
            position: {
              x: containerX + containerW + 60 + (idx % 2) * 160,
              y: containerY + Math.floor(idx / 2) * 90,
            },
            data: {
              label: act.label || act.id,
              nodeType: act.nodeType || 'ACTION',
              category: act.category || '',
              config: act.config || {},
              icon: act.icon,
            },
          })
        }
      })

      const updatedNodes = [
        ...nodes.map((n) => {
          if (n.id === containerId) return updatedContainerNode
          if (extractedIds.has(n.id)) {
            const idx = regionActivities.findIndex((a: any) => a.id === n.id)
            return {
              ...n,
              hidden: false,
              position: {
                x: containerX + containerW + 60 + (idx % 2) * 160,
                y: containerY + Math.floor(idx / 2) * 90,
              },
              data: {
                ...n.data,
                parentContainerId: undefined,
                regionId: undefined,
              },
            }
          }
          return n
        }),
        ...newExtractedNodes,
      ]

      setNodes(updatedNodes)
      notifyGraphChange(updatedNodes, edges)
      onDocumentModified?.()
      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Extracted ${regionActivities.length} activities from ${targetRegion} scope back to canvas.`,
            type: 'info',
          },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setNodes, notifyGraphChange, onDocumentModified]
  )

  const handleWrapSelectedNodesInScope = useCallback(
    (containerType: string = 'TRY_CATCH_SCOPE', explicitNodeIds?: string[]) => {
      const validation = validateScopeNesting(activeDrillScopeIdRef.current, containerType, nodes)
      if (!validation.allowed) {
        window.dispatchEvent(
          new CustomEvent('architectiq:show_toast', {
            detail: { type: 'warning', message: validation.error },
          })
        )
        alert(validation.error)
        return
      }

      const sNodes = explicitNodeIds && explicitNodeIds.length > 0
        ? nodes.filter((n) => explicitNodeIds.includes(n.id) && !n.hidden)
        : nodes.filter((n) => n.selected && !n.hidden)
      if (sNodes.length === 0) return

      const isLifecycleNode = (n: Node) => {
        const typeStr = String(n.type || (n.data as any)?.nodeType || '').toUpperCase()
        const labelStr = String((n.data as any)?.label || '').toUpperCase()
        return (
          typeStr.includes('START') ||
          typeStr.includes('TRIGGER') ||
          typeStr.includes('END') ||
          typeStr.includes('TERMINAL') ||
          labelStr === 'START' ||
          labelStr === 'END'
        )
      }

      // Root workflow lifecycle boundaries (Start/End) cannot be wrapped into local scopes!
      const wrapCandidates = sNodes.filter((n) => !isLifecycleNode(n))
      if (wrapCandidates.length === 0) {
        window.dispatchEvent(
          new CustomEvent('architectiq:toast', {
            detail: {
              message: 'Workflow lifecycle nodes (Start / End) represent root flow boundaries and cannot be wrapped inside local scopes.',
              type: 'warning',
            },
          })
        )
        return
      }

      pushUndoSnapshot()

      const sortedNodes = [...wrapCandidates].sort((a, b) => a.position.x - b.position.x)
      const minX = Math.min(...sortedNodes.map((n) => n.position.x))
      const minY = Math.min(...sortedNodes.map((n) => n.position.y))

      const cap = getScopeCapability(containerType) || getScopeCapability('FLOW_TRY_CATCH')!
      const activityId = cap.activityId
      const primaryRegion = cap.primarySection || 'BODY'
      const containerLabel = cap.displayName || 'Scope'
      const containerId = `scope_${Date.now()}`
      const sNodeIds = new Set(wrapCandidates.map((n) => n.id))

      const childActivities = wrapCandidates.map((n) => ({
        id: n.id,
        label: (n.data as any)?.label || n.id,
        nodeType: (n.data as any)?.nodeType || n.type || 'ACTION',
        category: (n.data as any)?.category || '',
        icon: (n.data as any)?.icon,
        config: (n.data as any)?.config || {},
        region: primaryRegion,
      }))

      const regionKey = `${primaryRegion.toLowerCase()}_activities`
      const initialContainer: Node = {
        id: containerId,
        type: 'compositeNode',
        zIndex: 1,
        position: { x: Math.max(20, minX), y: Math.max(20, minY) },
        style: { width: 220, height: 74, zIndex: 1 },
        width: 220,
        height: 74,
        measured: { width: 220, height: 74 },
        data: {
          label: containerLabel,
          nodeType: activityId,
          category: 'Control Flow',
          icon: cap.iconName || 'Layers',
          isIntentionalContainer: true,
          isCollapsedScope: true,
          childCount: wrapCandidates.length,
          childNodeIds: wrapCandidates.map((n) => n.id),
          childActivities: childActivities,
          config: {
            activity_id: activityId,
            primary_region: primaryRegion,
            children: wrapCandidates.map((n) => n.id),
            [regionKey]: childActivities,
            childActivities: childActivities,
            ...(cap.defaultConfig || {}),
          },
        },
      }

      // Wrapped nodes are tagged with parent container and region
      const nextNodes: Node[] = [
        initialContainer,
        ...nodes.map((n) => {
          if (sNodeIds.has(n.id)) {
            return {
              ...n,
              data: {
                ...n.data,
                parentContainerId: containerId,
                regionId: primaryRegion,
                region: primaryRegion,
              },
            }
          }
          return n
        }),
      ]

      // Rewire external edges while preserving ALL internal edges (including Decision branches)
      const nextEdges = edges
        .map((e) => {
          const isSourceIn = sNodeIds.has(e.source)
          const isTargetIn = sNodeIds.has(e.target)

          // Internal edge (Decision True/False, parallel branches): PRESERVE INTACT!
          if (isSourceIn && isTargetIn) {
            return e
          }

          if (!isSourceIn && isTargetIn) {
            return { ...e, target: containerId, targetHandle: 'handle-left' }
          }
          if (isSourceIn && !isTargetIn) {
            return { ...e, source: containerId, sourceHandle: 'handle-right' }
          }
          return e
        })
        .filter(Boolean) as Edge[]

      // Deduplicate edges connected to container handles
      const seenEdgeKeys = new Set<string>()
      const dedupedEdges = nextEdges.filter((e) => {
        const key = `${e.source}-${e.target}-${e.sourceHandle || ''}-${e.targetHandle || ''}`
        if (seenEdgeKeys.has(key)) return false
        seenEdgeKeys.add(key)
        return true
      })

      setNodes(nextNodes)
      setEdges(dedupedEdges)
      notifyGraphChange(nextNodes, dedupedEdges)
      onDocumentModified?.()

      // Automatically drill into newly created scope canvas
      scopeZoom.drillIntoScope(containerId, 'TRY')
      setBreadcrumbs((prev) => [...prev, { id: containerId, name: `${containerLabel} (TRY)` }])

      window.dispatchEvent(
        new CustomEvent('architectiq:toast', {
          detail: {
            message: `Wrapped ${sNodes.length} activities into '${containerLabel}'. Flow zoomed and fitted inside scope.`,
            type: 'success',
          },
        })
      )
    },
    [nodes, edges, pushUndoSnapshot, setNodes, setEdges, notifyGraphChange, onDocumentModified, fitNodesInsideScopeHelper]
  )

  const handleNodeDrag = useCallback(
    (event: any, node: Node, draggedNodes?: Node[]) => {
      const clientX = event.clientX ?? event.touches?.[0]?.clientX ?? 0
      const clientY = event.clientY ?? event.touches?.[0]?.clientY ?? 0
      const allDragged = draggedNodes && draggedNodes.length > 0 ? draggedNodes : [node]
      const draggedIds = allDragged.map((n) => n.id)

      const target = getDropTargetContainer(clientX, clientY, draggedIds, node, nodes)
      if (target && target.containerId !== currentHoveredContainerRef.current) {
        currentHoveredContainerRef.current = target.containerId
        window.dispatchEvent(
          new CustomEvent('architectiq:scope_drag_hover', {
            detail: { containerId: target.containerId, isHovered: true, region: target.activeRegion },
          })
        )
      } else if (!target && currentHoveredContainerRef.current) {
        window.dispatchEvent(
          new CustomEvent('architectiq:scope_drag_hover', {
            detail: { containerId: currentHoveredContainerRef.current, isHovered: false },
          })
        )
        currentHoveredContainerRef.current = null
      }
    },
    [nodes, getDropTargetContainer]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()

      const raw =
        e.dataTransfer.getData('application/architectiq-node') ||
        e.dataTransfer.getData('text/plain')
      if (!raw) return

      let payload: {
        type: string
        label: string
        category?: string
        icon?: string
        config?: Record<string, unknown>
        inputs?: any[]
        outputs?: any[]
      }
      try {
        payload = JSON.parse(raw)
      } catch {
        payload = { type: 'ACTION', label: raw }
      }

      const bounds = reactFlowWrapper.current?.getBoundingClientRect()
      let position = { x: 250, y: 250 }

      if (reactFlowInstance && bounds) {
        if (typeof reactFlowInstance.screenToFlowPosition === 'function') {
          position = reactFlowInstance.screenToFlowPosition({ x: e.clientX, y: e.clientY })
        } else if (typeof reactFlowInstance.project === 'function') {
          position = reactFlowInstance.project({
            x: e.clientX - bounds.left,
            y: e.clientY - bounds.top,
          })
        }
      }

      const semanticType = mapCategoryToNodeType(payload.type)
      const newNodeId = `node-${Date.now()}`

      // Auto-align: snap Y to nearby node if within 35px
      const nearNode = nodes.find((n) => Math.abs(n.position.y - position.y) <= 35)
      if (nearNode) {
        position.y = nearNode.position.y
      }

      // Check if dropped directly onto an existing composite container (Try / Catch Scope, Retry, etc.)
      const dropTarget = getDropTargetContainer(e.clientX, e.clientY, [], { position } as any, nodes)
      if (dropTarget && dropTarget.containerId) {
        handleDropActivityPayloadIntoScope(dropTarget.containerId, payload, dropTarget.activeRegion)
        return
      }

      // Dropping an activity places it cleanly at the dropped coordinates without creating unprompted connectors
      let newEdge: Edge | null = null

      const currentScopeId = activeDrillScopeIdRef.current
      const currentBranch = activeDrillBranchRef.current || 'BODY'
      const isInsideActiveDrill = Boolean(currentScopeId && currentScopeId !== 'root')

      // Governance: Validate scope depth limits & circular ownership
      if (isScopeCapableActivity(payload.type)) {
        const validation = validateScopeNesting(currentScopeId, payload.type, nodes)
        if (!validation.allowed) {
          console.warn('Scope drop rejected by governance policy:', validation.error)
          window.dispatchEvent(
            new CustomEvent('architectiq:show_toast', {
              detail: { type: 'warning', message: validation.error },
            })
          )
          alert(validation.error)
          return
        }
      }

      const newNode: Node = {
        id: newNodeId,
        type: semanticType,
        position,
        selected: true,
        data: {
          label: payload.label,
          nodeType: payload.type,
          category: payload.category,
          icon: payload.icon,
          config: payload.config || {},
          inputs: payload.inputs,
          outputs: payload.outputs,
          ...(isInsideActiveDrill
            ? {
                parentContainerId: currentScopeId,
                regionId: currentBranch,
                region: currentBranch,
              }
            : {}),
        },
      }

      const deselectedNodes = nodes.map((n) => (n.selected ? { ...n, selected: false } : n))

      const nextNodes = isInsideActiveDrill
        ? [
            ...deselectedNodes.map((n) => {
              if (n.id === currentScopeId) {
                const prevChildIds = (n.data as any)?.childNodeIds || []
                const prevChildActivities = (n.data as any)?.childActivities || []
                return {
                  ...n,
                  data: {
                    ...n.data,
                    childNodeIds: [...prevChildIds, newNodeId],
                    childActivities: [
                      ...prevChildActivities,
                      {
                        id: newNodeId,
                        label: payload.label,
                        nodeType: payload.type,
                        category: payload.category,
                        icon: payload.icon,
                        config: payload.config || {},
                        region: currentBranch,
                      },
                    ],
                  },
                }
              }
              return n
            }),
            newNode,
          ]
        : [...deselectedNodes, newNode]
      const nextEdges = newEdge ? [...edges, newEdge] : edges

      setNodes(nextNodes)
      if (newEdge) {
        setEdges(nextEdges)
      }
      notifyGraphChange(nextNodes, nextEdges)

      onSelectComponent({
        id: newNodeId,
        type: payload.type,
        label: payload.label,
        config: payload.config || {},
        data: newNode.data,
      })
    },
    [reactFlowInstance, nodes, edges, notifyGraphChange, setNodes, setEdges, onSelectComponent, activeConnectorType, activeExecutionMode, selectedComponent]
  )

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const d = node.data as any
      setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === node.id })))
      onSelectComponent({
        id: node.id,
        type: d.nodeType || node.type || 'ACTION',
        label: d.label || 'Node',
        activity_id: d.nodeType || d.activity_id || d.type || node.type,
        config: d.config || {},
        data: d,
      })
    },
    [onSelectComponent, setNodes]
  )

  const handleNodeDoubleClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const d = node.data as any
      const comp = {
        id: node.id,
        type: d.nodeType || node.type || 'ACTION',
        label: d.label || 'Node',
        activity_id: d.nodeType || d.activity_id || d.type || node.type,
        config: d.config || {},
        data: d,
      }
      onSelectComponent(comp)

      // Drill down into nested scope, group, or subflow
      if (
        isScopeCapableActivity(node) ||
        node.type === 'compositeNode' ||
        String(d.nodeType || '').includes('TRY') ||
        String(d.label || '').toLowerCase().includes('scope') ||
        d.nodeType === 'GROUP' ||
        d.nodeType === 'SCOPE' ||
        d.nodeType === 'SUBFLOW' ||
        node.type === 'reuseNode'
      ) {
        scopeZoom.drillIntoScope(
          node.id,
          (d.config?.primary_region || getPrimaryScopeSection(node) || 'TRY') as ScopeBranch
        )
        setBreadcrumbs((prev) => {
          if (prev.some((p) => p.id === node.id)) return prev
          return [...prev, { id: node.id, name: d.label || 'Scope' }]
        })
      }

      if (onOpenConfigModal) {
        onOpenConfigModal(comp)
      }
    },
    [onSelectComponent, onOpenConfigModal, scopeZoom]
  )

  const handleNodesDelete = useCallback(
    (deletedNodes: Node[]) => {
      pushUndoSnapshot()
      const deletedGroupIds = new Set(deletedNodes.filter((d) => d.type === 'groupNode').map((d) => d.id))
      const remainingNodes = nodes
        .filter((n) => !deletedNodes.some((d) => d.id === n.id))
        .map((n) => {
          if (n.data?.parentGroupId && deletedGroupIds.has(n.data.parentGroupId as string)) {
            return {
              ...n,
              data: {
                ...n.data,
                parentGroupId: undefined,
              },
            }
          }
          return n
        })
      const remainingEdges = edges.filter(
        (e) => !deletedNodes.some((d) => d.id === e.source || d.id === e.target)
      )
      setNodes(remainingNodes)
      setEdges(remainingEdges)
      notifyGraphChange(remainingNodes, remainingEdges)
      if (selectedComponent && deletedNodes.some((d) => d.id === selectedComponent.id)) {
        onSelectComponent(null)
      }
    },
    [nodes, edges, notifyGraphChange, pushUndoSnapshot, selectedComponent, onSelectComponent, setNodes, setEdges]
  )

  const handleEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      pushUndoSnapshot()
      const remainingEdges = edges.filter((e) => !deletedEdges.some((d) => d.id === e.id))
      setEdges(remainingEdges)
      notifyGraphChange(nodes, remainingEdges)
      if (selectedComponent && deletedEdges.some((e) => e.id === selectedComponent.id)) {
        onSelectComponent(null)
      }
    },
    [nodes, edges, notifyGraphChange, pushUndoSnapshot, selectedComponent, onSelectComponent, setEdges]
  )

  const handleNodeDragStop = useCallback(
    (event: any, node: Node, draggedNodes?: Node[]) => {
      if (currentHoveredContainerRef.current) {
        window.dispatchEvent(
          new CustomEvent('architectiq:scope_drag_hover', {
            detail: { containerId: currentHoveredContainerRef.current, isHovered: false },
          })
        )
        currentHoveredContainerRef.current = null
      }

      const clientX = event?.clientX ?? event?.changedTouches?.[0]?.clientX
      const clientY = event?.clientY ?? event?.changedTouches?.[0]?.clientY

      const allDragged = draggedNodes && draggedNodes.length > 0 ? draggedNodes : [node]
      const selectedNodes = nodes.filter((n) => n.selected)
      const nodesToConsider =
        draggedNodes && draggedNodes.length > 0
          ? draggedNodes
          : selectedNodes.some((n) => n.id === node.id) && selectedNodes.length > 1
          ? selectedNodes.map((n) => (n.id === node.id ? node : n))
          : allDragged

      const draggedIds = nodesToConsider.map((n) => n.id)

      // Hit test for composite container (Try / Catch Scope, Retry Scope, etc.)
      const dropTarget = getDropTargetContainer(clientX, clientY, draggedIds, node, nodes)

      if (dropTarget && dropTarget.containerId && !draggedIds.includes(dropTarget.containerId)) {
        handleDropNodesIntoScope(dropTarget.containerId, nodesToConsider, dropTarget.activeRegion)
        return
      }

      const updatedNodes = nodes.map((n) => (n.id === node.id ? node : n))
      notifyGraphChange(updatedNodes, edges)
    },
    [nodes, edges, notifyGraphChange, getDropTargetContainer, handleDropNodesIntoScope]
  )

  const handleWrapperContextMenu = useCallback(
    (e: React.MouseEvent) => {
      const nodeEl = (e.target as HTMLElement).closest('.react-flow__node')
      if (nodeEl) {
        e.preventDefault()
        e.stopPropagation()
        const nodeId = nodeEl.getAttribute('data-id')
        const foundNode = nodes.find((n) => n.id === nodeId)
        if (foundNode) {
          onSelectComponent({
            id: foundNode.id,
            type: (foundNode.data as any)?.nodeType || foundNode.type || 'ACTION',
            label: (foundNode.data as any)?.label || foundNode.id,
            config: (foundNode.data as any)?.config || {},
          })
          setContextMenu({ x: e.clientX, y: e.clientY, node: foundNode })
        }
      }
    },
    [nodes, onSelectComponent]
  )

  useEffect(() => {
    if (!contextMenu) return
    const handleClick = () => setContextMenu(null)
    window.addEventListener('click', handleClick)
    return () => window.removeEventListener('click', handleClick)
  }, [contextMenu])

  useEffect(() => {
    const handleOpenEdgeMenu = (e: any) => {
      const { edgeId, x, y } = e.detail || {}
      const foundEdge = edges.find((ed) => ed.id === edgeId)
      if (foundEdge) {
        setEdgeContextMenu({ x, y, edge: foundEdge })
      }
    }
    const handleDrilldown = (e: any) => {
      const { sequenceId, sequenceLabel } = e.detail || {}
      if (sequenceId) {
        setBreadcrumbs((prev) => [...prev, { id: sequenceId, name: sequenceLabel || 'Sequence' }])
      }
    }
    const handleDissolveSeq = (e: any) => {
      const { sequenceId } = e.detail || {}
      if (sequenceId) {
        handleDissolveSequence(sequenceId)
      }
    }
    const handleExtractSub = (e: any) => {
      const { sequenceId, sequenceLabel } = e.detail || {}
      if (sequenceId) {
        handleExtractSubflow(sequenceId, sequenceLabel)
      }
    }
    const handleUngroupCont = (e: any) => {
      const { containerId } = e.detail || {}
      if (containerId) {
        handleDissolveGroup(containerId)
      }
    }

    const handleGroupDrill = (e: any) => {
      const { groupId, groupLabel } = e.detail || {}
      if (groupId) {
        setBreadcrumbs((prev) => {
          if (prev.some((p) => p.id === groupId)) return prev
          return [...prev, { id: groupId, name: groupLabel || 'Group Scope' }]
        })
      }
    }
    const handleToggleExpand = (e: any) => {
      const { groupId } = e.detail || {}
      if (groupId) {
        handleToggleGroupExpand(groupId)
      }
    }

    const handleDrillScope = (e: any) => {
      const { containerId, label, region } = e.detail || {}
      if (containerId) {
        const found = nodes.find((n) => n.id === containerId)
        const primaryRegion = region || getPrimaryScopeSection(found) || 'BODY'
        scopeZoom.drillIntoScope(containerId, primaryRegion as ScopeBranch)
        setBreadcrumbs((prev) => {
          if (prev.some((p) => p.id === containerId)) return prev
          return [...prev, { id: containerId, name: `${label || 'Scope'} (${primaryRegion})` }]
        })
      }
    }

    const handleExternalDrop = (e: any) => {
      const { containerId, region, activity, activityIds, nodeIds } = e.detail || {}
      const targetIds = activityIds || nodeIds
      if (containerId && Array.isArray(targetIds) && targetIds.length > 0) {
        const targetNodes = nodes.filter((n) => targetIds.includes(n.id))
        if (targetNodes.length > 0) {
          handleDropNodesIntoScope(containerId, targetNodes, region || 'TRY')
          return
        }
      }
      if (containerId && activity) {
        handleDropActivityPayloadIntoScope(containerId, activity, region || 'TRY')
      }
    }

    const handleRemoveChild = (e: any) => {
      const { containerId, childId, region } = e.detail || {}
      if (containerId && childId) {
        handleRemoveChildFromScope(containerId, childId, region || 'TRY')
      }
    }

    const handleExtractAllChildren = (e: any) => {
      const { containerId, region } = e.detail || {}
      if (containerId) {
        handleExtractAllChildrenFromScope(containerId, region || 'TRY')
      }
    }

    const handleResizeScope = (e: any) => {
      const { containerId, width, height } = e.detail || {}
      if (!containerId || !width) return
      setNodes((prev) => {
        const container = prev.find((n) => n.id === containerId)
        if (!container) return prev

        const childIds = new Set(
          ((container.data as any)?.childNodeIds as string[]) ||
          (container.data as any)?.config?.children ||
          []
        )
        const childNodes = prev.filter(
          (n) => n.data?.parentContainerId === containerId || childIds.has(n.id)
        )

        if (childNodes.length === 0) {
          return prev.map((n) => {
            if (n.id === containerId) {
              return {
                ...n,
                style: {
                  ...n.style,
                  width,
                  ...(height ? { height } : {}),
                },
              }
            }
            return n
          })
        }

        const { updatedContainer, updatedChildNodes } = fitNodesInsideScopeHelper(
          container,
          childNodes,
          width,
          height
        )
        const childMap = new Map<string, Node>()
        updatedChildNodes.forEach((n) => childMap.set(n.id, n))

        return prev.map((n) => {
          if (n.id === containerId) return updatedContainer
          if (childMap.has(n.id)) return childMap.get(n.id)!
          return n
        })
      })
      setTimeout(() => {
        scopeZoom.fitFlowInScope(containerId)
      }, 50)
    }

    const handleFitFlowInScope = (e: any) => {
      const { containerId } = e.detail || {}
      if (!containerId) return
      setNodes((prev) => {
        const container = prev.find((n) => n.id === containerId)
        if (!container) return prev

        const childIds = new Set(
          ((container.data as any)?.childNodeIds as string[]) ||
          (container.data as any)?.config?.children ||
          []
        )
        const childNodes = prev.filter(
          (n) => n.data?.parentContainerId === containerId || childIds.has(n.id)
        )
        if (childNodes.length === 0) return prev

        const { updatedContainer, updatedChildNodes } = fitNodesInsideScopeHelper(
          container,
          childNodes
        )
        const childMap = new Map<string, Node>()
        updatedChildNodes.forEach((n) => childMap.set(n.id, n))

        return prev.map((n) => {
          if (n.id === containerId) return updatedContainer
          if (childMap.has(n.id)) return childMap.get(n.id)!
          return n
        })
      })
      setTimeout(() => {
        scopeZoom.fitFlowInScope(containerId)
      }, 50)
    }

    const handleWrapSelection = (e: any) => {
      const { containerType, nodeIds } = e.detail || {}
      handleWrapSelectedNodesInScope(containerType || 'TRY_CATCH_SCOPE', nodeIds)
    }

    window.addEventListener('architectiq:open_edge_context_menu', handleOpenEdgeMenu)
    window.addEventListener('architectiq:drilldown_sequence', handleDrilldown)
    window.addEventListener('architectiq:dissolve_sequence', handleDissolveSeq)
    window.addEventListener('architectiq:extract_subflow', handleExtractSub)
    window.addEventListener('architectiq:ungroup_container', handleUngroupCont)
    window.addEventListener('architectiq:drilldown_group', handleGroupDrill)
    window.addEventListener('architectiq:toggle_group_expand', handleToggleExpand)
    window.addEventListener('architectiq:drill_into_scope', handleDrillScope)
    window.addEventListener('architectiq:drop_into_scope', handleExternalDrop)
    window.addEventListener('architectiq:remove_child_from_scope', handleRemoveChild)
    window.addEventListener('architectiq:extract_all_children_from_scope', handleExtractAllChildren)
    window.addEventListener('architectiq:resize_scope_container', handleResizeScope)
    window.addEventListener('architectiq:fit_flow_inside_scope', handleFitFlowInScope)
    window.addEventListener('architectiq:wrap_selection', handleWrapSelection)

    return () => {
      window.removeEventListener('architectiq:open_edge_context_menu', handleOpenEdgeMenu)
      window.removeEventListener('architectiq:drilldown_sequence', handleDrilldown)
      window.removeEventListener('architectiq:dissolve_sequence', handleDissolveSeq)
      window.removeEventListener('architectiq:extract_subflow', handleExtractSub)
      window.removeEventListener('architectiq:ungroup_container', handleUngroupCont)
      window.removeEventListener('architectiq:drilldown_group', handleGroupDrill)
      window.removeEventListener('architectiq:toggle_group_expand', handleToggleExpand)
      window.removeEventListener('architectiq:drill_into_scope', handleDrillScope)
      window.removeEventListener('architectiq:drop_into_scope', handleExternalDrop)
      window.removeEventListener('architectiq:remove_child_from_scope', handleRemoveChild)
      window.removeEventListener('architectiq:extract_all_children_from_scope', handleExtractAllChildren)
      window.removeEventListener('architectiq:resize_scope_container', handleResizeScope)
      window.removeEventListener('architectiq:fit_flow_inside_scope', handleFitFlowInScope)
      window.removeEventListener('architectiq:wrap_selection', handleWrapSelection)
    }
  }, [
    edges,
    handleDissolveSequence,
    handleExtractSubflow,
    handleDissolveGroup,
    handleToggleGroupExpand,
    handleDropActivityPayloadIntoScope,
    handleRemoveChildFromScope,
    handleExtractAllChildrenFromScope,
    handleWrapSelectedNodesInScope,
    fitNodesInsideScopeHelper,
  ])

  useEffect(() => {
    if (!edgeContextMenu) return
    const handleClick = () => setEdgeContextMenu(null)
    window.addEventListener('click', handleClick)
    return () => window.removeEventListener('click', handleClick)
  }, [edgeContextMenu])

  const visibleNodes = useMemo(() => {
    if (!activeDrillScopeId || activeDrillScopeId === 'root') {
      return nodes.map((n) => {
        // In Level 1 (Main Canvas): activities inside any scope container are HIDDEN!
        if (n.data?.parentContainerId || n.data?.parentGroupId) {
          return { ...n, hidden: true }
        }
        // Scope container nodes appear as single collapsed activity icon card
        if (
          isScopeCapableActivity(n) ||
          n.type === 'compositeNode' ||
          (n.data as any)?.isIntentionalContainer ||
          String((n.data as any)?.nodeType || '').includes('SCOPE')
        ) {
          const childCount =
            (n.data as any)?.childActivities?.length ||
            (n.data as any)?.childNodeIds?.length ||
            nodes.filter((ch) => ch.data?.parentContainerId === n.id || ch.data?.parentGroupId === n.id).length ||
            0
          return {
            ...n,
            type: 'compositeNode',
            hidden: false,
            width: 220,
            height: 74,
            measured: { width: 220, height: 74 },
            data: {
              ...n.data,
              isCollapsedScope: true,
              isDrilledIn: false,
              childCount,
            },
            style: {
              ...n.style,
              width: 220,
              height: 74,
              maxWidth: 220,
              maxHeight: 74,
              zIndex: 1,
            },
          }
        }
        return {
          ...n,
          hidden: false,
          style: {
            ...n.style,
            zIndex: 2,
          },
        }
      })
    }

    // In Level 2 (Dedicated Scope Canvas):
    return nodes.map((n) => {
      // Container node itself is hidden so child flow occupies the dedicated canvas
      if (n.id === activeDrillScopeId) {
        return { ...n, hidden: true }
      }
      const isChildOfActiveScope =
        n.data?.parentContainerId === activeDrillScopeId ||
        n.data?.parentGroupId === activeDrillScopeId

      if (isChildOfActiveScope) {
        const nodeRegion = (n.data as any)?.region || (n.data as any)?.regionId
        if (nodeRegion && activeDrillBranch && (activeDrillBranch as string) !== 'ALL' && (activeDrillBranch as string) !== 'BODY' && nodeRegion !== activeDrillBranch) {
          return { ...n, hidden: true }
        }
        if (isScopeCapableActivity(n)) {
          const childCount =
            (n.data as any)?.childActivities?.length ||
            (n.data as any)?.childNodeIds?.length ||
            nodes.filter((ch) => ch.data?.parentContainerId === n.id || ch.data?.parentGroupId === n.id).length ||
            0
          return {
            ...n,
            type: 'compositeNode',
            hidden: false,
            width: 220,
            height: 74,
            measured: { width: 220, height: 74 },
            data: {
              ...n.data,
              isCollapsedScope: true,
              isDrilledIn: false,
              childCount,
            },
            style: {
              ...n.style,
              width: 220,
              height: 74,
              maxWidth: 220,
              maxHeight: 74,
              zIndex: 1,
            },
          }
        }
        return {
          ...n,
          hidden: false,
          style: {
            ...n.style,
            zIndex: 2,
          },
        }
      }

      // Outer canvas activities are hidden
      return { ...n, hidden: true }
    })
  }, [nodes, activeDrillScopeId, activeDrillBranch])

  const visibleEdges = useMemo(() => {
    const visibleIdSet = new Set(visibleNodes.filter((n) => !n.hidden).map((n) => n.id))
    return edges.filter((e) => visibleIdSet.has(e.source) && visibleIdSet.has(e.target))
  }, [edges, visibleNodes])

  return (
    <div
      ref={reactFlowWrapper}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onContextMenu={handleWrapperContextMenu}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: 'var(--background)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Unified Scope Navigation & Canvas View Controls Bar */}
      <ScopeBreadcrumbBar
        scopeStack={scopeZoom.scopeStack}
        allNodes={nodes}
        onSelectMainCanvas={() => {
          setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)))
          setEdges((eds) => eds.map((e) => (e.selected ? { ...e, selected: false } : e)))
          setContextMenu(null)
          scopeZoom.stepOutOfScope(true)
          setBreadcrumbs([{ id: 'root', name: activeArtifactName || (isSampleFlow ? 'Claims Processing' : 'Root Flow') }])
          if (onSelectComponent) {
            onSelectComponent(null)
          }
        }}
        onJumpToDepth={(idx) => {
          setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)))
          setEdges((eds) => eds.map((e) => (e.selected ? { ...e, selected: false } : e)))
          setContextMenu(null)
          scopeZoom.jumpToDepth(idx)
          setBreadcrumbs((prev) => prev.slice(0, idx + 2))
          if (onSelectComponent) {
            onSelectComponent(null)
          }
        }}
        onStepBack={() => {
          setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)))
          setEdges((eds) => eds.map((e) => (e.selected ? { ...e, selected: false } : e)))
          setContextMenu(null)
          scopeZoom.stepOutOfScope(false)
          setBreadcrumbs((prev) => (prev.length > 1 ? prev.slice(0, prev.length - 1) : prev))
          if (onSelectComponent) {
            onSelectComponent(null)
          }
        }}
        onFitMainCanvas={() => {
          scopeZoom.fitCurrentView(activeDrillScopeId)
        }}
        onOpenCanvasProperties={() => {
          if (onSelectComponent) {
            onSelectComponent(null)
          }
        }}
        onSelectBranch={(branch) => {
          scopeZoom.selectBranch(branch)
        }}
        currentBranch={activeDrillBranch}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {/* Display Mode selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginRight: 2 }}>
            <LayoutGrid size={11} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>Mode:</span>
            {(['compact', 'standard', 'expanded'] as DisplayMode[]).map((m) => (
              <button
                key={m}
                type="button"
                data-testid={`canvas-mode-btn-${m}`}
                onClick={() => setCanvasDisplayMode(m)}
                style={{
                  background: canvasDisplayMode === m ? 'var(--accent, #BA9731)' : 'transparent',
                  color: canvasDisplayMode === m ? '#fff' : 'var(--foreground)',
                  border: 'none',
                  borderRadius: 3,
                  padding: '1px 5px',
                  fontSize: '0.60rem',
                  fontWeight: canvasDisplayMode === m ? 800 : 500,
                  cursor: 'pointer',
                }}
              >
                {m === 'compact' ? 'Compact' : m === 'standard' ? 'Standard' : 'Expanded'}
              </button>
            ))}
          </div>

          <div style={{ width: 1, height: 12, background: 'var(--border, #444)', margin: '0 2px' }} />

          {/* Notes visibility selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <MessageSquare size={11} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>Notes:</span>
            {(['ALL', 'INDICATORS', 'UNRESOLVED', 'HIDDEN'] as CommentVisibilityMode[]).map((cv) => (
              <button
                key={cv}
                type="button"
                data-testid={`canvas-comment-btn-${cv}`}
                onClick={() => setCommentVisibility(cv)}
                style={{
                  background: commentVisibility === cv ? 'var(--accent, #BA9731)' : 'transparent',
                  color: commentVisibility === cv ? '#fff' : 'var(--foreground)',
                  border: 'none',
                  borderRadius: 3,
                  padding: '1px 4px',
                  fontSize: '0.58rem',
                  fontWeight: commentVisibility === cv ? 800 : 500,
                  cursor: 'pointer',
                }}
              >
                {cv === 'INDICATORS' ? 'Badge' : cv}
              </button>
            ))}
          </div>

          <div style={{ width: 1, height: 12, background: 'var(--border, #444)', margin: '0 2px' }} />

          {/* MiniMap toggle */}
          <button
            type="button"
            data-testid="canvas-minimap-toggle-btn"
            title={showMiniMap ? 'Hide MiniMap' : 'Show MiniMap'}
            onClick={() => setShowMiniMap((prev) => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              background: showMiniMap ? 'var(--accent, #BA9731)' : 'transparent',
              color: showMiniMap ? '#fff' : 'var(--muted-foreground)',
              border: 'none',
              borderRadius: 3,
              padding: '1px 5px',
              fontSize: '0.60rem',
              fontWeight: showMiniMap ? 800 : 500,
              cursor: 'pointer',
            }}
          >
            <MapIcon size={10} style={{ color: showMiniMap ? '#fff' : 'var(--accent, #BA9731)' }} />
            <span>Map</span>
          </button>
        </div>
      </ScopeBreadcrumbBar>
      <div
        ref={reactFlowCanvasWrapper}
        style={{ flex: 1, width: '100%', height: '100%', position: 'relative', minHeight: 0, minWidth: 0 }}
      >
        <ReactFlow
        nodes={visibleNodes}
        edges={visibleEdges}
        edgesReconnectable={true}
        defaultEdgeOptions={{ reconnectable: true }}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={handleNodeDragStop}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onReconnectStart={(_e, edge, handleType) => {
          window.dispatchEvent(new CustomEvent('architectiq:connection_drag_start', { detail: { edge, handleType } }))
        }}
        onReconnectEnd={() => {
          window.dispatchEvent(new CustomEvent('architectiq:connection_drag_end'))
        }}
        isValidConnection={isValidConnection}
        reconnectRadius={25}
        connectionMode={ConnectionMode.Loose}
        onConnectStart={(_, params) => {
          window.dispatchEvent(new CustomEvent('architectiq:connection_drag_start', { detail: params }))
        }}
        onConnectEnd={() => {
          window.dispatchEvent(new CustomEvent('architectiq:connection_drag_end'))
        }}
        nodeTypes={semanticNodeTypes}
        edgeTypes={customEdgeTypes}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        onEdgeClick={handleEdgeClick}
        onEdgeContextMenu={(e, edge) => {
          e.preventDefault()
          e.stopPropagation()
          setEdgeContextMenu({ x: e.clientX, y: e.clientY, edge })
        }}
        onPaneClick={() => {
          setContextMenu(null)
          setEdgeContextMenu(null)
          if (!isAnchored) {
            onSelectComponent(null)
          }
        }}
        onInit={setReactFlowInstance}
        snapToGrid={snapToGrid}
        snapGrid={[16, 16]}
        defaultViewport={{ x: 100, y: 100, zoom: 0.8 }}
        minZoom={0.25}
        maxZoom={2.0}
        fitView={false}
        proOptions={{ hideAttribution: true }}
        selectionMode={SelectionMode.Partial}
        selectionOnDrag={isMarqueeSelect}
        selectionKeyCode={['Shift', 'Control', 'Meta']}
        multiSelectionKeyCode={['Shift', 'Control', 'Meta']}
        panOnDrag={isMarqueeSelect ? [1, 2] : [0, 1, 2]}
      >
        <Background color="var(--border)" gap={18} size={1} style={{ opacity: 0.4 }} />
        <Controls
          position="bottom-left"
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <ControlButton
            onClick={() => setIsMarqueeSelect((m) => !m)}
            title={isMarqueeSelect ? 'Marquee Box Select Active (Click to switch to Pan Mode)' : 'Toggle Box Selection (Drag on canvas to select multiple activities)'}
            aria-label="Toggle Box Selection"
            data-testid="btn-toggle-marquee-select"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isMarqueeSelect ? 'var(--accent, #BA9731)' : 'var(--foreground)',
              background: isMarqueeSelect ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)' : 'transparent',
            }}
          >
            <BoxSelect size={14} />
          </ControlButton>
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

        {/* Floating Multi-Selection Action Bar (only displayed when 2 or more activities are selected) */}
        {selectedNodes.length > 1 && (
          <Panel
            position="top-center"
            style={{
              marginTop: 12,
              zIndex: 40,
            }}
          >
            <div
              data-testid="selection-action-bar"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                background: 'var(--card, #1c1917)',
                border: '1px solid var(--accent, #BA9731)',
                borderRadius: 8,
                boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                fontSize: '0.72rem',
                color: 'var(--foreground)',
              }}
            >
              <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                <CheckSquare size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                <span>
                  {selectedNodes.length} activities selected
                </span>
              </span>
              <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
              {availableTargetScopes.slice(0, 2).map((targetScope) => {
                const targetLabel = (targetScope.data as any)?.label || 'Scope'
                const primaryRegion = getPrimaryScopeSection(targetScope.data?.nodeType || (targetScope.data as any)?.config?.activity_id) || 'TRY'
                return (
                  <button
                    key={targetScope.id}
                    type="button"
                    data-testid={`btn-selection-move-to-${targetScope.id}`}
                    onClick={() => {
                      handleDropNodesIntoScope(targetScope.id, selectedNodes, primaryRegion)
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 8px',
                      borderRadius: 4,
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                      border: '1px solid var(--accent, #BA9731)',
                      color: 'var(--accent, #BA9731)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Layers size={12} />
                    <span>Move to {targetLabel}</span>
                  </button>
                )
              })}
              <button
                type="button"
                data-testid="btn-selection-wrap-try-catch"
                onClick={() => {
                  handleWrapSelectedNodesInScope('FLOW_TRY_CATCH')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 8px',
                  borderRadius: 4,
                  background: 'var(--accent, #BA9731)',
                  border: 'none',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Shield size={12} />
                <span>Wrap in Try / Catch</span>
              </button>
              <button
                type="button"
                data-testid="btn-selection-wrap-for-each"
                onClick={() => {
                  handleWrapSelectedNodesInScope('FLOW_FOR_EACH')
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 8px',
                  borderRadius: 4,
                  background: 'color-mix(in srgb, #3b82f6 20%, transparent)',
                  border: '1px solid #3b82f6',
                  color: '#3b82f6',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Repeat size={12} />
                <span>Wrap in For Each</span>
              </button>
              {selectedNodes.length > 1 && (
                <button
                  type="button"
                  data-testid="btn-selection-create-group"
                  onClick={() => {
                    setGroupSelectionCandidates(selectedNodes)
                    setIsCreateGroupModalOpen(true)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '3px 8px',
                    borderRadius: 4,
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Layers size={12} />
                  <span>Group</span>
                </button>
              )}
              <button
                type="button"
                data-testid="btn-selection-deselect-all"
                onClick={() => {
                  setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)))
                }}
                title="Deselect all (Esc)"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--muted-foreground)',
                  cursor: 'pointer',
                  padding: '2px 4px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={12} />
              </button>
            </div>
          </Panel>
        )}

        {showMiniMap && (
          <Panel
            position="bottom-right"
            style={{
              margin: '0 14px 14px 0',
              zIndex: 30,
            }}
          >
            <div
              data-testid="canvas-navigator-card"
              style={{
                width: 250,
                background: 'color-mix(in srgb, var(--card, #1c1917) 94%, transparent)',
                backdropFilter: 'blur(10px)',
                border: '1px solid var(--border, #444)',
                borderRadius: 8,
                boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Navigator Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  borderBottom: '1px solid var(--border, #444)',
                  background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Compass size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                  <span style={{ fontSize: '0.70rem', fontWeight: 800, color: 'var(--foreground)' }}>
                    Flow Navigator
                  </span>
                  <span
                    style={{
                      fontSize: '0.55rem',
                      fontWeight: 700,
                      padding: '1px 4px',
                      borderRadius: 3,
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
                      color: 'var(--accent, #BA9731)',
                    }}
                  >
                    Focus Lens
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (reactFlowInstance) {
                        reactFlowInstance.fitView({ duration: 400, padding: 0.2 })
                      }
                    }}
                    title="Fit view to all nodes"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--muted-foreground)',
                      cursor: 'pointer',
                      padding: '3px',
                      borderRadius: 4,
                    }}
                  >
                    <Maximize2 size={12} />
                  </button>
                  <button
                    type="button"
                    data-testid="close-minimap-btn"
                    onClick={() => setShowMiniMap(false)}
                    title="Close Navigator (✕)"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--muted-foreground)',
                      cursor: 'pointer',
                      padding: '3px',
                      borderRadius: 4,
                    }}
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              {/* Interactive MiniMap with Viewfinder Focus Lens */}
              <MiniMap
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 140,
                  background: 'var(--card, #1c1917)',
                  border: 'none',
                  margin: 0,
                }}
                pannable={true}
                zoomable={true}
                maskColor="rgba(15, 23, 42, 0.45)"
                maskStrokeColor="var(--accent, #BA9731)"
                maskStrokeWidth={2}
                nodeColor="var(--accent, #BA9731)"
                nodeBorderRadius={4}
                onNodeClick={(_event, node) => {
                  if (reactFlowInstance) {
                    reactFlowInstance.setCenter(node.position.x + 50, node.position.y + 25, { zoom: 1.1, duration: 400 })
                    onSelectComponent(node as any)
                  }
                }}
                ariaLabel="Interactive Flow MiniMap - Click node or drag highlight lens to focus viewport"
              />

              {/* Focus Lens Guide Footer */}
              <div
                style={{
                  padding: '4px 8px',
                  fontSize: '0.60rem',
                  color: 'var(--muted-foreground)',
                  textAlign: 'center',
                  borderTop: '1px solid var(--border, #444)',
                  background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
                }}
              >
                Drag golden lens or click node to focus
              </div>
            </div>
          </Panel>
        )}
        </ReactFlow>
      </div>

      {/* Right-Click Context Menu for Activity Nodes */}
      {contextMenu && (
        <div
          data-testid={`context-menu-${contextMenu.node.id}`}
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            padding: '4px 0',
            zIndex: 99999,
            minWidth: 210,
            fontFamily: 'var(--font-main)',
            fontSize: '0.74rem',
          }}
          onClick={(e) => e.stopPropagation()}
        >
                    {/* Toggle Breakpoint */}
          <button
            type="button"
            data-testid="context-menu-toggle-breakpoint"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('breakpoint', nid)
            }}
          >
            <Circle size={13} fill="#ef4444" color="#ef4444" />
            <span style={{ flex: 1 }}>Toggle Breakpoint</span>
            <kbd style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>F9</kbd>
          </button>

          {/* Debug Single Activity */}
          <button
            type="button"
            data-testid="context-menu-debug-activity"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              window.dispatchEvent(new CustomEvent('architectiq:debug_range', { detail: { nodeIds: [nid] } }))
            }}
          >
            <Play size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Debug Selected Activity</span>
          </button>

          {/* Debug Selected Range */}
          {nodes.filter((n) => n.selected).length >= 2 && (
            <button
              type="button"
              data-testid="context-menu-debug-range"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 12px',
                background: 'color-mix(in srgb, #3b82f6 14%, transparent)',
                border: 'none',
                color: '#3b82f6',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                const sIds = nodes.filter((n) => n.selected).map((n) => n.id)
                setContextMenu(null)
                window.dispatchEvent(new CustomEvent('architectiq:debug_range', { detail: { nodeIds: sIds } }))
              }}
            >
              <Layers size={13} />
              <span style={{ flex: 1 }}>Debug Selected Range ({nodes.filter((n) => n.selected).length} objects)...</span>
            </button>
          )}

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

          {/* Move selection into existing scope if present on the canvas */}
          {(() => {
            const targetScope = availableTargetScopes.find((n) => n.id !== contextMenu.node.id)
            if (!targetScope) return null
            const sNodes = nodes.filter((n) => n.selected)
            const targetNodes = sNodes.length > 0 ? sNodes : [contextMenu.node]
            const targetLabel = (targetScope.data as any)?.label || 'Execution Scope'
            const primaryRegion = getPrimaryScopeSection(targetScope.data?.nodeType || (targetScope.data as any)?.config?.activity_id) || 'TRY'
            return (
              <button
                type="button"
                data-testid="context-menu-move-into-scope"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '6px 12px',
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 10%, transparent)',
                  border: 'none',
                  color: 'var(--accent, #BA9731)',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={() => {
                  setContextMenu(null)
                  handleDropNodesIntoScope(targetScope.id, targetNodes, primaryRegion)
                }}
              >
                <Layers size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ flex: 1 }}>Move into {targetLabel} ({primaryRegion})</span>
              </button>
            )
          })()}

          {/* Wrap Selection in Container / Scope */}
          <button
            type="button"
            data-testid="context-menu-wrap-try-catch"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const sNodes = nodes.filter((n) => n.selected)
              const targetIds = sNodes.length > 0 ? sNodes.map((n) => n.id) : [contextMenu.node.id]
              setContextMenu(null)
              window.dispatchEvent(
                new CustomEvent('architectiq:wrap_selection', {
                  detail: { containerType: 'FLOW_TRY_CATCH', nodeIds: targetIds },
                })
              )
            }}
          >
            <Shield size={13} style={{ color: '#f43f5e' }} />
            <span style={{ flex: 1 }}>Wrap Selection in Try / Catch Scope</span>
          </button>
          <button
            type="button"
            data-testid="context-menu-wrap-for-each"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const sNodes = nodes.filter((n) => n.selected)
              const targetIds = sNodes.length > 0 ? sNodes.map((n) => n.id) : [contextMenu.node.id]
              setContextMenu(null)
              window.dispatchEvent(
                new CustomEvent('architectiq:wrap_selection', {
                  detail: { containerType: 'FLOW_FOR_EACH', nodeIds: targetIds },
                })
              )
            }}
          >
            <Repeat size={13} style={{ color: '#3b82f6' }} />
            <span style={{ flex: 1 }}>Wrap Selection in For Each</span>
          </button>
          <button
            type="button"
            data-testid="context-menu-wrap-retry"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const sNodes = nodes.filter((n) => n.selected)
              const targetIds = sNodes.length > 0 ? sNodes.map((n) => n.id) : [contextMenu.node.id]
              setContextMenu(null)
              window.dispatchEvent(
                new CustomEvent('architectiq:wrap_selection', {
                  detail: { containerType: 'RETRY_SCOPE', nodeIds: targetIds },
                })
              )
            }}
          >
            <Repeat size={13} style={{ color: '#f59e0b' }} />
            <span style={{ flex: 1 }}>Wrap Selection in Retry Scope</span>
          </button>
          <button
            type="button"
            data-testid="context-menu-wrap-sequence"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const sNodes = nodes.filter((n) => n.selected)
              const targetIds = sNodes.length > 0 ? sNodes.map((n) => n.id) : [contextMenu.node.id]
              setContextMenu(null)
              handleWrapSequence(targetIds)
            }}
          >
            <Layers size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Wrap Selection in Sequence Container</span>
          </button>

          {/* Group Activities */}
          <button
            type="button"
            data-testid="context-menu-group-visual"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              setContextMenu(null)
              handleGroupSelection()
            }}
          >
            <Layers size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Group Activities... (Ctrl+G)</span>
          </button>

          {/* Ungroup Activity */}
          {(contextMenu.node.type === 'groupNode' || Boolean(contextMenu.node.data?.parentGroupId)) && (
            <button
              type="button"
              data-testid="context-menu-ungroup-visual"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 12px',
                background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                border: 'none',
                color: 'var(--accent, #BA9731)',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                const targetGroupId =
                  contextMenu.node.type === 'groupNode'
                    ? contextMenu.node.id
                    : (contextMenu.node.data?.parentGroupId as string)
                setContextMenu(null)
                handleDissolveGroup(targetGroupId)
              }}
            >
              <Layers size={13} />
              <span style={{ flex: 1 }}>Ungroup Activities (Ctrl+Shift+G)</span>
            </button>
          )}

          {contextMenu.node.type === 'groupNode' && (
            <button
              type="button"
              data-testid="context-menu-focus-group"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                fontSize: '0.72rem',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                const gid = contextMenu.node.id
                const glabel = (contextMenu.node.data as any)?.label || 'Group Scope'
                setContextMenu(null)
                setBreadcrumbs((prev) => [...prev, { id: gid, name: glabel }])
              }}
            >
              <Maximize2 size={13} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ flex: 1 }}>Focus Group Workspace</span>
            </button>
          )}

          {contextMenu.node.type === 'groupNode' && (
            <button
              type="button"
              data-testid="context-menu-arrange-group"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                fontSize: '0.72rem',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                const gid = contextMenu.node.id
                setContextMenu(null)
                executeDesignerCommand('arrange_group', gid)
              }}
            >
              <LayoutGrid size={13} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ flex: 1 }}>Arrange Activities Inside Group</span>
            </button>
          )}

          {/* Pin / Unpin Position */}
          <button
            type="button"
            data-testid="context-menu-toggle-pin"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              const isPinned = Boolean(contextMenu.node.data?.isPinned)
              setContextMenu(null)
              executeDesignerCommand(isPinned ? 'unpin_position' : 'pin_position', nid)
            }}
          >
            {contextMenu.node.data?.isPinned ? (
              <>
                <PinOff size={13} style={{ color: 'var(--muted-foreground)' }} />
                <span style={{ flex: 1 }}>Unpin Position (Allow auto-arrange)</span>
              </>
            ) : (
              <>
                <Pin size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ flex: 1 }}>Pin Position (Lock during auto-arrange)</span>
              </>
            )}
          </button>

          {/* Arrange Selection if multiple selected */}
          {nodes.filter((n) => n.selected).length > 1 && (
            <button
              type="button"
              data-testid="context-menu-arrange-selection"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--foreground)',
                fontSize: '0.72rem',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                setContextMenu(null)
                executeDesignerCommand('arrange_selection')
              }}
            >
              <LayoutGrid size={13} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ flex: 1 }}>Arrange Selection (Adaptive)</span>
            </button>
          )}

          {/* Optimize Connectors */}
          <button
            type="button"
            data-testid="context-menu-optimize-connectors"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              setContextMenu(null)
              executeDesignerCommand('optimize_connectors')
            }}
          >
            <Route size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Optimize Connectors (Reroute)</span>
          </button>

          {/* Sequence Node Actions */}
          {contextMenu.node.type === 'sequenceNode' && (
            <>
              <button
                type="button"
                data-testid="context-menu-drilldown-seq"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '6px 12px',
                  background: 'transparent',
                  border: 'none',
                  color: '#3b82f6',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={() => {
                  const nid = contextMenu.node.id
                  const nlabel = (contextMenu.node.data as any)?.label || 'Sequence'
                  setContextMenu(null)
                  setBreadcrumbs((prev) => [...prev, { id: nid, name: nlabel }])
                }}
              >
                <FolderTree size={13} />
                <span style={{ flex: 1 }}>Drill Down into Sequence</span>
              </button>
              <button
                type="button"
                data-testid="context-menu-extract-subflow"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '6px 12px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--foreground)',
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={() => {
                  const nid = contextMenu.node.id
                  const nlabel = (contextMenu.node.data as any)?.label || 'Subflow'
                  setContextMenu(null)
                  handleExtractSubflow(nid, nlabel)
                }}
              >
                <Share2 size={13} />
                <span style={{ flex: 1 }}>Extract as Reusable Subflow</span>
              </button>
              <button
                type="button"
                data-testid="context-menu-dissolve-seq"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '6px 12px',
                  background: 'color-mix(in srgb, #ef4444 10%, transparent)',
                  border: 'none',
                  color: '#ef4444',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={() => {
                  const nid = contextMenu.node.id
                  setContextMenu(null)
                  handleDissolveSequence(nid)
                }}
              >
                <Trash2 size={13} />
                <span style={{ flex: 1 }}>Dissolve Sequence</span>
              </button>
            </>
          )}

          {/* Ungroup / Extract from Scope */}
          {(contextMenu.node.type === 'compositeNode' ||
            String(contextMenu.node.data?.nodeType || '').includes('SCOPE') ||
            Boolean(contextMenu.node.data?.parentContainerId)) && (
            <button
              type="button"
              data-testid="context-menu-ungroup-scope"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 12px',
                background: 'color-mix(in srgb, #ef4444 12%, transparent)',
                border: 'none',
                color: '#ef4444',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                const targetContainerId =
                  contextMenu.node.type === 'compositeNode' || String(contextMenu.node.data?.nodeType || '').includes('SCOPE')
                    ? contextMenu.node.id
                    : (contextMenu.node.data?.parentContainerId as string)
                setContextMenu(null)
                window.dispatchEvent(
                  new CustomEvent('architectiq:ungroup_container', {
                    detail: { containerId: targetContainerId },
                  })
                )
              }}
            >
              <Layers size={13} />
              <span style={{ flex: 1 }}>Ungroup / Extract Scope</span>
            </button>
          )}

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

          {/* Rename Activity */}
          <button
            type="button"
            data-testid="context-menu-rename"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('rename', nid)
            }}
          >
            <Edit3 size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Rename Activity...</span>
            <kbd style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>F2</kbd>
          </button>

          {/* Connect to Activity */}
          <button
            type="button"
            data-testid="context-menu-connect"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('connect', nid)
            }}
          >
            <Link2 size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Connect to Activity...</span>
          </button>

          {/* Add / Edit Comment */}
          <button
            type="button"
            data-testid="context-menu-comment"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('comment', nid)
            }}
          >
            <MessageSquare size={13} style={{ color: '#0ea5e9' }} />
            <span style={{ flex: 1 }}>
              {(contextMenu.node.data as any)?.comment || (contextMenu.node.data as any)?.config?.comment
                ? 'Edit Comment...'
                : 'Add Comment...'}
            </span>
          </button>

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

          {/* Configure Properties */}
          <button
            type="button"
            data-testid="context-menu-configure"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('properties', nid)
            }}
          >
            <Sliders size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Configure Properties...</span>
            <kbd style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>Ctrl+E</kbd>
          </button>

          {/* Duplicate */}
          <button
            type="button"
            data-testid="context-menu-duplicate"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('duplicate', nid)
            }}
          >
            <Copy size={13} />
            <span style={{ flex: 1 }}>Duplicate</span>
            <kbd style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>Ctrl+D</kbd>
          </button>

          {/* Toggle Breakpoint */}
          <button
            type="button"
            data-testid="context-menu-breakpoint"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('breakpoint', nid)
            }}
          >
            <CircleDot size={13} style={{ color: '#ef4444' }} />
            <span style={{ flex: 1 }}>
              {(contextMenu.node.data as any)?.hasBreakpoint ? 'Remove Breakpoint' : 'Toggle Breakpoint'}
            </span>
            <kbd style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>F9</kbd>
          </button>

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

          {/* Delete Activity */}
          <button
            type="button"
            data-testid="context-menu-delete"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: '#ef4444',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              executeDesignerCommand('delete', nid)
            }}
          >
            <Trash2 size={13} />
            <span style={{ flex: 1 }}>Delete Activity</span>
            <kbd style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>Del</kbd>
          </button>
        </div>
      )}

      {/* Connector Right-Click Actions Context Menu */}
      {edgeContextMenu && (
        <div
          data-testid="edge-context-menu"
          style={{
            position: 'fixed',
            top: edgeContextMenu.y,
            left: edgeContextMenu.x,
            zIndex: 10000,
            background: 'var(--card, #1e1e1e)',
            border: '1px solid var(--border, #333)',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
            padding: '4px',
            minWidth: 210,
            fontFamily: 'var(--font-main, sans-serif)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              padding: '4px 8px',
              fontSize: '0.62rem',
              fontWeight: 800,
              color: 'var(--accent, #BA9731)',
              borderBottom: '1px solid var(--border)',
              marginBottom: 4,
            }}
          >
            CONNECTOR ACTIONS
          </div>

          {/* Change Direction */}
          <button
            type="button"
            data-testid="edge-menu-change-direction"
            onClick={() => handleChangeEdgeDirection(edgeContextMenu.edge)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 10px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
              borderRadius: 4,
            }}
          >
            <ArrowRightLeft size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Change Direction (Reverse)</span>
          </button>

          {/* Auto Route */}
          <button
            type="button"
            data-testid="edge-menu-auto-route"
            onClick={() => handleAutoRouteEdge(edgeContextMenu.edge)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 10px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
              borderRadius: 4,
            }}
          >
            <Route size={13} style={{ color: '#06b6d4' }} />
            <span style={{ flex: 1 }}>Auto Route Connector</span>
          </button>

          {/* Toggle Routing Style */}
          <button
            type="button"
            data-testid="edge-menu-toggle-routing"
            onClick={() => handleToggleRoutingStyle(edgeContextMenu.edge)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 10px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
              borderRadius: 4,
            }}
          >
            <Spline size={13} style={{ color: '#8b5cf6' }} />
            <span style={{ flex: 1 }}>
              {(edgeContextMenu.edge.data as any)?.routingStyle === 'orthogonal'
                ? 'Switch to Smooth Routing'
                : 'Switch to Orthogonal Routing'}
            </span>
          </button>

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

          {/* Source Anchor Quick Pick */}
          <div style={{ padding: '2px 8px', fontSize: '0.58rem', fontWeight: 800, color: 'var(--muted-foreground)' }}>
            SOURCE ANCHOR
          </div>
          <div style={{ display: 'flex', gap: 3, padding: '2px 6px' }}>
            {['top', 'right', 'bottom', 'left'].map((dir) => (
              <button
                key={`src-${dir}`}
                type="button"
                data-testid={`edge-menu-source-${dir}`}
                onClick={() => handleChangeEdgeAnchor(edgeContextMenu.edge, 'source', `handle-${dir}`)}
                style={{
                  flex: 1,
                  padding: '3px 2px',
                  fontSize: '0.60rem',
                  textTransform: 'capitalize',
                  background:
                    edgeContextMenu.edge.sourceHandle === `handle-${dir}`
                      ? 'var(--accent, #BA9731)'
                      : 'var(--muted)',
                  color: edgeContextMenu.edge.sourceHandle === `handle-${dir}` ? '#000' : 'var(--foreground)',
                  border: '1px solid var(--border)',
                  borderRadius: 3,
                  cursor: 'pointer',
                  fontWeight: edgeContextMenu.edge.sourceHandle === `handle-${dir}` ? 800 : 500,
                }}
              >
                {dir}
              </button>
            ))}
          </div>

          {/* Target Anchor Quick Pick */}
          <div style={{ padding: '4px 8px 2px 8px', fontSize: '0.58rem', fontWeight: 800, color: 'var(--muted-foreground)' }}>
            TARGET ANCHOR
          </div>
          <div style={{ display: 'flex', gap: 3, padding: '2px 6px' }}>
            {['top', 'right', 'bottom', 'left'].map((dir) => (
              <button
                key={`tgt-${dir}`}
                type="button"
                data-testid={`edge-menu-target-${dir}`}
                onClick={() => handleChangeEdgeAnchor(edgeContextMenu.edge, 'target', `handle-${dir}`)}
                style={{
                  flex: 1,
                  padding: '3px 2px',
                  fontSize: '0.60rem',
                  textTransform: 'capitalize',
                  background:
                    edgeContextMenu.edge.targetHandle === `handle-${dir}`
                      ? 'var(--accent, #BA9731)'
                      : 'var(--muted)',
                  color: edgeContextMenu.edge.targetHandle === `handle-${dir}` ? '#000' : 'var(--foreground)',
                  border: '1px solid var(--border)',
                  borderRadius: 3,
                  cursor: 'pointer',
                  fontWeight: edgeContextMenu.edge.targetHandle === `handle-${dir}` ? 800 : 500,
                }}
              >
                {dir}
              </button>
            ))}
          </div>

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

          {/* Delete Edge */}
          <button
            type="button"
            data-testid="edge-menu-delete"
            onClick={() => handleDeleteEdge(edgeContextMenu.edge)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 10px',
              background: 'transparent',
              border: 'none',
              color: '#ef4444',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
              borderRadius: 4,
            }}
          >
            <Trash2 size={13} />
            <span style={{ flex: 1 }}>Delete Connector</span>
          </button>
        </div>
      )}

      {/* In-Platform Modals (Zero window.prompt) */}
      <ActivityCommentModal
        isOpen={commentModal.isOpen}
        nodeId={commentModal.nodeId}
        nodeLabel={commentModal.nodeLabel}
        existingComment={commentModal.existingComment}
        existingComments={commentModal.existingComments}
        onSave={handleSaveComment}
        onDelete={handleDeleteComment}
        onClose={() => setCommentModal((prev) => ({ ...prev, isOpen: false }))}
      />

      <ActivityRenameModal
        isOpen={renameModal.isOpen}
        nodeId={renameModal.nodeId}
        currentLabel={renameModal.currentLabel}
        onRename={handleSaveRename}
        onClose={() => setRenameModal((prev) => ({ ...prev, isOpen: false }))}
      />

      <ActivityConnectModal
        isOpen={connectModal.isOpen}
        sourceNodeId={connectModal.sourceNodeId}
        sourceNodeLabel={connectModal.sourceNodeLabel}
        availableNodes={connectModal.availableNodes}
        onConnect={handleConfirmConnect}
        onClose={() => setConnectModal((prev) => ({ ...prev, isOpen: false }))}
      />

      <CreateGroupModal
        isOpen={isCreateGroupModalOpen}
        selectedNodeIds={groupSelectionCandidates.map((n) => n.id)}
        selectedNodeLabels={groupSelectionCandidates.map((n) => (n.data as any)?.label || n.id)}
        onClose={() => {
          setIsCreateGroupModalOpen(false)
          setGroupSelectionCandidates([])
        }}
        onCreateGroup={handleConfirmCreateGroup}
      />

      {/* Intelligent Semantic Auto Layout Modal */}
      <SmartLayoutModal
        isOpen={isSmartLayoutModalOpen}
        onClose={() => setIsSmartLayoutModalOpen(false)}
        nodes={nodes}
        edges={edges}
        canUndo={undoStack.length > 0}
        onUndo={() => {
          if (undoStack.length > 0) {
            const previous = undoStack[undoStack.length - 1]
            setUndoStack((prev) => prev.slice(0, -1))
            setNodes(previous.nodes)
            setEdges(previous.edges)
            notifyGraphChange(previous.nodes, previous.edges)
          }
        }}
        onApplyLayout={(updatedNodes, updatedEdges, strategyName) => {
          pushUndoSnapshot()
          setNodes(updatedNodes)
          setEdges(updatedEdges)
          notifyGraphChange(updatedNodes, updatedEdges)
          onDocumentModified?.()
          window.dispatchEvent(
            new CustomEvent('architectiq:toast', {
              detail: {
                message: `Applied ${strategyName}. Use Ctrl+Z to undo.`,
                type: 'success',
              },
            })
          )
        }}
      />
    </div>
  )
}
