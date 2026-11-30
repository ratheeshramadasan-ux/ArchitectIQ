import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import React from 'react'
import { UniversalExpressionEditor } from './components/designer-framework/UniversalExpressionEditor'
import { UniversalVariablesEditor } from './components/designer-framework/UniversalVariablesEditor'
import { FlowCanvas } from './components/designer-framework/canvas/FlowCanvas'
import { UniversalPropertiesInspector } from './components/designer-framework/UniversalPropertiesInspector'
import { FlowStudioAdapter } from './components/designer-framework/adapters/FlowStudioAdapter'

// Mock XYFlow ReactFlow and Controls for headless testing
vi.mock('@xyflow/react', async () => {
  const actual = await vi.importActual<any>('@xyflow/react')
  return {
    ...actual,
    ReactFlow: ({ children, onNodeDoubleClick, nodes }: any) => (
      <div data-testid="mock-react-flow">
        {nodes?.map((n: any) => (
          <div
            key={n.id}
            data-testid={`canvas-node-${n.id}`}
            onDoubleClick={(e) => onNodeDoubleClick && onNodeDoubleClick(e, n)}
          >
            {n.data?.label || n.id}
          </div>
        ))}
        {children}
      </div>
    ),
    Controls: () => <div data-testid="mock-flow-controls" />,
    MiniMap: () => <div data-testid="mock-flow-minimap" />,
    Background: () => <div data-testid="mock-flow-background" />,
  }
})

describe('ArchitectIQ Flow Studio V4.3 — Advanced Activity Engineering & Expressions', () => {
  it('renders UniversalExpressionEditor and evaluates deterministic decimal calculation', () => {
    const handleChange = vi.fn()
    const expr = 'decimal(variables.claimAmount) + decimal(variables.adjustment)'

    render(
      <UniversalExpressionEditor
        expression={expr}
        onChange={handleChange}
        label="Claim Calculation"
      />
    )

    // Verify expression editor header and preview
    expect(screen.getByText(/Deterministic AST Engine/i)).toBeDefined()
    expect(screen.getByTestId('expression-textarea')).toBeDefined()
    expect(screen.getByTestId('expression-preview-box')).toBeDefined()

    // Assert preview displays 1,425.75
    const previewResult = screen.getByTestId('expression-preview-result')
    expect(previewResult.textContent).toContain('1,425.75')
  })

  it('evaluates string concatenation expression in live preview', () => {
    const handleChange = vi.fn()
    const expr = 'concat("Claim ", variables.claimId, " processed")'

    render(
      <UniversalExpressionEditor
        expression={expr}
        onChange={handleChange}
      />
    )

    const previewResult = screen.getByTestId('expression-preview-result')
    expect(previewResult.textContent).toContain('Claim CLM-1001 processed')
  })

  it('inserts variable token into expression on button click', () => {
    const handleChange = vi.fn()
    render(
      <UniversalExpressionEditor
        expression=""
        onChange={handleChange}
        availableVariables={[{ id: 'u1', name: 'patientStatus', type: 'string' }]}
      />
    )

    const varBtn = screen.getByRole('button', { name: 'patientStatus' })
    fireEvent.click(varBtn)
    expect(handleChange).toHaveBeenCalledWith('variables.patientStatus')
  })

  it('renders UniversalVariablesEditor dialog with accessible title and 11-scope support', () => {
    const handleSave = vi.fn()
    const handleClose = vi.fn()

    render(
      <UniversalVariablesEditor
        isOpen={true}
        variables={[
          { id: 'v1', name: 'claim_id', type: 'string', scope: 'FLOW' },
          { id: 'v2', name: 'amount_usd', type: 'decimal', scope: 'GROUP' },
        ]}
        onSaveVariables={handleSave}
        onClose={handleClose}
      />
    )

    const dialog = screen.getByRole('dialog', { name: 'Workflow Variables & Scopes' })
    expect(dialog).toBeDefined()
    expect(screen.getByText('claim_id')).toBeDefined()
    expect(screen.getByText('amount_usd')).toBeDefined()
  })

  it('renders FlowCanvas drill-down breadcrumb bar and updates upon group double-click', () => {
    const handleSelect = vi.fn()

    render(
      <FlowCanvas
        onSelectComponent={handleSelect}
        activeArtifactId="sample-claim-processing"
        activeArtifactName="Claims Processing"
      />
    )

    // Check breadcrumb bar
    const breadcrumbs = screen.getByTestId('canvas-drilldown-breadcrumbs')
    expect(breadcrumbs.textContent).toContain('Scope:')
    expect(breadcrumbs.textContent).toContain('Claims Processing')

    // Find group node and double click
    const groupNode = screen.getByTestId('canvas-node-node-group-1')
    expect(groupNode).toBeDefined()
    fireEvent.doubleClick(groupNode)

    // Verify breadcrumb updated with group scope
    expect(breadcrumbs.textContent).toContain('Claim Validation Group (4 internal activities)')
  })

  it('renders Target Variable selector with writable variables and OUT arguments only (IN excluded)', () => {
    const selectedNode = {
      id: 'node-set-var-1',
      data: {
        type: 'DATA_SET_VARIABLE',
        label: 'Set Variable',
        config: {
          variable_name: 'val1',
          expression: '${val1} + 500',
        },
      },
    }

    const workflowVars = [
      { id: 'v1', name: 'val1', type: 'number', defaultValue: 200, scope: 'WORKFLOW' },
      { id: 'v2', name: 'val2', type: 'number', defaultValue: 300, scope: 'WORKFLOW' },
    ]
    const workflowArgs = [
      { id: 'a1', name: 'inputPayload', type: 'object', direction: 'IN' },
      { id: 'a2', name: 'outputResult', type: 'string', direction: 'OUT' },
    ]

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedNode}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={workflowVars}
        workflowArguments={workflowArgs}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // Verify Target Variable selector exists
    const targetSelect = screen.getByTestId('select-target-variable') as HTMLSelectElement
    expect(targetSelect).toBeDefined()

    const optionTexts = Array.from(targetSelect.options).map((o) => o.text)
    // Must contain writable variables
    expect(optionTexts.some((t) => t.includes('val1'))).toBe(true)
    expect(optionTexts.some((t) => t.includes('val2'))).toBe(true)
    // Must contain OUT argument
    expect(optionTexts.some((t) => t.includes('outputResult'))).toBe(true)
    // Must NOT contain read-only IN argument
    expect(optionTexts.some((t) => t.includes('inputPayload'))).toBe(false)

    // Verify + New variable button exists
    expect(screen.getByTestId('btn-new-variable')).toBeDefined()
  })

  it('opens Create Variable modal and creates new variable on confirmation', async () => {
    const handleAddVar = vi.fn()
    const selectedNode = {
      id: 'node-set-var-2',
      data: {
        type: 'DATA_SET_VARIABLE',
        label: 'Set Variable',
        config: {
          variable_name: '',
          expression: '',
        },
      },
    }

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedNode}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={[]}
        workflowArguments={[]}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
        onAddVariable={handleAddVar}
      />
    )

    const newBtn = screen.getByTestId('btn-new-variable')
    fireEvent.click(newBtn)

    // Modal opens
    expect(screen.getByTestId('create-variable-modal')).toBeDefined()

    // Fill form
    const nameInput = screen.getByTestId('input-create-var-name')
    fireEvent.change(nameInput, { target: { value: 'calculatedTotal' } })

    const confirmBtn = screen.getByTestId('btn-confirm-create-var')
    fireEvent.click(confirmBtn)

    // Verify onAddVariable was called
    expect(handleAddVar).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'calculatedTotal',
        scope: 'WORKFLOW',
      })
    )
  })

  it('renders expression toolbar and live evaluation of val1 + 500 to 700', () => {
    const selectedNode = {
      id: 'node-set-var-3',
      data: {
        type: 'DATA_SET_VARIABLE',
        label: 'Set Variable',
        config: {
          variable_name: 'val1',
          expression: '${val1} + 500',
        },
      },
    }

    const workflowVars = [
      { id: 'v1', name: 'val1', type: 'number', defaultValue: 200, scope: 'WORKFLOW' },
      { id: 'v2', name: 'val2', type: 'number', defaultValue: 300, scope: 'WORKFLOW' },
    ]

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedNode}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={workflowVars}
        workflowArguments={[]}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // Verify toolbar buttons: [Variable] [Argument] [Function] [Evaluate]
    expect(screen.getByTestId('btn-insert-variable')).toBeDefined()
    expect(screen.getByTestId('btn-insert-argument')).toBeDefined()
    expect(screen.getByTestId('btn-insert-function')).toBeDefined()
    expect(screen.getByTestId('btn-evaluate-expression')).toBeDefined()

    // Assert preview evaluates to 700 (200 + 500)
    const resultEl = screen.getByTestId('eval-preview-result')
    expect(resultEl.textContent).toContain('700')
  })

  it('renders diagnostic error for unresolved variable in expression preview', () => {
    const selectedNode = {
      id: 'node-set-var-4',
      data: {
        type: 'DATA_SET_VARIABLE',
        label: 'Set Variable',
        config: {
          variable_name: 'val1',
          expression: '${missingVar} + 500',
        },
      },
    }

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedNode}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={[{ id: 'v1', name: 'val1', type: 'number', defaultValue: 200 }]}
        workflowArguments={[]}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // Assert unresolved alert is shown
    const alertEl = screen.getByTestId('eval-preview-unresolved')
    expect(alertEl.textContent).toContain("Unresolved variable: 'missingVar' is not defined in workflow scope")
  })

  it('enforces canonical tab separation: Properties tab renders ONLY activity-specific configuration with 0 duplicate common accordions', () => {
    const selectedNode = {
      id: 'node-set-var-canon',
      data: {
        type: 'DATA_SET_VARIABLE',
        label: 'Set Variable',
        config: {
          variable_name: 'val1',
          expression: '100 + 50',
        },
      },
    }

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedNode}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={[{ id: 'v1', name: 'val1', type: 'Integer' }]}
        workflowArguments={[]}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // Properties tab has Target Variable and Expression inputs
    expect(screen.getByTestId('select-target-variable')).toBeDefined()
    expect(screen.getByTestId('btn-insert-variable')).toBeDefined()
    expect(screen.getByTestId('btn-evaluate-expression')).toBeDefined()

    // Canonical common sections must be ABSENT from properties tab
    expect(screen.queryByTestId('universal-governance-section')).toBeNull()
    expect(screen.queryByTestId('universal-reliability-section')).toBeNull()
    expect(screen.queryByTestId('universal-execution-section')).toBeNull()
    expect(screen.queryByTestId('universal-comments-section')).toBeNull()
    expect(screen.queryByText('Open Advanced 6-Tab Config')).toBeNull()
  })

  it('renders Capture Screenshot on Failure with inheritance and storage mode', () => {
    const selectedNode = {
      id: 'node-set-var-5',
      data: {
        type: 'DATA_SET_VARIABLE',
        label: 'Set Variable',
        config: {
          error_policy: {
            capture_screenshot: true,
            inherit_screenshot: true,
            storage_mode: 'ENVIRONMENT_MANAGED',
            screenshot_folder: '${Global.ScreenshotFolder}',
            create_directory: true,
            redact_sensitive: true,
            attach_to_evidence: true,
          },
        },
      },
    }

    render(
      <UniversalPropertiesInspector
        selectedComponent={selectedNode}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={[]}
        workflowArguments={[]}
        activeTab="reliability"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // Inherited indicator
    expect(screen.getByTestId('screenshot-inherited')).toBeDefined()
    expect(screen.getByText(/Enabled by flow policy/i)).toBeDefined()

    // Storage mode selector
    const storageModeSelect = screen.getByTestId('screenshot-storage-mode') as HTMLSelectElement
    expect(storageModeSelect.value).toBe('ENVIRONMENT_MANAGED')

    // Screenshot folder input
    const folderInput = screen.getByTestId('error-policy-screenshot-folder') as HTMLInputElement
    expect(folderInput.value).toBe('${Global.ScreenshotFolder}')

    // Policy checkboxes
    expect(screen.getByTestId('screenshot-create-dir')).toBeDefined()
    expect(screen.getByTestId('screenshot-redact-sensitive')).toBeDefined()
    expect(screen.getByTestId('screenshot-attach-evidence')).toBeDefined()
  })

  it('preserves all variables when switching between different activity nodes', () => {
    const nodeA = {
      id: 'node-a',
      data: {
        type: 'DATA_SET_VARIABLE',
        label: 'Activity A',
        config: { variable_name: 'val1', expression: '100' },
      },
    }
    const nodeB = {
      id: 'node-b',
      data: {
        type: 'LOG_MESSAGE',
        label: 'Activity B',
        config: { message: '${strMessageOutput}' },
      },
    }

    const workflowVars = [
      { id: 'var-1795401279520', name: 'val1', type: 'number', defaultValue: 200, scope: 'WORKFLOW' },
      { id: 'var-1795401291728', name: 'val2', type: 'number', defaultValue: 300, scope: 'WORKFLOW' },
      { id: 'var-strMessageOutput', name: 'strMessageOutput', type: 'string', defaultValue: 'OK', scope: 'WORKFLOW' },
    ]

    const { rerender } = render(
      <UniversalPropertiesInspector
        selectedComponent={nodeA}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={workflowVars}
        workflowArguments={[]}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // Verify all 3 variables available in selector when node A is active
    let targetSelect = screen.getByTestId('select-target-variable') as HTMLSelectElement
    let opts = Array.from(targetSelect.options).map((o) => o.text)
    expect(opts.some((t) => t.includes('val1'))).toBe(true)
    expect(opts.some((t) => t.includes('val2'))).toBe(true)
    expect(opts.some((t) => t.includes('strMessageOutput'))).toBe(true)

    // Switch to node B (activity change)
    rerender(
      <UniversalPropertiesInspector
        selectedComponent={nodeB}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={workflowVars}
        workflowArguments={[]}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // Switch back to node A - variables MUST NOT be lost or purged
    rerender(
      <UniversalPropertiesInspector
        selectedComponent={nodeA}
        studioAdapter={FlowStudioAdapter}
        workflowVariables={workflowVars}
        workflowArguments={[]}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    targetSelect = screen.getByTestId('select-target-variable') as HTMLSelectElement
    opts = Array.from(targetSelect.options).map((o) => o.text)
    expect(opts.some((t) => t.includes('val1'))).toBe(true)
    expect(opts.some((t) => t.includes('val2'))).toBe(true)
    expect(opts.some((t) => t.includes('strMessageOutput'))).toBe(true)
  })

  it('renders val1, val2 and strMessageOutput in UniversalVariablesEditor and blocks unsafe deletion', () => {
    const workflowVars = [
      { id: 'var-1795401279520', name: 'val1', type: 'number' as any, defaultValue: 200, scope: 'WORKFLOW' as any },
      { id: 'var-1795401291728', name: 'val2', type: 'number' as any, defaultValue: 300, scope: 'WORKFLOW' as any },
      { id: 'var-strMessageOutput', name: 'strMessageOutput', type: 'string' as any, defaultValue: 'OK', scope: 'WORKFLOW' as any },
    ]

    const mockNodes = [
      {
        id: 'node-calc',
        label: 'Calculator',
        config: { expression: '${val1} + ${val2}' },
      },
    ]

    render(
      <UniversalVariablesEditor
        isOpen={true}
        onClose={vi.fn()}
        onSaveVariables={vi.fn()}
        variables={workflowVars}
        arguments={[]}
        canvasNodes={mockNodes}
      />
    )

    // Check table rows for val1, val2 and strMessageOutput
    expect(screen.getByText('val1')).toBeDefined()
    expect(screen.getByText('val2')).toBeDefined()
    expect(screen.getByText('strMessageOutput')).toBeDefined()

    // Try deleting val1 which is referenced in mockNodes
    const deleteBtn = screen.getByTestId('btn-delete-var-val1')
    fireEvent.click(deleteBtn)

    // Assert dependency check warning is triggered
    expect(screen.getByText(/Cannot Delete Variable 'val1' Safely/i)).toBeDefined()
    expect(screen.getByText(/actively referenced by 1 workflow node/i)).toBeDefined()
  })
})
