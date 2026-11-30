import re

file_path = 'apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Fix duplicate style
old_style = """            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 10px',
              borderRadius: 5,
              background: isDebugMode ? 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)' : 'transparent',
              border: isDebugMode ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
              color: isDebugMode ? 'var(--accent, #BA9731)' : 'var(--foreground)',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
            style={{ ...toolbarActionBtnStyle, color: '#10b981' }}"""

new_style = """            style={{
              ...toolbarActionBtnStyle,
              color: isDebugMode ? 'var(--accent, #BA9731)' : '#10b981',
              background: isDebugMode ? 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)' : 'transparent',
              border: isDebugMode ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
            }}"""

if old_style in content:
    content = content.replace(old_style, new_style)
    print("Fixed duplicate style.")
else:
    print("Warning: old_style not matched directly.")

# 2. Add handleStartDebug and handleDebugAction
target_marker = "  const [selectedRangeIds, setSelectedRangeIds] = useState<string[]>([])"
debug_code = """  const [selectedRangeIds, setSelectedRangeIds] = useState<string[]>([])

  const handleStartDebug = useCallback(async (
    mode: DebugMode = 'FULL_FLOW',
    targetNodeIds?: string[],
    mockInputs: Record<string, any> = {}
  ) => {
    try {
      setIsDebugMode(true)
      setBottomDockOpen(true)
      setActiveBottomTab('variables')

      const activeTab = tabs.find((t) => t.id === activeTabId)
      const flowDef = activeTab?.definition || currentArtifact?.definition || {}
      const nodes = (flowDef.nodes || []) as any[]
      const edges = (flowDef.edges || []) as any[]

      const payload = {
        mode,
        nodes,
        edges,
        breakpoints: debugState.breakpoints,
        target_node_ids: targetNodeIds || [],
        mock_inputs: mockInputs,
      }

      const res = await fetch('/api/designer/debug/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        showNotification('Failed to start debug session: ' + res.statusText)
        setIsDebugMode(false)
        return
      }

      const data = await res.json()
      const newSessionState: DebugSessionState = {
        sessionId: data.session_id,
        status: data.status === 'PAUSED_BREAKPOINT' ? 'PAUSED' : 'RUNNING',
        mode,
        currentStepIndex: data.current_step_index,
        totalSteps: data.total_steps,
        currentNodeId: data.current_node_id,
        currentActivityLabel: data.current_node_label,
        variables: data.variables || {},
        changesInStep: data.variable_changes || [],
        callStack: data.call_stack || [],
        breakpoints: debugState.breakpoints,
        executionSpeedMs: debugState.executionSpeedMs || 1000,
        selectedRangeNodeIds: targetNodeIds,
      }

      setDebugState(newSessionState)

      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: data.current_node_id,
            completedNodeIds: data.completed_node_ids || [],
            failedNodeIds: data.failed_node_ids || [],
            breakpoints: debugState.breakpoints,
            currentStepIndex: data.current_step_index,
            totalSteps: data.total_steps,
            selectedRangeNodeIds: targetNodeIds,
          },
        })
      )
    } catch (err: any) {
      showNotification('Debug error: ' + err.message)
      setIsDebugMode(false)
    }
  }, [tabs, activeTabId, currentArtifact, debugState.breakpoints, debugState.executionSpeedMs, showNotification, setBottomDockOpen, setActiveBottomTab])

  const handleDebugAction = useCallback(async (action: DebugStepAction) => {
    if (!debugState.sessionId && action !== 'STOP') {
      if (action === 'RESTART') {
        handleStartDebug(debugState.mode, debugState.selectedRangeNodeIds)
      }
      return
    }

    if (action === 'STOP') {
      try {
        if (debugState.sessionId) {
          await fetch('/api/designer/debug/stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ session_id: debugState.sessionId }),
          })
        }
      } catch {}
      setIsDebugMode(false)
      setDebugState((prev) => ({ ...prev, status: 'IDLE', sessionId: undefined }))
      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: null,
            completedNodeIds: [],
            failedNodeIds: [],
            breakpoints: debugState.breakpoints,
            currentStepIndex: 0,
            totalSteps: 0,
          },
        })
      )
      return
    }

    if (action === 'RESTART') {
      await handleDebugAction('STOP')
      setTimeout(() => {
        handleStartDebug(debugState.mode, debugState.selectedRangeNodeIds)
      }, 300)
      return
    }

    try {
      const res = await fetch('/api/designer/debug/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: debugState.sessionId,
          action,
        }),
      })

      if (!res.ok) {
        showNotification('Step failed: ' + res.statusText)
        return
      }

      const data = await res.json()
      const nextStatus = data.status === 'COMPLETED' ? 'COMPLETED' : data.status === 'PAUSED_BREAKPOINT' ? 'PAUSED' : 'RUNNING'

      setDebugState((prev) => ({
        ...prev,
        status: nextStatus,
        currentStepIndex: data.current_step_index,
        totalSteps: data.total_steps,
        currentNodeId: data.current_node_id,
        currentActivityLabel: data.current_node_label,
        variables: data.variables || prev.variables,
        changesInStep: data.variable_changes || [],
        callStack: data.call_stack || prev.callStack,
      }))

      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: data.current_node_id,
            completedNodeIds: data.completed_node_ids || [],
            failedNodeIds: data.failed_node_ids || [],
            breakpoints: debugState.breakpoints,
            currentStepIndex: data.current_step_index,
            totalSteps: data.total_steps,
            selectedRangeNodeIds: debugState.selectedRangeNodeIds,
          },
        })
      )
    } catch (err: any) {
      showNotification('Step error: ' + err.message)
    }
  }, [debugState, handleStartDebug, showNotification])"""

if target_marker in content:
    content = content.replace(target_marker, debug_code, 1)
    print("Added handleStartDebug and handleDebugAction.")
else:
    print("Warning: target_marker not matched.")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Finished patching UniversalDesignerShell.tsx")
