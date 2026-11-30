import React, { useState, useEffect, useMemo } from 'react'
import {
  Workflow,
  Video,
  Bot,
  Layers,
  FileText,
  BookOpen,
  Sparkles,
  CheckSquare,
  Plus,
  Search,
  FolderOpen,
  ArrowRight,
  FileCode,
  X,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import type { StudioId } from './StudioAdapter'

export interface ProjectFileArtifact {
  id: string
  name: string
  file_name?: string
  file_extension?: string
  studio_id: StudioId
  kind: string
  version: number
  status: string
  folder_path?: string
  description?: string
  tenant_id?: string
  project_id?: string
  project_name?: string
  definition?: any
  updated_at?: string
}

interface ProjectFilesOverviewProps {
  tenant: string
  project: {
    id: string
    name: string
    description?: string
    folder_id?: string
    status?: string
    created_at?: string
    updated_at?: string
  }
  activeStudioId: StudioId
  token?: string
  onOpenFile: (artifact: ProjectFileArtifact) => void
  onCreateFile: (studioId: StudioId, name: string, kind?: string) => void
  onCloseProject: () => void
  showNotification: (msg: string) => void
}

const STUDIO_METADATA: Record<
  StudioId,
  { name: string; extension: string; icon: React.ElementType; color: string; bg: string }
> = {
  flow: {
    name: 'Flow Studio',
    extension: '.flow.json',
    icon: Workflow,
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.1)',
  },
  capture: {
    name: 'Process Capture Studio',
    extension: '.capture.json',
    icon: Video,
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.1)',
  },
  agent: {
    name: 'Agent Studio',
    extension: '.agent.json',
    icon: Bot,
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.1)',
  },
  app: {
    name: 'App Studio',
    extension: '.app.json',
    icon: Layers,
    color: '#06b6d4',
    bg: 'rgba(6, 182, 212, 0.1)',
  },
  document: {
    name: 'Document Studio',
    extension: '.schema.json',
    icon: FileText,
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.1)',
  },
  knowledge: {
    name: 'Knowledge Studio',
    extension: '.kb.json',
    icon: BookOpen,
    color: '#ec4899',
    bg: 'rgba(236, 72, 153, 0.1)',
  },
  skills: {
    name: 'Skills Studio',
    extension: '.skill.json',
    icon: Sparkles,
    color: '#eab308',
    bg: 'rgba(234, 179, 8, 0.1)',
  },
  test: {
    name: 'Test Studio',
    extension: '.test.json',
    icon: CheckSquare,
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.1)',
  },
}

export const ProjectFilesOverview: React.FC<ProjectFilesOverviewProps> = ({
  tenant,
  project,
  activeStudioId: _activeStudioId,
  token: _token,
  onOpenFile,
  onCreateFile,
  onCloseProject,
  showNotification,
}) => {
  const [files, setFiles] = useState<ProjectFileArtifact[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStudioFilter, setSelectedStudioFilter] = useState<string>('all')
  const [isNewFileModalOpen, setIsNewFileModalOpen] = useState(false)
  const [newFileStudio, setNewFileStudio] = useState<StudioId>('flow')
  const [newFileName, setNewFileName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadFiles = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/designer/artifacts?project_id=${project.id}&tenant_id=${tenant}&include_demo=false`)
      if (res.ok) {
        const data = await res.json()
        const rawList = data.artifacts || []
        const mappedList: ProjectFileArtifact[] = rawList.map((item: any) => {
          const sId: StudioId = item.studio_id || item.studioId || 'flow'
          const meta = STUDIO_METADATA[sId] || STUDIO_METADATA.flow
          const ext = item.file_extension || meta.extension
          const fileName = item.file_name || (item.name.endsWith(ext) ? item.name : `${item.name}${ext}`)
          return {
            id: item.id,
            name: item.name,
            file_name: fileName,
            file_extension: ext,
            studio_id: sId,
            kind: item.kind || 'flow',
            version: item.version || 1,
            status: item.status || 'DRAFT',
            folder_path: item.folder_path,
            description: item.description,
            tenant_id: item.tenant_id,
            project_id: item.project_id || project.id,
            project_name: project.name,
            definition: item.definition,
            updated_at: item.updated_at || item.created_at,
          }
        })
        setFiles(mappedList)
      } else {
        setFiles([])
      }
    } catch (e) {
      console.error('Failed to load project files:', e)
      setFiles([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadFiles()
  }, [project.id, tenant])

  const filteredFiles = useMemo(() => {
    return files.filter((f) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (f.file_name && f.file_name.toLowerCase().includes(searchQuery.toLowerCase()))
      const matchesStudio =
        selectedStudioFilter === 'all' || f.studio_id === selectedStudioFilter
      return matchesSearch && matchesStudio
    })
  }, [files, searchQuery, selectedStudioFilter])

  const studioCounts = useMemo(() => {
    const counts: Record<string, number> = { all: files.length }
    for (const f of files) {
      counts[f.studio_id] = (counts[f.studio_id] || 0) + 1
    }
    return counts
  }, [files])

  const handleDeleteFile = async (file: ProjectFileArtifact) => {
    if (!confirm(`Are you sure you want to permanently delete '${file.name}' (${file.file_name})?`)) return
    try {
      const res = await fetch(`/designer/artifacts/${file.id}`, { method: 'DELETE' })
      if (res.ok) {
        showNotification(`Deleted '${file.name}'`)
        setFiles((prev) => prev.filter((f) => f.id !== file.id))
      } else {
        showNotification('Failed to delete file')
      }
    } catch (e) {
      console.error(e)
      showNotification('Error deleting file')
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFileName.trim()) {
      showNotification('Please enter a valid file name.')
      return
    }
    setIsSubmitting(true)
    try {
      onCreateFile(newFileStudio, newFileName.trim())
      setIsNewFileModalOpen(false)
      setNewFileName('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      data-testid="project-files-overview"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: 'var(--background)',
        color: 'var(--foreground)',
        overflowY: 'auto',
        fontFamily: 'var(--font-main)',
      }}
    >
      {/* 1. Project Header Banner */}
      <div
        style={{
          padding: '24px 32px',
          background: 'var(--card)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 24,
        }}
      >
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.72rem',
              color: 'var(--muted-foreground)',
              marginBottom: 6,
            }}
          >
            <FolderOpen size={13} />
            <span>Folder / Citibank Global / Trade Finance</span>
            <span>&rsaquo;</span>
            <span style={{ fontWeight: 700, color: 'var(--foreground)' }}>{project.name}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, color: 'var(--foreground)' }}>
              {project.name}
            </h1>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 4,
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#10b981',
                border: '1px solid #10b981',
              }}
            >
              {project.status || 'ACTIVE'}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                color: 'var(--muted-foreground)',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <FileCode size={13} />
              {files.length} {files.length === 1 ? 'file' : 'files'}
            </span>
          </div>

          <p style={{ margin: '8px 0 0 0', fontSize: '0.8rem', color: 'var(--muted-foreground)', maxWidth: 640 }}>
            {project.description || 'Enterprise project containing workflows, desktop captures, AI agents, and solution assets.'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={loadFiles}
            title="Refresh files"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '7px 12px',
              fontSize: '0.74rem',
              fontWeight: 600,
              color: 'var(--foreground)',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            type="button"
            data-testid="create-project-file-btn"
            onClick={() => setIsNewFileModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--accent, #BA9731)',
              border: 'none',
              borderRadius: 6,
              padding: '7px 14px',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: '#000',
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            New File / Artifact
          </button>

          <button
            type="button"
            onClick={onCloseProject}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '7px 12px',
              fontSize: '0.74rem',
              fontWeight: 600,
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
            }}
          >
            Close Project
          </button>
        </div>
      </div>

      {/* 2. Controls & Studio Filter Bar */}
      <div
        style={{
          padding: '12px 32px',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--foreground) 2%, var(--background))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        {/* Studio Filter Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedStudioFilter('all')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 10px',
              borderRadius: 20,
              fontSize: '0.72rem',
              fontWeight: selectedStudioFilter === 'all' ? 800 : 500,
              background: selectedStudioFilter === 'all' ? 'var(--foreground)' : 'var(--card)',
              color: selectedStudioFilter === 'all' ? 'var(--background)' : 'var(--muted-foreground)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
            }}
          >
            <span>All Files</span>
            <span style={{ opacity: 0.8, fontSize: '0.66rem' }}>({files.length})</span>
          </button>

          {(Object.keys(STUDIO_METADATA) as StudioId[]).map((sId) => {
            const meta = STUDIO_METADATA[sId]
            const Icon = meta.icon
            const count = studioCounts[sId] || 0
            const isSel = selectedStudioFilter === sId
            return (
              <button
                key={sId}
                type="button"
                onClick={() => setSelectedStudioFilter(sId)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 10px',
                  borderRadius: 20,
                  fontSize: '0.72rem',
                  fontWeight: isSel ? 800 : 500,
                  background: isSel ? meta.bg : 'var(--card)',
                  color: isSel ? meta.color : 'var(--muted-foreground)',
                  border: isSel ? `1px solid ${meta.color}` : '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <Icon size={12} color={meta.color} />
                <span>{meta.name}</span>
                {count > 0 && <span style={{ opacity: 0.9, fontWeight: 700 }}>({count})</span>}
              </button>
            )
          })}
        </div>

        {/* Search Bar */}
        <div style={{ position: 'relative', width: 260 }}>
          <Search
            size={13}
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-foreground)' }}
          />
          <input
            type="text"
            placeholder="Search project files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 10px 6px 30px',
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: 'var(--card)',
              color: 'var(--foreground)',
              fontSize: '0.74rem',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* 3. Files List Content */}
      <div style={{ padding: '24px 32px', flex: 1 }}>
        {isLoading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.8rem' }}>
            Loading project files...
          </div>
        ) : filteredFiles.length === 0 ? (
          <div
            data-testid="project-files-empty-state"
            style={{
              padding: 48,
              textAlign: 'center',
              border: '1px dashed var(--border)',
              borderRadius: 12,
              background: 'var(--card)',
              maxWidth: 580,
              margin: '32px auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'rgba(186, 151, 49, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent, #BA9731)',
              }}
            >
              <FileCode size={24} />
            </div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--foreground)' }}>
              {searchQuery || selectedStudioFilter !== 'all'
                ? 'No matching files found'
                : 'No files or artifacts created in this project yet'}
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted-foreground)', maxWidth: 420 }}>
              {searchQuery || selectedStudioFilter !== 'all'
                ? 'Try adjusting your search query or studio filter.'
                : 'Create your first Flow, Capture Session, AI Agent, or other artifact to begin designing.'}
            </p>
            <button
              type="button"
              onClick={() => setIsNewFileModalOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--accent, #BA9731)',
                border: 'none',
                borderRadius: 6,
                padding: '8px 16px',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: '#000',
                cursor: 'pointer',
                marginTop: 8,
              }}
            >
              <Plus size={14} />
              Create First File
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
              gap: 16,
            }}
          >
            {filteredFiles.map((file) => {
              const meta = STUDIO_METADATA[file.studio_id] || STUDIO_METADATA.flow
              const StudioIcon = meta.icon

              return (
                <div
                  key={file.id}
                  data-testid={`project-file-card-${file.id}`}
                  style={{
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    transition: 'border-color 0.15s ease, transform 0.15s ease',
                  }}
                >
                  {/* Card Top: Studio Badge & Status */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: meta.bg,
                        border: `1px solid ${meta.color}40`,
                        color: meta.color,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                      }}
                    >
                      <StudioIcon size={12} color={meta.color} />
                      <span>{meta.name}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          fontSize: '0.64rem',
                          fontFamily: 'var(--font-mono)',
                          padding: '1px 6px',
                          borderRadius: 4,
                          background: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                          color: 'var(--muted-foreground)',
                          fontWeight: 600,
                        }}
                      >
                        v{file.version}
                      </span>
                      <span
                        style={{
                          fontSize: '0.64rem',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 4,
                          background:
                            file.status === 'PUBLISHED'
                              ? 'rgba(16, 185, 129, 0.15)'
                              : 'rgba(245, 158, 11, 0.15)',
                          color: file.status === 'PUBLISHED' ? '#10b981' : '#f59e0b',
                        }}
                      >
                        {file.status}
                      </span>
                    </div>
                  </div>

                  {/* Card Middle: File Name and Ext */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <FileCode size={15} color="var(--accent, #BA9731)" />
                      <span style={{ fontWeight: 800, fontSize: '0.86rem', color: 'var(--foreground)' }}>
                        {file.file_name}
                      </span>
                    </div>
                    {file.description && (
                      <p
                        style={{
                          margin: '4px 0 0 0',
                          fontSize: '0.72rem',
                          color: 'var(--muted-foreground)',
                          lineHeight: 1.35,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}
                      >
                        {file.description}
                      </p>
                    )}
                  </div>

                  {/* Card Bottom: Actions */}
                  <div
                    style={{
                      borderTop: '1px solid var(--border)',
                      paddingTop: 10,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 'auto',
                    }}
                  >
                    <span style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' }}>
                      Format: {file.file_extension}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        data-testid={`delete-file-btn-${file.id}`}
                        onClick={() => handleDeleteFile(file)}
                        title={`Delete ${file.name}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 28,
                          height: 28,
                          borderRadius: 5,
                          border: '1px solid var(--border)',
                          background: 'transparent',
                          color: '#ef4444',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>

                      <button
                        type="button"
                        data-testid={`open-file-btn-${file.id}`}
                        onClick={() => onOpenFile(file)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          background: 'var(--accent, #BA9731)',
                          color: '#000',
                          border: 'none',
                          borderRadius: 5,
                          padding: '6px 12px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <span>Open in {meta.name.replace(' Studio', '')}</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 4. New File Modal */}
      {isNewFileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 520,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={16} color="var(--accent, #BA9731)" />
                <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800 }}>
                  Create New Artifact in {project.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewFileModalOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--muted-foreground)',
                  cursor: 'pointer',
                  fontSize: '1rem',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Target Studio Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: 8 }}>
                  Target Studio & File Format
                </label>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 8,
                  }}
                >
                  {(Object.keys(STUDIO_METADATA) as StudioId[]).map((sId) => {
                    const meta = STUDIO_METADATA[sId]
                    const Icon = meta.icon
                    const isSel = newFileStudio === sId
                    return (
                      <div
                        key={sId}
                        onClick={() => setNewFileStudio(sId)}
                        data-testid={`select-studio-option-${sId}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: isSel ? `2px solid ${meta.color}` : '1px solid var(--border)',
                          background: isSel ? meta.bg : 'var(--background)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <Icon size={16} color={meta.color} />
                        <div>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--foreground)' }}>
                            {meta.name}
                          </div>
                          <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' }}>
                            *{meta.extension}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* File Name */}
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                  File Name
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="text"
                    required
                    placeholder={`e.g. OrderApproval${STUDIO_METADATA[newFileStudio].extension}`}
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                      fontSize: '0.78rem',
                      outline: 'none',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--muted-foreground)',
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '8px 10px',
                    }}
                  >
                    {STUDIO_METADATA[newFileStudio].extension}
                  </span>
                </div>
              </div>

              {/* Modal Actions */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 8,
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsNewFileModalOpen(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'transparent',
                    color: 'var(--muted-foreground)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-testid="submit-create-artifact-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: 'none',
                    background: 'var(--accent, #BA9731)',
                    color: '#000',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    opacity: isSubmitting ? 0.7 : 1,
                  }}
                >
                  <Plus size={14} />
                  <span>{isSubmitting ? 'Creating...' : 'Create & Open File'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
