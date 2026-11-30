import React, { useMemo, useState, useEffect, useCallback } from 'react'
import { Handle, Position, NodeToolbar, useEdges, useNodes, NodeResizer } from '@xyflow/react'
import type { NodeProps } from '@xyflow/react'
import {
  Terminal,
  Play,
  GitBranch,
  Bot,
  ShieldCheck,
  FileText,
  Network,
  Clock,
  Layers3,
  Repeat,
  AlertTriangle,
  Database,
  Cpu,
  Split,
  UserCheck,
  SlidersHorizontal,
  MessageSquare,
  Link2,
  Copy,
  Trash2,
  LayoutGrid,
  Variable,
  Folder,
  FolderPlus,
  FolderMinus,
  FileSpreadsheet,
  Table,
  MousePointer,
  Keyboard,
  Camera,
  GitFork,
  Layers,
  ChevronsDown,
  ChevronsUp,
  Maximize2,
  ExternalLink,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import { isScopeCapableActivity, getScopeCapability, getPrimaryScopeSection, getScopeSections } from '../designer-framework/UniversalScopeContract'

export type ExecutionStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SUSPENDED' | 'SKIPPED'
export type DisplayMode = 'compact' | 'standard' | 'expanded'
export type CommentVisibilityMode = 'ALL' | 'INDICATORS' | 'UNRESOLVED' | 'HIDDEN'

export interface FlowComment {
  id: string
  author: string
  timestamp: string
  text: string
  resolved?: boolean
}

export interface SemanticNodeData {
  label: string
  nodeType: string
  config?: Record<string, unknown>
  executionStatus?: ExecutionStatus
  hasBreakpoint?: boolean
  description?: string
  isExpanded?: boolean
  displayMode?: DisplayMode
  comment?: string
  comments?: FlowComment[]
  [key: string]: unknown
}

export function useCanvasDisplayMode(): [DisplayMode, (mode: DisplayMode) => void] {
  const [mode, setMode] = useState<DisplayMode>(() => {
    try {
      return (localStorage.getItem('architectiq:canvas_display_mode') as DisplayMode) || 'compact'
    } catch {
      return 'compact'
    }
  })

  useEffect(() => {
    const handler = (e: any) => {
      if (e.detail?.mode) setMode(e.detail.mode)
    }
    window.addEventListener('architectiq:set_display_mode', handler)
    return () => window.removeEventListener('architectiq:set_display_mode', handler)
  }, [])

  const updateMode = useCallback((newMode: DisplayMode) => {
    setMode(newMode)
    try {
      localStorage.setItem('architectiq:canvas_display_mode', newMode)
    } catch {}
    window.dispatchEvent(new CustomEvent('architectiq:set_display_mode', { detail: { mode: newMode } }))
  }, [])

  return [mode, updateMode]
}

export function useCommentVisibilityMode(): [CommentVisibilityMode, (mode: CommentVisibilityMode) => void] {
  const [mode, setMode] = useState<CommentVisibilityMode>(() => {
    try {
      return (localStorage.getItem('architectiq:canvas_comment_visibility') as CommentVisibilityMode) || 'INDICATORS'
    } catch {
      return 'INDICATORS'
    }
  })

  useEffect(() => {
    const handler = (e: any) => {
      if (e.detail?.mode) setMode(e.detail.mode)
    }
    window.addEventListener('architectiq:set_comment_visibility', handler)
    return () => window.removeEventListener('architectiq:set_comment_visibility', handler)
  }, [])

  const updateMode = useCallback((newMode: CommentVisibilityMode) => {
    setMode(newMode)
    try {
      localStorage.setItem('architectiq:canvas_comment_visibility', newMode)
    } catch {}
    window.dispatchEvent(new CustomEvent('architectiq:set_comment_visibility', { detail: { mode: newMode } }))
  }, [])

  return [mode, updateMode]
}

const getStatusColor = (status?: ExecutionStatus) => {
  switch (status) {
    case 'COMPLETED':
      return 'var(--status-success, #10b981)'
    case 'RUNNING':
      return 'var(--status-info, #3b82f6)'
    case 'SUSPENDED':
      return 'var(--status-warning, #f59e0b)'
    case 'FAILED':
      return 'var(--status-danger, #ef4444)'
    default:
      return null
  }
}

// 8-Point Native Handle Connector Subcomponent
export const MultiAnchorHandles: React.FC<{
  nodeId?: string
  isHovered?: boolean
  isSelected?: boolean
  sourceOnly?: boolean
  targetOnly?: boolean
  accentColor?: string
  categoryTag?: string
  nodeType?: string
}> = ({
  nodeId,
  isHovered,
  isSelected: _isSelected,
  sourceOnly = false,
  targetOnly = false,
  accentColor = 'var(--accent, #BA9731)',
  categoryTag,
  nodeType,
}) => {
  const edges = useEdges()

  // Track global connector function & drag-connecting state from canvas
  const [isConnectionDragging, setIsConnectionDragging] = useState(false)
  const [isConnectorModeActive, setIsConnectorModeActive] = useState(false)

  useEffect(() => {
    const handleDragStart = () => setIsConnectionDragging(true)
    const handleDragEnd = () => setIsConnectionDragging(false)
    const handleSetConnectorMode = (e: any) => {
      if (e.detail?.active !== undefined) {
        setIsConnectorModeActive(Boolean(e.detail.active))
      }
    }
    window.addEventListener('architectiq:connection_drag_start', handleDragStart)
    window.addEventListener('architectiq:connection_drag_end', handleDragEnd)
    window.addEventListener('architectiq:set_connector_mode', handleSetConnectorMode)
    return () => {
      window.removeEventListener('architectiq:connection_drag_start', handleDragStart)
      window.removeEventListener('architectiq:connection_drag_end', handleDragEnd)
      window.removeEventListener('architectiq:set_connector_mode', handleSetConnectorMode)
    }
  }, [])

  // Find all handles on this node that currently have an attached edge
  const connectedHandleIds = useMemo(() => {
    const set = new Set<string>()
    if (!nodeId || !edges || edges.length === 0) return set

    edges.forEach((edge) => {
      if (edge.source === nodeId) {
        if (edge.sourceHandle) {
          set.add(edge.sourceHandle)
          if (edge.sourceHandle === 'true') set.add('handle-right')
          if (edge.sourceHandle === 'handle-right') set.add('true')
          if (edge.sourceHandle === 'false') set.add('handle-bottom')
          if (edge.sourceHandle === 'handle-bottom') set.add('false')
          if (edge.sourceHandle === 'default') set.add('handle-bottom')
        } else {
          set.add('handle-right')
          set.add('true')
        }
      }
      if (edge.target === nodeId) {
        if (edge.targetHandle) {
          set.add(edge.targetHandle)
          if (edge.targetHandle === 'in') set.add('handle-left')
          if (edge.targetHandle === 'handle-left') set.add('in')
        } else {
          set.add('handle-left')
          set.add('in')
        }
      }
    })
    return set
  }, [edges, nodeId])

  // Is connector function active?
  // Only reveal all connection points on hover, connection dragging on canvas, or when explicitly in connector tool mode.
  const isUsingConnectorFunction = Boolean(
    isHovered || isConnectionDragging || isConnectorModeActive
  )

  const isDecision =
    categoryTag === 'DECISION' ||
    String(nodeType || '').toUpperCase().includes('DECISION') ||
    String(nodeType || '').toUpperCase().includes('IF_ELSE')

  const isSwitch =
    categoryTag === 'SWITCH' ||
    String(nodeType || '').toUpperCase().includes('SWITCH')

  // Canonical Directional Anchors
  const anchors = useMemo(() => {
    if (isDecision) {
      return [
        {
          id: 'handle-left',
          name: 'In',
          position: Position.Left,
          type: 'target' as const,
          posStyle: { top: '50%', left: 0, transform: 'translate(-50%, -50%)' },
          customColor: '#06b6d4',
          badgeLabel: '',
        },
        {
          id: 'handle-top',
          name: 'In (Top)',
          position: Position.Top,
          type: 'target' as const,
          posStyle: { top: 0, left: '50%', transform: 'translate(-50%, -50%)' },
          customColor: '#06b6d4',
          badgeLabel: '',
        },
        {
          id: 'true',
          name: 'True (Connector 1)',
          position: Position.Right,
          type: 'source' as const,
          posStyle: { top: '50%', right: 0, transform: 'translate(50%, -50%)' },
          customColor: '#10b981',
          badgeLabel: 'True',
          badgeStyle: {
            left: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            background: '#10b981',
            color: '#fff',
          },
        },
        {
          id: 'false',
          name: 'False (Connector 2)',
          position: Position.Bottom,
          type: 'source' as const,
          posStyle: { bottom: 0, left: '50%', transform: 'translate(-50%, 50%)' },
          customColor: '#ef4444',
          badgeLabel: 'False',
          badgeStyle: {
            top: 1,
            left: 16,
            background: '#ef4444',
            color: '#fff',
          },
        },
      ]
    }

    if (isSwitch) {
      return [
        {
          id: 'handle-left',
          name: 'In',
          position: Position.Left,
          type: 'target' as const,
          posStyle: { top: '50%', left: 0, transform: 'translate(-50%, -50%)' },
          customColor: '#06b6d4',
          badgeLabel: '',
        },
        {
          id: 'case_1',
          name: 'Case 1 Branch',
          position: Position.Right,
          type: 'source' as const,
          posStyle: { top: '35%', right: 0, transform: 'translate(50%, -50%)' },
          customColor: '#3b82f6',
          badgeLabel: 'Case 1',
          badgeStyle: {
            left: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            background: '#3b82f6',
            color: '#fff',
          },
        },
        {
          id: 'case_2',
          name: 'Case 2 Branch',
          position: Position.Right,
          type: 'source' as const,
          posStyle: { top: '75%', right: 0, transform: 'translate(50%, -50%)' },
          customColor: '#14b8a6',
          badgeLabel: 'Case 2',
          badgeStyle: {
            left: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            background: '#14b8a6',
            color: '#fff',
          },
        },
        {
          id: 'default',
          name: 'Default Fallback Branch',
          position: Position.Bottom,
          type: 'source' as const,
          posStyle: { bottom: 0, left: '50%', transform: 'translate(-50%, 50%)' },
          customColor: '#a855f7',
          badgeLabel: 'Default',
          badgeStyle: {
            top: 2,
            left: 14,
            background: '#a855f7',
            color: '#fff',
          },
        },
      ]
    }

    const list: Array<{
      id: string
      name: string
      position: Position
      type: 'source' | 'target'
      posStyle: React.CSSProperties
      customColor?: string
      badgeLabel?: string
      badgeStyle?: React.CSSProperties
    }> = [
      {
        id: 'handle-top',
        name: 'Top',
        position: Position.Top,
        type: (sourceOnly ? 'source' : 'target') as 'source' | 'target',
        posStyle: { top: 0, left: '50%', transform: 'translate(-50%, -50%)' },
      },
      {
        id: 'handle-top-left',
        name: 'Top-Left (In 1)',
        position: Position.Top,
        type: (sourceOnly ? 'source' : 'target') as 'source' | 'target',
        posStyle: { top: 0, left: '25%', transform: 'translate(-50%, -50%)' },
      },
      {
        id: 'handle-top-right',
        name: 'Top-Right (In 2)',
        position: Position.Top,
        type: (sourceOnly ? 'source' : 'target') as 'source' | 'target',
        posStyle: { top: 0, left: '75%', transform: 'translate(-50%, -50%)' },
      },
      {
        id: 'handle-right',
        name: 'Right',
        position: Position.Right,
        type: (targetOnly ? 'target' : 'source') as 'source' | 'target',
        posStyle: { top: '50%', right: 0, transform: 'translate(50%, -50%)' },
      },
      {
        id: 'handle-right-top',
        name: 'Right-Top (Out 1)',
        position: Position.Right,
        type: (targetOnly ? 'target' : 'source') as 'source' | 'target',
        posStyle: { top: '25%', right: 0, transform: 'translate(50%, -50%)' },
      },
      {
        id: 'handle-right-bottom',
        name: 'Right-Bottom (Out 2)',
        position: Position.Right,
        type: (targetOnly ? 'target' : 'source') as 'source' | 'target',
        posStyle: { top: '75%', right: 0, transform: 'translate(50%, -50%)' },
      },
      {
        id: 'handle-bottom',
        name: 'Bottom',
        position: Position.Bottom,
        type: (targetOnly ? 'target' : 'source') as 'source' | 'target',
        posStyle: { bottom: 0, left: '50%', transform: 'translate(-50%, 50%)' },
      },
      {
        id: 'handle-bottom-left',
        name: 'Bottom-Left (Out 1)',
        position: Position.Bottom,
        type: (targetOnly ? 'target' : 'source') as 'source' | 'target',
        posStyle: { bottom: 0, left: '25%', transform: 'translate(-50%, 50%)' },
      },
      {
        id: 'handle-bottom-right',
        name: 'Bottom-Right (Out 2)',
        position: Position.Bottom,
        type: (targetOnly ? 'target' : 'source') as 'source' | 'target',
        posStyle: { bottom: 0, left: '75%', transform: 'translate(-50%, 50%)' },
      },
      {
        id: 'handle-left',
        name: 'Left',
        position: Position.Left,
        type: (sourceOnly ? 'source' : 'target') as 'source' | 'target',
        posStyle: { top: '50%', left: 0, transform: 'translate(-50%, -50%)' },
      },
      {
        id: 'handle-left-top',
        name: 'Left-Top (In 1)',
        position: Position.Left,
        type: (sourceOnly ? 'source' : 'target') as 'source' | 'target',
        posStyle: { top: '25%', left: 0, transform: 'translate(-50%, -50%)' },
      },
      {
        id: 'handle-left-bottom',
        name: 'Left-Bottom (In 2)',
        position: Position.Left,
        type: (sourceOnly ? 'source' : 'target') as 'source' | 'target',
        posStyle: { top: '75%', left: 0, transform: 'translate(-50%, -50%)' },
      },
    ]

    // Backwards compatibility: if a legacy edge was connected to a corner handle, preserve it
    const cornerHandles = [
      { id: 'handle-top-right', name: 'Top-Right', position: Position.Right, posStyle: { top: '14%', right: '14%', transform: 'translate(50%, -50%)' } },
      { id: 'handle-bottom-right', name: 'Bottom-Right', position: Position.Right, posStyle: { bottom: '14%', right: '14%', transform: 'translate(50%, 50%)' } },
      { id: 'handle-bottom-left', name: 'Bottom-Left', position: Position.Left, posStyle: { bottom: '14%', left: '14%', transform: 'translate(-50%, 50%)' } },
      { id: 'handle-top-left', name: 'Top-Left', position: Position.Left, posStyle: { top: '14%', left: '14%', transform: 'translate(-50%, -50%)' } },
    ]
    cornerHandles.forEach((ch) => {
      if (connectedHandleIds.has(ch.id)) {
        list.push({
          ...ch,
          type: (targetOnly ? 'target' : 'source') as 'source' | 'target',
        })
      }
    })

    return list
  }, [sourceOnly, targetOnly, connectedHandleIds, isDecision, isSwitch])

  return (
    <>
      {anchors.map((anchor) => {
        const isConsumed = connectedHandleIds.has(anchor.id)
        let isVisible = false

        if (isUsingConnectorFunction || isDecision || isSwitch) {
          isVisible = true
        } else {
          isVisible = isConsumed
        }

        const handleStyle: React.CSSProperties = {
          width: 14,
          height: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          border: 'none',
          zIndex: 35,
          cursor: isVisible ? 'crosshair' : 'default',
          pointerEvents: isVisible ? 'all' : 'none',
          opacity: isVisible ? 1 : 0,
          transition: 'opacity 0.15s ease-in-out',
          ...anchor.posStyle,
        }

        const handleDotColor = anchor.customColor || (anchor.type === 'source' ? accentColor : '#06b6d4')

        const dotStyle: React.CSSProperties = {
          width: isConsumed ? 8 : 7,
          height: isConsumed ? 8 : 7,
          borderRadius: '50%',
          background: handleDotColor,
          border: isConsumed ? '2px solid var(--card, #fff)' : '1.5px solid var(--card, #fff)',
          boxShadow: isConsumed
            ? `0 0 0 2px ${handleDotColor}88, 0 0 8px ${handleDotColor}`
            : isVisible
            ? `0 0 6px ${handleDotColor}`
            : 'none',
          opacity: isVisible ? 1 : 0,
          transition: 'all 0.15s ease-in-out',
          pointerEvents: 'none',
        }

        return (
          <Handle
            key={anchor.id}
            id={anchor.id}
            type={anchor.type}
            position={anchor.position}
            isConnectable={true}
            data-testid={`handle-${nodeId || 'node'}-${anchor.id}`}
            data-handle-consumed={isConsumed ? 'true' : 'false'}
            data-handle-visible={isVisible ? 'true' : 'false'}
            title={
              isConsumed
                ? `${anchor.name} Anchor: Connected (Click & drag to reconnect or route)`
                : isVisible
                ? `${anchor.name} Anchor: Available (Click & drag to connect or move here)`
                : undefined
            }
            style={handleStyle}
          >
            <div style={dotStyle} />
            {anchor.badgeLabel && (
              <span
                data-testid={`handle-badge-${nodeId}-${anchor.id}`}
                style={{
                  position: 'absolute',
                  fontSize: '8.5px',
                  fontWeight: 800,
                  padding: '1px 4.5px',
                  borderRadius: 3.5,
                  letterSpacing: '0.02em',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.22)',
                  pointerEvents: 'none',
                  zIndex: 40,
                  whiteSpace: 'nowrap',
                  lineHeight: '11px',
                  ...anchor.badgeStyle,
                }}
              >
                {anchor.badgeLabel}
              </span>
            )}
          </Handle>
        )
      })}
    </>
  )
}

// Floating Contextual Toolbar on Node Selection
const NodeSelectionToolbar: React.FC<{
  nodeId: string
  selected?: boolean
  displayMode: DisplayMode
  onToggleDisplayMode: () => void
  onOpenCommentPopover?: () => void
}> = ({ nodeId, selected, displayMode, onToggleDisplayMode, onOpenCommentPopover: _onOpenCommentPopover }) => {
  const allNodes = useNodes()
  const isMultipleSelected = useMemo(() => allNodes.filter((n) => n.selected).length > 1, [allNodes])

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: 'none',
    color: 'var(--foreground, #fff)',
    padding: '4px 6px',
    borderRadius: 4,
    cursor: 'pointer',
    transition: 'background 0.15s',
  }

  return (
    <NodeToolbar
      isVisible={Boolean(selected && !isMultipleSelected)}
      position={Position.Top}
      offset={10}
      style={{ zIndex: 1000 }}
    >
      <div
        data-testid={`floating-toolbar-${nodeId}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          padding: '3px 6px',
          background: 'color-mix(in srgb, var(--card, #1c1917) 96%, transparent)',
          backdropFilter: 'blur(12px)',
          border: '1px solid var(--border, #444)',
          borderRadius: 8,
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
          fontSize: '0.72rem',
        }}
      >
        <button
          type="button"
          data-testid="toolbar-btn-configure"
          title="Configure Properties (Ctrl+E)"
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(
              new CustomEvent('architectiq:designer_command', {
                detail: { command: 'configure', nodeId },
              })
            )
          }}
          style={btnStyle}
        >
          <SlidersHorizontal size={13} color="var(--accent, #BA9731)" />
        </button>

        <button
          type="button"
          data-testid="toolbar-btn-comment"
          title="Add / View Comments (C)"
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(
              new CustomEvent('architectiq:designer_command', {
                detail: { command: 'comment', nodeId },
              })
            )
          }}
          style={btnStyle}
        >
          <MessageSquare size={13} color="#0ea5e9" />
        </button>

        <button
          type="button"
          data-testid="toolbar-btn-connect"
          title="Connect to Activity"
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(
              new CustomEvent('architectiq:designer_command', {
                detail: { command: 'connect', nodeId },
              })
            )
          }}
          style={btnStyle}
        >
          <Link2 size={13} color="#10b981" />
        </button>

        <button
          type="button"
          data-testid="toolbar-btn-duplicate"
          title="Duplicate Activity (Ctrl+D)"
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(
              new CustomEvent('architectiq:designer_command', {
                detail: { command: 'duplicate', nodeId },
              })
            )
          }}
          style={btnStyle}
        >
          <Copy size={13} />
        </button>

        <button
          type="button"
          data-testid="toolbar-btn-test"
          title="Test Activity (Ctrl+T)"
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(
              new CustomEvent('architectiq:designer_command', {
                detail: { command: 'test', nodeId },
              })
            )
          }}
          style={btnStyle}
        >
          <Play size={13} color="#8b5cf6" />
        </button>

        <div style={{ width: 1, height: 14, background: 'var(--border, #444)', margin: '0 2px' }} />

        <button
          type="button"
          data-testid="toolbar-btn-mode"
          title={`Display Mode: ${displayMode.toUpperCase()} (Click to cycle)`}
          onClick={(e) => {
            e.stopPropagation()
            onToggleDisplayMode()
          }}
          style={{ ...btnStyle, fontSize: '0.62rem', fontWeight: 700, gap: 3 }}
        >
          <LayoutGrid size={12} />
          <span>{displayMode === 'compact' ? '60%' : displayMode === 'standard' ? 'STD' : 'EXP'}</span>
        </button>

        <button
          type="button"
          data-testid="toolbar-btn-delete"
          title="Delete Activity (Del)"
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(
              new CustomEvent('architectiq:designer_command', {
                detail: { command: 'delete', nodeId },
              })
            )
          }}
          style={{ ...btnStyle, color: '#ef4444' }}
        >
          <Trash2 size={13} />
        </button>
      </div>
    </NodeToolbar>
  )
}

// Comments Popover Modal
const NodeCommentsPopover: React.FC<{
  nodeId: string
  nodeLabel: string
  comments: FlowComment[]
  isOpen: boolean
  onClose: () => void
  onUpdateComments: (nextComments: FlowComment[]) => void
}> = ({ nodeId, nodeLabel, comments, isOpen, onClose, onUpdateComments }) => {
  const [newText, setNewText] = useState('')

  if (!isOpen) return null

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newText.trim()) return
    const newComment: FlowComment = {
      id: `c-${Date.now()}`,
      author: 'Designer',
      timestamp: new Date().toISOString(),
      text: newText.trim(),
      resolved: false,
    }
    onUpdateComments([...comments, newComment])
    setNewText('')
  }

  const handleToggleResolve = (commentId: string) => {
    const updated = comments.map((c) =>
      c.id === commentId ? { ...c, resolved: !c.resolved } : c
    )
    onUpdateComments(updated)
  }

  const handleDelete = (commentId: string) => {
    const updated = comments.filter((c) => c.id !== commentId)
    onUpdateComments(updated)
  }

  return (
    <div
      data-testid={`comment-popover-${nodeId}`}
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%) translateY(8px)',
        width: 260,
        background: 'var(--card, #1c1917)',
        border: '1px solid var(--border, #444)',
        borderRadius: 8,
        padding: 10,
        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        zIndex: 9999,
        fontSize: '0.72rem',
        color: 'var(--foreground, #fff)',
        textAlign: 'left',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
          borderBottom: '1px solid var(--border, #333)',
          paddingBottom: 4,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
          <MessageSquare size={13} color="#0ea5e9" />
          <span>Comments: {nodeLabel}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--muted-foreground)',
            cursor: 'pointer',
            fontSize: '0.8rem',
          }}
        >
          ✕
        </button>
      </div>

      <div
        style={{
          maxHeight: 160,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          marginBottom: 8,
        }}
      >
        {comments.length === 0 ? (
          <div style={{ color: 'var(--muted-foreground)', fontStyle: 'italic', padding: '6px 0' }}>
            No comments yet. Add a design note below.
          </div>
        ) : (
          comments.map((c) => (
            <div
              key={c.id}
              style={{
                padding: '6px 8px',
                borderRadius: 6,
                background: c.resolved ? 'rgba(16, 185, 129, 0.08)' : 'color-mix(in srgb, var(--card) 80%, #000)',
                border: `1px solid ${c.resolved ? '#10b98144' : 'var(--border, #444)'}`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 3,
                  fontSize: '0.64rem',
                  color: 'var(--muted-foreground)',
                }}
              >
                <span style={{ fontWeight: 700, color: c.resolved ? '#10b981' : '#0ea5e9' }}>{c.author}</span>
                <span>{new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div
                style={{
                  textDecoration: c.resolved ? 'line-through' : 'none',
                  opacity: c.resolved ? 0.7 : 1,
                  marginBottom: 4,
                  wordBreak: 'break-word',
                }}
              >
                {c.text}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.62rem' }}>
                <button
                  type="button"
                  data-testid={`comment-resolve-btn-${c.id}`}
                  onClick={() => handleToggleResolve(c.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: c.resolved ? '#10b981' : 'var(--accent, #BA9731)',
                    cursor: 'pointer',
                    padding: 0,
                    fontWeight: 600,
                  }}
                >
                  {c.resolved ? '✓ Resolved' : 'Mark Resolved'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 4 }}>
        <input
          data-testid="comment-input"
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add a comment or design note..."
          style={{
            flex: 1,
            padding: '4px 6px',
            fontSize: '0.70rem',
            borderRadius: 4,
            border: '1px solid var(--border, #444)',
            background: 'var(--background, #111)',
            color: 'var(--foreground, #fff)',
          }}
        />
        <button
          type="submit"
          data-testid="comment-submit-btn"
          style={{
            padding: '4px 8px',
            fontSize: '0.70rem',
            borderRadius: 4,
            border: 'none',
            background: 'var(--accent, #BA9731)',
            color: '#fff',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Add
        </button>
      </form>
    </div>
  )
}

// Common node chrome wrapper with 3 display modes (Compact, Standard, Expanded)
const NodeContainer: React.FC<{
  nodeId?: string
  nodeLabel: string
  selected?: boolean
  execStatus?: ExecutionStatus
  hasBreakpoint?: boolean
  isCurrentDebugStep?: boolean
  debugStepIndex?: number
  debugTotalSteps?: number
  isSelectedRange?: boolean
  comments?: FlowComment[]
  displayMode?: DisplayMode
  onToggleDisplayMode?: () => void
  onUpdateComments?: (nextComments: FlowComment[]) => void
  sourceOnly?: boolean
  targetOnly?: boolean
  accentColor?: string
  icon: React.ReactNode
  categoryTag?: string
  subtitle?: string
  style?: React.CSSProperties
  compactShape?: 'circle' | 'square'
  children?: React.ReactNode
}> = ({
  nodeId = 'active',
  nodeLabel,
  selected,
  execStatus,
  hasBreakpoint,
  isCurrentDebugStep = false,
  debugStepIndex = 0,
  debugTotalSteps = 0,
  isSelectedRange = false,
  comments = [],
  displayMode: propDisplayMode,
  onToggleDisplayMode,
  onUpdateComments,
  sourceOnly = false,
  targetOnly = false,
  accentColor = 'var(--accent, #BA9731)',
  icon,
  categoryTag,
  subtitle,
  style,
  compactShape = 'square',
  children,
}) => {
  const [globalDisplayMode, setGlobalDisplayMode] = useCanvasDisplayMode()
  const [commentVisibility] = useCommentVisibilityMode()
  const [isHovered, setIsHovered] = useState(false)
  const [commentPopoverOpen, setCommentPopoverOpen] = useState(false)

  const activeDisplayMode = propDisplayMode || globalDisplayMode || 'compact'
  const statusColor = getStatusColor(execStatus)

  // Filter comments based on visibility mode
  const unresolvedComments = comments.filter((c) => !c.resolved)
  const showCommentBadge =
    commentVisibility === 'ALL' ||
    commentVisibility === 'INDICATORS' ||
    (commentVisibility === 'UNRESOLVED' && unresolvedComments.length > 0)

  const handleToggleMode = () => {
    if (onToggleDisplayMode) {
      onToggleDisplayMode()
    } else {
      const next: DisplayMode =
        activeDisplayMode === 'compact' ? 'standard' : activeDisplayMode === 'standard' ? 'expanded' : 'compact'
      setGlobalDisplayMode(next)
    }
  }

  const handleUpdateComments = (updated: FlowComment[]) => {
    if (onUpdateComments) {
      onUpdateComments(updated)
    } else {
      window.dispatchEvent(
        new CustomEvent('architectiq:update_node_data', {
          detail: {
            id: nodeId,
            comments: updated,
            comment: updated.length > 0 ? updated[0].text : '',
          },
        })
      )
    }
  }

  // 1. COMPACT MODE (Default: 60% of original linear dimensions, ~36% area footprint)
  if (activeDisplayMode === 'compact') {
    return (
      <div
        data-testid={`node-card-${nodeId}`}
        data-display-mode="compact"
        onClick={(e) => {
          e.stopPropagation()
          window.dispatchEvent(new CustomEvent('architectiq:select_canvas_node', { detail: { id: nodeId } }))
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          position: 'relative',
          cursor: 'pointer',
          userSelect: 'none',
          ...style,
        }}
      >
        <NodeSelectionToolbar
          nodeId={nodeId}
          selected={selected}
          displayMode={activeDisplayMode}
          onToggleDisplayMode={handleToggleMode}
          onOpenCommentPopover={() => setCommentPopoverOpen(true)}
        />

        {/* Lean Icon Container: Exactly 38px x 38px */}
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: compactShape === 'circle' ? '50%' : 8,
            background: 'var(--card, #1c1917)',
            color: 'var(--foreground, #fff)',
            border: `1.5px solid ${selected ? 'var(--accent, #BA9731)' : statusColor || accentColor}`,
            boxShadow: isSelectedRange ? '0 0 0 2px #38bdf8' : selected
              ? `0 0 0 2px color-mix(in srgb, ${accentColor} 40%, transparent), 0 3px 10px rgba(0, 0, 0, 0.20)`
              : statusColor
              ? `0 0 10px ${statusColor}44`
              : '0 2px 8px rgba(0, 0, 0, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            transition: 'all 0.15s ease-in-out',
          }}
        >
          {/* Comment indicator badge */}
          {showCommentBadge && comments.length > 0 && (
            <span
              title={`${comments.length} comment(s)`}
              data-testid={`node-comment-${nodeId}`}
              onClick={(e) => {
                e.stopPropagation()
                setCommentPopoverOpen((prev) => !prev)
              }}
              style={{
                position: 'absolute',
                top: -5,
                right: -5,
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: unresolvedComments.length > 0 ? '#0ea5e9' : '#10b981',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.50rem',
                fontWeight: 800,
                boxShadow: '0 0 6px rgba(14, 165, 233, 0.6)',
                zIndex: 30,
                cursor: 'pointer',
              }}
            >
              {comments.length}
            </span>
          )}

          {/* Current Debug Step Floating Badge */}
          {isCurrentDebugStep && (
            <div
              data-testid={`debug-current-badge-${nodeId}`}
              style={{
                position: 'absolute',
                top: -24,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'var(--accent, #BA9731)',
                color: '#000',
                fontSize: '0.56rem',
                fontWeight: 900,
                padding: '2px 7px',
                borderRadius: 4,
                whiteSpace: 'nowrap',
                boxShadow: '0 0 12px rgba(186, 151, 49, 0.8)',
                zIndex: 50,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                letterSpacing: '0.04em',
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#000', display: 'inline-block' }} />
              <span>CURRENT (Step {debugStepIndex} / {debugTotalSteps})</span>
            </div>
          )}

          {/* Breakpoint indicator */}
          {hasBreakpoint && (
            <span
              title="Toggle Breakpoint (F9)"
              data-testid={`node-breakpoint-badge-${nodeId}`}
              onClick={(e) => {
                e.stopPropagation()
                window.dispatchEvent(new CustomEvent('architectiq:toggle_breakpoint', { detail: { nodeId } }))
              }}
              style={{
                position: 'absolute',
                top: -4,
                left: -4,
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: '#ef4444',
                border: '1.5px solid var(--card)',
                boxShadow: '0 0 6px #ef4444',
                zIndex: 35,
                cursor: 'pointer',
              }}
            />
          )}
          {isHovered && !hasBreakpoint && (
            <span
              title="Click to set Breakpoint (F9)"
              data-testid={`node-set-breakpoint-${nodeId}`}
              onClick={(e) => {
                e.stopPropagation()
                window.dispatchEvent(new CustomEvent('architectiq:toggle_breakpoint', { detail: { nodeId } }))
              }}
              style={{
                position: 'absolute',
                top: -4,
                left: -4,
                width: 8,
                height: 8,
                borderRadius: '50%',
                border: '1.5px dashed #ef4444',
                background: 'transparent',
                opacity: 0.7,
                zIndex: 35,
                cursor: 'pointer',
              }}
            />
          )}

          {/* Icon element */}
          <div
            style={{
              color: accentColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </div>

          {/* 8-Point Native React Flow Handles */}
          <MultiAnchorHandles
            nodeId={nodeId}
            isHovered={isHovered}
            isSelected={selected}
            sourceOnly={sourceOnly}
            targetOnly={targetOnly}
            accentColor={accentColor}
            categoryTag={categoryTag}
          />
        </div>

        {/* Clean Readable Label Underneath (Width ~104px) */}
        <div
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(new CustomEvent('architectiq:select_canvas_node', { detail: { id: nodeId } }))
          }}
          style={{
            marginTop: categoryTag === 'DECISION' || categoryTag === 'SWITCH' ? 14 : 4,
            textAlign: 'center',
            width: 104,
            maxWidth: 104,
            lineHeight: 1.25,
            pointerEvents: 'auto',
            cursor: 'pointer',
          }}
        >
          <span
            title={nodeLabel}
            style={{
              fontWeight: 600,
              fontSize: '0.66rem',
              color: 'var(--foreground)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {nodeLabel}
          </span>
        </div>

        {/* Sticky Note Callout if mode is ALL */}
        {commentVisibility === 'ALL' && comments.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: -30,
              left: '100%',
              marginLeft: 6,
              width: 130,
              padding: '3px 6px',
              background: '#fef3c7',
              color: '#78350f',
              borderRadius: 4,
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              fontSize: '0.60rem',
              lineHeight: 1.2,
              zIndex: 10,
              border: '1px solid #fde68a',
              pointerEvents: 'none',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            Note: {comments[0].text}
          </div>
        )}

        <NodeCommentsPopover
          nodeId={nodeId}
          nodeLabel={nodeLabel}
          comments={comments}
          isOpen={commentPopoverOpen}
          onClose={() => setCommentPopoverOpen(false)}
          onUpdateComments={handleUpdateComments}
        />
      </div>
    )
  }

  // 2. STANDARD MODE (Horizontal Pill / Capsule)
  if (activeDisplayMode === 'standard') {
    return (
      <div
        data-testid={`node-card-${nodeId}`}
        data-display-mode="standard"
        onClick={(e) => {
          e.stopPropagation()
          window.dispatchEvent(new CustomEvent('architectiq:select_canvas_node', { detail: { id: nodeId } }))
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          background: 'var(--card, #1c1917)',
          color: 'var(--foreground, #fff)',
          border: `1.5px solid ${selected ? 'var(--accent, #BA9731)' : statusColor || 'var(--border, #444)'}`,
          borderLeft: `3.5px solid ${accentColor}`,
          borderRadius: 6,
          boxShadow: selected
            ? `0 0 0 2px color-mix(in srgb, ${accentColor} 35%, transparent), 0 3px 10px rgba(0, 0, 0, 0.15)`
            : '0 2px 8px rgba(0, 0, 0, 0.08)',
          fontSize: '0.74rem',
          position: 'relative',
          padding: '4px 8px',
          minWidth: 115,
          height: 34,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer',
          ...style,
        }}
      >
        <NodeSelectionToolbar
          nodeId={nodeId}
          selected={selected}
          displayMode={activeDisplayMode}
          onToggleDisplayMode={handleToggleMode}
          onOpenCommentPopover={() => setCommentPopoverOpen(true)}
        />

        {showCommentBadge && comments.length > 0 && (
          <span
            title={`${comments.length} comment(s)`}
            data-testid={`node-comment-${nodeId}`}
            onClick={(e) => {
              e.stopPropagation()
              setCommentPopoverOpen((prev) => !prev)
            }}
            style={{
              position: 'absolute',
              top: -6,
              right: -6,
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: unresolvedComments.length > 0 ? '#0ea5e9' : '#10b981',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.52rem',
              fontWeight: 800,
              boxShadow: '0 0 6px rgba(14, 165, 233, 0.6)',
              zIndex: 30,
              cursor: 'pointer',
            }}
          >
            {comments.length}
          </span>
        )}

        <span
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 20,
            height: 20,
            borderRadius: 4,
            background: `color-mix(in srgb, ${accentColor} 18%, transparent)`,
            color: accentColor,
            flexShrink: 0,
          }}
        >
          {icon}
        </span>

        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1, overflow: 'hidden' }}>
          {categoryTag && (
            <span style={{ fontSize: '0.48rem', fontWeight: 800, color: accentColor, letterSpacing: '0.04em' }}>
              {categoryTag}
            </span>
          )}
          <span style={{ fontWeight: 600, fontSize: '0.72rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {nodeLabel}
          </span>
        </div>

        <MultiAnchorHandles
          nodeId={nodeId}
          isHovered={isHovered}
          isSelected={selected}
          sourceOnly={sourceOnly}
          targetOnly={targetOnly}
          accentColor={accentColor}
          categoryTag={categoryTag}
        />

        <NodeCommentsPopover
          nodeId={nodeId}
          nodeLabel={nodeLabel}
          comments={comments}
          isOpen={commentPopoverOpen}
          onClose={() => setCommentPopoverOpen(false)}
          onUpdateComments={handleUpdateComments}
        />
      </div>
    )
  }

  // 3. EXPANDED MODE (Full Card with Metadata)
  return (
    <div
      data-testid={`node-card-${nodeId}`}
      data-display-mode="expanded"
      onClick={(e) => {
        e.stopPropagation()
        window.dispatchEvent(new CustomEvent('architectiq:select_canvas_node', { detail: { id: nodeId } }))
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        background: 'var(--card, #1c1917)',
        color: 'var(--foreground, #fff)',
        border: `1.5px solid ${selected ? 'var(--accent, #BA9731)' : statusColor || 'var(--border, #444)'}`,
        borderTop: `3px solid ${accentColor}`,
        borderRadius: 8,
        boxShadow: selected
          ? `0 0 0 2px color-mix(in srgb, ${accentColor} 35%, transparent), 0 4px 14px rgba(0, 0, 0, 0.20)`
          : '0 3px 10px rgba(0, 0, 0, 0.12)',
        fontSize: '0.74rem',
        position: 'relative',
        padding: '8px 10px',
        minWidth: 160,
        minHeight: 58,
        cursor: 'pointer',
        ...style,
      }}
    >
      <NodeSelectionToolbar
        nodeId={nodeId}
        selected={selected}
        displayMode={activeDisplayMode}
        onToggleDisplayMode={handleToggleMode}
        onOpenCommentPopover={() => setCommentPopoverOpen(true)}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 18,
              height: 18,
              borderRadius: 4,
              background: `color-mix(in srgb, ${accentColor} 18%, transparent)`,
              color: accentColor,
            }}
          >
            {icon}
          </span>
          <span style={{ fontSize: '0.50rem', fontWeight: 800, color: accentColor, textTransform: 'uppercase' }}>
            {categoryTag || 'ACTIVITY'}
          </span>
        </div>
        {execStatus && (
          <span
            style={{
              fontSize: '0.48rem',
              fontWeight: 800,
              padding: '1px 4px',
              borderRadius: 4,
              background: `${statusColor}22`,
              color: statusColor || 'inherit',
            }}
          >
            {execStatus}
          </span>
        )}
      </div>

      <div style={{ fontWeight: 600, fontSize: '0.74rem', marginBottom: 2 }}>{nodeLabel}</div>
      {subtitle && <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>{subtitle}</div>}

      {children}

      <MultiAnchorHandles
        nodeId={nodeId}
        isHovered={isHovered}
        isSelected={selected}
        sourceOnly={sourceOnly}
        targetOnly={targetOnly}
        accentColor={accentColor}
      />

      <NodeCommentsPopover
        nodeId={nodeId}
        nodeLabel={nodeLabel}
        comments={comments}
        isOpen={commentPopoverOpen}
        onClose={() => setCommentPopoverOpen(false)}
        onUpdateComments={handleUpdateComments}
      />
    </div>
  )
}

function parseNodeComments(d: SemanticNodeData): FlowComment[] {
  if (Array.isArray(d.comments) && d.comments.length > 0) return d.comments
  const rawComment = d.comment || (d.config as any)?.comment
  if (rawComment) {
    return [
      {
        id: 'c-init',
        author: 'Designer',
        timestamp: new Date().toISOString(),
        text: String(rawComment),
        resolved: false,
      },
    ]
  }
  return []
}

// 1. Trigger / Start Activity Node: Distinct Start vs Manual Start
export const TriggerNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const label = d.label || 'Start'
  const isManualStart =
    String(d.nodeType || '').toUpperCase().includes('MANUAL') ||
    String(label).toUpperCase().includes('MANUAL')

  const comments = useMemo(() => parseNodeComments(d), [d])

  if (isManualStart) {
    // Manual Start (Operator On-Demand Entry): Amber badge with UserCheck/Hand icon
    return (
      <NodeContainer
        nodeId={id}
        nodeLabel={label}
        selected={selected}
        execStatus={d.executionStatus}
        hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
        comments={comments}
        displayMode={d.displayMode}
        sourceOnly={true}
        accentColor="#f59e0b"
        compactShape="square"
        icon={<UserCheck size={16} />}
        categoryTag="MANUAL START"
        subtitle="On-demand Operator Entry"
      />
    )
  }

  // Canonical Workflow Start: Emerald circular entry trigger
  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={label}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      sourceOnly={true}
      accentColor="#10b981"
      compactShape="circle"
      icon={<Play size={16} />}
      categoryTag="START"
      subtitle="Workflow Entry Point"
    />
  )
}

// 2. Terminal / End Node: Configurable Outcome End Activity (Target Only)
export const EndNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const cfg = (d.config || {}) as Record<string, unknown>
  const outcome = String(cfg.outcome || cfg.completion_outcome || 'SUCCESS').toUpperCase()
  const comments = useMemo(() => parseNodeComments(d), [d])

  const outcomeColor =
    outcome === 'FAILURE' || outcome === 'FAILED'
      ? '#ef4444'
      : outcome === 'CANCELLED'
      ? '#f59e0b'
      : outcome === 'TERMINATED'
      ? '#8b5cf6'
      : '#10b981'

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || 'End'}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      targetOnly={true}
      accentColor={outcomeColor}
      compactShape="square"
      icon={<Terminal size={16} />}
      categoryTag={`END (${outcome})`}
      subtitle={`Terminal Outcome: ${outcome}`}
    />
  )
}

export const TerminalNode: React.FC<NodeProps> = (props) => <EndNode {...props} />

// 3. Parallel Fork Node
export const ParallelForkNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const cfg = (d.config || {}) as Record<string, unknown>
  const branches = Number(cfg.branch_count || 2)
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || 'Parallel Fork'}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#14b8a6"
      icon={<Split size={16} />}
      categoryTag={`FORK (${branches} BR)`}
      subtitle={`Splits into ${branches} concurrent branches`}
    />
  )
}

// 4. Parallel Join Node
export const ParallelJoinNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const cfg = (d.config || {}) as Record<string, unknown>
  const policy = String(cfg.join_policy || 'ALL').toUpperCase()
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || 'Parallel Join'}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#6366f1"
      icon={<GitBranch size={16} style={{ transform: 'rotate(180deg)' }} />}
      categoryTag={`JOIN (${policy})`}
      subtitle={`Synchronizes concurrent branches`}
    />
  )
}

// 5. Decision / Condition Node
export const DecisionNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || 'Decision'}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#f59e0b"
      icon={<GitBranch size={16} />}
      categoryTag="DECISION"
      subtitle="Evaluates branch condition"
    />
  )
}

// 6. Switch / Router Node
export const SwitchNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="var(--accent, #BA9731)"
      icon={<Split size={16} />}
      categoryTag="SWITCH"
      subtitle="Multi-case router"
    />
  )
}

// 7. Loop / Iteration Node
export const LoopNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#3b82f6"
      icon={<Repeat size={16} />}
      categoryTag="LOOP"
      subtitle="Iterates across collection"
    />
  )
}

// 8. AI Agent Node
export const AgentNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#a855f7"
      icon={<Bot size={16} />}
      categoryTag="AI AGENT"
      subtitle="Autonomous reasoning agent"
    />
  )
}

// 9. Human Approval Node
export const ApprovalNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="var(--accent, #BA9731)"
      icon={<ShieldCheck size={16} />}
      categoryTag="APPROVAL"
      subtitle="Human-in-the-loop signoff"
    />
  )
}

// 10. Document Processing Node
export const DocumentNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#06b6d4"
      icon={<FileText size={16} />}
      categoryTag="DOC AI"
      subtitle="Intelligent document parser"
    />
  )
}

// 11. Database Node
export const DatabaseNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#f97316"
      icon={<Database size={16} />}
      categoryTag="DATABASE"
      subtitle="SQL Query & Persistence"
    />
  )
}

// 12. Delay / Timing Node
export const DelayNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#8b5cf6"
      icon={<Clock size={16} />}
      categoryTag="DELAY"
      subtitle="Temporal sleep / wait timer"
    />
  )
}

// 13. Reusable Subflow / Group Node
export const ReuseNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#ec4899"
      icon={<Layers3 size={16} />}
      categoryTag="SUBFLOW"
      subtitle="Nested flow invocation"
    />
  )
}

// 14. Variable Node (Set Variable, Assign Variable, Scope Binding)
export const VariableNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const comments = useMemo(() => parseNodeComments(d), [d])
  const cfg = (d.config || {}) as Record<string, unknown>
  const varName = String(cfg.variable_name || cfg.name || cfg.variable || '')
  const subtitle = varName ? `Assign to: ${varName}` : 'Set workflow variable value'

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || 'Set Variable'}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor="#8b5cf6"
      icon={<Variable size={16} />}
      categoryTag="VARIABLE"
      subtitle={subtitle}
    />
  )
}

// 15. Standard Action Node (Integration, HTTP, MCP, General Activity)
export const ActionNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const nodeType = (d.nodeType || 'ACTION').toUpperCase()
  const labelUpper = (d.label || '').toUpperCase()
  const comments = useMemo(() => parseNodeComments(d), [d])

  const { Icon, color } = useMemo(() => {
    const rawIcon = String(d.icon || (d.config as any)?.icon || '').toLowerCase()
    const catUpper = String(d.category || (d.config as any)?.category || '').toUpperCase()
    const actIdUpper = String(d.activity_id || (d.config as any)?.activity_id || nodeType).toUpperCase()

    // 1. Explicit Icon check
    if (rawIcon === 'folderplus' || rawIcon === 'folder-plus') return { Icon: FolderPlus, color: '#f59e0b' }
    if (rawIcon === 'folderminus' || rawIcon === 'folder-minus') return { Icon: FolderMinus, color: '#ef4444' }
    if (rawIcon === 'folder' || rawIcon === 'folderinput') return { Icon: Folder, color: '#f59e0b' }
    if (rawIcon.includes('spreadsheet') || rawIcon.includes('excel')) return { Icon: FileSpreadsheet, color: '#10b981' }
    if (rawIcon.includes('table')) return { Icon: Table, color: '#14b8a6' }
    if (rawIcon.includes('camera') || rawIcon.includes('screenshot')) return { Icon: Camera, color: '#ec4899' }
    if (rawIcon.includes('keyboard') || rawIcon.includes('type')) return { Icon: Keyboard, color: '#a855f7' }
    if (rawIcon.includes('mouse') || rawIcon.includes('click')) return { Icon: MousePointer, color: '#a855f7' }
    if (rawIcon.includes('database')) return { Icon: Database, color: '#06b6d4' }

    // 2. Folder Operations
    if (
      catUpper.includes('FOLDER') ||
      actIdUpper.includes('FOLDER') ||
      labelUpper.includes('FOLDER') ||
      labelUpper.includes('DIRECTORY')
    ) {
      if (
        labelUpper.includes('CREATE') ||
        actIdUpper.includes('CREATE') ||
        labelUpper.includes('ADD') ||
        labelUpper.includes('NEW')
      ) {
        return { Icon: FolderPlus, color: '#f59e0b' }
      }
      if (
        labelUpper.includes('DELETE') ||
        actIdUpper.includes('DELETE') ||
        labelUpper.includes('REMOVE')
      ) {
        return { Icon: FolderMinus, color: '#ef4444' }
      }
      return { Icon: Folder, color: '#f59e0b' }
    }

    // 3. Excel & Spreadsheet
    if (
      catUpper.includes('EXCEL') ||
      catUpper.includes('SPREADSHEET') ||
      catUpper.includes('OFFICE') ||
      actIdUpper.includes('EXCEL') ||
      actIdUpper.includes('MSO_') ||
      labelUpper.includes('EXCEL') ||
      labelUpper.includes('SPREADSHEET') ||
      labelUpper.includes('WORKBOOK') ||
      labelUpper.includes('SHEET')
    ) {
      return { Icon: FileSpreadsheet, color: '#10b981' }
    }

    // 4. File Operations
    if (
      catUpper.includes('FILE') ||
      actIdUpper.includes('FILE_') ||
      labelUpper.includes('FILE') ||
      labelUpper.includes('TEXT FILE')
    ) {
      return { Icon: FileText, color: '#38bdf8' }
    }

    // 5. DataTables
    if (
      catUpper.includes('DATATABLE') ||
      catUpper.includes('TABLE') ||
      actIdUpper.includes('DATATABLE') ||
      labelUpper.includes('DATA TABLE') ||
      labelUpper.includes('DATATABLE') ||
      labelUpper.includes('TABLE')
    ) {
      return { Icon: Table, color: '#14b8a6' }
    }

    // 6. Database / SQL
    if (
      catUpper.includes('DATABASE') ||
      catUpper.includes('SQL') ||
      actIdUpper.includes('DB_') ||
      actIdUpper.includes('SQL_') ||
      labelUpper.includes('DATABASE') ||
      labelUpper.includes('SQL') ||
      labelUpper.includes('QUERY')
    ) {
      return { Icon: Database, color: '#06b6d4' }
    }

    // 7. UI Automation
    if (labelUpper.includes('SCREENSHOT') || labelUpper.includes('CAPTURE SCREEN')) {
      return { Icon: Camera, color: '#ec4899' }
    }
    if (labelUpper.includes('TYPE') || labelUpper.includes('KEY') || labelUpper.includes('KEYBOARD')) {
      return { Icon: Keyboard, color: '#a855f7' }
    }
    if (catUpper.includes('UI AUTOMATION') || labelUpper.includes('CLICK') || labelUpper.includes('HOVER')) {
      return { Icon: MousePointer, color: '#a855f7' }
    }

    // 8. Variables & Assignment
    if (
      nodeType.includes('VARIABLE') ||
      nodeType.includes('ASSIGN') ||
      labelUpper.includes('VARIABLE') ||
      labelUpper.includes('ASSIGN') ||
      actIdUpper.includes('VARIABLE')
    ) {
      return { Icon: Variable, color: '#8b5cf6' }
    }

    // 9. Message Box & Dialogs
    if (
      nodeType.includes('MESSAGE') ||
      nodeType.includes('DIALOG') ||
      nodeType.includes('POPUP') ||
      labelUpper.includes('MESSAGE') ||
      labelUpper.includes('DIALOG')
    ) {
      return { Icon: MessageSquare, color: '#3b82f6' }
    }

    // 10. HTTP / Network / REST / SOAP / FTP
    if (
      catUpper.includes('NETWORK') ||
      catUpper.includes('FTP') ||
      actIdUpper.includes('HTTP') ||
      actIdUpper.includes('REST') ||
      actIdUpper.includes('SOAP') ||
      actIdUpper.includes('FTP') ||
      actIdUpper.includes('SFTP') ||
      nodeType.includes('HTTP') ||
      nodeType.includes('INTEGRATION') ||
      nodeType.includes('REST') ||
      labelUpper.includes('HTTP') ||
      labelUpper.includes('SFTP') ||
      labelUpper.includes('FTP')
    ) {
      return { Icon: Network, color: '#0ea5e9' }
    }

    // 11. Command / Shell / System
    if (
      catUpper.includes('SYSTEM') ||
      catUpper.includes('TERMINAL') ||
      actIdUpper.includes('SYS_') ||
      actIdUpper.includes('CMD') ||
      actIdUpper.includes('SCRIPT') ||
      labelUpper.includes('COMMAND') ||
      labelUpper.includes('POWERSHELL') ||
      labelUpper.includes('TERMINAL')
    ) {
      return { Icon: Terminal, color: '#22c55e' }
    }

    // 12. Time / Delay / Wait
    if (
      catUpper.includes('TIME') ||
      labelUpper.includes('DELAY') ||
      labelUpper.includes('WAIT') ||
      labelUpper.includes('SLEEP')
    ) {
      return { Icon: Clock, color: '#eab308' }
    }

    // 13. AI / MCP / Tool
    if (
      nodeType.includes('MCP') ||
      nodeType.includes('TOOL') ||
      catUpper.includes('AI') ||
      labelUpper.includes('AGENT')
    ) {
      return { Icon: Cpu, color: '#8b5cf6' }
    }

    // 14. Error Handling
    if (
      nodeType.includes('TRY') ||
      nodeType.includes('CATCH') ||
      nodeType.includes('FAULT') ||
      labelUpper.includes('TRY')
    ) {
      return { Icon: AlertTriangle, color: '#f43f5e' }
    }

    return { Icon: Layers3, color: 'var(--accent, #BA9731)' }
  }, [nodeType, labelUpper, d])

  return (
    <NodeContainer
      nodeId={id}
      nodeLabel={d.label || id}
      selected={selected}
      execStatus={d.executionStatus}
      hasBreakpoint={Boolean(d.hasBreakpoint)}
      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}
      debugStepIndex={d.debugStepIndex as number | undefined}
      debugTotalSteps={d.debugTotalSteps as number | undefined}
      isSelectedRange={Boolean(d.isSelectedRange)}
      comments={comments}
      displayMode={d.displayMode}
      accentColor={color}
      icon={<Icon size={16} />}
      categoryTag={nodeType}
      subtitle="Execution Activity"
    />
  )
}

// Semantic Icon Helper for composite scopes & child activity chips
export function getSemanticIconByDetails(nodeType: string = '', label: string = '', category: string = '') {
  const t = (nodeType || '').toUpperCase()
  const l = (label || '').toUpperCase()
  const c = (category || '').toUpperCase()

  if (c.includes('FOLDER') || l.includes('FOLDER') || t.includes('FOLDER')) {
    if (l.includes('CREATE') || t.includes('CREATE')) return { Icon: FolderPlus, color: '#f59e0b' }
    if (l.includes('DELETE') || t.includes('DELETE')) return { Icon: FolderMinus, color: '#ef4444' }
    return { Icon: Folder, color: '#f59e0b' }
  }
  if (c.includes('FILE') || l.includes('FILE') || t.includes('FILE')) {
    return { Icon: FileText, color: '#38bdf8' }
  }
  if (c.includes('VARIABLE') || l.includes('VARIABLE') || t.includes('VARIABLE') || t.includes('ASSIGN')) {
    return { Icon: Variable, color: '#8b5cf6' }
  }
  if (c.includes('MESSAGE') || l.includes('MESSAGE') || t.includes('MESSAGE') || l.includes('DIALOG') || l.includes('POPUP')) {
    return { Icon: MessageSquare, color: '#3b82f6' }
  }
  if (c.includes('DATABASE') || c.includes('SQL') || l.includes('DATABASE') || l.includes('SQL')) {
    return { Icon: Database, color: '#06b6d4' }
  }
  if (l.includes('CLICK') || l.includes('MOUSE') || c.includes('UI AUTOMATION')) {
    return { Icon: MousePointer, color: '#a855f7' }
  }
  if (l.includes('TYPE') || l.includes('KEYBOARD') || l.includes('HOTKEY')) {
    return { Icon: Keyboard, color: '#a855f7' }
  }
  if (l.includes('SCREENSHOT') || l.includes('CAPTURE')) {
    return { Icon: Camera, color: '#ec4899' }
  }
  if (t.includes('TRIGGER') || t.includes('START') || l.includes('START')) {
    return { Icon: Play, color: '#10b981' }
  }
  if (t.includes('TERMINAL') || t.includes('END') || l.includes('END')) {
    return { Icon: Terminal, color: '#ef4444' }
  }
  if (t.includes('DECISION') || t.includes('CONDITION') || l.includes('DECISION') || l.includes('IF')) {
    return { Icon: GitBranch, color: '#f59e0b' }
  }
  if (t.includes('AGENT') || t.includes('AI')) {
    return { Icon: Bot, color: '#8b5cf6' }
  }
  if (t.includes('TRY') || t.includes('CATCH')) {
    return { Icon: AlertTriangle, color: '#f43f5e' }
  }
  if (t.includes('RETRY')) {
    return { Icon: Repeat, color: '#f59e0b' }
  }
  return { Icon: Layers3, color: 'var(--accent, #BA9731)' }
}

// 16. Universal Composite Container Node (Try/Catch, Retry Scope, Sequence, For Each)
export const CompositeScopeNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const nodeType = String(d.nodeType || (d.config as any)?.activity_id || 'COMPOSITE').toUpperCase()
  const [isExpanded, setIsExpanded] = useState<boolean>(d.isExpanded !== false)
  const [activeRegion, setActiveRegion] = useState<string>(
    String((d.config as any)?.primary_region || getPrimaryScopeSection(d.nodeType || (d.config as any)?.activity_id || '') || (nodeType.includes('TRY') ? 'TRY' : 'BODY'))
  )
  const [isDragOver, setIsDragOver] = useState<boolean>(false)
  const [containerViewMode, setContainerViewMode] = useState<'flow' | 'steps'>('flow')

  const regions: string[] = useMemo(() => {
    if ((d.config as any)?.regions && Array.isArray((d.config as any)?.regions)) {
      return (d.config as any)?.regions
    }
    return getScopeSections(nodeType || d.label) || ['BODY']
  }, [d.config, nodeType, d.label])

  // Real-time listener for canvas node hover events
  useEffect(() => {
    const handleScopeHover = (e: any) => {
      const { containerId, isHovered, region } = e.detail || {}
      if (containerId === id) {
        setIsDragOver(Boolean(isHovered))
        if (region && regions.includes(region)) {
          setActiveRegion(region)
        }
      } else if (isDragOver) {
        setIsDragOver(false)
      }
    }
    window.addEventListener('architectiq:scope_drag_hover', handleScopeHover)
    return () => window.removeEventListener('architectiq:scope_drag_hover', handleScopeHover)
  }, [id, isDragOver, regions])

  // Contained activities in the currently active region
  const regionActivities = useMemo(() => {
    const cfg = (d.config as any) || {}
    const regionKey = `${activeRegion.toLowerCase()}_activities`
    if (Array.isArray(cfg[regionKey]) && cfg[regionKey].length > 0) {
      return cfg[regionKey]
    }
    if (Array.isArray(d.childActivities)) {
      const filtered = d.childActivities.filter((a: any) => (a.region || 'TRY') === activeRegion)
      if (filtered.length > 0) return filtered
    }
    if (activeRegion === 'TRY') {
      if (Array.isArray(cfg.children) && cfg.children.length > 0) {
        return cfg.children.map((ch: any) =>
          typeof ch === 'string'
            ? { id: ch, label: ch, nodeType: 'ACTION', region: 'TRY' }
            : { ...ch, region: ch.region || 'TRY' }
        )
      }
      if (Array.isArray(d.childNodeIds) && d.childNodeIds.length > 0) {
        return d.childNodeIds.map((cid: string) => ({
          id: cid,
          label: cid,
          nodeType: 'ACTION',
          region: 'TRY',
        }))
      }
    }
    return []
  }, [d.config, d.childActivities, d.childNodeIds, activeRegion])

  // Total count across all regions
  const totalChildCount = useMemo(() => {
    const cfg = (d.config as any) || {}
    const tryList = cfg.try_activities || []
    const catchList = cfg.catch_activities || []
    const finList = cfg.finally_activities || []
    const explicitSum = tryList.length + catchList.length + finList.length
    if (explicitSum > 0) return explicitSum
    if (Array.isArray(d.childActivities) && d.childActivities.length > 0) return d.childActivities.length
    if (Array.isArray(d.childNodeIds) && d.childNodeIds.length > 0) return d.childNodeIds.length
    if (Array.isArray(cfg.children)) return cfg.children.length
    return 0
  }, [d.config, d.childActivities, d.childNodeIds])

  const hasError = Boolean((d as any)?.hasError || (d as any)?.error || (d as any)?.status === 'FAILED')
  const headerColor = useMemo(() => {
    if (hasError) return '#f43f5e'
    return 'var(--accent, #BA9731)'
  }, [hasError])

  const ScopeIcon = useMemo(() => {
    const cap = getScopeCapability(nodeType)
    if (cap?.iconName) {
      if (cap.iconName === 'Repeat') return Repeat
      if (cap.iconName === 'RotateCcw') return RotateCcw
      if (cap.iconName === 'GitBranch') return GitBranch
      if (cap.iconName === 'Split') return Split
      if (cap.iconName === 'ShieldAlert') return ShieldAlert
      if (cap.iconName === 'Clock') return Clock
      if (cap.iconName === 'ShieldCheck') return ShieldCheck
      if (cap.iconName === 'FileText') return FileText
      if (cap.iconName === 'Database') return Database
      if (cap.iconName === 'Bot') return Bot
    }
    if (nodeType.includes('REPEAT') || nodeType.includes('LOOP') || nodeType.includes('FOR_EACH')) return Repeat
    if (nodeType.includes('RETRY')) return RotateCcw
    if (nodeType.includes('PARALLEL')) return GitBranch
    if (nodeType.includes('SWITCH')) return Split
    if (nodeType.includes('TRY')) return ShieldAlert
    return Layers3
  }, [nodeType])

  // LEVEL 1: COLLAPSED SCOPE NODE (Main Canvas representation)
  if (d.isCollapsedScope || (!d.isDrilledIn && !isExpanded)) {
    const childCount = Math.max(Number((d as any).childCount) || 0, totalChildCount, 0)
    return (
      <div
        data-testid={`collapsed-scope-node-${id}`}
        data-scope-collapsed="true"
        data-node-id={id}
        onClick={(e) => {
          e.stopPropagation()
          window.dispatchEvent(
            new CustomEvent('architectiq:select_canvas_node', {
              detail: {
                id,
                activity: {
                  id,
                  type: d.nodeType || 'COMPOSITE',
                  label: d.label || 'Scope',
                  activity_id: d.nodeType || (d.config as any)?.activity_id || 'COMPOSITE',
                  config: d.config || {},
                  data: d,
                },
              },
            })
          )
          window.dispatchEvent(
            new CustomEvent('architectiq:select_component', {
              detail: {
                id,
                type: d.nodeType || 'COMPOSITE',
                label: d.label || 'Scope',
                activity_id: d.nodeType || (d.config as any)?.activity_id || 'COMPOSITE',
                config: d.config || {},
                data: d,
              },
            })
          )
        }}
        onDoubleClick={(e) => {
          e.stopPropagation()
          window.dispatchEvent(
            new CustomEvent('architectiq:drill_into_scope', {
              detail: { containerId: id, label: d.label || id, region: activeRegion },
            })
          )
        }}
        style={{
          width: 220,
          minHeight: 74,
          background: 'var(--card)',
          border: selected ? `2px solid ${headerColor}` : `1px solid var(--border)`,
          borderRadius: 8,
          boxShadow: selected ? `0 0 0 3px ${headerColor}33, 0 4px 12px rgba(0,0,0,0.14)` : '0 2px 6px rgba(0,0,0,0.06)',
          position: 'relative',
          padding: '7px 10px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          cursor: 'pointer',
          userSelect: 'none',
          boxSizing: 'border-box',
          transition: 'all 0.15s ease',
        }}
      >
        <Handle id="handle-left" type="target" position={Position.Left} style={{ background: headerColor, width: 9, height: 9 }} />
        <Handle id="handle-right" type="source" position={Position.Right} style={{ background: headerColor, width: 9, height: 9 }} />

        {/* Top Header: Scope Icon + Category Tag + Valid badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: headerColor, display: 'flex' }}>
              <ScopeIcon size={14} />
            </span>
            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--muted-foreground)', letterSpacing: '0.04em' }}>
              {getScopeCapability(nodeType)?.displayName || String((d.config as any)?.activity_id || d.nodeType || 'SCOPE').replace(/^(FLOW_|DATA_)/, '').replace(/_/g, ' ')}
            </span>
          </div>
          <span
            data-testid={`scope-valid-badge-${id}`}
            style={{
              background: '#10b98118',
              color: '#10b981',
              border: '1px solid #10b98144',
              borderRadius: 3,
              padding: '1px 5px',
              fontSize: '0.58rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            ✓ Valid
          </span>
        </div>

        {/* Middle: Display Name */}
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--foreground)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {d.label || 'Try / Catch Scope'}
        </div>

        {/* Bottom: Activity Count Badge + Drill In button / hint */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
          <span
            data-testid={`scope-activity-count-${id}`}
            style={{
              background: `${headerColor}18`,
              color: headerColor,
              border: `1px solid ${headerColor}44`,
              borderRadius: 3,
              padding: '1px 6px',
              fontSize: '0.62rem',
              fontWeight: 800,
            }}
          >
            {childCount} {childCount === 1 ? 'activity' : 'activities'}
          </span>
          <button
            type="button"
            data-testid={`btn-drill-into-scope-${id}`}
            onClick={(e) => {
              e.stopPropagation()
              window.dispatchEvent(
                new CustomEvent('architectiq:drill_into_scope', {
                  detail: { containerId: id, label: d.label || id, region: activeRegion },
                })
              )
            }}
            title="Double-click to open scope canvas"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              fontSize: '0.62rem',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              padding: '1px 3px',
            }}
          >
            <span>Open</span>
            <Maximize2 size={10} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      data-testid={`composite-node-${id}`}
      data-composite-container="true"
      data-node-id={id}
      data-active-region={activeRegion}
      style={{
        minWidth: isExpanded ? 320 : 220,
        width: (d as any)?.containerWidth || '100%',
        height: (d as any)?.containerHeight || '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 8,
        border: selected
          ? `2px solid ${headerColor}`
          : isDragOver
          ? `2px solid ${headerColor}`
          : `1.5px solid color-mix(in srgb, ${headerColor} 40%, var(--border))`,
        background: `color-mix(in srgb, ${headerColor} 2.5%, var(--card))`,
        boxShadow: selected || isDragOver ? `0 0 16px ${headerColor}44` : '0 2px 8px rgba(0,0,0,0.12)',
        fontFamily: 'var(--font-main)',
        overflow: 'hidden',
        position: 'relative',
        zIndex: -1,
      }}
    >
      <NodeResizer
        isVisible={Boolean(selected && isExpanded)}
        minWidth={280}
        minHeight={90}
        onResizeEnd={(_e, params) => {
          window.dispatchEvent(
            new CustomEvent('architectiq:resize_scope_container', {
              detail: { containerId: id, width: params.width, height: params.height },
            })
          )
        }}
        handleStyle={{
          width: 13,
          height: 13,
          borderRadius: 3,
          background: headerColor,
          border: '2px solid #ffffff',
          boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
          zIndex: 100,
        }}
        lineStyle={{
          borderColor: headerColor,
          borderWidth: 1.5,
        }}
      />
      <Handle id="handle-left" type="target" position={Position.Left} style={{ background: headerColor, width: 9, height: 9 }} />
      <Handle id="handle-right" type="source" position={Position.Right} style={{ background: headerColor, width: 9, height: 9 }} />

      {/* Container Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 10px',
          background: `color-mix(in srgb, ${headerColor} 10%, var(--card))`,
          borderBottom: isExpanded ? '1px solid var(--border)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: headerColor, display: 'flex' }}>
            <ScopeIcon size={14} />
          </span>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
            {d.label || id}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Quick Size Presets */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              background: 'color-mix(in srgb, var(--card) 80%, black)',
              borderRadius: 4,
              padding: '1px 3px',
              border: '1px solid var(--border)',
            }}
          >
            {(['S', 'M', 'L'] as const).map((sz) => {
              const widthMap = { S: 340, M: 480, L: 640 }
              return (
                <button
                  key={sz}
                  type="button"
                  data-testid={`btn-resize-scope-${id}-${sz.toLowerCase()}`}
                  title={`Resize to ${sz} (${widthMap[sz]}px)`}
                  onClick={(e) => {
                    e.stopPropagation()
                    window.dispatchEvent(
                      new CustomEvent('architectiq:resize_scope_container', {
                        detail: { containerId: id, width: widthMap[sz] },
                      })
                    )
                  }}
                  style={{
                    fontSize: '0.55rem',
                    fontWeight: 700,
                    padding: '1px 4px',
                    border: 'none',
                    borderRadius: 2,
                    background: 'transparent',
                    color: 'var(--foreground)',
                    cursor: 'pointer',
                  }}
                >
                  {sz}
                </button>
              )
            })}
            <button
              type="button"
              data-testid={`btn-resize-scope-${id}-fit`}
              title="Fit Flow: Automatically zoom and fit flow inside scope"
              onClick={(e) => {
                e.stopPropagation()
                window.dispatchEvent(
                  new CustomEvent('architectiq:fit_flow_inside_scope', {
                    detail: { containerId: id },
                  })
                )
              }}
              style={{
                fontSize: '0.55rem',
                fontWeight: 700,
                padding: '1px 5px',
                border: 'none',
                borderRadius: 2,
                background: 'transparent',
                color: 'var(--accent, #BA9731)',
                cursor: 'pointer',
              }}
            >
              Fit
            </button>
          </div>

          {/* Flow View vs Steps View Mode Toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              background: 'color-mix(in srgb, var(--card) 80%, black)',
              borderRadius: 4,
              padding: '1px 3px',
              border: '1px solid var(--border)',
            }}
          >
            <button
              type="button"
              data-testid={`btn-view-mode-flow-${id}`}
              title="Flowchart View (visual flowchart with connectors)"
              onClick={(e) => {
                e.stopPropagation()
                setContainerViewMode('flow')
              }}
              style={{
                fontSize: '0.55rem',
                fontWeight: 700,
                padding: '1px 5px',
                borderRadius: 2,
                border: 'none',
                background: containerViewMode === 'flow' ? headerColor : 'transparent',
                color: containerViewMode === 'flow' ? '#fff' : 'var(--muted-foreground)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                transition: 'all 0.12s ease',
              }}
            >
              <GitBranch size={10} />
              <span>Flow</span>
            </button>
            <button
              type="button"
              data-testid={`btn-view-mode-steps-${id}`}
              title="Steps View (linear step checklist)"
              onClick={(e) => {
                e.stopPropagation()
                setContainerViewMode('steps')
              }}
              style={{
                fontSize: '0.55rem',
                fontWeight: 700,
                padding: '1px 5px',
                borderRadius: 2,
                border: 'none',
                background: containerViewMode === 'steps' ? headerColor : 'transparent',
                color: containerViewMode === 'steps' ? '#fff' : 'var(--muted-foreground)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                transition: 'all 0.12s ease',
              }}
            >
              <Layers size={10} />
              <span>Steps</span>
            </button>
          </div>

          <span
            data-testid={`scope-step-counter-${id}`}
            style={{
              fontSize: '0.55rem',
              fontWeight: 800,
              padding: '1px 5px',
              borderRadius: 3,
              background: `${headerColor}22`,
              color: headerColor,
              border: `1px solid ${headerColor}44`,
            }}
          >
            {totalChildCount} {totalChildCount === 1 ? 'step' : 'steps'}
          </span>
          <button
            type="button"
            data-testid={`btn-maximize-scope-${id}`}
            onClick={(e) => {
              e.stopPropagation()
              window.dispatchEvent(
                new CustomEvent('architectiq:drill_into_scope', {
                  detail: { containerId: id, label: d.label || id, region: activeRegion },
                })
              )
            }}
            title="Open Focused Scope Canvas"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: '2px 4px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Maximize2 size={11} />
          </button>
          <button
            type="button"
            data-testid={`btn-toggle-expand-${id}`}
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded(!isExpanded)
            }}
            title={isExpanded ? 'Collapse scope' : 'Expand scope'}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: '2px 4px',
              fontSize: '0.65rem',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {isExpanded ? '▼' : '▶'}
          </button>
        </div>
      </div>

      {/* Expanded Region Body */}
      {isExpanded && (
        <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minHeight: 0 }}>
          {/* Region Tabs (Try, Catch, Finally) */}
          {regions.length > 1 && (
            <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
              {regions.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  data-tab-region={reg}
                  data-testid={`scope-tab-${id}-${reg.toLowerCase()}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveRegion(reg)
                    if (d.config) {
                      (d.config as any).primary_region = reg
                    }
                  }}
                  style={{
                    padding: '2px 6px',
                    fontSize: '0.58rem',
                    fontWeight: activeRegion === reg ? 800 : 500,
                    borderRadius: 3,
                    border: 'none',
                    cursor: 'pointer',
                    background: activeRegion === reg ? headerColor : 'transparent',
                    color: activeRegion === reg ? '#fff' : 'var(--muted-foreground)',
                    transition: 'all 0.12s ease',
                  }}
                >
                  {reg}
                </button>
              ))}
            </div>
          )}

          {/* Region Description / Interactive Drop Area */}
          <div
            data-testid={`scope-drop-zone-${id}`}
            data-scope-drop-zone="true"
            data-container-id={id}
            data-region={activeRegion}
            onDragOver={(e) => {
              e.preventDefault()
              e.stopPropagation()
              e.dataTransfer.dropEffect = 'copy'
              setIsDragOver(true)
            }}
            onDragLeave={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setIsDragOver(false)
            }}
            onDrop={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setIsDragOver(false)
              const raw =
                e.dataTransfer.getData('application/architectiq-node') ||
                e.dataTransfer.getData('text/plain')
              if (raw) {
                try {
                  const payload = JSON.parse(raw)
                  window.dispatchEvent(
                    new CustomEvent('architectiq:drop_into_scope', {
                      detail: {
                        containerId: id,
                        region: activeRegion,
                        activity: payload,
                      },
                    })
                  )
                } catch {
                  window.dispatchEvent(
                    new CustomEvent('architectiq:drop_into_scope', {
                      detail: {
                        containerId: id,
                        region: activeRegion,
                        activity: { type: 'ACTION', label: raw },
                      },
                    })
                  )
                }
              }
            }}
            style={{
              padding: '8px',
              borderRadius: 6,
              background: isDragOver
                ? `color-mix(in srgb, ${headerColor} 18%, var(--card))`
                : 'var(--background)',
              border: isDragOver
                ? `2px dashed ${headerColor}`
                : '1px dashed var(--border)',
              boxShadow: isDragOver ? `0 0 12px ${headerColor}33` : 'none',
              minHeight: 52,
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: regionActivities.length > 0 ? 'flex-start' : 'center',
              alignItems: 'stretch',
              gap: 4,
              overflowY: 'auto',
            }}
          >
            {/* Contained Child Activity Content: Flow View (Default: Live Canvas Flow) or Steps View */}
            {regionActivities.length > 0 ? (
              containerViewMode === 'flow' ? (
                /* 🔀 Exact Canvas Flow View (Dedicated Scope Interior) */
                <div
                  data-testid={`scope-flow-view-${id}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    flex: 1,
                    width: '100%',
                    minHeight: 120,
                    pointerEvents: 'none',
                    position: 'relative',
                  }}
                >
                  {/* Subtle scope status banner at bottom */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      padding: '4px 8px',
                      background: 'color-mix(in srgb, var(--card) 75%, transparent)',
                      borderTop: '1px dashed color-mix(in srgb, var(--accent, #BA9731) 30%, var(--border))',
                      borderRadius: '0 0 6px 6px',
                      pointerEvents: 'all',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.60rem',
                        fontWeight: 600,
                        color: 'color-mix(in srgb, var(--accent, #BA9731) 85%, var(--foreground))',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <GitBranch size={11} />
                      <span>
                        {activeRegion} Execution Scope · {regionActivities.length || totalChildCount} {regionActivities.length === 1 ? 'activity' : 'activities'} · Exact Canvas Flow
                      </span>
                    </span>
                    {regionActivities.length > 1 && (
                      <button
                        type="button"
                        data-testid={`btn-extract-all-scope-${id}`}
                        title="Extract all activities from this region back to main canvas"
                        onClick={(e) => {
                          e.stopPropagation()
                          window.dispatchEvent(
                            new CustomEvent('architectiq:extract_all_children_from_scope', {
                              detail: { containerId: id, region: activeRegion },
                            })
                          )
                        }}
                        style={{
                          background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                          border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
                          borderRadius: 3,
                          color: 'var(--accent, #BA9731)',
                          cursor: 'pointer',
                          fontSize: '0.58rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          padding: '2px 6px',
                        }}
                      >
                        <ExternalLink size={10} />
                        <span>Extract All to Canvas</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* 📋 Steps View (linear table) */
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', marginBottom: 4 }}>
                  {regionActivities.map((act: any, idx: number) => {
                    const { Icon: ActIcon, color: actColor } = getSemanticIconByDetails(
                      act.nodeType || act.type,
                      act.label || act.name,
                      act.category
                    )
                    return (
                      <div
                        key={act.id || idx}
                        data-testid={`scope-child-chip-${act.id}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          window.dispatchEvent(
                            new CustomEvent('architectiq:select_canvas_node', {
                              detail: { id: act.id, activity: act },
                            })
                          )
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '3px 8px',
                          background: 'var(--card)',
                          border: '1px solid var(--border)',
                          borderLeft: `3px solid ${actColor}`,
                          borderRadius: 4,
                          fontSize: '0.64rem',
                          color: 'var(--foreground)',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <span
                            style={{
                              fontSize: '0.52rem',
                              fontWeight: 800,
                              color: 'var(--muted-foreground)',
                              background: 'color-mix(in srgb, var(--card) 40%, var(--background))',
                              padding: '1px 3px',
                              borderRadius: 2,
                              flexShrink: 0,
                            }}
                          >
                            #{idx + 1}
                          </span>
                          <span style={{ color: actColor, display: 'flex', flexShrink: 0 }}>
                            <ActIcon size={12} />
                          </span>
                          <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {act.label || act.name || act.id}
                          </span>
                        </div>
                        <button
                          type="button"
                          data-testid={`btn-extract-child-${act.id}`}
                          title="Extract activity back to canvas"
                          onClick={(e) => {
                            e.stopPropagation()
                            window.dispatchEvent(
                              new CustomEvent('architectiq:remove_child_from_scope', {
                                detail: { containerId: id, childId: act.id, region: activeRegion },
                              })
                            )
                          }}
                          style={{
                            background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                            border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
                            borderRadius: 3,
                            color: 'var(--accent, #BA9731)',
                            cursor: 'pointer',
                            fontSize: '0.58rem',
                            fontWeight: 700,
                            padding: '2px 5px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3,
                            flexShrink: 0,
                          }}
                        >
                          <ExternalLink size={10} />
                          <span>Extract</span>
                        </button>
                      </div>
                    )
                  })}

                  {regionActivities.length > 1 && (
                    <button
                      type="button"
                      data-testid={`btn-extract-all-scope-${id}`}
                      title="Extract all activities from this region back to main canvas"
                      onClick={(e) => {
                        e.stopPropagation()
                        window.dispatchEvent(
                          new CustomEvent('architectiq:extract_all_children_from_scope', {
                            detail: { containerId: id, region: activeRegion },
                          })
                        )
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        width: '100%',
                        padding: '3px 8px',
                        fontSize: '0.60rem',
                        fontWeight: 700,
                        color: 'var(--accent, #BA9731)',
                        background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, transparent)',
                        border: '1px dashed color-mix(in srgb, var(--accent, #BA9731) 35%, transparent)',
                        borderRadius: 4,
                        cursor: 'pointer',
                        marginTop: 2,
                      }}
                    >
                      <ExternalLink size={10} />
                      <span>Extract All ({regionActivities.length}) to Canvas</span>
                    </button>
                  )}
                </div>
              )
            ) : null}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 6 }}>
              <span
                style={{
                  fontSize: '0.58rem',
                  color: isDragOver ? headerColor : 'var(--muted-foreground)',
                  fontWeight: isDragOver ? 800 : 500,
                  transition: 'color 0.15s ease',
                }}
              >
                {isDragOver
                  ? `📥 Release to drop into ${activeRegion}`
                  : regionActivities.length > 0
                  ? `+ Drop activities here to add to ${activeRegion}`
                  : `Drop activities here to execute within ${activeRegion}`}
              </span>
              <button
                type="button"
                data-testid={`btn-drill-scope-${id}`}
                onClick={(e) => {
                  e.stopPropagation()
                  window.dispatchEvent(
                    new CustomEvent('architectiq:drill_into_scope', {
                      detail: { containerId: id, label: d.label, region: activeRegion },
                    })
                  )
                }}
                style={{
                  fontSize: '0.56rem',
                  fontWeight: 700,
                  color: headerColor,
                  background: 'transparent',
                  border: `1px solid ${headerColor}66`,
                  borderRadius: 4,
                  padding: '2px 6px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Drill In Scope 🔍
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Corner Resize Grip */}
      {selected && isExpanded && (
        <div
          data-testid={`scope-resize-corner-${id}`}
          title="Drag corner to resize scope container"
          style={{
            position: 'absolute',
            bottom: 2,
            right: 2,
            width: 14,
            height: 14,
            cursor: 'se-resize',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'flex-end',
            opacity: 0.7,
            color: headerColor,
            pointerEvents: 'none',
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <line x1="8" y1="2" x2="2" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="9" y1="5" x2="5" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="9" y1="8" x2="8" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      )}

      <Handle type="source" position={Position.Right} style={{ background: headerColor, width: 9, height: 9 }} />
    </div>
  )
}

// 17. Unified Adaptive Node (handles any node type and dispatches to appropriate semantic shape)
export const UnifiedArchitectNode: React.FC<NodeProps> = (props) => {
  const nodeData = props.data as unknown as SemanticNodeData
  const type = (nodeData.nodeType || 'ACTION').toUpperCase()

  if (isScopeCapableActivity(props) || isScopeCapableActivity(type) || isScopeCapableActivity(nodeData.label)) {
    return <CompositeScopeNode {...props} />
  }

  switch (type) {
    case 'TRY_CATCH_SCOPE':
    case 'TRY_CATCH':
    case 'RETRY_SCOPE':
    case 'SEQ_CONTAINER':
    case 'SEQUENCE':
    case 'COMPOSITE':
    case 'COMPOSITE_SCOPE':
    case 'TIMEOUT_SCOPE':
    case 'COMPENSATION_SCOPE':
      return <CompositeScopeNode {...props} />
    case 'TRIGGER':
    case 'MANUAL_TRIGGER':
    case 'CRON_SCHEDULE':
    case 'WEBHOOK_INBOUND':
    case 'FLOW_START':
    case 'TRG_MANUAL_START':
    case 'START':
      return <TriggerNode {...props} />
    case 'TERMINAL':
    case 'TERMINATE':
    case 'FLOW_END':
    case 'END':
      return <EndNode {...props} />
    case 'PARALLEL_FORK':
    case 'PARALLEL_SPLIT':
    case 'FORK':
      return <ParallelForkNode {...props} />
    case 'PARALLEL_JOIN':
    case 'JOIN':
      return <ParallelJoinNode {...props} />
    case 'DECISION':
    case 'IF_ELSE':
    case 'FLOW_DECISION':
      return <DecisionNode {...props} />
    case 'SWITCH':
      return <SwitchNode {...props} />
    case 'LOOP':
    case 'FOR_EACH':
      return <LoopNode {...props} />
    case 'AI_AGENT':
    case 'AGENT_RUN':
    case 'AGENT':
      return <AgentNode {...props} />
    case 'APPROVAL':
      return <ApprovalNode {...props} />
    case 'DOCUMENT_AI':
    case 'OCR':
    case 'DOCUMENT':
      return <DocumentNode {...props} />
    case 'DATABASE':
    case 'POSTGRES_QUERY':
      return <DatabaseNode {...props} />
    case 'DELAY':
    case 'WAIT_TIMER':
    case 'WAIT_UNTIL':
      return <DelayNode {...props} />
    case 'REUSE':
    case 'SUBFLOW':
    case 'CALL_FLOW':
      return <ReuseNode {...props} />
    case 'VARIABLE':
    case 'SET_VARIABLE':
    case 'DATA_SET_VARIABLE':
    case 'ASSIGN_VARIABLE':
    case 'ASSIGN':
      return <VariableNode {...props} />
    case 'GROUP':
    case 'VISUAL_GROUP':
      return <VisualGroupNode {...props} />
    case 'SEQUENCE':
    case 'SEQ_CONTAINER':
      return <SequenceContainerNode {...props} />
    default:
      return <ActionNode {...props} />
  }
}

// 17. Universal Group Node (V5.0 Functional Composite Orchestration Container)
export const UniversalGroupNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const [isExpanded, setIsExpanded] = useState<boolean>(d.isExpanded !== false)
  const childCount = ((d.childNodeIds as string[]) || (d.config as any)?.children || []).length
  const execMode = String((d.config as any)?.executionMode || (d as any).executionMode || 'sequential').toLowerCase()
  const isParallel = execMode === 'parallel'

  const handleDrillDown = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('architectiq:drilldown_group', {
        detail: {
          groupId: id,
          groupLabel: d.label || 'Composite Group',
        },
      })
    )
  }, [id, d.label])

  const handleSelectGroup = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    window.dispatchEvent(
      new CustomEvent('architectiq:select_component', {
        detail: {
          id,
          type: 'groupNode',
          label: d.label || 'Composite Group',
          data: d,
          config: (d.config as any) || {},
        },
      })
    )
  }, [id, d])

  if (!isExpanded) {
    // COLLAPSED MODE: Single composite activity node
    return (
      <div
        data-testid={`group-node-collapsed-${id}`}
        onDoubleClick={handleDrillDown}
        onClick={handleSelectGroup}
        style={{
          width: 250,
          borderRadius: 6,
          border: selected ? '2px solid var(--accent, #BA9731)' : '1px solid var(--border)',
          background: 'var(--card)',
          boxShadow: selected ? '0 0 12px rgba(186, 151, 49, 0.25)' : '0 2px 6px rgba(0,0,0,0.08)',
          padding: '8px 10px',
          fontFamily: 'var(--font-main)',
          cursor: 'pointer',
          position: 'relative',
        }}
      >
        {/* 4-way boundary handles */}
        <MultiAnchorHandles nodeId={id} isSelected={selected} accentColor="var(--accent, #BA9731)" />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 4,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent, #BA9731)',
                flexShrink: 0,
              }}
            >
              {isParallel ? <GitFork size={13} /> : <Layers size={13} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--foreground)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {d.label || 'Composite Group'}
              </div>
              <div style={{ fontSize: '0.56rem', color: 'var(--muted-foreground)' }}>
                {isParallel ? 'Parallel Execution' : 'Sequential Execution'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <span
              style={{
                fontSize: '0.54rem',
                fontWeight: 600,
                padding: '1px 5px',
                borderRadius: 3,
                background: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                color: 'var(--muted-foreground)',
                border: '1px solid var(--border)',
              }}
            >
              {childCount} {childCount === 1 ? 'Activity' : 'Activities'}
            </span>
            <button
              type="button"
              data-testid={`btn-expand-group-${id}`}
              onClick={(e) => {
                e.stopPropagation()
                setIsExpanded(true)
                window.dispatchEvent(new CustomEvent('architectiq:toggle_group_expand', { detail: { groupId: id, expanded: true } }))
              }}
              title="Expand Group view"
              style={{
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 3,
                color: 'var(--foreground)',
                cursor: 'pointer',
                padding: '2px 4px',
                display: 'flex',
              }}
            >
              <ChevronsDown size={11} />
            </button>
          </div>
        </div>
      </div>
    )
  }

  // EXPANDED MODE: Lightweight neutral boundary card containing child activities
  return (
    <div
      data-testid={`visual-group-node-${id}`}
      onClick={handleSelectGroup}
      style={{
        width: (d as any).width || '100%',
        height: (d as any).height || '100%',
        minWidth: 280,
        minHeight: 160,
        borderRadius: 8,
        border: selected
          ? '2px solid var(--accent, #BA9731)'
          : '1px solid color-mix(in srgb, var(--accent, #BA9731) 35%, var(--border))',
        background: selected
          ? 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))'
          : 'color-mix(in srgb, var(--foreground) 1.5%, var(--card))',
        position: 'relative',
        boxSizing: 'border-box',
        boxShadow: selected
          ? '0 0 16px rgba(186, 151, 49, 0.25)'
          : '0 2px 8px rgba(0,0,0,0.1)',
        transition: 'all 0.15s ease',
        cursor: 'default',
        fontFamily: 'var(--font-main)',
      }}
    >
      {/* 4-way boundary handles for external connections */}
      <MultiAnchorHandles nodeId={id} isSelected={selected} accentColor="var(--accent, #BA9731)" />

      {/* Group Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 10px',
          background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
          borderBottom: '1px solid var(--border)',
          borderRadius: '7px 7px 0 0',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span style={{ color: 'var(--accent, #BA9731)', display: 'flex' }}>
            {isParallel ? <GitFork size={13} /> : <Layers size={13} />}
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              color: 'var(--foreground)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {d.label || 'Composite Group'}
          </span>
          <span
            style={{
              fontSize: '0.54rem',
              fontWeight: 600,
              padding: '1px 5px',
              borderRadius: 3,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)',
              color: 'var(--accent, #BA9731)',
              border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 28%, transparent)',
            }}
          >
            {isParallel ? 'Parallel' : 'Sequential'}
          </span>
          <span
            style={{
              fontSize: '0.54rem',
              fontWeight: 600,
              padding: '1px 5px',
              borderRadius: 3,
              background: 'color-mix(in srgb, var(--foreground) 5%, transparent)',
              color: 'var(--muted-foreground)',
              border: '1px solid var(--border)',
            }}
          >
            {childCount} {childCount === 1 ? 'Activity' : 'Activities'}
          </span>
        </div>

        {/* Header Action Cluster */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Drill-down / Focused Workspace */}
          <button
            type="button"
            data-testid={`btn-drilldown-group-${id}`}
            onClick={(e) => {
              e.stopPropagation()
              handleDrillDown()
            }}
            title="Open Focused Group Workspace (Double-click)"
            style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 3,
              color: 'var(--foreground)',
              cursor: 'pointer',
              padding: '2px 5px',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: '0.58rem',
              fontWeight: 600,
            }}
          >
            <Maximize2 size={10} />
            <span>Focus</span>
          </button>

          {/* Collapse Group */}
          <button
            type="button"
            data-testid={`btn-collapse-group-${id}`}
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded(false)
              window.dispatchEvent(new CustomEvent('architectiq:toggle_group_expand', { detail: { groupId: id, expanded: false } }))
            }}
            title="Collapse to single composite activity"
            style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 3,
              color: 'var(--foreground)',
              cursor: 'pointer',
              padding: '2px 4px',
              display: 'flex',
            }}
          >
            <ChevronsUp size={11} />
          </button>

          {/* Ungroup */}
          <button
            type="button"
            data-testid={`btn-ungroup-${id}`}
            onClick={(e) => {
              e.stopPropagation()
              window.dispatchEvent(new CustomEvent('architectiq:ungroup_container', { detail: { containerId: id } }))
            }}
            title="Ungroup activities (Ctrl+Shift+G)"
            style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 3,
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              padding: '2px 5px',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: '0.58rem',
              fontWeight: 600,
            }}
          >
            <Split size={10} />
            <span>Ungroup</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export const VisualGroupNode = UniversalGroupNode

// 18. Executable Sequence Container Node (With declared boundary input/output ports, sequence variables, drill-down)
export const SequenceContainerNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const d = data as unknown as SemanticNodeData
  const [isExpanded, setIsExpanded] = useState<boolean>(d.isExpanded !== false)
  const childCount = ((d.childNodeIds as string[]) || (d.config as any)?.children || []).length
  const seqVars = (d.sequenceVariables as any[]) || []

  const handleDrillDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    window.dispatchEvent(
      new CustomEvent('architectiq:drilldown_sequence', {
        detail: {
          sequenceId: id,
          sequenceLabel: d.label || 'Sequence',
        },
      })
    )
  }

  const handleDissolve = (e: React.MouseEvent) => {
    e.stopPropagation()
    window.dispatchEvent(
      new CustomEvent('architectiq:dissolve_sequence', {
        detail: { sequenceId: id },
      })
    )
  }

  const handleExtractSubflow = (e: React.MouseEvent) => {
    e.stopPropagation()
    window.dispatchEvent(
      new CustomEvent('architectiq:extract_subflow', {
        detail: { sequenceId: id, sequenceLabel: d.label || 'Subflow' },
      })
    )
  }

  return (
    <div
      data-testid={`sequence-container-${id}`}
      onDoubleClick={handleDrillDown}
      style={{
        minWidth: isExpanded ? 320 : 240,
        borderRadius: 8,
        border: selected ? '2px solid var(--accent, #BA9731)' : '1.5px solid #3b82f6',
        background: 'var(--card)',
        boxShadow: selected ? '0 0 16px rgba(186, 151, 49, 0.35)' : '0 2px 8px rgba(0,0,0,0.15)',
        fontFamily: 'var(--font-main)',
        overflow: 'hidden',
        transition: 'all 0.18s ease',
      }}
    >
      {/* 4-Way Boundary Handles */}
      <MultiAnchorHandles nodeId={id} isSelected={selected} accentColor="#3b82f6" />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          background: 'color-mix(in srgb, #3b82f6 14%, var(--card))',
          borderBottom: isExpanded ? '1px solid var(--border)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers3 size={15} style={{ color: '#3b82f6' }} />
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--foreground)' }}>
              {d.label || 'Sequence Container'}
            </div>
            <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
              Executable Sequence Scope
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span
            style={{
              fontSize: '0.58rem',
              fontWeight: 700,
              padding: '1px 6px',
              borderRadius: 3,
              background: '#3b82f622',
              color: '#3b82f6',
              border: '1px solid #3b82f644',
            }}
          >
            {childCount} {childCount === 1 ? 'activity' : 'activities'}
          </span>
          <button
            type="button"
            data-testid={`btn-toggle-expand-${id}`}
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded(!isExpanded)
            }}
            title={isExpanded ? 'Collapse sequence' : 'Expand sequence'}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: '2px 4px',
              fontSize: '0.65rem',
            }}
          >
            {isExpanded ? '▼' : '▶'}
          </button>
        </div>
      </div>

      {/* Body when expanded */}
      {isExpanded && (
        <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {seqVars.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
              <Variable size={11} style={{ color: 'var(--accent, #BA9731)' }} />
              <span>{seqVars.length} sequence variables scoped</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <button
              type="button"
              data-testid={`btn-drilldown-${id}`}
              onClick={handleDrillDown}
              style={{
                flex: 1,
                padding: '4px 8px',
                background: 'color-mix(in srgb, #3b82f6 12%, transparent)',
                border: '1px solid #3b82f644',
                borderRadius: 4,
                color: '#3b82f6',
                fontSize: '0.64rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <span>Drill Down</span>
            </button>
            <button
              type="button"
              data-testid={`btn-extract-subflow-${id}`}
              onClick={handleExtractSubflow}
              title="Extract sequence into a reusable subflow"
              style={{
                padding: '4px 8px',
                background: 'var(--muted)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                color: 'var(--foreground)',
                fontSize: '0.64rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Extract Subflow
            </button>
            <button
              type="button"
              data-testid={`btn-dissolve-${id}`}
              onClick={handleDissolve}
              title="Dissolve sequence back into parent flow"
              style={{
                padding: '4px 8px',
                background: 'color-mix(in srgb, #ef4444 10%, transparent)',
                border: '1px solid #ef444444',
                borderRadius: 4,
                color: '#ef4444',
                fontSize: '0.64rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Dissolve
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
