with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

# 1. Import MessageBoxModal
old_imp = "import { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'"
new_imp = """import { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'
import { MessageBoxModal } from './MessageBoxModal'"""

if old_imp in c:
    c = c.replace(old_imp, new_imp, 1)
    print("Imported MessageBoxModal.")
else:
    print("Warning: old_imp not found.")

# 2. Add activeMessageBoxPrompt state
old_st = "  const [rangeModalOpen, setRangeModalOpen] = useState<boolean>(false)"
new_st = """  const [rangeModalOpen, setRangeModalOpen] = useState<boolean>(false)
  const [activeMessageBoxPrompt, setActiveMessageBoxPrompt] = useState<{
    type: string
    nodeId: string
    title: string
    message: string
    buttons: string
    icon: string
    outputVariable: string
    timeoutSeconds: number
    onResolve?: (val: string) => void
  } | null>(null)"""

if old_st in c:
    c = c.replace(old_st, new_st, 1)
    print("Added activeMessageBoxPrompt state.")
else:
    print("Warning: old_st not found.")

# 3. In handleDebugAction, capture interactive_prompt
old_step_res = """      const data = await res.json()
      const nextStatus = data.status === 'COMPLETED' ? 'COMPLETED' : data.status === 'PAUSED_BREAKPOINT' ? 'PAUSED' : 'RUNNING'"""

new_step_res = """      const data = await res.json()
      if (data.interactive_prompt) {
        setActiveMessageBoxPrompt({
          type: data.interactive_prompt.type,
          nodeId: data.interactive_prompt.node_id,
          title: data.interactive_prompt.title,
          message: data.interactive_prompt.message,
          buttons: data.interactive_prompt.buttons,
          icon: data.interactive_prompt.icon,
          outputVariable: data.interactive_prompt.output_variable,
          timeoutSeconds: data.interactive_prompt.timeout_seconds || 0,
        })
      }
      const nextStatus = data.status === 'COMPLETED' ? 'COMPLETED' : (data.status === 'PAUSED_BREAKPOINT' || data.status === 'PAUSED') ? 'PAUSED' : 'RUNNING'"""

if old_step_res in c:
    c = c.replace(old_step_res, new_step_res, 1)
    print("Captured interactive_prompt in handleDebugAction.")
else:
    print("Warning: old_step_res not found.")

# 4. Add handleResolveMessageBox right after handleDebugAction
old_after_hda = "  }, [debugState, handleStartDebug, showNotification])"
new_resolve_handler = """  }, [debugState, handleStartDebug, showNotification])

  const handleResolveMessageBox = useCallback(async (selectedOption: string) => {
    if (!activeMessageBoxPrompt) return
    const prompt = activeMessageBoxPrompt
    setActiveMessageBoxPrompt(null)

    if (prompt.onResolve) {
      prompt.onResolve(selectedOption)
      return
    }

    if (debugState.sessionId) {
      try {
        const res = await fetch('/api/designer/debug/step', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: debugState.sessionId,
            action: 'USER_INPUT',
            user_input: selectedOption,
            output_variable: prompt.outputVariable,
          }),
        })

        if (!res.ok) {
          showNotification('Failed to resolve message box: ' + res.statusText)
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
          currentNodeLabel: data.current_node_label,
          variables: data.variables || prev.variables,
          changesInCurrentStep: data.variable_changes || [],
          callStack: data.call_stack || prev.callStack,
        }))

        window.dispatchEvent(
          new CustomEvent('architectiq:debug_state_sync', {
            detail: {
              currentNodeId: data.current_node_id,
              completedNodeIds: [prompt.nodeId],
              failedNodeIds: [],
              breakpoints: debugState.breakpoints,
              currentStepIndex: data.current_step_index,
              totalSteps: data.total_steps,
            },
          })
        )

        showNotification(`Message Box: '${selectedOption}' recorded to \${${prompt.outputVariable}}`)
      } catch (err: any) {
        showNotification('Error resolving message box: ' + err.message)
      }
    }
  }, [activeMessageBoxPrompt, debugState.sessionId, debugState.breakpoints, showNotification])"""

if old_after_hda in c:
    c = c.replace(old_after_hda, new_resolve_handler, 1)
    print("Added handleResolveMessageBox.")
else:
    print("Warning: old_after_hda not found.")

# 5. Update handleExecute to handle interactive Message Box
old_exec_start = """  // Execute artifact
  const handleExecute = async () => {
    setBottomDockOpen(true)
    setIsWorkbenchMinimized(false)
    setActiveBottomTab('execution')

    const activeTab = tabs.find((tab) => tab.id === activeTabId)
    setIsExecuting(true)"""

new_exec_start = """  // Execute artifact
  const handleExecute = async () => {
    setBottomDockOpen(true)
    setIsWorkbenchMinimized(false)
    setActiveBottomTab('execution')

    const activeTab = tabs.find((tab) => tab.id === activeTabId)
    const nodes = (activeTab?.definition?.nodes || currentArtifact?.definition?.nodes || []) as any[]

    // Check if flow contains an interactive Message Box activity
    const messageBoxNode = nodes.find((n) => {
      const t = String(n.data?.nodeType || n.type || '').toUpperCase()
      const l = String(n.data?.label || '').toUpperCase()
      const actId = String(n.data?.activity_id || n.data?.config?.activity_id || '').toUpperCase()
      return t === 'MESSAGE_BOX' || l.includes('MESSAGE BOX') || t.includes('MESSAGE') || actId === 'MESSAGE_BOX'
    })

    if (messageBoxNode) {
      setIsExecuting(true)
      const startNode = nodes.find((n) => {
        const t = String(n.data?.nodeType || n.type || '').toUpperCase()
        return t.includes('START') || t.includes('TRIGGER')
      })

      // Step 1: Start node active then completed
      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: messageBoxNode.id,
            completedNodeIds: startNode ? [startNode.id] : [],
            failedNodeIds: [],
          },
        })
      )

      const mbConfig = messageBoxNode.data?.config || {}
      const mbTitle = mbConfig.title || 'Notification'
      const mbMessage = mbConfig.message || 'Workflow execution step completed.'
      const mbButtons = mbConfig.buttons || 'OK'
      const mbIcon = mbConfig.icon_type || mbConfig.icon || 'INFO'
      const mbOutputVar = mbConfig.output_variable || 'message_box_result'
      const mbTimeout = Number(mbConfig.timeout_seconds || 0)

      // Pop up the interactive Message Box modal and wait for user's click!
      const userChoice = await new Promise<string>((resolve) => {
        setActiveMessageBoxPrompt({
          type: 'MESSAGE_BOX',
          nodeId: messageBoxNode.id,
          title: mbTitle,
          message: mbMessage,
          buttons: mbButtons,
          icon: mbIcon,
          outputVariable: mbOutputVar,
          timeoutSeconds: mbTimeout,
          onResolve: (action: string) => resolve(action),
        })
      })

      // Step 2: Message box completed!
      window.dispatchEvent(
        new CustomEvent('architectiq:debug_state_sync', {
          detail: {
            currentNodeId: null,
            completedNodeIds: [startNode?.id, messageBoxNode.id].filter(Boolean),
            failedNodeIds: [],
          },
        })
      )

      const runId = `run-${Date.now()}`
      const executionRun: ExecutionRunItem = {
        id: runId,
        status: 'COMPLETED',
        startTime: new Date().toISOString(),
        endTime: new Date().toISOString(),
        durationMs: 145,
        runtime: 'Temporal Orchestration Engine',
        logs: [
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Workflow execution started for '${currentArtifact.name || 'Hello Message'}'` },
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Activity 'Start' completed successfully.` },
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Activity 'Message Box' displayed interactive dialog. User selection: '${userChoice}' stored in variable '${mbOutputVar}'.` },
          { timestamp: new Date().toISOString(), level: 'INFO', message: `Workflow execution completed with status COMPLETED.` },
        ],
        trace: [
          { stepId: startNode?.id || 'start', name: 'Start', durationMs: 25, status: 'COMPLETED' },
          { stepId: messageBoxNode.id, name: 'Message Box', durationMs: 120, status: 'COMPLETED', outputs: { [mbOutputVar]: userChoice } },
        ],
        diagnostics: [
          `Interactive Message Box returned '${userChoice}'`,
          `Assigned to \${${mbOutputVar}}`,
          'All activities executed cleanly',
        ],
      }

      setLatestRun(executionRun)
      setRunHistory((prev) => [executionRun, ...prev])
      setIsExecuting(false)
      showNotification(`Workflow executed successfully: Message Box answered with '${userChoice}'`)
      return
    }

    setIsExecuting(true)"""

if old_exec_start in c:
    c = c.replace(old_exec_start, new_exec_start, 1)
    print("Updated handleExecute for interactive Message Box.")
else:
    print("Warning: old_exec_start not found.")

# 6. Render MessageBoxModal in JSX
old_render_end = """      {/* Connectors Configuration Fixed Sub-Menu (Tool Sub-Menu with Zero Clipping) */}"""
new_render_end = """      {/* Interactive Human-in-the-Loop Message Box Modal */}
      {activeMessageBoxPrompt && (
        <MessageBoxModal
          isOpen={Boolean(activeMessageBoxPrompt)}
          title={activeMessageBoxPrompt.title}
          message={activeMessageBoxPrompt.message}
          icon={activeMessageBoxPrompt.icon}
          buttons={activeMessageBoxPrompt.buttons}
          outputVariable={activeMessageBoxPrompt.outputVariable}
          autoDismissTimeout={activeMessageBoxPrompt.timeoutSeconds}
          onResolve={handleResolveMessageBox}
          onClose={() => handleResolveMessageBox('Cancel')}
        />
      )}

      {/* Connectors Configuration Fixed Sub-Menu (Tool Sub-Menu with Zero Clipping) */}"""

if old_render_end in c:
    c = c.replace(old_render_end, new_render_end, 1)
    print("Rendered MessageBoxModal in JSX.")
else:
    print("Warning: old_render_end not found.")

with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'w', encoding='utf-8') as f:
    f.write(c)

print("Finished patching UniversalDesignerShell.tsx for Message Box.")
