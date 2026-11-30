import React, { useState, useEffect } from 'react'
import {
  Layers,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Play,
  X,
} from 'lucide-react'

export interface DebugRangeModalProps {
  isOpen: boolean
  selectedNodeIds: string[]
  nodes: Array<{ id: string; label?: string; data?: any }>
  edges: Array<{ source: string; target: string }>
  onConfirm: (mockInputs: Record<string, any>) => void
  onClose: () => void
}

export const DebugRangeModal: React.FC<DebugRangeModalProps> = ({
  isOpen,
  selectedNodeIds,
  nodes,
  edges,
  onConfirm,
  onClose,
}) => {
  const [isValidating, setIsValidating] = useState(false)
  const [validationResult, setValidationResult] = useState<{
    valid: boolean
    error: string | null
    required_inputs: string[]
    ordered_node_ids: string[]
  } | null>(null)
  const [mockInputs, setMockInputs] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!isOpen || selectedNodeIds.length === 0) return
    setIsValidating(true)

    fetch('/designer/debug/validate-range', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nodes,
        edges,
        selected_node_ids: selectedNodeIds,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setValidationResult(data)
        // Initialize mock inputs
        const initial: Record<string, string> = {}
        ;(data.required_inputs || []).forEach((inp: string) => {
          if (inp.toLowerCase().includes('amount')) initial[inp] = '1250.00'
          else if (inp.toLowerCase().includes('id')) initial[inp] = 'CLM-9092'
          else if (inp.toLowerCase().includes('status')) initial[inp] = 'NEW'
          else initial[inp] = 'sample_value'
        })
        setMockInputs(initial)
      })
      .catch((err) => {
        setValidationResult({
          valid: false,
          error: `Validation error: ${err.message}`,
          required_inputs: [],
          ordered_node_ids: [],
        })
      })
      .finally(() => setIsValidating(false))
  }, [isOpen, selectedNodeIds, nodes, edges])

  if (!isOpen) return null

  const getNodeLabel = (nodeId: string) => {
    const found = nodes.find((n) => n.id === nodeId)
    return found?.data?.label || found?.label || nodeId
  }

  const handleStart = () => {
    onConfirm(mockInputs)
  }

  return (
    <div
      data-testid="debug-range-modal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: 580,
          background: 'var(--card, #1A1A1A)',
          border: '1.5px solid var(--accent, #BA9731)',
          borderRadius: 10,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'fadeIn 0.2s ease',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={16} style={{ color: 'var(--accent, #BA9731)' }} />
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--foreground)' }}>
                Debug Selected Range
              </div>
              <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                Execute only the selected connected graph segment ({selectedNodeIds.length} activities)
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', padding: 4 }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Subgraph Sequence Card */}
          <div
            style={{
              background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '10px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <span style={{ fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--muted-foreground)' }}>
              Selected Execution Sequence ({selectedNodeIds.length} objects)
            </span>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              {(validationResult?.ordered_node_ids || selectedNodeIds).map((nid, i, arr) => (
                <React.Fragment key={nid}>
                  <div
                    style={{
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, var(--card))',
                      border: '1px solid var(--accent, #BA9731)',
                      borderRadius: 4,
                      padding: '3px 8px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: 'var(--foreground)',
                    }}
                  >
                    {getNodeLabel(nid)}
                  </div>
                  {i < arr.length - 1 && <ArrowRight size={11} style={{ color: 'var(--muted-foreground)' }} />}
                </React.Fragment>
              ))}
            </div>
            <div style={{ fontSize: '0.6rem', color: 'var(--muted-foreground)' }}>
              Note: Upstream unselected activities will NOT be silently executed.
            </div>
          </div>

          {/* Validation Status */}
          {isValidating ? (
            <div style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>
              Validating subgraph topology and dependency boundaries...
            </div>
          ) : validationResult?.valid ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 4,
                background: 'color-mix(in srgb, #10b981 12%, transparent)',
                border: '1px solid #10b981',
                color: '#10b981',
                fontSize: '0.68rem',
                fontWeight: 700,
              }}
            >
              <CheckCircle2 size={13} />
              <span>Subgraph is topologically valid and ready for isolated execution.</span>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 4,
                background: 'color-mix(in srgb, #ef4444 12%, transparent)',
                border: '1px solid #ef4444',
                color: '#ef4444',
                fontSize: '0.68rem',
                fontWeight: 700,
              }}
            >
              <AlertTriangle size={13} />
              <span>{validationResult?.error || 'Validation error in selected range'}</span>
            </div>
          )}

          {/* Required Upstream Mock Inputs */}
          {validationResult && validationResult.required_inputs.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--foreground)' }}>
                  Required Upstream Context Inputs ({validationResult.required_inputs.length})
                </span>
                <span style={{ fontSize: '0.6rem', color: 'var(--accent, #BA9731)' }}>
                  Supply mock or previously captured test data
                </span>
              </div>
              <div
                style={{
                  maxHeight: 140,
                  overflowY: 'auto',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  background: 'var(--card)',
                }}
              >
                {validationResult.required_inputs.map((inp) => (
                  <div key={inp} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <label style={{ fontSize: '0.68rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--foreground)' }}>
                      {inp}
                    </label>
                    <input
                      type="text"
                      value={mockInputs[inp] || ''}
                      onChange={(e) => setMockInputs((prev) => ({ ...prev, [inp]: e.target.value }))}
                      style={{
                        padding: '3px 8px',
                        background: 'var(--background)',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                        fontSize: '0.68rem',
                        fontFamily: 'monospace',
                        color: 'var(--foreground)',
                        width: 200,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '10px 18px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 10,
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--muted-foreground)',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="btn-start-range-debug"
            disabled={!validationResult?.valid}
            onClick={handleStart}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 16px',
              borderRadius: 6,
              background: validationResult?.valid ? 'var(--accent, #BA9731)' : 'var(--border)',
              border: 'none',
              color: validationResult?.valid ? '#000' : 'var(--muted-foreground)',
              fontSize: '0.74rem',
              fontWeight: 800,
              cursor: validationResult?.valid ? 'pointer' : 'not-allowed',
            }}
          >
            <Play size={13} fill={validationResult?.valid ? '#000' : 'none'} />
            <span>Start Range Debug</span>
          </button>
        </div>
      </div>
    </div>
  )
}
