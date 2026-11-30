import { AssistedScheduleBuilderModal } from '../scheduling/AssistedScheduleBuilderModal'
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
  Workflow,
  Bot,
  FileText,
  Database,
  AppWindow,
  Video,
  Wrench,
  FlaskConical,
  Folder as FolderIcon,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  RefreshCw,
  Info,
  Plus,
  Trash2,
  Edit3,
  Download,
  Settings,
  X,
  FileCode,
  Building2,
  Briefcase,
  Layers,
  FolderGit2,
  Copy,
  MoreVertical,
  ArrowRightLeft,
  Archive,
  RotateCcw,
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
} from 'lucide-react'
import type { StudioId, StudioArtifact } from './StudioAdapter'

export interface UniversalProjectExplorerProps {
  tenantId: string
  currentProjectId?: string
  currentEnv?: string
  activeStudioId: StudioId
  activeArtifactId?: string
  defaultViewMode?: 'projects' | 'studios'
  onSelectArtifact: (artifact: StudioArtifact) => void
  onDragStartArtifact?: (e: React.DragEvent, artifact: StudioArtifact) => void
  onSelectFolder?: (folder: FolderItem) => void
  onSelectProject?: (project: ProjectItem, folderId: string) => void
  onFoldersLoaded?: (folders: FolderItem[]) => void
  selectedFolderId?: string
  selectedProjectId?: string
  onClose?: () => void
}

export interface ProjectItem {
  id: string
  name: string
  lifecycle_status: string
  criticality: string
  workflow_count: number
}

export interface FolderItem {
  id: string
  name: string
  environment_name?: string
  parent_folder_id?: string | null
  description?: string | null
  projects: ProjectItem[]
  subfolders?: FolderItem[]
}

const CANONICAL_EXTENSIONS: Record<StudioId, string> = {
  flow: '.flow.json',
  capture: '.capture.json',
  agent: '.agent.json',
  app: '.app.json',
  document: '.schema.json',
  knowledge: '.kb.json',
  skills: '.skill.json',
  test: '.test.json',
}

const STUDIO_OPTIONS: Array<{ id: StudioId; label: string; icon: any; ext: string }> = [
  { id: 'flow', label: 'Flow', icon: Workflow, ext: '.aiqflow' },
  { id: 'capture', label: 'Capture', icon: Video, ext: '.aiqprocess' },
  { id: 'agent', label: 'Agent', icon: Bot, ext: '.aiqagent' },
  { id: 'app', label: 'App', icon: AppWindow, ext: '.aiqapp' },
  { id: 'document', label: 'Document', icon: FileText, ext: '.aiqdoc' },
  { id: 'knowledge', label: 'Knowledge', icon: Database, ext: '.aiqknowledge' },
  { id: 'skills', label: 'Skill', icon: Wrench, ext: '.aiqskill' },
  { id: 'test', label: 'Test', icon: FlaskConical, ext: '.aiqtest' },
]

const getStudioDisplayName = (id: StudioId): string => {
  const match = STUDIO_OPTIONS.find((s) => s.id === id)
  return match ? match.label : id.charAt(0).toUpperCase() + id.slice(1)
}

export const UniversalProjectExplorer: React.FC<UniversalProjectExplorerProps> = ({
  tenantId,
  currentProjectId,
  currentEnv: _currentEnv = 'DEV',
  activeStudioId,
  activeArtifactId,
  defaultViewMode = 'projects',
  onSelectArtifact,
  onDragStartArtifact,
  onSelectFolder,
  onSelectProject,
  onFoldersLoaded,
  selectedFolderId,
  selectedProjectId,
  onClose,
}) => {
  const [artifacts, setArtifacts] = useState<StudioArtifact[]>([])
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [tenantName, setTenantName] = useState<string>('Banking Operations')
  const [loading, setLoading] = useState<boolean>(true)
  const [search, setSearch] = useState('')
  const [filterStudio, setFilterStudio] = useState<string>('ALL')
  const [viewMode, setViewMode] = useState<'projects' | 'studios'>(defaultViewMode)
  const [includeDemo, setIncludeDemo] = useState<boolean>(false)
  const [scheduleBuilderModal, setScheduleBuilderModal] = useState<{ isOpen: boolean; projectId?: string; folderId?: string } | null>(null)


  // Tree expansion map: keyed by node id
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    'node-org': true,
    'node-tenant': true,
    'cat-flow': true,
    'cat-capture': true,
    'cat-agent': true,
    'cat-app': true,
  })

  const [hoveredArtifactId, setHoveredArtifactId] = useState<string | null>(null)
  const [selectedProvenance, setSelectedProvenance] = useState<Record<string, any> | null>(null)

  // Creation Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [createStudio, setCreateStudio] = useState<StudioId>(activeStudioId || 'flow')
  const [createName, setCreateName] = useState('')
  const [createFolder, setCreateFolder] = useState('/Workflows')
  const [createDescription, setCreateDescription] = useState('')
  const [createTemplate] = useState('empty')
  const [createTargetProjectId, setCreateTargetProjectId] = useState<string>(
    currentProjectId && !currentProjectId.startsWith('proj-')
      ? currentProjectId
      : ''
  )
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false)

  // Rename Modal State
  const [renameTarget, setRenameTarget] = useState<StudioArtifact | null>(null)
  const [renameNewName, setRenameNewName] = useState('')
  const [isSubmittingRename, setIsSubmittingRename] = useState(false)

  // Config / Metadata Modal State
  const [configTarget, setConfigTarget] = useState<StudioArtifact | null>(null)
  const [configDescription, setConfigDescription] = useState('')
  const [configStatus, setConfigStatus] = useState('DRAFT')
  const [configFolder, setConfigFolder] = useState('')
  const [isSubmittingConfig, setIsSubmittingConfig] = useState(false)

  // Show Archived Folders Toggle
  const [showArchived, setShowArchived] = useState<boolean>(false)

  // Folder hover & context menu state
  const [hoveredFolderId, setHoveredFolderId] = useState<string | null>(null)
  const [folderContextMenu, setFolderContextMenu] = useState<{
    isOpen: boolean
    x: number
    y: number
    folder: FolderItem
  } | null>(null)
  const [isSubmenuOpen, setIsSubmenuOpen] = useState(false)
  const [newProjectModal, setNewProjectModal] = useState<{
    isOpen: boolean
    folder: FolderItem
    studioId: StudioId
  } | null>(null)
  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDesc, setNewProjectDesc] = useState('')
  const [newProjectStudio, setNewProjectStudio] = useState<StudioId>('flow')
  const [isSubmittingProject, setIsSubmittingProject] = useState(false)

  const handleOpenNewProjectModal = useCallback((folder: FolderItem, studioId: StudioId) => {
    setNewProjectModal({ isOpen: true, folder, studioId })
    setNewProjectName('')
    setNewProjectDesc('')
    setNewProjectStudio(studioId)
    setIsSubmenuOpen(false)
  }, [])

  const handleCreateNewProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProjectModal || !newProjectName.trim()) return

    setIsSubmittingProject(true)
    try {
      const token = localStorage.getItem('access_token') || localStorage.getItem('token') || ''
      const authHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      }

      // 1. Create project entity via /designer/projects or control-plane endpoint
      let res = await fetch('/designer/projects', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          folder_id: newProjectModal.folder.id,
          name: newProjectName.trim(),
          description: newProjectDesc.trim() || undefined,
          criticality: 'MEDIUM',
          tenant_id: tenantId,
        }),
      })

      if (!res.ok) {
        res = await fetch(`/api/v1/tenants/${tenantId}/control-plane/projects`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            folder_id: newProjectModal.folder.id,
            name: newProjectName.trim(),
            description: newProjectDesc.trim() || undefined,
            criticality: 'MEDIUM',
          }),
        })
      }

      let projectId = ''
      let createdProj: any = null
      if (res.ok) {
        createdProj = await res.json()
        projectId = createdProj.id
      } else {
        const errorData = await res.json().catch(() => ({}))
        const errorMsg = errorData.detail || errorData.message || 'Failed to create project on server.'
        console.error('Project creation failed on server:', errorMsg)
        setIsSubmittingProject(false)
        return
      }

      // 2. Create initial artifact of the selected studio type under this project
      const ext = CANONICAL_EXTENSIONS[newProjectStudio] || '.flow.json'
      const artName = `${newProjectName.trim()}${ext.replace('.json', '')}`
      const artRes = await fetch('/designer/artifacts', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: artName,
          studio_id: newProjectStudio,
          kind: newProjectStudio,
          description: newProjectDesc.trim() || `${newProjectStudio.toUpperCase()} artifact for ${newProjectName.trim()}`,
          folder_path: `/${newProjectModal.folder.name}`,
          project_id: projectId,
          tenant_id: tenantId,
        }),
      })

      if (artRes.ok) {
        const artData = await artRes.json()
        if (artData.artifact) {
          const newArt: StudioArtifact = {
            id: artData.artifact.id,
            name: artData.artifact.name,
            fileName: artData.artifact.file_name,
            fileExtension: artData.artifact.file_extension,
            studioId: artData.artifact.studio_id as StudioId,
            kind: artData.artifact.kind,
            version: artData.artifact.version,
            status: artData.artifact.status,
            folderPath: artData.artifact.folder_path,
            description: artData.artifact.description,
            projectId: projectId,
            projectName: newProjectName.trim(),
          }
          setArtifacts((prev) => [newArt, ...prev])
          onSelectArtifact(newArt)
        }
      }

      // 3. Reload tree to reflect new project under folder
      await loadData()

      // 4. Expand folder and project
      setExpandedNodes((prev) => ({
        ...prev,
        [`node-folder-${newProjectModal.folder.id}`]: true,
        [`node-project-${projectId}`]: true,
      }))

      onSelectFolder?.(newProjectModal.folder)
      if (createdProj) {
        onSelectProject?.(createdProj, newProjectModal.folder.id)
      }

      setNewProjectModal(null)
      onClose?.()
      window.dispatchEvent(new CustomEvent('architectiq:collapse_project_explorer'))
    } catch (err) {
      console.error('Failed to create project:', err)
    } finally {
      setIsSubmittingProject(false)
    }
  }

  // Drag and drop state
  const [draggedFolder, setDraggedFolder] = useState<FolderItem | null>(null)
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null)
  const [isDragValid, setIsDragValid] = useState<boolean>(true)
  const dragHoverTimerRef = useRef<any>(null)

  // Move To Modal State
  const [moveModal, setMoveModal] = useState<{
    isOpen: boolean
    sourceFolder: FolderItem | null
    destinationFolderId: string | null
  } | null>(null)
  const [moveAnalysis, setMoveAnalysis] = useState<{
    loading: boolean
    error: string | null
    data: any | null
  }>({ loading: false, error: null, data: null })
  const [isSubmittingMove, setIsSubmittingMove] = useState(false)

  // Duplicate Folder Modal State
  const [duplicateModal, setDuplicateModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
  } | null>(null)
  const [duplicateName, setDuplicateName] = useState('')
  const [duplicateIncludeSubfolders, setDuplicateIncludeSubfolders] = useState(true)
  const [duplicateIncludeProjects, setDuplicateIncludeProjects] = useState(true)
  const [duplicateIncludeWorkflows, setDuplicateIncludeWorkflows] = useState(true)
  const [duplicateIncludeAssets, setDuplicateIncludeAssets] = useState(true)
  const [duplicateIncludeSchedules, setDuplicateIncludeSchedules] = useState(false)
  const [isSubmittingDuplicate, setIsSubmittingDuplicate] = useState(false)

  // Archive Folder Modal State
  const [archiveModal, setArchiveModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
  } | null>(null)
  const [isSubmittingArchive, setIsSubmittingArchive] = useState(false)



  useEffect(() => {
    const handleGlobalClick = () => setFolderContextMenu(null)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFolderContextMenu(null)
      }
    }
    window.addEventListener('click', handleGlobalClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('click', handleGlobalClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Synchronize create studio default with active studio
  useEffect(() => {
    if (activeStudioId) {
      setCreateStudio(activeStudioId)
      if (activeStudioId === 'flow') setCreateFolder('/Workflows')
      else if (activeStudioId === 'capture') setCreateFolder('/Captures')
      else if (activeStudioId === 'agent') setCreateFolder('/Agents')
      else if (activeStudioId === 'app') setCreateFolder('/Apps')
      else if (activeStudioId === 'document') setCreateFolder('/Schemas')
      else if (activeStudioId === 'knowledge') setCreateFolder('/Knowledge')
      else if (activeStudioId === 'skills') setCreateFolder('/Skills')
      else if (activeStudioId === 'test') setCreateFolder('/Tests')
    }
  }, [activeStudioId])

  // Fetch genuine folders and artifacts from backend API
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (tenantId) params.set('tenant_id', tenantId)
      if (includeDemo) params.set('include_demo', 'true')
      if (showArchived) params.set('include_archived', 'true')

      const [foldersRes, artifactsRes] = await Promise.all([
        fetch(`/designer/folders?${params.toString()}`),
        fetch(`/designer/artifacts?${params.toString()}`),
      ])

      if (foldersRes.ok) {
        const fData = await foldersRes.json()
        const fetchedTree: FolderItem[] = fData.tree || fData.folders || []
        setFolders(fetchedTree)
        onFoldersLoaded?.(fetchedTree)
        if (fData.tenant_name) setTenantName(fData.tenant_name)

        // Auto-expand loaded folders
        setExpandedNodes((prev) => {
          const next: Record<string, boolean> = { ...prev, 'node-org': true, 'node-tenant': true }
          for (const f of fetchedTree) {
            next[`node-folder-${f.id}`] = true
            for (const p of f.projects || []) {
              next[`node-project-${p.id}`] = true
            }
          }
          return next
        })
      }

      if (artifactsRes.ok) {
        const aData = await artifactsRes.json()
        const fetched: StudioArtifact[] = (aData.artifacts || []).map((item: any) => {
          const sId = (item.studio_id || 'flow') as StudioId
          const ext = item.file_extension || CANONICAL_EXTENSIONS[sId] || '.flow.json'
          const fName = item.file_name || (item.name.endsWith(ext) ? item.name : `${item.name}${ext}`)
          return {
            id: item.id,
            studioId: sId,
            kind: item.kind || sId,
            name: item.name,
            fileName: fName,
            fileExtension: ext,
            version: item.version || 1,
            status: item.status || 'DRAFT',
            folderPath: item.folder_path || '/Workflows',
            description: item.description || '',
            projectId: item.project_id || undefined,
            projectName: item.project_name || undefined,
            provenance: item.provenance || {
              data_source: 'db:workflow_definitions',
              record_id: item.id,
              tenant_id: tenantId,
              lifecycle_status: item.status || 'DRAFT',
              is_demo: false,
            },
          }
        })
        setArtifacts(fetched)
      }
    } catch (err) {
      console.warn('Failed to fetch designer folders and artifacts:', err)
    } finally {
      setLoading(false)
    }
  }, [tenantId, includeDemo, showArchived])

  useEffect(() => {
    loadData()
  }, [loadData])

  const toggleNode = (nodeKey: string) => {
    setExpandedNodes((prev) => ({ ...prev, [nodeKey]: !prev[nodeKey] }))
  }

  const handleDragStart = (e: React.DragEvent, artifact: StudioArtifact) => {
    const nodePayload = {
      type: artifact.kind === 'agent' ? 'AI_AGENT' : artifact.kind === 'reusable_module' ? 'REUSE' : 'ACTION',
      label: artifact.name,
      category: artifact.studioId.toUpperCase(),
      config: {
        artifact_id: artifact.id,
        studio_id: artifact.studioId,
        version: artifact.version,
        subflow_id: artifact.kind === 'reusable_module' ? artifact.id : undefined,
      },
    }
    e.dataTransfer.setData('application/architectiq-node', JSON.stringify(nodePayload))
    e.dataTransfer.effectAllowed = 'copy'
    if (onDragStartArtifact) {
      onDragStartArtifact(e, artifact)
    }
  }

  // Handle Create Artifact
  const handleCreateArtifact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createName.trim()) return

    setIsSubmittingCreate(true)
    try {
      const res = await fetch('/designer/artifacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: createName.trim(),
          studio_id: createStudio,
          kind: createStudio,
          description: createDescription.trim(),
          folder_path: createFolder.trim() || '/Workflows',
          template: createTemplate,
          tenant_id: tenantId,
          project_id: createTargetProjectId || undefined,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        const newArt: StudioArtifact = {
          id: data.artifact.id,
          name: data.artifact.name,
          fileName: data.artifact.file_name,
          fileExtension: data.artifact.file_extension,
          studioId: data.artifact.studio_id as StudioId,
          kind: data.artifact.kind,
          version: data.artifact.version,
          status: data.artifact.status,
          folderPath: data.artifact.folder_path,
          description: data.artifact.description,
          projectId: data.artifact.project_id || createTargetProjectId,
          projectName: data.artifact.project_name,
          provenance: data.artifact.provenance,
        }
        setArtifacts((prev) => [newArt, ...prev])
        // Expand parent project so newly created artifact is visible
        if (newArt.projectId) {
          setExpandedNodes((prev) => ({
            ...prev,
            [`node-project-${newArt.projectId}`]: true,
          }))
        }
        setIsCreateModalOpen(false)
        setCreateName('')
        setCreateDescription('')
        onSelectArtifact(newArt)
        loadData()
      } else {
        alert('Failed to create artifact. Please check API server logs.')
      }
    } catch (err) {
      console.error('Error creating artifact:', err)
      alert('Error creating artifact.')
    } finally {
      setIsSubmittingCreate(false)
    }
  }

  // Handle Rename Artifact
  const handleRenameArtifact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!renameTarget || !renameNewName.trim()) return

    setIsSubmittingRename(true)
    try {
      const res = await fetch(`/designer/artifacts/${renameTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renameNewName.trim() }),
      })

      if (res.ok) {
        const data = await res.json()
        const updatedName = data.artifact.name
        const updatedFileName = data.artifact.file_name
        setArtifacts((prev) =>
          prev.map((a) =>
            a.id === renameTarget.id ? { ...a, name: updatedName, fileName: updatedFileName } : a
          )
        )
        setRenameTarget(null)
      } else {
        alert('Failed to rename artifact.')
      }
    } catch (err) {
      console.error('Rename error:', err)
    } finally {
      setIsSubmittingRename(false)
    }
  }

  // Handle Duplicate Artifact
  const handleDuplicateArtifact = async (art: StudioArtifact) => {
    const dupName = `${art.name}_Copy`
    try {
      const res = await fetch('/designer/artifacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: dupName,
          studio_id: art.studioId,
          kind: art.kind,
          description: `Copy of ${art.name}`,
          folder_path: art.folderPath || '/Workflows',
          tenant_id: tenantId,
          project_id: (art as any).projectId,
        }),
      })
      if (res.ok) {
        loadData()
      }
    } catch (err) {
      console.error('Duplicate error:', err)
    }
  }

  // Handle Config Artifact
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!configTarget) return

    setIsSubmittingConfig(true)
    try {
      const res = await fetch(`/designer/artifacts/${configTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: configDescription.trim(),
          status: configStatus,
          folder_path: configFolder.trim(),
        }),
      })

      if (res.ok) {
        setArtifacts((prev) =>
          prev.map((a) =>
            a.id === configTarget.id
              ? {
                  ...a,
                  description: configDescription.trim(),
                  status: configStatus as any,
                  folderPath: configFolder.trim(),
                }
              : a
          )
        )
        setConfigTarget(null)
      } else {
        alert('Failed to save artifact configuration.')
      }
    } catch (err) {
      console.error('Config error:', err)
    } finally {
      setIsSubmittingConfig(false)
    }
  }

  // Handle Delete Artifact
  const handleDeleteArtifact = async (art: StudioArtifact) => {
    if (!confirm(`Permanently delete '${art.name}' (${art.fileName || art.name})?`)) return

    try {
      const res = await fetch(`/designer/artifacts/${art.id}`, { method: 'DELETE' })
      if (res.ok) {
        setArtifacts((prev) => prev.filter((a) => a.id !== art.id))
      } else {
        alert('Failed to delete artifact.')
      }
    } catch (err) {
      console.error('Delete error:', err)
    }
  }

  // Handle Export / Download Artifact
  const handleExportArtifact = (art: StudioArtifact) => {
    window.open(`/designer/artifacts/${art.id}/export`, '_blank')
  }

  // Filtered Artifacts
  const filteredArtifacts = useMemo(() => {
    return artifacts.filter((art) => {
      const matchSearch =
        (art.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (art.kind || '').toLowerCase().includes(search.toLowerCase()) ||
        (art.description && art.description.toLowerCase().includes(search.toLowerCase()))
      const matchStudio = filterStudio === 'ALL' || art.studioId === filterStudio
      return matchSearch && matchStudio
    })
  }, [artifacts, search, filterStudio])

  // Group artifacts by project_id (only genuine associations, no dummy or arbitrary defaults)
  const artifactsByProjectId = useMemo(() => {
    const map: Record<string, StudioArtifact[]> = {}
    for (const art of filteredArtifacts) {
      const pId = (art as any).projectId
      if (pId) {
        if (!map[pId]) map[pId] = []
        map[pId].push(art)
      }
    }
    return map
  }, [filteredArtifacts])

  // Flat category definitions for Studio mode
  const categorized = useMemo(() => {
    return [
      { id: 'cat-flow', studioId: 'flow' as StudioId, title: 'Flows & Reusable Modules', ext: '.flow.json', icon: Workflow },
      { id: 'cat-capture', studioId: 'capture' as StudioId, title: 'Process Captures', ext: '.capture.json', icon: Video },
      { id: 'cat-agent', studioId: 'agent' as StudioId, title: 'AI Agents & Teams', ext: '.agent.json', icon: Bot },
      { id: 'cat-app', studioId: 'app' as StudioId, title: 'App Solutions', ext: '.app.json', icon: AppWindow },
      { id: 'cat-document', studioId: 'document' as StudioId, title: 'Document Schemas & OCR', ext: '.schema.json', icon: FileText },
      { id: 'cat-knowledge', studioId: 'knowledge' as StudioId, title: 'Knowledge Collections', ext: '.kb.json', icon: Database },
      { id: 'cat-skills', studioId: 'skills' as StudioId, title: 'Governed Skills', ext: '.skill.json', icon: Wrench },
      { id: 'cat-test', studioId: 'test' as StudioId, title: 'Test Suites & Evaluations', ext: '.test.json', icon: FlaskConical },
    ]
  }, [])

  // Render an individual Artifact Row
  const renderArtifactRow = (art: StudioArtifact, indentLevel: number = 0) => {
    const isSelected = activeArtifactId === art.id
    const isHovered = hoveredArtifactId === art.id
    const prov = (art as any).provenance || {}
    const isDemo = prov.is_demo === true
    const extBadge = art.fileExtension || CANONICAL_EXTENSIONS[art.studioId] || '.flow.json'
    const isPublished = art.status === 'PUBLISHED'

    return (
      <div
        key={art.id}
        data-testid="explorer-artifact-item"
        draggable
        onDragStart={(e) => handleDragStart(e, art)}
        onClick={() => onSelectArtifact(art)}
        onMouseEnter={() => setHoveredArtifactId(art.id)}
        onMouseLeave={() => setHoveredArtifactId(null)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 6px',
          paddingLeft: `${14 + indentLevel * 12}px`,
          borderRadius: 4,
          cursor: 'pointer',
          background: isSelected
            ? 'color-mix(in srgb, var(--accent, #BA9731) 22%, transparent)'
            : isHovered
            ? 'color-mix(in srgb, var(--foreground) 4%, transparent)'
            : 'transparent',
          border: isSelected ? '1px solid var(--accent, #BA9731)' : '1px solid transparent',
          marginBottom: 1,
          transition: 'background 0.15s ease',
        }}
        title={`${art.name} (${extBadge}) — Click to open in canvas`}
      >
        <FileCode size={12} color="var(--accent, #BA9731)" style={{ flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 80, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span
              style={{
                fontWeight: isSelected ? 800 : 600,
                color: isSelected ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                fontSize: '0.68rem',
              }}
            >
              {art.name}
            </span>
            <span
              style={{
                fontSize: '0.52rem',
                fontFamily: 'monospace',
                padding: '0 3px',
                borderRadius: 3,
                background: 'color-mix(in srgb, var(--foreground) 8%, var(--card))',
                color: 'var(--muted-foreground)',
                flexShrink: 0,
              }}
            >
              {extBadge}
            </span>
            <span
              style={{
                fontSize: '0.5rem',
                fontWeight: 600,
                padding: '0 3px',
                borderRadius: 2,
                background: isPublished
                  ? 'color-mix(in srgb, var(--accent, #BA9731) 14%, transparent)'
                  : 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                color: isPublished ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                border: isPublished
                  ? '1px solid color-mix(in srgb, var(--accent, #BA9731) 28%, transparent)'
                  : '1px solid var(--border)',
                flexShrink: 0,
              }}
            >
              {art.status || 'DRAFT'}
            </span>
            {isDemo && (
              <span
                style={{
                  fontSize: '0.52rem',
                  fontWeight: 700,
                  padding: '1px 3px',
                  borderRadius: 3,
                  background: 'color-mix(in srgb, var(--foreground) 10%, transparent)',
                  color: 'var(--foreground)',
                  border: '1px solid var(--border)',
                }}
              >
                DEMO
              </span>
            )}
          </div>
        </div>

        {/* Row Actions: only rendered on hover or active selection to prevent crowding */}
        {(isHovered || isSelected) && (
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
          <button
            type="button"
            onClick={() => {
              setRenameTarget(art)
              setRenameNewName(art.name)
            }}
            title="Rename Flow"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: 2,
            }}
          >
            <Edit3 size={11} />
          </button>

          <button
            type="button"
            onClick={() => handleDuplicateArtifact(art)}
            title="Duplicate Flow"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: 2,
            }}
          >
            <Copy size={11} />
          </button>

          <button
            type="button"
            onClick={() => {
              setConfigTarget(art)
              setConfigDescription(art.description || '')
              setConfigStatus(art.status || 'DRAFT')
              setConfigFolder(art.folderPath || '/Workflows')
            }}
            title="Configure Settings"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: 2,
            }}
          >
            <Settings size={11} />
          </button>

          <button
            type="button"
            onClick={() => handleExportArtifact(art)}
            title="Export .flow.json"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: 2,
            }}
          >
            <Download size={11} />
          </button>

          <button
            type="button"
            onClick={() => setSelectedProvenance((art as any).provenance || null)}
            title="Data Provenance"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: 2,
            }}
          >
            <Info size={11} />
          </button>

          <button
            type="button"
            onClick={() => handleDeleteArtifact(art)}
            title="Delete Flow"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#ef4444',
              padding: 2,
            }}
          >
            <Trash2 size={11} />
          </button>
        </div>
        )}
      </div>
    )
  }

  // Render a Project Node with Expand/Collapse & contained flows
  const renderProjectNode = (p: ProjectItem, folderId: string, indentLevel: number = 0) => {
    const nodeKey = `node-project-${p.id}`
    const isExpanded = !!expandedNodes[nodeKey]
    const isSelectedProj = selectedProjectId === p.id
    const projectFlows = artifactsByProjectId[p.id] || []
    const count = projectFlows.length || p.workflow_count || 0

    return (
      <div key={p.id} style={{ marginBottom: 2 }}>
        {/* Project Header Row */}
        <div
          data-testid={`project-node-${p.id}`}
          onClick={() => {
            toggleNode(nodeKey)
            onSelectProject?.(p, folderId)
          }}
          onDoubleClick={() => {
            window.dispatchEvent(new CustomEvent('architectiq:open_project_for_editing', { detail: { project: p, folderId } }))
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: '3px 6px',
            paddingLeft: `${8 + indentLevel * 14}px`,
            borderRadius: 3,
            cursor: 'pointer',
            userSelect: 'none',
            fontSize: '0.69rem',
            fontWeight: 700,
            color: 'var(--foreground)',
            background: isSelectedProj
              ? 'color-mix(in srgb, var(--accent, #BA9731) 16%, transparent)'
              : 'transparent',
            borderLeft: isSelectedProj ? '3px solid var(--accent, #BA9731)' : '3px solid transparent',
            transition: 'background 0.12s ease',
          }}
          title={`Click to ${isExpanded ? 'collapse' : 'expand'} project workflows`}
        >
          <span style={{ color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center' }}>
            {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </span>

          {isExpanded ? (
            <FolderOpen size={13} color="var(--accent, #BA9731)" style={{ flexShrink: 0 }} />
          ) : (
            <FolderGit2 size={13} color="var(--accent, #BA9731)" style={{ flexShrink: 0 }} />
          )}

          <span
            style={{
              flex: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              color: isExpanded ? 'var(--accent, #BA9731)' : 'var(--foreground)',
            }}
          >
            {p.name}
          </span>

          {/* New Flow inside this project shortcut */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setCreateTargetProjectId(p.id)
              setCreateStudio('flow')
              setCreateFolder('/Workflows')
              setIsCreateModalOpen(true)
            }}
            title={`Create new workflow inside '${p.name}'`}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: '1px 3px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Plus size={11} />
          </button>

          {/* Workflow Count Badge - V5.0 Neutral */}
          <span
            style={{
              fontSize: '0.58rem',
              color: 'var(--muted-foreground)',
              padding: '0 4px',
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {count} {count === 1 ? 'flow' : 'flows'}
          </span>
        </div>

        {/* Project Objects: Shows ONLY created artifacts */}
        {isExpanded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, marginTop: 2, paddingLeft: `${14 + indentLevel * 14}px` }}>
            {projectFlows.length === 0 ? (
              <div
                style={{
                  padding: '4px 8px',
                  fontSize: '0.62rem',
                  color: 'var(--muted-foreground)',
                  fontStyle: 'italic',
                }}
              >
                No objects created yet
              </div>
            ) : (
              projectFlows.map((art) => renderArtifactRow(art, indentLevel + 1))
            )}
          </div>
        )}
      </div>
    )
  }

  // Flatten folders for destination picker
  const flattenFolders = useCallback((nodes: FolderItem[], depth: number = 0): Array<{ folder: FolderItem; depth: number }> => {
    let res: Array<{ folder: FolderItem; depth: number }> = []
    for (const n of nodes) {
      res.push({ folder: n, depth })
      if (n.subfolders && n.subfolders.length > 0) {
        res = res.concat(flattenFolders(n.subfolders, depth + 1))
      }
    }
    return res
  }, [])

  // Check if a folder is a descendant of another
  const isDescendantOf = useCallback((targetId: string, sourceFolder: FolderItem | null): boolean => {
    if (!sourceFolder) return false
    if (targetId === sourceFolder.id) return true
    if (sourceFolder.subfolders) {
      for (const sub of sourceFolder.subfolders) {
        if (isDescendantOf(targetId, sub)) return true
      }
    }
    return false
  }, [])

  // Run analyzeMove
  const runMoveAnalysis = useCallback(async (sourceId: string, destId: string | null) => {
    setMoveAnalysis({ loading: true, error: null, data: null })
    try {
      const res = await fetch(`/designer/folders/${sourceId}/analyze-move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination_folder_id: destId }),
      })
      if (res.ok) {
        const data = await res.json()
        setMoveAnalysis({ loading: false, error: null, data })
      } else {
        const err = await res.json().catch(() => ({}))
        setMoveAnalysis({ loading: false, error: err.detail || 'Analysis failed', data: null })
      }
    } catch (err: any) {
      setMoveAnalysis({ loading: false, error: err.message || 'Network error', data: null })
    }
  }, [])

  // Execute Move
  const handleExecuteMove = async () => {
    if (!moveModal?.sourceFolder || !moveAnalysis.data?.confirmation_token) return
    setIsSubmittingMove(true)
    try {
      const res = await fetch(`/designer/folders/${moveModal.sourceFolder.id}/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination_folder_id: moveModal.destinationFolderId,
          confirmation_token: moveAnalysis.data.confirmation_token,
        }),
      })
      if (res.ok) {
        setMoveModal(null)
        await loadData()
      } else {
        const err = await res.json().catch(() => ({}))
        alert(`Move failed: ${err.detail || 'Server error'}`)
      }
    } finally {
      setIsSubmittingMove(false)
    }
  }

  // Drag and Drop handlers
  const handleFolderDragStart = (e: React.DragEvent, folder: FolderItem) => {
    e.stopPropagation()
    setDraggedFolder(folder)
    e.dataTransfer.setData('application/json', JSON.stringify({ type: 'folder', id: folder.id, name: folder.name }))
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleFolderDragEnd = () => {
    setDraggedFolder(null)
    setDragOverFolderId(null)
    if (dragHoverTimerRef.current) {
      clearTimeout(dragHoverTimerRef.current)
      dragHoverTimerRef.current = null
    }
  }

  const handleFolderDragOver = (e: React.DragEvent, targetFolder: FolderItem) => {
    e.preventDefault()
    e.stopPropagation()
    if (!draggedFolder) return

    const isInvalid = draggedFolder.id === targetFolder.id || isDescendantOf(targetFolder.id, draggedFolder)
    setIsDragValid(!isInvalid)
    setDragOverFolderId(targetFolder.id)

    // Auto-expand on hover
    if (!expandedNodes[`node-folder-${targetFolder.id}`]) {
      if (!dragHoverTimerRef.current) {
        dragHoverTimerRef.current = setTimeout(() => {
          setExpandedNodes((prev) => ({ ...prev, [`node-folder-${targetFolder.id}`]: true }))
          dragHoverTimerRef.current = null
        }, 600)
      }
    }
  }

  const handleFolderDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    if (dragHoverTimerRef.current) {
      clearTimeout(dragHoverTimerRef.current)
      dragHoverTimerRef.current = null
    }
    setDragOverFolderId(null)
  }

  const handleFolderDrop = async (e: React.DragEvent, targetFolder: FolderItem | null) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOverFolderId(null)
    if (dragHoverTimerRef.current) {
      clearTimeout(dragHoverTimerRef.current)
      dragHoverTimerRef.current = null
    }
    if (!draggedFolder) return

    const destId = targetFolder ? targetFolder.id : null
    if (destId === draggedFolder.id) return
    if (targetFolder && isDescendantOf(targetFolder.id, draggedFolder)) return

    // Open confirmation dialog pre-selected and pre-analyzed
    setMoveModal({
      isOpen: true,
      sourceFolder: draggedFolder,
      destinationFolderId: destId,
    })
    runMoveAnalysis(draggedFolder.id, destId)
    setDraggedFolder(null)
  }

  // Duplicate handler
  const handleConfirmDuplicate = async () => {
    if (!duplicateModal?.folder) return
    setIsSubmittingDuplicate(true)
    try {
      const res = await fetch(`/designer/folders/${duplicateModal.folder.id}/duplicate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: duplicateName.trim() || undefined,
          include_subfolders: duplicateIncludeSubfolders,
          include_projects: duplicateIncludeProjects,
          include_workflows: duplicateIncludeWorkflows,
          include_assets: duplicateIncludeAssets,
          include_schedules: duplicateIncludeSchedules,
        }),
      })
      if (res.ok) {
        setDuplicateModal(null)
        await loadData()
      } else {
        const err = await res.json().catch(() => ({}))
        alert(`Failed to duplicate: ${err.detail || 'Server error'}`)
      }
    } finally {
      setIsSubmittingDuplicate(false)
    }
  }

  // Archive handler
  const handleConfirmArchive = async () => {
    if (!archiveModal?.folder) return
    setIsSubmittingArchive(true)
    try {
      const res = await fetch(`/designer/folders/${archiveModal.folder.id}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recursive: true, drain_jobs: true }),
      })
      if (res.ok) {
        setArchiveModal(null)
        await loadData()
      } else {
        const err = await res.json().catch(() => ({}))
        alert(`Failed to archive: ${err.detail || 'Server error'}`)
      }
    } finally {
      setIsSubmittingArchive(false)
    }
  }

  // Restore handler
  const handleRestoreFolder = async (folder: FolderItem) => {
    try {
      const res = await fetch(`/designer/folders/${folder.id}/restore`, {
        method: 'POST',
      })
      if (res.ok) {
        await loadData()
      } else {
        const err = await res.json().catch(() => ({}))
        alert(`Failed to restore: ${err.detail || 'Server error'}`)
      }
    } catch (err) {
      console.error('Restore error:', err)
    }
  }



  // Render a Folder Node
  const renderFolderNode = (folder: FolderItem, indentLevel: number = 0) => {
    const nodeKey = `node-folder-${folder.id}`
    const isExpanded = !!expandedNodes[nodeKey]
    const isSelectedFolder = selectedFolderId === folder.id
    const isHovered = hoveredFolderId === folder.id
    const isBeingDragged = draggedFolder?.id === folder.id
    const isDropTarget = dragOverFolderId === folder.id
    const isArchived = (folder as any).is_archived === true
    const subfolderCount = (folder.subfolders || []).length
    const projectCount = (folder.projects || []).length

    return (
      <div
        key={folder.id}
        data-testid={`folder-node-${folder.id}`}
        style={{
          marginBottom: 2,
          opacity: isBeingDragged ? 0.35 : 1,
          transition: 'all 0.15s ease',
        }}
      >
        <div
          draggable={!isArchived}
          onDragStart={(e) => handleFolderDragStart(e, folder)}
          onDragEnd={handleFolderDragEnd}
          onDragOver={(e) => handleFolderDragOver(e, folder)}
          onDragLeave={handleFolderDragLeave}
          onDrop={(e) => handleFolderDrop(e, folder)}
          onClick={() => {
            toggleNode(nodeKey)
            onSelectFolder?.(folder)
          }}
          onContextMenu={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setFolderContextMenu({
              isOpen: true,
              x: e.clientX,
              y: e.clientY,
              folder,
            })
          }}
          onMouseEnter={() => setHoveredFolderId(folder.id)}
          onMouseLeave={() => setHoveredFolderId(null)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: '4px 6px',
            paddingLeft: `${6 + indentLevel * 12}px`,
            borderRadius: 4,
            cursor: 'pointer',
            userSelect: 'none',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: isArchived ? 'var(--muted-foreground)' : 'var(--foreground)',
            background: isDropTarget
              ? (isDragValid ? 'rgba(34, 197, 94, 0.18)' : 'rgba(239, 68, 68, 0.18)')
              : isSelectedFolder
              ? 'color-mix(in srgb, var(--accent, #BA9731) 22%, transparent)'
              : isHovered
              ? 'color-mix(in srgb, var(--foreground) 4%, transparent)'
              : 'transparent',
            borderLeft: isSelectedFolder ? '3px solid var(--accent, #BA9731)' : '3px solid transparent',
            border: isDropTarget
              ? (isDragValid ? '1px dashed #22c55e' : '1px dashed #ef4444')
              : '1px solid transparent',
          }}
          title={isArchived ? `${folder.name} (ARCHIVED) — Click to restore` : `${folder.name} — Drag to move, right-click for actions`}
        >
          <span style={{ color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center' }}>
            {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </span>
          {isExpanded ? (
            <FolderOpen size={13} color="var(--accent, #BA9731)" />
          ) : (
            <FolderIcon size={13} color="var(--accent, #BA9731)" />
          )}
          <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {folder.name}
          </span>

          {/* Badges */}
          {isArchived ? (
            <span
              style={{
                fontSize: '0.52rem',
                fontWeight: 800,
                padding: '1px 4px',
                borderRadius: 3,
                background: 'rgba(239, 68, 68, 0.2)',
                color: '#ef4444',
                border: '1px solid rgba(239, 68, 68, 0.4)',
              }}
            >
              ARCHIVED
            </span>
          ) : (
            <>
              {subfolderCount > 0 && (
                <span
                  style={{
                    fontSize: '0.52rem',
                    color: 'var(--muted-foreground)',
                    background: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                    padding: '0 4px',
                    borderRadius: 3,
                  }}
                  title={`${subfolderCount} subfolders`}
                >
                  {subfolderCount} sub
                </span>
              )}
              {projectCount > 0 && (
                <span
                  style={{
                    fontSize: '0.52rem',
                    color: 'var(--muted-foreground)',
                    background: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                    padding: '0 4px',
                    borderRadius: 3,
                  }}
                  title={`${projectCount} projects`}
                >
                  {projectCount} proj
                </span>
              )}
            </>
          )}

          {/* Action buttons on hover */}
          {isArchived ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleRestoreFolder(folder)
              }}
              title="Restore Folder"
              style={{
                background: 'var(--accent, #BA9731)',
                color: '#fff',
                border: 'none',
                borderRadius: 3,
                fontSize: '0.58rem',
                fontWeight: 700,
                padding: '1px 5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
              }}
            >
              <RotateCcw size={10} />
              <span>Restore</span>
            </button>
          ) : (
            (isHovered || isExpanded) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 2 }} onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  data-testid={`folder-move-btn-${folder.id}`}
                  onClick={() => {
                    setMoveModal({ isOpen: true, sourceFolder: folder, destinationFolderId: null })
                    runMoveAnalysis(folder.id, null)
                  }}
                  title="Move Folder..."
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', padding: 2 }}
                >
                  <ArrowRightLeft size={11} />
                </button>
                <button
                  type="button"
                  data-testid={`folder-dup-btn-${folder.id}`}
                  onClick={() => {
                    setDuplicateName(`${folder.name} (Copy)`)
                    setDuplicateModal({ isOpen: true, folder })
                  }}
                  title="Duplicate Folder..."
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', padding: 2 }}
                >
                  <Copy size={11} />
                </button>
                <button
                  type="button"
                  data-testid={`folder-more-btn-${folder.id}`}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    setFolderContextMenu({
                      isOpen: true,
                      x: rect.right + 2,
                      y: rect.top,
                      folder,
                    })
                  }}
                  title="Folder Actions"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', padding: 2 }}
                >
                  <MoreVertical size={11} />
                </button>
              </div>
            )
          )}
        </div>

        {isExpanded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {/* Subfolders */}
            {(folder.subfolders || []).map((sub) => renderFolderNode(sub, indentLevel + 1))}

            {/* Projects contained in folder */}
            {(folder.projects || []).map((proj) => renderProjectNode(proj, folder.id, indentLevel + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      data-testid="universal-project-explorer"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--card)',
        borderRight: '1px solid var(--border)',
        fontSize: '0.74rem',
        userSelect: 'none',
        position: 'relative',
      }}
    >
      {/* 1. Top Header Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Briefcase size={14} color="var(--accent, #BA9731)" />
          <span style={{ fontWeight: 800, letterSpacing: '0.04em' }}>PROJECT EXPLORER</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* + New Button */}
          <button
            type="button"
            onClick={() => {
              setCreateStudio(activeStudioId || 'flow')
              setIsCreateModalOpen(true)
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '3px 8px',
              borderRadius: 4,
              border: '1px solid var(--accent, #BA9731)',
              background: 'var(--accent, #BA9731)',
              color: '#fff',
              fontSize: '0.66rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
            title="Create New Workflow / Artifact"
          >
            <Plus size={11} />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={loadData}
            title="Refresh from Postgres"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              padding: 2,
            }}
          >
            <RefreshCw size={12} className={loading ? 'spin' : ''} />
          </button>

          <button
            type="button"
            data-testid="toggle-show-archived-btn"
            onClick={() => setShowArchived((prev) => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              padding: '2px 5px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              background: showArchived ? 'rgba(239, 68, 68, 0.15)' : 'transparent',
              color: showArchived ? '#ef4444' : 'var(--muted-foreground)',
              fontSize: '0.62rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
            title={showArchived ? 'Hide Archived Folders' : 'Show Archived Folders'}
          >
            {showArchived ? <EyeOff size={10} /> : <Eye size={10} />}
            <span>Archived</span>
          </button>
          {onClose && (
            <button
              type="button"
              data-testid="explorer-collapse-btn"
              onClick={onClose}
              title="Collapse Project Explorer (Ctrl+E)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--muted-foreground)',
                padding: '2px 4px',
                borderRadius: 3,
              }}
            >
              <ChevronLeft size={13} />
            </button>
          )}
        </div>
      </div>

      {/* 2. Search & Studio Filter */}
      <div style={{ padding: '6px 8px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 6 }}>
        <div
          style={{
            flex: 1,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Search
            size={11}
            style={{
              position: 'absolute',
              left: 6,
              color: 'var(--muted-foreground)',
            }}
          />
          <input
            type="text"
            placeholder="Search artifacts across studios..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '3px 6px 3px 22px',
              borderRadius: 4,
              border: '1px solid var(--border)',
              background: 'var(--background)',
              outline: 'none',
              color: 'var(--foreground)',
              fontSize: '0.69rem',
            }}
          />
        </div>
        <select
          value={filterStudio}
          onChange={(e) => setFilterStudio(e.target.value)}
          style={{
            background: 'var(--background)',
            color: 'var(--foreground)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            fontSize: '0.66rem',
            padding: '2px 4px',
            outline: 'none',
          }}
        >
          <option value="ALL">All Studios</option>
          <option value="flow">Flows (.flow)</option>
          <option value="capture">Captures (.capture)</option>
          <option value="agent">Agents (.agent)</option>
          <option value="app">Apps (.app)</option>
          <option value="document">Documents (.schema)</option>
          <option value="knowledge">Knowledge (.kb)</option>
          <option value="skills">Skills (.skill)</option>
          <option value="test">Tests (.test)</option>
        </select>
      </div>

      {/* 3. View Switcher Mode Bar: Projects (Default) vs Studio Categories */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 8px',
          background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, var(--card))',
          borderBottom: '1px solid var(--border)',
          fontSize: '0.64rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            onClick={() => setViewMode('projects')}
            style={{
              padding: '2px 6px',
              borderRadius: 3,
              border: 'none',
              background: viewMode === 'projects' ? 'var(--accent, #BA9731)' : 'transparent',
              color: viewMode === 'projects' ? '#fff' : 'var(--muted-foreground)',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.64rem',
            }}
          >
            Project Hierarchy
          </button>
          <button
            type="button"
            onClick={() => setViewMode('studios')}
            style={{
              padding: '2px 6px',
              borderRadius: 3,
              border: 'none',
              background: viewMode === 'studios' ? 'var(--accent, #BA9731)' : 'transparent',
              color: viewMode === 'studios' ? '#fff' : 'var(--muted-foreground)',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.64rem',
            }}
          >
            Studio Types
          </button>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', fontSize: '0.62rem' }}>
          <input
            type="checkbox"
            checked={includeDemo}
            onChange={(e) => setIncludeDemo(e.target.checked)}
            style={{ cursor: 'pointer' }}
          />
          <span style={{ color: 'var(--muted-foreground)' }}>Demo Fixtures</span>
        </label>
      </div>

      {/* 4. Hierarchical Tree Canvas */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 4px' }}>
        {loading ? (
          <div style={{ padding: 16, textAlign: 'center', color: 'var(--muted-foreground)' }}>
            <RefreshCw size={14} className="spin" style={{ margin: '0 auto 6px' }} />
            <span>Loading PostgreSQL project hierarchy...</span>
          </div>
        ) : viewMode === 'projects' ? (
          /* PROJECT-CENTRIC HIERARCHICAL TREE */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* LEVEL 1: Enterprise Organization */}
            <div style={{ marginBottom: 2 }}>
              <div
                onClick={() => toggleNode('node-org')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 6px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  userSelect: 'none',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: 'var(--foreground)',
                }}
              >
                <span style={{ color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center' }}>
                  {expandedNodes['node-org'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </span>
                <Building2 size={13} color="var(--accent, #BA9731)" />
                <span>Citigroup Global</span>
              </div>

              {expandedNodes['node-org'] && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {/* LEVEL 2: Tenant */}
                  <div style={{ marginBottom: 2 }}>
                    <div
                      data-testid="tenant-root-drop-target"
                      onDragOver={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        if (draggedFolder) {
                          setDragOverFolderId('tenant-root')
                          setIsDragValid(true)
                        }
                      }}
                      onDragLeave={() => setDragOverFolderId(null)}
                      onDrop={(e) => handleFolderDrop(e, null)}
                      onClick={() => toggleNode('node-tenant')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 6px',
                        paddingLeft: 16,
                        borderRadius: 4,
                        cursor: 'pointer',
                        userSelect: 'none',
                        fontSize: '0.71rem',
                        fontWeight: 700,
                        color: 'var(--foreground)',
                        background: dragOverFolderId === 'tenant-root' ? 'rgba(34, 197, 94, 0.2)' : 'transparent',
                        border: dragOverFolderId === 'tenant-root' ? '1px dashed #22c55e' : '1px solid transparent',
                      }}
                    >
                      <span style={{ color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center' }}>
                        {expandedNodes['node-tenant'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                      </span>
                      <Layers size={13} color="var(--accent, #BA9731)" />
                      <span>{tenantName}</span>
                    </div>

                    {expandedNodes['node-tenant'] && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, paddingLeft: 12 }}>
                        {/* LEVEL 3 & 4: Folders and Projects */}
                        {folders.length === 0 ? (
                          <div style={{ padding: '6px 16px', color: 'var(--muted-foreground)', fontSize: '0.64rem' }}>
                            No folders found in this tenant.
                          </div>
                        ) : (
                          folders.map((folder) => renderFolderNode(folder, 1))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* STUDIO CATEGORY VIEW */
          categorized.map((cat) => {
            const catArtifacts = filteredArtifacts.filter((a) => a.studioId === cat.studioId)
            if (catArtifacts.length === 0 && filterStudio !== 'ALL') return null
            const isExpanded = expandedNodes[cat.id] ?? true
            const CatIcon = cat.icon

            return (
              <div key={cat.id} style={{ marginBottom: 4 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 6px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    userSelect: 'none',
                    fontWeight: 700,
                    fontSize: '0.68rem',
                    color: 'var(--foreground)',
                    background: 'color-mix(in srgb, var(--foreground) 2%, transparent)',
                  }}
                >
                  <div
                    onClick={() => toggleNode(cat.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}
                  >
                    {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    <CatIcon size={12} color="var(--accent, #BA9731)" />
                    <span>{cat.title}</span>
                  </div>

                  <span
                    style={{
                      fontSize: '0.58rem',
                      fontFamily: 'monospace',
                      color: 'var(--muted-foreground)',
                      marginRight: 4,
                    }}
                  >
                    {cat.ext}
                  </span>

                  <span
                    style={{
                      fontSize: '0.6rem',
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                      color: 'var(--accent, #BA9731)',
                      padding: '1px 5px',
                      borderRadius: 10,
                      fontWeight: 800,
                    }}
                  >
                    {catArtifacts.length}
                  </span>
                </div>

                {isExpanded && (
                  <div style={{ marginTop: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {catArtifacts.length === 0 ? (
                      <div style={{ padding: '4px 12px', fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                        No {cat.title.toLowerCase()} in this tenant.
                      </div>
                    ) : (
                      catArtifacts.map((art) => renderArtifactRow(art, 0))
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* 5. Create Artifact Modal */}
      {isCreateModalOpen && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <form
            onSubmit={handleCreateArtifact}
            style={{
              width: '100%',
              maxWidth: 320,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '0.78rem' }}>
                <Plus size={14} color="var(--accent, #BA9731)" />
                <span>Create New Artifact</span>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <X size={14} color="var(--muted-foreground)" />
              </button>
            </div>

            <div>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Studio / Type
              </label>
              <select
                value={createStudio}
                onChange={(e) => setCreateStudio(e.target.value as StudioId)}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  fontSize: '0.68rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              >
                <option value="flow">Flow Studio (.flow.json)</option>
                <option value="capture">Capture Studio (.capture.json)</option>
                <option value="agent">Agent Studio (.agent.json)</option>
                <option value="app">App Studio (.app.json)</option>
                <option value="document">Document Studio (.schema.json)</option>
                <option value="knowledge">Knowledge Studio (.kb.json)</option>
                <option value="skills">Skills Studio (.skill.json)</option>
                <option value="test">Test Studio (.test.json)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Target Project
              </label>
              <select
                value={createTargetProjectId}
                onChange={(e) => setCreateTargetProjectId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  fontSize: '0.68rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              >
                {folders.flatMap((f) => f.projects || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Artifact Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. PaymentProcessingFlow"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  fontSize: '0.68rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Description
              </label>
              <textarea
                rows={2}
                placeholder="Brief summary of workflow objective..."
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  fontSize: '0.68rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                  resize: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                style={{
                  padding: '4px 8px',
                  fontSize: '0.66rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingCreate}
                style={{
                  padding: '4px 10px',
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  borderRadius: 4,
                  border: 'none',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  cursor: isSubmittingCreate ? 'not-allowed' : 'pointer',
                }}
              >
                {isSubmittingCreate ? 'Creating...' : 'Create Artifact'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. Rename Artifact Modal */}
      {renameTarget && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <form
            onSubmit={handleRenameArtifact}
            style={{
              width: '100%',
              maxWidth: 300,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '0.78rem' }}>
                <Edit3 size={14} color="var(--accent, #BA9731)" />
                <span>Rename Artifact</span>
              </div>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <X size={14} color="var(--muted-foreground)" />
              </button>
            </div>

            <div>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                New Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={renameNewName}
                onChange={(e) => setRenameNewName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  fontSize: '0.68rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                style={{
                  padding: '4px 8px',
                  fontSize: '0.66rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingRename}
                style={{
                  padding: '4px 10px',
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  borderRadius: 4,
                  border: 'none',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  cursor: isSubmittingRename ? 'not-allowed' : 'pointer',
                }}
              >
                {isSubmittingRename ? 'Saving...' : 'Rename'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 7. Configure Metadata Modal */}
      {configTarget && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
          }}
        >
          <form
            onSubmit={handleSaveConfig}
            style={{
              width: '100%',
              maxWidth: 320,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '0.78rem' }}>
                <Settings size={14} color="var(--accent, #BA9731)" />
                <span>Artifact Settings</span>
              </div>
              <button
                type="button"
                onClick={() => setConfigTarget(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <X size={14} color="var(--muted-foreground)" />
              </button>
            </div>

            <div>
              <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', marginBottom: 2 }}>Artifact</div>
              <div style={{ fontSize: '0.72rem', fontWeight: 800 }}>{configTarget.name}</div>
              <div style={{ fontSize: '0.58rem', fontFamily: 'monospace', color: 'var(--accent, #BA9731)' }}>
                {configTarget.fileName || configTarget.name}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Status
                </label>
                <select
                  value={configStatus}
                  onChange={(e) => setConfigStatus(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '4px 6px',
                    fontSize: '0.68rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                  }}
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Folder
                </label>
                <input
                  type="text"
                  value={configFolder}
                  onChange={(e) => setConfigFolder(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '4px 6px',
                    fontSize: '0.68rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.64rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Description
              </label>
              <textarea
                rows={3}
                value={configDescription}
                onChange={(e) => setConfigDescription(e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  fontSize: '0.68rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                  resize: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setConfigTarget(null)}
                style={{
                  padding: '4px 8px',
                  fontSize: '0.66rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingConfig}
                style={{
                  padding: '4px 10px',
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  borderRadius: 4,
                  border: 'none',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  cursor: isSubmittingConfig ? 'not-allowed' : 'pointer',
                }}
              >
                {isSubmittingConfig ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 8. Data Provenance Inspector Modal / Drawer */}
      {selectedProvenance && (
        <div
          style={{
            padding: 8,
            borderTop: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
            fontSize: '0.64rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontWeight: 800, color: 'var(--accent, #BA9731)' }}>DATA PROVENANCE TRACE</span>
            <button
              type="button"
              onClick={() => setSelectedProvenance(null)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.7rem' }}
            >
              &times;
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, color: 'var(--muted-foreground)' }}>
            <div>
              Source: <b style={{ color: 'var(--foreground)' }}>{selectedProvenance.data_source}</b>
            </div>
            <div>
              Record ID: <b style={{ color: 'var(--foreground)' }}>{selectedProvenance.record_id}</b>
            </div>
            <div>
              Project:{' '}
              <b style={{ color: 'var(--foreground)' }}>
                {selectedProvenance.project_name || selectedProvenance.project_id || 'N/A'}
              </b>
            </div>
            <div>
              Tenant ID: <b style={{ color: 'var(--foreground)' }}>{selectedProvenance.tenant_id}</b>
            </div>
            <div>
              Lifecycle: <b style={{ color: 'var(--foreground)' }}>{selectedProvenance.lifecycle_status}</b>
            </div>
          </div>
        </div>
      )}

      {/* Folder Context Menu */}
      {folderContextMenu && (
        <div
          data-testid="folder-context-menu"
          style={{
            position: 'fixed',
            top: folderContextMenu.y,
            left: folderContextMenu.x,
            zIndex: 9999,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: 4,
            boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
            minWidth: 210,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Target Folder Header */}
          <div
            style={{
              padding: '4px 8px',
              fontSize: '0.64rem',
              color: 'var(--muted-foreground)',
              borderBottom: '1px solid var(--border)',
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <FolderOpen size={11} color="var(--accent, #BA9731)" />
            <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {folderContextMenu.folder.name}
            </span>
          </div>

          {/* Open Project if folder has projects */}
          {(folderContextMenu.folder.projects || []).length > 0 && (
            <div
              data-testid="folder-ctx-open-project"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                padding: '6px 8px',
                cursor: 'pointer',
                fontSize: '0.68rem',
                borderRadius: 4,
                color: 'var(--foreground)',
                fontWeight: 600,
              }}
              onClick={() => {
                const f = folderContextMenu.folder
                setFolderContextMenu(null)
                if (f.projects && f.projects.length > 0) {
                  window.dispatchEvent(new CustomEvent('architectiq:open_project_for_editing', { detail: { project: f.projects[0], folderId: f.id } }))
                } else {
                  onSelectFolder?.(f)
                }
              }}
            >
              <FolderOpen size={12} color="var(--accent, #BA9731)" />
              <span>Open Project</span>
            </div>
          )}

          {/* Primary Quick Option: Create New [ActiveStudio] Project (Default in active studio) */}
          <div
            data-testid="folder-ctx-create-project-default"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '6px 8px',
              cursor: 'pointer',
              fontSize: '0.68rem',
              borderRadius: 4,
              color: 'var(--accent, #BA9731)',
              fontWeight: 700,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
            }}
            onClick={() => {
              const f = folderContextMenu.folder
              setFolderContextMenu(null)
              handleOpenNewProjectModal(f, activeStudioId || 'flow')
            }}
          >
            <Plus size={12} />
            <span style={{ flex: 1 }}>
              Create New {getStudioDisplayName(activeStudioId || 'flow')} Project
            </span>
            <span
              style={{
                fontSize: '0.54rem',
                background: 'var(--accent, #BA9731)',
                color: '#fff',
                padding: '1px 4px',
                borderRadius: 3,
                fontWeight: 800,
              }}
            >
              Default
            </span>
          </div>

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />

          {/* Create New Project - Sub Menu Add (Flow, Capture, Agent, App, Document, Knowledge, Skill, Test) */}
          <div
            style={{ position: 'relative' }}
            onMouseEnter={() => setIsSubmenuOpen(true)}
            onMouseLeave={() => setIsSubmenuOpen(false)}
          >
            <div
              data-testid="folder-ctx-create-project-menu"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 8px',
                cursor: 'pointer',
                fontSize: '0.68rem',
                borderRadius: 4,
                color: 'var(--foreground)',
                fontWeight: 600,
                background: isSubmenuOpen ? 'color-mix(in srgb, var(--foreground) 6%, transparent)' : 'transparent',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Plus size={12} />
                <span>Create New Project</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 2, color: 'var(--muted-foreground)' }}>
                <span style={{ fontSize: '0.62rem' }}>Add</span>
                <ChevronRight size={11} />
              </div>
            </div>

            {/* Sub Menu List */}
            {isSubmenuOpen && (
              <div
                data-testid="folder-ctx-add-submenu"
                style={{
                  position: 'absolute',
                  top: -4,
                  left: '100%',
                  marginLeft: 4,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: 4,
                  boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
                  minWidth: 175,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  zIndex: 10000,
                }}
              >
                <div style={{ padding: '3px 8px', fontSize: '0.6rem', color: 'var(--muted-foreground)', fontWeight: 700 }}>
                  ADD PROJECT TYPE
                </div>
                {STUDIO_OPTIONS.map((opt) => {
                  const Icon = opt.icon
                  const isCurrentDefault = opt.id === (activeStudioId || 'flow')
                  return (
                    <div
                      key={opt.id}
                      data-testid={`folder-ctx-add-${opt.id}`}
                      onClick={() => {
                        const f = folderContextMenu.folder
                        setFolderContextMenu(null)
                        setIsSubmenuOpen(false)
                        handleOpenNewProjectModal(f, opt.id)
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        padding: '5px 8px',
                        cursor: 'pointer',
                        fontSize: '0.68rem',
                        borderRadius: 4,
                        color: isCurrentDefault ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                        fontWeight: isCurrentDefault ? 700 : 500,
                        background: isCurrentDefault
                          ? 'color-mix(in srgb, var(--accent, #BA9731) 14%, transparent)'
                          : 'transparent',
                      }}
                    >
                      <Icon size={12} color="var(--accent, #BA9731)" />
                      <span style={{ flex: 1 }}>{opt.label}</span>
                      {isCurrentDefault && (
                        <span style={{ fontSize: '0.52rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                          Default
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create New Project Modal in Folder */}
      {newProjectModal && (
        <div
          data-testid="create-project-in-folder-modal"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: 16,
          }}
          onClick={() => !isSubmittingProject && setNewProjectModal(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 480,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 12px 36px rgba(0,0,0,0.35)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FolderOpen size={16} color="var(--accent, #BA9731)" />
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: 'var(--foreground)' }}>
                  Create New Project
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNewProjectModal(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateNewProject} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--muted-foreground)' }}>
                Target Folder: <span style={{ fontWeight: 700, color: 'var(--accent, #BA9731)' }}>{newProjectModal.folder.name}</span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: 4, color: 'var(--foreground)' }}>
                  Project Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  data-testid="new-project-name-input"
                  placeholder="e.g. Claims Intake Pipeline"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  required
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: '0.78rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: 4, color: 'var(--foreground)' }}>
                  Initial Studio Artifact Type
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  {STUDIO_OPTIONS.map((opt) => {
                    const isSelected = newProjectStudio === opt.id
                    const Icon = opt.icon
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`select-studio-${opt.id}`}
                        onClick={() => setNewProjectStudio(opt.id)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 4,
                          padding: '8px 4px',
                          borderRadius: 6,
                          border: isSelected ? '1.5px solid var(--accent, #BA9731)' : '1px solid var(--border)',
                          background: isSelected ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, var(--card))' : 'var(--card)',
                          color: isSelected ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                          cursor: 'pointer',
                          fontSize: '0.64rem',
                          fontWeight: isSelected ? 800 : 500,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Icon size={14} color={isSelected ? 'var(--accent, #BA9731)' : 'currentColor'} />
                        <span>{opt.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: 4, color: 'var(--foreground)' }}>
                  Description (optional)
                </label>
                <textarea
                  placeholder="Purpose, operational requirements, and scope of this enterprise project"
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: '0.76rem',
                    outline: 'none',
                    resize: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setNewProjectModal(null)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'transparent',
                    color: 'var(--foreground)',
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="submit-create-project-btn"
                  disabled={isSubmittingProject || !newProjectName.trim()}
                  style={{
                    padding: '6px 16px',
                    borderRadius: 6,
                    border: 'none',
                    background: 'var(--accent, #BA9731)',
                    color: '#fff',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: isSubmittingProject || !newProjectName.trim() ? 'not-allowed' : 'pointer',
                    opacity: isSubmittingProject || !newProjectName.trim() ? 0.6 : 1,
                  }}
                >
                  {isSubmittingProject ? 'Creating...' : `Create Project & ${getStudioDisplayName(newProjectStudio)}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Move Folder Modal */}
      {moveModal && moveModal.sourceFolder && (
        <div
          data-testid="move-folder-modal"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: 16,
          }}
          onClick={() => setMoveModal(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 520,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 12px 36px rgba(0,0,0,0.35)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <ArrowRightLeft size={16} color="var(--accent, #BA9731)" />
                <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>Move Folder: {moveModal.sourceFolder.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setMoveModal(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, marginBottom: 4, color: 'var(--muted-foreground)' }}>
                  Target Destination Folder
                </label>
                <select
                  data-testid="move-destination-picker"
                  value={moveModal.destinationFolderId || ''}
                  onChange={(e) => {
                    const destVal = e.target.value || null
                    setMoveModal((prev) => prev ? { ...prev, destinationFolderId: destVal } : null)
                    runMoveAnalysis(moveModal.sourceFolder!.id, destVal)
                  }}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: '0.74rem',
                    outline: 'none',
                  }}
                >
                  <option value="">(Tenant Root — No Parent)</option>
                  {flattenFolders(folders).map(({ folder: f, depth }) => {
                    const isSelfOrDesc = isDescendantOf(f.id, moveModal.sourceFolder)
                    return (
                      <option
                        key={f.id}
                        value={f.id}
                        disabled={isSelfOrDesc}
                      >
                        {'\u00A0\u00A0'.repeat(depth)}📁 {f.name} {isSelfOrDesc ? '(Cannot move into self or descendant)' : ''}
                      </option>
                    )
                  })}
                </select>
              </div>

              {/* Impact Analysis Preview */}
              <div
                data-testid="move-impact-card"
                style={{
                  padding: 12,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                  fontSize: '0.68rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted-foreground)' }}>
                    Live Move Impact Analysis
                  </span>
                  {moveAnalysis.loading ? (
                    <span style={{ color: 'var(--accent, #BA9731)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <RefreshCw size={11} className="spin" /> Analyzing...
                    </span>
                  ) : moveAnalysis.data?.can_move ? (
                    <span style={{ color: '#10b981', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Check size={12} /> Safe to Move
                    </span>
                  ) : (
                    <span style={{ color: '#ef4444', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <AlertTriangle size={12} /> Blocked
                    </span>
                  )}
                </div>

                {moveAnalysis.loading ? (
                  <div style={{ padding: '12px 0', textAlign: 'center', color: 'var(--muted-foreground)' }}>
                    Validating destination hierarchy and calculating dependent entities...
                  </div>
                ) : moveAnalysis.data ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ color: moveAnalysis.data.can_move ? 'var(--foreground)' : '#ef4444' }}>
                      {moveAnalysis.data.reason}
                    </div>

                    {moveAnalysis.data.impact && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: 6,
                          padding: '8px',
                          borderRadius: 4,
                          background: 'var(--background)',
                          marginTop: 4,
                        }}
                      >
                        <div>Subfolders: <b>{moveAnalysis.data.impact.subfolders}</b></div>
                        <div>Projects: <b>{moveAnalysis.data.impact.projects}</b></div>
                        <div>Workflows: <b>{moveAnalysis.data.impact.workflows}</b></div>
                        <div>Schedules: <b>{moveAnalysis.data.impact.schedules}</b></div>
                        <div>Deployments: <b>{moveAnalysis.data.impact.deployments}</b></div>
                        <div>Dependencies: <b>{moveAnalysis.data.impact.assets}</b></div>
                      </div>
                    )}

                    {moveAnalysis.data.conflicts && moveAnalysis.data.conflicts.length > 0 && (
                      <div style={{ padding: 6, borderRadius: 4, background: 'rgba(234, 179, 8, 0.15)', color: '#eab308' }}>
                        {moveAnalysis.data.conflicts.map((c: string, idx: number) => (
                          <div key={idx}>• {c}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                onClick={() => setMoveModal(null)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--foreground)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-move-btn"
                disabled={!moveAnalysis.data?.can_move || isSubmittingMove}
                onClick={handleExecuteMove}
                style={{
                  padding: '5px 14px',
                  borderRadius: 4,
                  border: 'none',
                  background: moveAnalysis.data?.can_move ? 'var(--accent, #BA9731)' : 'var(--muted)',
                  color: '#fff',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: moveAnalysis.data?.can_move && !isSubmittingMove ? 'pointer' : 'not-allowed',
                }}
              >
                {isSubmittingMove ? 'Moving...' : 'Confirm Move'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Folder Modal */}
      {duplicateModal && duplicateModal.folder && (
        <div
          data-testid="duplicate-folder-modal"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: 16,
          }}
          onClick={() => setDuplicateModal(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 480,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 12px 36px rgba(0,0,0,0.35)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Copy size={16} color="var(--accent, #BA9731)" />
                <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>Duplicate Folder: {duplicateModal.folder.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setDuplicateModal(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, marginBottom: 4 }}>
                  New Folder Name
                </label>
                <input
                  type="text"
                  data-testid="duplicate-name-input"
                  value={duplicateName}
                  onChange={(e) => setDuplicateName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontSize: '0.74rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.68rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--muted-foreground)' }}>Inclusion Options</span>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeSubfolders}
                    onChange={(e) => setDuplicateIncludeSubfolders(e.target.checked)}
                  />
                  <span>Include child subfolders recursively</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeProjects}
                    onChange={(e) => setDuplicateIncludeProjects(e.target.checked)}
                  />
                  <span>Include projects</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeWorkflows}
                    onChange={(e) => setDuplicateIncludeWorkflows(e.target.checked)}
                  />
                  <span>Include workflow definitions and versions</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeAssets}
                    onChange={(e) => setDuplicateIncludeAssets(e.target.checked)}
                  />
                  <span>Include asset & library links</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeSchedules}
                    onChange={(e) => setDuplicateIncludeSchedules(e.target.checked)}
                  />
                  <span>Duplicate schedules (strictly created in DISABLED state)</span>
                </label>
              </div>

              <div style={{ padding: 8, borderRadius: 4, background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', fontSize: '0.64rem' }}>
                ℹ Secret values and production execution histories are strictly excluded from duplication.
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                onClick={() => setDuplicateModal(null)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--foreground)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-duplicate-btn"
                disabled={isSubmittingDuplicate || !duplicateName.trim()}
                onClick={handleConfirmDuplicate}
                style={{
                  padding: '5px 14px',
                  borderRadius: 4,
                  border: 'none',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: isSubmittingDuplicate ? 'not-allowed' : 'pointer',
                }}
              >
                {isSubmittingDuplicate ? 'Duplicating...' : 'Duplicate Folder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Archive Folder Modal */}
      {archiveModal && archiveModal.folder && (
        <div
          data-testid="archive-folder-modal"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: 16,
          }}
          onClick={() => setArchiveModal(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 460,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 12px 36px rgba(0,0,0,0.35)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Archive size={16} color="var(--accent, #BA9731)" />
                <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>Archive Folder: {archiveModal.folder.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setArchiveModal(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.7rem' }}>
              <p>
                Are you sure you want to archive <b>{archiveModal.folder.name}</b>?
              </p>
              <div style={{ padding: 10, borderRadius: 6, background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.3)', color: '#d97706', fontSize: '0.66rem' }}>
                • All child subfolders and projects will be moved to archived state.<br />
                • Active schedules within this scope will be automatically suspended.<br />
                • Execution records and audit logs will be permanently preserved.<br />
                • You can restore this hierarchy at any time from the "Archived" view.
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                onClick={() => setArchiveModal(null)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--foreground)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-archive-btn"
                disabled={isSubmittingArchive}
                onClick={handleConfirmArchive}
                style={{
                  padding: '5px 14px',
                  borderRadius: 4,
                  border: 'none',
                  background: '#d97706',
                  color: '#fff',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: isSubmittingArchive ? 'not-allowed' : 'pointer',
                }}
              >
                {isSubmittingArchive ? 'Archiving...' : 'Archive Folder'}
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Assisted Schedule Builder Modal */}
      {scheduleBuilderModal?.isOpen && (
        <AssistedScheduleBuilderModal
          isOpen={scheduleBuilderModal.isOpen}
          onClose={() => setScheduleBuilderModal(null)}
          initialProjectId={scheduleBuilderModal.projectId}
          initialFolderId={scheduleBuilderModal.folderId}
          tenantId={tenantId}
          token={localStorage.getItem('access_token') || ''}
          onSaveSuccess={() => {
            setScheduleBuilderModal(null)
          }}
        />
      )}
    </div>
  )
}
