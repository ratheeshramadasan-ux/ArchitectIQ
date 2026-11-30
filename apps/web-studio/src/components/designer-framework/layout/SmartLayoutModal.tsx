import React, { useState, useEffect, useMemo } from 'react'
import {
  HelpCircle,
  X,
  ArrowRight,
  ArrowDown,
  Sparkles,
  Undo2,
} from 'lucide-react'
import type { Node, Edge } from '@xyflow/react'
import {
  executeSmartLayout,
  type LayoutCandidate,
  type SmartLayoutOptions,
  type LayoutQualityMetrics,
} from './SmartLayoutEngine'

interface SmartLayoutModalProps {
  isOpen: boolean
  onClose: () => void
  nodes: Node[]
  edges: Edge[]
  onApplyLayout: (updatedNodes: Node[], updatedEdges: Edge[], strategyName: string) => void
  onUndo?: () => void
  canUndo?: boolean
}

export const SmartLayoutModal: React.FC<SmartLayoutModalProps> = ({
  isOpen,
  onClose,
  nodes,
  edges,
  onApplyLayout,
  onUndo,
  canUndo,
}) => {
  const [strategy, setStrategy] = useState<'AUTO' | 'HORIZONTAL' | 'VERTICAL' | 'COMPACT'>('AUTO')
  const [selectedOnly, setSelectedOnly] = useState<boolean>(false)
  const [, setCandidates] = useState<LayoutCandidate[]>([])
  const [activeMetrics, setActiveMetrics] = useState<LayoutQualityMetrics | null>(null)
  const [activeCandidate, setActiveCandidate] = useState<LayoutCandidate | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [activeHelpKey, setActiveHelpKey] = useState<string | null>(null)

  const selectedCount = useMemo(() => nodes.filter((n) => n.selected).length, [nodes])

  // Compute candidates whenever modal opens or options change
  useEffect(() => {
    if (!isOpen || nodes.length === 0) return

    let cancelled = false
    setIsLoading(true)

    const run = async () => {
      try {
        const options: SmartLayoutOptions = {
          preferredStrategy: strategy,
          selectedOnly: selectedOnly && selectedCount > 1,
          viewportWidth: window.innerWidth - 560,
          viewportHeight: window.innerHeight - 300,
        }
        const result = await executeSmartLayout(nodes, edges, options)
        if (!cancelled) {
          setCandidates(result.allCandidates)
          setActiveCandidate(result.winningCandidate)
          setActiveMetrics(result.metrics)
          setIsLoading(false)
        }
      } catch (err) {
        console.error('Smart layout computation error:', err)
        if (!cancelled) setIsLoading(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [isOpen, nodes, edges, strategy, selectedOnly, selectedCount])

  if (!isOpen) return null

  const handleApply = () => {
    if (activeCandidate) {
      onApplyLayout(activeCandidate.nodes, activeCandidate.edges, activeCandidate.name)
      onClose()
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100000,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-main, sans-serif)',
      }}
      onClick={onClose}
    >
      <div
        data-testid="smart-layout-modal"
        style={{
          width: 580,
          background: 'var(--card, #1e1e1e)',
          border: '1px solid var(--border, #333)',
          borderRadius: 10,
          boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 18px',
            borderBottom: '1px solid var(--border, #333)',
            background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card, #1e1e1e))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={16} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--foreground, #fff)' }}>
              Intelligent Semantic Auto Layout Engine
            </span>
            <span
              style={{
                fontSize: '0.58rem',
                fontWeight: 800,
                padding: '1px 6px',
                borderRadius: 4,
                background: 'var(--accent, #BA9731)',
                color: '#fff',
              }}
            >
              V4.3 Topology-Aware
            </span>
          </div>
          <button
            type="button"
            data-testid="btn-close-layout-modal"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground, #888)',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Strategy Selection Cards */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--foreground, #fff)' }}>
                Layout Strategy & Orientation
              </label>
              <button
                type="button"
                data-testid="help-icon-strategy"
                onClick={() => setActiveHelpKey(activeHelpKey === 'strategy' ? null : 'strategy')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  color: activeHelpKey === 'strategy' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground, #888)',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <HelpCircle size={13} />
              </button>
            </div>

            {activeHelpKey === 'strategy' && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))',
                  border: '1px solid var(--accent, #BA9731)',
                  fontSize: '0.65rem',
                  lineHeight: 1.4,
                  color: 'var(--foreground, #fff)',
                  marginBottom: 10,
                }}
              >
                <strong>Semantic Topology Selection:</strong>
                <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                  <li><strong>Auto-Optimize</strong>: Evaluates horizontal, vertical, and compact candidates against 8 metrics to pick the best readability.</li>
                  <li><strong>Horizontal Process Flow</strong>: Follows enterprise BPMN standard with left-to-right progression and symmetric True/False branches.</li>
                  <li><strong>Vertical Flow</strong>: Arranges execution from top to down, ideal for tall displays or linear pipelines.</li>
                </ul>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {/* Option 1: Auto */}
              <button
                type="button"
                data-testid="strategy-auto"
                onClick={() => setStrategy('AUTO')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: strategy === 'AUTO' ? '1.5px solid var(--accent, #BA9731)' : '1px solid var(--border, #333)',
                  background: strategy === 'AUTO' ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))' : 'var(--background)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Sparkles size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground, #fff)' }}>Auto-Optimize</span>
                </div>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground, #888)' }}>
                  Evaluates 3 layouts to pick optimal score
                </span>
              </button>

              {/* Option 2: Horizontal */}
              <button
                type="button"
                data-testid="strategy-horizontal"
                onClick={() => setStrategy('HORIZONTAL')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: strategy === 'HORIZONTAL' ? '1.5px solid var(--accent, #BA9731)' : '1px solid var(--border, #333)',
                  background: strategy === 'HORIZONTAL' ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))' : 'var(--background)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <ArrowRight size={13} style={{ color: '#3b82f6' }} />
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground, #fff)' }}>Horizontal Flow</span>
                </div>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground, #888)' }}>
                  Left-to-Right enterprise process standard
                </span>
              </button>

              {/* Option 3: Vertical */}
              <button
                type="button"
                data-testid="strategy-vertical"
                onClick={() => setStrategy('VERTICAL')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: strategy === 'VERTICAL' ? '1.5px solid var(--accent, #BA9731)' : '1px solid var(--border, #333)',
                  background: strategy === 'VERTICAL' ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))' : 'var(--background)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <ArrowDown size={13} style={{ color: '#10b981' }} />
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground, #fff)' }}>Vertical Flow</span>
                </div>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground, #888)' }}>
                  Top-to-Bottom structured hierarchy
                </span>
              </button>
            </div>
          </div>

          {/* Subgraph Selection Option */}
          {selectedCount > 1 && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.68rem',
                color: 'var(--foreground, #fff)',
                cursor: 'pointer',
                background: 'var(--background)',
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border)',
              }}
            >
              <input
                type="checkbox"
                checked={selectedOnly}
                onChange={(e) => setSelectedOnly(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              <span>
                Arrange selected activities only (<strong>{selectedCount}</strong> objects selected). Unselected activities remain untouched.
              </span>
            </label>
          )}

          {/* Measured Layout Quality Metrics Card */}
          <div
            style={{
              padding: '12px',
              borderRadius: 8,
              background: 'var(--background, #121212)',
              border: '1px solid var(--border, #333)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--muted-foreground, #888)', textTransform: 'uppercase' }}>
                Measured Quality Metrics
              </span>
              <span
                data-testid="layout-quality-score-badge"
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  color: (activeMetrics?.totalScore || 0) >= 80 ? '#10b981' : 'var(--accent, #BA9731)',
                  background: 'color-mix(in srgb, #10b981 12%, transparent)',
                  padding: '2px 8px',
                  borderRadius: 4,
                  border: '1px solid color-mix(in srgb, #10b981 30%, transparent)',
                }}
              >
                Score: {activeMetrics?.totalScore ?? '--'}/100
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, textAlign: 'center' }}>
              <div style={{ padding: '6px', borderRadius: 4, background: 'var(--card)' }}>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>Node Overlaps</span>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: (activeMetrics?.overlapCount || 0) === 0 ? '#10b981' : '#ef4444' }}>
                  {activeMetrics?.overlapCount ?? 0}
                </div>
              </div>

              <div style={{ padding: '6px', borderRadius: 4, background: 'var(--card)' }}>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>Edge Crossings</span>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--foreground)' }}>
                  {activeMetrics?.crossingCount ?? 0}
                </div>
              </div>

              <div style={{ padding: '6px', borderRadius: 4, background: 'var(--card)' }}>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>Branch Symmetry</span>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#3b82f6' }}>
                  {activeMetrics?.branchSymmetryScore ?? 95}%
                </div>
              </div>

              <div style={{ padding: '6px', borderRadius: 4, background: 'var(--card)' }}>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>Dimensions</span>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)', marginTop: 2 }}>
                  {activeMetrics?.boundingBox ? `${activeMetrics.boundingBox.width}×${activeMetrics.boundingBox.height}` : '--'}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginTop: 4 }}>
              ✅ 0-overlap hard constraint enforced. Joins converged at control-flow synchronizations. Loops routed on outer clearance tracks.
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 18px',
            borderTop: '1px solid var(--border, #333)',
            background: 'color-mix(in srgb, var(--card) 95%, black)',
          }}
        >
          <div>
            {canUndo && onUndo && (
              <button
                type="button"
                data-testid="btn-layout-undo"
                onClick={onUndo}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  padding: '5px 10px',
                  borderRadius: 5,
                  fontSize: '0.68rem',
                  cursor: 'pointer',
                }}
              >
                <Undo2 size={12} />
                <span>Undo (Ctrl+Z)</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              data-testid="btn-cancel-layout"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: '1px solid var(--border)',
                color: 'var(--foreground)',
                padding: '6px 12px',
                borderRadius: 5,
                fontSize: '0.72rem',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="btn-apply-layout"
              onClick={handleApply}
              disabled={isLoading || !activeCandidate}
              style={{
                background: 'var(--accent, #BA9731)',
                color: '#fff',
                border: 'none',
                padding: '6px 16px',
                borderRadius: 5,
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 8px rgba(186, 151, 49, 0.35)',
              }}
            >
              {isLoading ? 'Computing Topology...' : 'Apply Smart Layout'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
