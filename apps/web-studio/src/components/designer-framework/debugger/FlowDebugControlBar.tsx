import React from 'react'
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  CornerDownRight,
  ArrowRight,
  CornerUpLeft,
  RotateCcw,
  Square,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react'
import type { DebugSessionState, DebugStepAction, DebugSpeedMode } from './FlowDebugState'

export interface FlowDebugControlBarProps {
  debugState: DebugSessionState
  onAction: (action: DebugStepAction, payload?: any) => void
  onSpeedChange: (speedMs: number, mode?: DebugSpeedMode) => void
  onCloseDebug: () => void
}

const SPEED_PRESETS: { label: string; mode: DebugSpeedMode; delayMs: number }[] = [
  { label: 'Manual (F5)', mode: 'MANUAL', delayMs: 0 },
  { label: '0.25×', mode: '0.25X', delayMs: 2000 },
  { label: '0.5×', mode: '0.5X', delayMs: 1000 },
  { label: '1× (Normal)', mode: '1X', delayMs: 500 },
  { label: '2×', mode: '2X', delayMs: 250 },
  { label: '4×', mode: '4X', delayMs: 100 },
  { label: 'Max (0s)', mode: 'MAX', delayMs: 0 },
]

export const FlowDebugControlBar: React.FC<FlowDebugControlBarProps> = ({
  debugState,
  onAction,
  onSpeedChange,
  onCloseDebug,
}) => {
  const isRunning = debugState.status === 'RUNNING' || debugState.status === 'STEPPING'
  const isPaused = debugState.status === 'PAUSED' || debugState.status === 'READY'
  const isCompleted = debugState.status === 'COMPLETED'
  const isFailed = debugState.status === 'FAILED'
  const isHistorical = debugState.isHistoricalInspection

  const currentStep = isHistorical ? debugState.inspectionStepIndex : debugState.currentStepIndex
  const totalSteps = Math.max(debugState.totalSteps, debugState.liveStepIndex, 1)

  const getStatusColor = () => {
    if (isHistorical) return 'var(--accent, #BA9731)'
    if (isRunning) return '#3b82f6'
    if (isPaused) return 'var(--accent, #BA9731)'
    if (isCompleted) return '#10b981'
    if (isFailed) return '#ef4444'
    return 'var(--muted-foreground)'
  }

  return (
    <div
      data-testid="flow-debug-control-bar"
      style={{
        position: 'absolute',
        top: 48,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 100,
        background: 'var(--card, #1A1A1A)',
        border: isHistorical
          ? '1.5px dashed var(--accent, #BA9731)'
          : '1.5px solid var(--accent, #BA9731)',
        borderRadius: 8,
        padding: '5px 12px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        backdropFilter: 'blur(8px)',
      }}
    >
      {/* 1. STATUS BADGE */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          paddingRight: 8,
          borderRight: '1px solid var(--border)',
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: getStatusColor(),
            boxShadow: isRunning ? `0 0 8px ${getStatusColor()}` : 'none',
            animation: isRunning ? 'pulse 1.5s infinite' : 'none',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {isHistorical ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 900,
                  textTransform: 'uppercase',
                  color: 'var(--accent, #BA9731)',
                  letterSpacing: '0.04em',
                }}
              >
                HISTORICAL ({debugState.inspectionStepIndex}/{debugState.liveStepIndex})
              </span>
              <button
                type="button"
                data-testid="btn-debug-return-to-live"
                title="Return to Live Execution Frontier"
                onClick={() => onAction('RETURN_TO_LIVE')}
                style={{
                  fontSize: '0.58rem',
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 3,
                  background: 'var(--accent, #BA9731)',
                  color: '#000',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Return to Live
              </button>
            </div>
          ) : (
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: getStatusColor(),
              }}
            >
              {debugState.status === 'READY'
                ? 'DEBUG: READY'
                : `DEBUG: ${debugState.status}`}
            </span>
          )}
          {debugState.pauseReason && !isHistorical && (
            <span style={{ fontSize: '0.54rem', color: 'var(--muted-foreground)' }}>
              ({debugState.pauseReason})
            </span>
          )}
        </div>
      </div>

      {/* 2. PROGRESS STEP SCRUBBER & CURRENT NODE */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          paddingRight: 8,
          borderRight: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: '0.64rem', fontWeight: 800, color: 'var(--foreground)' }}>
            Step {currentStep} / {totalSteps}
          </span>
          <input
            type="range"
            min={1}
            max={totalSteps}
            value={currentStep}
            onChange={(e) => onAction('JUMP_TO_STEP', Number(e.target.value))}
            title={`Scrub execution position (${currentStep}/${totalSteps})`}
            data-testid="debug-step-scrubber"
            style={{
              width: 54,
              height: 4,
              cursor: 'pointer',
              accentColor: 'var(--accent, #BA9731)',
            }}
          />
        </div>

        {debugState.currentNodeLabel && (
          <span
            data-testid="debug-current-node-label"
            title={`Active Activity: ${debugState.currentNodeLabel}`}
            style={{
              fontSize: '0.62rem',
              fontWeight: 800,
              padding: '2px 6px',
              borderRadius: 4,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
              color: 'var(--accent, #BA9731)',
              maxWidth: 130,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {debugState.currentNodeLabel}
          </span>
        )}
      </div>

      {/* 3. STEPPING & CONTROLS */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {/* PREVIOUS STEP (F4) — Historical backward inspection without side-effects */}
        <button
          type="button"
          data-testid="btn-debug-prev-step"
          title="Previous Step (F4) — Inspect historical snapshot without repeating external operations"
          disabled={currentStep <= 1}
          onClick={() => onAction('STEP_BACKWARD')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            padding: '4px 8px',
            borderRadius: 4,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: currentStep <= 1 ? 'var(--muted-foreground)' : 'var(--foreground)',
            fontSize: '0.66rem',
            fontWeight: 700,
            cursor: currentStep <= 1 ? 'not-allowed' : 'pointer',
          }}
        >
          <SkipBack size={11} />
          <span>F4 Prev</span>
        </button>

        {/* NEXT STEP (F5) — Advance history or execute frontier */}
        <button
          type="button"
          data-testid="btn-debug-next-step"
          title={
            isHistorical
              ? 'Next Step in History (F5)'
              : 'Next Step / Continue (F5) — Execute next activity frontier'
          }
          disabled={isRunning || (isCompleted && !isHistorical)}
          onClick={() => {
            if (isHistorical) {
              onAction('STEP_FORWARD')
            } else {
              onAction('STEP_OVER')
            }
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            padding: '4px 8px',
            borderRadius: 4,
            background: isCompleted && !isHistorical
              ? 'var(--card)'
              : 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
            border: '1px solid var(--accent, #BA9731)',
            color: isCompleted && !isHistorical ? 'var(--muted-foreground)' : 'var(--accent, #BA9731)',
            fontSize: '0.66rem',
            fontWeight: 800,
            cursor: isCompleted && !isHistorical ? 'not-allowed' : 'pointer',
          }}
        >
          <SkipForward size={11} />
          <span>F5 Next</span>
        </button>

        {/* CONTINUE / RESUME (F10) */}
        {isRunning ? (
          <button
            type="button"
            data-testid="btn-debug-pause"
            title="Pause Execution (F10)"
            onClick={() => onAction('PAUSE')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              padding: '4px 8px',
              borderRadius: 4,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
              border: '1px solid var(--accent, #BA9731)',
              color: 'var(--accent, #BA9731)',
              fontSize: '0.66rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <Pause size={11} />
            <span>Pause</span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="btn-debug-continue"
            title="Continue Execution until Breakpoint or End (F10)"
            disabled={isCompleted && !isHistorical}
            onClick={() => onAction('RESUME')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              padding: '4px 8px',
              borderRadius: 4,
              background: isCompleted && !isHistorical ? 'var(--card)' : 'var(--accent, #BA9731)',
              border: 'none',
              color: isCompleted && !isHistorical ? 'var(--muted-foreground)' : '#000',
              fontSize: '0.66rem',
              fontWeight: 800,
              cursor: isCompleted && !isHistorical ? 'not-allowed' : 'pointer',
            }}
          >
            <Play size={11} fill={isCompleted && !isHistorical ? 'none' : '#000'} />
            <span>F10 Run</span>
          </button>
        )}

        {/* STEP INTO (F6) */}
        <button
          type="button"
          data-testid="btn-debug-step-into"
          title="Step Into subflow or composite group (F6)"
          disabled={isRunning || (isCompleted && !isHistorical)}
          onClick={() => onAction('STEP_INTO')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: '4px 6px',
            borderRadius: 4,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: isRunning || (isCompleted && !isHistorical) ? 'var(--muted-foreground)' : 'var(--foreground)',
            fontSize: '0.64rem',
            fontWeight: 700,
            cursor: isRunning || (isCompleted && !isHistorical) ? 'not-allowed' : 'pointer',
          }}
        >
          <CornerDownRight size={11} />
          <span>F6 Into</span>
        </button>

        {/* STEP OVER (F7) */}
        <button
          type="button"
          data-testid="btn-debug-step-over"
          title="Step Over current activity or composite group (F7)"
          disabled={isRunning || (isCompleted && !isHistorical)}
          onClick={() => onAction('STEP_OVER')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: '4px 6px',
            borderRadius: 4,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: isRunning || (isCompleted && !isHistorical) ? 'var(--muted-foreground)' : 'var(--foreground)',
            fontSize: '0.64rem',
            fontWeight: 700,
            cursor: isRunning || (isCompleted && !isHistorical) ? 'not-allowed' : 'pointer',
          }}
        >
          <ArrowRight size={11} />
          <span>F7 Over</span>
        </button>

        {/* STEP OUT (F8) */}
        <button
          type="button"
          data-testid="btn-debug-step-out"
          title="Step Out to parent scope (F8)"
          disabled={isRunning || (isCompleted && !isHistorical)}
          onClick={() => onAction('STEP_OUT')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: '4px 6px',
            borderRadius: 4,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: isRunning || (isCompleted && !isHistorical) ? 'var(--muted-foreground)' : 'var(--foreground)',
            fontSize: '0.64rem',
            fontWeight: 700,
            cursor: isRunning || (isCompleted && !isHistorical) ? 'not-allowed' : 'pointer',
          }}
        >
          <CornerUpLeft size={11} />
          <span>F8 Out</span>
        </button>

        {/* RESTART (Ctrl+Shift+F5) */}
        <button
          type="button"
          data-testid="btn-debug-restart"
          title="Restart Debugging (Ctrl+Shift+F5)"
          onClick={() => onAction('RESTART')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: '4px 6px',
            borderRadius: 4,
            background: 'transparent',
            border: '1px solid var(--border)',
            color: 'var(--muted-foreground)',
            fontSize: '0.64rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={11} />
          <span>Restart</span>
        </button>

        {/* STOP (Shift+F5) */}
        <button
          type="button"
          data-testid="btn-debug-stop"
          title="Stop Debugging (Shift+F5)"
          onClick={() => onAction('STOP')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: '4px 6px',
            borderRadius: 4,
            background: 'color-mix(in srgb, #ef4444 15%, transparent)',
            border: '1px solid #ef4444',
            color: '#ef4444',
            fontSize: '0.64rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Square size={10} fill="#ef4444" />
          <span>Stop</span>
        </button>
      </div>

      {/* 4. SPEED PRESETS */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          paddingLeft: 8,
          borderLeft: '1px solid var(--border)',
        }}
      >
        <Clock size={11} style={{ color: 'var(--accent, #BA9731)' }} />
        <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', fontWeight: 700 }}>
          Speed:
        </span>
        <select
          data-testid="debug-speed-select"
          value={debugState.speedMode || '1X'}
          onChange={(e) => {
            const preset = SPEED_PRESETS.find((p) => p.mode === e.target.value)
            if (preset) {
              onSpeedChange(preset.delayMs, preset.mode)
            }
          }}
          style={{
            background: 'var(--card)',
            color: 'var(--foreground)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            fontSize: '0.64rem',
            fontWeight: 700,
            padding: '2px 4px',
            cursor: 'pointer',
          }}
        >
          {SPEED_PRESETS.map((p) => (
            <option key={p.mode} value={p.mode}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* 5. FOLLOW EXECUTION TOGGLE */}
      <button
        type="button"
        data-testid="btn-debug-follow-execution"
        title={
          debugState.followExecution
            ? 'Auto-pan to executing activity: ENABLED (Click to disable)'
            : 'Auto-pan to executing activity: DISABLED (Click to enable)'
        }
        onClick={() => onAction('TOGGLE_FOLLOW')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          padding: '4px 6px',
          borderRadius: 4,
          background: debugState.followExecution
            ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)'
            : 'transparent',
          border: '1px solid',
          borderColor: debugState.followExecution ? 'var(--accent, #BA9731)' : 'var(--border)',
          color: debugState.followExecution ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
          fontSize: '0.62rem',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {debugState.followExecution ? <Eye size={11} /> : <EyeOff size={11} />}
        <span>Follow</span>
      </button>

      {/* Close button */}
      <button
        type="button"
        onClick={onCloseDebug}
        title="Exit Debug Mode"
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--muted-foreground)',
          cursor: 'pointer',
          fontSize: '0.8rem',
          marginLeft: 2,
          padding: '2px 4px',
        }}
      >
        ✕
      </button>
    </div>
  )
}
