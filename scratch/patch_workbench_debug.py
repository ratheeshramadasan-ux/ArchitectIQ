with open('apps/web-studio/src/components/designer-framework/UniversalExecutionWorkbench.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Imports
import_addons = """import { Circle, Layers } from 'lucide-react'
import { VariableWatchPanel } from './debugger/VariableWatchPanel'
import { DebugBreakpointsPanel } from './debugger/DebugBreakpointsPanel'
import { DebugCallStackPanel } from './debugger/DebugCallStackPanel'
import type { DebugSessionState, DebugStepAction } from './debugger/FlowDebugState'
"""

if "import { VariableWatchPanel }" not in content:
    content = content.replace(
        "import type { UniversalVariableDef, UniversalArgumentDef } from './UniversalVariablesEditor'",
        "import type { UniversalVariableDef, UniversalArgumentDef } from './UniversalVariablesEditor'\n" + import_addons
    )

# 2. ALL_WORKBENCH_TABS - add Breakpoints and Call Stack tabs
new_tabs = """  {
    id: 'breakpoints',
    label: 'Breakpoints',
    shortLabel: 'Breakpoints',
    icon: Circle,
    category: 'Development',
    description: 'Breakpoints, conditions and pause triggers',
    isDefault: true,
  },
  {
    id: 'call_stack',
    label: 'Call Stack',
    shortLabel: 'Stack',
    icon: Layers,
    category: 'Development',
    description: 'Subflow and agent stack frames',
    isDefault: false,
  },
"""

if "'breakpoints'" not in content:
    content = content.replace(
        "  {\n    id: 'http_soap',",
        new_tabs + "  {\n    id: 'http_soap',"
    )

# 3. UniversalExecutionWorkbenchProps
props_addon = """  debugState?: DebugSessionState
  onDebugAction?: (action: DebugStepAction) => void
  onUpdateDebugVariable?: (varName: string, newValue: any) => void
  onToggleBreakpoint?: (nodeId: string, enabled: boolean) => void
  onUpdateBreakpointCondition?: (nodeId: string, condition: string) => void
  onDeleteBreakpoint?: (nodeId: string) => void
  onAddBreakpoint?: (nodeId: string, condition?: string) => void
  canvasNodes?: Array<{ id: string; label?: string; data?: any }>
"""

if "debugState?: DebugSessionState" not in content:
    content = content.replace(
        "  onSetDockHeight?: (height: number) => void\n}",
        "  onSetDockHeight?: (height: number) => void\n" + props_addon + "}"
    )

# 4. Component destructured props
prop_destructure = """  onSetDockHeight,
  debugState,
  onDebugAction,
  onUpdateDebugVariable,
  onToggleBreakpoint,
  onUpdateBreakpointCondition,
  onDeleteBreakpoint,
  onAddBreakpoint,
  canvasNodes = [],
}) => {"""

if "canvasNodes = []," not in content:
    content = content.replace(
        "  onSetDockHeight,\n}) => {",
        prop_destructure
    )

# 5. activeVarSubTab state extension to include 'watch'
old_subtab_state = "const [activeVarSubTab, setActiveVarSubTab] = useState<'variables' | 'arguments'>('variables')"
new_subtab_state = """const [activeVarSubTab, setActiveVarSubTab] = useState<'variables' | 'arguments' | 'watch'>('variables')

  useEffect(() => {
    if (debugState && debugState.status !== 'IDLE') {
      setActiveVarSubTab('watch')
    }
  }, [debugState?.status])"""

content = content.replace(old_subtab_state, new_subtab_state)

# 6. Add subtab-watch-btn next to subtab-arguments-btn
watch_btn_markup = """                <button
                  type="button"
                  data-testid="subtab-watch-btn"
                  onClick={() => setActiveVarSubTab('watch')}
                  style={{
                    padding: '3px 10px',
                    borderRadius: 5,
                    border: 'none',
                    background: activeVarSubTab === 'watch' ? 'var(--accent, #BA9731)' : 'transparent',
                    color: activeVarSubTab === 'watch' ? '#000' : 'var(--muted-foreground)',
                    fontWeight: 700,
                    fontSize: '0.70rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Sparkles size={12} />
                  <span>Variable Watch (Live Debug)</span>
                </button>
"""

target_btn_anchor = """                <button
                  type="button"
                  data-testid="subtab-arguments-btn" """

if "subtab-watch-btn" not in content:
    content = content.replace(
        target_btn_anchor,
        watch_btn_markup + target_btn_anchor
    )

# 7. Render VariableWatchPanel inside variables tab when activeVarSubTab === 'watch'
watch_panel_render = """            {activeVarSubTab === 'watch' ? (
              <VariableWatchPanel
                variables={debugState?.variables || {}}
                changesInStep={debugState?.changesInCurrentStep || []}
                isPaused={debugState?.status === 'PAUSED' || debugState?.status === 'READY'}
                onUpdateVariableValue={onUpdateDebugVariable}
              />
            ) : activeVarSubTab === 'variables' ? ("""

if "activeVarSubTab === 'watch' ?" not in content:
    content = content.replace(
        "{activeVarSubTab === 'variables' ? (",
        watch_panel_render
    )

# 8. Render Breakpoints and Call Stack tabs
tab_panels = """        {activeTab === 'breakpoints' && (
          <DebugBreakpointsPanel
            breakpoints={debugState?.breakpoints || {}}
            nodes={canvasNodes}
            onToggleBreakpoint={onToggleBreakpoint || (() => {})}
            onUpdateCondition={onUpdateBreakpointCondition || (() => {})}
            onDeleteBreakpoint={onDeleteBreakpoint || (() => {})}
            onAddBreakpoint={onAddBreakpoint || (() => {})}
          />
        )}

        {activeTab === 'call_stack' && (
          <DebugCallStackPanel
            callStack={debugState?.callStack || []}
          />
        )}
"""

if "{activeTab === 'breakpoints' && (" not in content:
    content = content.replace(
        "{/* Logs Tab */}",
        tab_panels + "\n        {/* Logs Tab */}"
    )

with open('apps/web-studio/src/components/designer-framework/UniversalExecutionWorkbench.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated UniversalExecutionWorkbench.tsx successfully.")
