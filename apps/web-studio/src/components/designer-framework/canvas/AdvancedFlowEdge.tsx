import React, { useMemo, useState, useRef } from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useNodes,
  type EdgeProps,
} from '@xyflow/react'
import {
  MessageSquare,
  GitFork,
  AlertCircle,
  RefreshCw,
  Clock,
  Split,
  Bot,
  Zap,
  Activity,
  ArrowRight,
  ShieldAlert,
  Check,
  X,
} from 'lucide-react'
import type { FlowComment } from '../../flow-studio/SemanticNodeRenderers'

export type ConnectorContractType =
  | 'ONE_DIRECTIONAL'
  | 'MULTI_CONNECTOR'
  | 'PARALLEL_CONNECTOR'
  | 'DIRECT_FLOW'
  | 'CONDITIONAL_TRUE'
  | 'CONDITIONAL_FALSE'
  | 'PARALLEL_FORK'
  | 'PARALLEL_JOIN'
  | 'FAULT_COMPENSATION'
  | 'LOOP_ITERATION'
  | 'EVENT_SUBSCRIPTION'
  | 'DATA_STREAM'
  | 'CALLBACK'
  | 'INVOKE_FLOW'
  | 'AGENT_HANDOFF'
  | 'TIMER_DELAY'
  | 'TIMEOUT_CANCELLATION'
  // Backward compatibility
  | 'PARALLEL_BRANCH'
  | 'PARALLEL_SYNC'
  | 'LOOP_BACK'
  | 'SUBFLOW_INVOKE'
  | 'HUMAN_ESCALATION'

export interface PassedVariableItem {
  name: string
  type: string
  value?: string
  description?: string
}

export interface AdvancedFlowEdgeData {
  connectorType?: ConnectorContractType
  executionMode?: 'SYNC' | 'ASYNC'
  syncMode?: 'SYNC' | 'ASYNC'
  label?: string
  condition?: string
  priority?: number
  errorPolicy?: 'FAIL_WORKFLOW' | 'RETRY' | 'ROUTE_COMPENSATION' | 'IGNORE'
  commentsCount?: number
  comments?: FlowComment[]
  passedVariables?: PassedVariableItem[]
  notes?: string
  [key: string]: unknown
}

export const CONNECTOR_CONFIG: Record<
  string,
  { stroke: string; strokeDasharray?: string; label: string; icon?: React.ComponentType<{ size: number }> }
> = {
  ONE_DIRECTIONAL: { stroke: 'var(--accent, #BA9731)', label: 'One Directional', icon: ArrowRight },
  DIRECT_FLOW: { stroke: 'var(--accent, #BA9731)', label: 'One Directional', icon: ArrowRight },
  MULTI_CONNECTOR: { stroke: '#0284c7', strokeDasharray: '4,2', label: 'Multi Connector (1➔N)', icon: GitFork },
  PARALLEL_CONNECTOR: { stroke: '#14b8a6', strokeDasharray: '3,3', label: 'Parallel Flow', icon: Split },
  CONDITIONAL_TRUE: { stroke: '#10b981', label: 'True Branch', icon: Check },
  CONDITIONAL_FALSE: { stroke: '#ef4444', label: 'False Branch', icon: X },
  PARALLEL_FORK: { stroke: '#14b8a6', strokeDasharray: '3,3', label: 'Parallel Fork', icon: Split },
  PARALLEL_BRANCH: { stroke: '#14b8a6', label: 'Parallel Branch', icon: Split },
  PARALLEL_JOIN: { stroke: '#6366f1', label: 'Parallel Join', icon: GitFork },
  PARALLEL_SYNC: { stroke: '#6366f1', label: 'Parallel Sync', icon: GitFork },
  FAULT_COMPENSATION: { stroke: '#f43f5e', strokeDasharray: '4,4', label: 'Fault / Compensation', icon: AlertCircle },
  LOOP_ITERATION: { stroke: '#eab308', strokeDasharray: '2,2', label: 'Loop Iteration', icon: RefreshCw },
  LOOP_BACK: { stroke: '#eab308', strokeDasharray: '2,2', label: 'Loop Back', icon: RefreshCw },
  EVENT_SUBSCRIPTION: { stroke: '#8b5cf6', strokeDasharray: '5,5', label: 'Event Subscription', icon: Zap },
  DATA_STREAM: { stroke: '#06b6d4', label: 'Data Stream', icon: Activity },
  CALLBACK: { stroke: '#0284c7', strokeDasharray: '6,2', label: 'Callback Resume', icon: Activity },
  INVOKE_FLOW: { stroke: '#3b82f6', label: 'Invoke Flow', icon: GitFork },
  SUBFLOW_INVOKE: { stroke: '#3b82f6', label: 'Subflow Contract', icon: GitFork },
  AGENT_HANDOFF: { stroke: '#d946ef', label: 'Agent Handoff', icon: Bot },
  TIMER_DELAY: { stroke: '#f59e0b', strokeDasharray: '4,2', label: 'Timer / Delay', icon: Clock },
  TIMEOUT_CANCELLATION: { stroke: '#dc2626', strokeDasharray: '3,3', label: 'Timeout / Cancel', icon: ShieldAlert },
  HUMAN_ESCALATION: { stroke: '#ec4899', strokeDasharray: '6,3', label: 'Human Escalation' },
}

export const AdvancedFlowEdge: React.FC<EdgeProps> = ({
  id,
  source,
  target,
  sourceHandleId,
  targetHandleId,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
  label: edgeLabelProp,
  data,
}) => {
  const edgeData = (data || {}) as AdvancedFlowEdgeData
  const connectorType: ConnectorContractType = edgeData.connectorType || 'ONE_DIRECTIONAL'
  const config = CONNECTOR_CONFIG[connectorType] || CONNECTOR_CONFIG.ONE_DIRECTIONAL || CONNECTOR_CONFIG.DIRECT_FLOW
  const ConfigIcon = config.icon

  const executionMode: 'SYNC' | 'ASYNC' =
    String(edgeData.executionMode || edgeData.syncMode || 'SYNC').toUpperCase() === 'ASYNC' ? 'ASYNC' : 'SYNC'

  // Snap near-aligned horizontal connections to eliminate micro stair-stepping / kinks
  const effectiveTargetY = Math.abs(sourceY - targetY) <= 8 ? sourceY : targetY
  const effectiveTargetX = Math.abs(sourceX - targetX) <= 8 ? sourceX : targetX

  const routingStyle = (edgeData.routingStyle as string) || 'smooth'
  const isOrthogonal = routingStyle === 'orthogonal' || routingStyle === 'step'

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX: effectiveTargetX,
    targetY: effectiveTargetY,
    targetPosition,
    borderRadius: isOrthogonal ? 0 : 8,
  })

  const strokeWidth = selected ? 3 : 2
  const horizontalDistance = Math.abs(effectiveTargetX - sourceX)
  const verticalDistance = Math.abs(effectiveTargetY - sourceY)
  const isPredominantlyHorizontal = horizontalDistance >= verticalDistance
  const availableSpan = isPredominantlyHorizontal ? horizontalDistance : verticalDistance

  // Reusable label placement & collision strategy
  const maxBadgeWidth = isPredominantlyHorizontal
    ? (horizontalDistance > 30 && horizontalDistance < 220 ? Math.max(54, Math.round(horizontalDistance - 32)) : 220)
    : (verticalDistance > 30 && verticalDistance < 140 ? Math.max(54, Math.round(verticalDistance - 24)) : 140)

  // Access surrounding nodes to dynamically reflect source and target contexts
  const nodes = useNodes()
  const sourceNode = useMemo(() => nodes.find((n) => n.id === source), [nodes, source])
  const targetNode = useMemo(() => nodes.find((n) => n.id === target), [nodes, target])

  const sourceLabel = (sourceNode?.data as any)?.label || sourceNode?.id || source || 'Source Activity'
  const targetLabel = (targetNode?.data as any)?.label || targetNode?.id || target || 'Target Activity'
  const srcType = String((sourceNode?.data as any)?.nodeType || sourceNode?.type || '').toUpperCase()
  const srcCategory = String((sourceNode?.data as any)?.categoryTag || (sourceNode?.data as any)?.category || '').toUpperCase()

  const srcConfig = ((sourceNode?.data as any)?.config || (sourceNode as any)?.config || {}) as Record<string, any>
  const decisionConditionExpr = srcConfig.condition_expression || (sourceNode?.data as any)?.condition_expression || ''
  const switchExpr = srcConfig.expression || (sourceNode?.data as any)?.expression || '${val1}'
  const switchCasesRaw = srcConfig.cases || (sourceNode?.data as any)?.cases || '1, 2, 3'
  const switchCasesList = String(switchCasesRaw).split(',').map((s: string) => s.trim())

  const isDecisionSource =
    srcType.includes('DECISION') ||
    srcType.includes('IF_ELSE') ||
    srcCategory.includes('DECISION') ||
    connectorType === 'CONDITIONAL_TRUE' ||
    connectorType === 'CONDITIONAL_FALSE' ||
    sourceHandleId === 'true' ||
    sourceHandleId === 'false' ||
    edgeData.label === 'True' ||
    edgeData.label === 'False'

  const isSwitchSource =
    srcType.includes('SWITCH') ||
    srcCategory.includes('SWITCH') ||
    Boolean(sourceHandleId && sourceHandleId.startsWith('case_')) ||
    sourceHandleId === 'default'

  const isParallelSource =
    srcType.includes('PARALLEL') ||
    srcCategory.includes('PARALLEL') ||
    connectorType === 'PARALLEL_CONNECTOR' ||
    connectorType === 'PARALLEL_FORK' ||
    connectorType === 'PARALLEL_JOIN' ||
    connectorType === 'PARALLEL_BRANCH' ||
    connectorType === 'PARALLEL_SYNC'

  // Determine branch condition & label details
  const conditionInfo = useMemo(() => {
    const explicitCond =
      edgeData.condition && typeof edgeData.condition === 'string' && edgeData.condition.trim()
        ? edgeData.condition.trim()
        : null

    if (isDecisionSource) {
      const isFalseBranch =
        sourceHandleId === 'false' ||
        connectorType === 'CONDITIONAL_FALSE' ||
        edgeData.label === 'False' ||
        edgeData.label === 'False / No' ||
        sourceHandleId === 'handle-bottom'

      if (isFalseBranch) {
        const condText = explicitCond || 'Else'
        return {
          type: 'decision_false',
          label: `False [${condText}]`,
          icon: X,
          color: '#ef4444',
          isBranch: true,
        }
      } else {
        const condText = explicitCond || decisionConditionExpr || 'True'
        const labelText = condText !== 'True' ? `True [${condText}]` : 'True'
        return {
          type: 'decision_true',
          label: labelText,
          icon: Check,
          color: '#10b981',
          isBranch: true,
        }
      }
    }

    if (isSwitchSource) {
      const isDefault =
        sourceHandleId === 'default' ||
        edgeData.label === 'Default' ||
        sourceHandleId === 'handle-bottom'

      if (isDefault) {
        return {
          type: 'switch_default',
          label: 'Default [Fallback]',
          icon: Split,
          color: '#a855f7',
          isBranch: true,
        }
      }

      const caseMatch = sourceHandleId?.match(/case_(\d+)/) || edgeData.label?.match(/Case\s*(\d+)/i)
      const caseIdx = caseMatch ? parseInt(caseMatch[1], 10) : 1
      const caseValue = switchCasesList[caseIdx - 1] ?? String(caseIdx)
      const caseCond = explicitCond || `${switchExpr} == "${caseValue}"`

      return {
        type: 'switch_case',
        label: `Case ${caseIdx} [${caseCond}]`,
        icon: Split,
        color: caseIdx === 1 ? '#3b82f6' : '#14b8a6',
        isBranch: true,
      }
    }

    if (isParallelSource) {
      const isJoin =
        connectorType === 'PARALLEL_JOIN' ||
        connectorType === 'PARALLEL_SYNC' ||
        edgeData.connectorType === 'PARALLEL_JOIN'

      if (isJoin) {
        const joinPolicy = (edgeData.joinPolicy as string) || (srcConfig.joinPolicy as string) || 'ALL'
        return {
          type: 'parallel_join',
          label: `Parallel Join (${joinPolicy})`,
          icon: GitFork,
          color: '#6366f1',
          isBranch: true,
        }
      } else {
        return {
          type: 'parallel_fork',
          label: `Parallel [${executionMode}]`,
          icon: Split,
          color: '#14b8a6',
          isBranch: true,
        }
      }
    }

    if (explicitCond) {
      return {
        type: 'conditional_flow',
        label: `IF: ${explicitCond}`,
        icon: ArrowRight,
        color: '#0284c7',
        isBranch: true,
      }
    }

    return null
  }, [
    isDecisionSource,
    isSwitchSource,
    isParallelSource,
    sourceHandleId,
    connectorType,
    edgeData.condition,
    edgeData.label,
    edgeData.joinPolicy,
    decisionConditionExpr,
    switchExpr,
    switchCasesList,
    executionMode,
    srcConfig.joinPolicy,
  ])

  // Display label resolution
  const displayLabel = useMemo(() => {
    if (conditionInfo) return conditionInfo.label
    if (edgeData.label && typeof edgeData.label === 'string' && edgeData.label.trim()) return edgeData.label.trim()
    if (edgeLabelProp && typeof edgeLabelProp === 'string' && edgeLabelProp.trim()) return edgeLabelProp.trim()
    return config.label
  }, [conditionInfo, edgeData.label, edgeLabelProp, config.label])

  const EffectiveIcon = conditionInfo?.icon || ConfigIcon
  const strokeColor = conditionInfo?.color || config.stroke

  // Intelligently derive passed variables & data objects flowing to the next activity
  const passedVariables = useMemo<PassedVariableItem[]>(() => {
    if (edgeData.passedVariables && Array.isArray(edgeData.passedVariables) && edgeData.passedVariables.length > 0) {
      return edgeData.passedVariables
    }

    const items: PassedVariableItem[] = []

    if (srcType.includes('START') || srcType.includes('TRIGGER')) {
      items.push({
        name: 'payload',
        type: 'object',
        value: 'Inbound Request / Trigger JSON',
        description: 'Initiating event payload & caller context',
      })
      items.push({
        name: 'triggered_by',
        type: 'string',
        value: 'System / Operator',
        description: 'Triggering user principal or webhook agent',
      })
      items.push({
        name: 'start_time',
        type: 'datetime',
        value: new Date().toISOString().slice(0, 19) + 'Z',
        description: 'Workflow execution start timestamp',
      })
    } else if (srcType.includes('DOC') || srcType.includes('EDI') || srcType.includes('PARSER')) {
      items.push({
        name: 'claims_payload',
        type: 'object',
        value: 'EDI 837D Parsed Schema',
        description: 'Extracted structured claims data model',
      })
      items.push({
        name: 'confidence_score',
        type: 'number',
        value: '0.942',
        description: 'Document extraction confidence threshold',
      })
      items.push({
        name: 'variables.amount_usd',
        type: 'number',
        value: '2500.00',
        description: 'Parsed financial claim amount in USD',
      })
    } else if (srcType.includes('DECISION') || srcType.includes('CONDITION') || srcType.includes('IF_ELSE')) {
      items.push({
        name: 'branch_condition',
        type: 'string',
        value: edgeData.condition || 'variables.amount_usd <= 2500',
        description: 'Evaluated boolean branch condition',
      })
      items.push({
        name: 'evaluation_result',
        type: 'boolean',
        value: String(connectorType === 'CONDITIONAL_TRUE' || !connectorType.includes('FALSE')),
        description: 'Boolean routing predicate',
      })
      items.push({
        name: 'variables.amount_usd',
        type: 'number',
        value: '2500.00',
        description: 'Evaluated comparison variable in scope',
      })
    } else if (srcType.includes('AGENT') || srcType.includes('AI')) {
      items.push({
        name: 'agent_decision',
        type: 'object',
        value: '{"action":"APPROVE","confidence":0.96}',
        description: 'Autonomous LangGraph agent decision record',
      })
      items.push({
        name: 'reasoning_trace',
        type: 'string',
        value: 'Rule 4.2 auto-adjudication satisfied',
        description: 'Model reasoning chain tokens',
      })
    } else if (srcType.includes('APPROVAL') || srcType.includes('HUMAN')) {
      items.push({
        name: 'approval_status',
        type: 'string',
        value: 'APPROVED',
        description: 'Adjudicator SoD review sign-off',
      })
      items.push({
        name: 'reviewed_by',
        type: 'string',
        value: 'lead.adjudicator@citibank.com',
        description: 'Authenticated reviewer identity',
      })
    } else if (srcType.includes('MESSAGE') || srcType.includes('DIALOG')) {
      items.push({
        name: (edgeData.output_variable as string) || 'message_box_result',
        type: 'string',
        value: 'OK',
        description: 'User response selection from dialog modal',
      })
    } else if (srcType.includes('HTTP') || srcType.includes('REST') || srcType.includes('SOAP')) {
      items.push({
        name: 'response_data',
        type: 'object',
        value: '{"status":"success","code":200}',
        description: 'Inbound HTTP payload response body',
      })
      items.push({
        name: 'http_status',
        type: 'number',
        value: '200',
        description: 'HTTP response status code',
      })
    } else {
      items.push({
        name: 'workflow_context',
        type: 'object',
        value: 'Scope Variables & State',
        description: 'Shared workflow context variables passed downstream',
      })
      items.push({
        name: 'step_id',
        type: 'string',
        value: source,
        description: 'Source activity execution trace ID',
      })
    }

    return items
  }, [srcType, edgeData.passedVariables, edgeData.condition, edgeData.output_variable, connectorType, source])

  // Comments state
  const comments = useMemo<FlowComment[]>(() => {
    if (Array.isArray(edgeData.comments)) return edgeData.comments
    return []
  }, [edgeData.comments])

  const selectConnector = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    window.dispatchEvent(
      new CustomEvent('architectiq:select_component', {
        detail: {
          id,
          type: 'CONNECTOR',
          label: displayLabel,
          config: {
            ...edgeData,
            label: displayLabel,
            connectorType,
            executionMode,
            syncMode: executionMode,
            passedVariables,
            comments,
            commentsCount: comments.length,
            source,
            target,
            sourceHandle: sourceHandleId || (edgeData as any)?.sourceHandle || 'handle-right',
            targetHandle: targetHandleId || (edgeData as any)?.targetHandle || 'handle-left',
          },
        },
      })
    )
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    window.dispatchEvent(
      new CustomEvent('architectiq:open_edge_context_menu', {
        detail: {
          edgeId: id,
          x: e.clientX,
          y: e.clientY,
        },
      })
    )
  }

  const rawLabel = edgeData.label && typeof edgeData.label === 'string' ? edgeData.label.trim() : ''
  const isDefaultLabel =
    !rawLabel ||
    rawLabel === 'One Directional' ||
    rawLabel === 'Direct Flow' ||
    rawLabel === 'Sequence'

  const hasCustomLabel =
    !isDefaultLabel &&
    rawLabel !== 'True' &&
    rawLabel !== 'False'

  const hasCondition = Boolean(edgeData.condition && edgeData.condition.trim())
  const hasComments = comments.length > 0
  const isSpecialFlow = Boolean(conditionInfo)
  const isAsync = executionMode === 'ASYNC'

  // Only show label for special flow branches (True/False/Switch), custom labels, explicit conditions, comments, or ASYNC transitions.
  // Standard sequential synchronous edges stay clean without cluttering SYNC badges.
  const shouldShowLabel = isSpecialFlow || hasCustomLabel || hasCondition || hasComments || isAsync

  const renderBadgeContent = () => {
    const bracketMatch = displayLabel.match(/^(.*?)(\[.+\])$/)
    if (bracketMatch) {
      const prefix = bracketMatch[1].trim()
      const conditionPart = bracketMatch[2]

      // In constrained space (<110px available or badge width < 90px), show compact condition tag
      const isTightSpace = maxBadgeWidth < 90 || availableSpan < 110
      const displayCondition = isTightSpace ? '[cond]' : conditionPart

      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {EffectiveIcon && <EffectiveIcon size={10} style={{ flexShrink: 0 }} />}
          {prefix && <span style={{ fontWeight: 700, fontSize: '0.62rem' }}>{prefix}</span>}
          <code
            title={conditionPart}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.58rem',
              background: 'color-mix(in srgb, currentColor 10%, transparent)',
              padding: '1px 4px',
              borderRadius: 3,
              maxWidth: isTightSpace ? 55 : 150,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              display: 'inline-block',
              verticalAlign: 'middle',
              letterSpacing: '-0.2px',
            }}
          >
            {displayCondition}
          </code>
        </span>
      )
    }

    if (hasCustomLabel || hasCondition || isSpecialFlow) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {EffectiveIcon && <EffectiveIcon size={10} style={{ flexShrink: 0 }} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {displayLabel}
          </span>
        </span>
      )
    }

    if (isAsync) {
      return <span>ASYNC</span>
    }

    return null
  }

  const [isHovered, setIsHovered] = useState(false)
  const hoverTimeoutRef = useRef<any>(null)

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current)
      hoverTimeoutRef.current = null
    }
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHovered(false)
    }, 120)
  }

  // Dynamically compute informative tooltip explaining on what condition flow moves to the next step
  const conditionTooltip = useMemo(() => {
    let branchHeading = 'Transition Flow'
    let conditionRule = 'Direct sequential transition'
    let fullDescription = ''

    if (conditionInfo) {
      if (conditionInfo.type === 'decision_true') {
        const condExpr = decisionConditionExpr || edgeData.condition || 'true'
        branchHeading = 'Decision Branch: TRUE (Connector 1)'
        conditionRule = `Condition Expression: ${condExpr}`
        fullDescription = `Routes to next step '${targetLabel}' when '${condExpr}' evaluates to TRUE.`
      } else if (conditionInfo.type === 'decision_false') {
        const condExpr = decisionConditionExpr || edgeData.condition
        branchHeading = 'Decision Branch: FALSE / ELSE (Connector 2)'
        conditionRule = condExpr
          ? `Condition: NOT (${condExpr}) [Else]`
          : 'Condition: Else / False Branch'
        fullDescription = `Routes to next step '${targetLabel}' when decision condition is FALSE (Else fallback).`
      } else if (conditionInfo.type === 'switch_case') {
        branchHeading = `Switch Branch: ${conditionInfo.label}`
        conditionRule = `Condition: ${conditionInfo.label}`
        fullDescription = `Routes to next step '${targetLabel}' when selector expression matches this case value.`
      } else if (conditionInfo.type === 'switch_default') {
        branchHeading = 'Switch Branch: DEFAULT [Fallback]'
        conditionRule = 'Condition: Fallthrough default when no other cases match'
        fullDescription = `Routes to next step '${targetLabel}' when none of the defined cases match.`
      } else if (conditionInfo.type === 'parallel_join') {
        branchHeading = `Parallel Join Synchronizer`
        conditionRule = `Join Policy: ${(edgeData.joinPolicy as string) || (srcConfig.joinPolicy as string) || 'ALL'}`
        fullDescription = `Synchronizes concurrent branches before advancing to next step '${targetLabel}'.`
      } else if (conditionInfo.type === 'parallel_fork') {
        branchHeading = `Parallel Split Fork`
        conditionRule = `Concurrency Mode: ${executionMode}`
        fullDescription = `Forks into parallel branch to execute '${targetLabel}' concurrently.`
      } else {
        branchHeading = `Condition: ${conditionInfo.label}`
        conditionRule = conditionInfo.label
        fullDescription = `Routes to next step '${targetLabel}' on matching condition.`
      }
    } else if (edgeData.condition && String(edgeData.condition).trim()) {
      branchHeading = 'Conditional Transition'
      conditionRule = `Condition Expression: ${edgeData.condition.trim()}`
      fullDescription = `Routes to next step '${targetLabel}' when '${edgeData.condition.trim()}' evaluates to TRUE.`
    } else {
      branchHeading = `${sourceLabel} → ${targetLabel}`
      conditionRule = 'Sequential Direct Flow (Unconditional)'
      fullDescription = `Advances to next step '${targetLabel}' upon successful completion of '${sourceLabel}'.`
    }

    const nativeTitle = `${branchHeading}\n${conditionRule}\n${fullDescription}\n───────────────────────────────\nFrom: ${sourceLabel}\nNext Step: ${targetLabel}\nSynchronicity: ${executionMode}`

    return {
      branchHeading,
      conditionRule,
      fullDescription,
      nativeTitle,
    }
  }, [
    conditionInfo,
    decisionConditionExpr,
    edgeData.condition,
    edgeData.joinPolicy,
    srcConfig.joinPolicy,
    sourceLabel,
    targetLabel,
    executionMode,
  ])

  return (
    <>
      {/* 1. Underlying Base Edge Path */}
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: strokeColor,
          strokeWidth: selected ? 3 : isHovered ? 2.8 : strokeWidth,
          strokeDasharray: config.strokeDasharray,
          filter: selected || isHovered ? `drop-shadow(0 0 5px ${strokeColor}99)` : undefined,
          transition: 'stroke 0.2s, stroke-width 0.2s, filter 0.2s',
        }}
      />

      {/* 1.5 Animated Debug Sparkle / Traveling Particle along Connector Path */}
      {Boolean(edgeData.isSparkling || edgeData.isCurrentTransition) && (
        <g className="debug-connector-sparkle-group" data-testid={`sparkle-${id}`} style={{ pointerEvents: 'none' }}>
          {/* Glowing pulse trail along edge */}
          <path
            d={edgePath}
            fill="none"
            stroke="var(--accent, #BA9731)"
            strokeWidth={3}
            strokeLinecap="round"
            style={{
              filter: 'drop-shadow(0 0 8px var(--accent, #BA9731))',
              opacity: 0.85,
            }}
          />
          {/* Traveling primary sparkle particle */}
          <circle r={5} fill="var(--accent, #BA9731)" style={{ filter: 'drop-shadow(0 0 6px #ffffff)' }}>
            <animateMotion
              dur="0.8s"
              repeatCount="indefinite"
              path={edgePath}
              rotate="auto"
            />
          </circle>
          {/* Traveling secondary white glow particle */}
          <circle r={2.5} fill="#ffffff" opacity={0.95}>
            <animateMotion
              dur="0.8s"
              begin="0.08s"
              repeatCount="indefinite"
              path={edgePath}
              rotate="auto"
            />
          </circle>
        </g>
      )}

      {/* 2. Hit-Area for effortless selection and hover detection */}
      <path
        d={edgePath}
        strokeWidth={24}
        stroke="transparent"
        fill="none"
        style={{ cursor: 'pointer' }}
        onClick={selectConnector}
        onContextMenu={handleContextMenu}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <title>{conditionTooltip.nativeTitle}</title>
      </path>

      {/* 3. Edge Label Renderer: Clean resting label showing flow conditions directly */}
      <EdgeLabelRenderer>
        {shouldShowLabel && (
          <div
            data-testid={`connector-badge-${id}`}
            onClick={selectConnector}
            onContextMenu={handleContextMenu}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            title={conditionTooltip.nativeTitle}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              padding: '1.5px 6px',
              borderRadius: 4,
              background: 'color-mix(in srgb, var(--card, #fff) 96%, transparent)',
              border: `1.5px solid ${selected || isHovered ? (strokeColor || 'var(--accent, #BA9731)') : strokeColor}`,
              boxShadow: selected || isHovered ? `0 0 8px ${strokeColor}66` : '0 1px 3px rgba(0,0,0,0.12)',
              fontSize: '0.60rem',
              fontWeight: 600,
              color: strokeColor,
              cursor: 'pointer',
              zIndex: isHovered ? 50 : 10,
              maxWidth: maxBadgeWidth,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            {renderBadgeContent()}
            {hasComments && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 2,
                  color: 'var(--accent, #BA9731)',
                  fontSize: '0.56rem',
                  fontWeight: 800,
                }}
              >
                <MessageSquare size={9} />
                <span>{comments.length}</span>
              </span>
            )}
          </div>
        )}

        {/* 4. Rich Floating Condition Tooltip Card when hovering over condition or connector */}
        {isHovered && (
          <div
            data-testid={`connector-hover-tooltip-${id}`}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -100%) translate(${labelX}px, ${labelY - 14}px)`,
              pointerEvents: 'none',
              background: 'rgba(23, 23, 23, 0.96)',
              color: '#ffffff',
              border: `1.5px solid ${strokeColor}`,
              borderRadius: 8,
              padding: '8px 12px',
              boxShadow: `0 6px 24px rgba(0,0,0,0.5), 0 0 12px ${strokeColor}44`,
              fontSize: '0.68rem',
              lineHeight: 1.45,
              zIndex: 1000,
              minWidth: 240,
              maxWidth: 380,
              backdropFilter: 'blur(10px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 800, color: strokeColor, fontSize: '0.70rem' }}>
                {EffectiveIcon && <EffectiveIcon size={13} style={{ flexShrink: 0 }} />}
                <span>{conditionTooltip.branchHeading}</span>
              </div>
              <span style={{ fontSize: '0.56rem', padding: '1px 5px', borderRadius: 3, background: 'rgba(255,255,255,0.12)', color: '#93c5fd', fontWeight: 700 }}>
                {executionMode}
              </span>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.07)',
                padding: '4px 8px',
                borderRadius: 4,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.64rem',
                color: '#f3f4f6',
                borderLeft: `2.5px solid ${strokeColor}`,
                wordBreak: 'break-word',
              }}
            >
              {conditionTooltip.conditionRule}
            </div>

            <div style={{ fontSize: '0.62rem', color: '#d1d5db' }}>
              {conditionTooltip.fullDescription}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderTop: '1px solid rgba(255,255,255,0.12)',
                paddingTop: 4,
                marginTop: 2,
                fontSize: '0.60rem',
                color: '#9ca3af',
              }}
            >
              <span>From: <strong style={{ color: '#e5e7eb' }}>{sourceLabel}</strong></span>
              <span>Next Step: <strong style={{ color: '#38bdf8' }}>{targetLabel}</strong></span>
            </div>
          </div>
        )}
      </EdgeLabelRenderer>
    </>
  )
}
