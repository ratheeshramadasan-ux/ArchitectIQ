import re

file_path = "apps/web-studio/src/ManageFoldersStudio.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    code = f.read()

# 1. Update folderSettingsModal state type & default
old_modal_type = """  const [folderSettingsModal, setFolderSettingsModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
    activeTab: 'general' | 'environment' | 'inheritance' | 'operations' | 'observability' | 'access' | 'lifecycle'
    loading: boolean
    saving: boolean
    error: string | null
    hasChanges: boolean
    rawSettings: any | null
    effectiveSettings: any | null
    impactData: any | null
    formData: any
  }>({
    isOpen: false,
    folder: null,
    activeTab: 'general',
    loading: false,
    saving: false,
    error: null,
    hasChanges: false,
    rawSettings: null,
    effectiveSettings: null,
    impactData: null,
    formData: null
  })"""

new_modal_type = """  const [folderSettingsModal, setFolderSettingsModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
    activeTab: 'general' | 'environment' | 'inheritance' | 'operations' | 'observability' | 'access' | 'lifecycle'
    loading: boolean
    saving: boolean
    error: string | null
    hasChanges: boolean
    rawSettings: any | null
    effectiveSettings: any | null
    impactData: any | null
    formData: any
    archiveHierarchy?: any | null
    selectedArchiveLevel?: 'FOLDER' | 'ENVIRONMENT' | 'TENANT' | 'ORGANIZATION'
    isSavingArchivePolicy?: boolean
  }>({
    isOpen: false,
    folder: null,
    activeTab: 'general',
    loading: false,
    saving: false,
    error: null,
    hasChanges: false,
    rawSettings: null,
    effectiveSettings: null,
    impactData: null,
    formData: null,
    archiveHierarchy: null,
    selectedArchiveLevel: 'FOLDER',
    isSavingArchivePolicy: false
  })"""

assert old_modal_type in code, "old_modal_type not found"
code = code.replace(old_modal_type, new_modal_type)

# 2. Update handleOpenFolderSettings
old_open = """    try {
      const [rawRes, effRes, impRes] = await Promise.all([
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/settings`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/settings/effective?environment_name=${activeEnv}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/impact`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      const raw = rawRes.ok ? await rawRes.json() : null
      const eff = effRes.ok ? await effRes.json() : null
      const imp = impRes.ok ? await impRes.json() : null

      setFolderSettingsModal(prev => ({
        ...prev,
        loading: false,
        rawSettings: raw,
        effectiveSettings: eff,
        impactData: imp,
        formData: raw ? JSON.parse(JSON.stringify(raw)) : null
      }))"""

new_open = """    try {
      const [rawRes, effRes, impRes, archRes] = await Promise.all([
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/settings`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/settings/effective?environment_name=${activeEnv}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/impact`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/archive-policies?folder_id=${folder.id}&environment_name=${activeEnv}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      const raw = rawRes.ok ? await rawRes.json() : null
      const eff = effRes.ok ? await effRes.json() : null
      const imp = impRes.ok ? await impRes.json() : null
      const arch = archRes.ok ? await archRes.json() : null

      setFolderSettingsModal(prev => ({
        ...prev,
        loading: false,
        rawSettings: raw,
        effectiveSettings: eff,
        impactData: imp,
        archiveHierarchy: arch,
        selectedArchiveLevel: 'FOLDER',
        formData: raw ? JSON.parse(JSON.stringify(raw)) : null
      }))"""

assert old_open in code, "old_open not found"
code = code.replace(old_open, new_open)

# 3. Add archive helper functions right after handleResetOverride
old_helpers_target = """      showToast(`Reset ${keyPath} to inherited parent value`, 'info')
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }"""

archive_helpers = """      showToast(`Reset ${keyPath} to inherited parent value`, 'info')
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }

  // --- V4.5 Telemetry Archive & Retention Helpers (30 - 90 - 120 Days across 4 Levels) ---
  const getActiveArchiveDays = (cat: 'logs' | 'traces' | 'errors'): number => {
    const level = folderSettingsModal.selectedArchiveLevel || 'FOLDER'
    const key = `archive_${cat}_days`
    if (level === 'FOLDER') {
      const configured = folderSettingsModal.formData?.observability?.[key]
      if (configured !== undefined && configured !== null) return configured
      const eff = folderSettingsModal.effectiveSettings?.settings?.[key]?.effective_value
      if (eff !== undefined && eff !== null) return Number(eff)
      return cat === 'errors' ? 90 : 30
    } else if (level === 'ENVIRONMENT') {
      const envData = folderSettingsModal.archiveHierarchy?.environments?.[activeEnv]
      return envData?.[key] ?? (cat === 'errors' ? 90 : 30)
    } else if (level === 'TENANT') {
      const tData = folderSettingsModal.archiveHierarchy?.tenant
      return tData?.[key] ?? (cat === 'errors' ? 90 : 30)
    } else {
      const oData = folderSettingsModal.archiveHierarchy?.organization
      return oData?.[key] ?? (cat === 'errors' ? 90 : 30)
    }
  }

  const handleSetArchiveDays = (cat: 'logs' | 'traces' | 'errors', days: number) => {
    const level = folderSettingsModal.selectedArchiveLevel || 'FOLDER'
    const key = `archive_${cat}_days`

    if (level === 'FOLDER') {
      setFolderSettingsModal(prev => ({
        ...prev,
        hasChanges: true,
        formData: {
          ...prev.formData,
          observability: {
            ...prev.formData?.observability,
            [key]: days,
            ...(cat === 'logs' ? { log_retention_days: days } : {}),
            ...(cat === 'traces' ? { trace_retention_days: days } : {})
          }
        }
      }))
    } else if (level === 'ENVIRONMENT') {
      setFolderSettingsModal(prev => {
        const curHierarchy = prev.archiveHierarchy ? { ...prev.archiveHierarchy } : {}
        const curEnvs = curHierarchy.environments ? { ...curHierarchy.environments } : {}
        const targetEnv = curEnvs[activeEnv] ? { ...curEnvs[activeEnv] } : { environment: activeEnv }
        targetEnv[key] = days
        curEnvs[activeEnv] = targetEnv
        curHierarchy.environments = curEnvs
        return { ...prev, archiveHierarchy: curHierarchy, hasChanges: true }
      })
    } else if (level === 'TENANT') {
      setFolderSettingsModal(prev => {
        const curHierarchy = prev.archiveHierarchy ? { ...prev.archiveHierarchy } : {}
        const curTenant = curHierarchy.tenant ? { ...curHierarchy.tenant } : {}
        curTenant[key] = days
        curHierarchy.tenant = curTenant
        return { ...prev, archiveHierarchy: curHierarchy, hasChanges: true }
      })
    } else if (level === 'ORGANIZATION') {
      setFolderSettingsModal(prev => {
        const curHierarchy = prev.archiveHierarchy ? { ...prev.archiveHierarchy } : {}
        const curOrg = curHierarchy.organization ? { ...curHierarchy.organization } : {}
        curOrg[key] = days
        curHierarchy.organization = curOrg
        return { ...prev, archiveHierarchy: curHierarchy, hasChanges: true }
      })
    }
  }

  const handleApplyArchivePreset = (days: number) => {
    handleSetArchiveDays('logs', days)
    handleSetArchiveDays('traces', days)
    handleSetArchiveDays('errors', days)
    showToast(`Set all telemetry archive policies to ${days} days for ${folderSettingsModal.selectedArchiveLevel || 'Folder'}`, 'info')
  }

  const getArchiveSourceText = (cat: 'logs' | 'traces' | 'errors'): string => {
    const key = `archive_${cat}_days`
    const level = folderSettingsModal.selectedArchiveLevel || 'FOLDER'
    if (level === 'FOLDER') {
      const configured = folderSettingsModal.formData?.observability?.[key]
      if (configured !== undefined && configured !== null) {
        return `Folder Override (${configured}d)`
      }
      const item = folderSettingsModal.effectiveSettings?.settings?.[key]
      if (item) {
        return item.is_inherited ? `Inherited (${item.source_folder_name || 'Scope'})` : `Overridden (${item.effective_value}d)`
      }
      return 'Inherited (Default)'
    } else if (level === 'ENVIRONMENT') {
      const envData = folderSettingsModal.archiveHierarchy?.environments?.[activeEnv]
      return envData?.is_inherited ? `Inherited from Tenant` : `Environment Override (${activeEnv})`
    } else if (level === 'TENANT') {
      const tData = folderSettingsModal.archiveHierarchy?.tenant
      return tData?.is_inherited_from_org ? `Inherited from Organization` : `Tenant Custom Policy`
    } else {
      return `Global Organization Baseline (Citibank Global)`
    }
  }

  const isArchiveOverridden = (cat: 'logs' | 'traces' | 'errors'): boolean => {
    const key = `archive_${cat}_days`
    return folderSettingsModal.formData?.observability?.[key] !== undefined
  }

  const handleResetArchiveOverride = (cat: 'logs' | 'traces' | 'errors') => {
    const key = `archive_${cat}_days`
    setFolderSettingsModal(prev => {
      const curObs = { ...(prev.formData?.observability || {}) }
      delete curObs[key]
      return {
        ...prev,
        hasChanges: true,
        formData: {
          ...prev.formData,
          observability: curObs
        }
      }
    })
    showToast(`Reset ${cat} archive setting to inherited`, 'info')
  }

  const handleSaveArchiveLevelPolicy = async (level: 'ORGANIZATION' | 'TENANT' | 'ENVIRONMENT' | 'FOLDER') => {
    if (!folderSettingsModal.folder) return
    const curLevel = level
    let payloadDays = { logs: 30, traces: 30, errors: 90 }

    if (curLevel === 'FOLDER') {
      const obs = folderSettingsModal.formData?.observability || {}
      payloadDays = {
        logs: obs.archive_logs_days || 30,
        traces: obs.archive_traces_days || 30,
        errors: obs.archive_errors_days || 90
      }
    } else if (curLevel === 'ENVIRONMENT') {
      const envData = folderSettingsModal.archiveHierarchy?.environments?.[activeEnv] || {}
      payloadDays = {
        logs: envData.archive_logs_days || 30,
        traces: envData.archive_traces_days || 30,
        errors: envData.archive_errors_days || 90
      }
    } else if (curLevel === 'TENANT') {
      const tData = folderSettingsModal.archiveHierarchy?.tenant || {}
      payloadDays = {
        logs: tData.archive_logs_days || 30,
        traces: tData.archive_traces_days || 30,
        errors: tData.archive_errors_days || 90
      }
    } else {
      const oData = folderSettingsModal.archiveHierarchy?.organization || {}
      payloadDays = {
        logs: oData.archive_logs_days || 30,
        traces: oData.archive_traces_days || 30,
        errors: oData.archive_errors_days || 90
      }
    }

    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/archive-policies`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          level: curLevel,
          environment_name: activeEnv,
          folder_id: folderSettingsModal.folder.id,
          archive_logs_days: payloadDays.logs,
          archive_traces_days: payloadDays.traces,
          archive_errors_days: payloadDays.errors,
          archive_tier: folderSettingsModal.formData?.observability?.archive_tier || 'COLD_STORAGE',
          legal_hold: folderSettingsModal.formData?.observability?.archive_legal_hold || false
        })
      })

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}))
        throw new Error(errJson.detail || 'Failed to update archive policy')
      }

      const updatedHierarchy = await res.json()
      const effRes = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folderSettingsModal.folder.id}/settings/effective?environment_name=${activeEnv}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const effData = effRes.ok ? await effRes.json() : null

      setFolderSettingsModal(prev => ({
        ...prev,
        archiveHierarchy: updatedHierarchy,
        effectiveSettings: effData || prev.effectiveSettings
      }))

      showToast(`Archive policy updated successfully at ${curLevel} level`, 'success')
      loadAuditLogs()
    } catch (err: any) {
      showToast(err.message || 'Failed to save archive policy', 'error')
    }
  }"""

assert old_helpers_target in code, "old_helpers_target not found"
code = code.replace(old_helpers_target, archive_helpers)

# 4. Replace Tab 5 (Observability) with enhanced UI
old_tab5 = """                    {/* TAB 5: OBSERVABILITY */}
                    {folderSettingsModal.activeTab === 'observability' && (
                      <div className="v44-settings-section" data-testid="settings-section-observability">
                        <h4>Observability & Diagnostic Retention</h4>
                        <p className="v44-section-desc">Log level, metrics retention, trace sampling rates, and diagnostic alert thresholds.</p>

                        <div className="v44-form-grid">
                          <div>
                            <label>Minimum Log Level</label>
                            <select
                              value={folderSettingsModal.formData.observability?.minimum_log_level || 'INFO'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, minimum_log_level: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="select-min-log-level"
                            >
                              <option value="DEBUG">DEBUG</option>
                              <option value="INFO">INFO</option>
                              <option value="WARN">WARN</option>
                              <option value="ERROR">ERROR</option>
                            </select>
                          </div>

                          <div>
                            <label>Trace Sampling Rate (0.01 - 1.0)</label>
                            <input
                              type="number"
                              step="0.05"
                              min={0.01}
                              max={1.0}
                              value={folderSettingsModal.formData.observability?.trace_sampling_rate ?? 1.0}
                              onChange={e => {
                                const val = parseFloat(e.target.value) || 1.0
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, trace_sampling_rate: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Metrics Retention (Days)</label>
                            <input
                              type="number"
                              min={7}
                              max={365}
                              value={folderSettingsModal.formData.observability?.metrics_retention_days ?? 90}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 90
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, metrics_retention_days: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Log Retention (Days)</label>
                            <input
                              type="number"
                              min={7}
                              max={365}
                              value={folderSettingsModal.formData.observability?.log_retention_days ?? 30}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 30
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, log_retention_days: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Health Warning Threshold (%)</label>
                            <input
                              type="number"
                              min={50}
                              max={95}
                              value={folderSettingsModal.formData.observability?.health_warning_threshold ?? 80}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 80
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, health_warning_threshold: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="input-health-warning"
                            />
                          </div>

                          <div>
                            <label>Health Critical Threshold (%)</label>
                            <input
                              type="number"
                              min={10}
                              max={80}
                              value={folderSettingsModal.formData.observability?.health_critical_threshold ?? 50}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 50
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, health_critical_threshold: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="input-health-critical"
                            />
                          </div>
                        </div>
                      </div>
                    )}"""

new_tab5 = """                    {/* TAB 5: OBSERVABILITY & TELEMETRY ARCHIVE */}
                    {folderSettingsModal.activeTab === 'observability' && (
                      <div className="v44-settings-section" data-testid="settings-section-observability">
                        <h4>Observability & Telemetry Archive</h4>
                        <p className="v44-section-desc">
                          Manage cold archive tiering (30 - 90 - 120 days) for logs, traces, and errors across Organization, Tenant, Environment, and Folder levels.
                        </p>

                        {/* ENTERPRISE ARCHIVE MANAGEMENT CONTAINER */}
                        <div className="v44-archive-container">
                          {/* Scope Switcher Bar */}
                          <div className="v44-archive-header-row">
                            <div className="v44-archive-title-wrap">
                              <Archive size={15} color="var(--primary)" />
                              <h5>Telemetry Archive Policies (30 - 90 - 120 Days)</h5>
                            </div>
                            <div className="v44-archive-scope-bar" data-testid="archive-scope-switcher">
                              <button
                                type="button"
                                className={`v44-archive-scope-btn ${(folderSettingsModal.selectedArchiveLevel || 'FOLDER') === 'FOLDER' ? 'active' : ''}`}
                                onClick={() => setFolderSettingsModal(prev => ({ ...prev, selectedArchiveLevel: 'FOLDER' }))}
                                title="Manage for current folder"
                                data-testid="archive-scope-folder"
                              >
                                <FolderClosed size={11} />
                                <span>Folder Level</span>
                              </button>
                              <button
                                type="button"
                                className={`v44-archive-scope-btn ${folderSettingsModal.selectedArchiveLevel === 'ENVIRONMENT' ? 'active' : ''}`}
                                onClick={() => setFolderSettingsModal(prev => ({ ...prev, selectedArchiveLevel: 'ENVIRONMENT' }))}
                                title={`Manage default for environment: ${activeEnv}`}
                                data-testid="archive-scope-env"
                              >
                                <Server size={11} />
                                <span>Env: {activeEnv}</span>
                              </button>
                              <button
                                type="button"
                                className={`v44-archive-scope-btn ${folderSettingsModal.selectedArchiveLevel === 'TENANT' ? 'active' : ''}`}
                                onClick={() => setFolderSettingsModal(prev => ({ ...prev, selectedArchiveLevel: 'TENANT' }))}
                                title={`Manage default for tenant: ${activeTenant}`}
                                data-testid="archive-scope-tenant"
                              >
                                <Layers size={11} />
                                <span>Tenant: {activeTenant}</span>
                              </button>
                              <button
                                type="button"
                                className={`v44-archive-scope-btn ${folderSettingsModal.selectedArchiveLevel === 'ORGANIZATION' ? 'active' : ''}`}
                                onClick={() => setFolderSettingsModal(prev => ({ ...prev, selectedArchiveLevel: 'ORGANIZATION' }))}
                                title="Manage default for Organization: Citibank Global"
                                data-testid="archive-scope-org"
                              >
                                <Shield size={11} />
                                <span>Organization</span>
                              </button>
                            </div>
                          </div>

                          {/* Quick Preset Bar */}
                          <div className="v44-archive-quick-bar">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Sparkles size={12} color="var(--primary)" />
                              <span>
                                {folderSettingsModal.selectedArchiveLevel === 'FOLDER' || !folderSettingsModal.selectedArchiveLevel
                                  ? `Quick Preset for Folder (${folderSettingsModal.folder?.name}):`
                                  : `Quick Preset for ${folderSettingsModal.selectedArchiveLevel}:`}
                              </span>
                            </div>
                            <div className="v44-archive-preset-group">
                              <button
                                type="button"
                                className="v44-archive-preset-btn"
                                onClick={() => handleApplyArchivePreset(30)}
                                title="Set all logs, traces, and errors to 30 days"
                                data-testid="btn-preset-30"
                              >
                                30 Days (All)
                              </button>
                              <button
                                type="button"
                                className="v44-archive-preset-btn"
                                onClick={() => handleApplyArchivePreset(90)}
                                title="Set all logs, traces, and errors to 90 days"
                                data-testid="btn-preset-90"
                              >
                                90 Days (All)
                              </button>
                              <button
                                type="button"
                                className="v44-archive-preset-btn"
                                onClick={() => handleApplyArchivePreset(120)}
                                title="Set all logs, traces, and errors to 120 days"
                                data-testid="btn-preset-120"
                              >
                                120 Days (All)
                              </button>
                            </div>
                          </div>

                          {/* Level Save Bar (shown when viewing Environment, Tenant, or Organization level) */}
                          {folderSettingsModal.selectedArchiveLevel && folderSettingsModal.selectedArchiveLevel !== 'FOLDER' && (
                            <div className="v44-archive-level-save-bar">
                              <div>
                                <strong>Editing {folderSettingsModal.selectedArchiveLevel} Level Policy</strong>
                                <span style={{ marginLeft: 6, color: 'var(--muted-foreground)' }}>
                                  Changes will cascade down to all folders inheriting from this scope.
                                </span>
                              </div>
                              <button
                                type="button"
                                className="v44-btn-primary"
                                style={{ padding: '4px 10px', fontSize: '0.68rem' }}
                                onClick={() => handleSaveArchiveLevelPolicy(folderSettingsModal.selectedArchiveLevel!)}
                                data-testid="btn-save-level-policy"
                              >
                                Save {folderSettingsModal.selectedArchiveLevel} Policy
                              </button>
                            </div>
                          )}

                          {/* 3 Telemetry Cards Grid */}
                          <div className="v44-archive-grid">
                            {/* CARD 1: LOGS */}
                            <div className="v44-archive-card" data-testid="archive-card-logs">
                              <div>
                                <div className="v44-archive-card-top">
                                  <h6>1. Logs Archive</h6>
                                  <Terminal size={14} color="var(--primary)" />
                                </div>
                                <div className="v44-archive-card-desc">
                                  Execution output, agent reasoning logs &amp; container stream.
                                </div>
                              </div>
                              <div>
                                <div className="v44-archive-pill-group">
                                  {[30, 90, 120].map(days => {
                                    const currentDays = getActiveArchiveDays('logs')
                                    const isSelected = currentDays === days
                                    return (
                                      <button
                                        key={days}
                                        type="button"
                                        className={`v44-archive-day-pill ${isSelected ? 'active' : ''}`}
                                        onClick={() => handleSetArchiveDays('logs', days)}
                                        data-testid={`btn-archive-logs-${days}`}
                                      >
                                        {days} Days
                                      </button>
                                    )
                                  })}
                                </div>
                                <div className="v44-archive-card-status">
                                  <span>{getArchiveSourceText('logs')}</span>
                                  {folderSettingsModal.selectedArchiveLevel === 'FOLDER' && isArchiveOverridden('logs') && (
                                    <button
                                      type="button"
                                      className="v44-archive-reset-link"
                                      onClick={() => handleResetArchiveOverride('logs')}
                                      title="Reset to inherited value"
                                      style={{ border: 'none', background: 'transparent', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.60rem' }}
                                    >
                                      Reset
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* CARD 2: TRACES */}
                            <div className="v44-archive-card" data-testid="archive-card-traces">
                              <div>
                                <div className="v44-archive-card-top">
                                  <h6>2. Traces Archive</h6>
                                  <Activity size={14} color="#3b82f6" />
                                </div>
                                <div className="v44-archive-card-desc">
                                  OpenTelemetry distributed spans &amp; step latency waterfalls.
                                </div>
                              </div>
                              <div>
                                <div className="v44-archive-pill-group">
                                  {[30, 90, 120].map(days => {
                                    const currentDays = getActiveArchiveDays('traces')
                                    const isSelected = currentDays === days
                                    return (
                                      <button
                                        key={days}
                                        type="button"
                                        className={`v44-archive-day-pill ${isSelected ? 'active' : ''}`}
                                        onClick={() => handleSetArchiveDays('traces', days)}
                                        data-testid={`btn-archive-traces-${days}`}
                                      >
                                        {days} Days
                                      </button>
                                    )
                                  })}
                                </div>
                                <div className="v44-archive-card-status">
                                  <span>{getArchiveSourceText('traces')}</span>
                                  {folderSettingsModal.selectedArchiveLevel === 'FOLDER' && isArchiveOverridden('traces') && (
                                    <button
                                      type="button"
                                      className="v44-archive-reset-link"
                                      onClick={() => handleResetArchiveOverride('traces')}
                                      title="Reset to inherited value"
                                      style={{ border: 'none', background: 'transparent', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.60rem' }}
                                    >
                                      Reset
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* CARD 3: ERRORS */}
                            <div className="v44-archive-card" data-testid="archive-card-errors">
                              <div>
                                <div className="v44-archive-card-top">
                                  <h6>3. Errors Archive</h6>
                                  <AlertTriangle size={14} color="#ef4444" />
                                </div>
                                <div className="v44-archive-card-desc">
                                  Error incident fingerprints, forensic stack traces &amp; triage history.
                                </div>
                              </div>
                              <div>
                                <div className="v44-archive-pill-group">
                                  {[30, 90, 120].map(days => {
                                    const currentDays = getActiveArchiveDays('errors')
                                    const isSelected = currentDays === days
                                    return (
                                      <button
                                        key={days}
                                        type="button"
                                        className={`v44-archive-day-pill ${isSelected ? 'active' : ''}`}
                                        onClick={() => handleSetArchiveDays('errors', days)}
                                        data-testid={`btn-archive-errors-${days}`}
                                      >
                                        {days} Days
                                      </button>
                                    )
                                  })}
                                </div>
                                <div className="v44-archive-card-status">
                                  <span>{getArchiveSourceText('errors')}</span>
                                  {folderSettingsModal.selectedArchiveLevel === 'FOLDER' && isArchiveOverridden('errors') && (
                                    <button
                                      type="button"
                                      className="v44-archive-reset-link"
                                      onClick={() => handleResetArchiveOverride('errors')}
                                      title="Reset to inherited value"
                                      style={{ border: 'none', background: 'transparent', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.60rem' }}
                                    >
                                      Reset
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Storage Tier & Compliance Details */}
                          <div className="v44-archive-compliance-box">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <ShieldCheck size={14} color="#10b981" />
                              <span>
                                Tier: <strong>Cold Archive (Parquet/JSONL)</strong> • SHA-256 Checksums • SOC2 &amp; Basel III Compliant
                              </span>
                            </div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, cursor: 'pointer', fontSize: '0.66rem' }}>
                              <input
                                type="checkbox"
                                checked={folderSettingsModal.formData?.observability?.archive_legal_hold || false}
                                onChange={e => {
                                  const val = e.target.checked
                                  setFolderSettingsModal(prev => ({
                                    ...prev,
                                    hasChanges: true,
                                    formData: {
                                      ...prev.formData,
                                      observability: {
                                        ...prev.formData?.observability,
                                        archive_legal_hold: val
                                      }
                                    }
                                  }))
                                }}
                              />
                              <span>Legal Hold Lock</span>
                            </label>
                          </div>
                        </div>

                        {/* Runtime Diagnostics Section */}
                        <h5 style={{ margin: '14px 0 6px', fontSize: '0.76rem', fontWeight: 700, color: 'var(--foreground)' }}>
                          Runtime Diagnostic Thresholds
                        </h5>

                        <div className="v44-form-grid">
                          <div>
                            <label>Minimum Log Level</label>
                            <select
                              value={folderSettingsModal.formData.observability?.minimum_log_level || 'INFO'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, minimum_log_level: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="select-min-log-level"
                            >
                              <option value="DEBUG">DEBUG</option>
                              <option value="INFO">INFO</option>
                              <option value="WARN">WARN</option>
                              <option value="ERROR">ERROR</option>
                            </select>
                          </div>

                          <div>
                            <label>Trace Sampling Rate (0.01 - 1.0)</label>
                            <input
                              type="number"
                              step="0.05"
                              min={0.01}
                              max={1.0}
                              value={folderSettingsModal.formData.observability?.trace_sampling_rate ?? 1.0}
                              onChange={e => {
                                const val = parseFloat(e.target.value) || 1.0
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, trace_sampling_rate: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Metrics Retention (Days)</label>
                            <input
                              type="number"
                              min={7}
                              max={365}
                              value={folderSettingsModal.formData.observability?.metrics_retention_days ?? 90}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 90
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, metrics_retention_days: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Log Retention (Days)</label>
                            <input
                              type="number"
                              min={7}
                              max={365}
                              value={folderSettingsModal.formData.observability?.log_retention_days ?? 30}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 30
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, log_retention_days: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Health Warning Threshold (%)</label>
                            <input
                              type="number"
                              min={50}
                              max={95}
                              value={folderSettingsModal.formData.observability?.health_warning_threshold ?? 80}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 80
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, health_warning_threshold: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="input-health-warning"
                            />
                          </div>

                          <div>
                            <label>Health Critical Threshold (%)</label>
                            <input
                              type="number"
                              min={10}
                              max={80}
                              value={folderSettingsModal.formData.observability?.health_critical_threshold ?? 50}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 50
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, observability: { ...prev.formData.observability, health_critical_threshold: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="input-health-critical"
                            />
                          </div>
                        </div>
                      </div>
                    )}"""

assert old_tab5 in code, "old_tab5 not found"
code = code.replace(old_tab5, new_tab5)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(code)

print("ManageFoldersStudio.tsx patched successfully!")
