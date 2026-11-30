import React, { useState, useEffect } from 'react'
import { Link2, X, ArrowRight } from 'lucide-react'

export interface ActivityConnectModalProps {
  isOpen: boolean
  sourceNodeId: string
  sourceNodeLabel: string
  availableNodes: Array<{ id: string; label: string; type?: string }>
  onConnect: (targetNodeId: string) => void
  onClose: () => void
}

export const ActivityConnectModal: React.FC<ActivityConnectModalProps> = ({
  isOpen,
  sourceNodeId,
  sourceNodeLabel,
  availableNodes,
  onConnect,
  onClose,
}) => {
  const [selectedTargetId, setSelectedTargetId] = useState<string>('')

  useEffect(() => {
    if (isOpen && availableNodes.length > 0) {
      setSelectedTargetId(availableNodes[0].id)
    }
  }, [isOpen, availableNodes])

  if (!isOpen) return null

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (selectedTargetId) {
        onConnect(selectedTargetId)
      }
    }
  }

  const handleConnect = () => {
    if (selectedTargetId) {
      onConnect(selectedTargetId)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="activity-connect-modal"
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          margin: '0 16px',
          background: 'var(--card, #1c1917)',
          border: '1px solid var(--border, #3f3f46)',
          borderTop: '3px solid #10b981',
          borderRadius: '12px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(16, 185, 129, 0.25)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          color: 'var(--foreground, #f4f4f5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border, #27272a)',
            background: 'color-mix(in srgb, var(--card) 95%, #000)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10b981',
              }}
            >
              <Link2 size={16} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>Connect Activity</h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: 'var(--muted-foreground, #a1a1aa)' }}>
                Create a sequence transition between canvas activities.
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="activity-connect-modal-close"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              padding: '6px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.03)',
              fontSize: '0.78rem',
            }}
          >
            <span style={{ color: 'var(--muted-foreground)' }}>From:</span>
            <span style={{ fontWeight: 700, color: 'var(--accent, #BA9731)' }}>{sourceNodeLabel || sourceNodeId}</span>
            <ArrowRight size={14} style={{ color: 'var(--muted-foreground)' }} />
            <span style={{ color: 'var(--muted-foreground)' }}>To target activity</span>
          </div>

          <div>
            <label
              htmlFor="activity-target-select"
              style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px' }}
            >
              Target Activity *
            </label>
            <select
              id="activity-target-select"
              data-testid="activity-target-select"
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                background: 'color-mix(in srgb, var(--card) 80%, #000)',
                border: '1px solid var(--border, #3f3f46)',
                color: 'var(--foreground, #f4f4f5)',
                fontSize: '0.82rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {availableNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label} ({n.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '8px',
            padding: '12px 20px',
            borderTop: '1px solid var(--border, #27272a)',
            background: 'color-mix(in srgb, var(--card) 95%, #000)',
          }}
        >
          <button
            type="button"
            data-testid="activity-connect-cancel-btn"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid var(--border, #3f3f46)',
              color: 'var(--foreground, #f4f4f5)',
              padding: '7px 14px',
              borderRadius: '6px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="activity-connect-confirm-btn"
            onClick={handleConnect}
            disabled={!selectedTargetId}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: '#10b981',
              border: 'none',
              color: '#fff',
              padding: '7px 16px',
              borderRadius: '6px',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: selectedTargetId ? 'pointer' : 'not-allowed',
              opacity: selectedTargetId ? 1 : 0.6,
            }}
          >
            <Link2 size={14} />
            Connect
          </button>
        </div>
      </div>
    </div>
  )
}
