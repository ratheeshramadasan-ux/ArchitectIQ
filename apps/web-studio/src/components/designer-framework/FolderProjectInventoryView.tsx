import React, { useState, useEffect, useCallback } from 'react'
import {
  FolderOpen,
  Plus,
  Search,
  RotateCw,
  Workflow,
  Bot,
  AppWindow,
  MoreVertical,
  Edit2,
  Copy,
  ArrowRightLeft,
  Archive,
  History,
  Layers,
  ChevronRight,
  X,
  Trash2,
} from 'lucide-react'

export interface ProjectRecord {
  id: string
  name: string
  description?: string | null
  lifecycle_status: string
  operational_status?: string
  deployed_version?: string
  is_live?: boolean
  criticality: string
  version?: string
  created_at?: string
  updated_at?: string
  owner?: string
  workflow_count?: number
  artifact_counts?: {
    flow?: number
    agent?: number
    app?: number
    capture?: number
    document?: number
    knowledge?: number
    skills?: number
    test?: number
  }
}

export interface FolderProjectInventoryViewProps {
  tenant: string
  folder: {
    id: string
    name: string
    parent_folder_id?: string | null
    description?: string | null
  }
  parentPath?: string
  token: string
  onOpenProject: (project: ProjectRecord) => void
  onCreateFlowInProject: (project: ProjectRecord) => void
  showNotification: (msg: string, type?: 'info' | 'success' | 'error') => void
}

export const FolderProjectInventoryView: React.FC<FolderProjectInventoryViewProps> = ({
  tenant,
  folder,
  parentPath = 'Citibank Global',
  token,
  onOpenProject,
  onCreateFlowInProject,
  showNotification,
}) => {
  const [projects, setProjects] = useState<ProjectRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDesc, setNewProjectDesc] = useState('')
  const [newProjectCrit, setNewProjectCrit] = useState('MEDIUM')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Rename
  const [renameTarget, setRenameTarget] = useState<ProjectRecord | null>(null)
  const [renameName, setRenameName] = useState('')

  // Duplicate
  const [dupTarget, setDupTarget] = useState<ProjectRecord | null>(null)
  const [dupName, setDupName] = useState('')

  // Move
  const [moveTarget, setMoveTarget] = useState<ProjectRecord | null>(null)
  const [targetFolderId, setTargetFolderId] = useState('')
  const [availableFolders, setAvailableFolders] = useState<Array<{ id: string; name: string }>>([])

  // Versions
  const [versionTarget, setVersionTarget] = useState<ProjectRecord | null>(null)
  const [versionsList, setVersionsList] = useState<any[]>([])
  const [loadingVersions, setLoadingVersions] = useState(false)

  // Active action dropdown
  const [actionMenuOpenId, setActionMenuOpenId] = useState<string | null>(null)

  const fetchProjects = useCallback(async () => {
    if (!folder?.id) return
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/projects`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        const rawList = Array.isArray(data?.projects) ? data.projects : (Array.isArray(data) ? data : [])
        const mapped = rawList.map((p: any) => {
          const isLive = p.operational_status === 'Live' || p.lifecycle_status === 'LIVE' || (p.deployed_version && p.deployed_version !== 'Not Deployed')
          return {
            id: p.id,
            name: p.name,
            description: p.description,
            lifecycle_status: p.operational_status || p.lifecycle_status || (isLive ? 'LIVE' : 'NOT DEPLOYED'),
            operational_status: p.operational_status || (isLive ? 'Live' : 'Not Deployed'),
            deployed_version: p.deployed_version || 'Not Deployed',
            is_live: isLive,
            criticality: p.criticality || 'MEDIUM',
            version: p.design_version || p.version || 'v1.0.0 (Draft)',
            created_at: p.created_at || p.last_modified,
            updated_at: p.updated_at || p.last_modified,
            owner: p.owner || 'Admin',
            workflow_count: p.workflow_count || 0,
            artifact_counts: p.artifact_counts || {
              flow: 0,
              agent: 0,
              app: 0,
              capture: 0,
              document: 0,
              knowledge: 0,
              skills: 0,
              test: 0,
            },
          }
        })
        setProjects(mapped)
      } else {
        setProjects([])
      }
    } catch (err: any) {
      showNotification(err.message || 'Error fetching projects', 'error')
      setProjects([])
    } finally {
      setLoading(false)
    }
  }, [tenant, folder?.id, token, showNotification])

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  // Fetch folders for Move modal
  const fetchFoldersForMove = async () => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setAvailableFolders(data.filter((f: any) => f.id !== folder.id))
      }
    } catch {}
  }

  // Create Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProjectName.trim()) {
      showNotification('Project name is required', 'error')
      return
    }
    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          folder_id: folder.id,
          name: newProjectName.trim(),
          description: newProjectDesc.trim() || undefined,
          criticality: newProjectCrit,
        }),
      })
      if (res.ok) {
        const created = await res.json()
        showNotification(`Project '${created.name}' created successfully`, 'success')
        setIsCreateOpen(false)
        setNewProjectName('')
        setNewProjectDesc('')
        fetchProjects()
        onOpenProject(created)
      } else {
        const err = await res.json().catch(() => ({}))
        showNotification(err.detail || 'Failed to create project', 'error')
      }
    } catch (err: any) {
      showNotification(err.message || 'Error creating project', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Rename Project
  const handleRenameProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!renameTarget || !renameName.trim()) return
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${renameTarget.id}/rename`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: renameName.trim() }),
      })
      if (res.ok) {
        showNotification(`Project renamed to '${renameName.trim()}'`, 'success')
        setRenameTarget(null)
        fetchProjects()
      } else {
        const err = await res.json().catch(() => ({}))
        showNotification(err.detail || 'Rename failed', 'error')
      }
    } catch (err: any) {
      showNotification(err.message, 'error')
    }
  }

  // Duplicate Project
  const handleDuplicateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dupTarget || !dupName.trim()) return
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${dupTarget.id}/duplicate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: dupName.trim() }),
      })
      if (res.ok) {
        showNotification(`Project duplicated as '${dupName.trim()}'`, 'success')
        setDupTarget(null)
        fetchProjects()
      } else {
        const err = await res.json().catch(() => ({}))
        showNotification(err.detail || 'Duplicate failed', 'error')
      }
    } catch (err: any) {
      showNotification(err.message, 'error')
    }
  }

  // Move Project
  const handleMoveProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!moveTarget || !targetFolderId) return
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${moveTarget.id}/move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ destination_folder_id: targetFolderId }),
      })
      if (res.ok) {
        showNotification(`Project moved successfully`, 'success')
        setMoveTarget(null)
        fetchProjects()
      } else {
        const err = await res.json().catch(() => ({}))
        showNotification(err.detail || 'Move failed', 'error')
      }
    } catch (err: any) {
      showNotification(err.message, 'error')
    }
  }

  // Archive Project
  const handleArchiveProject = async (proj: ProjectRecord) => {
    if (!window.confirm(`Are you sure you want to archive project '${proj.name}'?`)) return
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${proj.id}/archive`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        showNotification(`Project '${proj.name}' archived`, 'success')
        fetchProjects()
      } else {
        showNotification('Archive failed', 'error')
      }
    } catch (err: any) {
      showNotification(err.message, 'error')
    }
  }

  // Delete Project (only available if version is not live)
  const handleDeleteProject = async (proj: ProjectRecord) => {
    if (proj.is_live) {
      showNotification(`Cannot delete project '${proj.name}': current version is LIVE`, 'error')
      return
    }

    if (!window.confirm(`Permanently delete project '${proj.name}' (${proj.version || 'Draft'})? This action cannot be undone.`)) {
      return
    }

    try {
      let res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${proj.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        res = await fetch(`/designer/projects/${proj.id}`, {
          method: 'DELETE',
        })
      }

      if (res.ok) {
        showNotification(`Project '${proj.name}' deleted successfully`, 'success')
        fetchProjects()
      } else {
        const errData = await res.json().catch(() => ({}))
        showNotification(errData.detail || errData.message || 'Delete project failed', 'error')
      }
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete project', 'error')
    }
  }

  // Delete specific version snapshot (only available if that specific version is not live)
  const handleDeleteSpecificVersion = async (v: any) => {
    if (!versionTarget) return
    const isVerLive = v.is_deployed || v.status === 'LIVE' || (versionTarget.is_live && v.version === versionTarget.version)
    if (isVerLive) {
      showNotification(`Cannot delete version '${v.version}': this specific version is LIVE`, 'error')
      return
    }

    if (!window.confirm(`Delete version snapshot '${v.version}' from version history?`)) {
      return
    }

    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${versionTarget.id}/versions/${encodeURIComponent(v.version)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        showNotification(`Version snapshot '${v.version}' deleted`, 'success')
        setVersionsList((prev) => prev.filter((item) => item.version !== v.version))
        fetchProjects()
      } else {
        const errData = await res.json().catch(() => ({}))
        showNotification(errData.detail || 'Failed to delete version snapshot', 'error')
      }
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete version', 'error')
    }
  }

  // Load Versions
  const handleOpenVersions = async (proj: ProjectRecord) => {
    setVersionTarget(proj)
    setLoadingVersions(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${proj.id}/versions`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        const list = Array.isArray(data) ? data : (Array.isArray(data?.versions) ? data.versions : [])
        setVersionsList(list)
      } else {
        setVersionsList([])
      }
    } catch {
      setVersionsList([])
    } finally {
      setLoadingVersions(false)
    }
  }

  const filtered = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div
      data-testid="folder-project-inventory-view"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        background: 'var(--background, #faf9f6)',
        color: 'var(--foreground, #1c1917)',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Header / Breadcrumb */}
      <div
        style={{
          padding: '16px 24px',
          borderBottom: '1px solid var(--border, #e7e5e4)',
          background: 'var(--card, #ffffff)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 14%, transparent)',
              color: 'var(--accent, #BA9731)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FolderOpen size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--foreground)' }}>
                {folder.name}
              </h2>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 12,
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                  color: 'var(--accent, #BA9731)',
                }}
              >
                {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--muted-foreground, #78716c)', marginTop: 2 }}>
              Path: {parentPath} / {folder.name}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Search */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--background, #faf9f6)',
              border: '1px solid var(--border, #e7e5e4)',
              borderRadius: 6,
              padding: '6px 10px',
              fontSize: '0.8rem',
            }}
          >
            <Search size={14} color="var(--muted-foreground)" />
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '0.78rem',
                color: 'var(--foreground)',
                width: 160,
              }}
            />
          </div>

          <button
            type="button"
            onClick={fetchProjects}
            title="Refresh Projects"
            style={{
              padding: '7px 10px',
              borderRadius: 6,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              color: 'var(--foreground)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <RotateCw size={13} className={loading ? 'spin' : ''} />
          </button>

          <button
            type="button"
            data-testid="create-project-btn"
            onClick={() => setIsCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 6,
              background: 'var(--primary, #18181b)',
              color: 'var(--primary-foreground, #ffffff)',
              fontSize: '0.8rem',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            }}
          >
            <Plus size={14} />
            <span>Create Project</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        {loading && projects.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--muted-foreground)' }}>
            <RotateCw size={24} className="spin" style={{ margin: '0 auto 12px', display: 'block' }} />
            <p style={{ fontSize: '0.85rem' }}>Loading folder projects...</p>
          </div>
        ) : filtered.length === 0 ? (
          /* Empty State */
          <div
            data-testid="create-first-project-empty"
            style={{
              padding: '60px 24px',
              textAlign: 'center',
              background: 'var(--card, #ffffff)',
              border: '1px dashed var(--border, #e7e5e4)',
              borderRadius: 12,
              maxWidth: 580,
              margin: '30px auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                color: 'var(--accent, #BA9731)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FolderOpen size={26} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--foreground)' }}>
                {search ? 'No projects match your search' : 'No projects in this folder yet'}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', maxWidth: 420, margin: '0 auto' }}>
                {search
                  ? 'Try clearing the search query to view all folder projects.'
                  : `Projects in '${folder.name}' organize automated flows, agents, apps, and enterprise studio artifacts.`}
              </p>
            </div>
            {!search && (
              <button
                type="button"
                data-testid="create-first-project-btn"
                onClick={() => setIsCreateOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 18px',
                  borderRadius: 6,
                  background: 'var(--primary, #18181b)',
                  color: 'var(--primary-foreground, #ffffff)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  marginTop: 6,
                }}
              >
                <Plus size={14} />
                <span>+ Create Your First Project</span>
              </button>
            )}
          </div>
        ) : (
          /* Project Inventory Table */
          <div
            style={{
              background: 'var(--card, #ffffff)',
              border: '1px solid var(--border, #e7e5e4)',
              borderRadius: 8,
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.78rem' }}>
              <thead>
                <tr
                  style={{
                    background: 'color-mix(in srgb, var(--background, #faf9f6) 60%, var(--card))',
                    borderBottom: '1px solid var(--border, #e7e5e4)',
                    color: 'var(--muted-foreground)',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    fontSize: '0.68rem',
                    letterSpacing: '0.03em',
                  }}
                >
                  <th style={{ padding: '10px 16px' }}>Project Name</th>
                  <th style={{ padding: '10px 12px' }}>Description</th>
                  <th style={{ padding: '10px 12px' }}>Version</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px' }}>Studio Artifacts</th>
                  <th style={{ padding: '10px 12px' }}>Criticality</th>
                  <th style={{ padding: '10px 12px' }}>Modified</th>
                  <th style={{ padding: '10px 16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((proj) => {
                  const arts = proj.artifact_counts || {}
                  const totalArts = Object.values(arts).reduce((a, b) => a + (b || 0), 0)

                  return (
                    <tr
                      key={proj.id}
                      data-testid={`project-row-${proj.id}`}
                      style={{
                        borderBottom: '1px solid color-mix(in srgb, var(--border) 50%, transparent)',
                        transition: 'background 0.12s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--accent) 5%, var(--card))')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Layers size={15} color="var(--accent, #BA9731)" />
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: 'var(--foreground)',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                              textAlign: 'left',
                              padding: 0,
                            }}
                            title="Click to open project"
                          >
                            {proj.name}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: '12px 12px', color: 'var(--muted-foreground)', maxWidth: 220 }}>
                        <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {proj.description || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 12px' }}>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '0.72rem',
                            padding: '2px 6px',
                            background: 'color-mix(in srgb, var(--border) 40%, transparent)',
                            borderRadius: 4,
                          }}
                        >
                          {proj.version || 'v1.0.0'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 12px' }}>
                        <span
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 4,
                            background:
                              proj.lifecycle_status === 'ACTIVE' || proj.lifecycle_status === 'Live'
                                ? 'color-mix(in srgb, #10b981 15%, transparent)'
                                : 'color-mix(in srgb, var(--border) 40%, transparent)',
                            color:
                              proj.lifecycle_status === 'ACTIVE' || proj.lifecycle_status === 'Live'
                                ? '#10b981'
                                : 'var(--muted-foreground)',
                            textTransform: 'uppercase',
                          }}
                        >
                          {proj.lifecycle_status || 'ACTIVE'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            title={`Flows: ${arts.flow || 0}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 2,
                              fontSize: '0.68rem',
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: 'color-mix(in srgb, #3b82f6 12%, transparent)',
                              color: '#3b82f6',
                            }}
                          >
                            <Workflow size={10} /> {arts.flow || 0}
                          </span>
                          <span
                            title={`Agents: ${arts.agent || 0}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 2,
                              fontSize: '0.68rem',
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: 'color-mix(in srgb, #8b5cf6 12%, transparent)',
                              color: '#8b5cf6',
                            }}
                          >
                            <Bot size={10} /> {arts.agent || 0}
                          </span>
                          <span
                            title={`Apps: ${arts.app || 0}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 2,
                              fontSize: '0.68rem',
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: 'color-mix(in srgb, #06b6d4 12%, transparent)',
                              color: '#06b6d4',
                            }}
                          >
                            <AppWindow size={10} /> {arts.app || 0}
                          </span>
                          <span
                            title={`Total Artifacts: ${totalArts}`}
                            style={{
                              fontSize: '0.68rem',
                              color: 'var(--muted-foreground)',
                              marginLeft: 2,
                            }}
                          >
                            ({totalArts} total)
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 12px' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--foreground)' }}>
                          {proj.criticality || 'TIER_2'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 12px', color: 'var(--muted-foreground)', fontSize: '0.72rem' }}>
                        {proj.updated_at ? new Date(proj.updated_at).toLocaleDateString() : 'Today'}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 4,
                              background: 'var(--primary)',
                              color: 'var(--primary-foreground)',
                              border: 'none',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                            title="Open Project"
                            data-testid={`open-project-btn-${proj.id}`}
                          >
                            <span>Open Project</span>
                            <ChevronRight size={11} />
                          </button>

                          <button
                            type="button"
                            data-testid="create-flow-btn"
                            onClick={() => onCreateFlowInProject(proj)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 4,
                              background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
                              color: 'var(--accent)',
                              border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                            title="Create Blank Flow"
                          >
                            <Plus size={11} />
                            <span>Flow</span>
                          </button>

                          <button
                            type="button"
                            data-testid={`project-actions-btn-${proj.id}`}
                            onClick={() => setActionMenuOpenId(actionMenuOpenId === proj.id ? null : proj.id)}
                            style={{
                              padding: '4px 6px',
                              borderRadius: 4,
                              background: 'transparent',
                              border: '1px solid var(--border)',
                              color: 'var(--foreground)',
                              cursor: 'pointer',
                              position: 'relative',
                            }}
                            title="More Project Actions"
                          >
                            <MoreVertical size={13} />
                          </button>

                          {/* Actions Dropdown */}
                          {actionMenuOpenId === proj.id && (
                            <div
                              style={{
                                position: 'absolute',
                                right: 30,
                                zIndex: 100,
                                background: 'var(--card)',
                                border: '1px solid var(--border)',
                                borderRadius: 6,
                                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                                padding: '4px 0',
                                minWidth: 150,
                                textAlign: 'left',
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActionMenuOpenId(null)
                                  setRenameTarget(proj)
                                  setRenameName(proj.name)
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  width: '100%',
                                  padding: '6px 12px',
                                  border: 'none',
                                  background: 'transparent',
                                  fontSize: '0.75rem',
                                  color: 'var(--foreground)',
                                  cursor: 'pointer',
                                }}
                              >
                                <Edit2 size={12} /> Rename
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionMenuOpenId(null)
                                  setDupTarget(proj)
                                  setDupName(`${proj.name}-copy`)
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  width: '100%',
                                  padding: '6px 12px',
                                  border: 'none',
                                  background: 'transparent',
                                  fontSize: '0.75rem',
                                  color: 'var(--foreground)',
                                  cursor: 'pointer',
                                }}
                              >
                                <Copy size={12} /> Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionMenuOpenId(null)
                                  setMoveTarget(proj)
                                  fetchFoldersForMove()
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  width: '100%',
                                  padding: '6px 12px',
                                  border: 'none',
                                  background: 'transparent',
                                  fontSize: '0.75rem',
                                  color: 'var(--foreground)',
                                  cursor: 'pointer',
                                }}
                              >
                                <ArrowRightLeft size={12} /> Move to Folder
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionMenuOpenId(null)
                                  handleOpenVersions(proj)
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  width: '100%',
                                  padding: '6px 12px',
                                  border: 'none',
                                  background: 'transparent',
                                  fontSize: '0.75rem',
                                  color: 'var(--foreground)',
                                  cursor: 'pointer',
                                }}
                              >
                                <History size={12} /> Version History
                              </button>
                              <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
                              <button
                                type="button"
                                onClick={() => {
                                  setActionMenuOpenId(null)
                                  handleArchiveProject(proj)
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  width: '100%',
                                  padding: '6px 12px',
                                  border: 'none',
                                  background: 'transparent',
                                  fontSize: '0.75rem',
                                  color: '#ef4444',
                                  cursor: 'pointer',
                                }}
                              >
                                <Archive size={12} /> Archive
                              </button>
                              {/* Delete option: ONLY available if that specific version is not live */}
                              {!proj.is_live && (
                                <button
                                  type="button"
                                  data-testid={`project-action-delete-${proj.id}`}
                                  onClick={() => {
                                    setActionMenuOpenId(null)
                                    handleDeleteProject(proj)
                                  }}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    width: '100%',
                                    padding: '6px 12px',
                                    border: 'none',
                                    background: 'transparent',
                                    fontSize: '0.75rem',
                                    color: '#dc2626',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                  }}
                                >
                                  <Trash2 size={12} /> Delete
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE PROJECT MODAL */}
      {isCreateOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: 'var(--card, #ffffff)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              width: 480,
              maxWidth: '90vw',
              padding: 24,
              boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Create New Project</h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Target Folder
                </label>
                <input
                  type="text"
                  disabled
                  value={`${parentPath} / ${folder.name}`}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'color-mix(in srgb, var(--border) 20%, transparent)',
                    color: 'var(--muted-foreground)',
                    fontSize: '0.78rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LC-Issuance-Pipeline"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: '0.82rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Business objective and scope of this automation project..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: '0.82rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  Criticality Tier
                </label>
                <select
                  value={newProjectCrit}
                  onChange={(e) => setNewProjectCrit(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: '0.82rem',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="CRITICAL">Tier 1 — Mission Critical</option>
                  <option value="HIGH">Tier 2 — High Priority</option>
                  <option value="MEDIUM">Tier 3 — Business Operational</option>
                  <option value="LOW">Tier 4 — General Productivity</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'transparent',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: '7px 16px',
                    borderRadius: 6,
                    border: 'none',
                    background: 'var(--primary)',
                    color: 'var(--primary-foreground)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isSubmitting ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RENAME MODAL */}
      {renameTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              width: 420,
              padding: 20,
            }}
          >
            <h4 style={{ margin: '0 0 12px 0' }}>Rename Project</h4>
            <form onSubmit={handleRenameProject} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="text"
                required
                value={renameName}
                onChange={(e) => setRenameName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" onClick={() => setRenameTarget(null)} style={{ padding: '6px 12px' }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '6px 14px',
                    background: 'var(--primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                  }}
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DUPLICATE MODAL */}
      {dupTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              width: 420,
              padding: 20,
            }}
          >
            <h4 style={{ margin: '0 0 12px 0' }}>Duplicate Project</h4>
            <form onSubmit={handleDuplicateProject} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="text"
                required
                value={dupName}
                onChange={(e) => setDupName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" onClick={() => setDupTarget(null)} style={{ padding: '6px 12px' }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '6px 14px',
                    background: 'var(--primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                  }}
                >
                  Duplicate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOVE MODAL */}
      {moveTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              width: 440,
              padding: 20,
            }}
          >
            <h4 style={{ margin: '0 0 12px 0' }}>Move Project to Another Folder</h4>
            <form onSubmit={handleMoveProject} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <select
                required
                value={targetFolderId}
                onChange={(e) => setTargetFolderId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  boxSizing: 'border-box',
                }}
              >
                <option value="">Select target destination folder...</option>
                {availableFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" onClick={() => setMoveTarget(null)} style={{ padding: '6px 12px' }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '6px 14px',
                    background: 'var(--primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                  }}
                >
                  Move Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERSION HISTORY DRAWER / MODAL */}
      {versionTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              width: 540,
              maxHeight: '80vh',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <History size={18} color="var(--accent)" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                  Version History — {versionTarget.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVersionTarget(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loadingVersions ? (
                <div style={{ padding: 24, textAlign: 'center' }}>Loading version ledger...</div>
              ) : versionsList.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)' }}>
                  No published version snapshots recorded yet. Working draft is current.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {versionsList.map((v) => (
                    <div
                      key={v.id || v.version}
                      style={{
                        padding: '10px 14px',
                        background: 'color-mix(in srgb, var(--background) 50%, var(--card))',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>
                          {v.version} — {v.commit_message || v.notes || 'Revision snapshot'}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                          {v.created_at ? new Date(v.created_at).toLocaleString() : 'Current'} • by {v.author || v.author_email || 'Author'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background:
                              v.is_deployed || v.status === 'LIVE'
                                ? 'color-mix(in srgb, #10b981 15%, transparent)'
                                : 'color-mix(in srgb, var(--border) 40%, transparent)',
                            color: v.is_deployed || v.status === 'LIVE' ? '#10b981' : 'var(--muted-foreground)',
                          }}
                        >
                          {v.is_deployed || v.status === 'LIVE' ? 'LIVE' : (v.status || 'DRAFT')}
                        </span>
                        {/* Delete option: ONLY available if this specific version is not live */}
                        {!(v.is_deployed || v.status === 'LIVE' || (versionTarget.is_live && v.version === versionTarget.version)) && (
                          <button
                            type="button"
                            data-testid={`delete-version-btn-${v.version}`}
                            onClick={() => handleDeleteSpecificVersion(v)}
                            title="Delete this snapshot version"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '2px 6px',
                              borderRadius: 4,
                              border: '1px solid color-mix(in srgb, #dc2626 30%, transparent)',
                              background: 'transparent',
                              color: '#dc2626',
                              fontSize: '0.65rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={11} /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setVersionTarget(null)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
