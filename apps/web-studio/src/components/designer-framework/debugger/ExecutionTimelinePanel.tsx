import React from 'react'
import {
  Eye,
  History,
} from 'lucide-react'
import type { ExecutionSnapshot } from './FlowDebugState'

export interface ExecutionTimelinePanelProps {
  history: ExecutionSnapshot[]
  currentStepIndex: number
  isHistorical: boolean
  onJumpToStep: (stepIndex: number) => void
}

export const ExecutionTimelinePanel: React.FC<ExecutionTimelinePanelProps> = ({
  history,
  currentStepIndex,
  isHistorical,
  onJumpToStep,
}) => {
  if (!history || history.length === 0) {
    return (
      <div
        data-testid="execution-timeline-empty"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 16px',
          color: 'var(--muted-foreground)',
          fontSize: '0.72rem',
          gap: 8,
        }}
      >
        <History size={24} style={{ opacity: 0.5 }} />
        <span>No execution steps recorded yet. Start debugging with F5.</span>
      </div>
    )
  }

  return (
    <div
      data-testid="execution-timeline-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'auto',
        fontSize: '0.68rem',
      }}
    >
      <div
        style={{
          padding: '6px 12px',
          background: 'color-mix(in srgb, var(--card) 90%, #000)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.64rem',
          fontWeight: 700,
          color: 'var(--muted-foreground)',
        }}
      >
        <span>
          EXECUTION HISTORY & TIMELINE ({history.length} snapshots)
          {isHistorical ? ' — [HISTORICAL INSPECTION]' : ' — [LIVE RUN]'}
        </span>
        <span>Click any row to scrub to snapshot (F4/F5)</span>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            textAlign: 'left',
          }}
        >
          <thead>
            <tr
              style={{
                position: 'sticky',
                top: 0,
                background: 'var(--card)',
                borderBottom: '1px solid var(--border)',
                zIndex: 2,
              }}
            >
              <th style={{ padding: '6px 10px', width: 50, color: 'var(--muted-foreground)' }}>Step</th>
              <th style={{ padding: '6px 10px', width: 70 }}>Status</th>
              <th style={{ padding: '6px 12px' }}>Activity</th>
              <th style={{ padding: '6px 10px', width: 80 }}>Type</th>
              <th style={{ padding: '6px 10px', width: 80 }}>Duration</th>
              <th style={{ padding: '6px 10px', width: 80 }}>Changes</th>
              <th style={{ padding: '6px 10px', width: 90 }}>Time</th>
              <th style={{ padding: '6px 8px', width: 60, textAlign: 'center' }}>Inspect</th>
            </tr>
          </thead>
          <tbody>
            {history.map((snapshot) => {
              const isSelected = snapshot.stepIndex === currentStepIndex
              return (
                <tr
                  key={snapshot.stepIndex}
                  data-testid={`timeline-step-row-${snapshot.stepIndex}`}
                  onClick={() => onJumpToStep(snapshot.stepIndex)}
                  style={{
                    cursor: 'pointer',
                    borderBottom: '1px solid color-mix(in srgb, var(--border) 50%, transparent)',
                    background: isSelected
                      ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)'
                      : 'transparent',
                    borderLeft: isSelected
                      ? '3px solid var(--accent, #BA9731)'
                      : '3px solid transparent',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background =
                        'color-mix(in srgb, var(--foreground) 4%, transparent)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'transparent'
                    }
                  }}
                >
                  <td
                    style={{
                      padding: '6px 10px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: isSelected ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                    }}
                  >
                    #{snapshot.stepIndex}
                  </td>
                  <td style={{ padding: '6px 10px' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: '0.6rem',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: 3,
                        background:
                          snapshot.status === 'COMPLETED'
                            ? 'color-mix(in srgb, #10b981 18%, transparent)'
                            : snapshot.status === 'FAILED'
                            ? 'color-mix(in srgb, #ef4444 18%, transparent)'
                            : 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                        color:
                          snapshot.status === 'COMPLETED'
                            ? '#10b981'
                            : snapshot.status === 'FAILED'
                            ? '#ef4444'
                            : 'var(--accent, #BA9731)',
                      }}
                    >
                      {snapshot.status}
                    </span>
                  </td>
                  <td
                    style={{
                      padding: '6px 12px',
                      fontWeight: 700,
                      color: 'var(--foreground)',
                    }}
                  >
                    {snapshot.nodeLabel}
                  </td>
                  <td
                    style={{
                      padding: '6px 10px',
                      color: 'var(--muted-foreground)',
                      fontSize: '0.62rem',
                    }}
                  >
                    {snapshot.nodeType}
                  </td>
                  <td
                    style={{
                      padding: '6px 10px',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--muted-foreground)',
                    }}
                  >
                    {snapshot.durationMs}ms
                  </td>
                  <td style={{ padding: '6px 10px' }}>
                    {snapshot.changes && snapshot.changes.length > 0 ? (
                      <span
                        style={{
                          fontSize: '0.6rem',
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: 3,
                          background: 'color-mix(in srgb, var(--accent, #BA9731) 22%, transparent)',
                          color: 'var(--accent, #BA9731)',
                        }}
                      >
                        {snapshot.changes.length} modified
                      </span>
                    ) : (
                      <span style={{ color: 'var(--muted-foreground)', fontSize: '0.62rem' }}>—</span>
                    )}
                  </td>
                  <td
                    style={{
                      padding: '6px 10px',
                      color: 'var(--muted-foreground)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.6rem',
                    }}
                  >
                    {new Date(snapshot.timestamp).toLocaleTimeString()}
                  </td>
                  <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                    <button
                      type="button"
                      title="Inspect Snapshot at this Step"
                      onClick={(e) => {
                        e.stopPropagation()
                        onJumpToStep(snapshot.stepIndex)
                      }}
                      style={{
                        padding: '2px 5px',
                        borderRadius: 3,
                        background: 'transparent',
                        border: '1px solid var(--border)',
                        color: 'var(--muted-foreground)',
                        cursor: 'pointer',
                      }}
                    >
                      <Eye size={11} />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
