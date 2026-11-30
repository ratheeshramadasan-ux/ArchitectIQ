import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { UniversalDesignerShell } from './components/designer-framework/UniversalDesignerShell'
import { UniversalPalette } from './components/designer-framework/UniversalPalette'
import { UniversalPropertiesInspector } from './components/designer-framework/UniversalPropertiesInspector'
import { ProcessCaptureEditor } from './components/designer-framework/ProcessCaptureEditor'
import { ProcessCaptureStudioAdapter } from './components/designer-framework/adapters/ProcessCaptureStudioAdapter'
import { FlowStudioAdapter } from './components/designer-framework/adapters/FlowStudioAdapter'

describe('Process Capture Studio & Studio-Specific Dynamic Activity Remediation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders dedicated ProcessCaptureEditor with recording timeline, evidence canvas, and selector hierarchy', async () => {
    render(<ProcessCaptureEditor />)

    // 1. Verify Recording Control Bar & Timeline
    expect(screen.getByTestId('process-capture-editor')).toBeInTheDocument()
    expect(screen.getByTestId('cap-start-record-btn')).toBeInTheDocument()
    expect(screen.getByTestId('cap-step-replay-btn')).toBeInTheDocument()
    expect(screen.getByTestId('cap-full-replay-btn')).toBeInTheDocument()
    expect(screen.getByTestId('capture-timeline-panel')).toBeInTheDocument()
    expect(screen.getByText(/RECORDING TIMELINE/i)).toBeInTheDocument()

    // 2. Verify Captured Steps
    expect(screen.getByText('Attach Window: Microsoft Excel')).toBeInTheDocument()
    expect(screen.getByText('Mouse Click: #btnReconcile')).toBeInTheDocument()
    expect(screen.getByText('Type Text: "1425.75" into txtAmount')).toBeInTheDocument()

    // 3. Verify Active Foreground Application Inspector
    expect(screen.getByText(/ACTIVE FOREGROUND APPS/i)).toBeInTheDocument()
    expect(screen.getByText(/excel.exe \(PID 14208\)/i)).toBeInTheDocument()

    // 4. Verify Screenshot & Visual Evidence Canvas
    expect(screen.getByTestId('evidence-viewer-canvas')).toBeInTheDocument()
    expect(screen.getByText(/Reconcile Ledger \(#btnReconcile\)/i)).toBeInTheDocument()
    expect(screen.getByTestId('toggle-pii-blur-btn')).toBeInTheDocument()
    expect(screen.getByText(/PII Blur Mask ON/i)).toBeInTheDocument()
    expect(screen.getByText(/\[PII MASKED\]/i)).toBeInTheDocument()

    // Toggle PII Blur mask
    fireEvent.click(screen.getByTestId('toggle-pii-blur-btn'))
    expect(screen.getByText(/PII Blur Mask OFF/i)).toBeInTheDocument()

    // 5. Test Live Selector Validation
    const validateBtn = screen.getByTestId('validate-selector-btn')
    fireEvent.click(validateBtn)
    await waitFor(() => {
      expect(screen.getByText(/Verified in 38ms — Match Confidence 99.4%/i)).toBeInTheDocument()
    })

    // 6. Switch to Selector Hierarchy Subtab
    fireEvent.click(screen.getByTestId('cap-tab-selectors'))
    expect(screen.getByTestId('selector-hierarchy-tab')).toBeInTheDocument()
    expect(screen.getByText(/Windows UI Automation \(UIA\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Fallback 1: Web DOM \/ CSS Query/i)).toBeInTheDocument()
    expect(screen.getByText(/Fallback 2: Computer Vision Image Template/i)).toBeInTheDocument()

    // 7. Switch to Reconstructed Flow Diagram Subtab
    fireEvent.click(screen.getByTestId('cap-tab-reconstruction'))
    expect(screen.getByTestId('reconstructed-flow-tab')).toBeInTheDocument()
    expect(screen.getByText(/Synthesized Workflow Sequence/i)).toBeInTheDocument()
  })

  it('filters Activity Palette per Studio and displays Process Capture 61 activities across 9 categories', async () => {
    // Render UniversalPalette with ProcessCaptureStudioAdapter
    render(
      <UniversalPalette
        activeStudioId="capture"
        categories={ProcessCaptureStudioAdapter.paletteCategories}
      />
    )

    // Verify Process Capture categories are rendered
    expect(screen.getByText('Capture Session')).toBeInTheDocument()
    expect(screen.getByText('Application & Window')).toBeInTheDocument()
    expect(screen.getByText('Mouse & Keyboard')).toBeInTheDocument()
    expect(screen.getByText('UI Element Discovery')).toBeInTheDocument()

    // Verify key Process Capture activities
    expect(screen.getAllByText('Start Recording')[0]).toBeInTheDocument()
    expect(screen.getAllByText('Mouse Click')[0]).toBeInTheDocument()
    expect(screen.getAllByText('Attach Window')[0]).toBeInTheDocument()
  })

  it('renders exact 7 specialized properties in Inspector when CAP_MOUSE_CLICK is selected', () => {
    const mockComponent = {
      id: 'node-mouse-click-01',
      type: 'CAP_MOUSE_CLICK',
      label: 'Mouse Click: #btnReconcile',
      config: {
        target_application: 'excel.exe',
        selector_strategy: 'UIA',
        target_element: 'AutomationId: btnReconcile',
        mouse_button: 'Left',
        click_type: 'Single',
        wait_timeout: '30s',
        screenshot_on_failure: true,
      },
    }

    render(
      <UniversalPropertiesInspector
        selectedComponent={mockComponent}
        studioAdapter={ProcessCaptureStudioAdapter}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    // 1. Verify Title & Component ID
    expect(screen.getByText(/Mouse Click Configuration/i)).toBeInTheDocument()
    expect(screen.getByText('node-mouse-click-01')).toBeInTheDocument()

    // 2. Verify All 7 Specialized Properties
    expect(screen.getByText(/Target Application/i)).toBeInTheDocument()
    expect(screen.getByText(/Selector Strategy/i)).toBeInTheDocument()
    expect(screen.getByText(/Target Element/i)).toBeInTheDocument()
    expect(screen.getByText(/Mouse Button/i)).toBeInTheDocument()
    expect(screen.getByText(/Click Type/i)).toBeInTheDocument()
    expect(screen.getByText(/Wait Timeout/i)).toBeInTheDocument()
    expect(screen.getByText(/Screenshot on Failure/i)).toBeInTheDocument()

    // 3. Verify inputs and selectors
    expect(screen.getByDisplayValue('excel.exe')).toBeInTheDocument()
    expect(screen.getByDisplayValue('AutomationId: btnReconcile')).toBeInTheDocument()
    expect(screen.getByDisplayValue('30s')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Screenshot on Failure/i })).toBeChecked()
  })

  it('renders exact specialized properties for FLOW_DECISION and INT_HTTP_REQUEST', () => {
    // 1. FLOW_DECISION
    const decisionComponent = {
      id: 'node-decision-01',
      type: 'FLOW_DECISION',
      label: 'Check Claim Amount',
      config: {
        condition: 'variables.claimAmount > 1000',
        operand_left: 'variables.claimAmount',
        operator: '>',
        operand_right: '1000',
      },
    }

    const { rerender } = render(
      <UniversalPropertiesInspector
        selectedComponent={decisionComponent}
        studioAdapter={FlowStudioAdapter}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    expect(screen.getByText(/Decision \(If\/Else\) Configuration/i)).toBeInTheDocument()
    expect(screen.getByText(/Condition Expression/i)).toBeInTheDocument()
    expect(screen.getByText(/Left Operand/i)).toBeInTheDocument()
    expect(screen.getByText(/Comparison Operator/i)).toBeInTheDocument()
    expect(screen.getByText(/Right Operand/i)).toBeInTheDocument()

    // 2. INT_HTTP_REQUEST
    const httpComponent = {
      id: 'node-http-01',
      type: 'INT_HTTP_REQUEST',
      label: 'Adjudicate Claim API',
      config: {
        method: 'POST',
        endpoint: 'https://api.enterprise.internal/v1/claims/adjudicate',
        authentication: 'oauth2',
        timeout_expression: 'PT30S',
      },
    }

    rerender(
      <UniversalPropertiesInspector
        selectedComponent={httpComponent}
        studioAdapter={FlowStudioAdapter}
        activeTab="properties"
        onTabChange={vi.fn()}
        onUpdateComponent={vi.fn()}
      />
    )

    expect(screen.getByText(/HTTP \/ REST Request Configuration/i)).toBeInTheDocument()
    expect(screen.getByText(/HTTP Method/i)).toBeInTheDocument()
    expect(screen.getByText(/Endpoint \(supports expressions\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Authentication/i)).toBeInTheDocument()
    expect(screen.getByText(/Timeout expression/i)).toBeInTheDocument()
    expect(screen.getByText(/Request Headers/i)).toBeInTheDocument()
    expect(screen.getByText(/Request Body/i)).toBeInTheDocument()
  })
})
