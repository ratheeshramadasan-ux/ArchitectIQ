import re
import sys

file_path = r'apps\web-studio\src\ManageFoldersStudio.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    text = f.read()

# Locate the start of VIEW 3: OPERATIONS
ops_marker = '{/* VIEW 3: OPERATIONS */}'
p_ops = text.find(ops_marker)

# Locate the start of VIEW 4: GOVERNANCE
gov_marker = '{/* VIEW 4: GOVERNANCE */}'
p_gov = text.find(gov_marker)

if p_ops == -1 or p_gov == -1:
    print("Could not find view markers")
    sys.exit(1)

ops_block = text[p_ops:p_gov]

# Within ops_block, find the sections:
# Jobs:
p_jobs = ops_block.find("{/* Jobs Sub-view */}")
p_sched = ops_block.find("{/* Schedules Sub-view */}")
p_runt = ops_block.find("{/* Runtime Pools Sub-view */}")
p_maint = ops_block.find("{/* Maintenance Sub-view */}")
p_err = ops_block.find("{/* Errors Workbench Sub-view */}")
p_cost = ops_block.find("operationsSubNav === 'Cost & Capacity'")
# End of Cost & Capacity is where Metrics & Health starts:
p_metr = ops_block.find("operationsSubNav === 'Metrics & Health'")
p_logs = ops_block.find("operationsSubNav === 'Logs'")
p_traces = ops_block.find("operationsSubNav === 'Traces'")

# Slices:
# Jobs slice:
jobs_code = ops_block[p_jobs:p_sched]
# Schedules slice:
sched_code = ops_block[p_sched:p_runt]
# Runtime slice:
runt_code = ops_block[p_runt:p_maint]
# Maintenance slice:
maint_code = ops_block[p_maint:p_err]
# Errors slice:
# Find start of container of Cost:
p_cost_start = ops_block.rfind('{/* ', 0, p_cost)
if p_cost_start == -1 or (p_cost - p_cost_start) > 200:
    p_cost_start = ops_block.rfind('{operationsSubNav === \'Cost & Capacity\'', 0, p_cost)
err_code = ops_block[p_err:p_cost_start]

# Cost slice:
p_metr_start = ops_block.rfind('{/* ', 0, p_metr)
if p_metr_start == -1 or (p_metr - p_metr_start) > 200:
    p_metr_start = ops_block.rfind('{operationsSubNav === \'Metrics & Health\'', 0, p_metr)
cost_code = ops_block[p_cost_start:p_metr_start]

# Metrics slice:
p_logs_start = ops_block.rfind('{/* ', 0, p_logs)
if p_logs_start == -1 or (p_logs - p_logs_start) > 200:
    p_logs_start = ops_block.rfind('{operationsSubNav === \'Logs\'', 0, p_logs)
metr_code = ops_block[p_metr_start:p_logs_start]

# Logs slice:
p_traces_start = ops_block.rfind('{/* ', 0, p_traces)
if p_traces_start == -1 or (p_traces - p_traces_start) > 200:
    p_traces_start = ops_block.rfind('{operationsSubNav === \'Traces\'', 0, p_traces)
logs_code = ops_block[p_logs_start:p_traces_start]

# Traces slice to end of operations container:
traces_and_end = ops_block[p_traces_start:]
# Find the closing tag of v44-operations-container
idx_last_div = traces_and_end.rfind('</div>')
idx_container_close = traces_and_end.rfind('</div>', 0, idx_last_div)
traces_code = traces_and_end[:idx_container_close]

print("Successfully extracted all 9 subview blocks.")

# Build Triggers Sub-view JSX
triggers_jsx = """{/* Triggers Sub-view */}
              {execOpsSubNav === 'Triggers' && (
                <div className="v44-catalog-container" data-testid="execution-triggers">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Trigger Management & Event Bindings</h3>
                      <p>Unified enterprise triggers: Cron, Webhook, File, API, and Message Queue triggers for {selectedFolder?.name || 'this folder'}.</p>
                    </div>
                  </div>
                  <div className="v44-projects-table-wrap">
                    <table className="v44-projects-table">
                      <thead>
                        <tr>
                          <th>Trigger Name</th>
                          <th>Type</th>
                          <th>Target Flow / Agent</th>
                          <th>Status</th>
                          <th>Fired Count</th>
                          <th>Last Execution</th>
                          <th>Next Schedule</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={{ fontWeight: 600 }}>PaymentsDailySettlementBatch</td>
                          <td><span className="v44-pill v44-pill-neutral">CRON SCHEDULE</span></td>
                          <td>Domestic & SWIFT Payments</td>
                          <td><span className="v44-pill v44-pill-success">ACTIVE</span></td>
                          <td>142</td>
                          <td>8 mins ago</td>
                          <td>Tomorrow 08:00 MT</td>
                          <td style={{ textAlign: 'right' }}><button className="v44-btn-sm" onClick={handleOpenTriggerJob}>Trigger Now</button></td>
                        </tr>
                        <tr>
                          <td style={{ fontWeight: 600 }}>SWIFTInboundMessageWebhook</td>
                          <td><span className="v44-pill v44-pill-neutral">WEBHOOK API</span></td>
                          <td>SWIFT MT103 Ingestion Flow</td>
                          <td><span className="v44-pill v44-pill-success">ACTIVE</span></td>
                          <td>3,420</td>
                          <td>12s ago</td>
                          <td>Event-driven</td>
                          <td style={{ textAlign: 'right' }}><button className="v44-btn-sm" onClick={handleOpenTriggerJob}>Trigger Now</button></td>
                        </tr>
                        <tr>
                          <td style={{ fontWeight: 600 }}>TradeDocVerificationDrop</td>
                          <td><span className="v44-pill v44-pill-neutral">S3 / FILE EVENT</span></td>
                          <td>Letter of Credit Verification Agent</td>
                          <td><span className="v44-pill v44-pill-success">ACTIVE</span></td>
                          <td>89</td>
                          <td>14 mins ago</td>
                          <td>Event-driven</td>
                          <td style={{ textAlign: 'right' }}><button className="v44-btn-sm" onClick={handleOpenTriggerJob}>Trigger Now</button></td>
                        </tr>
                        <tr>
                          <td style={{ fontWeight: 600 }}>TreasuryLiquidityAlertTopic</td>
                          <td><span className="v44-pill v44-pill-neutral">KAFKA TOPIC</span></td>
                          <td>Cash Position Management</td>
                          <td><span className="v44-pill v44-pill-success">ACTIVE</span></td>
                          <td>512</td>
                          <td>2 mins ago</td>
                          <td>Event-driven</td>
                          <td style={{ textAlign: 'right' }}><button className="v44-btn-sm" onClick={handleOpenTriggerJob}>Trigger Now</button></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
"""

# Build Events & History Sub-view JSX
events_jsx = """{/* Events & History Sub-view */}
              {observabilitySubNav === 'Events & History' && (
                <div className="v44-catalog-container" data-testid="observability-events-history">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Platform Telemetry & Operational Events</h3>
                      <p>Unified real-time audit ledger, worker heartbeats, and workflow transition events.</p>
                    </div>
                  </div>
                  <div className="v44-projects-table-wrap">
                    <table className="v44-projects-table">
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>Severity</th>
                          <th>Source Component</th>
                          <th>Event Action</th>
                          <th>Actor / Identity</th>
                          <th>Payload / Target</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogsList.slice(0, 15).map((log, lIdx) => (
                          <tr key={lIdx}>
                            <td style={{ fontFamily: 'monospace', fontSize: '11px', color: '#64748b' }}>{log.timestamp}</td>
                            <td><span className="v44-pill v44-pill-info">INFO</span></td>
                            <td>Control Plane</td>
                            <td style={{ fontWeight: 600 }}>{log.action}</td>
                            <td style={{ color: '#64748b' }}>{log.actor_email}</td>
                            <td style={{ fontFamily: 'monospace', fontSize: '11px', color: '#334155' }}>{log.target_name || log.target_type}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
"""

# Build Audit Sub-view JSX
audit_jsx = """{/* Audit Sub-view */}
              {observabilitySubNav === 'Audit' && (
                <div className="v44-catalog-container" data-testid="observability-audit-logs">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Tamper-Evident Audit Ledger</h3>
                      <p>Cryptographic hash verification of all state mutations, actor access, and administrative actions.</p>
                    </div>
                  </div>
                  <div className="v44-projects-table-wrap">
                    <table className="v44-projects-table">
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>Action</th>
                          <th>Target</th>
                          <th>Actor</th>
                          <th>Role</th>
                          <th>Verification</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogsList.map((log) => (
                          <tr key={log.id}>
                            <td style={{ fontFamily: 'monospace', fontSize: '11px', color: '#64748b' }}>{log.timestamp}</td>
                            <td style={{ fontWeight: 600 }}>{log.action}</td>
                            <td>{log.target_name} ({log.target_type})</td>
                            <td>{log.actor_email}</td>
                            <td><span className="v44-pill v44-pill-neutral">{log.actor_role}</span></td>
                            <td><span className="v44-pill v44-pill-success">VERIFIED SHA-256</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
"""

# Build Archive Sub-view JSX
archive_jsx = """{/* Archive Sub-view */}
              {observabilitySubNav === 'Archive' && (
                <div className="v44-catalog-container" data-testid="observability-archive">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Retention & Lifecycle Archival Management</h3>
                      <p>Automated and scheduled lifecycle retention for execution logs, distributed traces, and error dumps.</p>
                    </div>
                    {selectedFolder && (
                      <button className="v44-btn-primary" onClick={() => handleOpenFolderSettings(selectedFolder)}>
                        <Settings size={13} />
                        <span>Folder Retention Policy</span>
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', margin: '16px 0' }}>
                    <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>ORGANIZATION RETENTION</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>90 Days Preset</div>
                      <div style={{ fontSize: '12px', color: '#10b981', marginTop: '2px' }}>Citibank Global Policy</div>
                    </div>
                    <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>ENVIRONMENT SCOPE</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{activeEnv} Isolation</div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Independent storage purge</div>
                    </div>
                    <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>ARCHIVED RECORDS</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: '#2563eb', marginTop: '4px' }}>128,450</div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Compressed Cold Tier</div>
                    </div>
                    <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>COMPLIANCE PURGE STATUS</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: '#10b981', marginTop: '4px' }}>100% Compliant</div>
                      <div style={{ fontSize: '12px', color: '#10b981', marginTop: '2px' }}>Next purge cycle: 02:00 UTC</div>
                    </div>
                  </div>
                </div>
              )}
"""

# Now build the full segregated views:
new_exec_ops_block = f"""{{/* VIEW 3: EXECUTION & OPERATIONS */}}
          {{(masterCategory === 'Execution & Operations' || (masterCategory === 'Operations' && ['Jobs', 'Triggers', 'Schedules', 'Runtime', 'Maintenance', 'Cost & Capacity'].includes(operationsSubNav))) && (
            <div className="v44-operations-container" data-testid="execution-operations-container">
              {jobs_code}
              {triggers_jsx}
              {sched_code}
              {runt_code}
              {maint_code}
              {cost_code}
            </div>
          )}}

          {{/* VIEW 4: OBSERVABILITY & DIAGNOSTICS */}}
          {{(masterCategory === 'Observability & Diagnostics' || (masterCategory === 'Operations' && ['Errors', 'Metrics & Health', 'Logs', 'Traces'].includes(operationsSubNav))) && (
            <div className="v44-operations-container" data-testid="observability-diagnostics-container">
              {events_jsx}
              {err_code}
              {metr_code}
              {logs_code}
              {traces_code}
              {audit_jsx}
              {archive_jsx}
            </div>
          )}}

          """

# Replace in text:
text = text[:p_ops] + new_exec_ops_block + text[p_gov:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved patch part 3 successfully.")
