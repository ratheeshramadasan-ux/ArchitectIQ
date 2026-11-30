import React, { useState } from 'react'
import {
  X,
  Sliders,
  Variable,
  ShieldCheck,
  RefreshCw,
  Play,
  RotateCcw,
  Check,
  ExternalLink,
  Clock,
  MessageSquare,
} from 'lucide-react'
import { ValueBindingInput } from './ValueBindingInput'
import { UniversalExpressionEditor } from '../designer-framework/UniversalExpressionEditor'

export interface ActivityConfigModalProps {
  isOpen: boolean
  node: {
    id: string
    data: any
  } | null
  workflowVariables: { name: string; type: string; is_secret?: boolean }[]
  availableNodes: { id: string; label: string; outputs?: string[] }[]
  modelRoutes: { route_key: string; display_name: string; primary_model: string }[]
  onApply: (nodeId: string, updatedLabel: string, updatedConfig: Record<string, unknown>) => void
  onCancel: () => void
  onOpenSubflowDesigner?: (flowId: string) => void
}

type TabType = 'Properties' | 'Variables' | 'Governance' | 'Reliability' | 'Execution'

export const UniversalActivityConfigModal: React.FC<ActivityConfigModalProps> = ({
  isOpen,
  node,
  workflowVariables,
  availableNodes,
  modelRoutes,
  onApply,
  onCancel,
  onOpenSubflowDesigner,
}) => {
  if (!isOpen || !node) return null

  const nodeData = (node.data || node) as any
  const nodeType = ((nodeData.nodeType || (node as any).type || nodeData.type || 'ACTION') as string).toUpperCase()
  const initialConfig = ((nodeData.config || (node as any).config || {}) as Record<string, unknown>)

  const [activeTab, setActiveTab] = useState<TabType>('Properties')
  const [label, setLabel] = useState(nodeData.label || node.id)
  const [config, setConfig] = useState<Record<string, unknown>>({ ...initialConfig })
  const [testResult, setTestResult] = useState<{ status: string; output: Record<string, unknown> } | null>(null)
  const [testInputsJson, setTestInputsJson] = useState('{\n  "sampleKey": "sampleValue"\n}')

  const updateConfigField = (field: string, value: unknown) => {
    setConfig((prev) => ({ ...prev, [field]: value }))
  }

  const handleReset = () => {
    setConfig({ ...initialConfig })
    setLabel(nodeData.label || node.id)
    setTestResult(null)
  }

  const handleRunTest = () => {
    let parsedInput: Record<string, unknown> = {}
    try {
      parsedInput = JSON.parse(testInputsJson)
    } catch {
      parsedInput = { raw: testInputsJson }
    }
    // Simulate deterministic activity execution
    setTestResult({
      status: 'SUCCESS',
      output: {
        node_id: node.id,
        node_type: nodeType,
        executed_at: new Date().toISOString(),
        duration_ms: 42,
        result: 'Activity execution simulated successfully with mock test harness',
        echo_input: parsedInput,
      },
    })
  }

  return (
    <div
      role="dialog"
      aria-label={`Configure Activity — ${label}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 820,
          maxHeight: '90vh',
          background: 'var(--card)',
          border: '1.5px solid var(--border)',
          borderRadius: 14,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: 'var(--foreground)',
          fontFamily: 'var(--font-main)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: 5,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                color: 'var(--accent, #BA9731)',
                border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 40%, transparent)',
              }}
            >
              {nodeType}
            </span>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>{label}</div>
              <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)' }}>ID: {node.id}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={handleReset}
              className="icon-button"
              style={{
                fontSize: '0.72rem',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '5px 10px',
                borderRadius: 6,
                background: 'transparent',
                border: '1px solid var(--border)',
                color: 'var(--muted-foreground)',
                cursor: 'pointer',
              }}
              title="Reset to Persisted Configuration"
            >
              <RotateCcw size={12} />
              Reset
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="icon-button"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted-foreground)',
                cursor: 'pointer',
                padding: 4,
              }}
              title="Close Dialog"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
            padding: '0 16px',
            gap: 4,
          }}
        >
          {(['Properties', 'Variables', 'Governance', 'Reliability', 'Execution'] as TabType[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '10px 14px',
                fontSize: '0.76rem',
                fontWeight: activeTab === tab ? 800 : 600,
                color: activeTab === tab ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                borderBottom: activeTab === tab ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                background: 'transparent',
                borderTop: 'none',
                borderLeft: 'none',
                borderRight: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {tab === 'Properties' && <Sliders size={13} />}
              {tab === 'Variables' && <Variable size={13} />}
              {tab === 'Governance' && <ShieldCheck size={13} />}
              {tab === 'Reliability' && <RefreshCw size={13} />}
              {tab === 'Execution' && <Play size={13} />}
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* TAB 1: DESIGN / PROPERTIES */}
          {activeTab === 'Properties' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.74rem', fontWeight: 600 }}>
                Activity Display Name
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  style={{
                    background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '7px 10px',
                    color: 'var(--foreground)',
                    fontSize: '0.8rem',
                  }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.74rem', fontWeight: 600 }}>
                Description / Purpose
                <textarea
                  rows={2}
                  value={String(config.description || '')}
                  onChange={(e) => updateConfigField('description', e.target.value)}
                  placeholder="Describe what this step does in the business process..."
                  style={{
                    background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '7px 10px',
                    color: 'var(--foreground)',
                    fontSize: '0.76rem',
                  }}
                />
              </label>

              {/* SPECIFIC CONFIGURATION: AI AGENT */}
              {(nodeType === 'AI_AGENT' || nodeType === 'AGENT_RUN') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, borderRadius: 8, background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                    Agent Execution Contract
                  </div>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                    AI Model Route
                    <select
                      value={String(config.route_key || 'claims-classifier-prod')}
                      onChange={(e) => updateConfigField('route_key', e.target.value)}
                      style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                    >
                      {modelRoutes.map((r) => (
                        <option key={r.route_key} value={r.route_key}>
                          {r.display_name} ({r.primary_model})
                        </option>
                      ))}
                      <option value="custom">Custom Logical Alias...</option>
                    </select>
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                    System Instructions / Prompt
                    <textarea
                      rows={4}
                      value={String(config.system_prompt || '')}
                      onChange={(e) => updateConfigField('system_prompt', e.target.value)}
                      placeholder="You are an enterprise AI agent responsible for..."
                      style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '7px 10px', borderRadius: 6, fontSize: '0.76rem', fontFamily: 'monospace' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                      Max Token Budget
                      <input
                        type="number"
                        value={Number(config.max_tokens || 4096)}
                        onChange={(e) => updateConfigField('max_tokens', Number(e.target.value))}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                      Cost Limit (USD)
                      <input
                        type="number"
                        step="0.01"
                        value={Number(config.cost_limit_usd || 0.50)}
                        onChange={(e) => updateConfigField('cost_limit_usd', Number(e.target.value))}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* SPECIFIC CONFIGURATION: DECISION */}
              {(nodeType === 'DECISION' || nodeType === 'IF_ELSE') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, borderRadius: 8, background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                    Decision Condition
                  </div>
                  <ValueBindingInput
                    label="Branch Condition Expression"
                    description="Evaluates to true or false. Example: variables.claimAmount > 5000"
                    binding={{
                      mode: (config.condition_mode as any) || 'expression',
                      expression: String(config.condition_expr || config.condition || 'variables.status == "APPROVED"'),
                    }}
                    onChange={(b) => {
                      updateConfigField('condition_mode', b.mode)
                      updateConfigField('condition_expr', b.expression || b.value)
                    }}
                    workflowVariables={workflowVariables}
                    availableNodes={availableNodes}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                      True Branch Label
                      <input
                        type="text"
                        value={String(config.true_label || 'Yes / Approved')}
                        onChange={(e) => updateConfigField('true_label', e.target.value)}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                      False Branch Label
                      <input
                        type="text"
                        value={String(config.false_label || 'No / Rejected')}
                        onChange={(e) => updateConfigField('false_label', e.target.value)}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* SPECIFIC CONFIGURATION: DELAY / TIMING */}
              {(nodeType === 'DELAY' || nodeType === 'WAIT_TIMER' || nodeType === 'WAIT_UNTIL') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, borderRadius: 8, background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                    Durable Timer Specification
                  </div>
                  <ValueBindingInput
                    label="Delay Duration / Deadline"
                    description="Supports fixed time, variable, or ISO 8601 duration expression (e.g. duration('PT5M'))."
                    binding={{
                      mode: (config.duration_mode as any) || 'literal',
                      value: config.duration || 'PT5M',
                      expression: String(config.duration_expr || 'duration("PT5M")'),
                    }}
                    onChange={(b) => {
                      updateConfigField('duration_mode', b.mode)
                      updateConfigField('duration', b.value)
                      updateConfigField('duration_expr', b.expression)
                    }}
                    workflowVariables={workflowVariables}
                    availableNodes={availableNodes}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>
                    <Clock size={13} />
                    Backed by durable Temporal workflow timers (resilient across process restarts).
                  </div>
                </div>
              )}

              {/* SPECIFIC CONFIGURATION: REUSABLE MODULE / SUBFLOW */}
              {(nodeType === 'REUSE' || nodeType === 'SUBFLOW' || nodeType === 'CALL_FLOW') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, borderRadius: 8, background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                      Reusable Flow Reference
                    </div>
                    {Boolean(onOpenSubflowDesigner && config.subflow_id) && (
                      <button
                        type="button"
                        onClick={() => onOpenSubflowDesigner?.(String(config.subflow_id))}
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '4px 8px',
                          borderRadius: 5,
                          background: 'var(--accent, #BA9731)',
                          color: '#fff',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <ExternalLink size={11} />
                        Open in Designer
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                      Subflow Reference ID
                      <input
                        type="text"
                        value={String(config.subflow_id || 'wf-subflow-dental-eligibility')}
                        onChange={(e) => updateConfigField('subflow_id', e.target.value)}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                      Pinned Version
                      <input
                        type="number"
                        value={Number(config.version || 1)}
                        onChange={(e) => updateConfigField('version', Number(e.target.value))}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* SPECIFIC CONFIGURATION: API / INTEGRATION */}
              {(nodeType === 'INTEGRATION' || nodeType === 'HTTP_REQUEST' || nodeType === 'REST') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, borderRadius: 8, background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                    REST Endpoint Configuration
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 8 }}>
                    <select
                      value={String(config.method || 'POST')}
                      onChange={(e) => updateConfigField('method', e.target.value)}
                      style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 700 }}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                    <input
                      type="text"
                      placeholder="https://api.enterprise.com/v1/resource"
                      value={String(config.url || '')}
                      onChange={(e) => updateConfigField('url', e.target.value)}
                      style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                    />
                  </div>
                  <ValueBindingInput
                    label="Authorization Token / Secret Reference"
                    description="Enterprise vault reference: vault://services/api-token"
                    binding={{
                      mode: (config.auth_mode as any) || 'secret_ref',
                      secret_ref: String(config.auth_secret || 'vault://secrets/api-token'),
                    }}
                    onChange={(b) => {
                      updateConfigField('auth_mode', b.mode)
                      updateConfigField('auth_secret', b.secret_ref || b.value)
                    }}
                    workflowVariables={workflowVariables}
                    availableNodes={availableNodes}
                  />
                </div>
              )}

              {/* SPECIFIC CONFIGURATION: MESSAGE BOX */}
              {(nodeType === 'MESSAGE_BOX' || nodeType === 'MESSAGE' || nodeType.includes('MESSAGE')) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 14, borderRadius: 8, background: 'color-mix(in srgb, #3b82f6 8%, var(--card))', border: '1px solid color-mix(in srgb, #3b82f6 30%, var(--border))' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 800, color: '#3b82f6' }}>
                      <MessageSquare size={14} />
                      <span>Message Box Dialog Settings</span>
                    </div>
                    <span style={{ fontSize: '0.64rem', padding: '2px 6px', borderRadius: 4, background: 'color-mix(in srgb, #3b82f6 20%, transparent)', color: '#3b82f6', fontWeight: 700 }}>
                      Interactive Modal Dialog
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                      Dialog Title
                    </label>
                    <input
                      type="text"
                      data-testid="msgbox-title-input"
                      placeholder="e.g. Workflow Notification"
                      value={String(config.title || config.dialog_title || 'Message Box')}
                      onChange={(e) => updateConfigField('title', e.target.value)}
                      style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                      Message Text or Expression (supports variables e.g. {'{{variables.claim_amount}}'})
                    </label>
                    <textarea
                      rows={3}
                      data-testid="msgbox-message-input"
                      placeholder="Enter dialog message body or expression..."
                      value={String(config.message || '')}
                      onChange={(e) => updateConfigField('message', e.target.value)}
                      style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem', resize: 'vertical' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        Buttons Preset
                      </label>
                      <select
                        data-testid="msgbox-buttons-select"
                        value={String(config.buttons || 'OK')}
                        onChange={(e) => updateConfigField('buttons', e.target.value)}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 700 }}
                      >
                        <option value="OK">OK (Single Button)</option>
                        <option value="OK_CANCEL">OK / Cancel</option>
                        <option value="YES_NO">Yes / No</option>
                        <option value="YES_NO_CANCEL">Yes / No / Cancel</option>
                        <option value="RETRY_CANCEL">Retry / Cancel</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        Dialog Icon
                      </label>
                      <select
                        data-testid="msgbox-icon-select"
                        value={String(config.icon_type || 'INFO')}
                        onChange={(e) => updateConfigField('icon_type', e.target.value)}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 700 }}
                      >
                        <option value="INFO">Information (Blue)</option>
                        <option value="WARNING">Warning (Amber)</option>
                        <option value="ERROR">Error / Stop (Red)</option>
                        <option value="QUESTION">Question / Confirm (Purple)</option>
                        <option value="NONE">None (Plain)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 10 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        Store Clicked Button in Variable
                      </label>
                      <input
                        type="text"
                        data-testid="msgbox-output-var-input"
                        placeholder="e.g. dialog_result"
                        value={String(config.output_variable || '')}
                        onChange={(e) => updateConfigField('output_variable', e.target.value)}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        Auto Close (sec)
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={Number(config.timeout_seconds || 0)}
                        onChange={(e) => updateConfigField('timeout_seconds', Number(e.target.value))}
                        style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                      />
                    </div>
                  </div>

                  {/* Interactive Live Message Box Preview */}
                  <div style={{ marginTop: 4, padding: 12, borderRadius: 6, background: 'var(--card)', border: '1px dashed var(--border)' }}>
                    <div style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--muted-foreground)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Live Dialog Preview
                    </div>
                    <div style={{ border: '1px solid var(--border)', borderRadius: 6, background: 'var(--background)', overflow: 'hidden' }}>
                      <div style={{ padding: '6px 10px', background: 'color-mix(in srgb, var(--foreground) 5%, var(--card))', borderBottom: '1px solid var(--border)', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>{String(config.title || 'Message Box')}</span>
                        <span style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>×</span>
                      </div>
                      <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: config.icon_type === 'ERROR' ? '#f43f5e22' : config.icon_type === 'WARNING' ? '#f59e0b22' : '#3b82f622', display: 'flex', alignItems: 'center', justifyContent: 'center', color: config.icon_type === 'ERROR' ? '#f43f5e' : config.icon_type === 'WARNING' ? '#f59e0b' : '#3b82f6', flexShrink: 0 }}>
                          <MessageSquare size={16} />
                        </div>
                        <div style={{ flex: 1, fontSize: '0.74rem', color: 'var(--foreground)', lineHeight: 1.4 }}>
                          {String(config.message || 'Workflow message body text preview...')}
                        </div>
                      </div>
                      <div style={{ padding: '8px 12px', background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        {config.buttons === 'YES_NO' ? (
                          <>
                            <button type="button" style={{ padding: '3px 10px', fontSize: '0.68rem', fontWeight: 700, borderRadius: 4, background: '#3b82f6', color: '#fff', border: 'none' }}>Yes</button>
                            <button type="button" style={{ padding: '3px 10px', fontSize: '0.68rem', fontWeight: 600, borderRadius: 4, background: 'var(--card)', color: 'var(--foreground)', border: '1px solid var(--border)' }}>No</button>
                          </>
                        ) : config.buttons === 'YES_NO_CANCEL' ? (
                          <>
                            <button type="button" style={{ padding: '3px 10px', fontSize: '0.68rem', fontWeight: 700, borderRadius: 4, background: '#3b82f6', color: '#fff', border: 'none' }}>Yes</button>
                            <button type="button" style={{ padding: '3px 10px', fontSize: '0.68rem', fontWeight: 600, borderRadius: 4, background: 'var(--card)', color: 'var(--foreground)', border: '1px solid var(--border)' }}>No</button>
                            <button type="button" style={{ padding: '3px 10px', fontSize: '0.68rem', fontWeight: 600, borderRadius: 4, background: 'var(--card)', color: 'var(--foreground)', border: '1px solid var(--border)' }}>Cancel</button>
                          </>
                        ) : config.buttons === 'OK_CANCEL' ? (
                          <>
                            <button type="button" style={{ padding: '3px 10px', fontSize: '0.68rem', fontWeight: 700, borderRadius: 4, background: '#3b82f6', color: '#fff', border: 'none' }}>OK</button>
                            <button type="button" style={{ padding: '3px 10px', fontSize: '0.68rem', fontWeight: 600, borderRadius: 4, background: 'var(--card)', color: 'var(--foreground)', border: '1px solid var(--border)' }}>Cancel</button>
                          </>
                        ) : (
                          <button type="button" style={{ padding: '3px 12px', fontSize: '0.68rem', fontWeight: 700, borderRadius: 4, background: '#3b82f6', color: '#fff', border: 'none' }}>OK</button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VARIABLES & BINDINGS */}
          {activeTab === 'Variables' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>
                Activity Input / Output Parameter Bindings
              </div>
              <ValueBindingInput
                label="Primary Input Payload Binding"
                description="Map workflow variable or upstream activity output into this step"
                binding={{
                  mode: (config.input_binding_mode as any) || 'variable',
                  variable_name: String(config.input_variable || (workflowVariables[0]?.name || '')),
                  expression: String(config.input_expression || ''),
                }}
                onChange={(b) => {
                  updateConfigField('input_binding_mode', b.mode)
                  updateConfigField('input_variable', b.variable_name)
                  updateConfigField('input_expression', b.expression)
                }}
                workflowVariables={workflowVariables}
                availableNodes={availableNodes}
              />
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                Store Step Output Into Variable
                <select
                  value={String(config.output_variable || '')}
                  onChange={(e) => updateConfigField('output_variable', e.target.value)}
                  style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                >
                  <option value="">Do not store output</option>
                  {workflowVariables.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.type})
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ marginTop: 10 }}>
                <UniversalExpressionEditor
                  label="Formula & Calculation Expression"
                  expression={String(config.input_expression || 'decimal(variables.claimAmount) + decimal(variables.adjustment)')}
                  onChange={(expr) => updateConfigField('input_expression', expr)}
                  availableVariables={workflowVariables.map((v) => ({ id: v.name, name: v.name, type: v.type, isSecret: v.is_secret }))}
                />
              </div>
            </div>
          )}

          {/* TAB 3: GOVERNANCE & COMPLIANCE */}
          {activeTab === 'Governance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                Enterprise Policy & Execution Identity
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Security Data Classification
                  <select
                    value={String(config.security_classification || 'INTERNAL')}
                    onChange={(e) => updateConfigField('security_classification', e.target.value)}
                    style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                  >
                    <option value="PUBLIC">Public</option>
                    <option value="INTERNAL">Internal</option>
                    <option value="CONFIDENTIAL">Confidential</option>
                    <option value="RESTRICTED">Restricted (PHI / PII)</option>
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Execution Identity
                  <select
                    value={String(config.execution_identity || 'INITIATOR')}
                    onChange={(e) => updateConfigField('execution_identity', e.target.value)}
                    style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                  >
                    <option value="INITIATOR">Run as Calling Initiator</option>
                    <option value="SERVICE_ACCOUNT">Run as Governed Service Account</option>
                    <option value="PLATFORM_SYSTEM">Run as Platform Orchestrator</option>
                  </select>
                </label>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.74rem', marginTop: 6 }}>
                <input
                  type="checkbox"
                  checked={Boolean(config.audit_redaction ?? true)}
                  onChange={(e) => updateConfigField('audit_redaction', e.target.checked)}
                />
                <span>Enable automatic sensitive value & PII redaction before telemetry persistence</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.74rem' }}>
                <input
                  type="checkbox"
                  checked={Boolean(config.policy_gate_required)}
                  onChange={(e) => updateConfigField('policy_gate_required', e.target.checked)}
                />
                <span>Enforce Open Policy Agent (OPA) policy check before dispatch</span>
              </label>
            </div>
          )}

          {/* TAB 4: RELIABILITY & FAULT TOLERANCE */}
          {activeTab === 'Reliability' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                Durable Retry & Compensation Policy
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Timeout (ms)
                  <input
                    type="number"
                    value={Number(config.timeout_ms || 30000)}
                    onChange={(e) => updateConfigField('timeout_ms', Number(e.target.value))}
                    style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Max Retry Attempts
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={Number(config.retry_max_attempts || 3)}
                    onChange={(e) => updateConfigField('retry_max_attempts', Number(e.target.value))}
                    style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Backoff Strategy
                  <select
                    value={String(config.backoff_strategy || 'EXPONENTIAL')}
                    onChange={(e) => updateConfigField('backoff_strategy', e.target.value)}
                    style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                  >
                    <option value="EXPONENTIAL">Exponential Backoff</option>
                    <option value="FIXED">Fixed Interval</option>
                    <option value="LINEAR">Linear Backoff</option>
                  </select>
                </label>
              </div>

              <ValueBindingInput
                label="Idempotency Key Expression"
                description="Ensures deduplication across retry and crash recovery (e.g. ${run.id}:${node.id})"
                binding={{
                  mode: 'expression',
                  expression: String(config.idempotency_key_expr || '${run.id}:${node.id}'),
                }}
                onChange={(b) => updateConfigField('idempotency_key_expr', b.expression)}
                workflowVariables={workflowVariables}
                availableNodes={availableNodes}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Fallback Node (on Failure)
                  <select
                    value={String(config.fallback_node_id || '')}
                    onChange={(e) => updateConfigField('fallback_node_id', e.target.value)}
                    style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                  >
                    <option value="">None (Terminate Flow on unhandled error)</option>
                    {availableNodes.filter((n) => n.id !== node.id).map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label} ({n.id})
                      </option>
                    ))}
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Saga Compensation Node
                  <select
                    value={String(config.compensation_node_id || '')}
                    onChange={(e) => updateConfigField('compensation_node_id', e.target.value)}
                    style={{ background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))', border: '1px solid var(--border)', color: 'var(--foreground)', padding: '6px 8px', borderRadius: 6, fontSize: '0.76rem' }}
                  >
                    <option value="">None (No backward compensation)</option>
                    {availableNodes.filter((n) => n.id !== node.id).map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label} ({n.id})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {/* TAB 5: EXECUTION & TEST ACTIVITY */}
          {activeTab === 'Execution' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                  Interactive Activity Test Harness
                </div>
                <button
                  type="button"
                  onClick={handleRunTest}
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '6px 12px',
                    borderRadius: 6,
                    background: 'var(--accent, #BA9731)',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Play size={12} />
                  Test Activity
                </button>
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                Test Input Fixture (JSON)
                <textarea
                  rows={4}
                  value={testInputsJson}
                  onChange={(e) => setTestInputsJson(e.target.value)}
                  style={{
                    background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '8px',
                    color: 'var(--foreground)',
                    fontSize: '0.74rem',
                    fontFamily: 'monospace',
                  }}
                />
              </label>

              {testResult && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', fontWeight: 700, color: '#10b981' }}>
                    <Check size={14} />
                    Execution Output (Status: {testResult.status})
                  </div>
                  <pre
                    style={{
                      background: 'var(--card)',
                      padding: 8,
                      borderRadius: 6,
                      fontSize: '0.68rem',
                      color: 'var(--foreground)',
                      margin: 0,
                      overflowX: 'auto',
                    }}
                  >
                    {JSON.stringify(testResult.output, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 10,
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--foreground)',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(node.id, label, config)}
            style={{
              padding: '6px 16px',
              borderRadius: 6,
              background: 'var(--accent, #BA9731)',
              color: '#ffffff',
              border: 'none',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Check size={13} />
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  )
}
