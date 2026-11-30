import { describe, it, expect, vi, beforeEach } from 'vitest'
import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { UniversalDesignerShell } from './components/designer-framework/UniversalDesignerShell'
import { UniversalPropertiesInspector } from './components/designer-framework/UniversalPropertiesInspector'
import { FlowStudioAdapter } from './components/designer-framework/adapters/FlowStudioAdapter'

// Polyfill ResizeObserver for React Flow in JSDOM
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock

describe('ArchitectIQ V4.3 — Master Integration Remediation Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/designer/folders')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              folders: [
                { id: 'f-claims', name: 'Claims Automation', environment_name: 'DEV' },
                { id: 'f-finance', name: 'Finance & Accounting', environment_name: 'DEV' },
              ],
              tree: [{ id: 'f-claims', name: 'Claims Automation', subfolders: [] }],
              total: 2,
            }),
        })
      }
      if (url.includes('/designer/assets')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              items: [
                { id: 'c-1', name: 'Dental Payer Vault Key', category: 'Credential', uri: 'vault://hashicorp/dental/payer-key' },
                { id: 'c-2', name: 'Salesforce Claims CRM', category: 'Connector', uri: 'conn://salesforce-claims' },
              ],
              total: 2,
            }),
        })
      }
      if (url.includes('/comments')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              comments: [
                { id: 'comm-1', content: 'Ensure retry policy conforms to SOX 404', author_email: 'lead@enterprise.com' },
              ],
              total: 1,
            }),
        })
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({}),
      })
    }) as any
  })

  it('renders Enterprise Governance Hierarchy Context Selector in Shell and allows switching', async () => {
    render(
      <UniversalDesignerShell
        token="mock-token"
        tenant="Citibank Enterprise"
        currentEnv="DEV"
        initialStudioId="flow"
      />
    )

    // Verify Context Selector Presence
    const contextSelector = screen.getByTestId('enterprise-context-selector')
    expect(contextSelector).toBeDefined()
    expect(screen.getByText('Citigroup Global')).toBeDefined()
    expect(screen.getByText('Citibank Enterprise')).toBeDefined()

    // Test environment selection
    const envSelect = screen.getByTestId('context-env-select') as HTMLSelectElement
    expect(envSelect.value).toBe('DEV')
    fireEvent.change(envSelect, { target: { value: 'PROD' } })
    expect(envSelect.value).toBe('PROD')

    // Test folder selection
    const folderSelect = screen.getByTestId('context-folder-select') as HTMLSelectElement
    expect(folderSelect.value).toBe('Claims Automation')
    fireEvent.change(folderSelect, { target: { value: 'Finance & Accounting' } })
    expect(folderSelect.value).toBe('Finance & Accounting')
  })

  it('inspects connector component with 11 contract types and live comments thread', async () => {
    const mockUpdate = vi.fn()
    const selectedConnector = {
      id: 'e-3-4',
      type: 'CONNECTOR',
      label: 'Auto-Approve (≤ $2.5k)',
      config: {
        connectorType: 'CONDITIONAL_TRUE',
        condition: 'variables.amount_usd <= 2500',
        source: 'node-dec-1',
        target: 'node-agent-1',
        priority: 1,
      },
    }

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedConnector}
        studioAdapter={FlowStudioAdapter}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={mockUpdate}
      />
    )

    // Verify Connector Inspector Header & Elements
    expect(screen.getByTestId('connector-inspector')).toBeDefined()
    expect(screen.getByText('Connector Contract Engineering')).toBeDefined()

    // Verify 11 Types Select
    const typeSelect = screen.getByTestId('connector-type-select') as HTMLSelectElement
    expect(typeSelect).toBeDefined()
    expect(typeSelect.value).toBe('CONDITIONAL_TRUE')
    expect(screen.getByText('Conditional True Branch (Green Port)')).toBeDefined()
    expect(screen.getByText('Fault / Rollback / Saga Compensation')).toBeDefined()
    expect(screen.getByText('Parallel Synchronization (Join)')).toBeDefined()

    // Change connector type
    fireEvent.change(typeSelect, { target: { value: 'PARALLEL_SYNC' } })
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ connectorType: 'PARALLEL_SYNC' }),
      'Auto-Approve (≤ $2.5k)'
    )

    // Verify Condition Expression input
    const conditionInput = screen.getByTestId('connector-condition-input') as HTMLInputElement
    expect(conditionInput.value).toBe('variables.amount_usd <= 2500')

    // Verify Connector Comments Thread
    expect(screen.getByTestId('connector-comments-thread')).toBeDefined()
    await waitFor(() => {
      expect(screen.getByText('Ensure retry policy conforms to SOX 404')).toBeDefined()
    })

    // Post comment
    const textarea = screen.getByTestId('connector-comment-textarea')
    fireEvent.change(textarea, { target: { value: 'Verified idempotency barrier' } })
    const postBtn = screen.getByTestId('post-connector-comment-btn')
    fireEvent.click(postBtn)
  })

  it('opens Enterprise Asset Picker and binds vault:// and conn:// credentials', async () => {
    const mockUpdate = vi.fn()
    const selectedNode = {
      id: 'node-1',
      type: 'ACTION',
      label: 'HTTP REST Request',
      config: {
        endpoint: 'https://api.claims.internal',
        api_token: '',
      },
    }

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedNode}
        studioAdapter={FlowStudioAdapter}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={mockUpdate}
      />
    )

    // Find and click the Asset Picker button
    const assetButtons = screen.getAllByTitle('Bind from Vault / Connector Asset')
    expect(assetButtons.length).toBeGreaterThan(0)
    fireEvent.click(assetButtons[0])

    // Verify Asset Picker modal is opened
    await waitFor(() => {
      expect(screen.getByTestId('asset-picker-modal')).toBeDefined()
      expect(screen.getByText('Enterprise Asset & Credentials Picker')).toBeDefined()
      expect(screen.getByText('Dental Payer Vault Key')).toBeDefined()
      expect(screen.getByText('vault://hashicorp/dental/payer-key')).toBeDefined()
    })

    // Select asset
    const assetItem = screen.getByTestId('asset-item-c-1')
    fireEvent.click(assetItem)

    // Modal should close and field be updated with vault URI
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'vault://hashicorp/dental/payer-key' }),
      'HTTP REST Request'
    )
  })
})
