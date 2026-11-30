import sys

file_path = r'apps\web-studio\src\ManageFoldersStudio.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Imports
import_needle = "import './ManageFoldersStudio.css'"
dashboard_imports = """import { BarChart3, Eye } from 'lucide-react'
import { ExecutiveDashboardView } from './components/dashboard/ExecutiveDashboardView'
import { ExecutionAnalyticsView } from './components/dashboard/ExecutionAnalyticsView'
import { RuntimeCapacityDashboardView } from './components/dashboard/RuntimeCapacityDashboardView'
import { ProcessDashboardView } from './components/dashboard/ProcessDashboardView'
import { ReportingCenterView } from './components/dashboard/ReportingCenterView'
import './ManageFoldersStudio.css'"""

if import_needle in text and "ExecutiveDashboardView" not in text:
    text = text.replace(import_needle, dashboard_imports, 1)
    print("1. Added dashboard imports")

# 2. Types
types_needle = "export type MasterCategoryType = 'Overview' | 'Resources' | 'Operations' | 'Governance'"
types_replacement = """export type MasterCategoryType =
  | 'Overview'
  | 'Dashboard'
  | 'Resources'
  | 'Execution & Operations'
  | 'Observability & Diagnostics'
  | 'Governance'
  | 'Operations'

export type DashboardSubNavType =
  | 'Executive View'
  | 'Execution Analytics'
  | 'Runtime & Capacity'
  | 'Process View'
  | 'Reports'

export type ExecutionOpsSubNavType =
  | 'Jobs'
  | 'Triggers'
  | 'Schedules'
  | 'Runtime'
  | 'Maintenance'
  | 'Cost & Capacity'

export type ObservabilitySubNavType =
  | 'Events & History'
  | 'Errors'
  | 'Metrics & Health'
  | 'Logs'
  | 'Traces'
  | 'Audit'
  | 'Archive'"""

if types_needle in text:
    text = text.replace(types_needle, types_replacement, 1)
    print("2. Updated MasterCategoryType and added subnav types")

# 3. State variables
state_needle = "const [operationsSubNav, setOperationsSubNav] = useState<OperationsSubNavType>('Jobs')"
state_replacement = """const [operationsSubNav, setOperationsSubNav] = useState<OperationsSubNavType>('Jobs')
  const [dashboardSubNav, setDashboardSubNav] = useState<DashboardSubNavType>('Executive View')
  const [execOpsSubNav, setExecOpsSubNav] = useState<ExecutionOpsSubNavType>('Jobs')
  const [observabilitySubNav, setObservabilitySubNav] = useState<ObservabilitySubNavType>('Events & History')"""

if state_needle in text and "dashboardSubNav" not in text:
    text = text.replace(state_needle, state_replacement, 1)
    print("3. Added dashboardSubNav, execOpsSubNav, observabilitySubNav states")

# 4. Master navigation tabs
old_tabs_start = '<nav className="v44-master-tabs-bar" aria-label="Control Plane Navigation">'
old_tabs_end = '{/* 2. Contextual Sub-Navigation (Shown ONLY for Active Primary Category) */}'

idx_start = text.find(old_tabs_start)
idx_end = text.find(old_tabs_end)

if idx_start != -1 and idx_end != -1:
    old_tabs_block = text[idx_start:idx_end]
    new_tabs_block = """<nav className="v44-master-tabs-bar" aria-label="Control Plane Navigation">
        <div className="v44-master-tabs">
          <button
            data-testid="master-tab-overview"
            aria-label="Master Tab Overview"
            className={`v44-master-tab ${masterCategory === 'Overview' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Overview')}
          >
            <LayoutGrid size={15} />
            <span>Overview</span>
          </button>

          <button
            data-testid="master-tab-dashboard"
            aria-label="Master Tab Dashboard"
            className={`v44-master-tab ${masterCategory === 'Dashboard' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Dashboard')}
          >
            <BarChart3 size={15} />
            <span>Dashboard</span>
          </button>

          <button
            data-testid="master-tab-resources"
            aria-label="Master Tab Resources"
            className={`v44-master-tab ${masterCategory === 'Resources' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Resources')}
          >
            <Layers size={15} />
            <span>Resources</span>
          </button>

          <button
            data-testid="master-tab-execution-operations"
            aria-label="Master Tab Execution & Operations"
            className={`v44-master-tab ${masterCategory === 'Execution & Operations' || masterCategory === 'Operations' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Execution & Operations')}
          >
            <PlayCircle size={15} />
            <span>Execution & Operations</span>
          </button>

          <button
            data-testid="master-tab-observability-diagnostics"
            aria-label="Master Tab Observability & Diagnostics"
            className={`v44-master-tab ${masterCategory === 'Observability & Diagnostics' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Observability & Diagnostics')}
          >
            <Eye size={15} />
            <span>Observability & Diagnostics</span>
          </button>

          <button
            data-testid="master-tab-governance"
            aria-label="Master Tab Governance"
            className={`v44-master-tab ${masterCategory === 'Governance' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Governance')}
          >
            <ShieldCheck size={15} />
            <span>Governance</span>
          </button>
        </div>

        """
    text = text[:idx_start] + new_tabs_block + text[idx_end:]
    print("4. Updated 6 master tab buttons")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved patch part 1.")
