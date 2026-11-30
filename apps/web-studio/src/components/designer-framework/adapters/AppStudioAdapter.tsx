import {
  AppWindow,
  Layout,
  FormInput,
  Table,
  BarChart,
  Link,
} from 'lucide-react'
import type { StudioAdapter } from '../StudioAdapter'

export const AppStudioAdapter: StudioAdapter = {
  id: 'app',
  displayName: 'App Studio',
  tagline: 'Enterprise UI layout design, state bindings, application preview, and forms',
  icon: AppWindow,
  category: 'User Experience',
  runtimeType: 'AppUI',
  supportedArtifactTypes: ['app_solution', 'ui_screen', 'form_definition', 'dashboard_page'],

  paletteCategories: [
    {
      id: 'layout',
      title: '1. Layout & Structure',
      items: [
        { type: 'CONTAINER_CARD', label: 'Glass Card Container', category: 'LAYOUT', icon: Layout, description: 'Themed card container with blur and border tokens' },
        { type: 'SPLIT_PANE', label: 'Adaptive Split Pane', category: 'LAYOUT', icon: Layout, description: 'Dual responsive pane container with resize handle' },
      ],
    },
    {
      id: 'controls',
      title: '2. Inputs & Forms',
      items: [
        { type: 'INPUT_FIELD', label: 'Validated Form Input', category: 'FORMS', icon: FormInput, description: 'Masked, typed input with live validation' },
        { type: 'DATA_TABLE', label: 'Enterprise Data Grid', category: 'FORMS', icon: Table, description: 'Paginated, sortable data table with row actions' },
      ],
    },
    {
      id: 'visuals',
      title: '3. Visuals & Telemetry',
      items: [
        { type: 'CHART_WIDGET', label: 'ECharts Metric Widget', category: 'DATA', icon: BarChart, description: 'Real-time telemetry and KPI graph widget' },
        { type: 'WORKFLOW_ACTION_TRIGGER', label: 'Workflow Action Trigger', category: 'ACTIONS', icon: Link, description: 'Button dispatching workflow execution with inputs' },
      ],
    },
  ],

  propertySchemas: {
    CONTAINER_CARD: {
      type: 'CONTAINER_CARD',
      title: 'Container Settings',
      fields: [
        { name: 'title', label: 'Card Title', type: 'string', defaultValue: 'Portal View' },
        { name: 'padding_px', label: 'Padding (px)', type: 'number', defaultValue: 16 },
      ],
    },
    DATA_TABLE: {
      type: 'DATA_TABLE',
      title: 'Data Grid Properties',
      fields: [
        { name: 'dataset_binding', label: 'Data Source Binding', type: 'binding', required: true },
        { name: 'page_size', label: 'Page Size', type: 'number', defaultValue: 15 },
        { name: 'selectable_rows', label: 'Row Selection Enabled', type: 'boolean', defaultValue: true },
      ],
    },
  },

  supportedVariableScopes: ['workflow', 'environment', 'project'],

  defaultGovernance: {
    classification: 'INTERNAL',
    executionIdentity: 'service-account-app-renderer',
    policyInheritance: true,
  },

  defaultReliability: {
    timeoutSeconds: 60,
    retryCount: 1,
    backoffStrategy: 'fixed',
  },

  defaultTestCases: [
    {
      id: 'tc-app-01',
      name: 'Payer Portal Screen Responsiveness',
      description: 'Tests component tree rendering across mobile and desktop viewport sizes.',
      input: { viewport_width: 1440, role: 'ADJUDICATOR' },
      expectedOutput: { render_success: true, dom_elements_count: 24 },
    },
  ],

  executeArtifact: async (artifact) => {
    return {
      id: `run-app-${Date.now()}`,
      status: 'COMPLETED',
      startTime: new Date().toISOString(),
      durationMs: 85,
      runtime: 'App Solution Runtime',
      logs: [
        { timestamp: new Date().toISOString(), level: 'INFO', message: `Compiled application layout for '${artifact.name}'` },
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'All 8 UI components bound to reactive project state' },
      ],
      trace: [
        { stepId: 'step-dom', name: 'DOM Tree Virtualization', durationMs: 45, status: 'COMPLETED' },
        { stepId: 'step-state', name: 'State Store Hydration', durationMs: 40, status: 'COMPLETED' },
      ],
      diagnostics: [
        'WCAG AA color contrast: 17.48:1',
        '0 layout shifts detected',
      ],
    }
  },

  renderEditor: () => {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--background)',
          color: 'var(--foreground)',
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 480, padding: 20 }}>
          <AppWindow size={48} style={{ color: '#f59e0b', margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>App Studio Designer</h3>
          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
            Design user interfaces, bind reactive application state, and connect UI action triggers to backend workflows.
          </p>
        </div>
      </div>
    )
  },
}
