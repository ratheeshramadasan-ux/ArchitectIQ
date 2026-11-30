import re

src_file = "apps/web-studio/src/ManageFoldersStudio.tsx"
with open(src_file, "r", encoding="utf-8") as f:
    code = f.read()

# 1. New Content for VIEW 2B (Resources), VIEW 3 (Operations), and VIEW 4 (Governance)
replacement_content = '''          {/* VIEW 2B: RESOURCES -> LIBRARIES / ASSETS / CREDENTIALS */}
          {masterCategory === 'Resources' && resourcesSubNav !== 'Projects' && (
            <div className="v44-catalog-container">
              <div className="v44-catalog-header">
                <div>
                  <h3>{resourcesSubNav}</h3>
                  <p>Governed reusable enterprise resources scoped to {selectedFolder?.name || 'this folder'}.</p>
                </div>
                <div className="v44-table-header-controls">
                  {resourcesSubNav === 'Libraries' && (
                    <button className="v44-btn-primary" onClick={() => handleOpenCreateAsset(true)}>
                      <Plus size={13} />
                      <span>Add Library</span>
                    </button>
                  )}
                  {resourcesSubNav === 'Assets' && (
                    <button className="v44-btn-primary" onClick={() => handleOpenCreateAsset(false)}>
                      <Plus size={13} />
                      <span>Create Asset</span>
                    </button>
                  )}
                  {resourcesSubNav === 'Credentials' && (
                    <button className="v44-btn-primary" onClick={handleOpenCreateCred}>
                      <Plus size={13} />
                      <span>Create Credential</span>
                    </button>
                  )}
                </div>
              </div>

              {/* LIBRARIES */}
              {resourcesSubNav === 'Libraries' && (
                librariesList.length === 0 ? (
                  <div className="v44-empty-state-card" data-testid="empty-libraries">
                    <FileCode size={36} className="v44-empty-state-icon" />
                    <h4>No reusable libraries registered</h4>
                    <p>Reusable libraries, parser modules, and shared connectors scoped to this folder will appear here.</p>
                    <button className="v44-btn-primary" onClick={() => handleOpenCreateAsset(true)}>
                      <Plus size={13} />
                      <span>Add Reusable Library</span>
                    </button>
                  </div>
                ) : (
                  <div className="v44-projects-table-wrap">
                    <table className="v44-projects-table">
                      <thead>
                        <tr>
                          <th>Library Name</th>
                          <th>Module Type</th>
                          <th>Version</th>
                          <th>Scope</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {librariesList.map(lib => (
                          <tr key={lib.id}>
                            <td style={{ fontWeight: 600 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <FileCode size={14} className="v44-accent-icon" />
                                <span>{lib.name}</span>
                              </div>
                            </td>
                            <td>{lib.artifact_type}</td>
                            <td><span className="v44-status-badge active-tag">v{lib.version}</span></td>
                            <td>{lib.scope_level}</td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="v44-row-actions">
                                <button className="v44-action-btn" title="Edit" onClick={() => handleOpenEditAsset(lib, true)}>
                                  <Edit2 size={13} />
                                </button>
                                <button className="v44-action-btn" title="Delete" onClick={() => handleDeleteAsset(lib.id, lib.name, true)}>
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {/* ASSETS */}
              {resourcesSubNav === 'Assets' && (
                assetsList.length === 0 ? (
                  <div className="v44-empty-state-card" data-testid="empty-assets">
                    <Database size={36} className="v44-empty-state-icon" />
                    <h4>No assets registered in this folder</h4>
                    <p>Data tables, decision matrices, ONNX models, and schema definitions will appear here.</p>
                    <button className="v44-btn-primary" onClick={() => handleOpenCreateAsset(false)}>
                      <Plus size={13} />
                      <span>Create Asset</span>
                    </button>
                  </div>
                ) : (
                  <div className="v44-projects-table-wrap">
                    <table className="v44-projects-table">
                      <thead>
                        <tr>
                          <th>Asset Name</th>
                          <th>Type</th>
                          <th>Version</th>
                          <th>Scope</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assetsList.map(asset => (
                          <tr key={asset.id}>
                            <td style={{ fontWeight: 600 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Database size={14} className="v44-accent-icon" />
                                <span>{asset.name}</span>
                              </div>
                            </td>
                            <td>{asset.artifact_type}</td>
                            <td><span className="v44-status-badge active-tag">v{asset.version}</span></td>
                            <td>{asset.scope_level}</td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="v44-row-actions">
                                <button className="v44-action-btn" title="Edit" onClick={() => handleOpenEditAsset(asset, false)}>
                                  <Edit2 size={13} />
                                </button>
                                <button className="v44-action-btn" title="Delete" onClick={() => handleDeleteAsset(asset.id, asset.name, false)}>
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {/* CREDENTIALS */}
              {resourcesSubNav === 'Credentials' && (
                credentialsList.length === 0 ? (
                  <div className="v44-empty-state-card" data-testid="empty-credentials">
                    <Key size={36} className="v44-empty-state-icon" />
                    <h4>No credentials configured for this environment</h4>
                    <p>Encrypted vault secrets, OAuth2 credentials, and certificates scoped to {activeEnv} will appear here.</p>
                    <button className="v44-btn-primary" onClick={handleOpenCreateCred}>
                      <Plus size={13} />
                      <span>Create Credential</span>
                    </button>
                  </div>
                ) : (
                  <div className="v44-projects-table-wrap">
                    <table className="v44-projects-table">
                      <thead>
                        <tr>
                          <th>Credential Name</th>
                          <th>Vault Provider</th>
                          <th>Path / Identifier</th>
                          <th>Environment</th>
                          <th>Preview</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {credentialsList.map(cred => (
                          <tr key={cred.id}>
                            <td style={{ fontWeight: 600 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Key size={14} className="v44-accent-icon" />
                                <span>{cred.name}</span>
                              </div>
                            </td>
                            <td>{cred.vault_provider}</td>
                            <td><code>{cred.vault_path}</code></td>
                            <td><span className="v44-status-badge operational">{cred.environment}</span></td>
                            <td><code>{cred.masked_preview}</code></td>
                            <td><span className="v44-status-badge active-tag">{cred.status}</span></td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="v44-row-actions">
                                <button className="v44-action-btn" title="Edit" onClick={() => handleOpenEditCred(cred)}>
                                  <Edit2 size={13} />
                                </button>
                                <button className="v44-action-btn" title="Delete" onClick={() => handleDeleteCredential(cred.id, cred.name)}>
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          )}

          {/* VIEW 3: OPERATIONS */}
          {masterCategory === 'Operations' && (
            <div className="v44-operations-container">
              {/* Jobs Sub-view */}
              {operationsSubNav === 'Jobs' && (
                <div className="v44-catalog-container">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Workflow Execution Jobs</h3>
                      <p>Durable Temporal execution instances and job run history for {selectedFolder?.name || 'this folder'}.</p>
                    </div>
                    <div className="v44-table-header-controls">
                      <button className="v44-btn-primary" onClick={handleOpenTriggerJob}>
                        <Play size={13} />
                        <span>Trigger Job</span>
                      </button>
                    </div>
                  </div>

                  {jobsList.length === 0 ? (
                    <div className="v44-empty-state-card" data-testid="empty-jobs">
                      <PlayCircle size={36} className="v44-empty-state-icon" />
                      <h4>No workflow jobs executed yet</h4>
                      <p>Workflow runs and durable orchestration histories will appear here when triggered.</p>
                      <button className="v44-btn-primary" onClick={handleOpenTriggerJob}>
                        <Play size={13} />
                        <span>Trigger Workflow Job</span>
                      </button>
                    </div>
                  ) : (
                    <div className="v44-projects-table-wrap">
                      <table className="v44-projects-table">
                        <thead>
                          <tr>
                            <th>Run ID</th>
                            <th>Project Name</th>
                            <th>Status</th>
                            <th>Trigger</th>
                            <th>Started At</th>
                            <th>Duration</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {jobsList.map(job => (
                            <tr key={job.id}>
                              <td style={{ fontWeight: 600 }}><code>{job.id.substring(0, 8)}</code></td>
                              <td>{job.project_name || 'Workflow Project'}</td>
                              <td>
                                <span className={`v44-status-badge ${job.status === 'COMPLETED' ? 'operational' : job.status === 'RUNNING' ? 'active-tag' : 'maintenance'}`}>
                                  {job.status}
                                </span>
                              </td>
                              <td>{job.trigger_type}</td>
                              <td className="v44-timestamp-cell">{job.started_at ? new Date(job.started_at).toLocaleString() : '-'}</td>
                              <td>{job.duration_ms ? `${job.duration_ms}ms` : '-'}</td>
                              <td style={{ textAlign: 'right' }}>
                                {job.status === 'RUNNING' && (
                                  <button className="v44-btn-secondary" style={{ padding: '3px 8px', fontSize: '0.68rem' }} onClick={() => handleCancelJob(job.id)}>
                                    Cancel
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Schedules Sub-view */}
              {operationsSubNav === 'Schedules' && (
                <div className="v44-catalog-container">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Active Recurring Schedules ({schedulesList.length})</h3>
                      <p>Temporal cron expressions and periodic workflow execution triggers.</p>
                    </div>
                    <div className="v44-table-header-controls">
                      <button className="v44-btn-primary" onClick={handleOpenCreateSchedule}>
                        <Plus size={13} />
                        <span>Create Schedule</span>
                      </button>
                    </div>
                  </div>

                  {schedulesList.length === 0 ? (
                    <div className="v44-empty-state-card" data-testid="empty-schedules">
                      <Clock size={36} className="v44-empty-state-icon" />
                      <h4>No recurring schedules configured</h4>
                      <p>Periodic cron expressions and automated execution triggers will appear here.</p>
                      <button className="v44-btn-primary" onClick={handleOpenCreateSchedule}>
                        <Plus size={13} />
                        <span>Create Schedule</span>
                      </button>
                    </div>
                  ) : (
                    <div className="v44-projects-table-wrap">
                      <table className="v44-projects-table">
                        <thead>
                          <tr>
                            <th>Schedule Name</th>
                            <th>Project</th>
                            <th>Cron Expression</th>
                            <th>Timezone</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {schedulesList.map(sch => (
                            <tr key={sch.id}>
                              <td style={{ fontWeight: 600 }}>{sch.name}</td>
                              <td>{sch.project_name || 'Project'}</td>
                              <td><code>{sch.cron_expression}</code></td>
                              <td>{sch.timezone}</td>
                              <td>
                                <span
                                  className={`v44-status-badge ${sch.is_enabled ? 'operational' : 'draft'}`}
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => handleToggleSchedule(sch)}
                                  title="Click to toggle"
                                >
                                  {sch.is_enabled ? 'Enabled' : 'Disabled'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <div className="v44-row-actions">
                                  <button className="v44-action-btn" title="Edit" onClick={() => handleOpenEditSchedule(sch)}>
                                    <Edit2 size={13} />
                                  </button>
                                  <button className="v44-action-btn" title="Delete" onClick={() => handleDeleteSchedule(sch.id, sch.name)}>
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Runtime Pools Sub-view */}
              {operationsSubNav === 'Runtime' && (
                <div className="v44-catalog-container">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Runtime Pools & Capacity</h3>
                      <p>Compute pools and scalable workers for {activeTenant}.</p>
                    </div>
                    <div className="v44-table-header-controls">
                      <button className="v44-btn-primary" onClick={handleOpenCreateRuntimePool}>
                        <Plus size={13} />
                        <span>Create Pool</span>
                      </button>
                    </div>
                  </div>

                  {runtimePoolsList.length === 0 ? (
                    <div className="v44-empty-state-card" data-testid="empty-runtime">
                      <Server size={36} className="v44-empty-state-icon" />
                      <h4>No runtime pools allocated</h4>
                      <p>Worker pools and compute resources for this tenant will appear here.</p>
                      <button className="v44-btn-primary" onClick={handleOpenCreateRuntimePool}>
                        <Plus size={13} />
                        <span>Create Worker Pool</span>
                      </button>
                    </div>
                  ) : (
                    <div className="v44-projects-table-wrap">
                      <table className="v44-projects-table">
                        <thead>
                          <tr>
                            <th>Pool Name</th>
                            <th>Pool Type</th>
                            <th>Current Workers</th>
                            <th>Scaling Range</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {runtimePoolsList.map(pool => (
                            <tr key={pool.id}>
                              <td style={{ fontWeight: 600 }}>{pool.name}</td>
                              <td>{pool.pool_type}</td>
                              <td><strong>{pool.current_workers}</strong> workers</td>
                              <td>{pool.min_workers} - {pool.max_workers}</td>
                              <td><span className="v44-status-badge operational">{pool.status}</span></td>
                              <td style={{ textAlign: 'right' }}>
                                <div className="v44-row-actions">
                                  <button className="v44-action-btn" title="Scale / Modify" onClick={() => handleOpenEditRuntimePool(pool)}>
                                    <Edit2 size={13} />
                                  </button>
                                  <button className="v44-action-btn" title="Delete" onClick={() => handleDeleteRuntimePool(pool.id, pool.name)}>
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Maintenance Sub-view */}
              {operationsSubNav === 'Maintenance' && (
                <div className="v44-catalog-container">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Scheduled Maintenance Windows</h3>
                      <p>Execution Admission Controller actively blocks new jobs during windows.</p>
                    </div>
                    <div className="v44-table-header-controls">
                      <button className="v44-btn-primary" onClick={handleOpenCreateMaintenance}>
                        <Plus size={13} />
                        <span>Schedule Window</span>
                      </button>
                    </div>
                  </div>

                  {maintenanceList.length === 0 ? (
                    <div className="v44-empty-state-card" data-testid="empty-maintenance">
                      <Wrench size={36} className="v44-empty-state-icon" />
                      <h4>No maintenance windows scheduled</h4>
                      <p>Scheduled maintenance windows will block or defer workflow executions.</p>
                      <button className="v44-btn-primary" onClick={handleOpenCreateMaintenance}>
                        <Plus size={13} />
                        <span>Schedule Maintenance</span>
                      </button>
                    </div>
                  ) : (
                    <div className="v44-projects-table-wrap">
                      <table className="v44-projects-table">
                        <thead>
                          <tr>
                            <th>Window Name</th>
                            <th>Policy</th>
                            <th>Window Start</th>
                            <th>Window End</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {maintenanceList.map(maint => (
                            <tr key={maint.id}>
                              <td style={{ fontWeight: 600 }}>{maint.name}</td>
                              <td><span className="v44-status-badge maintenance">{maint.policy}</span></td>
                              <td className="v44-timestamp-cell">{new Date(maint.start_time).toLocaleString()}</td>
                              <td className="v44-timestamp-cell">{new Date(maint.end_time).toLocaleString()}</td>
                              <td><span className="v44-status-badge operational">{maint.status}</span></td>
                              <td style={{ textAlign: 'right' }}>
                                <div className="v44-row-actions">
                                  <button className="v44-action-btn" title="Edit" onClick={() => handleOpenEditMaintenance(maint)}>
                                    <Edit2 size={13} />
                                  </button>
                                  <button className="v44-action-btn" title="Cancel Window" onClick={() => handleDeleteMaintenance(maint.id, maint.name)}>
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Errors Workbench Sub-view */}
              {operationsSubNav === 'Errors' && (
                <div className="v44-errors-workbench">
                  <div className="v44-workbench-header">
                    <div>
                      <h3>Error Triage & Safe Execution Retry</h3>
                      <p>Temporal & HTTP/SOAP activity diagnostics with zero data loss recovery.</p>
                    </div>
                    <span className="v44-error-count-pill">
                      {errorsList.filter(e => e.status !== 'RESOLVED').length} Unresolved Errors
                    </span>
                  </div>

                  <div className="v44-errors-list">
                    {errorsList.map(err => (
                      <div key={err.id} className="v44-error-card">
                        <div className="v44-error-card-head">
                          <div className="v44-error-card-badges">
                            <span
                              className={`v44-severity-badge ${
                                err.severity === 'ERROR' ? 'error' : 'warning'
                              }`}
                            >
                              {err.severity}
                            </span>
                            <span className="v44-error-code">{err.error_code}</span>
                            <span
                              className={`v44-error-status-badge ${
                                err.status === 'RESOLVED' ? 'resolved' : 'unresolved'
                              }`}
                            >
                              {err.status}
                            </span>
                          </div>
                          <span className="v44-error-time">Occurred {err.occurred_at}</span>
                        </div>

                        <div className="v44-error-msg">{err.message}</div>
                        <div className="v44-error-root">
                          Root Cause: <span>{err.root_cause}</span>
                        </div>

                        <pre className="v44-stack-trace">{err.stack_trace}</pre>

                        <div className="v44-error-card-foot">
                          <span className="v44-retry-count">Retry attempts: {err.retry_count}</span>
                          {err.status === 'RESOLVED' ? (
                            <span className="v44-status-pill live">
                              <CheckCircle2 size={12} />
                              <span>Resolved</span>
                            </span>
                          ) : (
                            <button
                              data-testid="retry-failed-step"
                              aria-label="Retry Failed Step"
                              className="v44-btn-primary"
                              onClick={() => handleRetryError(err.id)}
                            >
                              <RotateCw size={12} />
                              <span>Retry Failed Step</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Telemetry / Logs / Cost */}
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
              )}
            </div>
          )}

          {/* VIEW 4: GOVERNANCE */}
          {masterCategory === 'Governance' && (
            <div className="v44-governance-container">
              <div className="v44-panel-heading">
                <div>
                  <h3>{governanceSubNav}</h3>
                  <p>
                    Hierarchical deterministic inheritance: Organization → Tenant → Folder → Project with environment-level permission overrides.
                  </p>
                </div>
                {governanceSubNav === 'User Access' && (
                  <div className="v44-table-header-controls">
                    <button className="v44-btn-primary" onClick={handleOpenGrantAccess}>
                      <Plus size={13} />
                      <span>Grant Access</span>
                    </button>
                  </div>
                )}
              </div>

              {governanceSubNav === 'User Access' && (
                governanceUsersList.length === 0 ? (
                  <div className="v44-empty-state-card" data-testid="empty-access">
                    <Users size={36} className="v44-empty-state-icon" />
                    <h4>No direct access overrides configured</h4>
                    <p>Deterministic inheritance applies from Organization and Tenant. Specific user overrides will appear here.</p>
                    <button className="v44-btn-primary" onClick={handleOpenGrantAccess}>
                      <Plus size={13} />
                      <span>Grant User Access</span>
                    </button>
                  </div>
                ) : (
                  <table className="v44-projects-table">
                    <thead>
                      <tr>
                        <th>Principal Name</th>
                        <th>Email</th>
                        <th>Effective Role</th>
                        <th>Environment Overrides</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {governanceUsersList.map(u => (
                        <tr key={u.membership_id || u.user_id}>
                          <td style={{ fontWeight: 600 }}>{u.principal_name || u.name}</td>
                          <td>{u.email}</td>
                          <td>
                            <span className={`v44-role-badge ${u.role?.toLowerCase() || 'editor'}`}>
                              {u.role || 'EDITOR'}
                            </span>
                          </td>
                          <td>{u.environment_overrides || 'DEV, TEST'}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              className="v44-btn-secondary"
                              style={{ padding: '3px 8px', fontSize: '0.68rem', color: '#ef4444' }}
                              onClick={() => handleRevokeAccess(u.membership_id, u.principal_name || u.name)}
                            >
                              Revoke
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {(governanceSubNav === 'Group Access' ||
                governanceSubNav === 'Policies' ||
                governanceSubNav === 'Approvals') && (
                <div className="v44-card-grid">
                  <div className="v44-catalog-card">
                    <h4>Inherited Policy Rules</h4>
                    <p>Zero-trust evaluation enforces least-privilege access across all environments.</p>
                  </div>
                  <div className="v44-catalog-card">
                    <h4>Approval Gates</h4>
                    <p>Production releases require dual-approval sign-off per compliance policies.</p>
                  </div>
                </div>
              )}
'''

# 2. Modals to render before the closing </div>
modals_content = '''
      {/* Modal: Credential CRUD */}
      {credModal.isOpen && (
        <div className="v44-modal-overlay" onClick={() => setCredModal({ isOpen: false, cred: null })}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>{credModal.cred ? `Edit Credential: ${credModal.cred.name}` : 'Create New Credential'}</h3>
              <button className="v44-icon-btn" onClick={() => setCredModal({ isOpen: false, cred: null })}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Credential Name</label>
              <input
                type="text"
                placeholder="e.g. OAUTH_CLIENT_SECRET"
                value={credForm.name}
                disabled={!!credModal.cred}
                onChange={e => setCredForm({ ...credForm, name: e.target.value })}
                className={`v44-modal-input ${credModal.cred ? 'disabled' : ''}`}
                autoFocus
              />

              <label style={{ marginTop: 8 }}>Vault Provider</label>
              <select
                value={credForm.vault_provider}
                onChange={e => setCredForm({ ...credForm, vault_provider: e.target.value })}
                className="v44-modal-input"
              >
                <option value="INTERNAL_ENCRYPTED">Internal Encrypted Vault (AES-256-GCM)</option>
                <option value="HASHICORP_VAULT">HashiCorp Vault</option>
                <option value="AWS_SECRETS_MANAGER">AWS Secrets Manager</option>
                <option value="AZURE_KEY_VAULT">Azure Key Vault</option>
              </select>

              <label style={{ marginTop: 8 }}>Vault Path / Secret Identifier</label>
              <input
                type="text"
                placeholder="/secrets/prod/api_key"
                value={credForm.vault_path}
                onChange={e => setCredForm({ ...credForm, vault_path: e.target.value })}
                className="v44-modal-input"
              />

              {!credModal.cred && (
                <>
                  <label style={{ marginTop: 8 }}>Secret Value / Key</label>
                  <input
                    type="password"
                    placeholder="Enter secret or private token"
                    value={credForm.secret_key}
                    onChange={e => setCredForm({ ...credForm, secret_key: e.target.value })}
                    className="v44-modal-input"
                  />
                </>
              )}

              <label style={{ marginTop: 8 }}>Environment Scope</label>
              <select
                value={credForm.environment}
                onChange={e => setCredForm({ ...credForm, environment: e.target.value })}
                className="v44-modal-input"
              >
                <option value="DEV">DEV - Development</option>
                <option value="TEST">TEST - Automated QA</option>
                <option value="UAT">UAT - User Acceptance</option>
                <option value="CANARY">CANARY - Staged Rollout</option>
                <option value="PROD">PROD - Production</option>
              </select>

              <label style={{ marginTop: 8 }}>Status</label>
              <select
                value={credForm.status}
                onChange={e => setCredForm({ ...credForm, status: e.target.value })}
                className="v44-modal-input"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="ROTATING">ROTATING</option>
                <option value="REVOKED">REVOKED</option>
              </select>
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setCredModal({ isOpen: false, cred: null })}>
                Cancel
              </button>
              <button className="v44-btn-primary" onClick={handleSaveCredential}>
                {credModal.cred ? 'Update Credential' : 'Save Credential'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Asset / Library CRUD */}
      {assetModal.isOpen && (
        <div className="v44-modal-overlay" onClick={() => setAssetModal({ isOpen: false, asset: null })}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>
                {assetModal.asset
                  ? `Edit ${assetModal.isLibrary ? 'Library' : 'Asset'}: ${assetModal.asset.name}`
                  : `Create New ${assetModal.isLibrary ? 'Reusable Library' : 'Asset'}`}
              </h3>
              <button className="v44-icon-btn" onClick={() => setAssetModal({ isOpen: false, asset: null })}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>{assetModal.isLibrary ? 'Library' : 'Asset'} Name</label>
              <input
                type="text"
                placeholder={assetModal.isLibrary ? "e.g. EDI-837-Parser" : "e.g. eligibility_rules.csv"}
                value={assetForm.name}
                onChange={e => setAssetForm({ ...assetForm, name: e.target.value })}
                className="v44-modal-input"
                autoFocus
              />

              <label style={{ marginTop: 8 }}>Type</label>
              <select
                value={assetForm.artifact_type}
                onChange={e => setAssetForm({ ...assetForm, artifact_type: e.target.value })}
                className="v44-modal-input"
              >
                {assetModal.isLibrary ? (
                  <>
                    <option value="PARSER_MODULE">Parser Module</option>
                    <option value="API_CLIENT">API Client Reusable</option>
                    <option value="POLICY_RULE">Policy Rule Module</option>
                    <option value="MATH_LIB">Math Library</option>
                  </>
                ) : (
                  <>
                    <option value="DATASET">Dataset / Reference Table</option>
                    <option value="AI_MODEL">AI Model (ONNX / Weights)</option>
                    <option value="WSDL_SCHEMA">WSDL / OpenAPI Schema</option>
                    <option value="DOCUMENT_TEMPLATE">Document Template</option>
                  </>
                )}
              </select>

              <label style={{ marginTop: 8 }}>Version</label>
              <input
                type="text"
                placeholder="1.0.0"
                value={assetForm.version}
                onChange={e => setAssetForm({ ...assetForm, version: e.target.value })}
                className="v44-modal-input"
              />

              <label style={{ marginTop: 8 }}>Description</label>
              <input
                type="text"
                placeholder="Brief description of this resource"
                value={assetForm.description}
                onChange={e => setAssetForm({ ...assetForm, description: e.target.value })}
                className="v44-modal-input"
              />
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setAssetModal({ isOpen: false, asset: null })}>
                Cancel
              </button>
              <button className="v44-btn-primary" onClick={handleSaveAsset}>
                {assetModal.asset ? 'Save Changes' : `Create ${assetModal.isLibrary ? 'Library' : 'Asset'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Job Trigger */}
      {jobModal && (
        <div className="v44-modal-overlay" onClick={() => setJobModal(false)}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>Trigger Workflow Job</h3>
              <button className="v44-icon-btn" onClick={() => setJobModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Select Target Project</label>
              <select
                value={jobForm.project_id || (projectsList[0]?.id || '')}
                onChange={e => setJobForm({ ...jobForm, project_id: e.target.value })}
                className="v44-modal-input"
              >
                {projectsList.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.project_type || 'Flow'})</option>
                ))}
              </select>

              <label style={{ marginTop: 8 }}>Trigger Type</label>
              <select
                value={jobForm.trigger_type}
                onChange={e => setJobForm({ ...jobForm, trigger_type: e.target.value })}
                className="v44-modal-input"
              >
                <option value="MANUAL">MANUAL (Operator Dispatched)</option>
                <option value="EVENT">EVENT (Webhook / Message Arrival)</option>
                <option value="SCHEDULE">SCHEDULE (Cron Trigger)</option>
              </select>
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setJobModal(false)}>
                Cancel
              </button>
              <button className="v44-btn-primary" onClick={handleTriggerJob}>
                Dispatch Execution
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Schedule CRUD */}
      {scheduleModal.isOpen && (
        <div className="v44-modal-overlay" onClick={() => setScheduleModal({ isOpen: false, schedule: null })}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>{scheduleModal.schedule ? `Edit Schedule: ${scheduleModal.schedule.name}` : 'Create Recurring Schedule'}</h3>
              <button className="v44-icon-btn" onClick={() => setScheduleModal({ isOpen: false, schedule: null })}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Schedule Name</label>
              <input
                type="text"
                placeholder="e.g. Daily Nightly Claims Batch"
                value={scheduleForm.name}
                onChange={e => setScheduleForm({ ...scheduleForm, name: e.target.value })}
                className="v44-modal-input"
                autoFocus
              />

              {!scheduleModal.schedule && (
                <>
                  <label style={{ marginTop: 8 }}>Target Project</label>
                  <select
                    value={scheduleForm.project_id || (projectsList[0]?.id || '')}
                    onChange={e => setScheduleForm({ ...scheduleForm, project_id: e.target.value })}
                    className="v44-modal-input"
                  >
                    {projectsList.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.project_type || 'Flow'})</option>
                    ))}
                  </select>
                </>
              )}

              <label style={{ marginTop: 8 }}>Cron Expression</label>
              <input
                type="text"
                placeholder="0 0 * * *"
                value={scheduleForm.cron_expression}
                onChange={e => setScheduleForm({ ...scheduleForm, cron_expression: e.target.value })}
                className="v44-modal-input"
              />

              <label style={{ marginTop: 8 }}>Timezone</label>
              <select
                value={scheduleForm.timezone}
                onChange={e => setScheduleForm({ ...scheduleForm, timezone: e.target.value })}
                className="v44-modal-input"
              >
                <option value="America/Denver">America/Denver (MT)</option>
                <option value="America/New_York">America/New_York (ET)</option>
                <option value="America/Chicago">America/Chicago (CT)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                <option value="UTC">UTC</option>
              </select>

              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  id="sched-enabled"
                  checked={scheduleForm.is_enabled}
                  onChange={e => setScheduleForm({ ...scheduleForm, is_enabled: e.target.checked })}
                />
                <label htmlFor="sched-enabled" style={{ margin: 0, cursor: 'pointer' }}>Enable schedule immediately</label>
              </div>
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setScheduleModal({ isOpen: false, schedule: null })}>
                Cancel
              </button>
              <button className="v44-btn-primary" onClick={handleSaveSchedule}>
                {scheduleModal.schedule ? 'Save Changes' : 'Create Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Runtime Pool CRUD */}
      {runtimeModal.isOpen && (
        <div className="v44-modal-overlay" onClick={() => setRuntimeModal({ isOpen: false, pool: null })}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>{runtimeModal.pool ? `Scale Pool: ${runtimeModal.pool.name}` : 'Create Worker Pool'}</h3>
              <button className="v44-icon-btn" onClick={() => setRuntimeModal({ isOpen: false, pool: null })}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Pool Name</label>
              <input
                type="text"
                placeholder="e.g. ClaimsWorkerPool-01"
                value={runtimeForm.name}
                disabled={!!runtimeModal.pool}
                onChange={e => setRuntimeForm({ ...runtimeForm, name: e.target.value })}
                className={`v44-modal-input ${runtimeModal.pool ? 'disabled' : ''}`}
                autoFocus
              />

              <label style={{ marginTop: 8 }}>Pool Type</label>
              <select
                value={runtimeForm.pool_type}
                disabled={!!runtimeModal.pool}
                onChange={e => setRuntimeForm({ ...runtimeForm, pool_type: e.target.value })}
                className={`v44-modal-input ${runtimeModal.pool ? 'disabled' : ''}`}
              >
                <option value="WORKER">WORKER (Workflow Execution)</option>
                <option value="INGESTION">INGESTION (Event & File Parsing)</option>
                <option value="SCHEDULER">SCHEDULER (Dispatch Cluster)</option>
              </select>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 8 }}>
                <div>
                  <label>Current Workers</label>
                  <input
                    type="number"
                    value={runtimeForm.current_workers}
                    onChange={e => setRuntimeForm({ ...runtimeForm, current_workers: Number(e.target.value) })}
                    className="v44-modal-input"
                  />
                </div>
                <div>
                  <label>Min Workers</label>
                  <input
                    type="number"
                    value={runtimeForm.min_workers}
                    onChange={e => setRuntimeForm({ ...runtimeForm, min_workers: Number(e.target.value) })}
                    className="v44-modal-input"
                  />
                </div>
                <div>
                  <label>Max Workers</label>
                  <input
                    type="number"
                    value={runtimeForm.max_workers}
                    onChange={e => setRuntimeForm({ ...runtimeForm, max_workers: Number(e.target.value) })}
                    className="v44-modal-input"
                  />
                </div>
              </div>
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setRuntimeModal({ isOpen: false, pool: null })}>
                Cancel
              </button>
              <button className="v44-btn-primary" onClick={handleSaveRuntimePool}>
                {runtimeModal.pool ? 'Save Scaling' : 'Create Pool'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Maintenance CRUD */}
      {maintenanceModal.isOpen && (
        <div className="v44-modal-overlay" onClick={() => setMaintenanceModal({ isOpen: false, window: null })}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>{maintenanceModal.window ? `Edit Window: ${maintenanceModal.window.name}` : 'Schedule Maintenance Window'}</h3>
              <button className="v44-icon-btn" onClick={() => setMaintenanceModal({ isOpen: false, window: null })}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Window Name</label>
              <input
                type="text"
                placeholder="e.g. Q4 Core DB Upgrade"
                value={maintenanceForm.name}
                onChange={e => setMaintenanceForm({ ...maintenanceForm, name: e.target.value })}
                className="v44-modal-input"
                autoFocus
              />

              <label style={{ marginTop: 8 }}>Description</label>
              <input
                type="text"
                placeholder="Reason or operational change ticket"
                value={maintenanceForm.description}
                onChange={e => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })}
                className="v44-modal-input"
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
                <div>
                  <label>Start Time</label>
                  <input
                    type="datetime-local"
                    value={maintenanceForm.start_time}
                    onChange={e => setMaintenanceForm({ ...maintenanceForm, start_time: e.target.value })}
                    className="v44-modal-input"
                  />
                </div>
                <div>
                  <label>End Time</label>
                  <input
                    type="datetime-local"
                    value={maintenanceForm.end_time}
                    onChange={e => setMaintenanceForm({ ...maintenanceForm, end_time: e.target.value })}
                    className="v44-modal-input"
                  />
                </div>
              </div>

              <label style={{ marginTop: 8 }}>Admission Policy</label>
              <select
                value={maintenanceForm.policy}
                onChange={e => setMaintenanceForm({ ...maintenanceForm, policy: e.target.value })}
                className="v44-modal-input"
              >
                <option value="BLOCK_NEW">BLOCK_NEW (Block new executions)</option>
                <option value="DRAIN_EXISTING">DRAIN_EXISTING (Drain running pods)</option>
                <option value="FAIL_FAST">FAIL_FAST (Reject with 503)</option>
              </select>
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setMaintenanceModal({ isOpen: false, window: null })}>
                Cancel
              </button>
              <button className="v44-btn-primary" onClick={handleSaveMaintenance}>
                {maintenanceModal.window ? 'Update Window' : 'Schedule Window'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Governance Access CRUD */}
      {accessModal && (
        <div className="v44-modal-overlay" onClick={() => setAccessModal(false)}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>Grant User Access</h3>
              <button className="v44-icon-btn" onClick={() => setAccessModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>User Email</label>
              <input
                type="email"
                placeholder="user@enterprise.com"
                value={accessForm.user_email}
                onChange={e => setAccessForm({ ...accessForm, user_email: e.target.value })}
                className="v44-modal-input"
                autoFocus
              />

              <label style={{ marginTop: 8 }}>Principal Name</label>
              <input
                type="text"
                placeholder="Full Name"
                value={accessForm.principal_name}
                onChange={e => setAccessForm({ ...accessForm, principal_name: e.target.value })}
                className="v44-modal-input"
              />

              <label style={{ marginTop: 8 }}>Effective Role</label>
              <select
                value={accessForm.role}
                onChange={e => setAccessForm({ ...accessForm, role: e.target.value })}
                className="v44-modal-input"
              >
                <option value="OWNER">OWNER</option>
                <option value="ADMIN">ADMIN</option>
                <option value="EDITOR">EDITOR</option>
                <option value="OPERATOR">OPERATOR</option>
                <option value="VIEWER">VIEWER</option>
              </select>

              <label style={{ marginTop: 8 }}>Environment Overrides</label>
              <input
                type="text"
                placeholder="e.g. DEV (Author), PROD (Operator)"
                value={accessForm.environment_overrides}
                onChange={e => setAccessForm({ ...accessForm, environment_overrides: e.target.value })}
                className="v44-modal-input"
              />
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setAccessModal(false)}>
                Cancel
              </button>
              <button className="v44-btn-primary" onClick={handleGrantAccess}>
                Grant Access
              </button>
            </div>
          </div>
        </div>
      )}
'''

# Replace Views 2B, 3, and 4
start_marker = "{/* VIEW 2B: RESOURCES -> LIBRARIES / ASSETS / CREDENTIALS */}"
end_marker = "{governanceSubNav === 'Audit Logs' && ("

start_idx = code.find(start_marker)
end_idx = code.find(end_marker)

if start_idx != -1 and end_idx != -1:
    code = code[:start_idx] + replacement_content + "\n              " + code[end_idx:]
    print("Successfully replaced Views 2B, 3, and 4!")
else:
    print(f"Could not find markers: start_idx={start_idx}, end_idx={end_idx}")

# Append modals before the last </div>\n  )\n}
final_marker = "    </div>\n  )\n}"
if final_marker in code:
    idx = code.rfind(final_marker)
    code = code[:idx] + modals_content + code[idx:]
    print("Successfully inserted modals!")
else:
    print("Could not find final_marker!")

with open(src_file, "w", encoding="utf-8") as f:
    f.write(code)
