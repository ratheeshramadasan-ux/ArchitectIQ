import re

# 1. Update UniversalExecutionWorkbench.tsx
wb_path = "apps/web-studio/src/components/designer-framework/UniversalExecutionWorkbench.tsx"
with open(wb_path, "r", encoding="utf-8") as f:
    wb_code = f.read()

target_wb_logs = """  const logs = (latestRun?.logs && latestRun.logs.length > 0) ? latestRun.logs : liveLogs
  const filteredLogs = logs.filter((log) => {
    const matchLevel = logFilter === 'ALL' || log.level === logFilter
    const matchSearch = !logSearch || log.message.toLowerCase().includes(logSearch.toLowerCase())
    return matchLevel && matchSearch
  })"""

new_wb_logs = """  const combinedLogs = React.useMemo(() => {
    const runLogs = latestRun?.logs || []
    const map = new Map<string, { timestamp: string; level: 'INFO' | 'WARN' | 'ERROR'; message: string; stepId?: string }>()
    for (const l of runLogs) {
      map.set(`${l.timestamp}_${l.message}`, l)
    }
    for (const l of liveLogs) {
      map.set(`${l.timestamp}_${l.message}`, l)
    }
    return Array.from(map.values())
  }, [latestRun?.logs, liveLogs])

  const filteredLogs = combinedLogs.filter((log) => {
    const matchLevel = logFilter === 'ALL' || log.level === logFilter
    const matchSearch = !logSearch || log.message.toLowerCase().includes(logSearch.toLowerCase())
    return matchLevel && matchSearch
  })"""

if target_wb_logs in wb_code:
    wb_code = wb_code.replace(target_wb_logs, new_wb_logs)
    with open(wb_path, "w", encoding="utf-8") as f:
        f.write(wb_code)
    print("Updated UniversalExecutionWorkbench.tsx with combinedLogs.")
else:
    print("target_wb_logs not found in UniversalExecutionWorkbench.tsx")

# 2. Update UniversalDesignerShell.tsx handleResolveMessageBox and handleExecute
shell_path = "apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx"
with open(shell_path, "r", encoding="utf-8") as f:
    shell_code = f.read()

# Inspect handleResolveMessageBox
old_resolve = """  const handleResolveMessageBox = useCallback(async (selectedOption: string) => {
    if (!activeMessageBoxPrompt) return
    const prompt = activeMessageBoxPrompt
    setActiveMessageBoxPrompt(null)

    if (prompt.onResolve) {
      prompt.onResolve(selectedOption)
      return
    }

    if (debugState.sessionId) {"""

new_resolve = """  const handleResolveMessageBox = useCallback(async (selectedOption: string) => {
    if (!activeMessageBoxPrompt) return
    const prompt = activeMessageBoxPrompt
    setActiveMessageBoxPrompt(null)

    const cleanVarName = String(prompt.outputVariable || 'message_box_result').replace(/^variables\\./, '').replace(/^\\$\\{|\\}$/g, '')

    // Update variables state with human-in-the-loop choice
    setVariables((prev) => {
      const idx = prev.findIndex((v) => v.name === cleanVarName)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], defaultValue: selectedOption }
        return next
      }
      return [
        ...prev,
        {
          id: `var-${cleanVarName}`,
          name: cleanVarName,
          type: 'string',
          scope: 'WORKFLOW',
          defaultValue: selectedOption,
          description: `Output result from Message Box activity`,
        },
      ]
    })

    // Also sync to debugState.variables
    setDebugState((prev) => ({
      ...prev,
      variables: {
        ...prev.variables,
        [cleanVarName]: {
          name: cleanVarName,
          scope: 'Flow',
          type: 'string',
          currentValue: selectedOption,
          lastUpdated: new Date().toISOString(),
          isChanged: true,
        },
      },
    }))

    // Stream live log event for user selection
    const resTimestamp = new Date().toISOString()
    window.dispatchEvent(
      new CustomEvent('architectiq:execution_log', {
        detail: {
          timestamp: resTimestamp,
          level: 'INFO',
          message: `Activity 'Message Box' prompt resolved. User selected: '${selectedOption}' stored in variable '${cleanVarName}'.`,
        },
      })
    )

    // Update latestRun with user selection
    setLatestRun((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        logs: [
          ...prev.logs,
          {
            timestamp: resTimestamp,
            level: 'INFO',
            message: `Activity 'Message Box' prompt resolved. User selected: '${selectedOption}' stored in variable '${cleanVarName}'.`,
          },
        ],
        trace: prev.trace?.map((t) =>
          t.stepId === prompt.nodeId
            ? { ...t, status: 'COMPLETED', outputs: { [cleanVarName]: selectedOption } }
            : t
        ),
      }
    })

    if (prompt.onResolve) {
      prompt.onResolve(selectedOption)
      return
    }

    if (debugState.sessionId) {"""

if old_resolve in shell_code:
    shell_code = shell_code.replace(old_resolve, new_resolve)
    print("Updated handleResolveMessageBox successfully.")
else:
    print("old_resolve not found!")

with open(shell_path, "w", encoding="utf-8") as f:
    f.write(shell_code)
print("Completed patching.")
