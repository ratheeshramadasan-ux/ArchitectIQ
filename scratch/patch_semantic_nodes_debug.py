with open('apps/web-studio/src/components/flow-studio/SemanticNodeRenderers.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update NodeContainer props
old_props = """const NodeContainer: React.FC<{
  nodeId?: string
  nodeLabel: string
  selected?: boolean
  execStatus?: ExecutionStatus
  hasBreakpoint?: boolean"""

new_props = """const NodeContainer: React.FC<{
  nodeId?: string
  nodeLabel: string
  selected?: boolean
  execStatus?: ExecutionStatus
  hasBreakpoint?: boolean
  isCurrentDebugStep?: boolean
  debugStepIndex?: number
  debugTotalSteps?: number
  isSelectedRange?: boolean"""

content = content.replace(old_props, new_props)

old_destruct = """  nodeId = 'active',
  nodeLabel,
  selected,
  execStatus,
  hasBreakpoint,"""

new_destruct = """  nodeId = 'active',
  nodeLabel,
  selected,
  execStatus,
  hasBreakpoint,
  isCurrentDebugStep = false,
  debugStepIndex = 0,
  debugTotalSteps = 0,
  isSelectedRange = false,"""

content = content.replace(old_destruct, new_destruct)

# 2. Add Floating Current Step badge and interactive Breakpoint handlers in NodeContainer
old_breakpoint_block = """          {/* Breakpoint indicator */}
          {hasBreakpoint && (
            <span
              title="Breakpoint Active"
              style={{
                position: 'absolute',
                top: -4,
                left: -4,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#ef4444',
                border: '1.5px solid var(--card)',
                boxShadow: '0 0 6px #ef4444',
                zIndex: 30,
              }}
            />
          )}"""

new_breakpoint_block = """          {/* Current Debug Step Floating Badge */}
          {isCurrentDebugStep && (
            <div
              data-testid={`debug-current-badge-${nodeId}`}
              style={{
                position: 'absolute',
                top: -24,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'var(--accent, #BA9731)',
                color: '#000',
                fontSize: '0.56rem',
                fontWeight: 900,
                padding: '2px 7px',
                borderRadius: 4,
                whiteSpace: 'nowrap',
                boxShadow: '0 0 12px rgba(186, 151, 49, 0.8)',
                zIndex: 50,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                letterSpacing: '0.04em',
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#000', display: 'inline-block' }} />
              <span>CURRENT (Step {debugStepIndex} / {debugTotalSteps})</span>
            </div>
          )}

          {/* Breakpoint indicator */}
          {hasBreakpoint && (
            <span
              title="Toggle Breakpoint (F9)"
              data-testid={`node-breakpoint-badge-${nodeId}`}
              onClick={(e) => {
                e.stopPropagation()
                window.dispatchEvent(new CustomEvent('architectiq:toggle_breakpoint', { detail: { nodeId } }))
              }}
              style={{
                position: 'absolute',
                top: -4,
                left: -4,
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: '#ef4444',
                border: '1.5px solid var(--card)',
                boxShadow: '0 0 6px #ef4444',
                zIndex: 35,
                cursor: 'pointer',
              }}
            />
          )}
          {isHovered && !hasBreakpoint && (
            <span
              title="Click to set Breakpoint (F9)"
              data-testid={`node-set-breakpoint-${nodeId}`}
              onClick={(e) => {
                e.stopPropagation()
                window.dispatchEvent(new CustomEvent('architectiq:toggle_breakpoint', { detail: { nodeId } }))
              }}
              style={{
                position: 'absolute',
                top: -4,
                left: -4,
                width: 8,
                height: 8,
                borderRadius: '50%',
                border: '1.5px dashed #ef4444',
                background: 'transparent',
                opacity: 0.7,
                zIndex: 35,
                cursor: 'pointer',
              }}
            />
          )}"""

content = content.replace(old_breakpoint_block, new_breakpoint_block)

# 3. Add debug attributes passing in all NodeContainer usages
content = content.replace(
    "hasBreakpoint={Boolean(d.hasBreakpoint)}",
    "hasBreakpoint={Boolean(d.hasBreakpoint)}\n      isCurrentDebugStep={Boolean(d.isCurrentDebugStep)}\n      debugStepIndex={d.debugStepIndex}\n      debugTotalSteps={d.debugTotalSteps}\n      isSelectedRange={Boolean(d.isSelectedRange)}"
)

with open('apps/web-studio/src/components/flow-studio/SemanticNodeRenderers.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated SemanticNodeRenderers.tsx successfully.")
