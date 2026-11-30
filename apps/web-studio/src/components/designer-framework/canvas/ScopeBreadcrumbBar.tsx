import React, { useState, useMemo } from 'react'
import type { ScopeFocusEntry } from './scopeNavigation'
import {
  getScopeSections,
  getScopeDepthPolicy,
  buildScopeTree,
  type ScopeHierarchyNode,
} from '../UniversalScopeContract'
import { FolderTree, ChevronDown, AlertTriangle, X, SlidersHorizontal } from 'lucide-react'

interface Props {
  scopeStack: ScopeFocusEntry[]
  onSelectMainCanvas: () => void
  onJumpToDepth: (index: number) => void
  onStepBack: () => void
  onFitMainCanvas: () => void
  onSelectBranch?: (branch: any) => void
  currentBranch?: string
  allNodes?: any[]
  children?: React.ReactNode
  onOpenCanvasProperties?: () => void
}

export const ScopeBreadcrumbBar: React.FC<Props> = ({
  scopeStack,
  onSelectMainCanvas,
  onJumpToDepth,
  onStepBack,
  onFitMainCanvas,
  onSelectBranch,
  currentBranch = 'TRY',
  allNodes = [],
  children,
  onOpenCanvasProperties,
}) => {
  const [isOverflowOpen, setIsOverflowOpen] = useState(false)
  const [isScopeExplorerOpen, setIsScopeExplorerOpen] = useState(false)

  const isInsideScope = scopeStack.length > 0
  const activeEntry = isInsideScope ? scopeStack[scopeStack.length - 1] : null
  const scopeSections = activeEntry ? getScopeSections(activeEntry.scopeLabel) : ['BODY']
  const activeScopeBranch = activeEntry?.branch || currentBranch || (scopeSections[0] || 'BODY')
  const hasMultipleSections = scopeSections.length > 1

  const policy = getScopeDepthPolicy()
  const currentDepth = scopeStack.length + 1
  const isWarningDepth = currentDepth > policy.maintainabilityWarningThreshold

  // Truncation calculation: if more than 3 scope levels, collapse intermediate ancestors into dropdown
  const shouldTruncate = scopeStack.length > 3
  const truncatedAncestors = useMemo(() => {
    if (!shouldTruncate) return []
    // Keep first (idx 0) or collapse idx 0..(length - 3)
    return scopeStack.slice(0, scopeStack.length - 2).map((entry, originalIdx) => ({
      entry,
      idx: originalIdx,
      level: originalIdx + 2,
    }))
  }, [shouldTruncate, scopeStack])

  const visibleEndEntries = useMemo(() => {
    if (!shouldTruncate) {
      return scopeStack.map((entry, idx) => ({ entry, idx, level: idx + 2 }))
    }
    // Return last 2 entries
    return [
      { entry: scopeStack[scopeStack.length - 2], idx: scopeStack.length - 2, level: scopeStack.length },
      { entry: scopeStack[scopeStack.length - 1], idx: scopeStack.length - 1, level: scopeStack.length + 1 },
    ]
  }, [shouldTruncate, scopeStack])

  // Hierarchical scope tree for Scope Explorer modal
  const scopeTree = useMemo(() => {
    if (!isScopeExplorerOpen) return null
    return buildScopeTree(allNodes)
  }, [isScopeExplorerOpen, allNodes])

  const renderScopeTreeNode = (node: ScopeHierarchyNode) => {
    const isCurrentActive =
      (node.id === 'root' && !isInsideScope) ||
      (activeEntry && activeEntry.scopeNodeId === node.id)

    return (
      <div key={node.id} style={{ marginLeft: node.depth > 1 ? 16 : 0, marginTop: 4 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '5px 8px',
            borderRadius: 6,
            background: isCurrentActive
              ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, var(--card))'
              : 'var(--card)',
            border: isCurrentActive
              ? '1px solid var(--accent, #BA9731)'
              : '1px solid var(--border)',
            fontSize: '0.72rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: '0.60rem',
                fontWeight: 800,
                padding: '1px 5px',
                borderRadius: 3,
                background: node.depth > 10 ? '#f59e0b22' : 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                color: node.depth > 10 ? '#f59e0b' : 'var(--accent, #BA9731)',
                border: node.depth > 10 ? '1px solid #f59e0b66' : '1px solid color-mix(in srgb, var(--accent, #BA9731) 40%, transparent)',
              }}
            >
              L{node.depth}
            </span>
            <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>{node.label}</span>
            <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
              ({node.childCount} {node.childCount === 1 ? 'activity' : 'activities'})
            </span>
          </div>

          <div>
            {node.id === 'root' ? (
              <button
                type="button"
                onClick={() => {
                  onSelectMainCanvas()
                  setIsScopeExplorerOpen(false)
                }}
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                }}
              >
                Go to Root
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  // Find index in current scopeStack if it's an ancestor
                  const stackIdx = scopeStack.findIndex((s) => s.scopeNodeId === node.id)
                  if (stackIdx >= 0) {
                    onJumpToDepth(stackIdx)
                  } else {
                    // Dispatch drill-down to jump directly
                    window.dispatchEvent(
                      new CustomEvent('architectiq:drill_into_scope', {
                        detail: { containerId: node.id, label: node.label },
                      })
                    )
                  }
                  setIsScopeExplorerOpen(false)
                }}
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--accent, #BA9731)',
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                  color: 'var(--accent, #BA9731)',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: 600,
                }}
              >
                {isCurrentActive ? 'Active' : 'Open Canvas ↗'}
              </button>
            )}
          </div>
        </div>

        {node.children && node.children.map(renderScopeTreeNode)}
      </div>
    )
  }

  return (
    <>
      <div
        data-testid="canvas-scope-breadcrumb-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '5px 12px',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--card) 92%, transparent)',
          backdropFilter: 'blur(8px)',
          fontSize: '0.75rem',
          fontFamily: 'var(--font-main)',
          zIndex: 20,
          position: 'relative',
        }}
      >
        <nav
          aria-label="Canvas Scope Breadcrumb"
          style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
        >
          {/* Main Canvas root button */}
          <button
            type="button"
            data-testid="breadcrumb-main-canvas"
            onClick={onSelectMainCanvas}
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              fontWeight: 700,
              fontSize: '0.72rem',
              border: isInsideScope ? '1px solid var(--border)' : '1px solid var(--accent, #BA9731)',
              background: isInsideScope ? 'var(--card)' : 'var(--accent, #BA9731)',
              color: isInsideScope ? 'var(--foreground)' : '#fff',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Main Canvas
          </button>

          {/* Truncated intermediate ancestor dropdown if deep */}
          {shouldTruncate && (
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: 'var(--muted-foreground, #888)', fontSize: '0.70rem' }}>/</span>
              <button
                type="button"
                data-testid="breadcrumb-overflow-dropdown-btn"
                onClick={() => setIsOverflowOpen((prev) => !prev)}
                title="View intermediate ancestor scopes"
                style={{
                  padding: '2px 6px',
                  borderRadius: 4,
                  border: '1px dashed var(--border)',
                  background: isOverflowOpen ? 'var(--accent, #BA9731)22' : 'var(--card)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  fontSize: '0.68rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <span>... ({truncatedAncestors.length} levels)</span>
                <ChevronDown size={11} />
              </button>

              {isOverflowOpen && (
                <div
                  data-testid="breadcrumb-overflow-popover"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    marginTop: 4,
                    minWidth: 190,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.24)',
                    padding: '4px',
                    zIndex: 50,
                  }}
                >
                  <div
                    style={{
                      padding: '4px 6px',
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      color: 'var(--muted-foreground)',
                      borderBottom: '1px solid var(--border)',
                      marginBottom: 2,
                    }}
                  >
                    Ancestor Scopes
                  </div>
                  {truncatedAncestors.map(({ entry, idx, level }) => (
                    <button
                      key={entry.scopeNodeId}
                      type="button"
                      data-testid={`breadcrumb-dropdown-entry-${idx}`}
                      onClick={() => {
                        onJumpToDepth(idx)
                        setIsOverflowOpen(false)
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '4px 8px',
                        borderRadius: 4,
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--foreground)',
                        cursor: 'pointer',
                        fontSize: '0.70rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent'
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{entry.scopeLabel}</span>
                      <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>Level {level}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Visible breadcrumb items */}
          {visibleEndEntries.map(({ entry, idx, level }) => {
            const isLast = idx === scopeStack.length - 1
            return (
              <React.Fragment key={`${entry.scopeNodeId}-${idx}`}>
                <span style={{ color: 'var(--muted-foreground, #888)', fontSize: '0.70rem' }}>/</span>
                <button
                  type="button"
                  data-testid={`breadcrumb-scope-entry-${idx}`}
                  title={`Level ${level}: ${entry.scopeLabel}`}
                  onClick={() => onJumpToDepth(idx)}
                  style={{
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontWeight: isLast ? 800 : 500,
                    fontSize: '0.72rem',
                    border: isLast
                      ? '1px solid color-mix(in srgb, var(--accent, #BA9731) 60%, transparent)'
                      : '1px solid transparent',
                    background: isLast
                      ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, var(--card))'
                      : 'transparent',
                    color: isLast ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <span>{entry.scopeLabel}</span>
                </button>
              </React.Fragment>
            )
          })}

          {/* Branch / Section selector tabs for active scope */}
          {isInsideScope && hasMultipleSections && onSelectBranch && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                marginLeft: 4,
                background: 'var(--card)',
                borderRadius: 4,
                padding: '1px 3px',
                border: '1px solid var(--border)',
              }}
            >
              {scopeSections.map((b) => (
                <button
                  key={b}
                  type="button"
                  data-testid={`breadcrumb-branch-${b.toLowerCase()}`}
                  onClick={() => onSelectBranch(b)}
                  style={{
                    padding: '2px 6px',
                    fontSize: '0.62rem',
                    fontWeight: activeScopeBranch === b ? 800 : 500,
                    borderRadius: 3,
                    border: 'none',
                    background: activeScopeBranch === b ? 'var(--accent, #BA9731)' : 'transparent',
                    color: activeScopeBranch === b ? '#fff' : 'var(--muted-foreground)',
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                >
                  {b}
                </button>
              ))}
            </div>
          )}

          {isInsideScope && !hasMultipleSections && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                marginLeft: 4,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                borderRadius: 4,
                padding: '1px 6px',
                border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
              }}
            >
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                {scopeSections[0] || 'BODY'}
              </span>
            </div>
          )}

          {/* Current Depth Badge */}
          {isInsideScope && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 6 }}>
              <span
                data-testid="scope-depth-pill"
                title={`Current canvas nesting depth: Level ${currentDepth} of max ${policy.defaultMaxCanvasDepth}`}
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 4,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                }}
              >
                Level {currentDepth} / {policy.defaultMaxCanvasDepth}
              </span>

              {isWarningDepth && (
                <span
                  data-testid="scope-depth-warning-badge"
                  title={`Scope depth ${currentDepth} exceeds maintainability threshold (${policy.maintainabilityWarningThreshold} levels). Consider extracting sub-workflows via Invoke Workflow for modular maintainability.`}
                  style={{
                    fontSize: '0.60rem',
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: '#f59e0b1c',
                    color: '#f59e0b',
                    border: '1px solid #f59e0b55',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <AlertTriangle size={10} />
                  <span>Deep Nesting ({currentDepth})</span>
                </span>
              )}
            </div>
          )}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {children}

          {/* Canvas Properties button */}
          <button
            type="button"
            data-testid="btn-canvas-properties"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent('architectiq:inspect_canvas_properties', {
                  detail: {
                    scopeId: isInsideScope ? activeEntry?.scopeNodeId : 'root',
                    scopeLabel: isInsideScope ? activeEntry?.scopeLabel : 'Main Canvas',
                  },
                })
              )
              onOpenCanvasProperties?.()
            }}
            title="Inspect Canvas Properties, Profiles & Policy Inheritance"
            style={{
              padding: '3px 8px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              background: 'var(--card)',
              color: 'var(--foreground)',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.70rem',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <SlidersHorizontal size={12} style={{ color: 'var(--accent, #BA9731)' }} />
            <span>Canvas Properties</span>
          </button>

          {/* Scope Explorer button */}
          <button
            type="button"
            data-testid="btn-scope-explorer"
            onClick={() => setIsScopeExplorerOpen(true)}
            title="Open Scope Explorer hierarchy"
            style={{
              padding: '3px 8px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              background: 'var(--card)',
              color: 'var(--foreground)',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.70rem',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <FolderTree size={12} style={{ color: 'var(--accent, #BA9731)' }} />
            <span>Scope Explorer</span>
          </button>

          {children && <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 2px' }} />}

          {isInsideScope && (
            <>
              <button
                type="button"
                data-testid="btn-scope-step-back"
                onClick={onStepBack}
                title="Step out to parent scope (Esc)"
                style={{
                  padding: '3px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.70rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>← Parent (Esc)</span>
              </button>
              <button
                type="button"
                data-testid="btn-scope-return-main"
                onClick={onSelectMainCanvas}
                title="Return directly to Main Canvas"
                style={{
                  padding: '3px 10px',
                  borderRadius: 4,
                  border: '1px solid var(--accent, #BA9731)',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.70rem',
                }}
              >
                Return to Main Canvas
              </button>
            </>
          )}
          <button
            type="button"
            data-testid="btn-scope-fit-all"
            onClick={onFitMainCanvas}
            title="Fit All Nodes in View"
            style={{
              padding: '3px 8px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              background: 'var(--card)',
              color: 'var(--foreground)',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.70rem',
            }}
          >
            Fit All
          </button>
        </div>
      </div>

      {/* Scope Explorer Modal */}
      {isScopeExplorerOpen && scopeTree && (
        <div
          data-testid="scope-explorer-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
          onClick={() => setIsScopeExplorerOpen(false)}
        >
          <div
            style={{
              width: 580,
              maxHeight: '80vh',
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
                background: 'color-mix(in srgb, var(--card) 95%, transparent)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FolderTree size={16} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontWeight: 800, fontSize: '0.86rem', color: 'var(--foreground)' }}>
                  Hierarchical Scope Explorer
                </span>
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                    color: 'var(--accent, #BA9731)',
                  }}
                >
                  Max Depth: {policy.defaultMaxCanvasDepth}
                </span>
              </div>
              <button
                type="button"
                data-testid="btn-close-scope-explorer"
                onClick={() => setIsScopeExplorerOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--muted-foreground)',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px', overflowY: 'auto', flex: 1 }}>
              <div style={{ fontSize: '0.70rem', color: 'var(--muted-foreground)', marginBottom: 10 }}>
                Explore the complete multi-level execution scope hierarchy. Click &quot;Open Canvas&quot; to navigate directly to any scope level.
              </div>
              {renderScopeTreeNode(scopeTree)}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
