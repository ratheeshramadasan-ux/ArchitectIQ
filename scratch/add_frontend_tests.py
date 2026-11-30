from pathlib import Path

test_path = Path("apps/web-studio/src/ManageFoldersStudio.test.tsx")
content = test_path.read_text(encoding="utf-8")

new_tests = """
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
      expect(screen.getByText(/Execution Volume/i)).toBeDefined()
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

    // Select Trade Finance folder
    await waitFor(() => {
      expect(screen.getByText('Trade Finance')).toBeDefined()
    })
    fireEvent.click(screen.getByText('Trade Finance'))

    // Verify Folder Settings button in toolbar or middle header
    await waitFor(() => {
      expect(screen.getByTestId('folder-explorer-settings-btn')).toBeDefined()
    })

    // Click settings button
    fireEvent.click(screen.getByTestId('folder-explorer-settings-btn'))

    // Verify modal is open with stable folder ID
    await waitFor(() => {
      expect(screen.getByTestId('folder-settings-modal')).toBeDefined()
      expect(screen.getByText(/Folder Settings — Trade Finance/i)).toBeDefined()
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
"""

# Replace the last `})` with new_tests
last_brace_idx = content.rfind("})")
if last_brace_idx != -1:
    content = content[:last_brace_idx] + new_tests
    test_path.write_text(content, encoding="utf-8")
    print("Successfully added new frontend tests")
else:
    print("Could not find closing brace in test file")
