import React, { useState, useEffect, useRef } from 'react'
import { MessageSquare, X, Check, Trash2, CheckCircle2 } from 'lucide-react'
import type { FlowComment } from '../flow-studio/SemanticNodeRenderers'

export interface ActivityCommentModalProps {
  isOpen: boolean
  nodeId: string
  nodeLabel: string
  existingComment?: string
  existingComments?: FlowComment[]
  onSave: (commentText: string, isResolved: boolean) => void
  onDelete?: () => void
  onClose: () => void
}

export const ActivityCommentModal: React.FC<ActivityCommentModalProps> = ({
  isOpen,
  nodeId,
  nodeLabel,
  existingComment = '',
  existingComments = [],
  onSave,
  onDelete,
  onClose,
}) => {
  const [commentText, setCommentText] = useState(existingComment)
  const [isResolved, setIsResolved] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (isOpen) {
      setCommentText(existingComment)
      const lastComment = existingComments && existingComments.length > 0 ? existingComments[0] : null
      setIsResolved(Boolean(lastComment?.resolved))
      // Focus textarea on modal open
      setTimeout(() => {
        textareaRef.current?.focus()
        textareaRef.current?.select()
      }, 50)
    }
  }, [isOpen, existingComment, existingComments])

  if (!isOpen) return null

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      onSave(commentText.trim(), isResolved)
    }
  }

  const handleSave = () => {
    onSave(commentText.trim(), isResolved)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-comment-modal-title"
      data-testid="activity-comment-modal"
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
        animation: 'fadeIn 0.15s ease-out',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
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
        {/* Modal Header */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: 'rgba(14, 165, 233, 0.15)',
                border: '1px solid rgba(14, 165, 233, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0ea5e9',
              }}
            >
              <MessageSquare size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3
                  id="activity-comment-modal-title"
                  style={{
                    margin: 0,
                    fontSize: '1rem',
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                  }}
                >
                  Activity Comment & Notes
                </h3>
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: 'rgba(186, 151, 49, 0.15)',
                    border: '1px solid rgba(186, 151, 49, 0.3)',
                    color: 'var(--accent, #BA9731)',
                    fontWeight: 600,
                    fontFamily: 'var(--font-mono, monospace)',
                  }}
                >
                  {nodeLabel || nodeId}
                </span>
              </div>
              <p
                style={{
                  margin: '3px 0 0',
                  fontSize: '0.75rem',
                  color: 'var(--muted-foreground, #a1a1aa)',
                }}
              >
                Attach design notes, requirements, or review comments within ArchitectIQ.
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="activity-comment-modal-close"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground, #a1a1aa)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s, color 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'
              e.currentTarget.style.color = 'var(--foreground, #fff)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'var(--muted-foreground, #a1a1aa)'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label
              htmlFor="activity-comment-textarea"
              style={{
                display: 'block',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--foreground, #f4f4f5)',
                marginBottom: '6px',
              }}
            >
              Comment / Note Text
            </label>
            <textarea
              id="activity-comment-textarea"
              ref={textareaRef}
              data-testid="activity-comment-textarea"
              rows={5}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="e.g. Requires approval before executing downstream payment transfers. Review logic with compliance team..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '8px',
                background: 'color-mix(in srgb, var(--card) 80%, #000)',
                border: '1px solid var(--border, #3f3f46)',
                color: 'var(--foreground, #f4f4f5)',
                fontSize: '0.82rem',
                lineHeight: 1.5,
                resize: 'vertical',
                outline: 'none',
                fontFamily: 'var(--font-main)',
                transition: 'border-color 0.15s, box-shadow 0.15s',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent, #BA9731)'
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(186, 151, 49, 0.2)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--border, #3f3f46)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: '4px',
                fontSize: '0.68rem',
                color: 'var(--muted-foreground, #a1a1aa)',
              }}
            >
              <span>Tip: Press Ctrl+Enter to save quickly</span>
              <span>{commentText.length} characters</span>
            </div>
          </div>

          {/* Status & Options */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border, #27272a)',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.78rem',
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <input
                type="checkbox"
                data-testid="activity-comment-resolved-checkbox"
                checked={isResolved}
                onChange={(e) => setIsResolved(e.target.checked)}
                style={{
                  width: '15px',
                  height: '15px',
                  accentColor: '#10b981',
                  cursor: 'pointer',
                }}
              />
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={13} color={isResolved ? '#10b981' : 'var(--muted-foreground)'} />
                Mark comment thread as resolved
              </span>
            </label>
            <span style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>
              Visible in canvas badge
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderTop: '1px solid var(--border, #27272a)',
            background: 'color-mix(in srgb, var(--card) 95%, #000)',
          }}
        >
          <div>
            {existingComment && onDelete && (
              <button
                type="button"
                data-testid="activity-comment-delete-btn"
                onClick={onDelete}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'transparent',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#ef4444',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'
                  e.currentTarget.style.borderColor = '#ef4444'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                  e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)'
                }}
              >
                <Trash2 size={13} />
                Delete Note
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              data-testid="activity-comment-cancel-btn"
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
                transition: 'background 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent'
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="activity-comment-save-btn"
              onClick={handleSave}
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
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(186, 151, 49, 0.3)',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.filter = 'brightness(1.1)'
                e.currentTarget.style.boxShadow = '0 3px 12px rgba(186, 151, 49, 0.45)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.filter = 'brightness(1)'
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(186, 151, 49, 0.3)'
              }}
            >
              <Check size={14} />
              Save Comment
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
