import React, { useState, useMemo } from 'react'
import {
  SlidersHorizontal,
  ShieldCheck,
  Lock,
  RotateCcw,
  Activity,
  ChevronRight,
  ArrowRightLeft,
  Variable,
  Plus,
  Trash2,
  EyeOff,
} from 'lucide-react'
import {
  MASTER_PROPERTY_CATALOGUE,
  L1_ORGANIZATION_MANDATORY_POLICIES,
  REUSABLE_CONFIGURATION_PROFILES,
  getDefaultCanvasProperties,
  resolveEffectiveConfiguration,
  calculatePolicyChangeImpact,
  type PropertyInheritanceState,
  type EffectiveConfigurationResult,
  type PolicyChangeImpactReport,
} from './UniversalCanvasPolicyContract'
import {
  extractAllCanvasArtifactMappings,
  type UniversalArtifactMappingRecord,
  type UniversalArgumentContract,
} from './UniversalArtifactContract'
import type { UniversalVariableDef, UniversalArgumentDef } from './UniversalVariablesEditor'

export interface UniversalCanvasPropertiesPanelProps {
  canvasProperties?: Record<string, any>
  onUpdateCanvasProperties?: (newProperties: Record<string, any>) => void
  activeScopeId?: string | null
  activeScopeLabel?: string | null
  allNodes?: any[]
  workflowVariables?: UniversalVariableDef[] | any[]
  workflowArguments?: UniversalArgumentDef[] | any[]
  onClose?: () => void
  tenantId?: string
  projectId?: string
}

export const UniversalCanvasPropertiesPanel: React.FC<UniversalCanvasPropertiesPanelProps> = ({
  canvasProperties: propCanvasProps,
  onUpdateCanvasProperties,
  activeScopeId,
  activeScopeLabel,
  allNodes = [],
  workflowVariables = [],
  workflowArguments = [],
  onClose,
  tenantId = 'Citibank Global',
  projectId = 'PRJ-FLOW-CORE',
}) => {
  // Local state for canvas properties if not controlled externally
  const [localCanvasProps, setLocalCanvasProps] = useState<Record<string, any>>(() => {
    if (typeof window !== 'undefined' && (window as any).__ARCHITECTIQ_CANVAS_PROPERTIES__) {
      return (window as any).__ARCHITECTIQ_CANVAS_PROPERTIES__
    }
    return getDefaultCanvasProperties()
  })

  const effectiveCanvasProps = propCanvasProps || localCanvasProps

  // 3 Logical Top-Level Groups
  const [activeGroup, setActiveGroup] = useState<'interface' | 'policies' | 'designer'>('interface')

  // Sub-categories within groups
  const [activeInterfaceTab, setActiveInterfaceTab] = useState<
    'general' | 'arguments' | 'variables' | 'artifact_mapping' | 'dependencies'
  >('general')

  const [activePolicyTab, setActivePolicyTab] = useState<
    'execution' | 'retry' | 'reliability' | 'exception' | 'governance' | 'logging' | 'evidence' | 'profiles'
  >('execution')

  const [impactReport, setImpactReport] = useState<PolicyChangeImpactReport | null>(null)
  const [isImpactModalOpen, setIsImpactModalOpen] = useState<boolean>(false)
  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState<boolean>(false)

  // Local state for canvas arguments
  const [canvasArguments, setCanvasArguments] = useState<UniversalArgumentContract[]>(() => {
    if (workflowArguments && workflowArguments.length > 0) {
      return workflowArguments.map((arg: any) => ({
        id: arg.id || `arg-${arg.name}`,
        name: arg.name,
        displayName: arg.name,
        direction: (arg.direction === 'INOUT' ? 'IN_OUT' : arg.direction) || 'IN',
        dataType: arg.type || 'string',
        required: Boolean(arg.required),
        nullable: true,
        defaultValue: arg.defaultValue,
        dataClassification: 'INTERNAL',
        isSensitive: false,
        description: arg.description || '',
        version: '1.0',
        isDeprecated: false,
      }))
    }
    return []
  })

  // Selected mapping for inspection/editing
  const [selectedMappingRecord, setSelectedMappingRecord] = useState<UniversalArtifactMappingRecord | null>(null)

  // Commit canvas properties updates
  const handleUpdateProperty = (key: string, value: any) => {
    const updated = {
      ...effectiveCanvasProps,
      [key]: value,
    }
    setLocalCanvasProps(updated)
    if (typeof window !== 'undefined') {
      ;(window as any).__ARCHITECTIQ_CANVAS_PROPERTIES__ = updated
      window.dispatchEvent(
        new CustomEvent('architectiq:canvas_properties_updated', {
          detail: { properties: updated, updatedKey: key, updatedValue: value },
        })
      )
    }
    onUpdateCanvasProperties?.(updated)

    // Precalculate impact preview
    const report = calculatePolicyChangeImpact({
      propertyKey: key,
      proposedValue: value,
      allNodes,
      canvasProperties: effectiveCanvasProps,
    })
    setImpactReport(report)
  }

  // Apply reusable configuration profile
  const handleApplyProfile = (profileKey: string) => {
    const profile = REUSABLE_CONFIGURATION_PROFILES[profileKey]
    if (!profile) return

    const updated = {
      ...effectiveCanvasProps,
      ...profile.properties,
      active_profile: profileKey,
    }
    setLocalCanvasProps(updated)
    if (typeof window !== 'undefined') {
      ;(window as any).__ARCHITECTIQ_CANVAS_PROPERTIES__ = updated
      window.dispatchEvent(
        new CustomEvent('architectiq:canvas_properties_updated', {
          detail: { properties: updated, profileApplied: profileKey },
        })
      )
    }
    onUpdateCanvasProperties?.(updated)

    const report = calculatePolicyChangeImpact({
      propertyKey: 'default_activity_timeout',
      proposedValue: profile.properties.default_activity_timeout || 60,
      allNodes,
      canvasProperties: effectiveCanvasProps,
    })
    setImpactReport(report)
  }

  // Add canvas public argument
  const handleAddArgument = () => {
    const newArg: UniversalArgumentContract = {
      id: `arg-${Date.now()}`,
      name: `NewArgument_${canvasArguments.length + 1}`,
      displayName: `New Argument ${canvasArguments.length + 1}`,
      direction: 'IN',
      dataType: 'string',
      required: false,
      nullable: true,
      dataClassification: 'INTERNAL',
      isSensitive: false,
      description: 'Public canvas interface argument.',
      version: '1.0',
      isDeprecated: false,
    }
    const updated = [...canvasArguments, newArg]
    setCanvasArguments(updated)
    window.dispatchEvent(
      new CustomEvent('architectiq:ensure_argument', {
        detail: {
          id: newArg.id,
          name: newArg.name,
          type: newArg.dataType,
          direction: newArg.direction,
          required: newArg.required,
          description: newArg.description,
        },
      })
    )
  }

  // Delete canvas public argument
  const handleDeleteArgument = (id: string, name: string) => {
    const updated = canvasArguments.filter((a) => a.id !== id)
    setCanvasArguments(updated)
    window.dispatchEvent(
      new CustomEvent('architectiq:delete_argument', {
        detail: { id, name },
      })
    )
  }

  // Extract all invocation mappings across canvas and nested scopes
  const allMappings = useMemo(() => {
    return extractAllCanvasArtifactMappings(allNodes)
  }, [allNodes])

  // Scope status
  const isScope = Boolean(activeScopeId && activeScopeId !== 'root')
  const canvasTitle = isScope
    ? `Scope Canvas: ${activeScopeLabel || activeScopeId}`
    : 'Main Canvas Master Properties & Interface'
  const canvasLevel = isScope ? 'L7 Nested Scope Defaults' : 'L6 Main Canvas'

  // Filter properties by active policy sub-tab
  const policyProperties = useMemo(() => {
    return Object.values(MASTER_PROPERTY_CATALOGUE).filter((prop) => {
      if (activePolicyTab !== 'profiles' && prop.category !== activePolicyTab) return false
      return true
    })
  }, [activePolicyTab])

  return (
    <div
      data-testid="universal-canvas-properties-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        color: 'var(--foreground)',
        fontFamily: 'var(--font-main)',
        fontSize: '0.74rem',
        background: 'var(--card)',
      }}
    >
      {/* Top Header */}
      <div
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <SlidersHorizontal size={14} color="var(--accent, #BA9731)" />
            <span
              style={{
                fontWeight: 800,
                fontSize: '0.75rem',
                letterSpacing: '0.04em',
                color: 'var(--foreground)',
              }}
            >
              CANVAS CONFIG & INTERFACE
            </span>
            <span
              data-testid="canvas-level-badge"
              style={{
                fontSize: '0.56rem',
                fontWeight: 700,
                padding: '1px 5px',
                borderRadius: 3,
                background: isScope ? '#3b82f622' : 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
                color: isScope ? '#3b82f6' : 'var(--accent, #BA9731)',
                border: isScope ? '1px solid #3b82f655' : '1px solid var(--accent, #BA9731)55',
                textTransform: 'uppercase',
              }}
            >
              {canvasLevel}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              data-testid="btn-open-policy-matrix"
              onClick={() => setIsMatrixModalOpen(true)}
              title="View full deterministic policy & inheritance matrix"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 6px',
                borderRadius: 4,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                cursor: 'pointer',
                fontSize: '0.62rem',
                fontWeight: 700,
              }}
            >
              <SlidersHorizontal size={10} />
              <span>Policy Matrix</span>
            </button>

            <button
              type="button"
              data-testid="btn-open-impact-analysis"
              onClick={() => {
                if (!impactReport) {
                  const report = calculatePolicyChangeImpact({
                    propertyKey: 'max_retry_attempts',
                    proposedValue: effectiveCanvasProps.max_retry_attempts ?? 3,
                    allNodes,
                    canvasProperties: effectiveCanvasProps,
                  })
                  setImpactReport(report)
                }
                setIsImpactModalOpen(true)
              }}
              title="Preview policy change impact across all activities"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 6px',
                borderRadius: 4,
                border: '1px solid var(--accent, #BA9731)',
                background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                color: 'var(--accent, #BA9731)',
                cursor: 'pointer',
                fontSize: '0.62rem',
                fontWeight: 700,
              }}
            >
              <Activity size={10} />
              <span>Impact Analysis</span>
            </button>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--muted-foreground)',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <ChevronRight size={13} />
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.65rem' }}>
          <span style={{ color: 'var(--muted-foreground)', fontWeight: 600 }}>
            {canvasTitle}
          </span>
          <span style={{ color: 'var(--muted-foreground)', fontSize: '0.60rem' }}>
            {tenantId} · {projectId}
          </span>
        </div>
      </div>

      {/* THREE LOGICAL TOP-LEVEL GROUPS TABS */}
      <div
        data-testid="canvas-main-groups"
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
        }}
      >
        <button
          type="button"
          data-testid="group-tab-interface"
          onClick={() => setActiveGroup('interface')}
          style={{
            flex: 1,
            padding: '7px 4px',
            fontSize: '0.68rem',
            fontWeight: activeGroup === 'interface' ? 800 : 600,
            color: activeGroup === 'interface' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
            border: 'none',
            borderBottom: activeGroup === 'interface' ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
            background: activeGroup === 'interface' ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, transparent)' : 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          <ArrowRightLeft size={11} />
          <span>Canvas Interface</span>
        </button>

        <button
          type="button"
          data-testid="group-tab-policies"
          onClick={() => setActiveGroup('policies')}
          style={{
            flex: 1,
            padding: '7px 4px',
            fontSize: '0.68rem',
            fontWeight: activeGroup === 'policies' ? 800 : 600,
            color: activeGroup === 'policies' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
            border: 'none',
            borderBottom: activeGroup === 'policies' ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
            background: activeGroup === 'policies' ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, transparent)' : 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          <ShieldCheck size={11} />
          <span>Canvas Policies</span>
        </button>

        <button
          type="button"
          data-testid="group-tab-designer"
          onClick={() => setActiveGroup('designer')}
          style={{
            flex: 1,
            padding: '7px 4px',
            fontSize: '0.68rem',
            fontWeight: activeGroup === 'designer' ? 800 : 600,
            color: activeGroup === 'designer' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
            border: 'none',
            borderBottom: activeGroup === 'designer' ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
            background: activeGroup === 'designer' ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, transparent)' : 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          <SlidersHorizontal size={11} />
          <span>Designer</span>
        </button>
      </div>

      {/* SUB-CATEGORY NAVIGATION */}
      <div
        data-testid="canvas-subgroup-tabs"
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          background: 'var(--card)',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {activeGroup === 'interface' ? (
          <>
            {[
              { id: 'general', label: 'General' },
              { id: 'arguments', label: `Arguments (${canvasArguments.length})` },
              { id: 'variables', label: `Variables (${workflowVariables.length})` },
              { id: 'artifact_mapping', label: `Artifact Mapping (${allMappings.length})` },
              { id: 'dependencies', label: 'Dependencies & Rollout' },
            ].map((tab) => {
              const isActive = activeInterfaceTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`interface-tab-${tab.id}`}
                  onClick={() => setActiveInterfaceTab(tab.id as any)}
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.62rem',
                    fontWeight: isActive ? 800 : 600,
                    color: isActive ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                    border: 'none',
                    borderBottom: isActive ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                    background: isActive ? 'color-mix(in srgb, var(--accent, #BA9731) 6%, transparent)' : 'transparent',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </>
        ) : activeGroup === 'policies' ? (
          <>
            {[
              { id: 'execution', label: 'Execution' },
              { id: 'retry', label: 'Retry' },
              { id: 'reliability', label: 'Reliability' },
              { id: 'exception', label: 'Exception' },
              { id: 'governance', label: 'Governance' },
              { id: 'logging', label: 'Logging' },
              { id: 'evidence', label: 'Evidence' },
              { id: 'profiles', label: 'Profiles' },
            ].map((tab) => {
              const isActive = activePolicyTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`policy-tab-${tab.id}`}
                  onClick={() => setActivePolicyTab(tab.id as any)}
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.62rem',
                    fontWeight: isActive ? 800 : 600,
                    color: isActive ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                    border: 'none',
                    borderBottom: isActive ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                    background: isActive ? 'color-mix(in srgb, var(--accent, #BA9731) 6%, transparent)' : 'transparent',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </>
        ) : (
          <div style={{ padding: '6px 10px', fontSize: '0.62rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>
            Layout, Snapping & Display Preferences
          </div>
        )}
      </div>

      {/* MAIN CONTENT AREA */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* GROUP 1: CANVAS INTERFACE */}
        {activeGroup === 'interface' && (
          <>
            {/* 1.1 GENERAL METADATA */}
            {activeInterfaceTab === 'general' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {Object.values(MASTER_PROPERTY_CATALOGUE)
                  .filter((p) => p.category === 'general')
                  .map((propDef) => {
                    const val = effectiveCanvasProps[propDef.key] ?? propDef.defaultValue
                    return (
                      <div
                        key={propDef.key}
                        data-testid={`canvas-prop-${propDef.key}`}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                          padding: 6,
                          borderRadius: 4,
                          background: 'color-mix(in srgb, var(--foreground) 1.5%, var(--card))',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <label style={{ fontSize: '0.64rem', fontWeight: 700 }}>{propDef.label}</label>
                        {propDef.type === 'select' ? (
                          <select
                            value={String(val)}
                            onChange={(e) => handleUpdateProperty(propDef.key, e.target.value)}
                            style={{
                              padding: '3px 6px',
                              borderRadius: 4,
                              border: '1px solid var(--border)',
                              background: 'var(--card)',
                              color: 'var(--foreground)',
                              fontSize: '0.66rem',
                            }}
                          >
                            {(propDef.options || []).map((opt) => (
                              <option key={String(opt.value)} value={String(opt.value)}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={String(val || '')}
                            onChange={(e) => handleUpdateProperty(propDef.key, e.target.value)}
                            style={{
                              padding: '3px 6px',
                              borderRadius: 4,
                              border: '1px solid var(--border)',
                              background: 'var(--card)',
                              color: 'var(--foreground)',
                              fontSize: '0.66rem',
                            }}
                          />
                        )}
                        <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                          {propDef.description}
                        </span>
                      </div>
                    )
                  })}
              </div>
            )}

            {/* 1.2 CANVAS ARGUMENTS (PUBLIC INTERFACE CONTRACT) */}
            {activeInterfaceTab === 'arguments' && (
              <div data-testid="canvas-arguments-section" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.72rem', color: 'var(--foreground)' }}>
                      Public Interface Contract
                    </div>
                    <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                      Defines inputs received from callers and outputs returned upon completion.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="btn-add-canvas-argument"
                    onClick={handleAddArgument}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      padding: '3px 7px',
                      borderRadius: 4,
                      background: 'var(--accent, #BA9731)',
                      color: '#fff',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.62rem',
                      fontWeight: 700,
                    }}
                  >
                    <Plus size={11} />
                    <span>Add Argument</span>
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {canvasArguments.map((arg) => (
                    <div
                      key={arg.id}
                      data-testid={`argument-row-${arg.name}`}
                      style={{
                        padding: 8,
                        borderRadius: 6,
                        background: 'color-mix(in srgb, var(--foreground) 1.5%, var(--card))',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 800,
                              padding: '1px 5px',
                              borderRadius: 3,
                              background:
                                arg.direction === 'IN'
                                  ? '#3b82f622'
                                  : arg.direction === 'OUT'
                                  ? '#10b98122'
                                  : '#8b5cf622',
                              color:
                                arg.direction === 'IN'
                                  ? '#3b82f6'
                                  : arg.direction === 'OUT'
                                  ? '#10b981'
                                  : '#8b5cf6',
                            }}
                          >
                            {arg.direction}
                          </span>
                          <span style={{ fontWeight: 700, fontSize: '0.70rem', color: 'var(--foreground)' }}>
                            {arg.name}
                          </span>
                          {arg.required && (
                            <span style={{ fontSize: '0.54rem', fontWeight: 700, color: '#ef4444' }}>
                              *Required
                            </span>
                          )}
                          {arg.isSensitive && (
                            <span title="Sensitive data masked in execution logs" style={{ color: '#f59e0b' }}>
                              <EyeOff size={10} />
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              fontSize: '0.56rem',
                              fontFamily: 'monospace',
                              padding: '1px 4px',
                              background: 'var(--card)',
                              border: '1px solid var(--border)',
                              borderRadius: 3,
                            }}
                          >
                            {arg.dataType}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteArgument(arg.id, arg.name)}
                            title="Remove argument"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--muted-foreground)',
                              cursor: 'pointer',
                              padding: 2,
                            }}
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>

                      <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)', lineHeight: 1.3 }}>
                        {arg.description}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.58rem' }}>
                        <span>
                          Classification: <strong style={{ color: 'var(--foreground)' }}>{arg.dataClassification}</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Nullable: <strong style={{ color: 'var(--foreground)' }}>{arg.nullable ? 'Yes' : 'No'}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 1.3 CANVAS VARIABLES (STATE STORAGE) */}
            {activeInterfaceTab === 'variables' && (
              <div data-testid="canvas-variables-section" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.72rem', color: 'var(--foreground)' }}>
                      Internal Canvas & Scope Variables
                    </div>
                    <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                      Stores execution state accessible across current canvas and nested scopes.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('architectiq:open_variables_manager'))
                    }}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 4,
                      background: 'var(--card)',
                      color: 'var(--foreground)',
                      border: '1px solid var(--border)',
                      cursor: 'pointer',
                      fontSize: '0.62rem',
                      fontWeight: 700,
                    }}
                  >
                    Manage Variables
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {workflowVariables.map((v: any) => (
                    <div
                      key={v.id || v.name}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 4,
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Variable size={11} style={{ color: 'var(--accent, #BA9731)' }} />
                        <span style={{ fontWeight: 700, fontSize: '0.68rem' }}>{v.name}</span>
                        <span
                          style={{
                            fontSize: '0.54rem',
                            padding: '1px 4px',
                            background: '#8b5cf618',
                            color: '#8b5cf6',
                            borderRadius: 3,
                          }}
                        >
                          {v.scope || 'FLOW'}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.58rem', fontFamily: 'monospace', color: 'var(--muted-foreground)' }}>
                        {v.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 1.4 CENTRALIZED ARTIFACT MAPPING MANAGER */}
            {activeInterfaceTab === 'artifact_mapping' && (
              <div data-testid="artifact-mapping-manager-section" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.74rem', color: 'var(--foreground)' }}>
                      Centralized Artifact Mapping Manager
                    </div>
                    <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                      Consolidated cross-Studio argument bindings for all invocation activities.
                    </div>
                  </div>
                  <span
                    data-testid="total-invocations-badge"
                    style={{
                      fontSize: '0.58rem',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                      color: 'var(--accent, #BA9731)',
                      border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
                    }}
                  >
                    {allMappings.length} Invocations
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {allMappings.map((record) => (
                    <div
                      key={record.invocationNodeId}
                      data-testid={`mapping-row-${record.invocationNodeId}`}
                      style={{
                        padding: 8,
                        borderRadius: 6,
                        background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            data-testid={`studio-badge-${record.targetStudio}`}
                            style={{
                              fontSize: '0.54rem',
                              fontWeight: 800,
                              padding: '1px 5px',
                              borderRadius: 3,
                              textTransform: 'uppercase',
                              background:
                                record.targetStudio === 'agent'
                                  ? '#8b5cf622'
                                  : record.targetStudio === 'document'
                                  ? '#3b82f622'
                                  : record.targetStudio === 'app'
                                  ? '#10b98122'
                                  : '#f59e0b22',
                              color:
                                record.targetStudio === 'agent'
                                  ? '#8b5cf6'
                                  : record.targetStudio === 'document'
                                  ? '#3b82f6'
                                  : record.targetStudio === 'app'
                                  ? '#10b981'
                                  : '#f59e0b',
                            }}
                          >
                            {record.targetStudio} Studio
                          </span>
                          <span style={{ fontWeight: 700, fontSize: '0.70rem', color: 'var(--foreground)' }}>
                            {record.invocationLabel}
                          </span>
                        </div>

                        <span
                          style={{
                            fontSize: '0.54rem',
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: 3,
                            background: record.validationStatus === 'VALID' ? '#10b98122' : '#f59e0b22',
                            color: record.validationStatus === 'VALID' ? '#10b981' : '#f59e0b',
                          }}
                        >
                          {record.validationStatus}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.60rem' }}>
                        <span style={{ color: 'var(--muted-foreground)' }}>
                          Scope: <strong>{record.scopePath}</strong>
                        </span>
                        <span style={{ color: 'var(--muted-foreground)' }}>
                          Target: <strong>{record.targetArtifactName} ({record.targetArtifactVersion})</strong>
                        </span>
                      </div>

                      {/* Mapping Metric Pills */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <span
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 700,
                              padding: '1px 5px',
                              background: '#3b82f618',
                              color: '#3b82f6',
                              borderRadius: 3,
                            }}
                          >
                            {record.inputMappings.length} IN Mapped
                          </span>
                          <span
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 700,
                              padding: '1px 5px',
                              background: '#10b98118',
                              color: '#10b981',
                              borderRadius: 3,
                            }}
                          >
                            {record.outputMappings.length} OUT Mapped
                          </span>
                          <span
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 700,
                              padding: '1px 5px',
                              background: 'var(--card)',
                              border: '1px solid var(--border)',
                              color: 'var(--muted-foreground)',
                              borderRadius: 3,
                            }}
                          >
                            Mode: {record.executionMode}
                          </span>
                        </div>

                        <button
                          type="button"
                          data-testid={`btn-inspect-mapping-${record.invocationNodeId}`}
                          onClick={() => setSelectedMappingRecord(record)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            padding: '2px 6px',
                            borderRadius: 3,
                            border: '1px solid var(--border)',
                            background: 'var(--card)',
                            color: 'var(--foreground)',
                            cursor: 'pointer',
                            fontSize: '0.60rem',
                            fontWeight: 600,
                          }}
                        >
                          <span>Review Mapping</span>
                          <ChevronRight size={10} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 1.5 DEPENDENCIES & VERSION COMPATIBILITY ASSESSMENT */}
            {activeInterfaceTab === 'dependencies' && (
              <div data-testid="canvas-dependencies-section" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.72rem', color: 'var(--foreground)' }}>
                      Dependency & Interface Rollout Manager
                    </div>
                    <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                      Tracks outbound called artifacts and inbound callers depending on this canvas.
                    </div>
                  </div>
                </div>

                {/* Compatibility Assessment Box */}
                <div
                  style={{
                    padding: 10,
                    borderRadius: 6,
                    background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))',
                    border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                      Document Extraction — Version Upgrade Impact
                    </span>
                    <span style={{ fontSize: '0.56rem', fontWeight: 700, color: 'var(--foreground)' }}>
                      v2.1.0 → v3.0.0
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, textAlign: 'center' }}>
                    <div style={{ padding: 6, borderRadius: 4, background: '#ef444415', border: '1px solid #ef444444' }}>
                      <div data-testid="compat-breaking-count" style={{ fontSize: '1rem', fontWeight: 800, color: '#ef4444' }}>
                        3
                      </div>
                      <div style={{ fontSize: '0.54rem', fontWeight: 600 }}>Breaking Changes</div>
                    </div>
                    <div style={{ padding: 6, borderRadius: 4, background: '#10b98115', border: '1px solid #10b98144' }}>
                      <div data-testid="compat-compatible-count" style={{ fontSize: '1rem', fontWeight: 800, color: '#10b981' }}>
                        7
                      </div>
                      <div style={{ fontSize: '0.54rem', fontWeight: 600 }}>Compatible</div>
                    </div>
                    <div style={{ padding: 6, borderRadius: 4, background: '#f59e0b15', border: '1px solid #f59e0b44' }}>
                      <div data-testid="compat-review-count" style={{ fontSize: '1rem', fontWeight: 800, color: '#f59e0b' }}>
                        2
                      </div>
                      <div style={{ fontSize: '0.54rem', fontWeight: 600 }}>Require Review</div>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)', lineHeight: 1.3 }}>
                    Controlled rollout active: 12 dependent workflows across Citibank Enterprise remain safely pinned to v2.1.0 until explicit migration approval.
                  </div>
                </div>

                {/* Inbound Consumers List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--foreground)' }}>
                    Inbound Calling Consumers
                  </div>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 4,
                      background: 'var(--muted)',
                      border: '1px dashed var(--border)',
                      fontSize: '0.62rem',
                      color: 'var(--muted-foreground)',
                      lineHeight: 1.4,
                    }}
                  >
                    No external callers registered for this canvas interface. When other workflows or studios invoke this canvas via cross-studio connectors, active caller contracts will be tracked here.
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* GROUP 2: CANVAS POLICIES */}
        {activeGroup === 'policies' && (
          <>
            {activePolicyTab === 'profiles' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: '0.66rem', fontWeight: 700 }}>Select Reusable Baseline:</div>
                {Object.entries(REUSABLE_CONFIGURATION_PROFILES).map(([key, prof]) => (
                  <div
                    key={key}
                    style={{
                      padding: 8,
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 700 }}>{prof.name}</span>
                      <button
                        type="button"
                        onClick={() => handleApplyProfile(key)}
                        style={{
                          padding: '2px 6px',
                          borderRadius: 3,
                          background: 'var(--accent, #BA9731)',
                          color: '#fff',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.60rem',
                        }}
                      >
                        Apply Profile
                      </button>
                    </div>
                    <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                      {prof.description}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {policyProperties.map((propDef) => {
                  const val = effectiveCanvasProps[propDef.key] ?? propDef.defaultValue
                  const enforced = L1_ORGANIZATION_MANDATORY_POLICIES[propDef.key]
                  const isEnforced = Boolean(enforced)

                  return (
                    <div
                      key={propDef.key}
                      data-testid={`canvas-prop-${propDef.key}`}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        padding: 8,
                        borderRadius: 6,
                        background: isEnforced
                          ? 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))'
                          : 'color-mix(in srgb, var(--foreground) 1.5%, var(--card))',
                        border: isEnforced
                          ? '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)'
                          : '1px solid var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <label
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            color: 'var(--foreground)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <span>{propDef.label}</span>
                          {isEnforced && (
                            <span
                              data-testid={`enforced-lock-${propDef.key}`}
                              title={`Mandatory Policy: ${enforced.enforcedBy}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 2,
                                padding: '1px 4px',
                                borderRadius: 3,
                                background: '#BA973122',
                                color: 'var(--accent, #BA9731)',
                                fontSize: '0.54rem',
                                fontWeight: 800,
                              }}
                            >
                              <Lock size={9} />
                              ENFORCED (L1)
                            </span>
                          )}
                        </label>
                        <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                          {propDef.key}
                        </span>
                      </div>

                      {propDef.type === 'boolean' ? (
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            cursor: isEnforced ? 'not-allowed' : 'pointer',
                            fontSize: '0.68rem',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            disabled={isEnforced}
                            onChange={(e) => handleUpdateProperty(propDef.key, e.target.checked)}
                          />
                          <span>{val ? 'Enabled' : 'Disabled'}</span>
                        </label>
                      ) : propDef.type === 'select' ? (
                        <select
                          value={String(val)}
                          disabled={isEnforced}
                          onChange={(e) => handleUpdateProperty(propDef.key, e.target.value)}
                          style={{
                            padding: '4px 6px',
                            borderRadius: 4,
                            border: '1px solid var(--border)',
                            background: isEnforced ? 'var(--muted, #f3f4f6)' : 'var(--card)',
                            color: 'var(--foreground)',
                            fontSize: '0.68rem',
                          }}
                        >
                          {(propDef.options || []).map((opt) => (
                            <option key={String(opt.value)} value={String(opt.value)}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={propDef.type === 'number' ? 'number' : 'text'}
                          value={String(val ?? '')}
                          disabled={isEnforced}
                          onChange={(e) =>
                            handleUpdateProperty(
                              propDef.key,
                              propDef.type === 'number' ? Number(e.target.value) : e.target.value
                            )
                          }
                          style={{
                            padding: '4px 6px',
                            borderRadius: 4,
                            border: '1px solid var(--border)',
                            background: isEnforced ? 'var(--muted, #f3f4f6)' : 'var(--card)',
                            color: 'var(--foreground)',
                            fontSize: '0.68rem',
                            width: propDef.type === 'number' ? 120 : '100%',
                          }}
                        />
                      )}

                      {propDef.constraintBounds && (
                        (() => {
                          const b = propDef.constraintBounds
                          const numVal = Number(val)
                          const isViolated =
                            (b.min !== undefined && numVal < b.min) || (b.max !== undefined && numVal > b.max)
                          if (!isViolated) return null
                          const limitTarget =
                            b.max !== undefined && numVal > b.max
                              ? b.max
                              : b.min !== undefined && numVal < b.min
                              ? b.min
                              : undefined
                          return (
                            <div
                              data-testid={`constraint-alert-${propDef.key}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '4px 8px',
                                borderRadius: 4,
                                background: '#f43f5e15',
                                border: '1px solid #f43f5e55',
                                color: '#f43f5e',
                                fontSize: '0.62rem',
                                marginTop: 2,
                              }}
                            >
                              <span>
                                Permitted range: [{b.min ?? 0} &ndash; {b.max ?? 'Inf'}]. Enforced by Governance Policy.
                              </span>
                              {limitTarget !== undefined && (
                                <button
                                  type="button"
                                  data-testid={`btn-correct-constraint-${propDef.key}`}
                                  onClick={() => handleUpdateProperty(propDef.key, limitTarget)}
                                  style={{
                                    padding: '2px 6px',
                                    borderRadius: 3,
                                    background: '#f43f5e',
                                    color: '#ffffff',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontWeight: 700,
                                    fontSize: '0.58rem',
                                  }}
                                >
                                  Apply Limit ({limitTarget})
                                </button>
                              )}
                            </div>
                          )
                        })()
                      )}

                      <div style={{ fontSize: '0.60rem', color: 'var(--muted-foreground)' }}>
                        {propDef.description}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {/* GROUP 3: CANVAS DESIGNER PREFERENCES */}
        {activeGroup === 'designer' && (
          <div data-testid="canvas-designer-preferences" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.values(MASTER_PROPERTY_CATALOGUE)
              .filter((p) => p.category === 'designer')
              .map((propDef) => {
                const val = effectiveCanvasProps[propDef.key] ?? propDef.defaultValue
                return (
                  <div
                    key={propDef.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 6,
                      borderRadius: 4,
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.66rem', fontWeight: 700 }}>{propDef.label}</div>
                      <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>{propDef.description}</div>
                    </div>
                    {propDef.type === 'boolean' ? (
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) => handleUpdateProperty(propDef.key, e.target.checked)}
                      />
                    ) : (
                      <input
                        type="number"
                        value={Number(val)}
                        onChange={(e) => handleUpdateProperty(propDef.key, Number(e.target.value))}
                        style={{ width: 60, padding: '2px 4px', fontSize: '0.64rem' }}
                      />
                    )}
                  </div>
                )
              })}
          </div>
        )}
      </div>

      {/* DETAILED MAPPING INSPECTOR MODAL */}
      {selectedMappingRecord && (
        <div
          data-testid="mapping-detail-inspector-modal"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--card)',
            zIndex: 70,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid var(--border)',
              background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <ArrowRightLeft size={14} style={{ color: 'var(--accent, #BA9731)' }} />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.74rem', color: 'var(--foreground)' }}>
                  Artifact Mapping — {selectedMappingRecord.invocationLabel}
                </div>
                <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                  Target: {selectedMappingRecord.targetArtifactName} ({selectedMappingRecord.targetArtifactVersion})
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-close-mapping-detail"
              onClick={() => setSelectedMappingRecord(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted-foreground)',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.70rem',
              }}
            >
              ✕
            </button>
          </div>

          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12, flex: 1, overflowY: 'auto' }}>
            {/* Input Arguments Table */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                Input Argument Bindings ({selectedMappingRecord.inputMappings.length})
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.64rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)', textAlign: 'left' }}>
                    <th style={{ padding: '4px 6px' }}>Target Argument</th>
                    <th style={{ padding: '4px 6px' }}>Type</th>
                    <th style={{ padding: '4px 6px' }}>Source Type</th>
                    <th style={{ padding: '4px 6px' }}>Bound Source Value</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedMappingRecord.inputMappings.map((inp) => (
                    <tr key={inp.targetArgumentName} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '5px 6px', fontWeight: 600 }}>{inp.targetArgumentName}</td>
                      <td style={{ padding: '5px 6px', fontFamily: 'monospace' }}>{inp.targetDataType}</td>
                      <td style={{ padding: '5px 6px' }}>{inp.sourceType}</td>
                      <td style={{ padding: '5px 6px', fontWeight: 700, color: 'var(--accent, #BA9731)' }}>
                        <code>{inp.sourceValue}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Output Arguments Table */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--foreground)' }}>
                Output Argument Bindings ({selectedMappingRecord.outputMappings.length})
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.64rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)', textAlign: 'left' }}>
                    <th style={{ padding: '4px 6px' }}>Target Output</th>
                    <th style={{ padding: '4px 6px' }}>Type</th>
                    <th style={{ padding: '4px 6px' }}>Local Variable Destination</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedMappingRecord.outputMappings.map((out) => (
                    <tr key={out.targetOutputName} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '5px 6px', fontWeight: 600 }}>{out.targetOutputName}</td>
                      <td style={{ padding: '5px 6px', fontFamily: 'monospace' }}>{out.targetDataType}</td>
                      <td style={{ padding: '5px 6px', fontWeight: 700, color: '#10b981' }}>
                        <code>{out.localVariable}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE IMPACT ANALYSIS MODAL */}
      {isImpactModalOpen && impactReport && (
        <div
          data-testid="policy-impact-analysis-modal"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--card)',
            zIndex: 60,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid var(--border)',
              background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={14} style={{ color: 'var(--accent, #BA9731)' }} />
              <span style={{ fontWeight: 800, fontSize: '0.74rem', color: 'var(--foreground)' }}>
                Policy Change Impact Analysis
              </span>
            </div>
            <button
              type="button"
              data-testid="btn-close-impact-modal"
              onClick={() => setIsImpactModalOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted-foreground)',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.70rem',
              }}
            >
              ✕
            </button>
          </div>

          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <div style={{ padding: 8, borderRadius: 6, background: '#10b98115', border: '1px solid #10b98144', textAlign: 'center' }}>
                <div data-testid="metric-affected-count" style={{ fontSize: '1.1rem', fontWeight: 800, color: '#10b981' }}>
                  {impactReport.affectedActivitiesCount}
                </div>
                <div style={{ fontSize: '0.58rem', fontWeight: 600 }}>Inheriting Activities</div>
              </div>
              <div style={{ padding: 8, borderRadius: 6, background: '#f59e0b15', border: '1px solid #f59e0b44', textAlign: 'center' }}>
                <div data-testid="metric-overrides-count" style={{ fontSize: '1.1rem', fontWeight: 800, color: '#f59e0b' }}>
                  {impactReport.retainedOverridesCount}
                </div>
                <div style={{ fontSize: '0.58rem', fontWeight: 600 }}>Retained Overrides</div>
              </div>
              <div style={{ padding: 8, borderRadius: 6, background: 'var(--muted, #f3f4f6)', border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{impactReport.notApplicableCount}</div>
                <div style={{ fontSize: '0.58rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>Not Applicable</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isMatrixModalOpen && (
        <EffectiveConfigurationModal
          activityLabel={canvasTitle}
          activityId="main-canvas"
          effectiveResult={resolveEffectiveConfiguration({
            canvasProperties: effectiveCanvasProps,
            allNodes,
          })}
          onClose={() => setIsMatrixModalOpen(false)}
        />
      )}
    </div>
  )
}

/**
 * Universal Inheritance Status Pill Component
 */
export interface InheritanceStatusPillProps {
  propertyKey: string
  label?: string
  state: PropertyInheritanceState
  classification?: string
  sourceName?: string
  isEnforced?: boolean
  enforcedReason?: string
  constraintBounds?: { min?: number; max?: number; allowedOptions?: any[] }
  isConstraintViolated?: boolean
  constraintViolationMessage?: string
  onToggleOverride?: (newOverrideState: boolean) => void
  onResetToInherited?: () => void
}

export const InheritanceStatusPill: React.FC<InheritanceStatusPillProps> = ({
  propertyKey,
  state,
  classification,
  sourceName = 'Main Canvas',
  isEnforced = false,
  enforcedReason,
  constraintBounds,
  isConstraintViolated,
  constraintViolationMessage,
  onToggleOverride,
  onResetToInherited,
}) => {
  if (isEnforced || state === 'ENFORCED' || state === 'MANDATORY' || classification === 'MANDATORY') {
    return (
      <span
        data-testid={`inheritance-pill-${propertyKey}-enforced`}
        title={`Mandatory Policy: ${enforcedReason || 'Enforced by Organization Governance (L1). Descendant overrides are rejected.'}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          padding: '1px 5px',
          borderRadius: 3,
          background: '#ef444422',
          border: '1px solid #ef444466',
          color: '#ef4444',
          fontSize: '0.54rem',
          fontWeight: 800,
          cursor: 'help',
        }}
      >
        <Lock size={9} />
        <span>MANDATORY</span>
      </span>
    )
  }

  if (isConstraintViolated) {
    return (
      <span
        data-testid={`inheritance-pill-${propertyKey}-violation`}
        title={`Constraint Violation: ${constraintViolationMessage || 'Value violates permitted governance boundaries.'}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          padding: '1px 5px',
          borderRadius: 3,
          background: '#f43f5e22',
          border: '1px solid #f43f5e',
          color: '#f43f5e',
          fontSize: '0.54rem',
          fontWeight: 800,
          cursor: 'help',
        }}
      >
        <RotateCcw size={8} />
        <span>VIOLATION</span>
      </span>
    )
  }

  if (state === 'OVERRIDE') {
    const boundLabel = constraintBounds?.max !== undefined ? ` [≤${constraintBounds.max}]` : ''
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <button
          type="button"
          data-testid={`inheritance-pill-${propertyKey}-override`}
          onClick={() => onResetToInherited?.()}
          title={`Local override active${boundLabel}. Click to reset to inherited canvas default.`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: '1px 5px',
            borderRadius: 3,
            background: '#f59e0b22',
            border: '1px solid #f59e0b66',
            color: '#f59e0b',
            fontSize: '0.54rem',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={8} />
          <span>OVERRIDE{boundLabel} (Reset)</span>
        </button>
      </div>
    )
  }

  if (state === 'NOT_APPLICABLE' || classification === 'NOT_APPLICABLE') {
    return (
      <span
        data-testid={`inheritance-pill-${propertyKey}-na`}
        title="Excluded based on activity capabilities."
        style={{
          fontSize: '0.54rem',
          color: 'var(--muted-foreground)',
          opacity: 0.6,
        }}
      >
        N/A
      </span>
    )
  }

  // Default / Constrained: INHERIT
  const constrainedTag = classification === 'CONSTRAINED' && constraintBounds?.max !== undefined ? ` [0-${constraintBounds.max}]` : ''
  return (
    <button
      type="button"
      data-testid={`inheritance-pill-${propertyKey}-inherit`}
      onClick={() => onToggleOverride?.(true)}
      title={`Inherited from ${sourceName}${constrainedTag}. Click to override locally within governance boundaries.`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        padding: '1px 5px',
        borderRadius: 3,
        background: classification === 'CONSTRAINED' ? '#8b5cf618' : '#3b82f618',
        border: classification === 'CONSTRAINED' ? '1px solid #8b5cf644' : '1px solid #3b82f644',
        color: classification === 'CONSTRAINED' ? '#8b5cf6' : '#3b82f6',
        fontSize: '0.54rem',
        fontWeight: 700,
        cursor: 'pointer',
      }}
    >
      <span>{classification === 'CONSTRAINED' ? `Constrained (${sourceName})${constrainedTag}` : `Inherited (${sourceName})`}</span>
    </button>
  )
}

/**
 * Scope Execution vs Child Defaults Component
 */
export interface ScopeExecutionVsChildDefaultsProps {
  scopeId: string
  scopeLabel: string
  scopeConfig: Record<string, any>
  onUpdateScopeConfig: (updatedConfig: Record<string, any>) => void
}

export const ScopeExecutionVsChildDefaultsSection: React.FC<ScopeExecutionVsChildDefaultsProps> = ({
  scopeLabel,
  scopeConfig,
  onUpdateScopeConfig,
}) => {
  const [activeScopeTab, setActiveScopeTab] = useState<'container' | 'child_defaults'>('container')

  const containerRetry = scopeConfig.retry_count ?? 0
  const childDefaultRetry = scopeConfig.childActivityDefaults?.max_retry_attempts ?? 2
  const sharedRetryBudget = scopeConfig.shared_retry_budget ?? 10

  return (
    <div
      data-testid="scope-execution-vs-child-defaults"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: 8,
        borderRadius: 6,
        background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))',
        border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
        marginBottom: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
          Scope Configuration Standard
        </span>
        <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
          Anti-Amplification Guard Active
        </span>
      </div>

      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: 4 }}>
        <button
          type="button"
          data-testid="tab-scope-container-exec"
          onClick={() => setActiveScopeTab('container')}
          style={{
            padding: '4px 8px',
            fontSize: '0.62rem',
            fontWeight: activeScopeTab === 'container' ? 800 : 600,
            color: activeScopeTab === 'container' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
            border: 'none',
            borderBottom: activeScopeTab === 'container' ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          Scope Container Execution
        </button>

        <button
          type="button"
          data-testid="tab-scope-child-defaults"
          onClick={() => setActiveScopeTab('child_defaults')}
          style={{
            padding: '4px 8px',
            fontSize: '0.62rem',
            fontWeight: activeScopeTab === 'child_defaults' ? 800 : 600,
            color: activeScopeTab === 'child_defaults' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
            border: 'none',
            borderBottom: activeScopeTab === 'child_defaults' ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          Child Activity Defaults
        </button>
      </div>

      {activeScopeTab === 'container' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: '0.60rem', color: 'var(--muted-foreground)' }}>
            Configures how the <strong>{scopeLabel}</strong> container itself executes as a single transactional unit.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ fontSize: '0.64rem', fontWeight: 600 }}>Container Max Retries:</label>
            <input
              type="number"
              data-testid="input-scope-container-retry"
              min="0"
              max="5"
              value={containerRetry}
              onChange={(e) =>
                onUpdateScopeConfig({
                  ...scopeConfig,
                  retry_count: Number(e.target.value),
                })
              }
              style={{
                width: 60,
                padding: '2px 4px',
                borderRadius: 4,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                fontSize: '0.68rem',
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ fontSize: '0.64rem', fontWeight: 600 }}>Shared Scope Retry Budget:</label>
            <input
              type="number"
              data-testid="input-scope-retry-budget"
              min="1"
              max="50"
              value={sharedRetryBudget}
              onChange={(e) =>
                onUpdateScopeConfig({
                  ...scopeConfig,
                  shared_retry_budget: Number(e.target.value),
                })
              }
              style={{
                width: 60,
                padding: '2px 4px',
                borderRadius: 4,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                fontSize: '0.68rem',
              }}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: '0.60rem', color: 'var(--muted-foreground)' }}>
            Default values inherited by activities placed <em>inside</em> this scope.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ fontSize: '0.64rem', fontWeight: 600 }}>Child Activity Retry Default:</label>
            <input
              type="number"
              data-testid="input-child-default-retry"
              min="0"
              max="5"
              value={childDefaultRetry}
              onChange={(e) =>
                onUpdateScopeConfig({
                  ...scopeConfig,
                  childActivityDefaults: {
                    ...(scopeConfig.childActivityDefaults || {}),
                    max_retry_attempts: Number(e.target.value),
                  },
                })
              }
              style={{
                width: 60,
                padding: '2px 4px',
                borderRadius: 4,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                fontSize: '0.68rem',
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Effective Configuration Modal
 */
export interface EffectiveConfigurationModalProps {
  activityLabel: string
  activityId: string
  effectiveResult: EffectiveConfigurationResult
  onClose: () => void
}

export const EffectiveConfigurationModal: React.FC<EffectiveConfigurationModalProps> = ({
  activityLabel,
  activityId,
  effectiveResult,
  onClose,
}) => {
  const filterState = 'ALL'

  const filteredProperties = Object.values(effectiveResult.properties).filter((prop) => {
    if (filterState === 'ALL') return true
    return prop.state === filterState
  })

  return (
    <div
      data-testid="effective-policy-matrix-modal"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 820,
          maxHeight: '88vh',
          background: 'var(--card)',
          borderRadius: 8,
          border: '1px solid var(--border)',
          boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: 'var(--font-main)',
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={16} style={{ color: 'var(--accent, #BA9731)' }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--foreground)' }}>
                Effective Policy & Inheritance Matrix (L1–L8)
              </div>
              <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                Target: {activityLabel} ({activityId})
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="btn-close-effective-matrix"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              fontSize: '0.8rem',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.66rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted-foreground)' }}>
                <th style={{ padding: '6px 8px' }}>Property</th>
                <th style={{ padding: '6px 8px' }}>Category</th>
                <th style={{ padding: '6px 8px' }}>Effective Value</th>
                <th style={{ padding: '6px 8px' }}>Inheritance State</th>
                <th style={{ padding: '6px 8px' }}>Source Level</th>
              </tr>
            </thead>
            <tbody>
              {filteredProperties.map((prop) => (
                <tr key={prop.key} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '6px 8px', fontWeight: 700 }}>{prop.label}</td>
                  <td style={{ padding: '6px 8px', textTransform: 'capitalize' }}>{prop.category}</td>
                  <td style={{ padding: '6px 8px', fontWeight: 600 }}>
                    <code>{typeof prop.value === 'object' ? JSON.stringify(prop.value) : String(prop.value)}</code>
                  </td>
                  <td style={{ padding: '6px 8px' }}>
                    <span
                      style={{
                        padding: '1px 5px',
                        borderRadius: 3,
                        fontSize: '0.58rem',
                        fontWeight: 800,
                        background:
                          prop.state === 'ENFORCED'
                            ? '#BA973122'
                            : prop.state === 'OVERRIDE'
                            ? '#f59e0b22'
                            : '#3b82f618',
                        color:
                          prop.state === 'ENFORCED'
                            ? 'var(--accent, #BA9731)'
                            : prop.state === 'OVERRIDE'
                            ? '#f59e0b'
                            : '#3b82f6',
                      }}
                    >
                      {prop.state}
                    </span>
                  </td>
                  <td style={{ padding: '6px 8px' }}>{prop.level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
