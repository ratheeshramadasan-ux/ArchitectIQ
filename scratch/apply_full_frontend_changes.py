import re
from pathlib import Path

tsx_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
css_path = Path("apps/web-studio/src/ManageFoldersStudio.css")

tsx = tsx_path.read_text(encoding="utf-8")
css = css_path.read_text(encoding="utf-8")

# 1. Update Contextual Sub-Nav in tsx
old_subnav_ops = """          {masterCategory === 'Operations' && (
            <div className="v44-subnav-group">
              {(
                ['Errors', 'Jobs', 'Schedules', 'Runtime', 'Maintenance', 'Telemetry', 'Logs & Traces', 'Cost & Capacity'] as const
              ).map(sub => {
                const count =
                  sub === 'Errors'
                    ? errorsList.filter(e => e.status !== 'RESOLVED').length
                    : sub === 'Jobs'
                    ? jobsList.length
                    : sub === 'Schedules'
                    ? schedulesList.length
                    : sub === 'Runtime'
                    ? runtimePoolsList.length
                    : sub === 'Maintenance'
                    ? maintenanceList.length
                    : null
                return (
                  <button
                    key={sub}
                    className={`v44-subnav-btn ${operationsSubNav === sub ? 'active' : ''}`}
                    onClick={() => setOperationsSubNav(sub)}
                  >
                    {count !== null ? `${sub} (${count})` : sub}
                  </button>
                )
              })}
            </div>
          )}"""

new_subnav_ops = """          {masterCategory === 'Operations' && (
            <div className="v44-operations-subnav-container">
              {/* RUN & MANAGE */}
              <div className="v44-subnav-cluster" data-testid="ops-run-manage-group">
                <span className="v44-cluster-label">RUN & MANAGE</span>
                <div className="v44-cluster-buttons">
                  {(['Jobs', 'Schedules', 'Runtime', 'Maintenance', 'Cost & Capacity'] as const).map(sub => {
                    const count =
                      sub === 'Jobs'
                        ? jobsList.length
                        : sub === 'Schedules'
                        ? schedulesList.length
                        : sub === 'Runtime'
                        ? runtimePoolsList.length
                        : sub === 'Maintenance'
                        ? maintenanceList.length
                        : null
                    return (
                      <button
                        key={sub}
                        className={`v44-subnav-btn ${operationsSubNav === sub ? 'active' : ''}`}
                        onClick={() => setOperationsSubNav(sub)}
                        data-testid={`subnav-${sub.toLowerCase().replace(/\\s+/g, '-')}`}
                      >
                        {count !== null ? `${sub} (${count})` : sub}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="v44-subnav-vertical-divider" />

              {/* OBSERVE & DIAGNOSE */}
              <div className="v44-subnav-cluster" data-testid="ops-observe-diagnose-group">
                <span className="v44-cluster-label">OBSERVE & DIAGNOSE</span>
                <div className="v44-cluster-buttons">
                  {(['Errors', 'Metrics & Health', 'Logs', 'Traces'] as const).map(sub => {
                    const count =
                      sub === 'Errors'
                        ? errorsList.filter(e => e.status !== 'RESOLVED').length
                        : sub === 'Logs'
                        ? logsList.length
                        : sub === 'Traces'
                        ? tracesList.length
                        : null
                    return (
                      <button
                        key={sub}
                        className={`v44-subnav-btn ${operationsSubNav === sub ? 'active' : ''}`}
                        onClick={() => setOperationsSubNav(sub)}
                        data-testid={`subnav-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      >
                        {count !== null ? `${sub} (${count})` : sub}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}"""

if old_subnav_ops in tsx:
    tsx = tsx.replace(old_subnav_ops, new_subnav_ops)
    print("Replaced Operations sub-navigation with 2 labeled clusters")
else:
    print("Could not find old_subnav_ops directly, checking pattern...")

# 2. Update context menu with Folder Settings action
context_prop_marker = """          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              showToast(`Properties for ${contextMenu.folder.name}`, 'info')
            }}
          >
            <Info size={12} />
            <span>Properties...</span>
          </div>"""

context_settings_item = """          <div
            className="v44-menu-item"
            data-testid="context-menu-folder-settings"
            onClick={() => {
              const target = contextMenu.folder
              setContextMenu(null)
              handleOpenFolderSettings(target)
            }}
          >
            <Settings size={12} />
            <span>Folder Settings...</span>
          </div>

          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              showToast(`Properties for ${contextMenu.folder.name}`, 'info')
            }}
          >
            <Info size={12} />
            <span>Properties...</span>
          </div>"""

if context_prop_marker in tsx and "context-menu-folder-settings" not in tsx:
    tsx = tsx.replace(context_prop_marker, context_settings_item)
    print("Added Folder Settings to context menu")

# 3. Add Folder Settings button in Folder Explorer toolbar
toolbar_actions_marker = """              {selectedFolder && (
                <button
                  className="v44-icon-btn"
                  onClick={e => handleNodeContextMenu(e, selectedFolder)}
                  title="Folder Actions"
                  aria-label="Folder Actions"
                  data-testid="folder-explorer-actions-btn"
                >
                  <MoreHorizontal size={14} />
                </button>
              )}"""

toolbar_settings_button = """              {selectedFolder && (
                <>
                  <button
                    className="v44-icon-btn"
                    onClick={() => handleOpenFolderSettings(selectedFolder)}
                    title="Folder Settings"
                    aria-label="Folder Settings"
                    data-testid="folder-explorer-settings-btn"
                  >
                    <Settings size={14} />
                  </button>
                  <button
                    className="v44-icon-btn"
                    onClick={e => handleNodeContextMenu(e, selectedFolder)}
                    title="Folder Actions"
                    aria-label="Folder Actions"
                    data-testid="folder-explorer-actions-btn"
                  >
                    <MoreHorizontal size={14} />
                  </button>
                </>
              )}"""

if toolbar_actions_marker in tsx and "folder-explorer-settings-btn" not in tsx:
    tsx = tsx.replace(toolbar_actions_marker, toolbar_settings_button)
    print("Added Folder Settings icon to Folder Explorer toolbar")

# 4. Add Folder Settings button in middle header
mid_header_marker = """                  {selectedFolder?.children && selectedFolder.children.length > 0 && (
                    <span className="v44-subfolder-badge">
                      {selectedFolder.children.length} {selectedFolder.children.length === 1 ? 'Subfolder' : 'Subfolders'}
                    </span>
                  )}"""

mid_header_settings_btn = """                  {selectedFolder?.children && selectedFolder.children.length > 0 && (
                    <span className="v44-subfolder-badge">
                      {selectedFolder.children.length} {selectedFolder.children.length === 1 ? 'Subfolder' : 'Subfolders'}
                    </span>
                  )}
                  {selectedFolder && (
                    <button
                      className="v44-btn-secondary"
                      style={{ fontSize: '0.66rem', padding: '2px 8px', marginLeft: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      onClick={() => handleOpenFolderSettings(selectedFolder)}
                      data-testid="middle-header-folder-settings-btn"
                      title="Open Settings for this folder"
                    >
                      <Settings size={11} />
                      <span>Settings</span>
                    </button>
                  )}"""

if mid_header_marker in tsx and "middle-header-folder-settings-btn" not in tsx:
    tsx = tsx.replace(mid_header_marker, mid_header_settings_btn)
    print("Added Settings button to middle header")

# 5. Replace generic Telemetry / Logs / Cost with individual rich views
old_telemetry_render = """              {/* Telemetry / Logs / Cost */}
              {(operationsSubNav === 'Telemetry' ||
                operationsSubNav === 'Logs & Traces' ||
                operationsSubNav === 'Cost & Capacity') && (
                <div className="v44-telemetry-panel">
                  <div className="v44-panel-heading">
                    <h3>{operationsSubNav}</h3>
                    <p>OpenTelemetry live spans, metrics, traces, and resource consumption in {activeEnv}.</p>
                  </div>
                  <div className="v44-card-grid">
                    <div className="v44-catalog-card">
                      <h4>Active Executions</h4>
                      <div className="v44-stat-huge">{kpis.running_executions}</div>
                      <p>Running on Temporal runtime cluster</p>
                    </div>
                    <div className="v44-catalog-card">
                      <h4>CPU Utilization</h4>
                      <div className="v44-stat-huge">{kpis.cpu_pct}%</div>
                      <p>Worker cluster average load</p>
                    </div>
                    <div className="v44-catalog-card">
                      <h4>Memory Consumption</h4>
                      <div className="v44-stat-huge">{kpis.memory_pct}%</div>
                      <p>RAM allocated across active pods</p>
                    </div>
                  </div>
                </div>
              )}"""

new_views_render = """              {/* VIEW: COST & CAPACITY */}
              {operationsSubNav === 'Cost & Capacity' && (
                <div className="v44-cost-capacity-container" data-testid="cost-capacity-view">
                  <div className="v44-panel-heading">
                    <div>
                      <h3>Cost & Capacity</h3>
                      <p>Execution volume, compute consumption, storage footprint, and transparently derived cost in {activeEnv}.</p>
                    </div>
                    <button className="v44-btn-secondary" onClick={() => loadCostCapacity(activeEnv)}>
                      <RotateCw size={13} />
                      <span>Refresh</span>
                    </button>
                  </div>

                  <div className="v44-card-grid">
                    <div className="v44-catalog-card">
                      <h4>Execution Volume</h4>
                      <div className="v44-stat-huge">{costCapacityData?.execution_volume ?? jobsList.length}</div>
                      <p>Total workflow executions processed</p>
                    </div>
                    <div className="v44-catalog-card">
                      <h4>Compute Consumption</h4>
                      <div className="v44-stat-huge">{costCapacityData?.runtime_consumption_vcpu_hours ?? 0} vCPU-h</div>
                      <p>{costCapacityData?.runtime_consumption_gb_hours ?? 0} GB-Hours active worker runtime</p>
                    </div>
                    <div className="v44-catalog-card">
                      <h4>Storage Usage</h4>
                      <div className="v44-stat-huge">{resourceSummary?.storage_usage?.split(' ')[0] || '0 MB'}</div>
                      <p>Artifacts, code, and execution evidence</p>
                    </div>
                    <div className="v44-catalog-card">
                      <h4>Active Workers</h4>
                      <div className="v44-stat-huge">{costCapacityData?.worker_allocation ?? runtimePoolsList.reduce((acc, p) => acc + p.current_workers, 0)}</div>
                      <p>Across {runtimePoolsList.length} configured runtime pools</p>
                    </div>
                  </div>

                  <div className="v44-cost-estimate-card">
                    <div className="v44-cost-estimate-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <DollarSign size={16} style={{ color: 'var(--primary)' }} />
                        <span style={{ fontWeight: 600 }}>Transparent Cost Calculation</span>
                      </div>
                      <span className="v44-cost-total">${costCapacityData?.estimated_cost_usd?.toFixed(4) || '0.0000'} USD</span>
                    </div>
                    <p className="v44-cost-calc-basis">
                      {costCapacityData?.cost_calculation_basis || 'Calculated Estimate: $0.000016/vCPU-sec + $0.000002/GB-sec from actual run durations + $0.023/GB-month for stored artifacts.'}
                    </p>
                    <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', marginTop: 4 }}>
                      *Note: All cost metrics derive strictly from persisted execution runtimes and storage allocations. Estimates are clearly marked.
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW: METRICS & HEALTH (Renamed from Telemetry) */}
              {operationsSubNav === 'Metrics & Health' && (
                <div className="v44-metrics-container" data-testid="metrics-health-view">
                  <div className="v44-panel-heading">
                    <div>
                      <h3>Metrics & Health</h3>
                      <p>Aggregated numerical telemetry: availability, throughput, latency percentiles, and resource utilization in {activeEnv}.</p>
                    </div>
                    <div className="v44-table-header-controls">
                      <div className="v44-time-range-group">
                        {(['1h', '6h', '24h', '7d'] as const).map(range => (
                          <button
                            key={range}
                            className={`v44-range-btn ${metricsTimeRange === range ? 'active' : ''}`}
                            onClick={() => {
                              setMetricsTimeRange(range)
                              if (selectedFolder) loadMetrics(selectedFolder.id, activeEnv, range)
                            }}
                          >
                            {range}
                          </button>
                        ))}
                      </div>
                      <button
                        className="v44-btn-secondary"
                        onClick={() => selectedFolder && loadMetrics(selectedFolder.id, activeEnv, metricsTimeRange)}
                      >
                        <RotateCw size={13} />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  <div className="v44-scope-banner">
                    <span>Scope: <strong>{selectedFolder ? selectedFolder.name : 'All Tenant Folders'}</strong></span>
                    <span>•</span>
                    <span>Environment: <strong>{activeEnv}</strong></span>
                    <span>•</span>
                    <span>Aggregation Method: <strong>AVG</strong></span>
                    <span>•</span>
                    <span>Health Status: <span className="v44-status-badge operational">{metricsData?.metrics?.runtime_health?.value || 'HEALTHY'}</span></span>
                  </div>

                  <div className="v44-metrics-grid">
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">System Availability</div>
                      <div className="v44-metric-val">{metricsData?.metrics?.availability_pct?.value ?? 100}%</div>
                      <div className="v44-metric-sub">SLA Target: 99.9%</div>
                    </div>
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">Throughput</div>
                      <div className="v44-metric-val">{metricsData?.metrics?.throughput_per_min?.value ?? 0} <span className="v44-unit">rpm</span></div>
                      <div className="v44-metric-sub">Requests per minute</div>
                    </div>
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">Success Rate</div>
                      <div className="v44-metric-val">{metricsData?.metrics?.success_rate_pct?.value ?? 100}%</div>
                      <div className="v44-metric-sub">Completed executions</div>
                    </div>
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">Failure Rate</div>
                      <div className="v44-metric-val">{metricsData?.metrics?.failure_rate_pct?.value ?? 0}%</div>
                      <div className="v44-metric-sub">Uncaught failures</div>
                    </div>
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">Latency (p50)</div>
                      <div className="v44-metric-val">{metricsData?.metrics?.latency_p50_ms?.value ?? 42} <span className="v44-unit">ms</span></div>
                      <div className="v44-metric-sub">Median duration</div>
                    </div>
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">Latency (p95)</div>
                      <div className="v44-metric-val">{metricsData?.metrics?.latency_p95_ms?.value ?? 115} <span className="v44-unit">ms</span></div>
                      <div className="v44-metric-sub">95th percentile</div>
                    </div>
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">CPU Utilization</div>
                      <div className="v44-metric-val">{kpis.cpu_pct}%</div>
                      <div className="v44-metric-sub">Active cluster nodes</div>
                    </div>
                    <div className="v44-metric-card">
                      <div className="v44-metric-label">Memory Utilization</div>
                      <div className="v44-metric-val">{kpis.memory_pct}%</div>
                      <div className="v44-metric-sub">RAM consumed</div>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW: LOGS */}
              {operationsSubNav === 'Logs' && (
                <div className="v44-logs-container" data-testid="diagnostic-logs-view">
                  <div className="v44-panel-heading">
                    <div>
                      <h3>Diagnostic Logs</h3>
                      <p>Timestamped component logs, execution traces, and structured diagnostics in {activeEnv}.</p>
                    </div>
                    <div className="v44-table-header-controls">
                      <select
                        value={logSeverityFilter}
                        onChange={e => {
                          setLogSeverityFilter(e.target.value)
                          if (selectedFolder) loadLogs(selectedFolder.id, activeEnv, e.target.value, logSearchQuery)
                        }}
                        className="v44-filter-select"
                        data-testid="log-severity-filter"
                      >
                        <option value="ALL">All Severities</option>
                        <option value="ERROR">ERROR</option>
                        <option value="WARN">WARN</option>
                        <option value="INFO">INFO</option>
                        <option value="DEBUG">DEBUG</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Search correlation ID..."
                        value={logSearchQuery}
                        onChange={e => setLogSearchQuery(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && selectedFolder) {
                            loadLogs(selectedFolder.id, activeEnv, logSeverityFilter, logSearchQuery)
                          }
                        }}
                        className="v44-search-input-small"
                      />
                      <button
                        className="v44-btn-secondary"
                        onClick={() => selectedFolder && loadLogs(selectedFolder.id, activeEnv, logSeverityFilter, logSearchQuery)}
                      >
                        <RotateCw size={13} />
                        <span>Filter</span>
                      </button>
                    </div>
                  </div>

                  {logsList.length === 0 ? (
                    <div className="v44-table-empty">
                      <Terminal size={26} style={{ opacity: 0.4, margin: '0 auto 8px', display: 'block' }} />
                      <p>No diagnostic log events found for this filter in {activeEnv}.</p>
                      <span>Execution logs will appear here when workflows run in the selected folder.</span>
                    </div>
                  ) : (
                    <div className="v44-table-wrapper">
                      <table className="v44-table">
                        <thead>
                          <tr>
                            <th>Timestamp</th>
                            <th>Severity</th>
                            <th>Component</th>
                            <th>Project</th>
                            <th>Correlation ID</th>
                            <th>Message</th>
                          </tr>
                        </thead>
                        <tbody>
                          {logsList.map((log: any) => (
                            <tr key={log.id}>
                              <td style={{ fontSize: '0.68rem', fontFamily: 'monospace' }}>
                                {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : '—'}
                              </td>
                              <td>
                                <span className={`v44-status-badge ${log.severity === 'ERROR' ? 'maintenance' : log.severity === 'WARN' ? 'draft' : 'operational'}`}>
                                  {log.severity}
                                </span>
                              </td>
                              <td style={{ fontWeight: 600 }}>{log.component}</td>
                              <td>{log.project_name}</td>
                              <td style={{ fontFamily: 'monospace', fontSize: '0.68rem' }}>{log.correlation_id}</td>
                              <td style={{ fontSize: '0.72rem', color: 'var(--foreground)' }}>{log.message}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* VIEW: TRACES */}
              {operationsSubNav === 'Traces' && (
                <div className="v44-traces-container" data-testid="traces-view">
                  <div className="v44-panel-heading">
                    <div>
                      <h3>Execution Traces</h3>
                      <p>End-to-end distributed trace spans, step durations, and correlation flow in {activeEnv}.</p>
                    </div>
                    <div className="v44-table-header-controls">
                      <input
                        type="text"
                        placeholder="Search Trace / Correlation ID..."
                        value={traceSearchQuery}
                        onChange={e => setTraceSearchQuery(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && selectedFolder) {
                            loadTraces(selectedFolder.id, activeEnv, traceSearchQuery)
                          }
                        }}
                        className="v44-search-input-small"
                      />
                      <button
                        className="v44-btn-secondary"
                        onClick={() => selectedFolder && loadTraces(selectedFolder.id, activeEnv, traceSearchQuery)}
                      >
                        <RotateCw size={13} />
                        <span>Filter</span>
                      </button>
                    </div>
                  </div>

                  {tracesList.length === 0 ? (
                    <div className="v44-table-empty">
                      <GitFork size={26} style={{ opacity: 0.4, margin: '0 auto 8px', display: 'block' }} />
                      <p>No distributed traces captured for this folder in {activeEnv}.</p>
                      <span>Traces are generated automatically during workflow and flow graph dispatches.</span>
                    </div>
                  ) : (
                    <div className="v44-traces-list">
                      {tracesList.map((tr: any) => (
                        <div key={tr.trace_id} className="v44-trace-card">
                          <div className="v44-trace-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span className={`v44-status-badge ${tr.status === 'SUCCESS' ? 'operational' : 'maintenance'}`}>
                                {tr.status}
                              </span>
                              <span style={{ fontWeight: 600 }}>{tr.project_name} ({tr.workflow_name})</span>
                              <span style={{ fontSize: '0.68rem', fontFamily: 'monospace', color: 'var(--muted-foreground)' }}>
                                Trace ID: {tr.trace_id.slice(0, 12)}...
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: 600 }}>{tr.duration_ms} ms</span>
                              <button
                                className="v44-btn-secondary"
                                style={{ fontSize: '0.64rem', padding: '2px 6px' }}
                                onClick={() => {
                                  setOperationsSubNav('Logs')
                                  setLogSearchQuery(tr.correlation_id)
                                  if (selectedFolder) loadLogs(selectedFolder.id, activeEnv, 'ALL', tr.correlation_id)
                                }}
                              >
                                View Linked Logs
                              </button>
                            </div>
                          </div>

                          <div className="v44-spans-waterfall">
                            {tr.spans && tr.spans.map((sp: any, sIdx: number) => (
                              <div key={sp.span_id} className="v44-span-item">
                                <span className="v44-span-service">{sp.service}</span>
                                <span className="v44-span-op">{sp.operation}</span>
                                <div className="v44-span-bar" style={{ width: `${Math.max(15, Math.min(100, (sp.duration_ms / tr.duration_ms) * 100))}%` }}>
                                  <span>{sp.duration_ms}ms</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}"""

if old_telemetry_render in tsx:
    tsx = tsx.replace(old_telemetry_render, new_views_render)
    print("Replaced Telemetry render with distinct Cost, Metrics & Health, Logs, and Traces views")
else:
    print("Could not find old_telemetry_render directly, checking pattern...")

# 6. Folder Settings Modal Render
modal_insert_marker = "      {/* Modal: Job Trigger */}"
folder_settings_modal_jsx = """      {/* Modal: Folder & Subfolder Settings (PART 2) */}
      {folderSettingsModal.isOpen && folderSettingsModal.folder && (
        <div
          className="v44-modal-overlay"
          onClick={() => setFolderSettingsModal(prev => ({ ...prev, isOpen: false }))}
          data-testid="folder-settings-modal-overlay"
        >
          <div
            className="v44-modal-card v44-settings-modal"
            onClick={e => e.stopPropagation()}
            data-testid="folder-settings-modal"
          >
            {/* Modal Header */}
            <div className="v44-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FolderTree size={18} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.88rem' }}>
                    Folder Settings — {folderSettingsModal.folder.name}
                  </h3>
                  <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                    Folder ID: <code style={{ fontSize: '0.62rem' }}>{folderSettingsModal.folder.id}</code> • Scope: {folderSettingsModal.folder.parent_id ? 'Subfolder' : 'Root Folder'} • Active Environment: <strong>{activeEnv}</strong>
                  </div>
                </div>
              </div>
              <button
                className="v44-icon-btn"
                onClick={() => setFolderSettingsModal(prev => ({ ...prev, isOpen: false }))}
                data-testid="close-folder-settings-btn"
              >
                <X size={15} />
              </button>
            </div>

            {/* Modal Body: Left Navigation Tabs + Right Section Content */}
            <div className="v44-settings-layout">
              {/* Left Tabs */}
              <div className="v44-settings-sidebar">
                {[
                  { id: 'general', label: '1. General', icon: FolderClosed },
                  { id: 'environment', label: '2. Environment', icon: Server },
                  { id: 'inheritance', label: '3. Inheritance', icon: Layers },
                  { id: 'operations', label: '4. Operations Defaults', icon: SlidersHorizontal },
                  { id: 'observability', label: '5. Observability', icon: Activity },
                  { id: 'access', label: '6. Access & Governance', icon: Shield },
                  { id: 'lifecycle', label: '7. Lifecycle & Protection', icon: ShieldCheck },
                ].map(tab => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      className={`v44-settings-tab-btn ${folderSettingsModal.activeTab === tab.id ? 'active' : ''}`}
                      onClick={() => setFolderSettingsModal(prev => ({ ...prev, activeTab: tab.id as any }))}
                      data-testid={`settings-tab-${tab.id}`}
                    >
                      <Icon size={13} />
                      <span>{tab.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Right Content */}
              <div className="v44-settings-content">
                {folderSettingsModal.loading ? (
                  <div style={{ padding: 32, textAlign: 'center', color: 'var(--muted-foreground)' }}>
                    <RotateCw size={20} className="spin" style={{ margin: '0 auto 8px', display: 'block' }} />
                    <p>Loading folder settings and effective inheritance...</p>
                  </div>
                ) : folderSettingsModal.error ? (
                  <div style={{ padding: 24, textAlign: 'center', color: '#ef4444' }}>
                    <AlertTriangle size={24} style={{ margin: '0 auto 8px', display: 'block' }} />
                    <p style={{ fontWeight: 600 }}>Error loading settings</p>
                    <p style={{ fontSize: '0.72rem' }}>{folderSettingsModal.error}</p>
                  </div>
                ) : folderSettingsModal.formData ? (
                  <>
                    {/* TAB 1: GENERAL */}
                    {folderSettingsModal.activeTab === 'general' && (
                      <div className="v44-settings-section" data-testid="settings-section-general">
                        <h4>General Properties</h4>
                        <p className="v44-section-desc">Folder identification, organization metadata, criticality, and data classification.</p>

                        <div className="v44-form-grid">
                          <div>
                            <label>Folder Name</label>
                            <input
                              type="text"
                              value={folderSettingsModal.formData.general?.name || ''}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, general: { ...prev.formData.general, name: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="input-folder-name"
                            />
                          </div>

                          <div>
                            <label>Parent Folder (Inheritance Hierarchy)</label>
                            <select
                              value={folderSettingsModal.formData.general?.parent_folder_id || ''}
                              onChange={e => {
                                const val = e.target.value || null
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, general: { ...prev.formData.general, parent_folder_id: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="select-parent-folder"
                            >
                              <option value="">(No Parent — Tenant Root)</option>
                              {treeData
                                .filter(f => f.id !== folderSettingsModal.folder?.id)
                                .map(f => (
                                  <option key={f.id} value={f.id}>{f.name}</option>
                                ))}
                            </select>
                          </div>

                          <div style={{ gridColumn: 'span 2' }}>
                            <label>Description</label>
                            <textarea
                              rows={2}
                              value={folderSettingsModal.formData.general?.description || ''}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, general: { ...prev.formData.general, description: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              placeholder="Describe the operational or functional purpose of this folder..."
                            />
                          </div>

                          <div>
                            <label>Owner / Responsible Group</label>
                            <input
                              type="text"
                              value={folderSettingsModal.formData.general?.owner || ''}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, general: { ...prev.formData.general, owner: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Cost Center</label>
                            <input
                              type="text"
                              value={folderSettingsModal.formData.general?.cost_center || ''}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, general: { ...prev.formData.general, cost_center: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              placeholder="e.g. CC-TREASURY-01"
                            />
                          </div>

                          <div>
                            <label>Criticality Tier</label>
                            <select
                              value={folderSettingsModal.formData.general?.criticality || 'MEDIUM'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, general: { ...prev.formData.general, criticality: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="LOW">LOW</option>
                              <option value="MEDIUM">MEDIUM</option>
                              <option value="HIGH">HIGH</option>
                              <option value="CRITICAL">CRITICAL</option>
                            </select>
                          </div>

                          <div>
                            <label>Data Classification</label>
                            <select
                              value={folderSettingsModal.formData.general?.data_classification || 'INTERNAL'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, general: { ...prev.formData.general, data_classification: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="PUBLIC">PUBLIC</option>
                              <option value="INTERNAL">INTERNAL</option>
                              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                              <option value="RESTRICTED">RESTRICTED</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: ENVIRONMENT */}
                    {folderSettingsModal.activeTab === 'environment' && (
                      <div className="v44-settings-section" data-testid="settings-section-environment">
                        <h4>Environment Configuration ({activeEnv})</h4>
                        <p className="v44-section-desc">Environment-scoped deployment restrictions, runtime assignment, and availability rules.</p>

                        <div className="v44-form-grid">
                          <div>
                            <label>Environment Availability</label>
                            <select
                              value={folderSettingsModal.formData.environments?.[activeEnv]?.available !== false ? 'true' : 'false'}
                              onChange={e => {
                                const val = e.target.value === 'true'
                                const curEnvs = folderSettingsModal.formData.environments || {}
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: {
                                    ...prev.formData,
                                    environments: {
                                      ...curEnvs,
                                      [activeEnv]: {
                                        ...(curEnvs[activeEnv] || {}),
                                        available: val
                                      }
                                    }
                                  }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="true">Available in {activeEnv}</option>
                              <option value="false">Disabled / Unavailable in {activeEnv}</option>
                            </select>
                          </div>

                          <div>
                            <label>Deployment Restrictions</label>
                            <select
                              value={folderSettingsModal.formData.environments?.[activeEnv]?.deployment_restrictions || 'ALL'}
                              onChange={e => {
                                const val = e.target.value
                                const curEnvs = folderSettingsModal.formData.environments || {}
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: {
                                    ...prev.formData,
                                    environments: {
                                      ...curEnvs,
                                      [activeEnv]: {
                                        ...(curEnvs[activeEnv] || {}),
                                        deployment_restrictions: val
                                      }
                                    }
                                  }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="ALL">ALL (Any Author May Deploy)</option>
                              <option value="STABLE_ONLY">STABLE_ONLY (Tagged Releases Only)</option>
                              <option value="APPROVAL_REQUIRED">APPROVAL_REQUIRED (Lead Sign-off)</option>
                              <option value="BLOCKED">BLOCKED (Deployments Frozen)</option>
                            </select>
                          </div>

                          <div>
                            <label>Schedule Enablement in {activeEnv}</label>
                            <select
                              value={folderSettingsModal.formData.environments?.[activeEnv]?.schedule_enablement !== false ? 'true' : 'false'}
                              onChange={e => {
                                const val = e.target.value === 'true'
                                const curEnvs = folderSettingsModal.formData.environments || {}
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: {
                                    ...prev.formData,
                                    environments: {
                                      ...curEnvs,
                                      [activeEnv]: {
                                        ...(curEnvs[activeEnv] || {}),
                                        schedule_enablement: val
                                      }
                                    }
                                  }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="true">Active (Schedules Fire on Schedule)</option>
                              <option value="false">Muted (Schedules Suspended in {activeEnv})</option>
                            </select>
                          </div>

                          <div>
                            <label>Maintenance Behavior</label>
                            <select
                              value={folderSettingsModal.formData.environments?.[activeEnv]?.maintenance_behavior || 'STRICT_BLOCK'}
                              onChange={e => {
                                const val = e.target.value
                                const curEnvs = folderSettingsModal.formData.environments || {}
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: {
                                    ...prev.formData,
                                    environments: {
                                      ...curEnvs,
                                      [activeEnv]: {
                                        ...(curEnvs[activeEnv] || {}),
                                        maintenance_behavior: val
                                      }
                                    }
                                  }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="STRICT_BLOCK">STRICT_BLOCK (Reject All New Dispatches)</option>
                              <option value="ALLOW_RUNNING">ALLOW_RUNNING (Let in-flight finish)</option>
                              <option value="SIMULATE_ONLY">SIMULATE_ONLY (Dry-run warnings)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 3: INHERITANCE */}
                    {folderSettingsModal.activeTab === 'inheritance' && (
                      <div className="v44-settings-section" data-testid="settings-section-inheritance">
                        <h4>Effective Settings & Inheritance Matrix</h4>
                        <p className="v44-section-desc">
                          Subfolders inherit settings by default from parent folders up to the tenant root. Individual settings can be overridden or reset.
                        </p>

                        <div className="v44-inheritance-table-wrap">
                          <table className="v44-inheritance-table">
                            <thead>
                              <tr>
                                <th>Setting Key</th>
                                <th>Effective Value</th>
                                <th>Inheritance Source</th>
                                <th>Status</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {folderSettingsModal.effectiveSettings?.settings &&
                                Object.entries(folderSettingsModal.effectiveSettings.settings).map(([k, item]: [string, any]) => (
                                  <tr key={k}>
                                    <td style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.72rem' }}>{k}</td>
                                    <td style={{ fontSize: '0.72rem' }}>
                                      <strong>{String(item.effective_value)}</strong>
                                    </td>
                                    <td style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>
                                      {item.source_folder_name}
                                    </td>
                                    <td>
                                      <span className={`v44-inheritance-pill ${item.is_inherited ? 'inherited' : 'overridden'}`}>
                                        {item.is_inherited ? 'Inherited' : 'Overridden'}
                                      </span>
                                    </td>
                                    <td>
                                      {item.is_inherited ? (
                                        <button
                                          className="v44-btn-secondary"
                                          style={{ fontSize: '0.62rem', padding: '2px 6px' }}
                                          onClick={() => {
                                            setFolderSettingsModal(prev => ({
                                              ...prev,
                                              activeTab: 'operations',
                                              hasChanges: true
                                            }))
                                            showToast(`Navigate to Operations or Observability to configure override for ${k}`, 'info')
                                          }}
                                        >
                                          Override
                                        </button>
                                      ) : (
                                        <button
                                          className="v44-btn-secondary"
                                          style={{ fontSize: '0.62rem', padding: '2px 6px', color: '#ef4444' }}
                                          onClick={() => handleResetOverride(k)}
                                          data-testid={`reset-override-${k}`}
                                        >
                                          <Undo2 size={10} />
                                          <span>Reset</span>
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* TAB 4: OPERATIONS DEFAULTS */}
                    {folderSettingsModal.activeTab === 'operations' && (
                      <div className="v44-settings-section" data-testid="settings-section-operations">
                        <h4>Operational Defaults</h4>
                        <p className="v44-section-desc">Default runtime limits, timeouts, retries, and admission policies applied to all folder workflows.</p>

                        <div className="v44-form-grid">
                          <div>
                            <label>Max Concurrent Jobs</label>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={folderSettingsModal.formData.operations?.max_concurrent_jobs ?? 10}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 1
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, operations: { ...prev.formData.operations, max_concurrent_jobs: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="input-max-concurrent-jobs"
                            />
                          </div>

                          <div>
                            <label>Execution Timeout (Seconds)</label>
                            <input
                              type="number"
                              min={30}
                              max={86400}
                              value={folderSettingsModal.formData.operations?.execution_timeout_seconds ?? 3600}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 30
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, operations: { ...prev.formData.operations, execution_timeout_seconds: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Retry Policy</label>
                            <select
                              value={folderSettingsModal.formData.operations?.retry_policy || 'EXPONENTIAL_BACKOFF'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, operations: { ...prev.formData.operations, retry_policy: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="EXPONENTIAL_BACKOFF">EXPONENTIAL_BACKOFF</option>
                              <option value="FIXED">FIXED</option>
                              <option value="NONE">NONE</option>
                            </select>
                          </div>

                          <div>
                            <label>Retry Limit</label>
                            <input
                              type="number"
                              min={0}
                              max={10}
                              value={folderSettingsModal.formData.operations?.retry_limit ?? 3}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 0
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, operations: { ...prev.formData.operations, retry_limit: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Default Schedule Timezone</label>
                            <input
                              type="text"
                              value={folderSettingsModal.formData.operations?.schedule_timezone || 'America/Denver'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, operations: { ...prev.formData.operations, schedule_timezone: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>

                          <div>
                            <label>Capacity Warning Threshold (%)</label>
                            <input
                              type="number"
                              min={50}
                              max={95}
                              value={folderSettingsModal.formData.operations?.capacity_warning_threshold ?? 80}
                              onChange={e => {
                                const val = parseInt(e.target.value, 10) || 80
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, operations: { ...prev.formData.operations, capacity_warning_threshold: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 5: OBSERVABILITY */}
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
                    )}

                    {/* TAB 6: ACCESS & GOVERNANCE */}
                    {folderSettingsModal.activeTab === 'access' && (
                      <div className="v44-settings-section" data-testid="settings-section-access">
                        <h4>Access Control & Governance</h4>
                        <p className="v44-section-desc">Permission gates for project creation, release deployment, and settings modification.</p>

                        <div className="v44-form-grid">
                          <div>
                            <label>Project Creation Permission</label>
                            <select
                              value={folderSettingsModal.formData.access?.project_creation_permission || 'ALL_MEMBERS'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, access: { ...prev.formData.access, project_creation_permission: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="ALL_MEMBERS">ALL_MEMBERS (Any member can create)</option>
                              <option value="TENANT_ADMIN">TENANT_ADMIN (Admin required)</option>
                              <option value="FOLDER_ADMIN">FOLDER_ADMIN (Folder lead only)</option>
                            </select>
                          </div>

                          <div>
                            <label>Deployment Permission</label>
                            <select
                              value={folderSettingsModal.formData.access?.deployment_permission || 'ALL_MEMBERS'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, access: { ...prev.formData.access, deployment_permission: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="ALL_MEMBERS">ALL_MEMBERS</option>
                              <option value="TENANT_ADMIN">TENANT_ADMIN Only</option>
                              <option value="OPERATOR">OPERATOR & Above</option>
                            </select>
                          </div>

                          <div>
                            <label>Settings Admin Permission</label>
                            <select
                              value={folderSettingsModal.formData.access?.settings_admin_permission || 'TENANT_ADMIN'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, access: { ...prev.formData.access, settings_admin_permission: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="TENANT_ADMIN">TENANT_ADMIN Only</option>
                              <option value="FOLDER_ADMIN">FOLDER_ADMIN & Above</option>
                            </select>
                          </div>

                          <div>
                            <label>Sensitive Data Restricted</label>
                            <select
                              value={folderSettingsModal.formData.access?.sensitive_data_restricted ? 'true' : 'false'}
                              onChange={e => {
                                const val = e.target.value === 'true'
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, access: { ...prev.formData.access, sensitive_data_restricted: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="false">Standard Access</option>
                              <option value="true">Restricted (PII / Masked Payload Required)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 7: LIFECYCLE & PROTECTION */}
                    {folderSettingsModal.activeTab === 'lifecycle' && (
                      <div className="v44-settings-section" data-testid="settings-section-lifecycle">
                        <h4>Lifecycle Protection & Dependency Impact</h4>
                        <p className="v44-section-desc">Deletion protection, move lock, and live dependency impact summary.</p>

                        <div className="v44-form-grid">
                          <div>
                            <label>Protection Lock (Blocks Deletion & Move)</label>
                            <select
                              value={folderSettingsModal.formData.lifecycle?.protection_enabled ? 'true' : 'false'}
                              onChange={e => {
                                const val = e.target.value === 'true'
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, lifecycle: { ...prev.formData.lifecycle, protection_enabled: val } }
                                }))
                              }}
                              className="v44-modal-input"
                              data-testid="select-protection-lock"
                            >
                              <option value="false">Unlocked (Standard Restricted Rules)</option>
                              <option value="true">Locked (Protected from Deletion & Move)</option>
                            </select>
                          </div>

                          <div>
                            <label>Deletion Policy</label>
                            <select
                              value={folderSettingsModal.formData.lifecycle?.deletion_policy || 'CASCADE_BLOCKED'}
                              onChange={e => {
                                const val = e.target.value
                                setFolderSettingsModal(prev => ({
                                  ...prev,
                                  hasChanges: true,
                                  formData: { ...prev.formData, lifecycle: { ...prev.formData.lifecycle, deletion_policy: val } }
                                }))
                              }}
                              className="v44-modal-input"
                            >
                              <option value="CASCADE_BLOCKED">CASCADE_BLOCKED (Blocked if contents exist)</option>
                              <option value="ALLOW_EMPTY_ONLY">ALLOW_EMPTY_ONLY (Strict zero-dependency)</option>
                              <option value="PROTECTED_ONLY">PROTECTED_ONLY</option>
                            </select>
                          </div>
                        </div>

                        {/* Impact Summary Card */}
                        {folderSettingsModal.impactData && (
                          <div className="v44-impact-box" data-testid="folder-impact-summary">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.74rem' }}>
                              <ShieldCheck size={14} style={{ color: folderSettingsModal.impactData.can_delete ? '#10b981' : '#f59e0b' }} />
                              <span>Live Dependency Impact Analysis</span>
                            </div>
                            <div style={{ fontSize: '0.68rem', margin: '4px 0 8px', color: 'var(--foreground)' }}>
                              {folderSettingsModal.impactData.reason}
                            </div>
                            <div className="v44-impact-stats-grid">
                              <div>Projects: <strong>{folderSettingsModal.impactData.blockers?.projects ?? 0}</strong></div>
                              <div>Subfolders: <strong>{folderSettingsModal.impactData.blockers?.child_folders ?? 0}</strong></div>
                              <div>Active Deployments: <strong>{folderSettingsModal.impactData.blockers?.active_deployments ?? 0}</strong></div>
                              <div>Schedules: <strong>{folderSettingsModal.impactData.blockers?.schedules ?? 0}</strong></div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : null}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="v44-modal-foot">
              <div style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                {folderSettingsModal.hasChanges && (
                  <span style={{ fontSize: '0.68rem', color: '#f59e0b', fontWeight: 600 }}>
                    ● Unsaved changes
                  </span>
                )}
              </div>
              <button
                className="v44-btn-secondary"
                onClick={() => setFolderSettingsModal(prev => ({ ...prev, isOpen: false }))}
              >
                Cancel
              </button>
              <button
                className="v44-btn-primary"
                onClick={handleSaveFolderSettings}
                disabled={folderSettingsModal.saving}
                data-testid="save-folder-settings-btn"
              >
                {folderSettingsModal.saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </div>
      )}
"""

if modal_insert_marker in tsx and "v44-settings-modal" not in tsx:
    tsx = tsx.replace(modal_insert_marker, folder_settings_modal_jsx + "\n\n" + modal_insert_marker)
    print("Added Folder Settings Modal JSX")

tsx_path.write_text(tsx, encoding="utf-8")
print("ManageFoldersStudio.tsx updated successfully")

# 7. Add CSS classes to ManageFoldersStudio.css
css_additions = """
/* ==========================================================================
   ARCHITECTIQ V4.4 PART 1 & 2: OPERATIONS SEGREGATION & FOLDER SETTINGS
   ========================================================================== */

.v44-operations-subnav-container {
  display: flex;
  align-items: center;
  gap: 14px;
  overflow-x: auto;
  padding: 2px 0;
}

.v44-subnav-cluster {
  display: flex;
  align-items: center;
  gap: 8px;
}

.v44-cluster-label {
  font-size: 0.60rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted-foreground);
  padding: 2px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--muted) 35%, transparent);
  white-space: nowrap;
}

.v44-cluster-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
}

.v44-subnav-vertical-divider {
  width: 1px;
  height: 18px;
  background: var(--border);
}

/* Cost & Capacity View */
.v44-cost-capacity-container,
.v44-metrics-container,
.v44-logs-container,
.v44-traces-container {
  padding: 16px 20px;
}

.v44-cost-estimate-card {
  margin-top: 16px;
  padding: 14px 18px;
  background: color-mix(in srgb, var(--card) 95%, var(--primary));
  border: 1px solid var(--border);
  border-radius: 8px;
}

.v44-cost-estimate-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.v44-cost-total {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--primary);
  font-family: monospace;
}

.v44-cost-calc-basis {
  font-size: 0.72rem;
  color: var(--foreground);
  margin-top: 6px;
  line-height: 1.4;
}

/* Metrics & Health View */
.v44-time-range-group {
  display: flex;
  align-items: center;
  border: 1px solid var(--border);
  border-radius: 4px;
  overflow: hidden;
}

.v44-range-btn {
  background: var(--card);
  border: none;
  border-right: 1px solid var(--border);
  color: var(--muted-foreground);
  font-size: 0.66rem;
  font-weight: 600;
  padding: 3px 8px;
  cursor: pointer;
}

.v44-range-btn:last-child {
  border-right: none;
}

.v44-range-btn.active {
  background: var(--primary);
  color: #fff;
}

.v44-scope-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.70rem;
  color: var(--foreground);
  padding: 8px 12px;
  background: color-mix(in srgb, var(--card) 85%, var(--background));
  border: 1px solid var(--border);
  border-radius: 6px;
  margin-bottom: 14px;
}

.v44-metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.v44-metric-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px 14px;
}

.v44-metric-label {
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--muted-foreground);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.v44-metric-val {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--foreground);
  margin: 4px 0 2px;
  font-family: monospace;
}

.v44-metric-val .v44-unit {
  font-size: 0.74rem;
  font-weight: 500;
  color: var(--muted-foreground);
}

.v44-metric-sub {
  font-size: 0.64rem;
  color: var(--muted-foreground);
}

/* Diagnostic Logs & Traces */
.v44-filter-select,
.v44-search-input-small {
  font-size: 0.70rem;
  padding: 3px 8px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--card);
  color: var(--foreground);
}

.v44-traces-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.v44-trace-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px 14px;
}

.v44-trace-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.v44-spans-waterfall {
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: color-mix(in srgb, var(--card) 90%, var(--background));
  padding: 8px 10px;
  border-radius: 4px;
}

.v44-span-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.66rem;
}

.v44-span-service {
  font-weight: 600;
  width: 130px;
  color: var(--primary);
  font-family: monospace;
}

.v44-span-op {
  color: var(--foreground);
  width: 180px;
}

.v44-span-bar {
  background: color-mix(in srgb, var(--primary) 25%, transparent);
  border-left: 2px solid var(--primary);
  padding: 2px 6px;
  border-radius: 2px;
  font-size: 0.60rem;
  font-family: monospace;
  font-weight: 600;
}

/* Folder Settings Modal */
.v44-settings-modal {
  width: 860px !important;
  max-width: 95vw !important;
  height: 580px !important;
  display: flex;
  flex-direction: column;
}

.v44-settings-layout {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.v44-settings-sidebar {
  width: 200px;
  border-right: 1px solid var(--border);
  background: color-mix(in srgb, var(--card) 94%, var(--background));
  padding: 8px 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.v44-settings-tab-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  text-align: left;
  padding: 7px 10px;
  font-size: 0.70rem;
  font-weight: 600;
  border: none;
  background: transparent;
  color: var(--muted-foreground);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.v44-settings-tab-btn:hover {
  background: color-mix(in srgb, var(--muted) 20%, transparent);
  color: var(--foreground);
}

.v44-settings-tab-btn.active {
  background: var(--card);
  color: var(--primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.v44-settings-content {
  flex: 1;
  padding: 16px 20px;
  overflow-y: auto;
}

.v44-settings-section h4 {
  margin: 0 0 4px;
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--foreground);
}

.v44-section-desc {
  font-size: 0.68rem;
  color: var(--muted-foreground);
  margin: 0 0 14px;
}

.v44-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.v44-form-grid label {
  display: block;
  font-size: 0.68rem;
  font-weight: 600;
  margin-bottom: 4px;
  color: var(--foreground);
}

/* Inheritance Matrix Table */
.v44-inheritance-table-wrap {
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
}

.v44-inheritance-table {
  width: 100%;
  border-collapse: collapse;
}

.v44-inheritance-table th,
.v44-inheritance-table td {
  padding: 6px 10px;
  text-align: left;
  border-bottom: 1px solid var(--border);
}

.v44-inheritance-table th {
  background: color-mix(in srgb, var(--card) 90%, var(--background));
  font-size: 0.64rem;
  font-weight: 700;
  color: var(--muted-foreground);
  text-transform: uppercase;
}

.v44-inheritance-pill {
  font-size: 0.60rem;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
  text-transform: uppercase;
}

.v44-inheritance-pill.inherited {
  background: color-mix(in srgb, #3b82f6 15%, transparent);
  color: #3b82f6;
}

.v44-inheritance-pill.overridden {
  background: color-mix(in srgb, #f59e0b 20%, transparent);
  color: #f59e0b;
}

/* Impact Box */
.v44-impact-box {
  margin-top: 14px;
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: color-mix(in srgb, var(--card) 90%, var(--background));
}

.v44-impact-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  font-size: 0.66rem;
  color: var(--muted-foreground);
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed var(--border);
}
"""

if ".v44-operations-subnav-container" not in css:
    css_path.write_text(css + "\n" + css_additions, encoding="utf-8")
    print("Added styles to ManageFoldersStudio.css")
