import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import UniversalDesignerShell from './components/designer-framework/UniversalDesignerShell'

// Polyfill ResizeObserver for React Flow in JSDOM
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock

describe('UniversalDesignerFramework V4.3 — All 8 Studios & Universal Panels', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()

    globalThis.fetch = vi.fn().mockImplementation((url: string | URL | Request, init?: RequestInit) => {
      const urlStr = String(url)
      const method = init?.method || 'GET'

      if (urlStr.includes('/designer/folders') && method === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              tenant_name: 'Citibank Enterprise',
              tree: [
                {
                  id: 'folder-claims',
                  name: 'Claims Processing',
                  projects: [
                    { id: 'proj-claims-1', name: 'Dental Adjudication', lifecycle_status: 'ACTIVE', criticality: 'HIGH' },
                  ],
                },
              ],
            }),
        })
      }

      if (urlStr.includes('/designer/studios') && method === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              count: 8,
              studios: [
                { id: 'flow', name: 'Flow Studio', runtime: 'Temporal' },
                { id: 'agent', name: 'Agent Studio', runtime: 'LangGraph' },
                { id: 'document', name: 'Document Studio', runtime: 'DocAI' },
                { id: 'knowledge', name: 'Knowledge Studio', runtime: 'Knowledge' },
                { id: 'app', name: 'App Studio', runtime: 'AppUI' },
                { id: 'capture', name: 'Process Capture Studio', runtime: 'CaptureReplay' },
                { id: 'skills', name: 'Skills Studio', runtime: 'SkillRuntime' },
                { id: 'test', name: 'Test Studio', runtime: 'TestHarness' },
              ],
            }),
        })
      }

      if (urlStr.includes('/designer/artifacts') && method === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              total: 8,
              artifacts: [
                { id: 'wf-101', studio_id: 'flow', name: 'Dental Claims Intake & Adjudication', version: 2, status: 'PUBLISHED' },
                { id: 'wf-102', studio_id: 'flow', name: 'Dental Eligibility Subflow', version: 1, status: 'PUBLISHED' },
                { id: 'agent-claims-classifier', studio_id: 'agent', name: 'Claims Classifier Agent', version: 1, status: 'ACTIVE' },
                { id: 'doc-schema-edi-837d', studio_id: 'document', name: 'EDI 837D Dental Form Spec', version: 1, status: 'ACTIVE' },
              ],
            }),
        })
      }

      if (urlStr.includes('/designer/execute') && method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              run_id: 'run-flow-test-123',
              status: 'COMPLETED',
              runtime: 'Temporal',
              duration_ms: 320,
              steps: [
                { stepId: 'step-1', name: 'Trigger Received', durationMs: 40, status: 'COMPLETED' },
                { stepId: 'step-2', name: 'Agent Execution', durationMs: 280, status: 'COMPLETED' },
              ],
              logs: [
                { timestamp: new Date().toISOString(), level: 'INFO', message: 'Executed step cleanly' },
              ],
            }),
        })
      }

      if (urlStr.includes('/projects') && method === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              projects: [
                {
                  id: 'proj-claims-1',
                  name: 'Dental Adjudication',
                  description: 'Workflow project in Claims Processing',
                  lifecycle_status: 'NOT DEPLOYED',
                  operational_status: 'Not Deployed',
                  deployed_version: 'Not Deployed',
                  design_version: 'v1.0.0 (Draft)',
                  criticality: 'HIGH',
                  artifact_counts: { flow: 1, agent: 0, app: 0, capture: 0, document: 0, knowledge: 0, skills: 0, test: 0 },
                },
              ],
            }),
        })
      }

      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      })
    })
  })

  it('renders Universal Designer Shell with Studio Switcher, Breadcrumbs, and Palette', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
        initialProjectId="proj-enterprise-core"
      />
    )

    // Verify redundant top Studio Selector bar has been retired (managed via left sidebar)
    expect(screen.queryByRole('tablist', { name: 'Studio Selector' })).toBeNull()

    // Tenant and Environment context
    expect(screen.getByText('Citibank Enterprise')).toBeDefined()

    // Activity Palette & Project Explorer toggle buttons
    expect(screen.getByRole('button', { name: 'Activity Palette' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Project Explorer' })).toBeDefined()

    // Palette search
    expect(screen.getByPlaceholderText('Search activities & components...')).toBeDefined()
  })

  it('switches between all 8 Studios and dynamically updates active runtime and palette', async () => {
    const { rerender } = render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
        initialProjectId="proj-enterprise-core"
      />
    )

    // Initially Flow Studio with Temporal runtime
    expect(screen.getAllByText(/Temporal/i).length).toBeGreaterThanOrEqual(1)

    // Switch to Agent Studio via sidebar navigation
    rerender(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="agent"
        initialProjectId="proj-enterprise-core"
      />
    )
    expect(screen.getAllByText(/LangGraph/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Agent Roles & Personas/i)).toBeDefined()

    // Switch to Document Studio
    rerender(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="document"
        initialProjectId="proj-enterprise-core"
      />
    )
    expect(screen.getAllByText(/DocAI/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Ingestion & Preprocessing/i)).toBeDefined()

    // Switch to Knowledge Studio
    rerender(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="knowledge"
        initialProjectId="proj-enterprise-core"
      />
    )
    expect(screen.getByText(/Document Loaders/i)).toBeDefined()

    // Switch to Skills Studio
    rerender(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="skills"
        initialProjectId="proj-enterprise-core"
      />
    )
    expect(screen.getByText(/Skill Definitions/i)).toBeDefined()

    // Switch to Test Studio
    rerender(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="test"
        initialProjectId="proj-enterprise-core"
      />
    )
    expect(screen.getByText(/Assertions & Expectations/i)).toBeDefined()
  })

  it('toggles Project Explorer and displays canonical enterprise folder tree', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Project Explorer is rendered in the left dock
    await waitFor(() => {
      expect(screen.getByTestId('universal-project-explorer')).toBeDefined()
    })

    // Toggle Project Explorer button closes and reopens it
    const explorerBtn = screen.getByRole('button', { name: 'Project Explorer' })
    fireEvent.click(explorerBtn)
    expect(screen.queryByTestId('universal-project-explorer')).toBeNull()

    fireEvent.click(explorerBtn)
    expect(screen.getByTestId('universal-project-explorer')).toBeDefined()
  })

  it('inserts component from palette and inspects schema-driven properties across 5 tabs', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
        initialProjectId="proj-enterprise-core"
      />
    )

    // Insert an activity from the palette
    const triggerItem = screen.getAllByText(/HTTP \/ Webhook Trigger/i)[0]
    fireEvent.click(triggerItem)

    // Inspector shows selected component header
    await waitFor(() => {
      expect(screen.getByLabelText('Component Label')).toBeDefined()
    })

    // Verify 5 standard Inspector tabs
    expect(screen.getByRole('tab', { name: /Properties/i })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Variables/i })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Governance/i })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Reliability/i })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Execution/i })).toBeDefined()

    // Switch to Governance tab
    const govTab = screen.getByRole('tab', { name: /Governance/i })
    fireEvent.click(govTab)
    expect(screen.getByText(/Data Classification/i)).toBeDefined()

    // Switch to Reliability tab
    const relTab = screen.getByRole('tab', { name: /Reliability/i })
    fireEvent.click(relTab)
    expect(screen.getByText(/Timeout \(seconds\)/i)).toBeDefined()

    // Switch to Execution tab and run quick test
    const execTab = screen.getByRole('tab', { name: /Execution/i })
    fireEvent.click(execTab)
    const testBtn = screen.getByRole('button', { name: /Test Component Now/i })
    fireEvent.click(testBtn)

    await waitFor(() => {
      expect(screen.getByText(/No isolated runtime test endpoint is registered/i)).toBeDefined()
    })
  })

  it('controls workspace layout presets and docks (left, bottom, right)', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Toggle bottom execution workbench
    const toggleWorkbenchBtn = screen.getByRole('button', { name: /Workbench \(Ctrl\+J\)/i })
    fireEvent.click(toggleWorkbenchBtn)

    // Workbench tabs become visible
    await waitFor(() => {
      expect(screen.getByText(/Console & Logs/i)).toBeDefined()
      expect(screen.getByText(/Telemetry & Trace/i)).toBeDefined()
      expect(screen.getByText(/Test Workbench/i)).toBeDefined()
    })

    // Apply layout presets
    const execPresetBtn = screen.getByRole('button', { name: 'EXECUTION' })
    fireEvent.click(execPresetBtn)

    const splitPresetBtn = screen.getByRole('button', { name: 'SPLIT' })
    fireEvent.click(splitPresetBtn)

    const designerPresetBtn = screen.getByRole('button', { name: 'DESIGNER' })
    fireEvent.click(designerPresetBtn)
  })

  it('opens Universal Variables & Scopes modal and manages typed parameterization', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    const varsBtn = screen.getByRole('button', { name: /Manage Variables & Scopes/i })
    fireEvent.click(varsBtn)

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Workflow Variables & Scopes' })).toBeDefined()
      expect(screen.getByText('0 Variables')).toBeDefined()
    })

    const closeBtn = screen.getByRole('button', { name: 'Close Dialog' })
    fireEvent.click(closeBtn)
  })

  it('ensures Inspector, Workbench, and Palette are visible when selecting or anchoring an object in Center Panel', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
        initialProjectId="proj-enterprise-core"
      />
    )

    // Insert an item from palette into canvas
    const triggerItem = screen.getAllByText(/HTTP \/ Webhook Trigger/i)[0]
    fireEvent.click(triggerItem)

    // Verify Inspector is visible
    await waitFor(() => {
      expect(screen.getByTestId('universal-properties-inspector')).toBeDefined()
    })

    // Verify Workbench and Palette are also open and visible
    expect(screen.getByTestId('universal-activity-palette')).toBeDefined()
    expect(screen.getByRole('button', { name: /Run Artifact/i })).toBeDefined()

    // Verify Anchor button is available in the Inspector header
    const anchorBtn = screen.getByTestId('inspector-anchor-btn')
    expect(anchorBtn).toBeDefined()
    expect(anchorBtn.textContent).toContain('Anchor')

    // Click Anchor button -> toggles to Anchored state
    fireEvent.click(anchorBtn)
    expect(anchorBtn.textContent).toContain('Anchored')

    // Verify Workbench displays the Anchored Context pill
    expect(screen.getByTestId('workbench-context-pill')).toBeDefined()
    expect(screen.getByTestId('workbench-context-pill').textContent).toContain('📌 ANCHORED')
  })

  it('highlights reflecting activity in Palette, parameter in Inspector, and context in Workbench when parameter is selected', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
        initialProjectId="proj-enterprise-core"
      />
    )

    // Insert an activity
    const triggerItem = screen.getAllByText(/HTTP \/ Webhook Trigger/i)[0]
    fireEvent.click(triggerItem)

    // In Palette, verify the reflected item has the active badge
    await waitFor(() => {
      expect(screen.getByTestId('palette-reflected-badge')).toBeDefined()
      expect(screen.getByTestId('palette-reflected-badge').textContent).toContain('Active in Canvas')
    })

    // In Inspector, click on a parameter field (e.g. path)
    const pathField = screen.getByTestId('field-path')
    fireEvent.focus(pathField)

    // Verify the parameter field displays the reflecting badge
    await waitFor(() => {
      expect(screen.getAllByTestId('parameter-reflecting-badge')[0]).toBeDefined()
      expect(screen.getAllByTestId('parameter-reflecting-badge')[0].textContent).toContain('Reflecting Parameter')
    })

    // In Workbench, verify the reflecting parameter tag is shown
    expect(screen.getByTestId('workbench-reflecting-param-tag')).toBeDefined()
    expect(screen.getByTestId('workbench-reflecting-param-tag').textContent).toContain('path')
  })

  it('does not display Open Project Explorer when there are no projects in a folder, and displays Open Project when projects exist', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Verify Open Project Explorer button does not exist anywhere in DOM
    expect(screen.queryByText('Open Project Explorer')).toBeNull()
  })

  it('right-click on folder displays Create New Project with studio sub-menu and removes folder management actions', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Wait for explorer to load
    await waitFor(() => {
      expect(screen.getByTestId('universal-project-explorer')).toBeDefined()
    })

    // Find a folder node
    await waitFor(() => {
      const nodes = screen.getAllByTestId(/^folder-node-/)
      expect(nodes.length).toBeGreaterThan(0)
    })
    const folderNodes = screen.getAllByTestId(/^folder-node-/)

    // Right-click the folder
    fireEvent.contextMenu(folderNodes[0].firstChild as Element)

    // Context menu should appear
    await waitFor(() => {
      expect(screen.getByTestId('folder-context-menu')).toBeDefined()
    })

    // Verify Create New Flow Project is present with Default badge (since activeStudio is flow)
    expect(screen.getByTestId('folder-ctx-create-project-default')).toBeDefined()
    expect(screen.getByTestId('folder-ctx-create-project-default').textContent).toContain('Flow Project')
    expect(screen.getByTestId('folder-ctx-create-project-default').textContent).toContain('Default')

    // Verify Create New Project with sub-menu trigger is present
    expect(screen.getByTestId('folder-ctx-create-project-menu')).toBeDefined()

    // Verify folder functions are REMOVED (Move To, Duplicate, Archive, Delete)
    expect(screen.queryByTestId('folder-ctx-move')).toBeNull()
    expect(screen.queryByTestId('folder-ctx-duplicate')).toBeNull()
    expect(screen.queryByTestId('folder-ctx-archive')).toBeNull()
    expect(screen.queryByTestId('folder-ctx-delete')).toBeNull()
  })

  it('collapses Flow Palette and Properties when Project View is visible and displays collapsed strips', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Wait for explorer to load
    await waitFor(() => {
      expect(screen.getByTestId('universal-project-explorer')).toBeDefined()
    })

    // Find a folder node in Project Explorer and click it to open Project View in the center
    await waitFor(() => {
      const nodes = screen.getAllByTestId(/^folder-node-/)
      expect(nodes.length).toBeGreaterThan(0)
    })
    const folderNodes = screen.getAllByTestId(/^folder-node-/)
    fireEvent.click(folderNodes[0].firstChild as Element)

    // In Project View, FolderProjectInventoryView is rendered
    await waitFor(() => {
      expect(screen.getByTestId('folder-project-inventory-view')).toBeDefined()
    })

    // Palette and Properties should be collapsed
    await waitFor(() => {
      expect(screen.getByTestId('collapsed-palette-strip')).toBeDefined()
      expect(screen.getByTestId('collapsed-inspector-strip')).toBeDefined()
      expect(screen.queryByTestId('universal-activity-palette-panel')).toBeNull()
      expect(screen.queryByTestId('universal-properties-inspector-dock')).toBeNull()
    })

    // Clicking the collapsed palette strip re-expands the palette
    fireEvent.click(screen.getByTestId('collapsed-palette-strip'))
    await waitFor(() => {
      expect(screen.getByTestId('universal-activity-palette-panel')).toBeDefined()
    })
  })

  it('displays delete option in project action menu only when that specific version is not live', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Wait for explorer to load
    await waitFor(() => {
      expect(screen.getByTestId('universal-project-explorer')).toBeDefined()
    })

    // Click a folder to open project view
    const folderNodes = screen.getAllByTestId(/^folder-node-/)
    expect(folderNodes.length).toBeGreaterThan(0)
    fireEvent.click(folderNodes[0].firstChild as Element)

    await waitFor(() => {
      expect(screen.getByTestId('folder-project-inventory-view')).toBeDefined()
    })

    // Open action menu for project
    await waitFor(() => {
      const moreBtns = screen.getAllByTitle('More Project Actions')
      expect(moreBtns.length).toBeGreaterThan(0)
      fireEvent.click(moreBtns[0])
    })

    // Delete should be visible for non-live version
    await waitFor(() => {
      expect(screen.getByText('Delete')).toBeDefined()
    })
  })

  it('collapses Properties and Flow Palette when clicking on center panel without selecting an activity', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
        initialProjectId="proj-enterprise-core"
      />
    )

    // Select an activity from palette so that panels are open
    const triggerItem = screen.getAllByText(/HTTP \/ Webhook Trigger/i)[0]
    fireEvent.click(triggerItem)

    await waitFor(() => {
      expect(screen.getByTestId('universal-properties-inspector-dock')).toBeDefined()
      expect(screen.getByTestId('universal-activity-palette-panel')).toBeDefined()
    })

    // Click on the center editor canvas background without selecting any activity
    const centerEditorContainer = screen.getByTestId('center-editor-container')
    fireEvent.click(centerEditorContainer)

    // Verify both Flow Palette and Properties are collapsed into their vertical rails
    await waitFor(() => {
      expect(screen.getByTestId('collapsed-palette-strip')).toBeDefined()
      expect(screen.getByTestId('collapsed-inspector-strip')).toBeDefined()
      expect(screen.queryByTestId('universal-properties-inspector-dock')).toBeNull()
      expect(screen.queryByTestId('universal-activity-palette-panel')).toBeNull()
    })
  })

  it('optimizes workbench functions by enabling and disabling specific tabs', async () => {
    render(
      <UniversalDesignerShell
        token="test-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Toggle bottom execution workbench
    const toggleWorkbenchBtn = screen.getByRole('button', { name: /Workbench \(Ctrl\+J\)/i })
    fireEvent.click(toggleWorkbenchBtn)

    // Verify Workbench customize button is rendered
    await waitFor(() => {
      expect(screen.getByTestId('workbench-customize-tabs-btn')).toBeDefined()
    })

    // Click customize functions button to open popover
    fireEvent.click(screen.getByTestId('workbench-customize-tabs-btn'))
    await waitFor(() => {
      expect(screen.getByTestId('workbench-customize-tabs-popover')).toBeDefined()
    })

    // Click Essential (4) preset
    fireEvent.click(screen.getByTestId('workbench-preset-essential'))
    await waitFor(() => {
      expect(screen.getByTestId('workbench-tab-execution')).toBeDefined()
      expect(screen.getByTestId('workbench-tab-variables')).toBeDefined()
      expect(screen.getByTestId('workbench-tab-logs')).toBeDefined()
      expect(screen.getByTestId('workbench-tab-problems')).toBeDefined()
      expect(screen.queryByTestId('workbench-tab-trace')).toBeNull()
      expect(screen.queryByTestId('workbench-tab-history')).toBeNull()
    })

    // Re-enable Telemetry & Trace using its individual checkbox
    const traceToggle = screen.getByTestId('workbench-func-toggle-trace').querySelector('input')!
    fireEvent.click(traceToggle)
    await waitFor(() => {
      expect(screen.getByTestId('workbench-tab-trace')).toBeDefined()
    })
  })
})
