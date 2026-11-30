import React, { useEffect, useState } from 'react'
import {
  AppWindow,
  Code,
  FolderTree,
  Layers,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Workflow,
  X,
  AlertTriangle,
} from 'lucide-react'

export interface ApplicationItem {
  id: string
  name: string
  app_key: string
  app_type: 'WEB' | 'DESKTOP' | 'API' | 'TERMINAL' | 'VIRTUAL' | 'FILESYSTEM'
  description?: string
  business_criticality: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  data_classification: string
  status: 'ACTIVE' | 'DRAFT' | 'DEPRECATED' | 'ARCHIVED'
  current_version: string
  bound_version?: string
  folder_id?: string | null
  project_id?: string | null
  is_inherited: boolean
  dependent_projects_count: number
}

export interface ImpactProjectItem {
  project_id: string
  project_name: string
  current_bound_version: string
  target_version: string
  dependent_workflows_count: number
  dependent_activities_count: number
  is_adopted: boolean
  criticality: string
  eligible_for_rollout: boolean
}

export interface ApplicationRegistryProps {
  tenantId?: string
  currentEnv?: string
  activeFolderId?: string
  activeProjectId?: string
  onClose?: () => void
}

export const ApplicationRegistry: React.FC<ApplicationRegistryProps> = ({
  tenantId = 'default',
  currentEnv = 'DEV',
  activeFolderId,
  activeProjectId,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'editor' | 'rollout' | 'impact' | 'hardcoding'>('catalog')
  const [applications, setApplications] = useState<ApplicationItem[]>([])
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('ALL')

  // Rollout & Impact State
  const [impactData, setImpactData] = useState<{
    target_version?: string
    total_impacted_projects: number
    adopted_projects_count: number
    pending_migration_count: number
    adoption_percentage: number
    total_impacted_workflows: number
    projects: ImpactProjectItem[]
  } | null>(null)

  const [selectedRolloutProjects, setSelectedRolloutProjects] = useState<Set<string>>(new Set())
  const [rolloutStrategy] = useState<'SELECTIVE' | 'PHASED' | 'CANARY' | 'ALL'>('SELECTIVE')
  const [rolloutExecuting, setRolloutExecuting] = useState<boolean>(false)
  const [rolloutSuccessMsg, setRolloutSuccessMsg] = useState<string>('')

  // Create App Modal
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false)
  const [newAppName, setNewAppName] = useState<string>('')
  const [newAppKey, setNewAppKey] = useState<string>('')
  const [newAppType, setNewAppType] = useState<ApplicationItem['app_type']>('WEB')
  const [newAppUrl, setNewAppUrl] = useState<string>('')
  const [newAppExec, setNewAppExec] = useState<string>('')
  const [newAppCriticality] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('HIGH')
  const [createError, setCreateError] = useState<string>('')

  // New Version Publish
  const [newVersionNum, setNewVersionNum] = useState<string>('V2.0')
  const [newVersionDesc, setNewVersionDesc] = useState<string>('')
  const [newVersionUrl, setNewVersionUrl] = useState<string>('')
  const [publishSuccessMsg, setPublishSuccessMsg] = useState<string>('')

  // Hardcoding Analyzer findings
  const [analyzerFindings, setAnalyzerFindings] = useState<any[]>([])

  // Fetch applications
  const fetchApplications = async () => {
    try {
      let url = `/api/v1/tenants/${tenantId}/applications?`
      if (activeProjectId) url += `project_id=${encodeURIComponent(activeProjectId)}&`
      else if (activeFolderId) url += `folder_id=${encodeURIComponent(activeFolderId)}&`
      if (typeFilter !== 'ALL') url += `app_type=${encodeURIComponent(typeFilter)}&`
      if (searchQuery) url += `search=${encodeURIComponent(searchQuery)}`

      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        setApplications(data.applications || [])
        if (!selectedApp && data.applications?.length > 0) {
          setSelectedApp(data.applications[0])
        }
      }
    } catch {
      // Fallback
    }
  }

  useEffect(() => {
    fetchApplications()
  }, [tenantId, activeFolderId, activeProjectId, typeFilter])

  // Fetch Impact Analysis when selected app changes
  const fetchImpact = async (app: ApplicationItem) => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/applications/${app.id}/impact-analysis`)
      if (res.ok) {
        const data = await res.json()
        setImpactData(data)
        // Default select all eligible for rollout
        const eligible = new Set<string>()
        ;(data.projects || []).forEach((p: ImpactProjectItem) => {
          if (p.eligible_for_rollout) eligible.add(p.project_id)
        })
        setSelectedRolloutProjects(eligible)
      }
    } catch {
      // fallback
    }
  }

  useEffect(() => {
    if (selectedApp) {
      fetchImpact(selectedApp)
      setNewVersionUrl('')
      setPublishSuccessMsg('')
      setRolloutSuccessMsg('')
    }
  }, [selectedApp?.id])

  // Handle Application Create
  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError('')
    if (!newAppName.trim() || !newAppKey.trim()) {
      setCreateError('Application Name and Stable Key are required.')
      return
    }

    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newAppName.trim(),
          app_key: newAppKey.trim().toUpperCase(),
          app_type: newAppType,
          folder_id: activeFolderId,
          project_id: activeProjectId,
          business_criticality: newAppCriticality,
          base_url: newAppUrl.trim() || undefined,
          executable_path: newAppExec.trim() || undefined,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        setCreateError(err.detail || 'Failed to create application.')
        return
      }

      setShowCreateModal(false)
      setNewAppName('')
      setNewAppKey('')
      setNewAppUrl('')
      setNewAppExec('')
      fetchApplications()
    } catch (err: any) {
      setCreateError(err.message || 'Network error.')
    }
  }

  // Handle Publish New Configuration Version
  const handlePublishVersion = async () => {
    if (!selectedApp) return
    setPublishSuccessMsg('')
    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/applications/${selectedApp.id}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: newVersionNum.trim().toUpperCase(),
          change_description: newVersionDesc.trim() || 'Centralized infrastructure update',
          change_classification: 'COMPATIBLE',
          base_url: newVersionUrl.trim() || undefined,
        }),
      })

      if (res.ok) {
        setPublishSuccessMsg(`Published version ${newVersionNum}. Existing projects remain on their bound versions until rollout.`)
        fetchApplications()
        fetchImpact(selectedApp)
      }
    } catch {
      // ignore
    }
  }

  // Handle Controlled Rollout Execution
  const handleExecuteRollout = async () => {
    if (!selectedApp || selectedRolloutProjects.size === 0) return
    setRolloutExecuting(true)
    setRolloutSuccessMsg('')
    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/applications/${selectedApp.id}/rollout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_version: impactData?.target_version || selectedApp.current_version,
          target_environment: currentEnv,
          selected_project_ids: Array.from(selectedRolloutProjects),
          strategy: rolloutStrategy,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setRolloutSuccessMsg(data.message)
        fetchImpact(selectedApp)
        fetchApplications()
      }
    } finally {
      setRolloutExecuting(false)
    }
  }

  // Handle Rollback
  const handleRollbackProject = async (projectId: string) => {
    if (!selectedApp) return
    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/applications/${selectedApp.id}/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: projectId,
          environment: currentEnv,
        }),
      })
      if (res.ok) {
        fetchImpact(selectedApp)
        fetchApplications()
      }
    } catch {
      // ignore
    }
  }

  // Hardcoding Analyzer Scan
  const handleScanHardcoding = async () => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/applications/analyze-hardcoding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodes: [
            {
              id: 'node-legacy-browser',
              data: {
                config: {
                  url: 'https://core-banking-legacy.corp/portal',
                  browserType: 'CHROME',
                },
              },
            },
            {
              id: 'node-legacy-app',
              data: {
                config: {
                  execPath: 'C:\\Program Files\\Banking\\client.exe',
                },
              },
            },
          ],
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setAnalyzerFindings(data.findings || [])
      }
    } catch {
      // ignore
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--background)',
        color: 'var(--foreground)',
        fontFamily: 'var(--font-main)',
      }}
      data-testid="application-registry-view"
    >
      {/* 1. Header & Context Inheritance Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--card)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              padding: 8,
              borderRadius: 8,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
              color: 'var(--accent, #BA9731)',
            }}
          >
            <AppWindow size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Application Registry</h1>
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: 'rgba(59, 130, 246, 0.12)',
                  color: '#3b82f6',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                }}
              >
                ENV: {currentEnv}
              </span>
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: 'rgba(16, 185, 129, 0.12)',
                  color: '#10b981',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                }}
              >
                GOVERNED INHERITANCE
              </span>
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)', margin: 0, marginTop: 2 }}>
              Centralized application identity, hierarchical folder inheritance, immutable versioning, and controlled project rollout.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            data-testid="btn-create-app-modal"
            onClick={() => setShowCreateModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--accent, #BA9731)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '6px 14px',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            <span>Register Application</span>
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
                padding: 4,
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* 2. Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--card) 95%, transparent)',
          padding: '0 20px',
        }}
      >
        {[
          { id: 'catalog', label: 'Applications Catalog', icon: Layers },
          { id: 'editor', label: 'Configuration & Endpoints', icon: Code },
          { id: 'rollout', label: 'Controlled Project Rollout', icon: Workflow },
          { id: 'impact', label: 'Dependency & Impact Analysis', icon: FolderTree },
          { id: 'hardcoding', label: 'Hardcoding Scanner (CFG)', icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              data-testid={`tab-${tab.id}`}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 16px',
                fontSize: '0.74rem',
                fontWeight: isActive ? 800 : 600,
                color: isActive ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                background: 'transparent',
                border: 'none',
                borderBottom: isActive ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
                cursor: 'pointer',
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* 3. Main Workspace Container */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left Sidebar: Application List */}
        <div
          style={{
            width: 320,
            borderRight: '1px solid var(--border)',
            background: 'var(--card)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ position: 'relative', marginBottom: 8 }}>
              <Search size={13} style={{ position: 'absolute', left: 8, top: 8, color: 'var(--muted-foreground)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search applications..."
                style={{
                  width: '100%',
                  padding: '6px 8px 6px 28px',
                  fontSize: '0.72rem',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {['ALL', 'WEB', 'DESKTOP', 'API'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  style={{
                    flex: 1,
                    padding: '3px 0',
                    fontSize: '0.62rem',
                    fontWeight: typeFilter === t ? 700 : 500,
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: typeFilter === t ? 'var(--accent, #BA9731)' : 'transparent',
                    color: typeFilter === t ? '#fff' : 'var(--muted-foreground)',
                    cursor: 'pointer',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
            {applications.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.72rem' }}>
                No applications registered in this scope. Click "Register Application" to add one.
              </div>
            ) : (
              applications.map((app) => {
                const isSelected = selectedApp?.id === app.id
                return (
                  <div
                    key={app.id}
                    data-testid={`app-item-${app.app_key}`}
                    onClick={() => setSelectedApp(app)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 6,
                      marginBottom: 4,
                      cursor: 'pointer',
                      background: isSelected ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))' : 'transparent',
                      border: isSelected ? '1px solid var(--accent, #BA9731)' : '1px solid transparent',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--foreground)' }}>
                        {app.name}
                      </span>
                      <span
                        style={{
                          fontSize: '0.58rem',
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: 3,
                          background: app.app_type === 'WEB' ? 'rgba(59, 130, 246, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                          color: app.app_type === 'WEB' ? '#3b82f6' : '#10b981',
                        }}
                      >
                        {app.app_type}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                      <span>{app.app_key}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {app.is_inherited && (
                          <span style={{ color: '#8b5cf6', fontSize: '0.58rem', fontWeight: 600 }}>Inherited</span>
                        )}
                        <span style={{ fontWeight: 700, color: 'var(--foreground)' }}>{app.current_version}</span>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right Content Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, background: 'var(--background)' }}>
          {!selectedApp ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--muted-foreground)' }}>
              Select an application from the sidebar to inspect its configuration and controlled rollout.
            </div>
          ) : activeTab === 'catalog' || activeTab === 'editor' ? (
            <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* App Overview Card */}
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>{selectedApp.name}</h2>
                    <span style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>Key: {selectedApp.app_key}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 4,
                        background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                        color: 'var(--accent, #BA9731)',
                        border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
                      }}
                    >
                      Active Candidate: {selectedApp.current_version}
                    </span>
                    {selectedApp.bound_version && (
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 4,
                          background: 'rgba(16, 185, 129, 0.12)',
                          color: '#10b981',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                        }}
                      >
                        Bound Project Ver: {selectedApp.bound_version}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <div>
                    <label style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', display: 'block' }}>Criticality</label>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700 }}>{selectedApp.business_criticality}</span>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', display: 'block' }}>Data Classification</label>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700 }}>{selectedApp.data_classification}</span>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', display: 'block' }}>Consuming Projects</label>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700 }}>{selectedApp.dependent_projects_count} Project(s)</span>
                  </div>
                </div>
              </div>

              {/* Publish New Candidate Version Card */}
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Sparkles size={16} style={{ color: 'var(--accent, #BA9731)' }} />
                  <h3 style={{ fontSize: '0.84rem', fontWeight: 800, margin: 0 }}>
                    Publish New Configuration Version
                  </h3>
                </div>
                <p style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)', margin: '0 0 12px 0' }}>
                  Centralize updates here. Existing projects will continue running on their bound configuration version until you explicitly execute a controlled rollout.
                </p>

                {publishSuccessMsg && (
                  <div style={{ padding: '8px 12px', borderRadius: 6, background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#10b981', fontSize: '0.72rem', marginBottom: 12 }}>
                    ✓ {publishSuccessMsg}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                      Version Number
                    </label>
                    <input
                      type="text"
                      data-testid="input-new-version"
                      value={newVersionNum}
                      onChange={(e) => setNewVersionNum(e.target.value)}
                      placeholder="e.g. V2.0"
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        fontSize: '0.72rem',
                        borderRadius: 4,
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                      Updated Base URL / Executable Path
                    </label>
                    <input
                      type="text"
                      data-testid="input-new-url"
                      value={newVersionUrl}
                      onChange={(e) => setNewVersionUrl(e.target.value)}
                      placeholder={selectedApp.app_type === 'WEB' ? 'https://new-endpoint.internal.corp' : 'C:\\Apps\\new.exe'}
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        fontSize: '0.72rem',
                        borderRadius: 4,
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: '0.64rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                    Change Description / Justification
                  </label>
                  <input
                    type="text"
                    value={newVersionDesc}
                    onChange={(e) => setNewVersionDesc(e.target.value)}
                    placeholder="e.g. Migration to modern cloud host"
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      fontSize: '0.72rem',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                    }}
                  />
                </div>

                <button
                  type="button"
                  data-testid="btn-publish-version"
                  onClick={handlePublishVersion}
                  style={{
                    background: 'var(--accent, #BA9731)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    padding: '6px 16px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Publish Immutable Version {newVersionNum}
                </button>
              </div>
            </div>
          ) : activeTab === 'rollout' ? (
            /* Controlled Rollout View (Project Adoption Simulator) */
            <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 800, margin: 0 }}>
                      Controlled Project Adoption & Rollout
                    </h2>
                    <p style={{ fontSize: '0.70rem', color: 'var(--muted-foreground)', margin: '2px 0 0 0' }}>
                      Candidate Version: <strong>{impactData?.target_version || selectedApp.current_version}</strong> — Select projects to adopt this configuration version.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      data-testid="btn-execute-rollout"
                      onClick={handleExecuteRollout}
                      disabled={rolloutExecuting || selectedRolloutProjects.size === 0}
                      style={{
                        background: selectedRolloutProjects.size > 0 ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 6,
                        padding: '6px 14px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: selectedRolloutProjects.size > 0 ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Workflow size={14} />
                      <span>{rolloutExecuting ? 'Applying...' : `Rollout to ${selectedRolloutProjects.size} Project(s)`}</span>
                    </button>
                  </div>
                </div>

                {rolloutSuccessMsg && (
                  <div style={{ padding: '8px 12px', borderRadius: 6, background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#10b981', fontSize: '0.72rem', margin: '12px 0' }}>
                    ✓ {rolloutSuccessMsg}
                  </div>
                )}

                {/* Adoption Metrics Summary */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, margin: '16px 0', padding: 12, borderRadius: 6, background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))' }}>
                  <div>
                    <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>Total Impacted Projects</span>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{impactData?.total_impacted_projects ?? 0}</div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>Adopted Candidate</span>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#10b981' }}>{impactData?.adopted_projects_count ?? 0}</div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>Pending Migration</span>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#f59e0b' }}>{impactData?.pending_migration_count ?? 0}</div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>Adoption Progress</span>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>{impactData?.adoption_percentage ?? 0}%</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ height: 6, width: '100%', background: 'var(--border)', borderRadius: 3, overflow: 'hidden', marginBottom: 16 }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${impactData?.adoption_percentage ?? 0}%`,
                      background: 'var(--accent, #BA9731)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                {/* Projects Table */}
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '40px 1fr 100px 100px 120px 90px',
                      padding: '8px 12px',
                      background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
                      fontSize: '0.64rem',
                      fontWeight: 700,
                      color: 'var(--muted-foreground)',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <span></span>
                    <span>Project Name</span>
                    <span>Current Version</span>
                    <span>Target Version</span>
                    <span>Dependent Flows</span>
                    <span style={{ textAlign: 'right' }}>Actions</span>
                  </div>

                  {impactData?.projects?.map((proj) => {
                    const isChecked = selectedRolloutProjects.has(proj.project_id)
                    return (
                      <div
                        key={proj.project_id}
                        data-testid={`rollout-proj-row-${proj.project_name}`}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '40px 1fr 100px 100px 120px 90px',
                          padding: '8px 12px',
                          alignItems: 'center',
                          borderBottom: '1px solid var(--border)',
                          fontSize: '0.72rem',
                          background: isChecked ? 'rgba(186, 151, 49, 0.05)' : 'transparent',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const next = new Set(selectedRolloutProjects)
                            if (e.target.checked) next.add(proj.project_id)
                            else next.delete(proj.project_id)
                            setSelectedRolloutProjects(next)
                          }}
                          style={{ cursor: 'pointer' }}
                        />
                        <span style={{ fontWeight: 700 }}>{proj.project_name}</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{proj.current_bound_version}</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--accent, #BA9731)' }}>
                          {proj.target_version}
                        </span>
                        <span style={{ color: 'var(--muted-foreground)' }}>{proj.dependent_workflows_count} Workflows</span>
                        <div style={{ textAlign: 'right' }}>
                          {proj.is_adopted ? (
                            <button
                              type="button"
                              data-testid={`btn-rollback-${proj.project_id}`}
                              onClick={() => handleRollbackProject(proj.project_id)}
                              title="Roll back to previous configuration version"
                              style={{
                                background: 'transparent',
                                border: '1px solid var(--border)',
                                color: 'var(--muted-foreground)',
                                borderRadius: 4,
                                padding: '2px 6px',
                                fontSize: '0.62rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <RotateCcw size={10} />
                              <span>Rollback</span>
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.60rem', color: '#f59e0b', fontWeight: 600 }}>Pending</span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ) : activeTab === 'impact' ? (
            /* Dependency & Impact Analysis */
            <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                }}
              >
                <h2 style={{ fontSize: '0.96rem', fontWeight: 800, margin: '0 0 4px 0' }}>
                  Direct & Transitive Dependency Graph
                </h2>
                <p style={{ fontSize: '0.70rem', color: 'var(--muted-foreground)', margin: '0 0 16px 0' }}>
                  Full enterprise graph tracing which automation activities, HTTP connectors, and AI agents depend on <strong>{selectedApp.name}</strong>.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {impactData?.projects?.map((proj) => (
                    <div
                      key={proj.project_id}
                      style={{
                        padding: 12,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <FolderTree size={16} style={{ color: 'var(--accent, #BA9731)' }} />
                          <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{proj.project_name}</span>
                        </div>
                        <span style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                          Bound Version: <strong>{proj.current_bound_version}</strong>
                        </span>
                      </div>
                      <div style={{ marginTop: 8, paddingLeft: 24, fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>
                        ↳ {proj.dependent_workflows_count} dependent workflows • {proj.dependent_activities_count} connected activities
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Hardcoding Scanner (CFG-001, CFG-002) */
            <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div>
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 800, margin: 0 }}>
                      Configuration Standards & Hardcoding Scanner
                    </h2>
                    <p style={{ fontSize: '0.70rem', color: 'var(--muted-foreground)', margin: '2px 0 0 0' }}>
                      Automatically detects hardcoded URLs and file paths in automation definitions and matches them against registered applications.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="btn-scan-hardcoding"
                    onClick={handleScanHardcoding}
                    style={{
                      background: 'var(--accent, #BA9731)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 6,
                      padding: '6px 14px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Scan Active Flows
                  </button>
                </div>

                {analyzerFindings.length === 0 ? (
                  <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.74rem' }}>
                    Click "Scan Active Flows" to identify hardcoded URLs or executable paths.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {analyzerFindings.map((f, i) => (
                      <div
                        key={i}
                        data-testid="hardcoding-finding-row"
                        style={{
                          padding: 12,
                          borderRadius: 6,
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                          background: 'rgba(245, 158, 11, 0.05)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <AlertTriangle size={16} style={{ color: '#f59e0b' }} />
                          <div>
                            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)' }}>
                              [{f.rule_id}] {f.message}
                            </div>
                            <span style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                              Detected Value: <code style={{ color: 'var(--accent, #BA9731)' }}>{f.detected_value}</code>
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          style={{
                            background: 'var(--accent, #BA9731)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 4,
                            padding: '4px 10px',
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Convert to Application Ref
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Create Application Modal */}
      {showCreateModal && (
        <div
          data-testid="modal-create-application"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              width: 480,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 20,
              boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, margin: 0 }}>Register New Enterprise Application</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={16} />
              </button>
            </div>

            {createError && (
              <div style={{ padding: '8px 12px', borderRadius: 4, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontSize: '0.70rem', marginBottom: 12 }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateApplication}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: '0.66rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                  Application Display Name *
                </label>
                <input
                  type="text"
                  data-testid="input-app-name"
                  value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  placeholder="e.g. Core Banking System"
                  required
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '0.74rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: '0.66rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                    Application Key *
                  </label>
                  <input
                    type="text"
                    data-testid="input-app-key"
                    value={newAppKey}
                    onChange={(e) => setNewAppKey(e.target.value)}
                    placeholder="e.g. CORE_BANKING"
                    required
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      fontSize: '0.74rem',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.66rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                    Application Type
                  </label>
                  <select
                    value={newAppType}
                    onChange={(e) => setNewAppType(e.target.value as any)}
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      fontSize: '0.74rem',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                    }}
                  >
                    <option value="WEB">Web Application</option>
                    <option value="DESKTOP">Desktop Application</option>
                    <option value="API">API Application</option>
                    <option value="TERMINAL">Terminal Application</option>
                  </select>
                </div>
              </div>

              {newAppType === 'WEB' ? (
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: '0.66rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                    Base URL (e.g. https://portal.internal.corp)
                  </label>
                  <input
                    type="url"
                    data-testid="input-app-url"
                    value={newAppUrl}
                    onChange={(e) => setNewAppUrl(e.target.value)}
                    placeholder="https://banking.internal.corp"
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      fontSize: '0.74rem',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                    }}
                  />
                </div>
              ) : (
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: '0.66rem', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: 4 }}>
                    Executable Path (e.g. C:\Apps\app.exe)
                  </label>
                  <input
                    type="text"
                    value={newAppExec}
                    onChange={(e) => setNewAppExec(e.target.value)}
                    placeholder="C:\Program Files\Bank\client.exe"
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      fontSize: '0.74rem',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                    }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    color: 'var(--foreground)',
                    borderRadius: 4,
                    padding: '6px 12px',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="btn-submit-create-app"
                  style={{
                    background: 'var(--accent, #BA9731)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    padding: '6px 14px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save & Publish V1.0
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
export default ApplicationRegistry
