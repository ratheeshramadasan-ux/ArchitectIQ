import React, { useState } from 'react'
import {
  Circle,
  Plus,
  Trash2,
  Check,
  Edit2,
} from 'lucide-react'
import type { BreakpointConfig } from './FlowDebugState'

export interface DebugBreakpointsPanelProps {
  breakpoints: Record<string, BreakpointConfig>
  nodes: Array<{ id: string; label?: string; data?: any }>
  onToggleBreakpoint: (nodeId: string, enabled: boolean) => void
  onUpdateCondition: (nodeId: string, condition: string) => void
  onDeleteBreakpoint: (nodeId: string) => void
  onAddBreakpoint: (nodeId: string, condition?: string) => void
}

export const DebugBreakpointsPanel: React.FC<DebugBreakpointsPanelProps> = ({
  breakpoints,
  nodes,
  onToggleBreakpoint,
  onUpdateCondition,
  onDeleteBreakpoint,
  onAddBreakpoint,
}) => {
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [tempCond, setTempCond] = useState<string>('')
  const [selectedAddNodeId, setSelectedAddNodeId] = useState<string>('')

  const bpList = Object.values(breakpoints)

  const getNodeLabel = (nodeId: string) => {
    const found = nodes.find((n) => n.id === nodeId)
    return found?.data?.label || found?.label || nodeId
  }

  const handleStartEdit = (bp: BreakpointConfig) => {
    setEditingNodeId(bp.nodeId)
    setTempCond(bp.condition || '')
  }

  const handleSaveCondition = (nodeId: string) => {
    onUpdateCondition(nodeId, tempCond)
    setEditingNodeId(null)
  }

  const handleAdd = () => {
    if (selectedAddNodeId) {
      onAddBreakpoint(selectedAddNodeId)
      setSelectedAddNodeId('')
    }
  }

  return (
    <div
      data-testid="debug-breakpoints-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 8,
        fontSize: '0.72rem',
        color: 'var(--foreground)',
      }}
    >
      {/* 1. TOP HEADER & QUICK ADD */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Circle size={12} fill="#ef4444" color="#ef4444" />
          <span style={{ fontWeight: 800, fontSize: '0.72rem' }}>
            Active Breakpoints ({bpList.length})
          </span>
          <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
            Execution automatically suspends before target activity
          </span>
        </div>

        {/* Quick Add Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <select
            value={selectedAddNodeId}
            onChange={(e) => setSelectedAddNodeId(e.target.value)}
            style={{
              background: 'var(--card)',
              color: 'var(--foreground)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              fontSize: '0.66rem',
              padding: '2px 6px',
            }}
          >
            <option value="">Select activity to break...</option>
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.data?.label || n.label || n.id}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedAddNodeId}
            onClick={handleAdd}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '3px 8px',
              borderRadius: 4,
              background: selectedAddNodeId ? 'var(--accent, #BA9731)' : 'var(--card)',
              border: 'none',
              color: selectedAddNodeId ? '#000' : 'var(--muted-foreground)',
              fontWeight: 700,
              fontSize: '0.66rem',
              cursor: selectedAddNodeId ? 'pointer' : 'not-allowed',
            }}
          >
            <Plus size={11} />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* 2. BREAKPOINTS TABLE */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          border: '1px solid var(--border)',
          borderRadius: 6,
          background: 'var(--card)',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.68rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))', color: 'var(--muted-foreground)', fontSize: '0.62rem' }}>
              <th style={{ width: 32, padding: '6px 8px' }}>Active</th>
              <th style={{ padding: '6px 8px' }}>Activity Node</th>
              <th style={{ padding: '6px 8px' }}>Conditional Expression</th>
              <th style={{ width: 70, padding: '6px 8px' }}>Hit Count</th>
              <th style={{ width: 40, padding: '6px 8px' }}>Delete</th>
            </tr>
          </thead>
          <tbody>
            {bpList.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)' }}>
                  No breakpoints set. Click the red circle badge on any canvas node or select from the dropdown above.
                </td>
              </tr>
            ) : (
              bpList.map((bp) => {
                const nodeLabel = getNodeLabel(bp.nodeId)
                const isEditing = editingNodeId === bp.nodeId

                return (
                  <tr
                    key={bp.nodeId}
                    data-testid={`breakpoint-row-${bp.nodeId}`}
                    style={{
                      borderBottom: '1px solid color-mix(in srgb, var(--border) 40%, transparent)',
                    }}
                  >
                    {/* Enabled checkbox */}
                    <td style={{ padding: '6px 8px' }}>
                      <input
                        type="checkbox"
                        checked={bp.enabled}
                        onChange={(e) => onToggleBreakpoint(bp.nodeId, e.target.checked)}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>

                    {/* Node Name */}
                    <td style={{ padding: '6px 8px', fontWeight: 800 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Circle size={8} fill={bp.enabled ? '#ef4444' : 'var(--muted-foreground)'} color="none" />
                        <span>{nodeLabel}</span>
                        <span style={{ fontSize: '0.58rem', fontFamily: 'monospace', color: 'var(--muted-foreground)' }}>
                          ({bp.nodeId})
                        </span>
                      </div>
                    </td>

                    {/* Condition */}
                    <td style={{ padding: '6px 8px' }}>
                      {isEditing ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type="text"
                            placeholder="e.g. TotalAmount > 1000"
                            value={tempCond}
                            onChange={(e) => setTempCond(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveCondition(bp.nodeId)
                              if (e.key === 'Escape') setEditingNodeId(null)
                            }}
                            autoFocus
                            style={{
                              padding: '2px 6px',
                              fontSize: '0.66rem',
                              fontFamily: 'monospace',
                              background: 'var(--background)',
                              border: '1px solid var(--accent, #BA9731)',
                              color: 'var(--foreground)',
                              borderRadius: 3,
                              width: 180,
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveCondition(bp.nodeId)}
                            style={{ background: 'var(--accent, #BA9731)', border: 'none', color: '#000', borderRadius: 3, padding: '2px 4px', cursor: 'pointer' }}
                          >
                            <Check size={10} />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => handleStartEdit(bp)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            cursor: 'pointer',
                            color: bp.condition ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                            fontFamily: bp.condition ? 'monospace' : 'inherit',
                            fontStyle: bp.condition ? 'normal' : 'italic',
                          }}
                        >
                          <span>{bp.condition || 'Always break (click to add condition)'}</span>
                          <Edit2 size={9} style={{ opacity: 0.6 }} />
                        </div>
                      )}
                    </td>

                    {/* Hit Count */}
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: 'var(--muted-foreground)' }}>
                      {bp.hitCount || 0} hits
                    </td>

                    {/* Delete */}
                    <td style={{ padding: '6px 8px' }}>
                      <button
                        type="button"
                        onClick={() => onDeleteBreakpoint(bp.nodeId)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: 2 }}
                        title="Remove breakpoint"
                      >
                        <Trash2 size={11} />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
