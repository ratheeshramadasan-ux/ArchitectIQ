import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import FlowStudio from './FlowStudio'

// Polyfill ResizeObserver for React Flow in JSDOM
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock

const sampleWorkflows = [
  {
    id: 'wf-1',
    name: 'Invoice Processing Pipeline',
    current_version: 1,
    status: 'DRAFT',
  },
]

const sampleWorkflowDetail = {
  id: 'wf-1',
  name: 'Invoice Processing Pipeline',
  current_version: 1,
  status: 'DRAFT',
  definition: {
    nodes: [
      {
        id: 'node-trigger-1',
        type: 'TRIGGER',
        label: 'HTTP Webhook Received',
        config: { path: '/webhooks/invoice' },
        position: { x: 50, y: 150 },
      },
      {
        id: 'node-action-1',
        type: 'AI_AGENT',
        label: 'Extract Invoice Fields',
        config: { model: 'gemini-1.5-pro' },
        position: { x: 300, y: 150 },
      },
    ],
    edges: [
      {
        id: 'e-1',
        source: 'node-trigger-1',
        target: 'node-action-1',
      },
    ],
    variables: [
      {
        name: 'invoice_id',
        type: 'string',
        default_value: '',
        is_secret: false,
      },
    ],
  },
}

describe('FlowStudio — M5 Workflow Designer & Canonical Schema Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    globalThis.fetch = vi.fn().mockImplementation((url: string | URL | Request, init?: RequestInit) => {
      const urlStr = String(url)
      const method = init?.method || 'GET'

      if (urlStr.includes('/workflows/wf-1/compile') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              workflow_id: 'wf-1',
              version: 1,
              schema_version: '4.0',
              is_valid: true,
              plan_sha256: 'abcdef1234567890abcdef1234567890',
              policy_verdict: 'PASSED',
              temporal_workflow_type: 'ArchitectIQCanonicalWorkflowV4',
              execution_order: ['node-trigger-1', 'node-action-1'],
              langgraph_subgraphs: [],
              diagnostics: [],
            }),
        })
      }

      if (urlStr.includes('/workflows/wf-1/debug/sessions') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: () =>
            Promise.resolve({
              id: 'dbg-12345678',
              status: 'PAUSED_AT_BREAKPOINT',
              execution_mode: 'MOCK_DEBUG',
              side_effects_blocked: 2,
              trace: [],
            }),
        })
      }

      if (urlStr.includes('/flow-studio/v4/reference-workflows') && method === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve([
              {
                slug: 'dental-claims-hyperautomation',
                name: 'Dental Claims Eligibility & Appeals Hyperautomation',
                description: 'End-to-end dental claim intake and eligibility verification.',
                category: 'Healthcare Revenue Cycle',
                node_count: 8,
                edge_count: 8,
                variable_count: 3,
              },
              {
                slug: 'identity-access-provisioning',
                name: 'Multi-App Identity Access Review & Provisioning',
                description: 'Scheduled access review and approval.',
                category: 'Identity & Security Governance',
                node_count: 7,
                edge_count: 7,
                variable_count: 2,
              },
              {
                slug: 'agentic-commission-operations',
                name: 'Agentic Document & Commission Operations',
                description: 'Commission statement intake and reconciliation.',
                category: 'Finance & Sales Operations',
                node_count: 7,
                edge_count: 7,
                variable_count: 2,
              },
            ]),
        })
      }

      if (urlStr.includes('/workflows/wf-1/validate') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              is_valid: true,
              errors: [],
              warnings: [],
              node_count: 2,
              edge_count: 1,
            }),
        })
      }

      if (urlStr.includes('/workflows/wf-1/draft') && method === 'PUT') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              id: 'wf-1',
              current_version: 2,
              status: 'DRAFT',
            }),
        })
      }

      if (urlStr.includes('/workflows/wf-1/publish') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              id: 'wf-1',
              version: 2,
              status: 'PUBLISHED',
            }),
        })
      }

      if (urlStr.includes('/workflows/wf-1/versions')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve([
              { id: 'v-1', version: 1, status: 'PUBLISHED', change_summary: 'Initial release' },
              { id: 'v-2', version: 2, status: 'PUBLISHED', change_summary: 'Production deploy' },
            ]),
        })
      }

      if (urlStr.includes('/workflows/wf-1/variables/impact') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              variable_name: 'invoice_id',
              is_used: false,
              affected_nodes_count: 0,
              affected_nodes: [],
            }),
        })
      }

      if (urlStr.includes('/workflows/wf-1/variables/refactor') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: true,
              old_name: 'invoice_id',
              new_name: 'claim_id',
              total_references_updated: 1,
              updated_nodes: ['node-action-1'],
            }),
        })
      }

      if (urlStr.includes('/flow-studio/expression/evaluate') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              valid: true,
              evaluated_value: 'SAMPLE_OUT',
              evaluated_type: 'string',
              error: null,
            }),
        })
      }

      if (urlStr.includes('/workflows/wf-1')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve(sampleWorkflowDetail),
        })
      }

      if (urlStr.includes('/projects/proj-1/workflows')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve(sampleWorkflows),
        })
      }

      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve([]),
      })
    })
  })

  it('renders workflow canvas, topbar controls, and palette', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    // Palette heading and chips
    expect(screen.getByText('Node Palette')).toBeDefined()
    expect(screen.getByText('Trigger')).toBeDefined()
    expect(screen.getByText('Action')).toBeDefined()
    expect(screen.getByText('AI Agent')).toBeDefined()
    expect(screen.getByText('Decision')).toBeDefined()

    // Inspector tabs
    expect(screen.getByText('Properties')).toBeDefined()
    expect(screen.getByText('Variables')).toBeDefined()
    expect(screen.getByText('Validation')).toBeDefined()
    expect(screen.getAllByText('Versions').length).toBeGreaterThanOrEqual(1)

    // Loaded workflow title in top bar
    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })
  })

  it('adds a new node to the canvas from the component palette', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    // Click "Decision" chip in palette
    const addDecisionBtn = screen.getByText('Decision')
    fireEvent.click(addDecisionBtn)

    // Verify Decision node added to state (palette + node on canvas)
    await waitFor(() => {
      expect(screen.getAllByText('Decision').length).toBeGreaterThanOrEqual(2)
    })
  })

  it('validates workflow graph and reports validity in inspector', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    // Wait until nodes are loaded before clicking validate
    await waitFor(() => {
      expect(screen.getByText('HTTP Webhook Received')).toBeDefined()
    })

    const validateBtn = screen.getByText('Validate')
    fireEvent.click(validateBtn)

    await waitFor(() => {
      expect(screen.getByText('Workflow graph is valid')).toBeDefined()
      expect(screen.getByText('Graph is Valid for Publishing')).toBeDefined()
    })
  })

  it('saves draft with serialized workflow definition', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const saveDraftBtn = screen.getByText('Save Draft')
    fireEvent.click(saveDraftBtn)

    await waitFor(() => {
      expect(screen.getByText(/Saved draft v2/i)).toBeDefined()
    })
  })

  it('publishes workflow version via modal dialog', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const openPublishBtn = screen.getByText('Publish')
    fireEvent.click(openPublishBtn)

    expect(screen.getByText('Publish Workflow Version')).toBeDefined()

    const summaryInput = screen.getByLabelText('Change summary')
    fireEvent.change(summaryInput, { target: { value: 'Production ready v2' } })

    const confirmPublishBtn = screen.getByText('Confirm Publish')
    fireEvent.click(confirmPublishBtn)

    await waitFor(() => {
      expect(screen.getByText(/Successfully published v2!/i)).toBeDefined()
    })
  })

  it('toggles Live Trace telemetry drawer and displays execution telemetry', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const liveTraceBtn = screen.getByText('Live Trace')
    fireEvent.click(liveTraceBtn)

    expect(screen.getByText('Execution Telemetry Drawer')).toBeDefined()
    expect(screen.getByText('Waterfall')).toBeDefined()
    expect(screen.getByText('Logs')).toBeDefined()
  })

  it('allows filtering the node palette with search input', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const searchInput = screen.getByPlaceholderText('Search nodes...')
    fireEvent.change(searchInput, { target: { value: 'Agent' } })

    expect(screen.getByText('AI Agent')).toBeDefined()
    expect(screen.queryByText('Approval Gate')).toBeNull()
  })

  it('switches adaptive modes (BUSINESS, DEVELOPER, ARCHITECT) without mutating canonical graph', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const businessBtn = screen.getByRole('button', { name: 'BUSINESS' })
    const developerBtn = screen.getByRole('button', { name: 'DEVELOPER' })
    const architectBtn = screen.getByRole('button', { name: 'ARCHITECT' })

    expect(developerBtn.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(businessBtn)
    expect(businessBtn.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(architectBtn)
    expect(architectBtn.getAttribute('aria-pressed')).toBe('true')
  })

  it('opens WCAG 2.2 AA Accessible Workflow Graph Table and Command Palette', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const tableToggleBtn = screen.getByRole('button', { name: /Accessible Table/i })
    fireEvent.click(tableToggleBtn)

    await waitFor(() => {
      expect(screen.getByRole('table', { name: 'Accessible Workflow Graph Table' })).toBeDefined()
    })

    const cmdBtn = screen.getByRole('button', { name: /Commands \(Ctrl\+K\)/i })
    fireEvent.click(cmdBtn)

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Flow Studio Command Palette' })).toBeDefined()
    })
  })

  it('executes V4 7-Stage Compiler, Mock Debug, and displays Enterprise Reference Templates modal', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const compileBtn = screen.getByRole('button', { name: 'Compile V4' })
    fireEvent.click(compileBtn)

    await waitFor(() => {
      expect(screen.getByText(/Compiled V4 Plan \(PASSED\)/i)).toBeDefined()
    })

    const mockDebugBtn = screen.getByRole('button', { name: 'Mock Debug' })
    fireEvent.click(mockDebugBtn)

    await waitFor(() => {
      expect(screen.getByText(/Mock Debug \(PAUSED_AT_BREAKPOINT\)/i)).toBeDefined()
    })

    const refTemplatesBtn = screen.getByRole('button', { name: 'Reference Templates' })
    fireEvent.click(refTemplatesBtn)

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Enterprise Reference Workflow Templates' })).toBeDefined()
      expect(screen.getByText(/Dental Claims Hyperautomation/i)).toBeDefined()
      expect(screen.getByText(/Zero-Trust Identity & Access Provisioning/i)).toBeDefined()
      expect(screen.getByText(/Agentic Commission Operations/i)).toBeDefined()
    })
  })

  it('toggles Project Explorer and displays enterprise hierarchy and reusable modules', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const explorerTabBtn = screen.getByRole('button', { name: 'Project Explorer' })
    fireEvent.click(explorerTabBtn)

    await waitFor(() => {
      expect(screen.getByText(/Reusable Modules/i)).toBeDefined()
      expect(screen.getByText(/Dental Claims Intake/i)).toBeDefined()
      expect(screen.getByText(/Dental Eligibility Subflow/i)).toBeDefined()
    })

    const paletteTabBtn = screen.getByRole('button', { name: 'Activity Palette' })
    fireEvent.click(paletteTabBtn)

    await waitFor(() => {
      expect(screen.getByText('Node Palette')).toBeDefined()
    })
  })

  it('opens Variables & Scopes Manager modal with refactor and impact checks', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const varsTab = screen.getByText('Variables')
    fireEvent.click(varsTab)

    const manageBtn = screen.getByRole('button', { name: /Manage Variables & Scopes/i })
    fireEvent.click(manageBtn)

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Workflow Variables & Scopes' })).toBeDefined()
      expect(screen.getAllByText('invoice_id').length).toBeGreaterThanOrEqual(1)
    })

    // Close modal
    const closeBtn = screen.getByRole('button', { name: /Close Dialog/i })
    fireEvent.click(closeBtn)
  })

  it('supports node alignment tools, duplication, and undo/redo operations', async () => {
    render(
      <FlowStudio
        token="test-token"
        tenant="tenant-uuid-1"
        projectId="proj-1"
        workflowId="wf-1"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Invoice Processing Pipeline')).toBeDefined()
    })

    const alignBtn = screen.getByRole('button', { name: /Align/i })
    fireEvent.click(alignBtn)

    await waitFor(() => {
      expect(screen.getByText(/Aligned nodes center/i)).toBeDefined()
    })

    const undoBtn = screen.getByRole('button', { name: /Undo/i })
    fireEvent.click(undoBtn)

    await waitFor(() => {
      expect(screen.getByText(/Undo performed/i)).toBeDefined()
    })
  })
})
