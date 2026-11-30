import React from 'react'
import { Layers, ArrowRight } from 'lucide-react'
import type { CallStackFrame } from './FlowDebugState'

export interface DebugCallStackPanelProps {
  callStack: CallStackFrame[]
  activeFrameId?: string
  onSelectFrame?: (frame: CallStackFrame) => void
}

export const DebugCallStackPanel: React.FC<DebugCallStackPanelProps> = ({
  callStack,
  activeFrameId,
  onSelectFrame,
}) => {
  return (
    <div
      data-testid="debug-call-stack-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 8,
        fontSize: '0.72rem',
        color: 'var(--foreground)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers size={13} style={{ color: 'var(--accent, #BA9731)' }} />
          <span style={{ fontWeight: 800, fontSize: '0.72rem' }}>Execution Call Stack ({callStack.length} frames)</span>
        </div>
        <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
          Subflow and agent boundary invocation frames
        </span>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          border: '1px solid var(--border)',
          borderRadius: 6,
          background: 'var(--card)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {callStack.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted-foreground)' }}>
            No active call stack frames. Execution is currently in top-level flow scope.
          </div>
        ) : (
          callStack.map((frame, idx) => {
            const isActive = activeFrameId === frame.frameId || idx === 0

            return (
              <div
                key={frame.frameId || idx}
                data-testid={`call-stack-frame-${idx}`}
                onClick={() => onSelectFrame?.(frame)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderBottom: '1px solid color-mix(in srgb, var(--border) 40%, transparent)',
                  background: isActive ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))' : 'transparent',
                  cursor: 'pointer',
                  borderLeft: isActive ? '3px solid var(--accent, #BA9731)' : '3px solid transparent',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '0.62rem', color: 'var(--muted-foreground)', width: 50 }}>
                    #{idx} (L{frame.depth})
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>{frame.flowName || 'Flow'}</span>
                      <ArrowRight size={10} style={{ color: 'var(--muted-foreground)' }} />
                      <span style={{ color: 'var(--accent, #BA9731)' }}>{frame.nodeLabel || frame.nodeId}</span>
                    </div>
                    <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)', fontFamily: 'monospace' }}>
                      Scope: {frame.type} • Node: {frame.nodeId}
                    </span>
                  </div>
                </div>

                <span
                  style={{
                    fontSize: '0.58rem',
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: 3,
                    background: isActive ? 'var(--accent, #BA9731)' : 'color-mix(in srgb, var(--foreground) 5%, transparent)',
                    color: isActive ? '#000' : 'var(--muted-foreground)',
                  }}
                >
                  {isActive ? 'CURRENT' : 'CALLER'}
                </span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
