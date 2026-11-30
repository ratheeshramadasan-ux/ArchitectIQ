import React, { useState, useEffect, useRef } from 'react'
import { Edit3, X, Check } from 'lucide-react'

export interface ActivityRenameModalProps {
  isOpen: boolean
  nodeId: string
  currentLabel: string
  onRename: (newLabel: string) => void
  onClose: () => void
}

export const ActivityRenameModal: React.FC<ActivityRenameModalProps> = ({
  isOpen,
  nodeId,
  currentLabel,
  onRename,
  onClose,
}) => {
  const [label, setLabel] = useState(currentLabel)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setLabel(currentLabel)
      setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 50)
    }
  }, [isOpen, currentLabel])

  if (!isOpen) return null

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (label.trim()) {
        onRename(label.trim())
      }
    }
  }

  const handleSave = () => {
    if (label.trim()) {
      onRename(label.trim())
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="activity-rename-modal"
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
          maxWidth: '440px',
          margin: '0 16px',
          background: 'var(--card, #1c1917)',
          border: '1px solid var(--border, #3f3f46)',
          borderTop: '3px solid var(--accent, #BA9731)',
          borderRadius: '12px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(186, 151, 49, 0.25)',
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
                background: 'rgba(186, 151, 49, 0.15)',
                border: '1px solid rgba(186, 151, 49, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent, #BA9731)',
              }}
            >
              <Edit3 size={16} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>Rename Activity</h3>
                <span style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' }}>({nodeId})</span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: 'var(--muted-foreground, #a1a1aa)' }}>
                Update the display name of this activity on the canvas.
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="activity-rename-modal-close"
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

        <div style={{ padding: '20px' }}>
          <label
            htmlFor="activity-rename-input"
            style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px' }}
          >
            Activity Name *
          </label>
          <input
            id="activity-rename-input"
            ref={inputRef}
            data-testid="activity-rename-input"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '9px 12px',
              borderRadius: '8px',
              background: 'color-mix(in srgb, var(--card) 80%, #000)',
              border: '1px solid var(--border, #3f3f46)',
              color: 'var(--foreground, #f4f4f5)',
              fontSize: '0.85rem',
              outline: 'none',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent, #BA9731)'
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'var(--border, #3f3f46)'
            }}
          />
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
            data-testid="activity-rename-cancel-btn"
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
            data-testid="activity-rename-save-btn"
            onClick={handleSave}
            disabled={!label.trim() || label.trim() === currentLabel}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--accent, #BA9731)',
              border: 'none',
              color: '#1a1400',
              padding: '7px 16px',
              borderRadius: '6px',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: (!label.trim() || label.trim() === currentLabel) ? 'not-allowed' : 'pointer',
              opacity: (!label.trim() || label.trim() === currentLabel) ? 0.6 : 1,
            }}
          >
            <Check size={14} />
            Update Name
          </button>
        </div>
      </div>
    </div>
  )
}
