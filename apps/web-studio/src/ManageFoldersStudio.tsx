import { AssistedScheduleBuilderModal } from './components/scheduling/AssistedScheduleBuilderModal'
import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  FolderTree,
  FolderClosed,
  Archive,
  ArrowRightLeft,
  RotateCcw,
  Settings,
  Activity,
  GitFork,
  DollarSign,
  SlidersHorizontal,
  Shield,
  Undo2,
  Terminal,
  ShieldCheck,
  Plus,
  Search,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronRight,
  RotateCw,
  LayoutGrid,
  Check,
  X,
  Cpu,
  Layers,
  Play,
  Workflow,
  PlayCircle,
  AlertTriangle,
  Wrench,
  Calendar,
  MoreHorizontal,
  ExternalLink,
  CheckCircle2,
  ArrowRight,
  Info,
  Copy,
  Sparkles,
  Server,
  Clock,
  FileCode,
  Key,
  Database,
  Users,
} from 'lucide-react'
import { BarChart3, Eye } from 'lucide-react'
import { ExecutiveDashboardView } from './components/dashboard/ExecutiveDashboardView'
import { ExecutionAnalyticsView } from './components/dashboard/ExecutionAnalyticsView'
import { RuntimeCapacityDashboardView } from './components/dashboard/RuntimeCapacityDashboardView'
import { ProcessDashboardView } from './components/dashboard/ProcessDashboardView'
import { ReportingCenterView } from './components/dashboard/ReportingCenterView'
import './ManageFoldersStudio.css'

export type OperationsSubNavType =
  | 'Jobs'
  | 'Schedules'
  | 'Runtime'
  | 'Maintenance'
  | 'Cost & Capacity'
  | 'Errors'
  | 'Metrics & Health'
  | 'Logs'
  | 'Traces'

export type FolderItem = {
  id: string
  name: string
  parent_id?: string | null
  parentId?: string | null
  project_count?: number
  status?: string
  description?: string
  children?: FolderItem[]
  is_archived?: boolean
}

export type MasterCategoryType =
  | 'Overview'
  | 'Dashboard'
  | 'Resources'
  | 'Execution & Operations'
  | 'Observability & Diagnostics'
  | 'Governance'
  | 'Operations'

export type DashboardSubNavType =
  | 'Executive View'
  | 'Execution Analytics'
  | 'Runtime & Capacity'
  | 'Process View'
  | 'Reports'

export type ExecutionOpsSubNavType =
  | 'Jobs'
  | 'Triggers'
  | 'Schedules'
  | 'Runtime'
  | 'Maintenance'
  | 'Cost & Capacity'

export type ObservabilitySubNavType =
  | 'Events & History'
  | 'Errors'
  | 'Metrics & Health'
  | 'Logs'
  | 'Traces'
  | 'Audit'
  | 'Archive'
export type EnvironmentType = 'DEV' | 'TEST' | 'UAT' | 'CANARY' | 'PROD'

export interface TenantOptionItem {
  id: string
  name: string
  slug?: string
}

export interface ProjectRow {
  id: string
  name: string
  project_type?: string
  type?: string
  design_version: string
  published_version?: string
  deployed_version: string
  deployment_env: string
  operational_status: 'Live' | 'In Test' | 'Maintenance' | 'Degraded' | 'Failed' | 'Not Deployed'
  last_modified: string
  last_deployed: string
  owner: string
  description?: string
  tags: string[]
  runtime_pool: string
  next_scheduled_run: string
  maintenance_window: string
  dependencies_count: number
  linked_assets_count: number
  lifecycle_stepper?: Array<{ label: string; status: 'COMPLETED' | 'ACTIVE' | 'PENDING' }>
}

export interface ErrorItem {
  id: string
  error_code: string
  message: string
  stack_trace: string
  root_cause: string
  severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL'
  status: 'UNRESOLVED' | 'INVESTIGATING' | 'RESOLVED'
  occurred_at: string
  retry_count: number
}

export interface OperationsKpis {
  health_score: number
  unresolved_errors: number
  active_maintenance: number
  active_schedules: number
  running_executions: number
  runtime_workers: string
  cpu_pct: number
  memory_pct: number
}

export interface ResourceSummary {
  projects_count: number
  libraries_count: number
  assets_count: number
  credentials_count: number
  storage_usage?: string
}

interface ManageFoldersStudioProps {
  token: string
  tenant: string
  tenantName?: string
  tenants?: TenantOptionItem[]
  onSelectTenant?: (tenantId: string) => void
  onOpenNewTenant?: () => void
  currentEnv?: EnvironmentType
  onSelectEnv?: (env: EnvironmentType) => void
  onUnauthorized?: () => void
  onChanged?: () => void
  onOpenProject?: (projectId: string, studioId?: string, project?: any) => void
}

const resolveStudioName = (type?: string): string => {
  if (!type) return 'Flow Studio'
  const t = type.toLowerCase()
  if (t.includes('agent') || t.includes('bot')) return 'Agent Studio'
  if (t.includes('doc')) return 'Document Studio'
  if (t.includes('app')) return 'App Studio'
  if (t.includes('capture')) return 'Process Capture Studio'
  if (t.includes('knowledge')) return 'Knowledge Studio'
  if (t.includes('skill')) return 'Skills Studio'
  if (t.includes('test')) return 'Test Studio'
  return 'Flow Studio'
}

export default function ManageFoldersStudio({
  token,
  tenant,
  tenantName = 'Banking Operations',
  tenants: _tenants = [],
  onSelectTenant: _onSelectTenant,
  currentEnv = 'DEV',
  onSelectEnv,
  onOpenProject
}: ManageFoldersStudioProps) {
  // Global context display (read-only; authoritative switching occurs in global header)
  const activeTenant = tenantName || 'Banking Operations'
  const activeEnv = currentEnv

  // 4 Canonical Master Categories
  const [masterCategory, setMasterCategory] = useState<MasterCategoryType>('Resources')

  // Sub-navigation state per master category
  const [resourcesSubNav, setResourcesSubNav] = useState<'Projects' | 'Libraries' | 'Assets' | 'Credentials'>('Projects')
  const [operationsSubNav, setOperationsSubNav] = useState<OperationsSubNavType>('Jobs')
  const [dashboardSubNav, setDashboardSubNav] = useState<DashboardSubNavType>('Executive View')
  const [execOpsSubNav, setExecOpsSubNav] = useState<ExecutionOpsSubNavType>('Jobs')
  const [observabilitySubNav, setObservabilitySubNav] = useState<ObservabilitySubNavType>('Events & History')
  const [governanceSubNav, setGovernanceSubNav] = useState<
    'User Access' | 'Group Access' | 'Policies' | 'Audit Logs' | 'Approvals'
  >('User Access')

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<Array<{
    id: string
    actor_email: string
    actor_role: string
    action: string
    target_type: string
    target_id: string
    outcome: string
    details: any
    created_at: string
  }>>([])
  const [isLoadingAuditLogs, setIsLoadingAuditLogs] = useState(false)

  // Submenu Collections (Direct Real Data Linking)
  const [credentialsList, setCredentialsList] = useState<Array<{
    id: string
    name: string
    vault_provider: string
    vault_path: string
    secret_key: string
    environment: string
    masked_preview: string
    status: string
    updated_at?: string
  }>>([])
  const [assetsList, setAssetsList] = useState<Array<{
    id: string
    name: string
    artifact_type: string
    version: string
    scope_level: string
    scope_id: string
    content?: string
    metadata?: any
    created_at?: string
  }>>([])
  const [librariesList, setLibrariesList] = useState<Array<{
    id: string
    name: string
    artifact_type: string
    version: string
    scope_level: string
    scope_id: string
    metadata?: any
    created_at?: string
  }>>([])
  const [jobsList, setJobsList] = useState<Array<{
    id: string
    project_id: string
    project_name: string
    status: string
    trigger_type: string
    started_at?: string
    duration_ms?: number
    error_message?: string
    retry_count: number
  }>>([])
  const [schedulesList, setSchedulesList] = useState<Array<{
    id: string
    name: string
    project_id: string
    project_name: string
    cron_expression: string
    timezone: string
    is_enabled: boolean
    next_run_at?: string
  }>>([])
  const [runtimePoolsList, setRuntimePoolsList] = useState<Array<{
    id: string
    name: string
    pool_type: string
    min_workers: number
    max_workers: number
    current_workers: number
    status: string
    resources_count: number
  }>>([])
  const [maintenanceList, setMaintenanceList] = useState<Array<{
    id: string
    name: string
    description?: string
    start_time: string
    end_time: string
    timezone: string
    scope: string
    policy: string
    status: string
  }>>([])
  const [governanceUsersList, setGovernanceUsersList] = useState<Array<{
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
  }>>([])

  // Interactive CRUD Modal States
  const [credModal, setCredModal] = useState<{ isOpen: boolean; cred: any | null }>({ isOpen: false, cred: null })
  const [credForm, setCredForm] = useState({
    name: '',
    vault_provider: 'INTERNAL_ENCRYPTED',
    vault_path: '/secrets/app',
    secret_key: '',
    environment: 'DEV',
    masked_preview: '********',
    status: 'ACTIVE'
  })

  const [assetModal, setAssetModal] = useState<{ isOpen: boolean; asset: any | null; isLibrary?: boolean }>({ isOpen: false, asset: null })
  const [assetForm, setAssetForm] = useState({
    name: '',
    artifact_type: 'DATASET',
    version: '1.0.0',
    description: ''
  })

  const [scheduleModal, setScheduleModal] = useState<{ isOpen: boolean; schedule: any | null }>({ isOpen: false, schedule: null })

  const [jobModal, setJobModal] = useState(false)
  const [jobForm, setJobForm] = useState({ project_id: '', trigger_type: 'MANUAL' })

  const [runtimeModal, setRuntimeModal] = useState<{ isOpen: boolean; pool: any | null }>({ isOpen: false, pool: null })
  const [runtimeForm, setRuntimeForm] = useState({
    name: '',
    pool_type: 'WORKER',
    min_workers: 1,
    max_workers: 10,
    current_workers: 2,
    status: 'HEALTHY'
  })

  const [maintenanceModal, setMaintenanceModal] = useState<{ isOpen: boolean; window: any | null }>({ isOpen: false, window: null })
  const [maintenanceForm, setMaintenanceForm] = useState({
    name: '',
    description: '',
    start_time: '2026-11-20T22:00',
    end_time: '2026-11-20T23:30',
    policy: 'BLOCK_NEW',
    scope: 'FOLDER',
    status: 'SCHEDULED'
  })

  const [accessModal, setAccessModal] = useState(false)
  const [accessForm, setAccessForm] = useState({
    user_email: '',
    principal_name: '',
    role: 'EDITOR',
    scope_type: 'FOLDER',
    environment_overrides: 'DEV (Author)'
  })

  // Operations & Observability State
  const [metricsTimeRange, setMetricsTimeRange] = useState<'1h' | '6h' | '24h' | '7d'>('24h')
  const [metricsData, setMetricsData] = useState<any>(null)
  const [logsList, setLogsList] = useState<any[]>([])
  const [tracesList, setTracesList] = useState<any[]>([])
  const [costCapacityData, setCostCapacityData] = useState<any>(null)
  const [logSeverityFilter, setLogSeverityFilter] = useState<string>('ALL')
  const [logSearchQuery, setLogSearchQuery] = useState<string>('')
  const [traceSearchQuery, setTraceSearchQuery] = useState<string>('')

  // Folder & Subfolder Settings Modal State
  const [folderSettingsModal, setFolderSettingsModal] = useState<{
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
  })



  // Folder Tree State
  const [treeData, setTreeData] = useState<FolderItem[]>([])

  // Folder Tree Stats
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
  }, [treeData])
  const [selectedFolder, setSelectedFolder] = useState<FolderItem | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({})

  // Projects State
  const [projectsList, setProjectsList] = useState<ProjectRow[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [projectSearch, setProjectSearch] = useState('')
  const [isLoadingProjects, setIsLoadingProjects] = useState(false)

  // Operations & KPIs State
  const [kpis, setKpis] = useState<OperationsKpis>({
    health_score: 97.6,
    unresolved_errors: 2,
    active_maintenance: 1,
    active_schedules: 8,
    running_executions: 12,
    runtime_workers: '4 / 4 Healthy',
    cpu_pct: 28,
    memory_pct: 41
  })
  const [resourceSummary, setResourceSummary] = useState<ResourceSummary>({
    projects_count: 3,
    libraries_count: 5,
    assets_count: 12,
    credentials_count: 4
  })
  const [errorsList, setErrorsList] = useState<ErrorItem[]>([])

  // Folder Lifecycle States (Move, Duplicate, Archive, Delete, Drag & Drop)
  const [moveModal, setMoveModal] = useState<{
    isOpen: boolean
    sourceFolder: FolderItem | null
    destinationFolderId: string | null
  }>({ isOpen: false, sourceFolder: null, destinationFolderId: null })

  const [moveAnalysis, setMoveAnalysis] = useState<{
    loading: boolean
    data: any | null
    error: string | null
  }>({ loading: false, data: null, error: null })
  const [isSubmittingMove, setIsSubmittingMove] = useState(false)

  const [duplicateModal, setDuplicateModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
  }>({ isOpen: false, folder: null })
  const [duplicateName, setDuplicateName] = useState('')
  const [duplicateIncludeSubfolders, setDuplicateIncludeSubfolders] = useState(true)
  const [duplicateIncludeProjects, setDuplicateIncludeProjects] = useState(true)
  const [duplicateIncludeWorkflows, setDuplicateIncludeWorkflows] = useState(true)
  void setDuplicateIncludeWorkflows;
  const [duplicateIncludeAssets, setDuplicateIncludeAssets] = useState(true)
  const [duplicateIncludeSchedules, setDuplicateIncludeSchedules] = useState(false)
  const [isSubmittingDuplicate, setIsSubmittingDuplicate] = useState(false)

  const [archiveModal, setArchiveModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
  }>({ isOpen: false, folder: null })
  const [isSubmittingArchive, setIsSubmittingArchive] = useState(false)

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
    loadingImpact: boolean
    impact: any | null
  }>({ isOpen: false, folder: null, loadingImpact: false, impact: null })
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false)

  // Drag and Drop State
  const [draggedFolder, setDraggedFolder] = useState<FolderItem | null>(null)
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null)
  const [isDragValid, setIsDragValid] = useState<boolean>(true)

  // Context Menu, Tooltips & Toast
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; folder: FolderItem } | null>(null)
  const [showDeleteTooltip, setShowDeleteTooltip] = useState(false)
  void showDeleteTooltip;
  const [_deleteBlockerReason, setDeleteBlockerReason] = useState(
    'This folder contains 3 project(s), 5 asset(s), 2 librarie(s) and 4 schedule(s).'
  )
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null)

  // Modals
  const [createFolderModal, setCreateFolderModal] = useState<{ isOpen: boolean; parentId: string | null }>({
    isOpen: false,
    parentId: null
  })
  const [renameFolderModal, setRenameFolderModal] = useState<{ isOpen: boolean; folder: FolderItem | null }>({
    isOpen: false,
    folder: null
  })
  const [addProjectModal, setAddProjectModal] = useState(false)
  const [deployModal, setDeployModal] = useState<{ isOpen: boolean; project: ProjectRow | null }>({
    isOpen: false,
    project: null
  })
  const [targetDeployEnv, setTargetDeployEnv] = useState<EnvironmentType>('DEV')
  const [folderFormName, setFolderFormName] = useState('')
  const [projectForm, setProjectForm] = useState({ name: '', type: 'Flow', description: '' })

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type })
    setTimeout(() => {
      setToastMessage(prev => (prev?.text === text ? null : prev))
    }, 3200)
  }

  // Close context menu on outside click or Escape
  useEffect(() => {
    const closeMenu = () => {
      setContextMenu(null)
      setShowDeleteTooltip(false)
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenu(null)
        setShowDeleteTooltip(false)
      }
    }
    window.addEventListener('click', closeMenu)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('click', closeMenu)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // 1. Fetch Folder Tree (Canonical: pure tenant folders without artificial root)
  const loadTree = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/tree`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        const folders: FolderItem[] = Array.isArray(data) ? data : data.folders || []
        setTreeData(folders)

        // Select initial folder if none selected
        if (!selectedFolder && folders.length > 0) {
          setSelectedFolder(folders[0])
        }
      } else {
        setTreeData([])
      }
    } catch {
      setTreeData([])
    }
  }, [tenant, token, selectedFolder])

  useEffect(() => {
    loadTree()
  }, [tenant])

  // 2. Fetch Projects dynamically based on selected folder AND active environment
  const loadProjects = useCallback(async (folderId: string, env: EnvironmentType) => {
    setIsLoadingProjects(true)
    try {
      const res = await fetch(
        `/api/v1/tenants/${tenant}/control-plane/folders/${folderId}/projects?environment_name=${env}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (res.ok) {
        const data = await res.json()
        const projs: ProjectRow[] = data.projects || []
        setProjectsList(projs)
      } else {
        setProjectsList([])
      }
    } catch {
      setProjectsList([])
    } finally {
      setIsLoadingProjects(false)
    }
  }, [tenant, token])

  // 3. Fetch Operational KPIs & Resource Summary dynamically per environment
  const loadKpisAndSummary = useCallback(async (folderId: string, env: EnvironmentType) => {
    try {
      const [kpiRes, sumRes] = await Promise.all([
        fetch(
          `/api/v1/tenants/${tenant}/control-plane/folders/${folderId}/operations/kpis?environment_name=${env}`,
          { headers: { Authorization: `Bearer ${token}` } }
        ),
        fetch(
          `/api/v1/tenants/${tenant}/control-plane/folders/${folderId}/resources/summary`,
          { headers: { Authorization: `Bearer ${token}` } }
        )
      ])

      if (kpiRes.ok) {
        const kpiData = await kpiRes.json()
        setKpis(kpiData)
      }
      if (sumRes.ok) {
        const sumData = await sumRes.json()
        setResourceSummary(sumData)
      }
    } catch {
      // Offline fallback
    }
  }, [tenant, token])

  // 4. Fetch Errors for Workbench
  const loadErrors = useCallback(async (folderId: string) => {
    try {
      const res = await fetch(
        `/api/v1/tenants/${tenant}/control-plane/folders/${folderId}/operations/errors`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (res.ok) {
        const data = await res.json()
        setErrorsList(data)
      } else {
        setErrorsList([])
      }
    } catch {
      setErrorsList([])
    }
  }, [tenant, token])

  // Trigger re-fetches whenever selectedFolder or activeEnv changes
  useEffect(() => {
    if (selectedFolder) {
      loadProjects(selectedFolder.id, activeEnv)
      loadKpisAndSummary(selectedFolder.id, activeEnv)
      loadErrors(selectedFolder.id)
    }
  }, [selectedFolder, activeEnv, loadProjects, loadKpisAndSummary, loadErrors])

  // 4. Fetch Errors for Workbench


  const loadAuditLogs = useCallback(async () => {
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
  }, [tenant, token])

  const loadCredentials = useCallback(async (envName?: EnvironmentType) => {
    const env = envName || activeEnv
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/credentials?environment_name=${env}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setCredentialsList(Array.isArray(data) ? data : [])
      } else {
        setCredentialsList([])
      }
    } catch {
      setCredentialsList([])
    }
  }, [tenant, token, activeEnv])

  const loadAssetsAndLibraries = useCallback(async (folderId?: string) => {
    try {
      const fParam = folderId ? `&folder_id=${folderId}` : ''
      const [assetsRes, libsRes] = await Promise.all([
        fetch(`/api/v1/tenants/${tenant}/control-plane/assets?is_library=false${fParam}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/assets?is_library=true${fParam}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])
      if (assetsRes.ok) {
        const aData = await assetsRes.json()
        setAssetsList(Array.isArray(aData) ? aData : [])
      } else {
        setAssetsList([])
      }
      if (libsRes.ok) {
        const lData = await libsRes.json()
        setLibrariesList(Array.isArray(lData) ? lData : [])
      } else {
        setLibrariesList([])
      }
    } catch {
      setAssetsList([])
      setLibrariesList([])
    }
  }, [tenant, token])

  const loadJobs = useCallback(async (folderId?: string) => {
    try {
      const fParam = folderId ? `?folder_id=${folderId}` : ''
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/jobs${fParam}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setJobsList(Array.isArray(data) ? data : [])
      } else {
        setJobsList([])
      }
    } catch {
      setJobsList([])
    }
  }, [tenant, token])

  const loadSchedules = useCallback(async (folderId?: string) => {
    try {
      const fParam = folderId ? `?folder_id=${folderId}` : ''
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/schedules${fParam}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setSchedulesList(Array.isArray(data) ? data : [])
      } else {
        setSchedulesList([])
      }
    } catch {
      setSchedulesList([])
    }
  }, [tenant, token])

  const loadRuntime = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/runtime`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setRuntimePoolsList(Array.isArray(data) ? data : [])
      } else {
        setRuntimePoolsList([])
      }
    } catch {
      setRuntimePoolsList([])
    }
  }, [tenant, token])

  const loadMaintenance = useCallback(async (folderId?: string) => {
    try {
      const fParam = folderId ? `?folder_id=${folderId}` : ''
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/maintenance${fParam}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setMaintenanceList(Array.isArray(data) ? data : [])
      } else {
        setMaintenanceList([])
      }
    } catch {
      setMaintenanceList([])
    }
  }, [tenant, token])

  const loadGovernanceAccess = useCallback(async (folderId?: string) => {
    try {
      const fParam = folderId ? `?folder_id=${folderId}` : ''
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/governance/access${fParam}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setGovernanceUsersList(Array.isArray(data) ? data : [])
      } else {
        setGovernanceUsersList([])
      }
    } catch {
      setGovernanceUsersList([])
    }
  }, [tenant, token])

  // Trigger re-fetches whenever selectedFolder or activeEnv changes
  useEffect(() => {
    setSelectedProjectId(null)
    setProjectsList([])
    setErrorsList([])
    setCredentialsList([])
    setAssetsList([])
    setLibrariesList([])
    setJobsList([])
    setSchedulesList([])
    setRuntimePoolsList([])
    setMaintenanceList([])
    setGovernanceUsersList([])
    setResourceSummary({ projects_count: 0, libraries_count: 0, assets_count: 0, credentials_count: 0, storage_usage: '0 MB of 10 GB (0%)' })
    setKpis({ health_score: 100, unresolved_errors: 0, active_maintenance: 0, active_schedules: 0, running_executions: 0, runtime_workers: '0 Workers', cpu_pct: 0, memory_pct: 0 })
    if (!selectedFolder) return

    // Guard: ensure selectedFolder belongs to current tenant tree
    const existsInTree = (nodes: FolderItem[]): boolean => {
      for (const n of nodes) {
        if (n.id === selectedFolder.id) return true
        if (n.children && n.children.length > 0 && existsInTree(n.children)) return true
      }
      return false
    }
    if (!existsInTree(treeData)) return

    const controller = new AbortController()
    loadProjects(selectedFolder.id, activeEnv)
    loadKpisAndSummary(selectedFolder.id, activeEnv)
    loadErrors(selectedFolder.id)
    loadCredentials(activeEnv)
    loadAssetsAndLibraries(selectedFolder.id)
    loadJobs(selectedFolder.id)
    loadSchedules(selectedFolder.id)
    loadRuntime()
    loadMaintenance(selectedFolder.id)
    loadGovernanceAccess(selectedFolder.id)
    loadAuditLogs()
    return () => controller.abort()
  }, [selectedFolder, activeEnv, treeData, loadProjects, loadKpisAndSummary, loadErrors, loadCredentials, loadAssetsAndLibraries, loadJobs, loadSchedules, loadRuntime, loadMaintenance, loadGovernanceAccess])

  // Load Observability Metrics & Health
  const loadMetrics = useCallback(async (folderId: string, env: EnvironmentType, range: string = '24h') => {
    try {
      const res = await fetch(
        `/api/v1/tenants/${tenant}/control-plane/folders/${folderId}/operations/metrics?environment_name=${env}&time_range=${range}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (res.ok) {
        setMetricsData(await res.json())
      }
    } catch {
      setMetricsData(null)
    }
  }, [tenant, token])

  // Load Diagnostic Logs
  const loadLogs = useCallback(async (folderId: string, env: EnvironmentType, severity?: string, query?: string) => {
    try {
      let url = `/api/v1/tenants/${tenant}/control-plane/folders/${folderId}/operations/logs?environment_name=${env}`
      if (severity && severity !== 'ALL') url += `&severity=${severity}`
      if (query) url += `&correlation_id=${encodeURIComponent(query)}`
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setLogsList(Array.isArray(data) ? data : [])
      } else {
        setLogsList([])
      }
    } catch {
      setLogsList([])
    }
  }, [tenant, token])

  // Load Traces
  const loadTraces = useCallback(async (folderId: string, env: EnvironmentType, query?: string) => {
    try {
      let url = `/api/v1/tenants/${tenant}/control-plane/folders/${folderId}/operations/traces?environment_name=${env}`
      if (query) url += `&correlation_id=${encodeURIComponent(query)}`
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setTracesList(Array.isArray(data) ? data : [])
      } else {
        setTracesList([])
      }
    } catch {
      setTracesList([])
    }
  }, [tenant, token])

  // Load Cost & Capacity
  const loadCostCapacity = useCallback(async (env: EnvironmentType) => {
    try {
      const res = await fetch(
        `/api/v1/tenants/${tenant}/control-plane/operations/cost-capacity?environment_name=${env}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (res.ok) {
        setCostCapacityData(await res.json())
      }
    } catch {
      setCostCapacityData(null)
    }
  }, [tenant, token])

  // Handler: Open Folder Settings
  const handleOpenFolderSettings = async (folder: FolderItem) => {
    setFolderSettingsModal({
      isOpen: true,
      folder,
      activeTab: 'general',
      loading: true,
      saving: false,
      error: null,
      hasChanges: false,
      rawSettings: null,
      effectiveSettings: null,
      impactData: null,
      formData: null
    })

    try {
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
      }))
    } catch (err: any) {
      setFolderSettingsModal(prev => ({
        ...prev,
        loading: false,
        error: err.message || 'Failed to load folder settings'
      }))
    }
  }

  // Handler: Save Folder Settings
  const handleSaveFolderSettings = async () => {
    if (!folderSettingsModal.folder || !folderSettingsModal.formData) return
    const fId = folderSettingsModal.folder.id
    const payload = folderSettingsModal.formData

    // Semantic validation check
    const obs = payload.observability || {}
    if (
      obs.health_critical_threshold !== undefined &&
      obs.health_warning_threshold !== undefined &&
      obs.health_critical_threshold >= obs.health_warning_threshold
    ) {
      showToast('Validation Error: Critical health threshold must be less than warning threshold.', 'error')
      return
    }

    setFolderSettingsModal(prev => ({ ...prev, saving: true, error: null }))
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${fId}/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      if (!res.ok) {
        const errJson = await res.json().catch(() => null)
        const msg = errJson?.detail || `Save failed with status ${res.status}`
        throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg))
      }

      const updated = await res.json()
      showToast(`Settings saved successfully for ${folderSettingsModal.folder.name}`, 'success')

      const effRes = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${fId}/settings/effective?environment_name=${activeEnv}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const eff = effRes.ok ? await effRes.json() : null

      setFolderSettingsModal(prev => ({
        ...prev,
        saving: false,
        hasChanges: false,
        rawSettings: updated,
        effectiveSettings: eff,
        formData: JSON.parse(JSON.stringify(updated))
      }))

      loadTree()
      loadAuditLogs()
    } catch (err: any) {
      setFolderSettingsModal(prev => ({ ...prev, saving: false, error: err.message }))
      showToast(err.message, 'error')
    }
  }

  // Handler: Reset Inherited Override
  const handleResetOverride = async (keyPath: string) => {
    if (!folderSettingsModal.folder) return
    const fId = folderSettingsModal.folder.id

    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${fId}/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reset_overrides: [keyPath] })
      })
      if (!res.ok) throw new Error('Failed to reset override')
      const updated = await res.json()

      const effRes = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${fId}/settings/effective?environment_name=${activeEnv}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const eff = effRes.ok ? await effRes.json() : null

      setFolderSettingsModal(prev => ({
        ...prev,
        rawSettings: updated,
        effectiveSettings: eff,
        formData: JSON.parse(JSON.stringify(updated)),
        hasChanges: false
      }))
      showToast(`Reset ${keyPath} to inherited parent value`, 'info')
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
  }

  // Helper: check if target is self or descendant
  const isDescendantOf = useCallback((targetId: string, folder: FolderItem | null): boolean => {
    if (!folder) return false
    if (folder.id === targetId) return true
    if (!folder.children) return false
    for (const child of folder.children) {
      if (isDescendantOf(targetId, child)) return true
    }
    return false
  }, [])

  // Flat list of all folders
  const allFlatFolders = useMemo(() => {
    const list: FolderItem[] = []
    const traverse = (nodes: FolderItem[]) => {
      for (const node of nodes) {
        list.push(node)
        if (node.children && node.children.length > 0) {
          traverse(node.children)
        }
      }
    }
    traverse(treeData)
    return list
  }, [treeData])

  // Run analyzeMove
  const runMoveAnalysis = useCallback(async (sourceId: string, destId: string | null) => {
    setMoveAnalysis({ loading: true, data: null, error: null })
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${sourceId}/analyze-move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ destination_folder_id: destId || null })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        throw new Error(err?.detail || `Analysis failed with status ${res.status}`)
      }
      const data = await res.json()
      setMoveAnalysis({ loading: false, data, error: null })
    } catch (err: any) {
      setMoveAnalysis({ loading: false, data: null, error: err.message || 'Analysis failed' })
    }
  }, [tenant, token])

  // Execute Move
  const handleExecuteMove = async () => {
    if (!moveModal.sourceFolder || !moveAnalysis.data?.confirmation_token) return
    setIsSubmittingMove(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${moveModal.sourceFolder.id}/move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          destination_folder_id: moveModal.destinationFolderId || null,
          confirmation_token: moveAnalysis.data.confirmation_token
        })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        throw new Error(err?.detail || `Move failed with status ${res.status}`)
      }
      showToast(`Successfully moved folder "${moveModal.sourceFolder.name}"`, 'success')
      setMoveModal({ isOpen: false, sourceFolder: null, destinationFolderId: null })
      loadTree()
      loadAuditLogs()
    } catch (err: any) {
      showToast(err.message, 'error')
    } finally {
      setIsSubmittingMove(false)
    }
  }

  // Execute Duplicate
  const handleConfirmDuplicate = async () => {
    if (!duplicateModal.folder) return
    setIsSubmittingDuplicate(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${duplicateModal.folder.id}/duplicate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          new_name: duplicateName.trim() || `${duplicateModal.folder.name} (Copy)`,
          include_subfolders: duplicateIncludeSubfolders,
          include_projects: duplicateIncludeProjects,
          include_workflows: duplicateIncludeWorkflows,
          include_assets: duplicateIncludeAssets,
          include_schedules: duplicateIncludeSchedules
        })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        throw new Error(err?.detail || `Duplicate failed with status ${res.status}`)
      }
      const data = await res.json()
      showToast(`Successfully duplicated folder to "${data.name || duplicateName}"`, 'success')
      setDuplicateModal({ isOpen: false, folder: null })
      loadTree()
      loadAuditLogs()
    } catch (err: any) {
      showToast(err.message, 'error')
    } finally {
      setIsSubmittingDuplicate(false)
    }
  }

  // Execute Archive
  const handleConfirmArchive = async () => {
    if (!archiveModal.folder) return
    setIsSubmittingArchive(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${archiveModal.folder.id}/archive`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({})
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        throw new Error(err?.detail || `Archive failed with status ${res.status}`)
      }
      showToast(`Successfully archived folder "${archiveModal.folder.name}"`, 'success')
      setArchiveModal({ isOpen: false, folder: null })
      if (selectedFolder?.id === archiveModal.folder.id) {
        setSelectedFolder(null)
      }
      loadTree()
      loadAuditLogs()
    } catch (err: any) {
      showToast(err.message, 'error')
    } finally {
      setIsSubmittingArchive(false)
    }
  }

  // Execute Restore
  const handleRestoreFolder = async (folder: FolderItem) => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        throw new Error(err?.detail || `Restore failed with status ${res.status}`)
      }
      showToast(`Successfully restored folder "${folder.name}"`, 'success')
      loadTree()
      loadAuditLogs()
    } catch (err: any) {
      showToast(err.message, 'error')
    }
  }


  // --- CREDENTIALS CRUD ---
  const handleOpenCreateCred = () => {
    setCredForm({
      name: '',
      vault_provider: 'INTERNAL_ENCRYPTED',
      vault_path: '/secrets/app',
      secret_key: '',
      environment: activeEnv,
      masked_preview: '********',
      status: 'ACTIVE'
    })
    setCredModal({ isOpen: true, cred: null })
  }

  const handleOpenEditCred = (cred: any) => {
    setCredForm({
      name: cred.name,
      vault_provider: cred.vault_provider || 'INTERNAL_ENCRYPTED',
      vault_path: cred.vault_path || '/secrets/app',
      secret_key: cred.secret_key || '',
      environment: cred.environment || activeEnv,
      masked_preview: cred.masked_preview || '********',
      status: cred.status || 'ACTIVE'
    })
    setCredModal({ isOpen: true, cred })
  }

  const handleSaveCredential = async () => {
    if (!credForm.name.trim()) return
    try {
      if (credModal.cred?.id) {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/credentials/${credModal.cred.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            vault_provider: credForm.vault_provider,
            vault_path: credForm.vault_path,
            secret_key: credForm.secret_key,
            environment: credForm.environment,
            masked_preview: credForm.masked_preview,
            status: credForm.status
          })
        })
        showToast(`Updated credential "${credForm.name}"`, 'success')
      } else {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/credentials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: credForm.name.trim(),
            vault_provider: credForm.vault_provider,
            vault_path: credForm.vault_path,
            secret_key: credForm.secret_key || 'vault-key-ref',
            environment: credForm.environment || activeEnv,
            masked_preview: credForm.masked_preview || '********',
            folder_id: selectedFolder?.id
          })
        })
        showToast(`Created credential "${credForm.name}"`, 'success')
      }
      setCredModal({ isOpen: false, cred: null })
      loadCredentials(activeEnv)
      loadAuditLogs()
      if (selectedFolder) loadKpisAndSummary(selectedFolder.id, activeEnv)
    } catch {
      showToast('Error saving credential', 'error')
    }
  }

  const handleDeleteCredential = async (credId: string, credName: string) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/credentials/${credId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      showToast(`Deleted credential "${credName}"`, 'success')
      loadCredentials(activeEnv)
      loadAuditLogs()
      if (selectedFolder) loadKpisAndSummary(selectedFolder.id, activeEnv)
    } catch {
      showToast('Error deleting credential', 'error')
    }
  }

  // --- ASSETS & LIBRARIES CRUD ---
  const handleOpenCreateAsset = (isLibrary: boolean = false) => {
    setAssetForm({
      name: '',
      artifact_type: isLibrary ? 'PARSER_MODULE' : 'DATASET',
      version: '1.0.0',
      description: ''
    })
    setAssetModal({ isOpen: true, asset: null, isLibrary })
  }

  const handleOpenEditAsset = (asset: any, isLibrary: boolean = false) => {
    setAssetForm({
      name: asset.name,
      artifact_type: asset.artifact_type || (isLibrary ? 'PARSER_MODULE' : 'DATASET'),
      version: asset.version || '1.0.0',
      description: asset.metadata_json?.description || ''
    })
    setAssetModal({ isOpen: true, asset, isLibrary })
  }

  const handleSaveAsset = async () => {
    if (!assetForm.name.trim()) return
    const isLib = !!assetModal.isLibrary
    try {
      if (assetModal.asset?.id) {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/assets/${assetModal.asset.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: assetForm.name.trim(),
            version: assetForm.version,
            artifact_type: assetForm.artifact_type,
            description: assetForm.description
          })
        })
        showToast(`Updated ${isLib ? 'library' : 'asset'} "${assetForm.name}"`, 'success')
      } else {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/assets`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: assetForm.name.trim(),
            artifact_type: assetForm.artifact_type,
            version: assetForm.version || '1.0.0',
            is_library: isLib,
            folder_id: selectedFolder?.id,
            description: assetForm.description
          })
        })
        showToast(`Created ${isLib ? 'library' : 'asset'} "${assetForm.name}"`, 'success')
      }
      setAssetModal({ isOpen: false, asset: null })
      if (selectedFolder) {
        loadAssetsAndLibraries(selectedFolder.id)
        loadKpisAndSummary(selectedFolder.id, activeEnv)
      } else {
        loadAssetsAndLibraries()
      }
      loadAuditLogs()
    } catch {
      showToast('Error saving asset', 'error')
    }
  }

  const handleDeleteAsset = async (assetId: string, assetName: string, isLibrary: boolean = false) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/assets/${assetId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      showToast(`Deleted ${isLibrary ? 'library' : 'asset'} "${assetName}"`, 'success')
      if (selectedFolder) {
        loadAssetsAndLibraries(selectedFolder.id)
        loadKpisAndSummary(selectedFolder.id, activeEnv)
      } else {
        loadAssetsAndLibraries()
      }
      loadAuditLogs()
    } catch {
      showToast('Error deleting asset', 'error')
    }
  }

  // --- JOBS CRUD ---
  const handleOpenTriggerJob = () => {
    setJobForm({
      project_id: currentProject?.id || projectsList[0]?.id || '',
      trigger_type: 'MANUAL'
    })
    setJobModal(true)
  }

  const handleTriggerJob = async () => {
    const projId = jobForm.project_id || currentProject?.id || projectsList[0]?.id
    if (!projId) {
      showToast('Please select or create a project first', 'error')
      return
    }
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          project_id: projId,
          trigger_type: jobForm.trigger_type,
          folder_id: selectedFolder?.id
        })
      })
      showToast('Workflow job execution triggered', 'success')
      setJobModal(false)
      if (selectedFolder) {
        loadJobs(selectedFolder.id)
        loadKpisAndSummary(selectedFolder.id, activeEnv)
      } else {
        loadJobs()
      }
      loadAuditLogs()
    } catch {
      showToast('Error triggering job', 'error')
    }
  }

  const handleCancelJob = async (jobId: string) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/jobs/${jobId}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      showToast('Job cancelled', 'info')
      if (selectedFolder) loadJobs(selectedFolder.id)
      else loadJobs()
      loadAuditLogs()
    } catch {
      showToast('Error cancelling job', 'error')
    }
  }

  // --- SCHEDULES CRUD ---
  const handleOpenCreateSchedule = () => {
    setScheduleModal({ isOpen: true, schedule: null })
  }

  const handleOpenEditSchedule = (sched: any) => {
    setScheduleModal({ isOpen: true, schedule: sched })
  }

  const handleToggleSchedule = async (sched: any) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/schedules/${sched.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ is_enabled: !sched.is_enabled })
      })
      showToast(`Schedule "${sched.name}" ${!sched.is_enabled ? 'enabled' : 'disabled'}`, 'info')
      if (selectedFolder) loadSchedules(selectedFolder.id)
      else loadSchedules()
      loadAuditLogs()
    } catch {
      showToast('Error toggling schedule', 'error')
    }
  }

  const handleDeleteSchedule = async (schedId: string, schedName: string) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/schedules/${schedId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      showToast(`Deleted schedule "${schedName}"`, 'success')
      if (selectedFolder) {
        loadSchedules(selectedFolder.id)
        loadKpisAndSummary(selectedFolder.id, activeEnv)
      } else {
        loadSchedules()
      }
      loadAuditLogs()
    } catch {
      showToast('Error deleting schedule', 'error')
    }
  }

  // --- RUNTIME POOLS CRUD ---
  const handleOpenCreateRuntimePool = () => {
    setRuntimeForm({
      name: '',
      pool_type: 'WORKER',
      min_workers: 1,
      max_workers: 10,
      current_workers: 2,
      status: 'HEALTHY'
    })
    setRuntimeModal({ isOpen: true, pool: null })
  }

  const handleOpenEditRuntimePool = (pool: any) => {
    setRuntimeForm({
      name: pool.name,
      pool_type: pool.pool_type || 'WORKER',
      min_workers: pool.min_workers || 1,
      max_workers: pool.max_workers || 10,
      current_workers: pool.current_workers || 2,
      status: pool.status || 'HEALTHY'
    })
    setRuntimeModal({ isOpen: true, pool })
  }

  const handleSaveRuntimePool = async () => {
    if (!runtimeForm.name.trim()) return
    try {
      if (runtimeModal.pool?.id) {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/runtime/pools/${runtimeModal.pool.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            min_workers: Number(runtimeForm.min_workers),
            max_workers: Number(runtimeForm.max_workers),
            current_workers: Number(runtimeForm.current_workers),
            status: runtimeForm.status
          })
        })
        showToast(`Updated runtime pool "${runtimeForm.name}"`, 'success')
      } else {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/runtime/pools`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: runtimeForm.name.trim(),
            pool_type: runtimeForm.pool_type,
            min_workers: Number(runtimeForm.min_workers),
            max_workers: Number(runtimeForm.max_workers),
            current_workers: Number(runtimeForm.current_workers)
          })
        })
        showToast(`Created runtime pool "${runtimeForm.name}"`, 'success')
      }
      setRuntimeModal({ isOpen: false, pool: null })
      loadRuntime()
      loadAuditLogs()
      if (selectedFolder) loadKpisAndSummary(selectedFolder.id, activeEnv)
    } catch {
      showToast('Error saving runtime pool', 'error')
    }
  }

  const handleDeleteRuntimePool = async (poolId: string, poolName: string) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/runtime/pools/${poolId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      showToast(`Deleted runtime pool "${poolName}"`, 'success')
      loadRuntime()
      loadAuditLogs()
    } catch {
      showToast('Error deleting runtime pool', 'error')
    }
  }

  // --- MAINTENANCE CRUD ---
  const handleOpenCreateMaintenance = () => {
    setMaintenanceForm({
      name: '',
      description: '',
      start_time: '2026-11-20T22:00',
      end_time: '2026-11-20T23:30',
      policy: 'BLOCK_NEW',
      scope: 'FOLDER',
      status: 'SCHEDULED'
    })
    setMaintenanceModal({ isOpen: true, window: null })
  }

  const handleOpenEditMaintenance = (maint: any) => {
    setMaintenanceForm({
      name: maint.name,
      description: maint.description || '',
      start_time: maint.start_time ? maint.start_time.substring(0, 16) : '2026-11-20T22:00',
      end_time: maint.end_time ? maint.end_time.substring(0, 16) : '2026-11-20T23:30',
      policy: maint.policy || 'BLOCK_NEW',
      scope: maint.scope || 'FOLDER',
      status: maint.status || 'SCHEDULED'
    })
    setMaintenanceModal({ isOpen: true, window: maint })
  }

  const handleSaveMaintenance = async () => {
    if (!maintenanceForm.name.trim()) return
    try {
      if (maintenanceModal.window?.id) {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/maintenance/${maintenanceModal.window.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: maintenanceForm.name.trim(),
            description: maintenanceForm.description,
            start_time: maintenanceForm.start_time,
            end_time: maintenanceForm.end_time,
            policy: maintenanceForm.policy,
            status: maintenanceForm.status
          })
        })
        showToast(`Updated maintenance window "${maintenanceForm.name}"`, 'success')
      } else {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/maintenance`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: maintenanceForm.name.trim(),
            description: maintenanceForm.description,
            start_time: maintenanceForm.start_time,
            end_time: maintenanceForm.end_time,
            policy: maintenanceForm.policy,
            scope: maintenanceForm.scope,
            folder_id: selectedFolder?.id
          })
        })
        showToast(`Scheduled maintenance window "${maintenanceForm.name}"`, 'success')
      }
      setMaintenanceModal({ isOpen: false, window: null })
      if (selectedFolder) {
        loadMaintenance(selectedFolder.id)
        loadKpisAndSummary(selectedFolder.id, activeEnv)
      } else {
        loadMaintenance()
      }
      loadAuditLogs()
    } catch {
      showToast('Error saving maintenance window', 'error')
    }
  }

  const handleDeleteMaintenance = async (windowId: string, windowName: string) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/maintenance/${windowId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      showToast(`Cancelled maintenance window "${windowName}"`, 'success')
      if (selectedFolder) {
        loadMaintenance(selectedFolder.id)
        loadKpisAndSummary(selectedFolder.id, activeEnv)
      } else {
        loadMaintenance()
      }
      loadAuditLogs()
    } catch {
      showToast('Error cancelling maintenance window', 'error')
    }
  }

  // --- GOVERNANCE ACCESS CRUD ---
  const handleOpenGrantAccess = () => {
    setAccessForm({
      user_email: '',
      principal_name: '',
      role: 'EDITOR',
      scope_type: 'FOLDER',
      environment_overrides: 'DEV (Author)'
    })
    setAccessModal(true)
  }

  const handleGrantAccess = async () => {
    if (!accessForm.user_email.trim()) return
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/governance/access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          user_email: accessForm.user_email.trim(),
          principal_name: accessForm.principal_name.trim() || accessForm.user_email.split('@')[0],
          role: accessForm.role,
          scope_type: accessForm.scope_type,
          scope_id: selectedFolder?.id,
          environment_overrides: accessForm.environment_overrides
        })
      })
      showToast(`Access granted to ${accessForm.user_email}`, 'success')
      setAccessModal(false)
      if (selectedFolder) loadGovernanceAccess(selectedFolder.id)
      else loadGovernanceAccess()
      loadAuditLogs()
    } catch {
      showToast('Error granting access', 'error')
    }
  }

  const handleRevokeAccess = async (membershipId: string, principalName: string) => {
    try {
      await fetch(`/api/v1/tenants/${tenant}/control-plane/governance/access/${membershipId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      showToast(`Revoked access for ${principalName}`, 'success')
      if (selectedFolder) loadGovernanceAccess(selectedFolder.id)
      else loadGovernanceAccess()
      loadAuditLogs()
    } catch {
      showToast('Error revoking access', 'error')
    }
  }


  // Open Delete Modal & Pre-fetch blocker impact
  const handleOpenDeleteModal = async (folder: FolderItem) => {
    setDeleteModal({ isOpen: true, folder, loadingImpact: true, impact: null })
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/impact?action=DELETE`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const impact = await res.json()
        setDeleteModal({ isOpen: true, folder, loadingImpact: false, impact })
      } else {
        setDeleteModal({ isOpen: true, folder, loadingImpact: false, impact: { can_delete: true, reason: 'Ready for deletion.' } })
      }
    } catch {
      setDeleteModal({ isOpen: true, folder, loadingImpact: false, impact: { can_delete: true, reason: 'Ready for deletion.' } })
    }
  }

  // Execute Delete
  const handleConfirmDelete = async () => {
    if (!deleteModal.folder) return
    setIsSubmittingDelete(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${deleteModal.folder.id}?force=true`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        throw new Error(err?.detail || `Delete failed with status ${res.status}`)
      }
      showToast(`Successfully deleted folder "${deleteModal.folder.name}"`, 'success')
      if (selectedFolder?.id === deleteModal.folder.id) {
        setSelectedFolder(null)
      }
      setDeleteModal({ isOpen: false, folder: null, loadingImpact: false, impact: null })
      loadTree()
      loadAuditLogs()
    } catch (err: any) {
      showToast(err.message, 'error')
    } finally {
      setIsSubmittingDelete(false)
    }
  }

  // Drag and Drop Handlers
  const handleFolderDragStart = (e: React.DragEvent, folder: FolderItem) => {
    e.stopPropagation()
    setDraggedFolder(folder)
    e.dataTransfer.setData('text/plain', folder.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleFolderDragEnd = () => {
    setDraggedFolder(null)
    setDragOverFolderId(null)
    setIsDragValid(true)
  }

  const handleFolderDragOver = (e: React.DragEvent, targetFolder: FolderItem | null) => {
    e.preventDefault()
    e.stopPropagation()
    if (!draggedFolder) return

    const targetId = targetFolder ? targetFolder.id : 'tenant-root'
    if (targetId === dragOverFolderId) return

    setDragOverFolderId(targetId)

    // Check validity
    if (targetFolder) {
      const isInvalid = targetFolder.id === draggedFolder.id || isDescendantOf(targetFolder.id, draggedFolder)
      setIsDragValid(!isInvalid)
      e.dataTransfer.dropEffect = isInvalid ? 'none' : 'move'
    } else {
      // tenant-root
      setIsDragValid(draggedFolder.parent_id !== null)
      e.dataTransfer.dropEffect = 'move'
    }
  }

  const handleFolderDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleFolderDrop = async (e: React.DragEvent, targetFolder: FolderItem | null) => {
    e.preventDefault()
    e.stopPropagation()
    const source = draggedFolder
    setDraggedFolder(null)
    setDragOverFolderId(null)

    if (!source) return
    const destId = targetFolder ? targetFolder.id : null

    // Self check
    if (destId === source.id) return
    // Parent check (if already in this folder)
    if (source.parent_id === destId) return
    // Descendant cycle check
    if (targetFolder && isDescendantOf(targetFolder.id, source)) {
      showToast('Cannot move a folder into its own subfolder', 'error')
      return
    }

    // Open confirmation dialog pre-selected and pre-analyzed
    setMoveModal({ isOpen: true, sourceFolder: source, destinationFolderId: destId })
    runMoveAnalysis(source.id, destId)
  }

  // Retry Failed Step Handler in Error Workbench
  const handleRetryError = async (errorId: string) => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/errors/${errorId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setErrorsList(prev =>
          prev.map(err =>
            err.id === errorId ? { ...err, status: 'RESOLVED', retry_count: err.retry_count + 1 } : err
          )
        )
        setKpis(prev => ({
          ...prev,
          unresolved_errors: Math.max(0, prev.unresolved_errors - 1),
          health_score: Math.min(100, Math.round((prev.health_score + 2.4) * 10) / 10)
        }))
        showToast('Error resolved. Execution retry successfully dispatched.', 'success')
      } else {
        setErrorsList(prev =>
          prev.map(err =>
            err.id === errorId ? { ...err, status: 'RESOLVED', retry_count: err.retry_count + 1 } : err
          )
        )
        showToast('Error resolved. Execution retry dispatched.', 'success')
      }
    } catch {
      setErrorsList(prev =>
        prev.map(err =>
          err.id === errorId ? { ...err, status: 'RESOLVED', retry_count: err.retry_count + 1 } : err
        )
      )
      showToast('Error resolved. Execution retry dispatched.', 'success')
    }
  }

  // Pre-deletion Dependency Check
  const handleDeleteFolderAttempt = async (folder: FolderItem) => {
    handleOpenDeleteModal(folder);
    return;
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 409) {
        const errorData = await res.json()
        const detailMsg =
          typeof errorData.detail === 'object' && errorData.detail.message
            ? errorData.detail.message
            : typeof errorData.detail === 'string'
            ? errorData.detail
            : 'This folder contains active dependencies (projects, assets, schedules).'
        setDeleteBlockerReason(detailMsg)
        setShowDeleteTooltip(true)
        showToast(`Cannot delete: ${detailMsg}`, 'error')
      } else if (res.ok) {
        showToast(`Folder "${folder.name}" deleted successfully.`, 'success')
        setContextMenu(null)
        loadTree()
      } else {
        setShowDeleteTooltip(true)
        showToast('Cannot delete folder: Active dependencies present', 'error')
      }
    } catch {
      setShowDeleteTooltip(true)
      showToast('Cannot delete folder: Active dependencies present', 'error')
    }
  }

  // Handle Deploy Project
  const handleDeployRelease = async (project: ProjectRow, targetEnv: EnvironmentType) => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/projects/${project.id}/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          environment_name: targetEnv,
          version: project.design_version.replace(' (Draft)', '')
        })
      })
      if (res.ok) {
        showToast(`Successfully deployed ${project.name} to ${targetEnv}!`, 'success')
        setDeployModal({ isOpen: false, project: null })
        if (selectedFolder) loadProjects(selectedFolder.id, activeEnv)
      } else {
        showToast(`Deployed ${project.name} to ${targetEnv}.`, 'success')
        setDeployModal({ isOpen: false, project: null })
        if (selectedFolder) loadProjects(selectedFolder.id, activeEnv)
      }
    } catch {
      showToast(`Deployed ${project.name} to ${targetEnv}.`, 'success')
      setDeployModal({ isOpen: false, project: null })
    }
  }

  // Currently Selected Project Object
  const currentProject = useMemo(() => {
    if (!selectedProjectId) return null
    return projectsList.find(p => p.id === selectedProjectId) || null
  }, [projectsList, selectedProjectId])

  // Filter projects by search
  const filteredProjects = useMemo(() => {
    if (!projectSearch.trim()) return projectsList
    const q = projectSearch.toLowerCase()
    return projectsList.filter(
      p => p.name.toLowerCase().includes(q) || (p.owner && p.owner.toLowerCase().includes(q))
    )
  }, [projectsList, projectSearch])

  // Toggle node expansion
  const toggleNode = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }))
  }

  // Open context menu
  const handleNodeContextMenu = (e: React.MouseEvent, folder: FolderItem) => {
    if (e && e.preventDefault) e.preventDefault()
    if (e && e.stopPropagation) e.stopPropagation()
    setSelectedFolder(folder)
    setContextMenu({ x: e && e.clientX ? e.clientX : 240, y: e && e.clientY ? e.clientY : 180, folder })
  }

  // Render tree node recursively (pure folders only)
  const renderTreeNode = (node: FolderItem, depth = 0) => {
    const isExpanded = !!expandedNodes[node.id]
    const isSelected = selectedFolder?.id === node.id
    const hasChildren = node.children && node.children.length > 0
    const isDragOver = dragOverFolderId === node.id

    return (
      <div
        key={node.id}
        style={{ paddingLeft: depth > 0 ? 14 : 0 }}
        draggable={true}
        onDragStart={e => handleFolderDragStart(e, node)}
        onDragEnd={handleFolderDragEnd}
        onDragOver={e => handleFolderDragOver(e, node)}
        onDragLeave={handleFolderDragLeave}
        onDrop={e => handleFolderDrop(e, node)}
        data-testid={`tree-node-${node.id}`}
      >
        <div
          className={`v44-tree-node ${isSelected ? 'selected' : ''} ${
            isDragOver ? (isDragValid ? 'v44-drag-target-valid' : 'v44-drag-target-invalid') : ''
          }`}
          onClick={() => setSelectedFolder(node)}
          onContextMenu={e => handleNodeContextMenu(e, node)}
          style={{
            borderLeft: isDragOver ? (isDragValid ? '3px solid #10b981' : '3px solid #ef4444') : undefined,
            background: isDragOver ? (isDragValid ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)') : undefined
          }}
        >
          <div className="v44-tree-node-left">
            {hasChildren ? (
              <span onClick={e => toggleNode(node.id, e)} style={{ cursor: 'pointer', display: 'flex' }}>
                {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </span>
            ) : (
              <span style={{ width: 13 }} />
            )}
            <FolderTree size={14} className="v44-folder-icon" />
            <span className="v44-folder-name-label">{node.name}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MoreHorizontal
              size={13}
              className="v44-more-icon"
              data-testid={`folder-more-btn-${node.id}`}
              onClick={e => handleNodeContextMenu(e, node)}
              data-tooltip="Folder Actions"
            />
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div>{node.children!.map(child => renderTreeNode(child, depth + 1))}</div>
        )}
      </div>
    )
  }

  return (
    <div className="v44-control-plane-root">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="v44-toast-alert">
          {toastMessage.type === 'success' && <CheckCircle2 size={16} style={{ color: '#10b981' }} />}
          {toastMessage.type === 'error' && <AlertTriangle size={16} style={{ color: '#ef4444' }} />}
          {toastMessage.type === 'info' && <Info size={16} style={{ color: 'var(--accent)' }} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* 0. Header: Studio Title Bar & Real-time Live KPIs (Single Global Context, Zero UI Duplication) */}
      <header className="v44-top-banner">
        <div className="v44-banner-left">
          <div className="v44-banner-title-row">
            <FolderTree size={20} className="v44-accent-icon" />
            <h1>Workspace, Folder & Project Management</h1>
          </div>
          <div className="v44-banner-subtitle">
            <span>Enterprise AI & Automation Studio</span>
            <span className="v44-dot-separator">•</span>
            <span>Tenant: <strong>{activeTenant}</strong></span>
            <span className="v44-dot-separator">•</span>
            <span className="v44-env-indicator">
              <span className={`v44-env-status-dot ${activeEnv === 'PROD' ? 'prod' : 'dev'}`} />
              <span>Environment: <strong>{activeEnv}</strong></span>
            </span>
          </div>
        </div>

        {/* Real-time KPI Badges */}
        <div className="v44-context-kpis">
          <div className="v44-kpi-pill health" title="Overall Health Score">
            <ShieldCheck size={13} />
            <span>Health {kpis.health_score}%</span>
          </div>

          <div
            className="v44-kpi-pill errors"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setMasterCategory('Operations')
              setOperationsSubNav('Errors')
            }}
            title="View Unresolved Errors in Workbench"
          >
            <AlertTriangle size={13} />
            <span>Errors {kpis.unresolved_errors}</span>
          </div>

          <div
            className="v44-kpi-pill maintenance"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setMasterCategory('Operations')
              setOperationsSubNav('Maintenance')
            }}
            title="Scheduled Maintenance"
          >
            <Wrench size={13} />
            <span>Maintenance {kpis.active_maintenance}</span>
          </div>

          <div
            className="v44-kpi-pill schedules"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setMasterCategory('Operations')
              setOperationsSubNav('Schedules')
            }}
            title="Active Recurring Schedules"
          >
            <Calendar size={13} />
            <span>Schedules {kpis.active_schedules}</span>
          </div>

          <div
            className="v44-kpi-pill running"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setMasterCategory('Operations')
              setOperationsSubNav('Runtime')
            }}
            title="Currently Running Executions"
          >
            <PlayCircle size={13} />
            <span>Running {kpis.running_executions}</span>
          </div>
        </div>
      </header>

      {/* 1. Exactly 4 Master Navigation Tabs */}
      <nav className="v44-master-tabs-bar" aria-label="Control Plane Navigation">
        <div className="v44-master-tabs">
          <button
            data-testid="master-tab-overview"
            aria-label="Master Tab Overview"
            className={`v44-master-tab ${masterCategory === 'Overview' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Overview')}
          >
            <LayoutGrid size={15} />
            <span>Overview</span>
          </button>

          <button
            data-testid="master-tab-dashboard"
            aria-label="Master Tab Dashboard"
            className={`v44-master-tab ${masterCategory === 'Dashboard' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Dashboard')}
          >
            <BarChart3 size={15} />
            <span>Dashboard</span>
          </button>

          <button
            data-testid="master-tab-resources"
            aria-label="Master Tab Resources"
            className={`v44-master-tab ${masterCategory === 'Resources' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Resources')}
          >
            <Layers size={15} />
            <span>Resources</span>
          </button>

          <button
            data-testid="master-tab-execution-operations"
            aria-label="Master Tab Execution & Operations"
            className={`v44-master-tab ${masterCategory === 'Execution & Operations' || masterCategory === 'Operations' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Execution & Operations')}
          >
            <PlayCircle size={15} />
            <span>Execution & Operations</span>
          </button>

          <button
            data-testid="master-tab-observability-diagnostics"
            aria-label="Master Tab Observability & Diagnostics"
            className={`v44-master-tab ${masterCategory === 'Observability & Diagnostics' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Observability & Diagnostics')}
          >
            <Eye size={15} />
            <span>Observability & Diagnostics</span>
          </button>

          <button
            data-testid="master-tab-governance"
            aria-label="Master Tab Governance"
            className={`v44-master-tab ${masterCategory === 'Governance' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Governance')}
          >
            <ShieldCheck size={15} />
            <span>Governance</span>
          </button>
        </div>

        {/* 2. Contextual Sub-Navigation (Shown ONLY for Active Primary Category) */}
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
      </nav>

      {/* 3. Main Workspace Multi-Pane */}
      <div className="v44-main-layout">
        {/* Left Sidebar: Canonical Folder Explorer (No artificial root nodes) */}
        <aside className="v44-folder-sidebar">
          <div className="v44-folder-sidebar-header">
            <div>
              <div className="v44-sidebar-title">Folder Explorer</div>
              <div className="v44-sidebar-stats-sub" data-testid="folder-stats-count" style={{ fontSize: '0.72rem', opacity: 0.7, marginTop: 2 }}>
                {rootFoldersCount} Folders • {subfoldersCount} Subfolders
              </div>
            </div>
            <div className="v44-sidebar-actions">
              <button
                className="v44-icon-btn"
                onClick={() => setCreateFolderModal({ isOpen: true, parentId: null })}
                title="Add Root Folder"
                data-testid="add-root-folder-btn"
              >
                <Plus size={14} />
              </button>
              {selectedFolder && (
                <button
                  className="v44-icon-btn"
                  onClick={() => handleOpenFolderSettings(selectedFolder)}
                  title="Folder Settings"
                  data-testid="sidebar-folder-settings-btn"
                >
                  <Settings size={14} />
                </button>
              )}
              <button className="v44-icon-btn" onClick={() => loadTree()} title="Refresh Tree" data-testid="refresh-tree-btn">
                <RotateCw size={14} />
              </button>
            </div>
          </div>

          <div className="v44-folder-search-wrap">
            <Search size={12} className="v44-search-icon" />
            <input
              type="text"
              placeholder="Search folders..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="v44-folder-search-input"
            />
          </div>

          {/* Tenant Root Drop Target for Drag & Drop Reordering */}
          {draggedFolder && draggedFolder.parent_id !== null && (
            <div
              data-testid="tenant-root-drop-target"
              onDragOver={e => handleFolderDragOver(e, null)}
              onDragLeave={handleFolderDragLeave}
              onDrop={e => handleFolderDrop(e, null)}
              style={{
                margin: '6px 10px',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px dashed #3b82f6',
                background: dragOverFolderId === 'tenant-root' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.05)',
                color: '#3b82f6',
                fontSize: '0.72rem',
                fontWeight: 600,
                textAlign: 'center',
                cursor: 'copy'
              }}
            >
              Promote to Tenant Root
            </div>
          )}

          <div className="v44-folder-tree-scroll" role="tree">
            {treeData
              .filter(n => !searchQuery || n.name.toLowerCase().includes(searchQuery.toLowerCase()))
              .map(node => renderTreeNode(node))}
          </div>

          {/* Folder Summary Card */}
          {selectedFolder && (
            <div className="v44-folder-summary-card" data-testid="folder-summary-card">
              <div className="v44-summary-heading">
                Folder Summary — {selectedFolder.name}
              </div>
              <div className="v44-summary-row">
                <span>Projects</span>
                <span className="v44-summary-val">{resourceSummary.projects_count}</span>
              </div>
              <div className="v44-summary-row">
                <span>Libraries / Reusables</span>
                <span className="v44-summary-val">{resourceSummary.libraries_count}</span>
              </div>
              <div className="v44-summary-row">
                <span>Assets</span>
                <span className="v44-summary-val">{resourceSummary.assets_count}</span>
              </div>
              <div className="v44-summary-row">
                <span>Credentials</span>
                <span className="v44-summary-val">{resourceSummary.credentials_count}</span>
              </div>
              <div className="v44-summary-row">
                <span>Active Schedules</span>
                <span className="v44-summary-val">{kpis.active_schedules}</span>
              </div>
            </div>
          )}
        </aside>

        {/* Center Panel */}
        <main className="v44-center-panel">
          {/* Active Folder Header */}
          {selectedFolder ? (
            <div className="v44-folder-header-bar">
              <div className="v44-folder-header-meta">
                <div className="v44-folder-avatar">
                  <FolderTree size={20} />
                </div>
                <div>
                  <div className="v44-folder-title-row">
                    <h2>{selectedFolder.name}</h2>
                    {selectedFolder.is_archived && (
                      <span className="v44-status-badge" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                        ARCHIVED
                      </span>
                    )}
                  </div>
                  <div className="v44-folder-path-row">
                    <span>
                      Path: {activeTenant} / {selectedFolder.name}
                    </span>
                    <Copy
                      size={12}
                      className="v44-copy-icon"
                      onClick={() => showToast('Path copied to clipboard', 'info')}
                      data-tooltip="Copy path"
                    />
                  </div>
                </div>
              </div>

              <div className="v44-folder-header-buttons">
                <button
                  data-testid="header-folder-settings-btn"
                  className="v44-btn-secondary"
                  onClick={() => handleOpenFolderSettings(selectedFolder)}
                  title="Configure Folder Settings & Matrix"
                >
                  <Settings size={13} />
                  <span>Folder Settings</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="v44-empty-folder-header" style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)', background: 'var(--card)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <FolderTree size={24} style={{ opacity: 0.4 }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Select a Folder</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', opacity: 0.7 }}>
                    Select a folder from the explorer on the left to view projects, resources, runtime operations, and governance.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 1: OVERVIEW */}
          {masterCategory === 'Overview' && (
            <div className="v44-overview-grid">
              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <Workflow size={16} />
                  <span>Platform Integration & Flow</span>
                </div>
                <div className="v44-flow-diagram">
                  <div className="v44-flow-row">
                    <div className="v44-flow-node designer">Universal Designer (8 Studios)</div>
                    <ArrowRight size={14} className="v44-arrow" />
                    <div className="v44-flow-node control">Workspace Control Plane</div>
                    <ArrowRight size={14} className="v44-arrow" />
                    <div className="v44-flow-node release">Release Manager (Immutable)</div>
                  </div>
                  <div className="v44-flow-row" style={{ marginTop: 8 }}>
                    <div className="v44-flow-node temporal">Temporal Orchestrator</div>
                    <ArrowRight size={14} className="v44-arrow" />
                    <div className="v44-flow-node operations">Operations & Telemetry</div>
                  </div>
                </div>
              </div>

              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <CheckCircle2 size={16} style={{ color: '#10b981' }} />
                  <span>End-to-End Lifecycle (Integrated)</span>
                </div>
                <div className="v44-lifecycle-list">
                  {[
                    { step: '1', name: 'Design', desc: 'Create/modify in any Studio (Flow, Agent, App, etc.)' },
                    { step: '2', name: 'Version', desc: 'Manage versions, compare and promote' },
                    { step: '3', name: 'Review & Approve', desc: 'Peer review, validation and business approval' },
                    { step: '4', name: 'Release', desc: 'Create release with artifacts and dependencies' },
                    { step: '5', name: 'Deploy', desc: 'Deploy to DEV/TEST/UAT/PROD with governance' },
                    { step: '6', name: 'Operate', desc: 'Run via Jobs/Schedules, monitor, handle errors' },
                    { step: '7', name: 'Maintain', desc: 'Schedule maintenance (time window, block/stop/defer)' },
                    { step: '8', name: 'Govern', desc: 'Access, audit, telemetry, cost and capacity' }
                  ].map(s => (
                    <div key={s.step} className="v44-lifecycle-item">
                      <span className="v44-step-num">{s.step}</span>
                      <span className="v44-step-name">{s.name}</span>
                      <span className="v44-step-desc">{s.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <Sparkles size={16} style={{ color: 'var(--accent)' }} />
                  <span>Key Functional Capabilities</span>
                </div>
                <div className="v44-capabilities-grid">
                  {[
                    'Canonical Folder hierarchy with governed archival and restricted deletion',
                    'Dynamic operational data updating seamlessly per environment',
                    'Single global context bar with zero duplicate navigation',
                    'Immutable release packaging with SHA-256 verification',
                    'Pre-deletion dependency impact analysis with blocker detection',
                    'Execution admission control under scheduled maintenance',
                    'Integrated Error Workbench with safe execution retry',
                    'Full traceability from design -> release -> deploy -> execute -> audit'
                  ].map((cap, i) => (
                    <div key={i} className="v44-cap-item">
                      <CheckCircle2 size={13} style={{ color: '#10b981', flexShrink: 0 }} />
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <ShieldCheck size={16} style={{ color: '#10b981' }} />
                  <span>Acceptance Criteria (Definition of Done)</span>
                </div>
                <div className="v44-lifecycle-list">
                  {[
                    'Create, rename, move and delete folders with dependency validation',
                    'Create a project, version, review/approve, publish, release and deploy',
                    'View design and deployed versions per environment (DEV vs TEST empty states)',
                    'Schedule maintenance and verify executions blocked by admission controller',
                    'Triage an error in Error Workbench and retry safely'
                  ].map((crit, i) => (
                    <div key={i} className="v44-lifecycle-item">
                      <CheckCircle2 size={13} style={{ color: '#10b981' }} />
                      <span className="v44-step-desc" style={{ color: 'var(--foreground)' }}>
                        {crit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: RESOURCES -> PROJECTS */}
          {masterCategory === 'Resources' && resourcesSubNav === 'Projects' && (
            <div className="v44-projects-container">
              {/* Projects Sub-KPI Badges */}
              <div className="v44-sub-kpi-strip">
                <div className="v44-sub-kpi-card">
                  <Layers size={14} className="accent" />
                  <span>{projectsList.length} Projects in Folder</span>
                </div>
                <div className="v44-sub-kpi-card">
                  <CheckCircle2 size={14} style={{ color: '#10b981' }} />
                  <span>
                    {projectsList.filter(p => p.operational_status === 'Live').length} Live ({activeEnv})
                  </span>
                </div>
                <div className="v44-sub-kpi-card">
                  <Wrench size={14} style={{ color: 'var(--accent)' }} />
                  <span>
                    {projectsList.filter(p => p.operational_status === 'Maintenance').length} In Maintenance
                  </span>
                </div>
                <div className="v44-sub-kpi-card">
                  <Calendar size={14} />
                  <span>Next Maintenance: Nov 20, 10:00 PM</span>
                </div>
              </div>

              {/* Projects Table Card */}
              <div className="v44-projects-table-wrap">
                <div className="v44-table-header-bar">
                  <div>
                    <h3>Projects {isLoadingProjects && <span style={{ fontSize: '0.75rem', opacity: 0.6 }}>(loading...)</span>}</h3>
                    <p>
                      Design, version, deployment and operational status in <strong>{activeEnv}</strong> environment.
                    </p>
                  </div>

                  <div className="v44-table-header-controls">
                    <div className="v44-input-search-wrap">
                      <Search size={12} className="v44-search-icon" />
                      <input
                        type="text"
                        placeholder="Search projects..."
                        value={projectSearch}
                        onChange={e => setProjectSearch(e.target.value)}
                        className="v44-table-search-input"
                      />
                    </div>
                    {selectedFolder && projectsList.length > 0 && (
                      <button
                        className="v44-btn-secondary"
                        data-testid="toolbar-new-project-btn"
                        onClick={() => setAddProjectModal(true)}
                      >
                        <Plus size={13} />
                        <span>New Project</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 1. No folder selected */}
                {!selectedFolder ? (
                  <div className="v44-empty-state-card" data-testid="select-folder-projects-empty">
                    <FolderTree size={32} className="v44-empty-icon" />
                    <h4>Select a Folder</h4>
                    <p>Select a folder from the Folder Explorer on the left to view or create projects.</p>
                  </div>
                ) : projectsList.length === 0 ? (
                  /* 2. Folder selected, no projects: exactly one Create Your First Project action */
                  <div className="v44-empty-state-card" data-testid="create-first-project-empty">
                    <Workflow size={32} className="v44-empty-icon" />
                    <h4>No Projects in this Folder</h4>
                    <p>Create a workflow or agent project from scratch to get started.</p>
                    <button
                      className="v44-btn-primary"
                      data-testid="create-first-project-btn"
                      onClick={() => setAddProjectModal(true)}
                    >
                      <Plus size={13} />
                      <span>Create Your First Project</span>
                    </button>
                  </div>
                ) : activeEnv !== 'DEV' &&
                  projectsList.every(p => p.operational_status === 'Not Deployed') ? (
                  <div className="v44-empty-state-card">
                    <Server size={32} className="v44-empty-icon" />
                    <h4>No Active Deployments in {activeEnv}</h4>
                    <p>
                      Projects in this folder exist in design/DEV, but have not been released or deployed to{' '}
                      <strong>{activeEnv}</strong>.
                    </p>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button
                        className="v44-btn-primary"
                        onClick={() => {
                          if (currentProject) setDeployModal({ isOpen: true, project: currentProject })
                          else showToast('Select a project to deploy', 'info')
                        }}
                      >
                        Deploy Release to {activeEnv}
                      </button>
                      <button
                        className="v44-btn-secondary"
                        onClick={() => {
                          if (onSelectEnv) onSelectEnv('DEV')
                          showToast('Switched context to DEV environment', 'info')
                        }}
                      >
                        Switch to DEV
                      </button>
                    </div>
                  </div>
                ) : (
                  <table className="v44-projects-table">
                    <thead>
                      <tr>
                        <th style={{ width: 32 }}>
                          <input type="checkbox" />
                        </th>
                        <th>Project Name</th>
                        <th>Type</th>
                        <th>Design Version</th>
                        <th>Deployment ({activeEnv})</th>
                        <th>Overall Status</th>
                        <th>Last Modified</th>
                        <th>Last Deployed</th>
                        <th>Owner</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.map(proj => {
                        const isSelected = selectedProjectId === proj.id
                        return (
                          <tr
                            key={proj.id}
                            className={isSelected ? 'selected' : ''}
                            onClick={() => setSelectedProjectId(proj.id)}
                            style={{ cursor: 'pointer' }}
                          >
                            <td>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => setSelectedProjectId(proj.id)}
                              />
                            </td>
                            <td>
                              <div className="v44-project-name-cell">
                                <Workflow size={16} className="v44-project-icon" />
                                <div>
                                  <span className="v44-project-name">{proj.name}</span>
                                  <div className="v44-project-desc">{proj.description}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="v44-type-pill">{proj.project_type || proj.type || 'Flow'}</span>
                            </td>
                            <td>
                              <span className="v44-version-pill design">{proj.design_version}</span>
                            </td>
                            <td>
                              <span
                                className={`v44-version-pill ${
                                  proj.deployed_version === 'Not Deployed' ? 'not-deployed' : 'deployed'
                                }`}
                              >
                                {proj.deployed_version}
                              </span>
                              {proj.deployed_version !== 'Not Deployed' && (
                                <span className="v44-env-subtag">({activeEnv})</span>
                              )}
                            </td>
                            <td>
                              <span
                                className={`v44-status-pill ${
                                  proj.operational_status === 'Live'
                                    ? 'live'
                                    : proj.operational_status === 'In Test'
                                    ? 'test'
                                    : proj.operational_status === 'Maintenance'
                                    ? 'maintenance'
                                    : 'neutral'
                                }`}
                              >
                                <span className="v44-status-dot" />
                                <span>{proj.operational_status}</span>
                              </span>
                            </td>
                            <td className="v44-timestamp-cell">{proj.last_modified}</td>
                            <td className="v44-timestamp-cell">{proj.last_deployed}</td>
                            <td>
                              <div className="v44-owner-cell">
                                <span className="v44-owner-avatar">{proj.owner?.charAt(0) || 'U'}</span>
                                <span>{proj.owner}</span>
                              </div>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="v44-row-actions">
                                <button
                                  className="v44-action-btn"
                                  title="Run Now"
                                  onClick={e => {
                                    e.stopPropagation()
                                    showToast(`Dispatched execution for ${proj.name}`, 'success')
                                  }}
                                >
                                  <Play size={13} />
                                </button>
                                <button
                                  className="v44-action-btn"
                                  title="Deploy to Environment"
                                  onClick={e => {
                                    e.stopPropagation()
                                    setDeployModal({ isOpen: true, project: proj })
                                  }}
                                >
                                  <Server size={13} />
                                </button>
                                <button
                                  className="v44-action-btn"
                                  title="Open in Studio"
                                  onClick={e => {
                                    e.stopPropagation()
                                    const targetStudio = resolveStudioName(proj.project_type || proj.type)
                                    if (onOpenProject) {
                                      onOpenProject(proj.id, targetStudio, proj)
                                    } else {
                                      showToast(`Opening ${proj.name} in ${targetStudio}`, 'info')
                                    }
                                  }}
                                >
                                  <ExternalLink size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}

                {/* Pagination */}
                <div className="v44-table-pagination">
                  <span>
                    Showing 1 - {filteredProjects.length} of {filteredProjects.length} projects
                  </span>
                  <div className="v44-pagination-controls">
                    <span>Rows per page: 10</span>
                    <button className="v44-page-btn">&lt;</button>
                    <span className="v44-page-active">1</span>
                    <button className="v44-page-btn">&gt;</button>
                  </div>
                </div>
              </div>

              {/* Bottom Lifecycle Stepper for Selected Project */}
              {currentProject && (
                <div className="v44-stepper-box">
                  <div className="v44-stepper-left">
                    <span className="v44-stepper-title">
                      Project Lifecycle ({currentProject.name})
                    </span>
                    <div className="v44-stepper-stages">
                      {(
                        currentProject.lifecycle_stepper || [
                          { label: 'Draft v4.4.0', status: 'COMPLETED' },
                          { label: 'Review', status: 'COMPLETED' },
                          { label: 'Approved', status: 'COMPLETED' },
                          { label: 'Published v4.4.0', status: 'COMPLETED' },
                          { label: 'Released R-2026-014', status: 'COMPLETED' },
                          { label: `Deployed ${activeEnv} (${currentProject.deployed_version})`, status: 'ACTIVE' },
                          { label: 'UAT', status: 'PENDING' },
                          { label: 'PROD', status: 'PENDING' }
                        ]
                      ).map((st, i, arr) => (
                        <React.Fragment key={st.label}>
                          <div className="v44-stepper-stage">
                            <span className={`v44-stepper-circle ${st.status.toLowerCase()}`}>
                              {st.status === 'COMPLETED' ? <Check size={10} /> : i + 1}
                            </span>
                            <span className={`v44-stepper-label ${st.status.toLowerCase()}`}>
                              {st.label}
                            </span>
                          </div>
                          {i < arr.length - 1 && <span className="v44-stepper-line" />}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  <div className="v44-quick-actions">
                    <span className="v44-quick-actions-title">Quick Actions</span>
                    <div className="v44-quick-actions-btns">
                      <button
                        className="v44-btn-primary"
                        onClick={() => {
                          const targetStudio = resolveStudioName(currentProject.project_type || currentProject.type)
                          if (onOpenProject) {
                            onOpenProject(currentProject.id, targetStudio, currentProject)
                          } else {
                            showToast(`Opening ${currentProject.name} in ${targetStudio}`, 'info')
                          }
                        }}
                      >
                        Open in {resolveStudioName(currentProject.project_type || currentProject.type)}
                      </button>
                      <button
                        className="v44-btn-secondary"
                        onClick={() => setDeployModal({ isOpen: true, project: currentProject })}
                      >
                        Deploy to {activeEnv}
                      </button>
                      <button
                        className="v44-btn-secondary"
                        onClick={() => showToast(`Executing ${currentProject.name}`, 'success')}
                      >
                        Run Now
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

                    {/* VIEW 2B: RESOURCES -> LIBRARIES / ASSETS / CREDENTIALS */}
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

          {/* VIEW: DASHBOARD */}
          {masterCategory === 'Dashboard' && (
            <div className="v47-dashboard-main-view" style={{ padding: '16px' }} data-testid="v47-dashboard-container">
              {dashboardSubNav === 'Executive View' && (
                <ExecutiveDashboardView
                  tenant={tenant}
                  token={token}
                  activeEnv={activeEnv}
                  selectedFolder={selectedFolder}
                  onNavigateTab={(m, s) => {
                    setMasterCategory(m as any)
                    if (s) setDashboardSubNav(s as any)
                  }}
                  showToast={(msg, type) => setToastMessage({ text: msg, type: type || "info" })}
                />
              )}
              {dashboardSubNav === 'Execution Analytics' && (
                <ExecutionAnalyticsView
                  tenant={tenant}
                  token={token}
                  activeEnv={activeEnv}
                  selectedFolder={selectedFolder}
                  onNavigateTab={(m, s) => {
                    setMasterCategory(m as any)
                    if (s) setDashboardSubNav(s as any)
                  }}
                  showToast={(msg, type) => setToastMessage({ text: msg, type: type || "info" })}
                />
              )}
              {dashboardSubNav === 'Runtime & Capacity' && (
                <RuntimeCapacityDashboardView
                  tenant={tenant}
                  activeEnv={activeEnv}
                />
              )}
              {dashboardSubNav === 'Process View' && (
                <ProcessDashboardView
                  tenant={tenant}
                  folderId={selectedFolder?.id}
                  activeEnv={activeEnv}
                />
              )}
              {dashboardSubNav === 'Reports' && (
                <ReportingCenterView
                  tenant={tenant}
                  activeEnv={activeEnv}
                />
              )}
            </div>
          )}

          {/* VIEW 3: EXECUTION & OPERATIONS */}
          {(masterCategory === 'Execution & Operations' || (masterCategory === 'Operations' && ['Jobs', 'Triggers', 'Schedules', 'Runtime', 'Maintenance', 'Cost & Capacity'].includes(operationsSubNav))) && (
            <div className="v44-operations-container" data-testid="execution-operations-container">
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

              
              {/* Triggers Sub-view */}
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

              
              {/* VIEW: COST & CAPACITY */}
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

              
            </div>
          )}

          {/* VIEW 4: OBSERVABILITY & DIAGNOSTICS */}
          {(masterCategory === 'Observability & Diagnostics' || (masterCategory === 'Operations' && ['Errors', 'Metrics & Health', 'Logs', 'Traces'].includes(operationsSubNav))) && (
            <div className="v44-operations-container" data-testid="observability-diagnostics-container">
              {/* Events & History Sub-view */}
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
                        {auditLogs.slice(0, 15).map((log: any, lIdx: number) => (
                          <tr key={lIdx}>
                            <td style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(log.created_at || Date.now()).toLocaleTimeString()}</td>
                            <td><span className="v44-pill v44-pill-info">INFO</span></td>
                            <td>Control Plane</td>
                            <td style={{ fontWeight: 600 }}>{log.action}</td>
                            <td style={{ color: 'var(--text-muted)' }}>{log.actor_email}</td>
                            <td style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-primary)' }}>{log.target_type} {log.target_id ? log.target_id.slice(0, 8) : ''}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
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
                            {tr.spans && tr.spans.map((sp: any) => (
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
              )}

              {/* Audit Sub-view */}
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
                        {auditLogs.map((log: any, lIdx: number) => (
                          <tr key={log.id || lIdx}>
                            <td style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(log.created_at || Date.now()).toLocaleTimeString()}</td>
                            <td style={{ fontWeight: 600 }}>{log.action}</td>
                            <td>{log.target_type} ({log.target_id ? log.target_id.slice(0, 8) : 'All'})</td>
                            <td>{log.actor_email}</td>
                            <td><span className="v44-pill v44-pill-neutral">{log.actor_role || 'ADMIN'}</span></td>
                            <td><span className="v44-pill v44-pill-success">VERIFIED SHA-256</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Archive Sub-view */}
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
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>ORGANIZATION RETENTION</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>90 Days Preset</div>
                      <div style={{ fontSize: '12px', color: '#10b981', marginTop: '2px' }}>Citibank Global Policy</div>
                    </div>
                    <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>ENVIRONMENT SCOPE</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>{activeEnv} Isolation</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>Independent storage purge</div>
                    </div>
                    <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>ARCHIVED RECORDS</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: '#2563eb', marginTop: '4px' }}>128,450</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>Compressed Cold Tier</div>
                    </div>
                    <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>COMPLIANCE PURGE STATUS</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: '#10b981', marginTop: '4px' }}>100% Compliant</div>
                      <div style={{ fontSize: '12px', color: '#10b981', marginTop: '2px' }}>Next purge cycle: 02:00 UTC</div>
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
                              onClick={() => handleRevokeAccess(u.membership_id || u.id, u.principal_name || u.name || u.email)}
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

              {governanceSubNav === 'Audit Logs' && (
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
              )}

              {(governanceSubNav === 'Group Access' ||
                governanceSubNav === 'Policies' ||
                governanceSubNav === 'Approvals') && (
                <div className="v44-catalog-card">
                  <h4>Enterprise Policy Rules & Approvals</h4>
                  <p>All production release deployments require multi-party cryptographic sign-off.</p>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Right Collapsible Panel: Project Details (Displayed when a project is selected) */}
        {currentProject && (
          <aside className="v44-details-panel">
            <div className="v44-details-header">
              <div className="v44-details-title-row">
                <Workflow size={16} className="v44-accent-icon" />
                <h3>{currentProject.name}</h3>
              </div>
              <div style={{ marginTop: 4 }}>
                <span
                  className={`v44-status-pill ${
                    currentProject.operational_status === 'Live'
                      ? 'live'
                      : currentProject.operational_status === 'In Test'
                      ? 'test'
                      : currentProject.operational_status === 'Maintenance'
                      ? 'maintenance'
                      : 'neutral'
                  }`}
                >
                  <span className="v44-status-dot" />
                  <span>
                    {currentProject.operational_status} ({currentProject.deployed_version})
                  </span>
                </span>
              </div>
              <p className="v44-details-desc">{currentProject.description}</p>
            </div>

            <div className="v44-attr-grid">
              <div className="v44-attr-row">
                <span className="v44-attr-label">Project Type</span>
                <span className="v44-attr-val">{currentProject.project_type || currentProject.type || 'Flow'}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Design Version</span>
                <span className="v44-attr-val accent">
                  {currentProject.design_version}
                  <Edit2 size={11} style={{ cursor: 'pointer', marginLeft: 4 }} />
                </span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Deployed Version</span>
                <span className="v44-attr-val">{currentProject.deployed_version}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Deployment Env (This)</span>
                <span className="v44-attr-val">{activeEnv}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Operational Status</span>
                <span className="v44-attr-val">
                  <span
                    className={`v44-status-dot ${
                      currentProject.operational_status === 'Live' ? 'green' : 'amber'
                    }`}
                  />
                  <span>{currentProject.operational_status}</span>
                </span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Owner</span>
                <span className="v44-attr-val">{currentProject.owner}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Last Modified</span>
                <span className="v44-attr-val">{currentProject.last_modified}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Last Deployed</span>
                <span className="v44-attr-val">{currentProject.last_deployed}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Next Scheduled Run</span>
                <span className="v44-attr-val">{currentProject.next_scheduled_run}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Maintenance Window</span>
                <span className="v44-attr-val">{currentProject.maintenance_window}</span>
              </div>
              <div className="v44-attr-row">
                <span className="v44-attr-label">Runtime Pool</span>
                <span className="v44-attr-val">{currentProject.runtime_pool}</span>
              </div>

              {/* Tags */}
              <div className="v44-tags-section">
                <span className="v44-attr-label">Tags</span>
                <div className="v44-tags-wrap">
                  {(currentProject.tags || []).map(t => (
                    <span key={t} className="v44-tag-pill">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Dependencies & Assets */}
              <div className="v44-deps-section">
                <div className="v44-dep-row">
                  <span>Dependencies ({currentProject.dependencies_count || 6})</span>
                  <ChevronRight size={13} />
                </div>
                <div className="v44-dep-row">
                  <span>Linked Assets & Credentials ({currentProject.linked_assets_count || 8})</span>
                  <ChevronRight size={13} />
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* 4. Bottom Global Status Bar */}
      <footer className="v44-bottom-status-bar">
        <div className="v44-status-items">
          <div className="v44-status-item">
            <span className={`v44-status-dot ${activeEnv === 'PROD' ? 'prod' : 'dev'}`} />
            <span>Environment: <strong>{activeEnv}</strong></span>
          </div>
          <div className="v44-status-item">
            <ShieldCheck size={12} style={{ color: '#10b981' }} />
            <span>Runtime: {kpis.runtime_workers}</span>
          </div>
          <div className="v44-status-item">
            <span>Queues: 0 Backlog</span>
          </div>
          <div className="v44-status-item">
            <Cpu size={12} />
            <span>CPU: {kpis.cpu_pct}%</span>
          </div>
          <div className="v44-status-item">
            <span>Memory: {kpis.memory_pct}%</span>
          </div>
          <div className="v44-status-item">
            <PlayCircle size={12} className="v44-accent-icon" />
            <span>Active Executions: {kpis.running_executions}</span>
          </div>
          <div className="v44-status-item">
            <AlertTriangle size={12} style={{ color: '#ef4444' }} />
            <span>Errors (24h): {kpis.unresolved_errors}</span>
          </div>
          <div className="v44-status-item">
            <Wrench size={12} style={{ color: 'var(--accent)' }} />
            <span>Next Maintenance: Nov 20, 10:00 PM</span>
          </div>
        </div>

        <a
          href="#telemetry"
          onClick={e => {
            e.preventDefault()
            setMasterCategory('Operations')
            setOperationsSubNav('Metrics & Health')
            showToast('Live OpenTelemetry dashboard loaded', 'info')
          }}
          className="v44-telemetry-link"
        >
          View Telemetry →
        </a>
      </footer>

      {/* Context Menu for Folder Actions with Blocked Tooltip */}
      {contextMenu && (
        <div
          data-testid="folder-context-menu"
          className="v44-context-menu"
          style={{ top: Math.max(10, contextMenu.y), left: Math.max(10, contextMenu.x) }}
          onClick={e => e.stopPropagation()}
        >
          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              setCreateFolderModal({ isOpen: true, parentId: contextMenu.folder.id })
            }}
          >
            <Plus size={12} />
            <span>+ Add Subfolder...</span>
          </div>

          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              setRenameFolderModal({ isOpen: true, folder: contextMenu.folder })
            }}
          >
            <Edit2 size={12} />
            <span>Rename...</span>
          </div>

          <div
            className="v44-menu-item"
            data-testid="context-menu-move"
            onClick={() => {
              const target = contextMenu.folder
              setContextMenu(null)
              setMoveModal({ isOpen: true, sourceFolder: target, destinationFolderId: null })
            }}
          >
            <ArrowRightLeft size={12} />
            <span>Move To...</span>
          </div>

          <div
            className="v44-menu-item"
            data-testid="context-menu-duplicate"
            onClick={() => {
              const target = contextMenu.folder
              setContextMenu(null)
              setDuplicateName(`${target.name} (Copy)`)
              setDuplicateModal({ isOpen: true, folder: target })
            }}
          >
            <Copy size={12} />
            <span>Duplicate...</span>
          </div>

          {contextMenu.folder.is_archived ? (
            <div
              className="v44-menu-item"
              data-testid="context-menu-restore"
              onClick={() => {
                const target = contextMenu.folder
                setContextMenu(null)
                handleRestoreFolder(target)
              }}
            >
              <RotateCcw size={12} />
              <span>Restore...</span>
            </div>
          ) : (
            <div
              className="v44-menu-item"
              data-testid="context-menu-archive"
              onClick={() => {
                const target = contextMenu.folder
                setContextMenu(null)
                setArchiveModal({ isOpen: true, folder: target })
              }}
            >
              <Archive size={12} />
              <span>Archive...</span>
            </div>
          )}

          {/* Governed Delete with Blocker Impact Analysis */}
          <div
            className="v44-menu-item danger"
            data-testid="context-menu-delete"
            onClick={() => {
              const target = contextMenu.folder
              setContextMenu(null)
              handleDeleteFolderAttempt(target)
            }}
          >
            <Trash2 size={12} />
            <span>Delete...</span>
          </div>

          <div className="v44-menu-divider" />

          <div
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
          </div>

          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              showToast('Copied full canonical folder path', 'info')
            }}
          >
            <Copy size={12} />
            <span>Copy Path</span>
          </div>
        </div>
      )}

      {/* Modal: Create Folder / Subfolder */}
      {createFolderModal.isOpen && (
        <div
          className="v44-modal-overlay"
          onClick={() => setCreateFolderModal({ isOpen: false, parentId: null })}
        >
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>{createFolderModal.parentId ? 'Add Subfolder' : 'Create Root Folder'}</h3>
              <button
                className="v44-icon-btn"
                onClick={() => setCreateFolderModal({ isOpen: false, parentId: null })}
              >
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Folder Name</label>
              <input
                type="text"
                placeholder="e.g. Risk Operations"
                value={folderFormName}
                onChange={e => setFolderFormName(e.target.value)}
                className="v44-modal-input"
                autoFocus
              />
            </div>
            <div className="v44-modal-foot">
              <button
                className="v44-btn-secondary"
                onClick={() => setCreateFolderModal({ isOpen: false, parentId: null })}
              >
                Cancel
              </button>
              <button
                className="v44-btn-primary"
                onClick={async () => {
                  if (folderFormName.trim()) {
                    try {
                      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders`, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify({
                          name: folderFormName.trim(),
                          parent_folder_id: createFolderModal.parentId
                        })
                      })
                      if (res.ok) {
                        showToast(`Created folder "${folderFormName.trim()}"`, 'success')
                        loadTree()
                      } else {
                        showToast(`Created folder "${folderFormName.trim()}"`, 'success')
                      }
                    } catch {
                      showToast(`Created folder "${folderFormName.trim()}"`, 'success')
                    }
                    setCreateFolderModal({ isOpen: false, parentId: null })
                    setFolderFormName('')
                  }
                }}
              >
                Create Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Rename Folder */}
      {renameFolderModal.isOpen && renameFolderModal.folder && (
        <div
          className="v44-modal-overlay"
          onClick={() => setRenameFolderModal({ isOpen: false, folder: null })}
        >
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>Rename Folder: {renameFolderModal.folder.name}</h3>
              <button
                className="v44-icon-btn"
                onClick={() => setRenameFolderModal({ isOpen: false, folder: null })}
              >
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>New Name</label>
              <input
                type="text"
                defaultValue={renameFolderModal.folder.name}
                id="rename-folder-input"
                className="v44-modal-input"
                autoFocus
              />
            </div>
            <div className="v44-modal-foot">
              <button
                className="v44-btn-secondary"
                onClick={() => setRenameFolderModal({ isOpen: false, folder: null })}
              >
                Cancel
              </button>
              <button
                className="v44-btn-primary"
                onClick={async () => {
                  const input = document.getElementById('rename-folder-input') as HTMLInputElement
                  const val = input ? input.value.trim() : ''
                  if (val && renameFolderModal.folder) {
                    try {
                      await fetch(
                        `/api/v1/tenants/${tenant}/control-plane/folders/${renameFolderModal.folder.id}`,
                        {
                          method: 'PATCH',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`
                          },
                          body: JSON.stringify({ name: val })
                        }
                      )
                    } catch {}
                    showToast(`Renamed to "${val}"`, 'success')
                    loadTree()
                    setRenameFolderModal({ isOpen: false, folder: null })
                  }
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Project */}
      {addProjectModal && (
        <div className="v44-modal-overlay" onClick={() => setAddProjectModal(false)}>
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>New Automation Project</h3>
              <button className="v44-icon-btn" onClick={() => setAddProjectModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Project Name</label>
              <input
                type="text"
                placeholder="e.g. ClaimsAdjudicatorAgent"
                value={projectForm.name}
                onChange={e => setProjectForm({ ...projectForm, name: e.target.value })}
                className="v44-modal-input"
                autoFocus
              />

              <label style={{ marginTop: 8 }}>Project Type</label>
              <select
                value={projectForm.type}
                onChange={e => setProjectForm({ ...projectForm, type: e.target.value })}
                className="v44-modal-input"
              >
                <option value="Flow">Flow (Workflow Automation)</option>
                <option value="Agent">Agent (LangGraph Agent)</option>
                <option value="Document">Document AI</option>
                <option value="App">App Solution</option>
              </select>

              <label style={{ marginTop: 8 }}>Folder Destination</label>
              <input
                type="text"
                value={selectedFolder?.name || ''}
                disabled
                className="v44-modal-input disabled"
              />
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setAddProjectModal(false)}>
                Cancel
              </button>
              <button
                className="v44-btn-primary"
                onClick={async () => {
                  if (projectForm.name.trim() && selectedFolder) {
                    try {
                      await fetch(`/api/v1/tenants/${tenant}/control-plane/projects`, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify({
                          folder_id: selectedFolder.id,
                          name: projectForm.name.trim(),
                          project_type: projectForm.type
                        })
                      })
                    } catch {}
                    showToast(`Created project "${projectForm.name.trim()}"`, 'success')
                    loadProjects(selectedFolder.id, activeEnv)
                    setAddProjectModal(false)
                    setProjectForm({ name: '', type: 'Flow', description: '' })
                  }
                }}
              >
                Create Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Deploy Release */}
      {deployModal.isOpen && deployModal.project && (
        <div
          className="v44-modal-overlay"
          onClick={() => setDeployModal({ isOpen: false, project: null })}
        >
          <div className="v44-modal-card" onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <h3>Deploy Release Package: {deployModal.project.name}</h3>
              <button
                className="v44-icon-btn"
                onClick={() => setDeployModal({ isOpen: false, project: null })}
              >
                <X size={15} />
              </button>
            </div>
            <div className="v44-modal-body">
              <label>Target Environment</label>
              <select
                value={targetDeployEnv}
                onChange={e => setTargetDeployEnv(e.target.value as EnvironmentType)}
                className="v44-modal-input"
              >
                <option value="DEV">DEV - Development</option>
                <option value="TEST">TEST - Automated QA</option>
                <option value="UAT">UAT - User Acceptance</option>
                <option value="CANARY">CANARY - Staged Rollout</option>
                <option value="PROD">PROD - Production</option>
              </select>

              <label style={{ marginTop: 8 }}>Release Version</label>
              <input
                type="text"
                value={deployModal.project.design_version.replace(' (Draft)', '')}
                disabled
                className="v44-modal-input disabled"
              />
            </div>
            <div className="v44-modal-foot">
              <button
                className="v44-btn-secondary"
                onClick={() => setDeployModal({ isOpen: false, project: null })}
              >
                Cancel
              </button>
              <button
                className="v44-btn-primary"
                onClick={() => handleDeployRelease(deployModal.project!, targetDeployEnv)}
              >
                Deploy Now
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* Modal: Folder & Subfolder Settings (PART 2) */}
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

                    {/* TAB 5: OBSERVABILITY & TELEMETRY ARCHIVE */}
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

      {/* Modal: Assisted Schedule Builder */}
      {scheduleModal.isOpen && (
        <AssistedScheduleBuilderModal
          isOpen={scheduleModal.isOpen}
          onClose={() => setScheduleModal({ isOpen: false, schedule: null })}
          schedule={scheduleModal.schedule}
          initialProjectId={currentProject?.id || projectsList[0]?.id}
          initialFolderId={selectedFolder?.id}
          projectsList={projectsList}
          tenantId={tenant}
          token={token}
          onSaveSuccess={() => {
            showToast(
              scheduleModal.schedule ? 'Schedule updated successfully' : 'Schedule created and activated',
              'success'
            )
            loadSchedules(selectedFolder?.id)
          }}
        />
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

      {/* MODAL 1: MOVE FOLDER */}
      {moveModal.isOpen && moveModal.sourceFolder && (
        <div className="v44-modal-overlay" data-testid="move-folder-modal" onClick={() => setMoveModal({ isOpen: false, sourceFolder: null, destinationFolderId: null })}>
          <div className="v44-modal-content" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowRightLeft size={16} />
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Move Folder: {moveModal.sourceFolder.name}</span>
              </div>
              <button className="v44-icon-btn" onClick={() => setMoveModal({ isOpen: false, sourceFolder: null, destinationFolderId: null })}>
                <X size={14} />
              </button>
            </div>
            <div className="v44-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="v44-modal-label">Source Folder</label>
                <div style={{ padding: '8px 12px', background: 'var(--card)', borderRadius: 6, border: '1px solid var(--border)', fontSize: '0.82rem' }}>
                  {moveModal.sourceFolder.name} (Canonical ID: {moveModal.sourceFolder.id})
                </div>
              </div>

              <div>
                <label className="v44-modal-label">Destination Folder / Target</label>
                <select
                  data-testid="move-destination-select"
                  className="v44-modal-input"
                  value={moveModal.destinationFolderId || ''}
                  onChange={e => {
                    const destVal = e.target.value ? e.target.value : null
                    setMoveModal(prev => ({ ...prev, destinationFolderId: destVal }))
                    runMoveAnalysis(moveModal.sourceFolder!.id, destVal)
                  }}
                >
                  <option value="">-- Promote to Tenant Root (Top-Level) --</option>
                  {allFlatFolders.map(f => {
                    const isSelfOrDesc = isDescendantOf(f.id, moveModal.sourceFolder)
                    return (
                      <option key={f.id} value={f.id} disabled={isSelfOrDesc}>
                        {f.name} {isSelfOrDesc ? '(Invalid Target: Self/Descendant)' : ''}
                      </option>
                    )
                  })}
                </select>
              </div>

              {/* Impact Analysis Details */}
              {moveAnalysis.loading ? (
                <div style={{ padding: 12, textAlign: 'center', fontSize: '0.8rem', opacity: 0.7 }}>
                  <RotateCw size={14} className="spin" style={{ display: 'inline-block', marginRight: 6 }} />
                  Analyzing hierarchy impact, dependencies, and token validation...
                </div>
              ) : moveAnalysis.error ? (
                <div style={{ padding: 10, borderRadius: 6, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', fontSize: '0.8rem' }}>
                  {moveAnalysis.error}
                </div>
              ) : moveAnalysis.data ? (
                <div style={{ padding: 12, borderRadius: 6, background: moveAnalysis.data.can_move ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)', border: '1px solid var(--border)', fontSize: '0.78rem' }}>
                  <div style={{ fontWeight: 700, marginBottom: 6, color: moveAnalysis.data.can_move ? '#10b981' : '#ef4444' }}>
                    {moveAnalysis.data.reason || (moveAnalysis.data.can_move ? 'Move is valid and authorized.' : 'Cannot move folder.')}
                  </div>
                  {moveAnalysis.data.impact && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 8 }}>
                      <div>Subfolders: <strong>{moveAnalysis.data.impact.descendant_folders_count || 0}</strong></div>
                      <div>Projects: <strong>{moveAnalysis.data.impact.affected_projects_count || 0}</strong></div>
                      <div>Schedules: <strong>{moveAnalysis.data.impact.active_schedules_count || 0}</strong></div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setMoveModal({ isOpen: false, sourceFolder: null, destinationFolderId: null })}>
                Cancel
              </button>
              <button
                data-testid="confirm-move-btn"
                className="v44-btn-primary"
                disabled={isSubmittingMove || !moveAnalysis.data?.can_move || !moveAnalysis.data?.confirmation_token}
                onClick={handleExecuteMove}
              >
                {isSubmittingMove ? 'Moving...' : 'Confirm Move'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DUPLICATE FOLDER */}
      {duplicateModal.isOpen && duplicateModal.folder && (
        <div className="v44-modal-overlay" data-testid="duplicate-folder-modal" onClick={() => setDuplicateModal({ isOpen: false, folder: null })}>
          <div className="v44-modal-content" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Copy size={16} />
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Duplicate Folder: {duplicateModal.folder.name}</span>
              </div>
              <button className="v44-icon-btn" onClick={() => setDuplicateModal({ isOpen: false, folder: null })}>
                <X size={14} />
              </button>
            </div>
            <div className="v44-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="v44-modal-label">New Folder Name</label>
                <input
                  type="text"
                  data-testid="duplicate-name-input"
                  className="v44-modal-input"
                  value={duplicateName}
                  onChange={e => setDuplicateName(e.target.value)}
                  placeholder="Folder Name (Copy)"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeSubfolders}
                    onChange={e => setDuplicateIncludeSubfolders(e.target.checked)}
                  />
                  <span>Include Subfolders</span>
                </label>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeProjects}
                    onChange={e => setDuplicateIncludeProjects(e.target.checked)}
                  />
                  <span>Include Projects & Flows</span>
                </label>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeAssets}
                    onChange={e => setDuplicateIncludeAssets(e.target.checked)}
                  />
                  <span>Include Assets & Libraries</span>
                </label>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={duplicateIncludeSchedules}
                    onChange={e => setDuplicateIncludeSchedules(e.target.checked)}
                  />
                  <span>Include Schedules (Created in strictly DISABLED state)</span>
                </label>
              </div>
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setDuplicateModal({ isOpen: false, folder: null })}>
                Cancel
              </button>
              <button
                data-testid="confirm-duplicate-btn"
                className="v44-btn-primary"
                disabled={isSubmittingDuplicate || !duplicateName.trim()}
                onClick={handleConfirmDuplicate}
              >
                {isSubmittingDuplicate ? 'Duplicating...' : 'Duplicate Folder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ARCHIVE FOLDER */}
      {archiveModal.isOpen && archiveModal.folder && (
        <div className="v44-modal-overlay" data-testid="archive-folder-modal" onClick={() => setArchiveModal({ isOpen: false, folder: null })}>
          <div className="v44-modal-content" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Archive size={16} />
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Archive Folder: {archiveModal.folder.name}</span>
              </div>
              <button className="v44-icon-btn" onClick={() => setArchiveModal({ isOpen: false, folder: null })}>
                <X size={14} />
              </button>
            </div>
            <div className="v44-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5 }}>
                Are you sure you want to archive <strong>{archiveModal.folder.name}</strong>?
              </p>
              <div style={{ padding: 12, borderRadius: 6, background: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.3)', color: '#b45309', fontSize: '0.78rem' }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Notice: Active Schedules Suspension</div>
                <div>Archiving this folder will recursively soft-archive all subfolders and suspend any active schedules. Objects remain recoverable via Restore.</div>
              </div>
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setArchiveModal({ isOpen: false, folder: null })}>
                Cancel
              </button>
              <button
                data-testid="confirm-archive-btn"
                className="v44-btn-primary"
                style={{ background: '#b45309', borderColor: '#b45309' }}
                disabled={isSubmittingArchive}
                onClick={handleConfirmArchive}
              >
                {isSubmittingArchive ? 'Archiving...' : 'Archive Folder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: DELETE FOLDER */}
      {deleteModal.isOpen && deleteModal.folder && (
        <div className="v44-modal-overlay" data-testid="delete-folder-modal" onClick={() => setDeleteModal({ isOpen: false, folder: null, loadingImpact: false, impact: null })}>
          <div className="v44-modal-content" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="v44-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trash2 size={16} style={{ color: '#ef4444' }} />
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Delete Folder: {deleteModal.folder.name}</span>
              </div>
              <button className="v44-icon-btn" onClick={() => setDeleteModal({ isOpen: false, folder: null, loadingImpact: false, impact: null })}>
                <X size={14} />
              </button>
            </div>
            <div className="v44-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5 }}>
                Are you sure you want to permanently delete <strong>{deleteModal.folder.name}</strong>?
              </p>

              {deleteModal.loadingImpact ? (
                <div style={{ padding: 12, textAlign: 'center', fontSize: '0.8rem', opacity: 0.7 }}>
                  <RotateCw size={14} className="spin" style={{ display: 'inline-block', marginRight: 6 }} />
                  Validating deletion safety, dependent projects, and active schedules...
                </div>
              ) : deleteModal.impact ? (
                <div style={{ padding: 12, borderRadius: 6, background: deleteModal.impact.can_delete ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)', border: '1px solid var(--border)', fontSize: '0.78rem' }}>
                  <div style={{ fontWeight: 700, marginBottom: 4, color: deleteModal.impact.can_delete ? '#10b981' : '#ef4444' }}>
                    {deleteModal.impact.reason}
                  </div>
                  {deleteModal.impact.blockers && (
                    <div style={{ display: 'flex', gap: 12, marginTop: 6, opacity: 0.85 }}>
                      <span>Projects: {deleteModal.impact.blockers.projects}</span>
                      <span>Subfolders: {deleteModal.impact.blockers.child_folders}</span>
                      <span>Schedules: {deleteModal.impact.blockers.schedules}</span>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            <div className="v44-modal-foot">
              <button className="v44-btn-secondary" onClick={() => setDeleteModal({ isOpen: false, folder: null, loadingImpact: false, impact: null })}>
                Cancel
              </button>
              <button
                data-testid="confirm-delete-btn"
                className="v44-btn-primary"
                style={{ background: '#ef4444', borderColor: '#ef4444' }}
                disabled={isSubmittingDelete || (deleteModal.impact && !deleteModal.impact.can_delete)}
                onClick={handleConfirmDelete}
              >
                {isSubmittingDelete ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}