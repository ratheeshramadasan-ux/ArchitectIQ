with open('apps/web-studio/src/components/designer-framework/canvas/FlowCanvas.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add Circle, Layers to lucide-react imports if missing
if "Circle" not in content:
    content = content.replace(
        "import {\n  Play,",
        "import {\n  Play,\n  Circle,\n  Layers,"
    )

# 2. Add architectiq:debug_state_sync event listener
sync_hook = """  // Visual Flow Debugger state sync listener
  useEffect(() => {
    const handleDebugSync = (e: any) => {
      const d = e.detail
      if (!d) return
      setNodes((nds) =>
        nds.map((n) => {
          const isCurrent = d.currentNodeId === n.id
          const isCompleted = d.completedNodeIds?.includes(n.id)
          const hasBp = Boolean(d.breakpoints?.[n.id]?.enabled)
          return {
            ...n,
            data: {
              ...n.data,
              executionStatus: isCurrent ? 'RUNNING' : isCompleted ? 'COMPLETED' : undefined,
              hasBreakpoint: hasBp,
              isCurrentDebugStep: isCurrent,
              debugStepIndex: d.currentStepIndex,
              debugTotalSteps: d.totalSteps,
              isSelectedRange: Boolean(d.selectedRangeNodeIds?.includes(n.id)),
            },
          }
        })
      )
    }
    window.addEventListener('architectiq:debug_state_sync', handleDebugSync)
    return () => window.removeEventListener('architectiq:debug_state_sync', handleDebugSync)
  }, [setNodes])
"""

if "Visual Flow Debugger state sync listener" not in content:
    content = content.replace(
        "  // Sync node selection style and trace highlight",
        sync_hook + "\n  // Sync node selection style and trace highlight"
    )

# 3. Add debug items to context menu
menu_items = """          {/* Toggle Breakpoint */}
          <button
            type="button"
            data-testid="context-menu-toggle-breakpoint"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              window.dispatchEvent(new CustomEvent('architectiq:toggle_breakpoint', { detail: { nodeId: nid } }))
            }}
          >
            <Circle size={13} fill="#ef4444" color="#ef4444" />
            <span style={{ flex: 1 }}>Toggle Breakpoint</span>
            <kbd style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>F9</kbd>
          </button>

          {/* Debug Single Activity */}
          <button
            type="button"
            data-testid="context-menu-debug-activity"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              const nid = contextMenu.node.id
              setContextMenu(null)
              window.dispatchEvent(new CustomEvent('architectiq:debug_range', { detail: { nodeIds: [nid] } }))
            }}
          >
            <Play size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span style={{ flex: 1 }}>Debug Selected Activity</span>
          </button>

          {/* Debug Selected Range */}
          {nodes.filter((n) => n.selected).length >= 2 && (
            <button
              type="button"
              data-testid="context-menu-debug-range"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 12px',
                background: 'color-mix(in srgb, #3b82f6 14%, transparent)',
                border: 'none',
                color: '#3b82f6',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                const sIds = nodes.filter((n) => n.selected).map((n) => n.id)
                setContextMenu(null)
                window.dispatchEvent(new CustomEvent('architectiq:debug_range', { detail: { nodeIds: sIds } }))
              }}
            >
              <Layers size={13} />
              <span style={{ flex: 1 }}>Debug Selected Range ({nodes.filter((n) => n.selected).length} objects)...</span>
            </button>
          )}

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
"""

if "context-menu-toggle-breakpoint" not in content:
    content = content.replace(
        "{/* Rename Activity */}",
        menu_items + "\n          {/* Rename Activity */}"
    )

with open('apps/web-studio/src/components/designer-framework/canvas/FlowCanvas.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated FlowCanvas.tsx with debug support successfully.")
