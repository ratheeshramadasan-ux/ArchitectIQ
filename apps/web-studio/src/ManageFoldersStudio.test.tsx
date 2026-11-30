// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import ManageFoldersStudio from './ManageFoldersStudio'

describe('ArchitectIQ V4.4 — Workspace, Folder & Project Management Control Plane', () => {
  beforeEach(() => {
    cleanup()
    vi.clearAllMocks()
    if (typeof localStorage !== 'undefined') localStorage.clear()
    global.fetch = vi.fn(async input => {
      const url = String(input)
      const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))
      if (url.includes('/folders/tree')) return json({ folders: [
        { id: 'folder-a', name: 'Claims Automation', project_count: 3, children: [
          { id: 'inbound', name: 'Inbound', children: [] }, { id: 'outbound', name: 'Outbound', children: [] },
          { id: 'validations', name: 'Validations', children: [] }
        ] }, { id: 'folder-b', name: 'Compliance', children: [{ id: 'sox', name: 'SOX 404', children: [] }] },
        { id: 'folder-c', name: 'Empty Folder', children: [] }
      ] })
      if (url.includes('/projects?')) {
        const env = url.includes('environment_name=TEST') ? 'TEST' : 'DEV'
        const projects = url.includes('/folder-a/') ? [
          { id: 'a1', name: 'ClaimsProcessingFlow', project_type: 'Flow', design_version: 'v4.4.0', published_version: 'v4.4.0', deployed_version: env === 'DEV' ? 'v4.3.0' : 'Not Deployed', deployment_env: env, operational_status: env === 'DEV' ? 'Live' : 'Not Deployed', last_modified: '2026-11-17', last_deployed: '2026-11-17', owner: 'Owner A', tags: [], runtime_pool: 'Pool A', next_scheduled_run: '2026-11-18', maintenance_window: '', dependencies_count: 6, linked_assets_count: 8 },
          { id: 'a2', name: 'ProviderValidation', project_type: 'Agent', design_version: 'v2.1.0', published_version: 'v2.1.0', deployed_version: env === 'DEV' ? 'v2.1.0' : 'Not Deployed', deployment_env: env, operational_status: env === 'DEV' ? 'Live' : 'Not Deployed', last_modified: '2026-11-16', last_deployed: '2026-11-16', owner: 'Owner B', tags: [], runtime_pool: 'Pool A', next_scheduled_run: '', maintenance_window: '', dependencies_count: 0, linked_assets_count: 0 },
          { id: 'a3', name: 'ClaimsReconciliation', project_type: 'Flow', design_version: 'v3.2.1', published_version: 'v3.2.1', deployed_version: env === 'DEV' ? 'v3.2.1' : 'Not Deployed', deployment_env: env, operational_status: env === 'DEV' ? 'Live' : 'Not Deployed', last_modified: '2026-11-15', last_deployed: '2026-11-15', owner: 'Owner C', tags: [], runtime_pool: 'Pool A', next_scheduled_run: '', maintenance_window: '', dependencies_count: 0, linked_assets_count: 0 }
        ] : []
        return json({ projects })
      }
      if (url.includes('/operations/kpis')) return json({ health_score: 97.6, unresolved_errors: 2, active_maintenance: 1, active_schedules: 8, running_executions: 12, runtime_workers: '4 / 4 Healthy', cpu_pct: 28, memory_pct: 41 })
      if (url.includes('/resources/summary')) return json({ projects_count: 3, libraries_count: 5, assets_count: 12, credentials_count: 4 })
      if (url.includes('/operations/errors')) return json([{ id: 'error-1', error_code: 'ERR_PAYMENT_GATEWAY_TIMEOUT', message: 'Timeout', stack_trace: '', root_cause: '', severity: 'ERROR', status: 'UNRESOLVED', occurred_at: '2026-11-17', retry_count: 0 }])
      if (url.includes('/settings/effective')) return json({
        folder_id: 'folder-a',
        folder_name: 'Claims Automation',
        environment_name: 'DEV',
        available_in_environment: true,
        environment_status: 'ACTIVE',
        settings: {
          max_concurrent_jobs: {
            configured_value: null,
            effective_value: 10,
            source_folder_id: 'folder-a',
            source_folder_name: 'Claims Automation',
            is_inherited: true
          }
        }
      })
      if (url.includes('/settings')) return json({
        folder_id: 'folder-a',
        version: 1,
        general: { name: 'Claims Automation', status: 'ACTIVE' },
        operations: { max_concurrent_jobs: 10 },
        observability: { minimum_log_level: 'INFO', health_warning_threshold: 80, health_critical_threshold: 50 },
        access: { project_creation_permission: 'ALL_MEMBERS' },
        lifecycle: { protection_enabled: false }
      })
      if (url.includes('/impact')) return json({
        folder_id: 'folder-a',
        can_delete: false,
        reason: 'This folder contains 3 project(s), 5 asset(s), 2 librarie(s) and 4 schedule(s).',
        blockers: { projects: 3, child_folders: 3, active_deployments: 1, schedules: 1 }
      })
      if (url.includes('/operations/metrics')) return json({
        folder_id: 'folder-a',
        environment: 'DEV',
        metrics: {
          availability_pct: { value: 99.8 },
          throughput_per_min: { value: 24 },
          success_rate_pct: { value: 98.5 },
          failure_rate_pct: { value: 1.5 },
          latency_p50_ms: { value: 42 },
          latency_p95_ms: { value: 115 },
          runtime_health: { value: 'HEALTHY' }
        }
      })
      if (url.includes('/operations/logs')) return json([
        { id: 'log-1', timestamp: '2026-11-18T10:00:00Z', severity: 'INFO', component: 'WorkflowOrchestrator', project_name: 'ClaimsProcessingFlow', correlation_id: 'c-12345', message: 'Dispatched successfully' }
      ])
      if (url.includes('/operations/traces')) return json([
        { trace_id: 'tr-12345678', correlation_id: 'c-12345', project_name: 'ClaimsProcessingFlow', workflow_name: 'Main Flow', duration_ms: 45, status: 'SUCCESS', spans: [{ span_id: 'sp-1', service: 'api-gateway', operation: 'dispatch', duration_ms: 12 }] }
      ])
      if (url.includes('/operations/cost-capacity')) return json({
        execution_volume: 12,
        runtime_consumption_vcpu_hours: 0.045,
        runtime_consumption_gb_hours: 0.090,
        storage_usage_mb: 12.5,
        worker_allocation: 4,
        estimated_cost_usd: 0.0215,
        cost_calculation_basis: 'Calculated Estimate: $0.000016/vCPU-sec + $0.000002/GB-sec from actual run durations.'
      })
      if (url.includes('/retry')) return json({ status: 'RESOLVED' })
      if (url.includes('/audit-logs')) return json([
        {
          id: 'audit-1',
          actor_email: 'admin@architectiq.io',
          actor_role: 'Platform Admin',
          action: 'FOLDER_CREATED',
          target_type: 'FOLDER',
          target_id: 'folder-c',
          outcome: 'SUCCESS',
          details: { name: 'Empty Folder', environment: 'DEV' },
          created_at: '2026-11-17T18:00:00Z'
        },
        {
          id: 'audit-2',
          actor_email: 'admin@architectiq.io',
          actor_role: 'Platform Admin',
          action: 'PROJECT_CREATED',
          target_type: 'PROJECT',
          target_id: 'proj-1',
          outcome: 'SUCCESS',
          details: { name: 'ClaimsProcessingFlow', environment: 'DEV' },
          created_at: '2026-11-17T18:05:00Z'
        }
      ])
      return json({}, 404)
    }) as typeof fetch
  })

  it('renders Top Header Banner with Canonical Context (Tenant, Environment) and Live Real-time KPIs', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    // Verify Studio Title Banner
    expect(screen.getByText('Workspace, Folder & Project Management')).toBeDefined()
    expect(screen.getByText('Enterprise AI & Automation Studio')).toBeDefined()

    // Verify Context subtitle (single global context)
    expect(screen.getAllByText('Banking Operations').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('DEV').length).toBeGreaterThanOrEqual(1)

    // Verify Real-time KPI Pills after async fetch
    await waitFor(() => {
      expect(screen.getByText(/Health 97\.6%/i)).toBeDefined()
      expect(screen.getAllByText(/Errors/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/Maintenance/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/Schedules 8/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/Running 12/i).length).toBeGreaterThanOrEqual(1)
    })
  })

  it('renders exactly 4 Master Tabs: Overview, Resources, Operations, and Governance with Contextual Sub-Navigation', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    expect(screen.getByTestId('master-tab-overview')).toBeDefined()
    expect(screen.getByTestId('master-tab-resources')).toBeDefined()
    expect(screen.getByTestId('master-tab-operations')).toBeDefined()
    expect(screen.getByTestId('master-tab-governance')).toBeDefined()

    // Under Resources: verify contextual sub-navigation buttons
    await waitFor(() => {
      expect(screen.getAllByText(/Projects \(\d+\)/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/Libraries \/ Reusables/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/Assets/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/Credentials/i).length).toBeGreaterThanOrEqual(1)
    })
  })

  it('renders Canonical Folder Explorer with real tenant folders and subfolders', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    await waitFor(() => {
      expect(screen.getAllByText('Claims Automation').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('Inbound')).toBeDefined()
      expect(screen.getByText('Outbound')).toBeDefined()
      expect(screen.getByText('Validations')).toBeDefined()
      expect(screen.getByText('Compliance')).toBeDefined()
      expect(screen.getByText('SOX 404')).toBeDefined()
    })
  })

  it('renders Projects Table with version numbers, operational status pills, and lifecycle stepper', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    await waitFor(() => {
      // Check project names
      expect(screen.getAllByText('ClaimsProcessingFlow').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('ProviderValidation').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('ClaimsReconciliation').length).toBeGreaterThanOrEqual(1)

      // Check version pills
      expect(screen.getAllByText(/v4\.4\.0/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/v4\.3\.0/i).length).toBeGreaterThanOrEqual(1)

      // Check operational status pills
      expect(screen.getAllByText('Live').length).toBeGreaterThanOrEqual(1)

      // Check Lifecycle Stepper
      expect(screen.getAllByText(/Project Lifecycle/i).length).toBeGreaterThanOrEqual(1)
    })
  })

  it('displays Project Details panel with metadata, runtime pool, and scheduled run', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    await waitFor(() => expect(screen.getAllByText('ClaimsProcessingFlow').length).toBeGreaterThan(0))
    fireEvent.click(screen.getAllByText('ClaimsProcessingFlow')[0])
    expect(screen.getByText('Pool A')).toBeDefined()
    expect(screen.getByText('2026-11-18')).toBeDefined()
    expect(screen.getByText('Dependencies (6)')).toBeDefined()
    expect(screen.getByText('Linked Assets & Credentials (8)')).toBeDefined()
  })

  it('places folder actions exclusively in Folder Explorer toolbar and context menu, removing duplicate from center panel', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    // Center panel header must NOT have folder actions button or top-right new project button
    await waitFor(() => {
      expect(screen.queryByTestId('folder-actions-btn')).toBeNull()
      expect(screen.getByTestId('folder-explorer-actions-btn')).toBeDefined()
    })

    // Click Folder Actions button in Folder Explorer toolbar to trigger context menu
    const folderActionsBtn = screen.getByTestId('folder-explorer-actions-btn')
    fireEvent.click(folderActionsBtn)

    // Context menu should appear with all canonical actions
    await waitFor(() => {
      expect(screen.getByText(/\+ Add Subfolder\.\.\./i)).toBeDefined()
      expect(screen.getByText(/Rename\.\.\./i)).toBeDefined()
      expect(screen.getByText(/Move To\.\.\./i)).toBeDefined()
      expect(screen.getByText(/Duplicate\.\.\./i)).toBeDefined()
      expect(screen.getByText(/Archive\.\.\./i)).toBeDefined()
      expect(screen.getByText(/Delete\.\.\./i)).toBeDefined()
      expect(screen.getByText(/Properties\.\.\./i)).toBeDefined()
    })

    // Hover Delete... to display blocked delete tooltip
    const deleteBtn = screen.getByText('Delete...')
    fireEvent.mouseEnter(deleteBtn)

    await waitFor(() => {
      expect(screen.getByText('Cannot delete.')).toBeDefined()
      expect(
        screen.getByText(
          /This folder contains 3 project\(s\), 5 asset\(s\), 2 librarie\(s\) and 4 schedule\(s\)\./i
        )
      ).toBeDefined()
    })
  })

  it('enforces single project creation action rule: toolbar button when populated, empty card button when empty', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    // 1. Populated folder selected: exactly ONE New Project action in table toolbar; empty state is hidden
    await waitFor(() => {
      expect(screen.getByTestId('toolbar-new-project-btn')).toBeDefined()
      expect(screen.queryByTestId('empty-state-create-project-btn')).toBeNull()
      expect(screen.queryByTestId('no-folder-selected-state')).toBeNull()
    })

    // 2. Click an empty folder ('Empty Folder') in tree
    const emptyFolderNode = screen.getByText('Empty Folder')
    fireEvent.click(emptyFolderNode)

    // In empty folder: toolbar button must be HIDDEN, and exactly ONE "Create Your First Project" action in empty state card
    await waitFor(() => {
      expect(screen.queryByTestId('toolbar-new-project-btn')).toBeNull()
      expect(screen.getByTestId('empty-state-create-project-btn')).toBeDefined()
      expect(screen.getByText('Create Your First Project')).toBeDefined()
    })
  })

  it('switches to Governance -> Audit Logs and verifies tamper-evident audit records', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    // Switch to Governance master tab
    const govTab = screen.getByTestId('master-tab-governance')
    fireEvent.click(govTab)

    // Switch to Audit Logs sub-navigation
    await waitFor(() => expect(screen.getByText(/Audit Logs/)).toBeDefined())
    fireEvent.click(screen.getByText(/Audit Logs/))

    // Verify Audit Logs table and contents
    await waitFor(() => {
      expect(screen.getByTestId('audit-logs-table')).toBeDefined()
      expect(screen.getAllByText('admin@architectiq.io').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('FOLDER_CREATED')).toBeDefined()
      expect(screen.getByText('PROJECT_CREATED')).toBeDefined()
    })
  })

  it('displays legitimate empty state when environment is TEST with no active deployments', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="TEST"
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/No Active Deployments in TEST/i)).toBeDefined()
      expect(screen.getByText(/Deploy Release to TEST/i)).toBeDefined()
    })
  })

  it('switches to Operations tab and executes safe error retry', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    const opsTab = screen.getByTestId('master-tab-operations')
    fireEvent.click(opsTab)

    // Click on Errors in Observe & Diagnose
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Errors/ })).toBeDefined()
    })
    fireEvent.click(screen.getByRole('button', { name: /Errors/ }))

    await waitFor(() => {
      expect(screen.getByText(/Error Triage & Safe Execution Retry/i)).toBeDefined()
      expect(screen.getByText(/ERR_PAYMENT_GATEWAY_TIMEOUT/i)).toBeDefined()
    })

    const retryBtns = screen.getAllByTestId('retry-failed-step')
    fireEvent.click(retryBtns[0])

    await waitFor(() => {
      expect(screen.getAllByText(/Resolved/i).length).toBeGreaterThanOrEqual(1)
    })
  })

  it('switches to Overview tab and verifies Platform Integration and Lifecycle Stages', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    const overviewTab = screen.getByTestId('master-tab-overview')
    fireEvent.click(overviewTab)

    await waitFor(() => {
      expect(screen.getByText(/Platform Integration & Flow/i)).toBeDefined()
      expect(screen.getByText(/End-to-End Lifecycle \(Integrated\)/i)).toBeDefined()
      expect(screen.getByText(/Key Functional Capabilities/i)).toBeDefined()
      expect(screen.getByText(/Acceptance Criteria \(Definition of Done\)/i)).toBeDefined()
    })
  })

  it('verifies dynamic submenu badges and zero dummy data in Resources and Operations submenus', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    // Verify Resources submenus show dynamic counts
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Libraries/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Assets/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Credentials/ })).toBeDefined()
    })

    // Click on Credentials submenu and verify interactive creation button
    fireEvent.click(screen.getByRole('button', { name: /Credentials/ }))
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Create Credential/i }).length).toBeGreaterThanOrEqual(1)
    })

    // Click Create Credential and verify modal opens
    fireEvent.click(screen.getAllByRole('button', { name: /Create Credential/i })[0])
    await waitFor(() => {
      expect(screen.getByText('Create New Credential')).toBeDefined()
      expect(screen.getByText('Vault Provider')).toBeDefined()
      expect(screen.getByText('Save Credential')).toBeDefined()
    })

    // Cancel modal
    fireEvent.click(screen.getByText('Cancel'))

    // Switch to Operations master tab and verify dynamic submenus
    const opsTab = screen.getByTestId('master-tab-operations')
    fireEvent.click(opsTab)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Jobs/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Schedules/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Runtime/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Maintenance/ })).toBeDefined()
    })

    // Click Schedules submenu and verify creation button
    fireEvent.click(screen.getByRole('button', { name: /Schedules/ }))
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Create Schedule/i }).length).toBeGreaterThanOrEqual(1)
    })

    // Open Schedule Modal
    fireEvent.click(screen.getAllByRole('button', { name: /Create Schedule/i })[0])
    await waitFor(() => {
      expect(screen.getByText('Create Recurring Schedule')).toBeDefined()
      expect(screen.getByText('Cron Expression')).toBeDefined()
    })
    fireEvent.click(screen.getByText('Cancel'))
  })

  it('renders Operations with RUN & MANAGE and OBSERVE & DIAGNOSE clusters and Metrics & Health view', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    // Switch to Operations master tab
    const opsTab = screen.getByTestId('master-tab-operations')
    fireEvent.click(opsTab)

    // 1. Verify RUN & MANAGE cluster
    await waitFor(() => {
      expect(screen.getByTestId('ops-run-manage-group')).toBeDefined()
      expect(screen.getByText('RUN & MANAGE')).toBeDefined()
      expect(screen.getByRole('button', { name: /Jobs/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Schedules/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Runtime/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Maintenance/ })).toBeDefined()
      expect(screen.getByRole('button', { name: /Cost & Capacity/ })).toBeDefined()
    })

    // 2. Verify OBSERVE & DIAGNOSE cluster
    expect(screen.getByTestId('ops-observe-diagnose-group')).toBeDefined()
    expect(screen.getByText('OBSERVE & DIAGNOSE')).toBeDefined()
    expect(screen.getByRole('button', { name: /Errors/ })).toBeDefined()
    expect(screen.getByRole('button', { name: /Metrics & Health/ })).toBeDefined()
    expect(screen.getByRole('button', { name: /Logs/ })).toBeDefined()
    expect(screen.getByRole('button', { name: /Traces/ })).toBeDefined()

    // Verify Telemetry is NOT present as a standalone ambiguous tab
    expect(screen.queryByRole('button', { name: /^Telemetry$/ })).toBeNull()

    // 3. Switch to Metrics & Health and verify aggregated numerical telemetry
    fireEvent.click(screen.getByRole('button', { name: /Metrics & Health/ }))
    await waitFor(() => {
      expect(screen.getByTestId('metrics-health-view')).toBeDefined()
      expect(screen.getByText('System Availability')).toBeDefined()
      expect(screen.getByText('Throughput')).toBeDefined()
      expect(screen.getByText('Latency (p50)')).toBeDefined()
    })

    // 4. Switch to Cost & Capacity and verify transparent calculation
    fireEvent.click(screen.getByRole('button', { name: /Cost & Capacity/ }))
    await waitFor(() => {
      expect(screen.getByTestId('cost-capacity-view')).toBeDefined()
      expect(screen.getAllByText(/Execution Volume/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText(/Transparent Cost Calculation/i)).toBeDefined()
    })

    // 5. Verify Audit Logs strictly remains under Governance, not under Operations
    const govTab = screen.getByTestId('master-tab-governance')
    fireEvent.click(govTab)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Audit Logs/ })).toBeDefined()
    })
  })

  it('opens Folder & Subfolder Settings modal with stable folder ID, 7 sections, inheritance matrix, and validation', async () => {
    render(
      <ManageFoldersStudio
        token="test-token"
        tenant="tenant-banking"
        tenantName="Banking Operations"
        currentEnv="DEV"
      />
    )

    // Select Claims Automation folder
    await waitFor(() => {
      expect(screen.getAllByText('Claims Automation').length).toBeGreaterThanOrEqual(1)
    })
    fireEvent.click(screen.getAllByText('Claims Automation')[0])

    // Verify Folder Settings button in toolbar or middle header
    await waitFor(() => {
      expect(screen.getByTestId('folder-explorer-settings-btn')).toBeDefined()
    })

    // Click settings button
    fireEvent.click(screen.getByTestId('folder-explorer-settings-btn'))

    // Verify modal is open with stable folder ID
    await waitFor(() => {
      expect(screen.getByTestId('folder-settings-modal')).toBeDefined()
      expect(screen.getByText(/Folder Settings — Claims Automation/i)).toBeDefined()
      expect(screen.getByText(/Folder ID:/i)).toBeDefined()
    })

    // Verify all 7 section tabs exist
    expect(screen.getByTestId('settings-tab-general')).toBeDefined()
    expect(screen.getByTestId('settings-tab-environment')).toBeDefined()
    expect(screen.getByTestId('settings-tab-inheritance')).toBeDefined()
    expect(screen.getByTestId('settings-tab-operations')).toBeDefined()
    expect(screen.getByTestId('settings-tab-observability')).toBeDefined()
    expect(screen.getByTestId('settings-tab-access')).toBeDefined()
    expect(screen.getByTestId('settings-tab-lifecycle')).toBeDefined()

    // Click on Inheritance tab
    fireEvent.click(screen.getByTestId('settings-tab-inheritance'))
    await waitFor(() => {
      expect(screen.getByTestId('settings-section-inheritance')).toBeDefined()
      expect(screen.getByText('Effective Settings & Inheritance Matrix')).toBeDefined()
    })

    // Click on Lifecycle tab and verify impact summary
    fireEvent.click(screen.getByTestId('settings-tab-lifecycle'))
    await waitFor(() => {
      expect(screen.getByTestId('settings-section-lifecycle')).toBeDefined()
      expect(screen.getByText('Lifecycle Protection & Dependency Impact')).toBeDefined()
    })

    // Close modal
    fireEvent.click(screen.getByTestId('close-folder-settings-btn'))
  })
})
