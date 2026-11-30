import React, { useState } from 'react'
import {
  Layers,
  GitFork,
  X,
  CheckCircle2,
  Boxes,
} from 'lucide-react'
import type {
  GroupExecutionMode,
  GroupFailurePolicy,
  GroupCompletionPolicy,
  CompositeGroupData,
} from './CompositeGroupDefinition'

export interface CreateGroupModalProps {
  isOpen: boolean
  selectedNodeIds: string[]
  selectedNodeLabels: string[]
  onClose: () => void
  onCreateGroup: (config: Partial<CompositeGroupData>) => void
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  isOpen,
  selectedNodeIds,
  selectedNodeLabels,
  onClose,
  onCreateGroup,
}) => {
  const [groupName, setGroupName] = useState<string>(() => {
    if (selectedNodeLabels.length > 0) {
      return `${selectedNodeLabels[0]} & Coordinated Tasks`
    }
    return 'Composite Orchestration Group'
  })
  const [executionMode, setExecutionMode] = useState<GroupExecutionMode>('sequential')
  const [failurePolicy, setFailurePolicy] = useState<GroupFailurePolicy>('FAIL_GROUP')
  const [completionPolicy, setCompletionPolicy] = useState<GroupCompletionPolicy>('WAIT_ALL')
  const [maxConcurrency, setMaxConcurrency] = useState<number>(4)

  if (!isOpen) return null

  const handleReset = () => {
    setGroupName(selectedNodeLabels[0] ? `${selectedNodeLabels[0]} & Coordinated Tasks` : 'Composite Orchestration Group')
    setExecutionMode('sequential')
    setFailurePolicy('FAIL_GROUP')
    setCompletionPolicy('WAIT_ALL')
    setMaxConcurrency(4)
  }

  const handleCreate = () => {
    onCreateGroup({
      label: groupName.trim() || 'Composite Group',
      executionMode,
      failurePolicy,
      completionPolicy,
      maxConcurrency,
      childNodeIds: selectedNodeIds,
    })
  }

  return (
    <div
      data-testid="create-group-popover-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1050,
        background: 'rgba(0, 0, 0, 0.45)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        data-testid="create-group-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-group-title"
        style={{
          width: 440,
          maxWidth: '92vw',
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.28)',
          fontFamily: 'var(--font-main)',
          color: 'var(--foreground)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'fadeIn 0.15s ease-out',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderBottom: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 4,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent, #BA9731)',
              }}
            >
              <Boxes size={14} />
            </div>
            <div>
              <h3
                id="create-group-title"
                style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.01em' }}
              >
                Create Group
              </h3>
              <p style={{ margin: '1px 0 0', fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                Encapsulate {selectedNodeIds.length} activities into a functional orchestration unit
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="btn-close-create-group"
            onClick={onClose}
            title="Cancel and close"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Design Preview Card */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 10px',
              borderRadius: 6,
              background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
              border: '1px solid var(--border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 34,
                height: 34,
                borderRadius: 6,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                color: 'var(--accent, #BA9731)',
                flexShrink: 0,
              }}
            >
              {executionMode === 'sequential' ? <Layers size={18} /> : <GitFork size={18} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                  {executionMode === 'sequential' ? 'Sequential Group Preview' : 'Parallel Group Preview'}
                </span>
                <span
                  style={{
                    fontSize: '0.55rem',
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 3,
                    background: 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)',
                    color: 'var(--accent, #BA9731)',
                  }}
                >
                  {selectedNodeIds.length} Activities
                </span>
              </div>
              <div
                style={{
                  fontSize: '0.62rem',
                  color: 'var(--muted-foreground)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  marginTop: 2,
                }}
              >
                {executionMode === 'sequential'
                  ? 'Activities execute sequentially in dependency order with variable scoping.'
                  : `Independent branches execute concurrently (Max concurrency: ${maxConcurrency}).`}
              </div>
            </div>
          </div>

          {/* Group Name Input */}
          <div>
            <label
              htmlFor="group-name-input"
              style={{
                display: 'block',
                fontSize: '0.68rem',
                fontWeight: 600,
                color: 'var(--foreground)',
                marginBottom: 4,
              }}
            >
              Group Name
            </label>
            <input
              id="group-name-input"
              data-testid="group-name-input"
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g. Customer Validation Group"
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: 4,
                background: 'var(--background)',
                border: '1px solid var(--border)',
                color: 'var(--foreground)',
                fontSize: '0.72rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Execution Mode Selector */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 6,
              }}
            >
              <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--foreground)' }}>
                Execution Mode
              </label>
              <span style={{ fontSize: '0.60rem', color: 'var(--muted-foreground)' }}>
                Canonical execution strategy
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {/* Sequential Card */}
              <button
                type="button"
                data-testid="mode-sequential-btn"
                onClick={() => setExecutionMode('sequential')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border:
                    executionMode === 'sequential'
                      ? '1.5px solid var(--accent, #BA9731)'
                      : '1px solid var(--border)',
                  background:
                    executionMode === 'sequential'
                      ? 'color-mix(in srgb, var(--accent, #BA9731) 10%, var(--card))'
                      : 'var(--card)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
                  <Layers
                    size={13}
                    style={{
                      color:
                        executionMode === 'sequential'
                          ? 'var(--accent, #BA9731)'
                          : 'var(--muted-foreground)',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.70rem',
                      fontWeight: 700,
                      color:
                        executionMode === 'sequential'
                          ? 'var(--accent, #BA9731)'
                          : 'var(--foreground)',
                    }}
                  >
                    Sequential
                  </span>
                </div>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)', lineHeight: 1.25 }}>
                  Execute activities according to their dependencies.
                </span>
              </button>

              {/* Parallel Card */}
              <button
                type="button"
                data-testid="mode-parallel-btn"
                onClick={() => setExecutionMode('parallel')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border:
                    executionMode === 'parallel'
                      ? '1.5px solid var(--accent, #BA9731)'
                      : '1px solid var(--border)',
                  background:
                    executionMode === 'parallel'
                      ? 'color-mix(in srgb, var(--accent, #BA9731) 10%, var(--card))'
                      : 'var(--card)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
                  <GitFork
                    size={13}
                    style={{
                      color:
                        executionMode === 'parallel'
                          ? 'var(--accent, #BA9731)'
                          : 'var(--muted-foreground)',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.70rem',
                      fontWeight: 700,
                      color:
                        executionMode === 'parallel'
                          ? 'var(--accent, #BA9731)'
                          : 'var(--foreground)',
                    }}
                  >
                    Parallel
                  </span>
                </div>
                <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)', lineHeight: 1.25 }}>
                  Execute independent branches concurrently.
                </span>
              </button>
            </div>
          </div>

          {/* Parallel Concurrency & Completion Settings (if Parallel is selected) */}
          {executionMode === 'parallel' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                padding: '8px',
                borderRadius: 5,
                background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--foreground)', display: 'block', marginBottom: 3 }}>
                  Completion Policy
                </label>
                <select
                  data-testid="completion-policy-select"
                  value={completionPolicy}
                  onChange={(e) => setCompletionPolicy(e.target.value as GroupCompletionPolicy)}
                  style={{
                    width: '100%',
                    padding: '4px',
                    borderRadius: 3,
                    background: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    fontSize: '0.64rem',
                  }}
                >
                  <option value="WAIT_ALL">Wait for All</option>
                  <option value="ALL_SUCCESSFUL">All Successful</option>
                  <option value="FIRST_SUCCESSFUL">First Successful</option>
                  <option value="FIRST_COMPLETED">First Completed</option>
                  <option value="MIN_SUCCESSFUL">Minimum Successful</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--foreground)', display: 'block', marginBottom: 3 }}>
                  Max Concurrency
                </label>
                <input
                  type="number"
                  min={1}
                  max={32}
                  value={maxConcurrency}
                  onChange={(e) => setMaxConcurrency(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  style={{
                    width: '100%',
                    padding: '4px',
                    borderRadius: 3,
                    background: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    fontSize: '0.64rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
          )}

          {/* Failure Policy Selection */}
          <div>
            <label
              htmlFor="failure-policy-select"
              style={{
                display: 'block',
                fontSize: '0.68rem',
                fontWeight: 600,
                color: 'var(--foreground)',
                marginBottom: 4,
              }}
            >
              Failure Policy
            </label>
            <select
              id="failure-policy-select"
              data-testid="failure-policy-select"
              value={failurePolicy}
              onChange={(e) => setFailurePolicy(e.target.value as GroupFailurePolicy)}
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: 4,
                background: 'var(--background)',
                border: '1px solid var(--border)',
                color: 'var(--foreground)',
                fontSize: '0.70rem',
                outline: 'none',
              }}
            >
              <option value="FAIL_GROUP">Fail group and apply parent policy</option>
              <option value="CONTINUE_INDEPENDENT">Continue independent branches</option>
              <option value="COLLECT_FAILURES">Collect failures and continue</option>
              <option value="COMPENSATE">Trigger compensation handlers on failure</option>
            </select>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderTop: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          }}
        >
          <button
            type="button"
            data-testid="btn-reset-create-group"
            onClick={handleReset}
            style={{
              padding: '4px 10px',
              borderRadius: 4,
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--muted-foreground)',
              fontSize: '0.68rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reset
          </button>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              data-testid="btn-cancel-create-group"
              onClick={onClose}
              style={{
                padding: '4px 12px',
                borderRadius: 4,
                background: 'transparent',
                border: '1px solid var(--border)',
                color: 'var(--foreground)',
                fontSize: '0.68rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="btn-submit-create-group"
              onClick={handleCreate}
              style={{
                padding: '4px 14px',
                borderRadius: 4,
                background: 'var(--accent, #BA9731)',
                border: 'none',
                color: '#fff',
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <CheckCircle2 size={12} />
              <span>Create Group</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
