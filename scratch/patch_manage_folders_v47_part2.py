import sys

file_path = r'apps\web-studio\src\ManageFoldersStudio.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Update Contextual Sub-Navigation
subnav_start_needle = '{/* 2. Contextual Sub-Navigation (Shown ONLY for Active Primary Category) */}'
subnav_end_needle = '</nav>'

idx_subnav_start = text.find(subnav_start_needle)
idx_subnav_end = text.find(subnav_end_needle, idx_subnav_start)

if idx_subnav_start == -1 or idx_subnav_end == -1:
    print("Could not find subnav block")
    sys.exit(1)

new_subnav_block = """{/* 2. Contextual Sub-Navigation (Shown ONLY for Active Primary Category) */}
        <div className="v44-contextual-subnav" aria-label="Category Sub-Navigation">
          {masterCategory === 'Dashboard' && (
            <div className="v44-subnav-group" data-testid="dashboard-subnav-group">
              {(['Executive View', 'Execution Analytics', 'Runtime & Capacity', 'Process View', 'Reports'] as const).map(sub => (
                <button
                  key={sub}
                  className={`v44-subnav-btn ${dashboardSubNav === sub ? 'active' : ''}`}
                  onClick={() => setDashboardSubNav(sub)}
                  data-testid={`subnav-dashboard-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {masterCategory === 'Resources' && (
            <div className="v44-subnav-group" data-testid="resources-subnav-group">
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Projects' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Projects')}
                data-testid="subnav-projects"
              >
                Projects ({projectsList.length})
              </button>
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Libraries' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Libraries')}
                data-testid="subnav-libraries"
              >
                Libraries / Reusables ({resourceSummary.libraries_count})
              </button>
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Assets' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Assets')}
                data-testid="subnav-assets"
              >
                Assets ({resourceSummary.assets_count})
              </button>
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Credentials' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Credentials')}
                data-testid="subnav-credentials"
              >
                Credentials ({resourceSummary.credentials_count})
              </button>
            </div>
          )}

          {(masterCategory === 'Execution & Operations' || masterCategory === 'Operations') && (
            <div className="v44-subnav-group" data-testid="ops-run-manage-group">
              {(['Jobs', 'Triggers', 'Schedules', 'Runtime', 'Maintenance', 'Cost & Capacity'] as const).map(sub => {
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
                    className={`v44-subnav-btn ${execOpsSubNav === sub || operationsSubNav === sub ? 'active' : ''}`}
                    onClick={() => {
                      setExecOpsSubNav(sub)
                      setOperationsSubNav(sub as any)
                    }}
                    data-testid={`subnav-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  >
                    {count !== null ? `${sub} (${count})` : sub}
                  </button>
                )
              })}
            </div>
          )}

          {masterCategory === 'Observability & Diagnostics' && (
            <div className="v44-subnav-group" data-testid="ops-observe-diagnose-group">
              {(['Events & History', 'Errors', 'Metrics & Health', 'Logs', 'Traces', 'Audit', 'Archive'] as const).map(sub => {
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
                    className={`v44-subnav-btn ${observabilitySubNav === sub || operationsSubNav === sub ? 'active' : ''}`}
                    onClick={() => {
                      setObservabilitySubNav(sub)
                      setOperationsSubNav(sub as any)
                    }}
                    data-testid={`subnav-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  >
                    {count !== null ? `${sub} (${count})` : sub}
                  </button>
                )
              })}
            </div>
          )}

          {masterCategory === 'Governance' && (
            <div className="v44-subnav-group" data-testid="governance-subnav-group">
              {(['User Access', 'Group Access', 'Policies', 'Audit Logs', 'Retention Policies', 'Approvals'] as const).map(sub => (
                <button
                  key={sub}
                  className={`v44-subnav-btn ${governanceSubNav === sub ? 'active' : ''}`}
                  onClick={() => setGovernanceSubNav(sub as any)}
                  data-testid={`subnav-gov-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {masterCategory === 'Overview' && (
            <div className="v44-subnav-group">
              <span className="v44-subnav-hint">
                Canonical Architecture & Integrated 8-Studio Platform View
              </span>
            </div>
          )}
        </div>
      """

text = text[:idx_subnav_start] + new_subnav_block + text[idx_subnav_end:]
print("Updated contextual subnav successfully.")

# 2. Add Dashboard view before Operations view in center panel
ops_view_marker = "{/* VIEW 3: OPERATIONS */}"
idx_ops_view = text.find(ops_view_marker)

if idx_ops_view == -1:
    print("Could not find operations view marker")
    sys.exit(1)

dashboard_view_jsx = """{/* VIEW: DASHBOARD */}
          {masterCategory === 'Dashboard' && (
            <div className="v47-dashboard-main-view" style={{ padding: '16px' }} data-testid="v47-dashboard-container">
              {dashboardSubNav === 'Executive View' && (
                <ExecutiveDashboardView
                  tenantId={currentTenantId}
                  folderId={selectedFolder?.id}
                  environmentName={activeEnv}
                  onDrilldown={() => setDashboardSubNav('Execution Analytics')}
                />
              )}
              {dashboardSubNav === 'Execution Analytics' && (
                <ExecutionAnalyticsView
                  tenantId={currentTenantId}
                  folderId={selectedFolder?.id}
                  environmentName={activeEnv}
                />
              )}
              {dashboardSubNav === 'Runtime & Capacity' && (
                <RuntimeCapacityDashboardView
                  tenantId={currentTenantId}
                  environmentName={activeEnv}
                />
              )}
              {dashboardSubNav === 'Process View' && (
                <ProcessDashboardView
                  tenantId={currentTenantId}
                  folderId={selectedFolder?.id}
                  environmentName={activeEnv}
                />
              )}
              {dashboardSubNav === 'Reports' && (
                <ReportingCenterView
                  tenantId={currentTenantId}
                  environmentName={activeEnv}
                />
              )}
            </div>
          )}

          """

text = text[:idx_ops_view] + dashboard_view_jsx + text[idx_ops_view:]
print("Added Dashboard center panel rendering successfully.")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved patch part 2.")
