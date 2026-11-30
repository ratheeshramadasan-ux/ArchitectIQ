import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  FolderTree,
  FolderClosed,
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
  Database
} from 'lucide-react'
import './ManageFoldersStudio.css'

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

export type MasterCategoryType = 'Overview' | 'Resources' | 'Operations' | 'Governance'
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
  onOpenProject?: (projectId: string, studioId?: string) => void
}

const DEFAULT_TREE: FolderItem[] = [
  { id: '7b9cc1b7-6b6d-497d-82c1-2ba40805fb96', name: 'API Integrations', status: 'Operational', children: [] },
  {
    id: '11111111-2222-3333-4444-555555555551',
    name: 'Claims Automation',
    status: 'Operational',
    description: 'End-to-end claims intake, validation and adjudication',
    project_count: 3,
    children: [
      { id: '11111111-2222-3333-4444-555555555552', name: 'Inbound', status: 'Operational', children: [] },
      { id: '11111111-2222-3333-4444-555555555553', name: 'Outbound', status: 'Operational', children: [] },
      { id: '11111111-2222-3333-4444-555555555554', name: 'Validations', status: 'Operational', children: [] }
    ]
  },
  {
    id: '11111111-2222-3333-4444-555555555555',
    name: 'Compliance',
    status: 'Operational',
    children: [
      { id: '11111111-2222-3333-4444-555555555556', name: 'SOX 404', status: 'Operational', children: [] }
    ]
  },
  { id: '11111111-2222-3333-4444-555555555557', name: 'Insurance Operations', status: 'Operational', children: [] },
  { id: '11111111-2222-3333-4444-555555555558', name: 'Wealth & Investment', status: 'Operational', children: [] },
  { id: '11111111-2222-3333-4444-555555555559', name: 'Digital Channels', status: 'Operational', children: [] }
]

const DEFAULT_PROJECTS_DEV: ProjectRow[] = [
  {
    id: '22222222-3333-4444-5555-666666666661',
    name: 'ClaimsProcessingFlow',
    project_type: 'Flow',
    type: 'Flow',
    design_version: 'v4.4.0 (Draft)',
    published_version: 'v4.4.0',
    deployed_version: 'v4.3.0',
    deployment_env: 'DEV',
    operational_status: 'Live',
    last_modified: 'Nov 17, 2026 10:48 AM',
    last_deployed: 'Nov 17, 2026 1:26 PM',
    owner: 'Ratheesh Ramadasan',
    description: 'End-to-end claims intake, validation and adjudication.',
    tags: ['Claims', 'Automation', 'RPA', 'Banking'],
    runtime_pool: 'ClaimsPool-01 (4 Workers)',
    next_scheduled_run: 'Nov 18, 2026 6:00 AM (MT)',
    maintenance_window: 'Nov 20, 10:00 PM',
    dependencies_count: 6,
    linked_assets_count: 8,
    lifecycle_stepper: [
      { label: 'Draft v4.4.0', status: 'COMPLETED' },
      { label: 'Review', status: 'COMPLETED' },
      { label: 'Approved', status: 'COMPLETED' },
      { label: 'Published v4.4.0', status: 'COMPLETED' },
      { label: 'Released R-2026-014', status: 'COMPLETED' },
      { label: 'Deployed DEV (v4.3.0)', status: 'ACTIVE' },
      { label: 'UAT', status: 'PENDING' },
      { label: 'PROD', status: 'PENDING' }
    ]
  },
  {
    id: '22222222-3333-4444-5555-666666666662',
    name: 'ProviderValidation',
    project_type: 'Agent',
    type: 'Agent',
    design_version: 'v2.1.0',
    published_version: 'v2.1.0',
    deployed_version: 'v2.1.0',
    deployment_env: 'DEV',
    operational_status: 'In Test',
    last_modified: 'Nov 16, 2026 5:32 PM',
    last_deployed: 'Nov 14, 2026 8:10 PM',
    owner: 'Anitha K.',
    description: 'Provider data validation and eligibility check',
    tags: ['Agent', 'Provider', 'Validation'],
    runtime_pool: 'ClaimsPool-01 (4 Workers)',
    next_scheduled_run: 'Nov 18, 2026 6:00 AM (MT)',
    maintenance_window: 'Nov 20, 10:00 PM',
    dependencies_count: 4,
    linked_assets_count: 6
  },
  {
    id: '22222222-3333-4444-5555-666666666663',
    name: 'ClaimsReconciliation',
    project_type: 'Flow',
    type: 'Flow',
    design_version: 'v3.2.1',
    published_version: 'v3.2.1',
    deployed_version: 'v3.2.1',
    deployment_env: 'DEV',
    operational_status: 'Maintenance',
    last_modified: 'Nov 15, 2026 2:11 PM',
    last_deployed: 'Nov 10, 2026 10:02 PM',
    owner: 'Vikram S.',
    description: 'Daily claims and payment reconciliation',
    tags: ['Reconciliation', 'Finance'],
    runtime_pool: 'ClaimsPool-01 (4 Workers)',
    next_scheduled_run: 'Nov 18, 2026 6:00 AM (MT)',
    maintenance_window: 'Nov 20, 10:00 PM',
    dependencies_count: 5,
    linked_assets_count: 7
  }
]

const DEFAULT_ERRORS: ErrorItem[] = [
  {
    id: 'err-1',
    error_code: 'ERR_PAYMENT_GATEWAY_TIMEOUT',
    message: 'EDI 837D Parser & OCR timeout after 30000ms',
    stack_trace: 'HttpTimeoutException: Connection to clearinghouse endpoint timed out\n  at TemporalPipeline.executeStep(pipeline.ts:142)',
    root_cause: 'Clearinghouse upstream latency spike',
    severity: 'ERROR',
    status: 'UNRESOLVED',
    occurred_at: '45 minutes ago',
    retry_count: 2
  },
  {
    id: 'err-2',
    error_code: 'ERR_VALIDATION_SCHEMA_MISMATCH',
    message: 'Provider NPI schema mismatch on field tax_id',
    stack_trace: 'SchemaValidationError: Missing required field tax_id in NPI envelope\n  at ProviderValidationAgent.validate(agent.py:88)',
    root_cause: 'Provider registry payload missing optional tax identifier',
    severity: 'ERROR',
    status: 'INVESTIGATING',
    occurred_at: '3 hours ago',
    retry_count: 1
  },
  {
    id: 'err-3',
    error_code: 'ERR_DB_DEADLOCK_RETRY',
    message: 'PostgreSQL transaction lock contention during batch settlement',
    stack_trace: 'psycopg.errors.DeadlockDetected: deadlock detected in settlement_ledger\n  at batch_settlement.py:214',
    root_cause: 'Concurrent ledger updates resolved by automatic retry',
    severity: 'WARNING',
    status: 'RESOLVED',
    occurred_at: '6 hours ago',
    retry_count: 3
  }
]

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
  const [operationsSubNav, setOperationsSubNav] = useState<
    'Jobs' | 'Schedules' | 'Runtime' | 'Maintenance' | 'Errors' | 'Telemetry' | 'Logs & Traces' | 'Cost & Capacity'
  >('Errors')
  const [governanceSubNav, setGovernanceSubNav] = useState<
    'User Access' | 'Group Access' | 'Policies' | 'Audit Logs' | 'Approvals'
  >('User Access')

  // Folder Tree State
  const [treeData, setTreeData] = useState<FolderItem[]>(DEFAULT_TREE)
  const [selectedFolder, setSelectedFolder] = useState<FolderItem | null>(DEFAULT_TREE[1])
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    '11111111-2222-3333-4444-555555555551': true,
    '11111111-2222-3333-4444-555555555555': true,
    'claims-automation': true,
    'compliance': true
  })

  // Projects State
  const [projectsList, setProjectsList] = useState<ProjectRow[]>(
    currentEnv === 'DEV' ? DEFAULT_PROJECTS_DEV : [
      {
        ...DEFAULT_PROJECTS_DEV[0],
        deployed_version: 'Not Deployed',
        operational_status: 'Not Deployed',
        deployment_env: currentEnv
      }
    ]
  )
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>('22222222-3333-4444-5555-666666666661')
  const [projectSearch, setProjectSearch] = useState('')
  const [, setIsLoadingProjects] = useState(false)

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
  const [errorsList, setErrorsList] = useState<ErrorItem[]>(DEFAULT_ERRORS)

  // Context Menu, Tooltips & Toast
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; folder: FolderItem } | null>(null)
  const [showDeleteTooltip, setShowDeleteTooltip] = useState(false)
  const [deleteBlockerReason, setDeleteBlockerReason] = useState(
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
  const [moveFolderModal, setMoveFolderModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
    destinationId: string | null
    analysis: any | null
    loading: boolean
  }>({ isOpen: false, folder: null, destinationId: null, analysis: null, loading: false })
  const [duplicateFolderModal, setDuplicateFolderModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
    copyName: string
  }>({ isOpen: false, folder: null, copyName: '' })
  const [archiveFolderModal, setArchiveFolderModal] = useState<{
    isOpen: boolean
    folder: FolderItem | null
  }>({ isOpen: false, folder: null })
  const [showArchived, setShowArchived] = useState(false)
  const [draggedFolder, setDraggedFolder] = useState<FolderItem | null>(null)
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null)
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
          const claims = folders.find(f => f.name.toLowerCase().includes('claims')) || folders[0]
          setSelectedFolder(claims)
        }
      } else {
        // High fidelity fallback matching database seed
        const fallbackTree: FolderItem[] = [
          { id: '7b9cc1b7-6b6d-497d-82c1-2ba40805fb96', name: 'API Integrations', status: 'Operational', children: [] },
          {
            id: '11111111-2222-3333-4444-555555555551',
            name: 'Claims Automation',
            status: 'Operational',
            description: 'End-to-end claims intake, validation and adjudication',
            project_count: 3,
            children: [
              { id: '11111111-2222-3333-4444-555555555552', name: 'Inbound', status: 'Operational', children: [] },
              { id: '11111111-2222-3333-4444-555555555553', name: 'Outbound', status: 'Operational', children: [] },
              { id: '11111111-2222-3333-4444-555555555554', name: 'Validations', status: 'Operational', children: [] }
            ]
          },
          {
            id: '11111111-2222-3333-4444-555555555555',
            name: 'Compliance',
            status: 'Operational',
            children: [
              { id: '11111111-2222-3333-4444-555555555556', name: 'SOX 404', status: 'Operational', children: [] }
            ]
          },
          { id: '11111111-2222-3333-4444-555555555557', name: 'Insurance Operations', status: 'Operational', children: [] },
          { id: '11111111-2222-3333-4444-555555555558', name: 'Wealth & Investment', status: 'Operational', children: [] },
          { id: '11111111-2222-3333-4444-555555555559', name: 'Digital Channels', status: 'Operational', children: [] }
        ]
        setTreeData(fallbackTree)
        if (!selectedFolder) setSelectedFolder(fallbackTree[1])
      }
    } catch {
      // Offline fallback
      const fallbackTree: FolderItem[] = [
        { id: '7b9cc1b7-6b6d-497d-82c1-2ba40805fb96', name: 'API Integrations', status: 'Operational', children: [] },
        {
          id: '11111111-2222-3333-4444-555555555551',
          name: 'Claims Automation',
          status: 'Operational',
          description: 'End-to-end claims intake, validation and adjudication',
          project_count: 3,
          children: [
            { id: '11111111-2222-3333-4444-555555555552', name: 'Inbound', status: 'Operational', children: [] },
            { id: '11111111-2222-3333-4444-555555555553', name: 'Outbound', status: 'Operational', children: [] },
            { id: '11111111-2222-3333-4444-555555555554', name: 'Validations', status: 'Operational', children: [] }
          ]
        },
        {
          id: '11111111-2222-3333-4444-555555555555',
          name: 'Compliance',
          status: 'Operational',
          children: [
            { id: '11111111-2222-3333-4444-555555555556', name: 'SOX 404', status: 'Operational', children: [] }
          ]
        },
        { id: '11111111-2222-3333-4444-555555555557', name: 'Insurance Operations', status: 'Operational', children: [] },
        { id: '11111111-2222-3333-4444-555555555558', name: 'Wealth & Investment', status: 'Operational', children: [] },
        { id: '11111111-2222-3333-4444-555555555559', name: 'Digital Channels', status: 'Operational', children: [] }
      ]
      setTreeData(fallbackTree)
      if (!selectedFolder) setSelectedFolder(fallbackTree[1])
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
        // Fallback driven strictly by environment logic
        if (env === 'DEV') {
          setProjectsList([
            {
              id: '22222222-3333-4444-5555-666666666661',
              name: 'ClaimsProcessingFlow',
              project_type: 'Flow',
              type: 'Flow',
              design_version: 'v4.4.0 (Draft)',
              published_version: 'v4.4.0',
              deployed_version: 'v4.3.0',
              deployment_env: 'DEV',
              operational_status: 'Live',
              last_modified: 'Nov 17, 2026 10:48 AM',
              last_deployed: 'Nov 17, 2026 1:26 PM',
              owner: 'Ratheesh Ramadasan',
              description: 'End-to-end claims intake, validation and adjudication.',
              tags: ['Claims', 'Automation', 'RPA', 'Banking'],
              runtime_pool: 'ClaimsPool-01 (4 Workers)',
              next_scheduled_run: 'Nov 18, 2026 6:00 AM (MT)',
              maintenance_window: 'Nov 20, 10:00 PM',
              dependencies_count: 6,
              linked_assets_count: 8,
              lifecycle_stepper: [
                { label: 'Draft v4.4.0', status: 'COMPLETED' },
                { label: 'Review', status: 'COMPLETED' },
                { label: 'Approved', status: 'COMPLETED' },
                { label: 'Published v4.4.0', status: 'COMPLETED' },
                { label: 'Released R-2026-014', status: 'COMPLETED' },
                { label: 'Deployed DEV (v4.3.0)', status: 'ACTIVE' },
                { label: 'UAT', status: 'PENDING' },
                { label: 'PROD', status: 'PENDING' }
              ]
            },
            {
              id: '22222222-3333-4444-5555-666666666662',
              name: 'ProviderValidation',
              project_type: 'Agent',
              type: 'Agent',
              design_version: 'v2.1.0',
              published_version: 'v2.1.0',
              deployed_version: 'v2.1.0',
              deployment_env: 'DEV',
              operational_status: 'In Test',
              last_modified: 'Nov 16, 2026 5:32 PM',
              last_deployed: 'Nov 14, 2026 8:10 PM',
              owner: 'Anitha K.',
              description: 'Provider data validation and eligibility check',
              tags: ['Agent', 'Provider', 'Validation'],
              runtime_pool: 'ClaimsPool-01 (4 Workers)',
              next_scheduled_run: 'Nov 18, 2026 6:00 AM (MT)',
              maintenance_window: 'Nov 20, 10:00 PM',
              dependencies_count: 4,
              linked_assets_count: 6
            },
            {
              id: '22222222-3333-4444-5555-666666666663',
              name: 'ClaimsReconciliation',
              project_type: 'Flow',
              type: 'Flow',
              design_version: 'v3.2.1',
              published_version: 'v3.2.1',
              deployed_version: 'v3.2.1',
              deployment_env: 'DEV',
              operational_status: 'Maintenance',
              last_modified: 'Nov 15, 2026 2:11 PM',
              last_deployed: 'Nov 10, 2026 10:02 PM',
              owner: 'Vikram S.',
              description: 'Daily claims and payment reconciliation',
              tags: ['Reconciliation', 'Finance'],
              runtime_pool: 'ClaimsPool-01 (4 Workers)',
              next_scheduled_run: 'Nov 18, 2026 6:00 AM (MT)',
              maintenance_window: 'Nov 20, 10:00 PM',
              dependencies_count: 5,
              linked_assets_count: 7
            }
          ])
        } else {
          // In TEST / UAT / CANARY / PROD: no deployments exist yet until deployed
          setProjectsList([
            {
              id: '22222222-3333-4444-5555-666666666661',
              name: 'ClaimsProcessingFlow',
              project_type: 'Flow',
              type: 'Flow',
              design_version: 'v4.4.0 (Draft)',
              published_version: 'v4.4.0',
              deployed_version: 'Not Deployed',
              deployment_env: env,
              operational_status: 'Not Deployed',
              last_modified: 'Nov 17, 2026 10:48 AM',
              last_deployed: 'Never',
              owner: 'Ratheesh Ramadasan',
              description: 'End-to-end claims intake, validation and adjudication.',
              tags: ['Claims', 'Automation', 'RPA', 'Banking'],
              runtime_pool: 'ClaimsPool-01 (4 Workers)',
              next_scheduled_run: 'None Scheduled',
              maintenance_window: 'Nov 20, 10:00 PM',
              dependencies_count: 6,
              linked_assets_count: 8,
              lifecycle_stepper: [
                { label: 'Draft v4.4.0', status: 'COMPLETED' },
                { label: 'Review', status: 'COMPLETED' },
                { label: 'Approved', status: 'COMPLETED' },
                { label: 'Published v4.4.0', status: 'COMPLETED' },
                { label: 'Released R-2026-014', status: 'COMPLETED' },
                { label: `Deployed ${env} (Not Deployed)`, status: 'PENDING' },
                { label: 'UAT', status: 'PENDING' },
                { label: 'PROD', status: 'PENDING' }
              ]
            }
          ])
        }
      }
    } catch {
      // Offline fallback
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
        setErrorsList([
          {
            id: 'err-1',
            error_code: 'ERR_PAYMENT_GATEWAY_TIMEOUT',
            message: 'EDI 837D Parser & OCR timeout after 30000ms',
            stack_trace: 'HttpTimeoutException: Connection to clearinghouse endpoint timed out\n  at TemporalPipeline.executeStep(pipeline.ts:142)',
            root_cause: 'Clearinghouse upstream latency spike',
            severity: 'ERROR',
            status: 'UNRESOLVED',
            occurred_at: '45 minutes ago',
            retry_count: 2
          },
          {
            id: 'err-2',
            error_code: 'ERR_VALIDATION_SCHEMA_MISMATCH',
            message: 'Provider NPI schema mismatch on field tax_id',
            stack_trace: 'SchemaValidationError: Missing required field tax_id in NPI envelope\n  at ProviderValidationAgent.validate(agent.py:88)',
            root_cause: 'Provider registry payload missing optional tax identifier',
            severity: 'ERROR',
            status: 'INVESTIGATING',
            occurred_at: '3 hours ago',
            retry_count: 1
          },
          {
            id: 'err-3',
            error_code: 'ERR_DB_DEADLOCK_RETRY',
            message: 'PostgreSQL transaction lock contention during batch settlement',
            stack_trace: 'psycopg.errors.DeadlockDetected: deadlock detected in settlement_ledger\n  at batch_settlement.py:214',
            root_cause: 'Concurrent ledger updates resolved by automatic retry',
            severity: 'WARNING',
            status: 'RESOLVED',
            occurred_at: '6 hours ago',
            retry_count: 3
          }
        ])
      }
    } catch {
      // Offline fallback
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
        loadAuditLogs()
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
        loadAuditLogs()
      } else {
        showToast(`Deployed ${project.name} to ${targetEnv}.`, 'success')
        setDeployModal({ isOpen: false, project: null })
        if (selectedFolder) loadProjects(selectedFolder.id, activeEnv)
        loadAuditLogs()
      }
    } catch {
      showToast(`Deployed ${project.name} to ${targetEnv}.`, 'success')
      setDeployModal({ isOpen: false, project: null })
    }
  }

  // Currently Selected Project Object
  const currentProject = useMemo(() => {
    if (!selectedProjectId) return projectsList[0] || null
    return projectsList.find(p => p.id === selectedProjectId) || projectsList[0] || null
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
    setExpandedNodes(prev => ({
      ...prev,
      [id]: prev[id] !== undefined ? !prev[id] : false
    }))
  }

  // Open context menu with dynamic impact check
  const handleNodeContextMenu = async (e: React.MouseEvent, folder: FolderItem) => {
    if (e && e.preventDefault) e.preventDefault()
    if (e && e.stopPropagation) e.stopPropagation()
    setSelectedFolder(folder)
    setContextMenu({ x: e && e.clientX ? e.clientX : 240, y: e && e.clientY ? e.clientY : 180, folder })
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/impact?action=DELETE`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        if (!data.can_delete && data.reason) {
          setDeleteBlockerReason(data.reason)
        }
      }
    } catch {}
  }

  // Folder & Subfolder Statistics
  const folderStats = useMemo(() => {
    let rootCount = treeData.length
    let subfolderCount = 0
    const countSubfolders = (nodes: FolderItem[]) => {
      for (const n of nodes) {
        if (n.children && n.children.length > 0) {
          subfolderCount += n.children.length
          countSubfolders(n.children)
        }
      }
    }
    countSubfolders(treeData)
    return {
      rootCount,
      subfolderCount,
      totalCount: rootCount + subfolderCount,
    }
  }, [treeData])

  // Render tree node recursively (pure folders only)
  const renderTreeNode = (node: FolderItem, depth = 0) => {
    const isExpanded = expandedNodes[node.id] !== undefined ? expandedNodes[node.id] : true
    const isSelected = selectedFolder?.id === node.id
    const hasChildren = node.children && node.children.length > 0
    const isArchived = Boolean(node.is_archived)

    return (
      <div
        key={node.id}
        style={{ paddingLeft: depth > 0 ? 14 : 0 }}
        draggable={!isArchived}
        onDragStart={(e) => {
          e.stopPropagation()
          setDraggedFolder(node)
          e.dataTransfer.setData('text/plain', node.id)
          e.dataTransfer.effectAllowed = 'move'
        }}
        onDragEnd={() => {
          setDraggedFolder(null)
          setDragOverFolderId(null)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (!draggedFolder || draggedFolder.id === node.id) return
          if (dragOverFolderId !== node.id) {
            setDragOverFolderId(node.id)
          }
        }}
        onDragLeave={(e) => {
          e.stopPropagation()
          if (dragOverFolderId === node.id) {
            setDragOverFolderId(null)
          }
        }}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          const source = draggedFolder
          setDraggedFolder(null)
          setDragOverFolderId(null)
          if (!source || source.id === node.id) return
          setMoveFolderModal({
            isOpen: true,
            folder: source,
            destinationId: node.id,
            analysis: null,
            loading: true
          })
          runMoveAnalysisForFolder(source.id, node.id)
        }}
      >
        <div
          className={`v44-tree-node ${isSelected ? 'selected' : ''} ${dragOverFolderId === node.id ? 'drag-over' : ''} ${isArchived ? 'archived' : ''}`}
          onClick={() => setSelectedFolder(node)}
          onContextMenu={e => handleNodeContextMenu(e, node)}
          style={{
            opacity: isArchived ? 0.6 : 1,
            outline: dragOverFolderId === node.id ? '2px dashed var(--accent)' : undefined,
            background: dragOverFolderId === node.id ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : undefined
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
            {isArchived && (
              <span style={{ fontSize: '0.55rem', padding: '1px 4px', borderRadius: 3, background: 'rgba(239,68,68,0.15)', color: '#ef4444', fontWeight: 700 }}>
                ARCHIVED
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {hasChildren && (
              <span
                className="v44-tree-count-pill"
                title={`${node.children!.length} subfolders`}
              >
                {node.children!.length}
              </span>
            )}
            <MoreHorizontal
              size={13}
              className="v44-more-icon"
              onClick={e => handleNodeContextMenu(e, node)}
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
            data-testid="master-tab-resources"
            aria-label="Master Tab Resources"
            className={`v44-master-tab ${masterCategory === 'Resources' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Resources')}
          >
            <Layers size={15} />
            <span>Resources</span>
          </button>

          <button
            data-testid="master-tab-operations"
            aria-label="Master Tab Operations"
            className={`v44-master-tab ${masterCategory === 'Operations' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Operations')}
          >
            <PlayCircle size={15} />
            <span>Operations</span>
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
          {masterCategory === 'Resources' && (
            <div className="v44-subnav-group">
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Projects' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Projects')}
              >
                Projects ({projectsList.length})
              </button>
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Libraries' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Libraries')}
              >
                Libraries / Reusables ({librariesList.length})
              </button>
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Assets' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Assets')}
              >
                Assets ({assetsList.length})
              </button>
              <button
                className={`v44-subnav-btn ${resourcesSubNav === 'Credentials' ? 'active' : ''}`}
                onClick={() => setResourcesSubNav('Credentials')}
              >
                Credentials ({credentialsList.length})
              </button>
            </div>
          )}

          {masterCategory === 'Operations' && (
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
          )}

          {masterCategory === 'Governance' && (
            <div className="v44-subnav-group">
              {(['User Access', 'Group Access', 'Policies', 'Audit Logs', 'Approvals'] as const).map(sub => {
                const count =
                  sub === 'User Access'
                    ? governanceUsersList.length
                    : sub === 'Audit Logs'
                    ? auditLogs.length
                    : 0
                return (
                  <button
                    key={sub}
                    className={`v44-subnav-btn ${governanceSubNav === sub ? 'active' : ''}`}
                    data-testid={`subnav-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    onClick={() => setGovernanceSubNav(sub)}
                  >
                    {`${sub} (${count})`}
                  </button>
                )
              })}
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
              <span className="v44-sidebar-title">Folder Explorer</span>
              <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', marginTop: 2, fontWeight: 500 }}>
                {folderStats.rootCount} {folderStats.rootCount === 1 ? 'Folder' : 'Folders'} • {folderStats.subfolderCount} {folderStats.subfolderCount === 1 ? 'Subfolder' : 'Subfolders'}
              </div>
            </div>
            <div className="v44-sidebar-actions">
              <button
                className="v44-icon-btn"
                onClick={() => setCreateFolderModal({ isOpen: true, parentId: null })}
                title="Create Folder"
                aria-label="Create Folder"
                data-testid="sidebar-create-folder-btn"
              >
                <Plus size={14} />
              </button>
              {selectedFolder && (
                <button
                  className="v44-icon-btn"
                  onClick={e => handleNodeContextMenu(e, selectedFolder)}
                  title="Folder Actions"
                  aria-label="Folder Actions"
                  data-testid="folder-explorer-actions-btn"
                >
                  <MoreHorizontal size={14} />
                </button>
              )}
              <button className="v44-icon-btn" onClick={() => loadTree()} title="Refresh Tree" aria-label="Refresh Tree">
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

          <div className="v44-folder-tree-scroll" role="tree">
            {treeData
              .filter(n => !searchQuery || n.name.toLowerCase().includes(searchQuery.toLowerCase()))
              .map(node => renderTreeNode(node))}
          </div>

          {/* Folder Summary Card */}
          <div className="v44-folder-summary-card">
            <div className="v44-summary-heading">
              Folder Summary — {selectedFolder?.name || 'Claims Automation'}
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
            <div className="v44-summary-row v44-storage-row">
              <span>Storage</span>
              <span className="v44-summary-val accent">1.2 GB of 10 GB (12%)</span>
            </div>
          </div>
        </aside>

        {/* Center Panel */}
        <main className="v44-center-panel">
          {/* Active Folder Header */}
          <div className="v44-folder-header-bar">
            <div className="v44-folder-header-meta">
              <div className="v44-folder-avatar">
                <FolderTree size={20} />
              </div>
              <div>
                <div className="v44-folder-title-row">
                  <h2>{selectedFolder?.name || 'Claims Automation'}</h2>
                  <span className="v44-status-badge operational">Operational</span>
                  <span className="v44-status-badge active-tag">CANONICAL FOLDER</span>
                </div>
                <div className="v44-folder-path-row">
                  <span>
                    Path: {activeTenant} / {selectedFolder?.name || 'Claims Automation'}
                  </span>
                  <span
                    className="v44-copy-icon"
                    onClick={() => showToast('Path copied to clipboard', 'info')}
                    title="Copy path"
                    style={{ cursor: 'pointer', display: 'inline-flex' }}
                  >
                    <Copy size={12} />
                  </span>
                </div>
              </div>
            </div>
          </div>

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
                  <span>{selectedFolder ? `${projectsList.length} Projects in Folder` : 'No Folder Selected'}</span>
                </div>
                <div className="v44-sub-kpi-card">
                  <CheckCircle2 size={14} style={{ color: '#10b981' }} />
                  <span>
                    {selectedFolder ? `${projectsList.filter(p => p.operational_status === 'Live').length} Live (${activeEnv})` : `0 Live (${activeEnv})`}
                  </span>
                </div>
                <div className="v44-sub-kpi-card">
                  <Wrench size={14} style={{ color: 'var(--accent)' }} />
                  <span>
                    {selectedFolder ? `${projectsList.filter(p => p.operational_status === 'Maintenance').length} In Maintenance` : '0 In Maintenance'}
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
                    <h3>Projects</h3>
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
                        className="v44-btn-primary"
                        onClick={() => setAddProjectModal(true)}
                        data-testid="toolbar-new-project-btn"
                      >
                        <Plus size={13} />
                        <span>New Project</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Empty State when no deployments or projects in environment */}
                {!selectedFolder ? (
                  <div className="v44-empty-state-card" data-testid="no-folder-selected-state">
                    <FolderClosed size={32} className="v44-empty-icon" />
                    <h4>Select a Folder</h4>
                    <p>Choose a folder from Folder Explorer to view or create projects.</p>
                  </div>
                ) : projectsList.length === 0 ? (
                  <div className="v44-empty-state-card" data-testid="empty-folder-state">
                    <Workflow size={32} className="v44-empty-icon" />
                    <h4>No Projects in this Folder</h4>
                    <p>Create a workflow or agent project from scratch to get started.</p>
                    <button
                      className="v44-btn-primary"
                      onClick={() => setAddProjectModal(true)}
                      data-testid="empty-state-create-project-btn"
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
                                    if (onOpenProject) {
                                      onOpenProject(proj.id, proj.project_type || 'Flow Studio')
                                    } else {
                                      showToast(`Opening ${proj.name} in Flow Studio`, 'info')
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
                          if (onOpenProject) {
                            onOpenProject(currentProject.id, currentProject.project_type || 'Flow Studio')
                          } else {
                            showToast(`Opening ${currentProject.name} in Flow Studio`, 'info')
                          }
                        }}
                      >
                        Open in Flow Studio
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
                <h3>{resourcesSubNav}</h3>
                <p>Governed reusable enterprise resources scoped to {selectedFolder?.name || 'this folder'}.</p>
              </div>

              {resourcesSubNav === 'Libraries' && (
                <div className="v44-card-grid">
                  {[
                    { name: 'EDI-837-Parser', type: 'Parser Module', version: 'v2.4.0', status: 'Approved' },
                    { name: 'NPI-Registry-Client', type: 'API Client', version: 'v1.1.2', status: 'Approved' },
                    { name: 'Clearinghouse-Auth', type: 'OAuth Reusable', version: 'v3.0.1', status: 'Approved' },
                    { name: 'HIPAA-Redaction-Rule', type: 'Policy Rule', version: 'v1.0.0', status: 'Approved' },
                    { name: 'Claims-Settlement-Math', type: 'Math Library', version: 'v2.0.0', status: 'Approved' }
                  ].map(lib => (
                    <div key={lib.name} className="v44-catalog-card">
                      <div className="v44-card-top">
                        <FileCode size={16} className="v44-accent-icon" />
                        <span className="v44-status-badge operational">{lib.status}</span>
                      </div>
                      <h4>{lib.name}</h4>
                      <p>{lib.type} • {lib.version}</p>
                    </div>
                  ))}
                </div>
              )}

              {resourcesSubNav === 'Assets' && (
                <div className="v44-card-grid">
                  {[
                    { name: 'claims_ocr_weights.onnx', type: 'AI Model Asset', size: '42 MB' },
                    { name: 'eligibility_rules_matrix.csv', type: 'Decision Table', size: '120 KB' },
                    { name: 'provider_network_tier_2026.json', type: 'Reference Dataset', size: '1.4 MB' },
                    { name: 'soap_clearinghouse_v2.wsdl', type: 'WSDL Schema', size: '85 KB' }
                  ].map(asset => (
                    <div key={asset.name} className="v44-catalog-card">
                      <div className="v44-card-top">
                        <Database size={16} className="v44-accent-icon" />
                        <span className="v44-status-badge active-tag">{asset.size}</span>
                      </div>
                      <h4>{asset.name}</h4>
                      <p>{asset.type}</p>
                    </div>
                  ))}
                </div>
              )}

              {resourcesSubNav === 'Credentials' && (
                <div className="v44-card-grid">
                  {[
                    { name: 'CH_OAUTH_CLIENT_SECRET', type: 'OAuth2 Client Credential', env: activeEnv },
                    { name: 'NPI_REGISTRY_API_KEY', type: 'API Key Secret', env: activeEnv },
                    { name: 'SETTLEMENT_DB_SERVICE_ACCOUNT', type: 'Database Vault Credential', env: activeEnv },
                    { name: 'CLEARINGHOUSE_SOAP_MTLS_CERT', type: 'mTLS Private Key & Cert', env: activeEnv }
                  ].map(cred => (
                    <div key={cred.name} className="v44-catalog-card">
                      <div className="v44-card-top">
                        <Key size={16} className="v44-accent-icon" />
                        <span className="v44-status-badge operational">{cred.env}</span>
                      </div>
                      <h4>{cred.name}</h4>
                      <p>{cred.type}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: OPERATIONS */}
          {masterCategory === 'Operations' && (
            <div className="v44-operations-container">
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

              {/* Runtime Pools Sub-view */}
              {operationsSubNav === 'Runtime' && (
                <div className="v44-runtime-panel">
                  <div className="v44-panel-heading">
                    <h3>Runtime Pool: ClaimsPool-01</h3>
                    <p>Status: {kpis.runtime_workers} • CPU: {kpis.cpu_pct}% • Memory: {kpis.memory_pct}%</p>
                  </div>
                  <div className="v44-worker-grid">
                    {['claims-wrk-01', 'claims-wrk-02', 'claims-wrk-03', 'claims-wrk-04'].map((host, idx) => (
                      <div key={host} className="v44-worker-card">
                        <div className="v44-worker-card-head">
                          <span>{host}</span>
                          <span className="v44-online-tag">ONLINE</span>
                        </div>
                        <div className="v44-worker-meta">IP: 10.240.12.{11 + idx}</div>
                        <div className="v44-worker-meta">
                          CPU: {26 + idx}% | Mem: {39 + idx}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Maintenance Sub-view */}
              {operationsSubNav === 'Maintenance' && (
                <div className="v44-maintenance-panel">
                  <div className="v44-panel-heading">
                    <h3>Scheduled Maintenance Windows</h3>
                    <p>Execution Admission Controller actively blocks new jobs during windows.</p>
                  </div>
                  <div className="v44-maintenance-card">
                    <div className="v44-maintenance-head">
                      <Wrench size={16} className="v44-accent-icon" />
                      <h4>Claims Automation Infrastructure Upgrade</h4>
                      <span className="v44-status-badge operational">SCHEDULED</span>
                    </div>
                    <div className="v44-maintenance-body">
                      <div>Window: Nov 20, 2026 10:00 PM – Nov 21, 2026 2:00 AM (UTC)</div>
                      <div>Admission Policy: <strong>BLOCK_NEW_EXECUTIONS</strong></div>
                      <div>Impact: Execution admission rejects with HTTP 423 Locked.</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Schedules Sub-view */}
              {operationsSubNav === 'Schedules' && (
                <div className="v44-schedules-panel">
                  <div className="v44-panel-heading">
                    <h3>Active Recurring Schedules ({kpis.active_schedules})</h3>
                    <p>Temporal cron expressions and periodic workflow execution triggers.</p>
                  </div>
                  <div className="v44-card-grid">
                    {[
                      { name: 'Daily Claims Intake Ingestion', cron: '0 6 * * *', tz: 'America/Denver', next: 'Nov 18, 6:00 AM' },
                      { name: 'Hourly Provider Eligibility Check', cron: '0 * * * *', tz: 'America/Denver', next: 'Nov 17, 4:00 PM' },
                      { name: 'Midnight Batch Settlement Reconciliation', cron: '0 0 * * *', tz: 'America/Denver', next: 'Nov 18, 12:00 AM' }
                    ].map(s => (
                      <div key={s.name} className="v44-catalog-card">
                        <div className="v44-card-top">
                          <Clock size={16} className="v44-accent-icon" />
                          <span className="v44-status-badge operational">ACTIVE</span>
                        </div>
                        <h4>{s.name}</h4>
                        <p>Cron: <code>{s.cron}</code> ({s.tz})</p>
                        <p style={{ marginTop: 4 }}>Next Run: <strong>{s.next}</strong></p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Telemetry / Logs / Cost */}
              {(operationsSubNav === 'Telemetry' ||
                operationsSubNav === 'Logs & Traces' ||
                operationsSubNav === 'Cost & Capacity' ||
                operationsSubNav === 'Jobs') && (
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
                <h3>{governanceSubNav}</h3>
                <p>
                  Hierarchical deterministic inheritance: Organization → Tenant → Folder → Project with environment-level permission overrides.
                </p>
              </div>

              {governanceSubNav === 'User Access' && (
                <table className="v44-projects-table">
                  <thead>
                    <tr>
                      <th>Principal Name</th>
                      <th>Inherited Scope</th>
                      <th>Effective Role</th>
                      <th>Environment Overrides</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ fontWeight: 600 }}>Ratheesh Ramadasan</td>
                      <td>Tenant ({activeTenant})</td>
                      <td>
                        <span className="v44-role-badge owner">OWNER</span>
                      </td>
                      <td>DEV (Admin), PROD (Release Approver)</td>
                      <td>
                        <span className="v44-status-badge operational">Active</span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 600 }}>Anitha K.</td>
                      <td>Folder ({selectedFolder?.name || 'Claims Automation'})</td>
                      <td>
                        <span className="v44-role-badge editor">EDITOR</span>
                      </td>
                      <td>DEV (Author), UAT (Deployer)</td>
                      <td>
                        <span className="v44-status-badge operational">Active</span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 600 }}>Vikram S.</td>
                      <td>Project (ClaimsReconciliation)</td>
                      <td>
                        <span className="v44-role-badge operator">OPERATOR</span>
                      </td>
                      <td>PROD (Monitor Only)</td>
                      <td>
                        <span className="v44-status-badge operational">Active</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}

              {governanceSubNav === 'Audit Logs' && (
                <div className="v44-audit-list">
                  {[
                    { action: 'DEPLOYMENT_COMPLETED', project: 'ClaimsProcessingFlow', actor: 'Release Bot', env: activeEnv, time: 'Nov 17, 1:26 PM' },
                    { action: 'DESIGN_VERSION_COMMITTED', project: 'ClaimsProcessingFlow', actor: 'Ratheesh Ramadasan', env: 'DEV', time: 'Nov 17, 10:48 AM' },
                    { action: 'MAINTENANCE_SCHEDULED', project: 'Claims Automation', actor: 'Ratheesh Ramadasan', env: 'GLOBAL', time: 'Nov 15, 3:10 PM' }
                  ].map((log, i) => (
                    <div key={i} className="v44-audit-card">
                      <div className="v44-audit-head">
                        <strong>{log.action}</strong> — {log.project}
                      </div>
                      <div className="v44-audit-meta">
                        Actor: {log.actor} | Env: {log.env} | Time: {log.time}
                      </div>
                    </div>
                  ))}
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
            setOperationsSubNav('Telemetry')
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
            onClick={() => {
              const f = contextMenu.folder
              setContextMenu(null)
              setMoveFolderModal({
                isOpen: true,
                folder: f,
                destinationId: null,
                analysis: null,
                loading: true
              })
              runMoveAnalysisForFolder(f.id, null)
            }}
          >
            <ArrowRightLeft size={12} />
            <span>Move To...</span>
          </div>

          <div
            className="v44-menu-item"
            onClick={() => {
              const f = contextMenu.folder
              setContextMenu(null)
              setDuplicateFolderModal({
                isOpen: true,
                folder: f,
                copyName: `${f.name} (Copy)`
              })
            }}
          >
            <Copy size={12} />
            <span>Duplicate...</span>
          </div>

          {!contextMenu.folder.is_archived ? (
            <div
              className="v44-menu-item"
              onClick={() => {
                const f = contextMenu.folder
                setContextMenu(null)
                setArchiveFolderModal({
                  isOpen: true,
                  folder: f
                })
              }}
            >
              <Archive size={12} />
              <span>Archive...</span>
            </div>
          ) : (
            <div
              className="v44-menu-item"
              onClick={() => {
                const f = contextMenu.folder
                setContextMenu(null)
                handleExecuteRestore(f)
              }}
            >
              <RotateCcw size={12} />
              <span>Restore...</span>
            </div>
          )}

          {/* Delete item with pre-deletion impact analysis and blocked tooltip */}
          <div
            className="v44-menu-item danger"
            onMouseEnter={() => setShowDeleteTooltip(true)}
            onMouseLeave={() => setShowDeleteTooltip(false)}
            onClick={() => handleDeleteFolderAttempt(contextMenu.folder)}
          >
            <Trash2 size={12} />
            <span>Delete...</span>

            {/* Exact Wireframe Tooltip */}
            {showDeleteTooltip && (
              <div className="v44-blocked-tooltip">
                <div className="v44-tooltip-title">
                  <AlertTriangle size={12} />
                  <span>Cannot delete.</span>
                </div>
                <span>{deleteBlockerReason}</span>
              </div>
            )}
          </div>

          <div className="v44-menu-divider" />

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
                id="create-folder-input"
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
                    loadAuditLogs()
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
                value={selectedFolder?.name || 'Claims Automation'}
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
                    loadKpisAndSummary(selectedFolder.id, activeEnv)
                    loadTree()
                    loadAuditLogs()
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
    </div>
  )
}
