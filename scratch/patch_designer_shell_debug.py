with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Imports
imports = """import { FlowDebugControlBar } from './debugger/FlowDebugControlBar'
import { DebugRangeModal } from './debugger/DebugRangeModal'
import {
  type DebugSessionState,
  type DebugStepAction,
  type DebugMode,
  DEFAULT_DEBUG_STATE,
} from './debugger/FlowDebugState'
"""

if "import { FlowDebugControlBar }" not in content:
    content = content.replace(
        "import { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'",
        "import { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'\n" + imports
    )

# 2. State definitions
state_addons = """  // Visual Flow Debugger state
  const [debugState, setDebugState] = useState<DebugSessionState>(() => {
    let savedBp = {}
    try {
      const raw = localStorage.getItem('architectiq:flow_breakpoints')
      if (raw) savedBp = JSON.parse(raw)
    } catch {}
    return { ...DEFAULT_DEBUG_STATE, breakpoints: savedBp }
  })
  const [isDebugMode, setIsDebugMode] = useState<boolean>(false)
  const [rangeModalOpen, setRangeModalOpen] = useState<boolean>(false)
  const [selectedRangeIds, setSelectedRangeIds] = useState<string[]>([])
"""

if "const [debugState, setDebugState]" not in content:
    content = content.replace(
        "  const [expressionBuilderOpen, setExpressionBuilderOpen] = useState(false)",
        "  const [expressionBuilderOpen, setExpressionBuilderOpen] = useState(false)\n" + state_addons
    )

# 3. Debug handlers implementation
debug_logic = """  // Visual Flow Debugger handlers
  const handleToggleBreakpoint = useCallback((nodeId: string, enabled?: boolean) => {
    setDebugState((prev) => {
      const existing = prev.breakpoints[nodeId]
      const nextEnabled = enabled !== undefined ? enabled : !existing?.enabled
      const updated = {
        ...prev.breakpoints,
        [nodeId]: {
          nodeId,
          enabled: nextEnabled,
          condition: existing?.condition || '',
          hitCount: existing?.hitCount || 0,
        },
      }
      try {
        localStorage.setItem('architectiq:flow_breakpoints', JSON.stringify(updated))
      } catch {}
      showNotification(`${nextEnabled ? 'Set' : 'Removed'} breakpoint on node ${nodeId}`)
      return { ...prev, breakpoints: updated }
    })
  }, [showNotification])

  const handleUpdateBreakpointCondition = useCallback((nodeId: string, condition: string) => {
    setDebugState((prev) => {
      const existing = prev.breakpoints[nodeId]
      const updated = {
        ...prev.breakpoints,
        [nodeId]: {
          nodeId,
          enabled: true,
          condition,
          hitCount: existing?.hitCount || 0,
        },
      }
      try {
        localStorage.setItem('architectiq:flow_breakpoints', JSON.stringify(updated))
      } catch {}
      showNotification(`Updated conditional breakpoint on node ${nodeId}: ${condition}`)
      return { ...prev, breakpoints: updated }
    })
  }, [showNotification])

  const handleDeleteBreakpoint = useCallback((nodeId: string) => {
    setDebugState((prev) => {
      const updated = { ...prev.breakpoints }
      delete updated[nodeId]
      try {
        localStorage.setItem('architectiq:flow_breakpoints', JSON.stringify(updated))
      } catch {}
      showNotification(`Deleted breakpoint on node ${nodeId}`)
      return { ...prev, breakpoints: updated }
    })
  }, [showNotification])

  const handleStartDebug = useCallback(async (
    mode: DebugMode = 'FULL_FLOW',
    targetIds: string[] = [],
    mockInputs: Record<string, any> = {}
  ) => {
    const activeTabObj = tabs.find((t) => t.id === activeTabId)
    const graphNodes = activeTabObj?.definition?.nodes || []
    const graphEdges = activeTabObj?.definition?.edges || []

    try {
      const res = await fetch('/designer/debug/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flow_name: activeTabObj?.name || 'Active Flow',
          nodes: graphNodes,
          edges: graphEdges,
          variables: variables,
          mode: mode,
          selected_node_ids: targetIds,
          mock_inputs: mockInputs,
          breakpoints: Object.values(debugState.breakpoints || {}),
          execution_speed_ms: debugState.executionSpeedMs,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setDebugState((prev) => ({
          ...prev,
          sessionId: data.session_id,
          status: data.status,
          mode: mode,
          currentStepIndex: data.current_step_index,
          totalSteps: data.total_steps,
          currentNodeId: data.current_node_id,
          currentNodeLabel: data.current_node_label,
          completedNodeIds: [],
          planNodeIds: data.plan_node_ids || [],
          selectedRangeNodeIds: targetIds,
          variables: (data.variables || []).reduce((acc: any, v: any) => ({ ...acc, [v.name]: v }), {}),
          callStack: data.call_stack || [],
          changesInCurrentStep: [],
        }))
        setIsDebugMode(true)
        setBottomDockOpen(true)
        setActiveBottomTab('variables')
        showNotification(`Started Flow Debugger (${mode.replace('_', ' ')}) — Step 0 / ${data.total_steps}`)
      }
    } catch (err: any) {
      showNotification(`Failed to start debugger: ${err.message}`)
    }
  }, [tabs, activeTabId, variables, debugState.breakpoints, debugState.executionSpeedMs, setBottomDockOpen, setActiveBottomTab, showNotification])

  const handleDebugAction = useCallback(async (action: DebugStepAction) => {
    if (action === 'STOP') {
      if (debugState.sessionId) {
        fetch(`/designer/debug/stop?session_id=${encodeURIComponent(debugState.sessionId)}`, { method: 'POST' }).catch(() => {})
      }
      setDebugState((prev) => ({ ...DEFAULT_DEBUG_STATE, breakpoints: prev.breakpoints }))
      setIsDebugMode(false)
      showNotification('Debug session terminated safely')
      return
    }

    if (action === 'RESTART') {
      handleStartDebug(debugState.mode, debugState.selectedRangeNodeIds)
      return
    }

    if (action === 'PAUSE') {
      setDebugState((prev) => ({ ...prev, status: 'PAUSED', pauseReason: 'USER_PAUSE' }))
      return
    }

    if (action === 'RESUME') {
      setDebugState((prev) => ({ ...prev, status: 'RUNNING', pauseReason: null }))
      return
    }

    // Stepping (STEP_OVER, STEP_INTO, STEP_OUT)
    if (!debugState.sessionId) return
    try {
      const res = await fetch('/designer/debug/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: debugState.sessionId,
          action: action,
          current_variables: Object.fromEntries(Object.entries(debugState.variables).map(([k, v]) => [k, v.currentValue])),
          breakpoints: Object.values(debugState.breakpoints || {}),
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setDebugState((prev) => {
          const updatedCompleted = [...prev.completedNodeIds]
          if (data.completed_node_id && !updatedCompleted.includes(data.completed_node_id)) {
            updatedCompleted.push(data.completed_node_id)
          }
          return {
            ...prev,
            status: data.status,
            currentStepIndex: data.current_step_index,
            totalSteps: data.total_steps,
            completedNodeIds: updatedCompleted,
            currentNodeId: data.current_node_id,
            currentNodeLabel: data.current_node_label,
            variables: (data.variables || []).reduce((acc: any, v: any) => ({ ...acc, [v.name]: v }), {}),
            changesInCurrentStep: data.changes_in_step || [],
            pauseReason: data.pause_reason,
            stepRecords: data.step_records || prev.stepRecords,
          }
        })

        if (data.status === 'COMPLETED') {
          showNotification('Flow Debugger reached end of flow — all steps completed successfully')
        } else if (data.status === 'PAUSED' && data.pause_reason === 'BREAKPOINT') {
          showNotification(`Paused at breakpoint: ${data.current_node_label || data.current_node_id}`)
        }
      }
    } catch (err: any) {
      showNotification(`Debug stepping error: ${err.message}`)
    }
  }, [debugState, handleStartDebug, showNotification])

  const handleUpdateDebugVariable = useCallback((varName: string, newValue: any) => {
    setDebugState((prev) => {
      const existing = prev.variables[varName]
      if (!existing) return prev
      return {
        ...prev,
        variables: {
          ...prev.variables,
          [varName]: {
            ...existing,
            previousValue: existing.currentValue,
            currentValue: newValue,
            isChanged: true,
          },
        },
      }
    })
    showNotification(`Updated debug variable '${varName}' to ${newValue}`)
  }, [showNotification])

  // Slow execution interval timer when RUNNING
  useEffect(() => {
    if (debugState.status === 'RUNNING') {
      const delay = Math.max(debugState.executionSpeedMs, 100)
      const timer = setTimeout(() => {
        handleDebugAction('STEP_OVER')
      }, delay)
      return () => clearTimeout(timer)
    }
  }, [debugState.status, debugState.currentStepIndex, debugState.executionSpeedMs, handleDebugAction])

  // Custom event listener for toggling breakpoints from canvas
  useEffect(() => {
    const handleBpEvent = (e: any) => {
      if (e.detail?.nodeId) {
        handleToggleBreakpoint(e.detail.nodeId)
      }
    }
    const handleRangeDebugEvent = (e: any) => {
      if (e.detail?.nodeIds && Array.isArray(e.detail.nodeIds)) {
        setSelectedRangeIds(e.detail.nodeIds)
        setRangeModalOpen(true)
      }
    }
    window.addEventListener('architectiq:toggle_breakpoint', handleBpEvent)
    window.addEventListener('architectiq:debug_range', handleRangeDebugEvent)
    return () => {
      window.removeEventListener('architectiq:toggle_breakpoint', handleBpEvent)
      window.removeEventListener('architectiq:debug_range', handleRangeDebugEvent)
    }
  }, [handleToggleBreakpoint])

  // Debug Keyboard shortcuts (F5, F6, F9, F10, F11)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5' && !e.shiftKey && !e.ctrlKey) {
        e.preventDefault()
        if (!isDebugMode) {
          handleStartDebug('FULL_FLOW')
        } else if (debugState.status === 'PAUSED' || debugState.status === 'READY') {
          handleDebugAction('RESUME')
        }
      } else if (e.key === 'F6') {
        e.preventDefault()
        if (isDebugMode && debugState.status === 'RUNNING') {
          handleDebugAction('PAUSE')
        }
      } else if (e.key === 'F9') {
        e.preventDefault()
        if (selectedComponent?.id) {
          handleToggleBreakpoint(selectedComponent.id)
        }
      } else if (e.key === 'F10') {
        e.preventDefault()
        if (isDebugMode) {
          handleDebugAction('STEP_OVER')
        }
      } else if (e.key === 'F11' && !e.shiftKey) {
        e.preventDefault()
        if (isDebugMode) {
          handleDebugAction('STEP_INTO')
        }
      } else if (e.key === 'F11' && e.shiftKey) {
        e.preventDefault()
        if (isDebugMode) {
          handleDebugAction('STEP_OUT')
        }
      } else if (e.key === 'F5' && e.shiftKey) {
        e.preventDefault()
        if (isDebugMode) {
          handleDebugAction('STOP')
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDebugMode, debugState, selectedComponent, handleStartDebug, handleDebugAction, handleToggleBreakpoint])
"""

if "Visual Flow Debugger handlers" not in content:
    content = content.replace(
        "  // Rename variable / argument throughout the entire workflow graph",
        debug_logic + "\n  // Rename variable / argument throughout the entire workflow graph"
    )

# 4. Command handler run:debug
old_debug_cmd = """      case 'run:debug':
        showNotification('Debug is unavailable until a persisted runtime debug session is selected.')
        break"""

new_debug_cmd = """      case 'run:debug':
        if (isDebugMode) {
          handleDebugAction('STOP')
        } else {
          handleStartDebug('FULL_FLOW')
        }
        break"""

content = content.replace(old_debug_cmd, new_debug_cmd)

# 5. Top toolbar Debug button update
target_toolbar_btn = """          <button
            type="button"
            title="Debug with Breakpoints"
            onClick={() => dispatchCanonicalCommand('run:debug')}"""

new_toolbar_btn = """          <button
            type="button"
            data-testid="toolbar-debug-btn"
            title="Debug with Breakpoints (F5 / F9)"
            onClick={() => {
              if (isDebugMode) {
                handleDebugAction('STOP')
              } else {
                handleStartDebug('FULL_FLOW')
              }
            }}
            style={{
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
            }}"""

if "data-testid=\"toolbar-debug-btn\"" not in content:
    content = content.replace(target_toolbar_btn, new_toolbar_btn)

# 6. Render FlowDebugControlBar on top of canvas and DebugRangeModal
canvas_render_marker = """              return studioAdapter.renderEditor({"""

debug_bar_render = """              return (
                <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                  {isDebugMode && (
                    <FlowDebugControlBar
                      debugState={debugState}
                      onAction={handleDebugAction}
                      onSpeedChange={(speedMs) => setDebugState((prev) => ({ ...prev, executionSpeedMs: speedMs }))}
                      onCloseDebug={() => handleDebugAction('STOP')}
                    />
                  )}
                  {studioAdapter.renderEditor({"""

if "<FlowDebugControlBar" not in content:
    content = content.replace(
        canvas_render_marker,
        debug_bar_render
    )
    # also close wrapping div
    content = content.replace(
        "                onUpdateTabDefinition: handleUpdateTabDefinition,\n              } as any)\n            })()}",
        "                onUpdateTabDefinition: handleUpdateTabDefinition,\n              } as any)}\n                </div>\n              )\n            })()}"
    )

# 7. Pass debug props to UniversalExecutionWorkbench
old_workbench_call = """            <UniversalExecutionWorkbench
              studioAdapter={studioAdapter}
              activeArtifact={currentArtifact}
              activeTab={layout.activeBottomTab}
              onTabChange={setActiveBottomTab}
              onClose={toggleBottomDock}
              latestRun={latestExecutionRun}
              runHistory={executionHistory}
              onExecute={handleExecute}
              isExecuting={isExecuting}
              workflowVariables={variables}
              workflowArguments={workflowArguments}
              onUpdateVariables={setVariables}
              onUpdateArguments={setWorkflowArguments}
              onRenameVariable={(oldName, newName) => handleRenameIdentifier(oldName, newName, false)}
              onRenameArgument={(oldName, newName) => handleRenameIdentifier(oldName, newName, true)}
              onSelectTraceSpan={handleSelectTraceSpan}
              selectedComponent={selectedComponent}
              activeParameter={activeParameter}
              isAnchored={isAnchored}
              dockHeight={layout.bottomDockHeight}
              onSetDockHeight={setBottomDockHeight}
            />"""

new_workbench_call = """            <UniversalExecutionWorkbench
              studioAdapter={studioAdapter}
              activeArtifact={currentArtifact}
              activeTab={layout.activeBottomTab}
              onTabChange={setActiveBottomTab}
              onClose={toggleBottomDock}
              latestRun={latestExecutionRun}
              runHistory={executionHistory}
              onExecute={handleExecute}
              isExecuting={isExecuting}
              workflowVariables={variables}
              workflowArguments={workflowArguments}
              onUpdateVariables={setVariables}
              onUpdateArguments={setWorkflowArguments}
              onRenameVariable={(oldName, newName) => handleRenameIdentifier(oldName, newName, false)}
              onRenameArgument={(oldName, newName) => handleRenameIdentifier(oldName, newName, true)}
              onSelectTraceSpan={handleSelectTraceSpan}
              selectedComponent={selectedComponent}
              activeParameter={activeParameter}
              isAnchored={isAnchored}
              dockHeight={layout.bottomDockHeight}
              onSetDockHeight={setBottomDockHeight}
              debugState={debugState}
              onDebugAction={handleDebugAction}
              onUpdateDebugVariable={handleUpdateDebugVariable}
              onToggleBreakpoint={handleToggleBreakpoint}
              onUpdateBreakpointCondition={handleUpdateBreakpointCondition}
              onDeleteBreakpoint={handleDeleteBreakpoint}
              onAddBreakpoint={(nid, cond) => {
                handleToggleBreakpoint(nid, true)
                if (cond) handleUpdateBreakpointCondition(nid, cond)
              }}
              canvasNodes={(tabs.find((t) => t.id === activeTabId)?.definition?.nodes as any[]) || []}
            />"""

content = content.replace(old_workbench_call, new_workbench_call)

# 8. Render DebugRangeModal before closing tag
range_modal_render = """      {/* Debug Selected Range Modal */}
      {rangeModalOpen && (
        <DebugRangeModal
          isOpen={rangeModalOpen}
          selectedNodeIds={selectedRangeIds}
          nodes={(tabs.find((t) => t.id === activeTabId)?.definition?.nodes as any[]) || []}
          edges={(tabs.find((t) => t.id === activeTabId)?.definition?.edges as any[]) || []}
          onConfirm={(mockInputs) => {
            setRangeModalOpen(false)
            handleStartDebug('SELECTED_RANGE', selectedRangeIds, mockInputs)
          }}
          onClose={() => setRangeModalOpen(false)}
        />
      )}
"""

if "<DebugRangeModal" not in content:
    content = content.replace(
        "{/* Universal Activity Configuration Modal (Double Click) */}",
        range_modal_render + "\n      {/* Universal Activity Configuration Modal (Double Click) */}"
    )

with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated UniversalDesignerShell.tsx successfully.")
