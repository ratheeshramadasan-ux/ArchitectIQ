import re
from pathlib import Path

target_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
content = target_path.read_text(encoding="utf-8")

# 1. Update ResourceSummary type to include storage_usage
content = content.replace(
    "export type ResourceSummary = {\n  projects_count: number\n  libraries_count: number\n  assets_count: number\n  credentials_count: number\n}",
    "export type ResourceSummary = {\n  projects_count: number\n  libraries_count: number\n  assets_count: number\n  credentials_count: number\n  storage_usage?: string\n}"
)

# 2. Add FolderClosed to lucide imports if missing
if "FolderClosed" not in content:
    content = content.replace("  FolderTree,\n", "  FolderTree,\n  FolderClosed,\n")

# 3. Add loadAuditLogs callback
load_audit_code = """  const loadAuditLogs = useCallback(async () => {
    setIsLoadingAuditLogs(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/audit-logs`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setAuditLogs(Array.isArray(data) ? data : [])
      } else {
        setAuditLogs([])
      }
    } catch {
      setAuditLogs([])
    } finally {
      setIsLoadingAuditLogs(false)
    }
  }, [tenant, token])"""

if "const loadAuditLogs = useCallback" not in content:
    content = content.replace("  const loadCredentials = useCallback", load_audit_code + "\n\n  const loadCredentials = useCallback")

# 4. Remove duplicate loadErrors
first_load_errors_idx = content.find("  // 4. Fetch Errors for Workbench\n  const loadErrors = useCallback")
if first_load_errors_idx != -1:
    second_idx = content.find("  const loadErrors = useCallback", first_load_errors_idx + 40)
    if second_idx != -1:
        # find end of second loadErrors
        end_idx = content.find("}, [tenant, token])", second_idx) + len("}, [tenant, token])")
        content = content[:second_idx] + content[end_idx:]
        print("Removed duplicate loadErrors!")

# 5. Fix tree stats declaration ordering
# Move rootFoldersCount and subfoldersCount and allFlatFolders after `const [treeData, setTreeData]`
stats_block = """  // Folder Tree Stats
  const rootFoldersCount = treeData.length
  const subfoldersCount = useMemo(() => {
    const countDescendants = (nodes: FolderItem[]): number => {
      let count = 0
      for (const node of nodes) {
        if (node.children && node.children.length > 0) {
          count += node.children.length + countDescendants(node.children)
        }
      }
      return count
    }
    return countDescendants(treeData)
  }, [treeData])"""

content = content.replace(stats_block, "")

# Insert stats_block after `const [treeData, setTreeData] = useState<FolderItem[]>([])`
tree_data_decl = "const [treeData, setTreeData] = useState<FolderItem[]>([])"
content = content.replace(tree_data_decl, tree_data_decl + "\n\n" + stats_block)

# 6. Fix governanceUsersList item properties
content = content.replace(
    "const [governanceUsersList, setGovernanceUsersList] = useState<Array<{\n    id: string\n    user_id: string\n    principal_name: string\n    email: string\n    inherited_scope: string\n    effective_role: string\n    environment_overrides: string\n    status: string\n  }>>([])",
    """const [governanceUsersList, setGovernanceUsersList] = useState<Array<{
    id: string
    user_id?: string
    membership_id?: string
    principal_name?: string
    name?: string
    email: string
    role?: string
    inherited_scope?: string
    effective_role?: string
    environment_overrides?: string
    status?: string
  }>>([])"""
)

# 7. In useEffect loadTree & loadAuditLogs call
content = content.replace(
    "    loadGovernanceAccess(selectedFolder.id)\n    return () => controller.abort()",
    "    loadGovernanceAccess(selectedFolder.id)\n    loadAuditLogs()\n    return () => controller.abort()"
)

# 8. Wire real Audit Logs rendering into Governance sub-view
old_audit_static = """              {governanceSubNav === 'Audit Logs' && (
                <div className="v44-audit-list">
                  {[
                    { action: 'DEPLOYMENT_COMPLETED', project: 'ClaimsProcessingFlow', actor: 'Release Bot', env: activeEnv, time: 'Nov 17, 1:26 PM' },
                    { action: 'DESIGN_VERSION_COMMITTED', project: 'ClaimsProcessingFlow', actor: 'Ratheesh Ramadasan', env: 'DEV', time: 'Nov 17, 10:48 AM' },
                    { action: 'MAINTENANCE_SCHEDULED', project: 'Claims Automation', actor: 'Ratheesh Ramadasan', env: 'GLOBAL', time: 'Nov 15, 3:10 PM' }
                  ].map((log, idx) => (
                    <div key={idx} className="v44-audit-item">
                      <div className="v44-audit-icon-wrap">
                        <History size={14} />
                      </div>
                      <div className="v44-audit-body">
                        <div className="v44-audit-title">
                          <span className="v44-audit-action">{log.action}</span>
                          <span className="v44-audit-scope">
                            {log.project} • {log.env}
                          </span>
                        </div>
                        <div className="v44-audit-meta">
                          <span>{log.actor}</span>
                          <span>•</span>
                          <span>{log.time}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}"""

new_audit_real = """              {governanceSubNav === 'Audit Logs' && (
                <div className="v44-catalog-container" data-testid="governance-audit-logs">
                  <div className="v44-catalog-header">
                    <div>
                      <h3>Audit Logs</h3>
                      <p>Tamper-evident record of all platform mutations, actors, timestamps, and outcomes.</p>
                    </div>
                    <button className="v44-btn-secondary" onClick={loadAuditLogs} data-testid="refresh-audit-logs-btn">
                      <RotateCw size={13} className={isLoadingAuditLogs ? 'spin' : ''} />
                      <span>Refresh Logs</span>
                    </button>
                  </div>

                  <div className="v44-table-card">
                    <table className="v44-data-table">
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>Action</th>
                          <th>Target</th>
                          <th>Actor</th>
                          <th>Details</th>
                          <th>Outcome</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogs.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: 24, opacity: 0.6 }}>
                              No audit logs recorded for this tenant yet.
                            </td>
                          </tr>
                        ) : (
                          auditLogs.map((log: any, idx: number) => (
                            <tr key={log.id || idx}>
                              <td style={{ whiteSpace: 'nowrap' }}>
                                {log.created_at ? new Date(log.created_at).toLocaleString() : 'Just now'}
                              </td>
                              <td>
                                <strong style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{log.action}</strong>
                              </td>
                              <td>
                                {log.target_name || log.target_id || '-'} ({log.target_type || 'SYSTEM'})
                              </td>
                              <td>
                                <div>{log.actor_email || 'admin@architectiq.io'}</div>
                                <div style={{ fontSize: '0.68rem', opacity: 0.7 }}>{log.actor_role || 'ADMIN'}</div>
                              </td>
                              <td style={{ maxWidth: 280, fontSize: '0.75rem', opacity: 0.85 }}>
                                {typeof log.details === 'object' && log.details !== null
                                  ? Object.entries(log.details).map(([k, v]) => `${k}: ${v}`).join('; ')
                                  : String(log.details || '-')}
                              </td>
                              <td>
                                <span className={`v44-status-badge ${log.outcome === 'SUCCESS' ? 'operational' : 'error'}`}>
                                  {log.outcome || 'SUCCESS'}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}"""

if old_audit_static in content:
    content = content.replace(old_audit_static, new_audit_real)
    print("Replaced static audit logs with real audit log table!")

# 9. Clean up unused imports or variables
for unused in ["Building2", "Tag", "Zap", "Lock", "BarChart2", "Sliders", "FileText"]:
    content = re.sub(rf"^\s*{unused},\n", "", content, flags=re.MULTILINE)

target_path.write_text(content, encoding="utf-8")
print("Applied clean fixes!")
