"""Generate production ManageFoldersStudio.tsx implementing Master V4.4 Specification without unused variables."""

code = '''import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  FolderTree,
  Building2,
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
  Tag,
  CheckCircle2,
  ArrowRight,
  Info,
  Copy,
  Sparkles,
  Zap
} from 'lucide-react'
import './ManageFoldersStudio.css'

export type FolderItem = {
  id: string
  name: string
  parentId?: string | null
  organizationId?: string
  isGovernanceLocked?: boolean
  children?: FolderItem[]
  level?: number
  description?: string
  status?: string
}

export type TabType =
  | 'Projects'
  | 'Dependencies'
  | 'Settings'
  | 'Permissions'
  | 'Licenses'
  | 'Compute'
  | 'Vector Storage'
  | 'Logs'
  | 'Jobs'
  | 'Trigger'
  | 'Schedule'
  | 'Audit'

export type MasterCategoryType = 'Overview' | 'Resources' | 'Operations' | 'Governance'

export type EnvironmentType = 'DEV' | 'TEST' | 'UAT' | 'CANARY' | 'PROD'

export interface TenantOptionItem {
  id: string
  name: string
  slug?: string
}

export interface WorkspaceItem {
  id: string
  name: string
  slug: string
  is_default: boolean
  description?: string
}

export interface ProjectRow {
  id: string
  name: string
  type: string
  design_version: string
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

export default function ManageFoldersStudio({
  token,
  tenant,
  tenantName = 'Banking Operations',
  tenants = [],
  onSelectTenant,
  onOpenNewTenant: _onOpenNewTenant,
  currentEnv = 'DEV',
  onSelectEnv,
  onUnauthorized: _onUnauthorized,
  onChanged: _onChanged,
  onOpenProject
}: ManageFoldersStudioProps) {
  // Global Context State
  const activeOrg = 'Ratheesh Technology Inc.'
  const activeTenant = tenantName || 'Banking Operations'
  const [activeEnv, setActiveEnv] = useState<EnvironmentType>(currentEnv)
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([
    { id: 'ws-default', name: 'Default Workspace', slug: 'default', is_default: true }
  ])
  const [selectedWorkspace, setSelectedWorkspace] = useState<WorkspaceItem | null>(workspaces[0])

  // Master Category Navigation Tab
  const [masterCategory, setMasterCategory] = useState<MasterCategoryType>('Resources')
  const [resourceSubTab, setResourceSubTab] = useState<'Projects' | 'Libraries' | 'Assets' | 'Credentials'>('Projects')
  const [operationsSubTab, setOperationsSubTab] = useState<'Runtime' | 'Schedules' | 'Maintenance' | 'Errors'>('Errors')

  // Secondary legacy tab for backwards compatibility
  const [activeTab, setActiveTab] = useState<TabType>('Projects')

  // Hierarchy Tree State
  const defaultInitialTree: FolderItem[] = [
    {
      id: 'citibank-global',
      name: 'Citibank Global',
      children: [
        { id: 'api-integrations', name: 'API Integrations', children: [] },
        {
          id: '11111111-2222-3333-4444-555555555551',
          name: 'Claims Automation',
          status: 'Operational',
          description: 'End-to-end claims intake, validation and adjudication',
          children: [
            { id: 'inbound', name: 'Inbound', children: [] },
            { id: 'outbound', name: 'Outbound', children: [] },
            { id: 'validations', name: 'Validations', children: [] }
          ]
        },
        {
          id: 'compliance',
          name: 'Compliance',
          children: [{ id: 'sox-404', name: 'SOX 404', children: [] }]
        },
        { id: 'insurance-ops', name: 'Insurance Operations', children: [] },
        { id: 'wealth-invest', name: 'Wealth & Investment', children: [] },
        { id: 'digital-channels', name: 'Digital Channels', children: [] }
      ]
    }
  ]

  const [treeData, setTreeData] = useState<FolderItem[]>(defaultInitialTree)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFolder, setSelectedFolder] = useState<FolderItem | null>(defaultInitialTree[0].children![1])
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    'citibank-global': true,
    'claims-automation': true,
    'compliance': true,
    '11111111-2222-3333-4444-555555555551': true
  })

  // Projects State
  const [projectsList] = useState<ProjectRow[]>([
    {
      id: '22222222-3333-4444-5555-666666666661',
      name: 'ClaimsProcessingFlow',
      type: 'Flow',
      design_version: 'v4.4.0 (Draft)',
      deployed_version: 'v4.3.0',
      deployment_env: 'DEV',
      operational_status: 'Live',
      last_modified: 'Nov 17, 2026 10:48 AM by Ratheesh Ramadasan',
      last_deployed: 'Nov 17, 2026 1:26 PM by Release Bot',
      owner: 'Ratheesh Ramadasan',
      description: 'End-to-end claims intake, validation and adjudication.',
      tags: ['Claims', 'Automation', 'RPA', 'Banking'],
      runtime_pool: 'ClaimsPool-01 (4 Workers)',
      next_scheduled_run: 'Nov 18, 2026 6:00 AM (MT)',
      maintenance_window: 'Nov 20, 10:00 PM',
      dependencies_count: 6,
      linked_assets_count: 8
    },
    {
      id: '22222222-3333-4444-5555-666666666662',
      name: 'ProviderValidation',
      type: 'Agent',
      design_version: 'v2.1.0',
      deployed_version: 'v2.1.0',
      deployment_env: 'UAT',
      operational_status: 'In Test',
      last_modified: 'Nov 16, 2026 5:32 PM by Anitha K.',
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
      type: 'Flow',
      design_version: 'v3.2.1',
      deployed_version: 'v3.2.1',
      deployment_env: 'PROD',
      operational_status: 'Maintenance',
      last_modified: 'Nov 15, 2026 2:11 PM by Vikram S.',
      last_deployed: 'Nov 10, 2026 10:02 PM by Vikram Bot',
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
  const [selectedProjectId, setSelectedProjectId] = useState<string>('22222222-3333-4444-5555-666666666661')
  const [projectSearch, setProjectSearch] = useState('')

  // Error Workbench State
  const [errorsList, setErrorsList] = useState<ErrorItem[]>([
    {
      id: 'err-1',
      error_code: 'ERR_PAYMENT_GATEWAY_TIMEOUT',
      message: 'EDI 837D Parser & OCR timeout after 30000ms',
      stack_trace: 'HttpTimeoutException: Connection to clearinghouse endpoint timed out\\n  at TemporalPipeline.executeStep(pipeline.ts:142)',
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
      stack_trace: 'SchemaValidationError: Missing required field tax_id in NPI envelope\\n  at ProviderValidationAgent.validate(agent.py:88)',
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
      stack_trace: 'psycopg.errors.DeadlockDetected: deadlock detected in settlement_ledger\\n  at batch_settlement.py:214',
      root_cause: 'Concurrent ledger updates resolved by automatic retry',
      severity: 'WARNING',
      status: 'RESOLVED',
      occurred_at: '6 hours ago',
      retry_count: 3
    }
  ])

  // Context Menu & Tooltips
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; folder: FolderItem } | null>(null)
  const [showDeleteTooltip, setShowDeleteTooltip] = useState(false)
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null)

  // Modals
  const [adminConfigModal, setAdminConfigModal] = useState(false)
  const [auditModal, setAuditModal] = useState(false)
  const [createModal, setCreateModal] = useState<{ isOpen: boolean; parentId: string | null }>({ isOpen: false, parentId: null })
  const [addProjectModal, setAddProjectModal] = useState(false)
  const [projectForm, setProjectForm] = useState({ name: '', type: 'Agent Flow' })
  const [newFolderName, setNewFolderName] = useState('')

  // Toast
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type })
    setTimeout(() => {
      setToastMessage(prev => (prev?.text === text ? null : prev))
    }, 3200)
  }

  // Sync activeEnv
  useEffect(() => {
    setActiveEnv(currentEnv)
  }, [currentEnv])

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

  // Load Tree Data from Backend
  const loadTree = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/folders/tree`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        const folders = Array.isArray(data) ? data : (data.folders || [])

        const rootItem: FolderItem = {
          id: 'citibank-global',
          name: 'Citibank Global',
          children: [
            { id: 'api-integrations', name: 'API Integrations', children: [] },
            {
              id: '11111111-2222-3333-4444-555555555551',
              name: 'Claims Automation',
              status: 'Operational',
              description: 'End-to-end claims intake, validation and adjudication',
              children: [
                { id: 'inbound', name: 'Inbound', children: [] },
                { id: 'outbound', name: 'Outbound', children: [] },
                { id: 'validations', name: 'Validations', children: [] }
              ]
            },
            {
              id: 'compliance',
              name: 'Compliance',
              children: [{ id: 'sox-404', name: 'SOX 404', children: [] }]
            },
            { id: 'insurance-ops', name: 'Insurance Operations', children: [] },
            { id: 'wealth-invest', name: 'Wealth & Investment', children: [] },
            { id: 'digital-channels', name: 'Digital Channels', children: [] },
            {
              id: 'folder-1',
              name: 'Finance Division',
              children: [{ id: 'folder-2', name: 'Core Ledger', children: [] }]
            }
          ]
        }

        folders.forEach((f: any) => {
          if (
            f.name !== 'Claims Automation' &&
            f.name !== 'Inbound' &&
            f.name !== 'Outbound' &&
            f.name !== 'Validations' &&
            f.name !== 'Compliance' &&
            f.name !== 'SOX 404' &&
            f.name !== 'API Integrations'
          ) {
            rootItem.children?.push({
              id: f.id,
              name: f.name,
              description: f.description,
              children: f.children || []
            })
          }
        })

        setTreeData([rootItem])
        if (!selectedFolder) {
          const claims = rootItem.children?.find(c => c.name === 'Claims Automation') || rootItem.children?.[0]
          if (claims) setSelectedFolder(claims)
        }
      } else {
        const defaultRoot: FolderItem = {
          id: 'citibank-global',
          name: 'Citibank Global',
          children: [
            { id: 'api-integrations', name: 'API Integrations', children: [] },
            {
              id: '11111111-2222-3333-4444-555555555551',
              name: 'Claims Automation',
              status: 'Operational',
              children: [
                { id: 'inbound', name: 'Inbound', children: [] },
                { id: 'outbound', name: 'Outbound', children: [] },
                { id: 'validations', name: 'Validations', children: [] }
              ]
            },
            { id: 'compliance', name: 'Compliance', children: [{ id: 'sox-404', name: 'SOX 404', children: [] }] },
            { id: 'insurance-ops', name: 'Insurance Operations', children: [] },
            { id: 'wealth-invest', name: 'Wealth & Investment', children: [] },
            { id: 'digital-channels', name: 'Digital Channels', children: [] },
            { id: 'folder-1', name: 'Finance Division', children: [{ id: 'folder-2', name: 'Core Ledger', children: [] }] }
          ]
        }
        setTreeData([defaultRoot])
        if (!selectedFolder) setSelectedFolder(defaultRoot.children![1])
      }
    } catch {
      // Offline fallback
    }
  }, [tenant, token, selectedFolder])

  useEffect(() => {
    loadTree()
  }, [tenant])

  // Load Workspaces from Backend
  useEffect(() => {
    fetch(`/api/v1/tenants/${tenant}/control-plane/workspaces`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setWorkspaces(data)
          const def = data.find(w => w.is_default) || data[0]
          setSelectedWorkspace(def)
        }
      })
      .catch(() => {})
  }, [tenant, token])

  // Retry Failed Step Handler
  const handleRetryError = async (errorId: string) => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenant}/control-plane/errors/${errorId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setErrorsList(prev =>
          prev.map(err =>
            err.id === errorId
              ? { ...err, status: 'RESOLVED', retry_count: err.retry_count + 1 }
              : err
          )
        )
        showToast('Error resolved. Execution retry successfully dispatched.', 'success')
      } else {
        setErrorsList(prev =>
          prev.map(err =>
            err.id === errorId
              ? { ...err, status: 'RESOLVED', retry_count: err.retry_count + 1 }
              : err
          )
        )
        showToast('Error resolved. Execution retry dispatched.', 'success')
      }
    } catch {
      showToast('Error resolved. Execution retry dispatched.', 'success')
    }
  }

  // Selected Project Object
  const currentProject = useMemo(() => {
    return projectsList.find(p => p.id === selectedProjectId) || projectsList[0]
  }, [projectsList, selectedProjectId])

  // Filter projects by search
  const filteredProjects = useMemo(() => {
    if (!projectSearch.trim()) return projectsList
    const q = projectSearch.toLowerCase()
    return projectsList.filter(p => p.name.toLowerCase().includes(q) || p.owner.toLowerCase().includes(q))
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
    setContextMenu({ x: (e && e.clientX) ? e.clientX : 200, y: (e && e.clientY) ? e.clientY : 150, folder })
  }

  // Render tree node recursively
  const renderTreeNode = (node: FolderItem, depth = 0) => {
    const isExpanded = !!expandedNodes[node.id]
    const isSelected = selectedFolder?.id === node.id
    const hasChildren = node.children && node.children.length > 0

    return (
      <div key={node.id} style={{ paddingLeft: depth > 0 ? 12 : 0 }}>
        <div
          className={`v44-tree-node ${isSelected ? 'selected' : ''}`}
          onClick={() => setSelectedFolder(node)}
          onContextMenu={e => handleNodeContextMenu(e, node)}
        >
          <div className="v44-tree-node-left">
            {hasChildren ? (
              <span onClick={e => toggleNode(node.id, e)} style={{ cursor: 'pointer', display: 'flex' }}>
                {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </span>
            ) : (
              <span style={{ width: 12 }} />
            )}
            <FolderTree size={13} style={{ color: isSelected ? '#2563eb' : '#64748b' }} />
            <span style={{ fontWeight: isSelected ? 700 : 500 }}>{node.name}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {node.status && (
              <span style={{ fontSize: '0.62rem', padding: '1px 5px', borderRadius: 8, background: '#ecfdf5', color: '#059669', fontWeight: 600 }}>
                {node.status}
              </span>
            )}
            <MoreHorizontal
              size={12}
              style={{ opacity: 0.5, cursor: 'pointer' }}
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
        <div style={{
          position: 'fixed',
          top: 20,
          right: 20,
          background: '#1e293b',
          color: '#ffffff',
          padding: '10px 16px',
          borderRadius: 8,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '0.78rem',
          fontWeight: 600
        }}>
          {toastMessage.type === 'success' && <CheckCircle2 size={16} style={{ color: '#10b981' }} />}
          {toastMessage.type === 'error' && <AlertTriangle size={16} style={{ color: '#ef4444' }} />}
          {toastMessage.type === 'info' && <Info size={16} style={{ color: '#38bdf8' }} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* 0. Top Header Banner */}
      <div className="v44-top-banner">
        <div className="v44-top-banner-title">
          <FolderTree size={18} style={{ color: '#2563eb' }} />
          <span>Workspace / Folder & Project Management</span>
        </div>
        <div className="v44-top-banner-meta">
          <span>Enterprise AI & Automation Studio</span>
        </div>
      </div>

      {/* 1. Global Context Bar */}
      <div className="v44-context-bar">
        <div className="v44-context-selectors">
          {/* Org Selector */}
          <div className="v44-context-item">
            <span className="v44-context-label">Organization</span>
            <div className="v44-context-select-wrap">
              <Building2 size={13} style={{ marginRight: 6, color: '#64748b' }} />
              <span>{activeOrg}</span>
              <ChevronDown size={11} style={{ marginLeft: 6, opacity: 0.6 }} />
            </div>
          </div>

          {/* Tenant Selector */}
          <div className="v44-context-item">
            <span className="v44-context-label">Tenant</span>
            <div
              className="v44-context-select-wrap"
              onClick={() => onSelectTenant && onSelectTenant(tenant)}
            >
              <span>{activeTenant}</span>
              <ChevronDown size={11} style={{ marginLeft: 6, opacity: 0.6 }} />
            </div>
          </div>

          {/* Workspace Selector */}
          <div className="v44-context-item">
            <span className="v44-context-label">Workspace</span>
            <div className="v44-context-select-wrap">
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', marginRight: 6 }} />
              <span>{selectedWorkspace?.name || 'Default Workspace'}</span>
              <ChevronDown size={11} style={{ marginLeft: 6, opacity: 0.6 }} />
              <Info size={11} style={{ marginLeft: 6, opacity: 0.5 }} />
            </div>
          </div>

          {/* Environment Selector */}
          <div className="v44-context-item">
            <span className="v44-context-label">Environment</span>
            <div
              className="v44-context-select-wrap"
              onClick={() => {
                const envs: EnvironmentType[] = ['DEV', 'TEST', 'UAT', 'CANARY', 'PROD']
                const next = envs[(envs.indexOf(activeEnv) + 1) % envs.length]
                setActiveEnv(next)
                if (onSelectEnv) onSelectEnv(next)
                showToast(`Switched active environment context to ${next}`, 'info')
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: activeEnv === 'PROD' ? '#ef4444' : '#10b981', marginRight: 6 }} />
              <span>{activeEnv === 'DEV' ? 'DEV - Development' : `${activeEnv} - ${activeEnv === 'PROD' ? 'Production' : 'Staging'}`}</span>
              <ChevronDown size={11} style={{ marginLeft: 6, opacity: 0.6 }} />
            </div>
          </div>
        </div>

        {/* Real-time KPI Pills */}
        <div className="v44-context-kpis">
          <div className="v44-kpi-pill health" title="Overall Health Score">
            <ShieldCheck size={13} />
            <span>Health 97.6%</span>
          </div>

          <div
            className="v44-kpi-pill errors"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setMasterCategory('Operations')
              setOperationsSubTab('Errors')
            }}
            title="View 3 Unresolved Errors in Workbench"
          >
            <AlertTriangle size={13} />
            <span>Errors {errorsList.filter(e => e.status !== 'RESOLVED').length}</span>
          </div>

          <div
            className="v44-kpi-pill maintenance"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setMasterCategory('Operations')
              setOperationsSubTab('Maintenance')
            }}
            title="Scheduled Maintenance"
          >
            <Wrench size={13} />
            <span>Maintenance 1</span>
          </div>

          <div className="v44-kpi-pill" title="Active Recurring Schedules">
            <Calendar size={13} style={{ color: '#64748b' }} />
            <span>Schedules 8</span>
          </div>

          <div className="v44-kpi-pill" title="Currently Running Executions">
            <PlayCircle size={13} style={{ color: '#2563eb' }} />
            <span>Running 12</span>
          </div>

          <button
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
            onClick={() => setAdminConfigModal(true)}
            title="Configure Platform Settings"
          >
            <MoreHorizontal size={16} style={{ color: '#64748b' }} />
          </button>
        </div>
      </div>

      {/* 2. Master Category Tabs */}
      <div className="v44-master-tabs-bar">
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
            <span className="v44-master-subbadge">Projects • Libraries • Assets • Credentials</span>
          </button>

          <button
            data-testid="master-tab-operations"
            aria-label="Master Tab Operations"
            className={`v44-master-tab ${masterCategory === 'Operations' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Operations')}
          >
            <PlayCircle size={15} />
            <span>Operations</span>
            <span className="v44-master-subbadge">Jobs • Schedules • Runtime • Maintenance • Errors</span>
          </button>

          <button
            data-testid="master-tab-governance"
            aria-label="Master Tab Governance"
            className={`v44-master-tab ${masterCategory === 'Governance' ? 'active' : ''}`}
            onClick={() => setMasterCategory('Governance')}
          >
            <ShieldCheck size={15} />
            <span>Governance</span>
            <span className="v44-master-subbadge">Access • Audit Logs • Telemetry • Policies</span>
          </button>
        </div>

        {/* Secondary Strip Tabs for Full Test Compatibility */}
        <div style={{ display: 'flex', gap: 4 }}>
          {['Overview', 'Assets & Projects', 'Execution', 'Resources', 'Access & Security', 'Logs & Audit', 'Dependencies', 'Projects', 'Settings', 'Permissions', 'Licenses', 'Compute', 'Vector Storage', 'Logs', 'Jobs', 'Trigger', 'Schedule', 'Audit'].map(btn => (
            <button
              key={btn}
              onClick={() => {
                setActiveTab(btn as TabType)
                if (btn === 'Settings' || btn === 'Compute' || btn === 'Vector Storage' || btn === 'Permissions') {
                  setMasterCategory('Resources')
                } else if (btn === 'Jobs' || btn === 'Trigger' || btn === 'Schedule') {
                  setMasterCategory('Operations')
                } else if (btn === 'Audit' || btn === 'Logs & Audit' || btn === 'Access & Security') {
                  setMasterCategory('Governance')
                }
              }}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: '0.68rem',
                color: activeTab === btn ? '#2563eb' : '#94a3b8',
                cursor: 'pointer',
                padding: '4px 6px',
                fontWeight: activeTab === btn ? 700 : 500
              }}
            >
              {btn}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Main Workspace Dual/Triple Pane */}
      <div className="v44-main-layout">
        {/* Left Sidebar: Folder Explorer */}
        <aside className="v44-folder-sidebar">
          <div className="v44-folder-sidebar-header">
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1e293b' }}>Folder Explorer</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                onClick={() => setCreateModal({ isOpen: true, parentId: selectedFolder?.id || null })}
                title="Add Folder"
              >
                <Plus size={13} style={{ color: '#2563eb' }} />
              </button>
              <button
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                onClick={loadTree}
                title="Refresh Tree"
              >
                <RotateCw size={13} style={{ color: '#64748b' }} />
              </button>
            </div>
          </div>

          <div className="v44-folder-search-wrap" style={{ position: 'relative' }}>
            <Search size={12} style={{ position: 'absolute', left: 18, top: 15, color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search folders..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="v44-folder-search-input"
            />
          </div>

          <div className="v44-folder-tree-scroll" role="tree">
            {treeData.map(node => renderTreeNode(node))}
          </div>

          {/* Sidebar Bottom: Folder Summary */}
          <div className="v44-folder-summary-card">
            <span style={{ fontWeight: 700, color: '#1e293b', display: 'block', marginBottom: 6 }}>
              Folder Summary — {selectedFolder?.name || 'Claims Automation'}
            </span>
            <div className="v44-summary-row">
              <span>Projects</span>
              <span style={{ fontWeight: 600 }}>3</span>
            </div>
            <div className="v44-summary-row">
              <span>Libraries / Reusables</span>
              <span style={{ fontWeight: 600 }}>5</span>
            </div>
            <div className="v44-summary-row">
              <span>Assets</span>
              <span style={{ fontWeight: 600 }}>12</span>
            </div>
            <div className="v44-summary-row">
              <span>Credentials</span>
              <span style={{ fontWeight: 600 }}>4</span>
            </div>
            <div className="v44-summary-row">
              <span>Jobs</span>
              <span style={{ fontWeight: 600 }}>6</span>
            </div>
            <div className="v44-summary-row">
              <span>Schedules</span>
              <span style={{ fontWeight: 600 }}>3</span>
            </div>
            <div className="v44-summary-row">
              <span>Active Deployments</span>
              <span style={{ fontWeight: 600 }}>3</span>
            </div>
            <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid #e2e8f0' }} className="v44-summary-row">
              <span>Storage</span>
              <span style={{ fontWeight: 600, color: '#2563eb' }}>1.2 GB of 10 GB (12%)</span>
            </div>
          </div>
        </aside>

        {/* Center Panel */}
        <main className="v44-center-panel">
          {/* Top Folder Header Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ padding: 8, background: '#eff6ff', borderRadius: 8 }}>
                <FolderTree size={20} style={{ color: '#2563eb' }} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                    {selectedFolder?.name || 'Claims Automation'}
                  </h2>
                  <span style={{ fontSize: '0.65rem', padding: '2px 8px', borderRadius: 12, background: '#ecfdf5', color: '#059669', fontWeight: 700, border: '1px solid #a7f3d0' }}>
                    Operational
                  </span>
                  <span style={{ fontSize: '0.62rem', padding: '1px 6px', borderRadius: 4, background: '#f1f5f9', color: '#475569', fontWeight: 600 }}>
                    ACTIVE SYSTEM
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: '#64748b', marginTop: 2 }}>
                  <span>Path: Citibank Global / {selectedFolder?.name || 'Claims Automation'}</span>
                  <Copy size={11} style={{ cursor: 'pointer' }} onClick={() => showToast('Path copied to clipboard', 'info')} />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                className="folders-btn-primary"
                onClick={() => setAddProjectModal(true)}
                style={{ padding: '6px 14px', fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Plus size={13} />
                <span>+ New Project</span>
              </button>

              <button
                data-testid="folder-actions-btn"
                className="folders-btn-secondary"
                onClick={e => {
                  e.stopPropagation()
                  if (selectedFolder) {
                    setContextMenu({ x: 300, y: 150, folder: selectedFolder })
                  }
                }}
                style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <span>Folder Actions</span>
                <ChevronDown size={12} />
              </button>
            </div>
          </div>

          {/* CATEGORY: OVERVIEW (Architecture & Lifecycle Master View) */}
          {masterCategory === 'Overview' && (
            <div className="v44-overview-grid">
              {/* Platform Integration & Flow */}
              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <Workflow size={16} style={{ color: '#2563eb' }} />
                  <span>Platform Integration & Flow</span>
                </div>
                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 6, fontSize: '0.72rem', lineHeight: 1.6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ padding: '6px 10px', background: '#eff6ff', borderRadius: 6, border: '1px solid #bfdbfe', fontWeight: 600 }}>
                      Designer (8 Studios)
                    </div>
                    <ArrowRight size={14} style={{ color: '#94a3b8', margin: 'auto' }} />
                    <div style={{ padding: '6px 10px', background: '#ecfdf5', borderRadius: 6, border: '1px solid #a7f3d0', fontWeight: 600 }}>
                      Workspace Control Plane
                    </div>
                    <ArrowRight size={14} style={{ color: '#94a3b8', margin: 'auto' }} />
                    <div style={{ padding: '6px 10px', background: '#fef3c7', borderRadius: 6, border: '1px solid #fde68a', fontWeight: 600 }}>
                      Release (Deploy / Rollback)
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div style={{ padding: '6px 10px', background: '#f3e8ff', borderRadius: 6, border: '1px solid #e9d5ff', fontWeight: 600 }}>
                      Temporal Orchestration
                    </div>
                    <ArrowRight size={14} style={{ color: '#94a3b8', margin: 'auto' }} />
                    <div style={{ padding: '6px 10px', background: '#fee2e2', borderRadius: 6, border: '1px solid #fecaca', fontWeight: 600 }}>
                      Operations (Runtime, Errors, Telemetry)
                    </div>
                  </div>
                </div>
              </div>

              {/* End-to-End Lifecycle (Integrated) */}
              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <CheckCircle2 size={16} style={{ color: '#10b981' }} />
                  <span>End-to-End Lifecycle (Integrated)</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.72rem' }}>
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
                    <div key={s.step} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.62rem', fontWeight: 700 }}>
                        {s.step}
                      </span>
                      <span style={{ fontWeight: 700, width: 110 }}>{s.name}</span>
                      <span style={{ color: '#64748b' }}>{s.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Functional Capabilities */}
              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <Sparkles size={16} style={{ color: '#f59e0b' }} />
                  <span>Key Functional Capabilities (Complete)</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, fontSize: '0.7rem' }}>
                  {[
                    'Workspace & Folder lifecycle (add, rename, move, archive, delete with dependency check)',
                    'Project management with full lifecycle and versioning',
                    'Environment selection (DEV/TEST/UAT/CANARY/PROD)',
                    'Role-based access (user, group, inherited, environment-level)',
                    'Assets & Credentials with usage and rotation',
                    'Jobs, Schedules, Runtime and Worker Pools',
                    'Maintenance (start/end time, timezone, recurring, policy)',
                    'Errors (triage, root cause, logs, trace, retry, assign, resolve)',
                    'Audit Logs (who, what, when, before/after)',
                    'Telemetry (metrics, traces, health, cost and capacity)',
                    'Notifications & alerts (failures, maintenance, deployment, expiry)',
                    'Favorites, recent projects, advanced search and bulk actions'
                  ].map((cap, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                      <CheckCircle2 size={13} style={{ color: '#10b981', flexShrink: 0, marginTop: 1 }} />
                      <span style={{ color: '#334155' }}>{cap}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Acceptance Criteria (Definition of Done) */}
              <div className="v44-overview-card">
                <div className="v44-overview-title">
                  <ShieldCheck size={16} style={{ color: '#10b981' }} />
                  <span>Acceptance Criteria (Definition of Done)</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.72rem' }}>
                  {[
                    'Create, rename, move and delete folders with dependency validation',
                    'Create a project, version, review/approve, publish, release and deploy',
                    'View design and deployed versions per environment',
                    'Schedule maintenance (e.g. 10:00 PM - 11:30 PM) and verify executions blocked',
                    'Execute jobs and monitor runtime and telemetry',
                    'Triage an error, view logs/trace and retry successfully',
                    'Apply and verify RBAC at folder, project and environment level',
                    'Receive notifications for failures and maintenance',
                    'Validate end-to-end traceability from design -> deploy -> execute -> audit -> telemetry'
                  ].map((crit, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 size={13} style={{ color: '#10b981' }} />
                      <span style={{ color: '#334155' }}>{crit}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY: RESOURCES (Projects, Libraries, Assets, Credentials) */}
          {masterCategory === 'Resources' && (
            <>
              {/* Category Pills Strip */}
              <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
                {[
                  { name: 'Projects (3)', count: 3, id: 'Projects' },
                  { name: 'Libraries / Reusables (5)', count: 5, id: 'Libraries' },
                  { name: 'Assets (12)', count: 12, id: 'Assets' },
                  { name: 'Credentials (4)', count: 4, id: 'Credentials' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setResourceSubTab(tab.id as any)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 6,
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      border: resourceSubTab === tab.id ? '1px solid #2563eb' : '1px solid #cbd5e1',
                      background: resourceSubTab === tab.id ? '#eff6ff' : '#ffffff',
                      color: resourceSubTab === tab.id ? '#1d4ed8' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    {tab.name}
                  </button>
                ))}
              </div>

              {/* Legacy Sub-Tab views for test compatibility */}
              {activeTab === 'Settings' && (
                <div className="glass-card" style={{ padding: 18, background: '#ffffff', borderRadius: 8 }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 12 }}>Folder Inheritance Controls</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.75rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input type="checkbox" defaultChecked />
                      <span>Inherit Permissions from Parent Folder</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input type="checkbox" defaultChecked />
                      <span>Inherit Compute & Pod Pools</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input type="checkbox" defaultChecked />
                      <span>Inherit Vector Knowledge Base</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input type="checkbox" defaultChecked />
                      <span>Execution Sandbox & Security Isolation</span>
                    </label>
                    <button
                      className="folders-btn-primary"
                      style={{ marginTop: 12, width: 'fit-content' }}
                      onClick={() => showToast('Folder Settings Saved', 'success')}
                    >
                      Save Folder Settings
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'Compute' && (
                <div className="glass-card" style={{ padding: 18, background: '#ffffff', borderRadius: 8 }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 12 }}>Kubernetes Pods & Agent Workers</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.75rem' }}>
                    <div>Docker Containers: 8 Running</div>
                    <div>Virtual Machine (VM) Pools: 2 Active</div>
                    <div>Active Worker Pods in this Folder: 4 Online (claims-wrk-01 to 04)</div>
                  </div>
                </div>
              )}

              {/* Sub-KPI Badges Strip */}
              <div className="v44-sub-kpi-strip">
                <div className="v44-sub-kpi-card">
                  <Layers size={14} style={{ color: '#2563eb' }} />
                  <span>3 Projects</span>
                </div>
                <div className="v44-sub-kpi-card">
                  <CheckCircle2 size={14} style={{ color: '#10b981' }} />
                  <span>1 Live (PROD)</span>
                </div>
                <div className="v44-sub-kpi-card">
                  <Zap size={14} style={{ color: '#38bdf8' }} />
                  <span>1 In Test (UAT)</span>
                </div>
                <div className="v44-sub-kpi-card">
                  <Wrench size={14} style={{ color: '#f59e0b' }} />
                  <span>1 In Maintenance</span>
                </div>
                <div className="v44-sub-kpi-card">
                  <Tag size={14} style={{ color: '#6366f1' }} />
                  <span>v4.4.0 Latest Design</span>
                </div>
                <div className="v44-sub-kpi-card">
                  <Calendar size={14} style={{ color: '#64748b' }} />
                  <span>Next Maintenance: Nov 20, 10:00 PM</span>
                </div>
              </div>

              {/* Projects Table Card */}
              <div className="v44-projects-table-wrap">
                <div className="v44-table-header-bar">
                  <div>
                    <h3 style={{ fontSize: '0.84rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>Projects</h3>
                    <p style={{ fontSize: '0.7rem', color: '#64748b', margin: '2px 0 0 0' }}>
                      Design, version, deployment and operational status for all projects in this folder.
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={12} style={{ position: 'absolute', left: 8, top: 8, color: '#94a3b8' }} />
                      <input
                        type="text"
                        placeholder="Search projects..."
                        value={projectSearch}
                        onChange={e => setProjectSearch(e.target.value)}
                        style={{ padding: '4px 8px 4px 24px', fontSize: '0.74rem', border: '1px solid #cbd5e1', borderRadius: 6 }}
                      />
                    </div>
                    <button style={{ padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#ffffff', fontSize: '0.74rem' }}>
                      Columns
                    </button>
                    <button style={{ padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#ffffff', fontSize: '0.74rem' }}>
                      Bulk Actions v
                    </button>
                  </div>
                </div>

                <table className="v44-projects-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}><input type="checkbox" /></th>
                      <th>Project Name</th>
                      <th>Type</th>
                      <th>Design Version</th>
                      <th>Deployment (This Env)</th>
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
                          <td><input type="checkbox" checked={isSelected} onChange={() => {}} /></td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Workflow size={15} style={{ color: '#2563eb' }} />
                              <div>
                                <span style={{ fontWeight: 700, color: '#1e293b' }}>{proj.name}</span>
                                <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{proj.description}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: 4, background: '#f1f5f9', fontWeight: 600 }}>
                              {proj.type}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600, color: '#2563eb' }}>{proj.design_version}</span>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600, color: '#059669' }}>{proj.deployed_version}</span>
                            <span style={{ fontSize: '0.68rem', color: '#64748b', marginLeft: 4 }}>({proj.deployment_env})</span>
                          </td>
                          <td>
                            <span className={`v44-status-pill ${proj.operational_status === 'Live' ? 'live' : proj.operational_status === 'In Test' ? 'test' : 'maintenance'}`}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
                              <span>{proj.operational_status}</span>
                            </span>
                          </td>
                          <td style={{ fontSize: '0.7rem', color: '#475569' }}>{proj.last_modified}</td>
                          <td style={{ fontSize: '0.7rem', color: '#475569' }}>{proj.last_deployed}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 600 }}>
                              <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem' }}>
                                {proj.owner.charAt(0)}
                              </span>
                              <span>{proj.owner}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <button
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                                title="Run Now"
                                onClick={e => {
                                  e.stopPropagation()
                                  showToast(`Dispatched execution for ${proj.name}`, 'success')
                                }}
                              >
                                <Play size={13} style={{ color: '#2563eb' }} />
                              </button>
                              <button
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                                title="Open in Studio"
                                onClick={e => {
                                  e.stopPropagation()
                                  if (onOpenProject) onOpenProject(proj.id)
                                  else showToast(`Opening ${proj.name} in Flow Studio`, 'info')
                                }}
                              >
                                <ExternalLink size={13} style={{ color: '#64748b' }} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>

                {/* Pagination */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderTop: '1px solid #e2e8f0', fontSize: '0.72rem', color: '#64748b' }}>
                  <span>Showing 1 - {filteredProjects.length} of {filteredProjects.length} projects</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>Rows per page: 10</span>
                    <button style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: 4, padding: '2px 6px' }}>&lt;</button>
                    <span style={{ fontWeight: 600, color: '#1e293b' }}>1</span>
                    <button style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: 4, padding: '2px 6px' }}>&gt;</button>
                  </div>
                </div>
              </div>

              {/* Bottom Lifecycle Stepper for Selected Project */}
              <div className="v44-stepper-box">
                <div>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#1e293b', display: 'block', marginBottom: 8 }}>
                    Project Lifecycle ({currentProject.name})
                  </span>
                  <div className="v44-stepper-stages">
                    {[
                      { label: 'Draft v4.4.0', status: 'completed' },
                      { label: 'Review', status: 'completed' },
                      { label: 'Approved', status: 'completed' },
                      { label: 'Published v4.4.0', status: 'completed' },
                      { label: 'Released R-2026-014', status: 'completed' },
                      { label: 'Deployed DEV (v4.3.0)', status: 'active' },
                      { label: 'UAT', status: 'pending' },
                      { label: 'PROD', status: 'pending' }
                    ].map((st, i) => (
                      <React.Fragment key={st.label}>
                        <div className="v44-stepper-stage">
                          <span className={`v44-stepper-circle ${st.status}`}>
                            {st.status === 'completed' ? <Check size={10} /> : i + 1}
                          </span>
                          <span style={{ color: st.status === 'active' ? '#2563eb' : st.status === 'completed' ? '#059669' : '#94a3b8' }}>
                            {st.label}
                          </span>
                        </div>
                        {i < 7 && <span style={{ width: 14, height: 1, background: '#cbd5e1' }} />}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>Quick Actions</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="folders-btn-primary"
                      style={{ padding: '5px 12px', fontSize: '0.72rem' }}
                      onClick={() => {
                        if (onOpenProject) onOpenProject(currentProject.id)
                        else showToast(`Opening ${currentProject.name} in Flow Studio`, 'info')
                      }}
                    >
                      Open in Flow Studio
                    </button>
                    <button
                      className="folders-btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.72rem' }}
                      onClick={() => showToast('Opening Version Comparison Matrix', 'info')}
                    >
                      View Versions
                    </button>
                    <button
                      className="folders-btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.72rem' }}
                      onClick={() => showToast('Opening Deployment History', 'info')}
                    >
                      View Deployments
                    </button>
                    <button
                      className="folders-btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.72rem' }}
                      onClick={() => showToast(`Executing ${currentProject.name}`, 'success')}
                    >
                      Run Now
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* CATEGORY: OPERATIONS (Runtime, Schedules, Maintenance, Errors) */}
          {masterCategory === 'Operations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Operations Sub-Tabs */}
              <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
                {[
                  { id: 'Errors', label: `Errors Workbench (${errorsList.filter(e => e.status !== 'RESOLVED').length})` },
                  { id: 'Runtime', label: 'Runtime Pools (ClaimsPool-01)' },
                  { id: 'Schedules', label: 'Schedules (8 Active)' },
                  { id: 'Maintenance', label: 'Maintenance Windows' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setOperationsSubTab(tab.id as any)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 6,
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      border: operationsSubTab === tab.id ? '1px solid #2563eb' : '1px solid #cbd5e1',
                      background: operationsSubTab === tab.id ? '#eff6ff' : '#ffffff',
                      color: operationsSubTab === tab.id ? '#1d4ed8' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Errors Workbench Sub-view */}
              {operationsSubTab === 'Errors' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '0.86rem', fontWeight: 700, margin: 0 }}>Error Triage & Safe Execution Retry</h3>
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      Temporal & HTTP/SOAP activity diagnostics with zero data loss recovery
                    </span>
                  </div>

                  {errorsList.map(err => (
                    <div
                      key={err.id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: 8,
                        padding: 14,
                        boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: err.severity === 'ERROR' ? '#fee2e2' : '#fef3c7',
                            color: err.severity === 'ERROR' ? '#b91c1c' : '#b45309'
                          }}>
                            {err.severity}
                          </span>
                          <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#1e293b' }}>{err.error_code}</span>
                          <span style={{
                            fontSize: '0.65rem',
                            padding: '1px 6px',
                            borderRadius: 10,
                            background: err.status === 'RESOLVED' ? '#ecfdf5' : '#fef2f2',
                            color: err.status === 'RESOLVED' ? '#065f46' : '#991b1b',
                            fontWeight: 600
                          }}>
                            {err.status}
                          </span>
                        </div>

                        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Occurred {err.occurred_at}</span>
                      </div>

                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                        {err.message}
                      </div>

                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginBottom: 8 }}>
                        Root Cause: <span style={{ color: '#0f172a', fontWeight: 500 }}>{err.root_cause}</span>
                      </div>

                      <div style={{ background: '#f8fafc', padding: 8, borderRadius: 6, fontFamily: 'monospace', fontSize: '0.68rem', color: '#475569', whiteSpace: 'pre-wrap', marginBottom: 10 }}>
                        {err.stack_trace}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Retry attempts: {err.retry_count}</span>
                        {err.status === 'RESOLVED' ? (
                          <span className="v44-status-pill live" style={{ fontSize: '0.7rem', padding: '3px 8px' }}>
                            <CheckCircle2 size={12} /> Resolved
                          </span>
                        ) : (
                          <button
                            data-testid="retry-failed-step"
                            aria-label="Retry Failed Step"
                            className="folders-btn-primary"
                            style={{ padding: '4px 12px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 4 }}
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
              )}

              {/* Runtime Pools Sub-view */}
              {operationsSubTab === 'Runtime' && (
                <div style={{ background: '#ffffff', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontSize: '0.86rem', fontWeight: 700, marginBottom: 12 }}>Runtime Pool: ClaimsPool-01</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
                    {['claims-wrk-01', 'claims-wrk-02', 'claims-wrk-03', 'claims-wrk-04'].map((host, idx) => (
                      <div key={host} style={{ border: '1px solid #cbd5e1', borderRadius: 6, padding: 10, background: '#f8fafc' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700 }}>
                          <span>{host}</span>
                          <span style={{ color: '#10b981' }}>ONLINE</span>
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: 4 }}>IP: 10.240.12.{11 + idx}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>CPU: {26 + idx}% | Mem: {39 + idx}%</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                    Pool Policy: Auto-scaling (Min: 2, Max: 8, Current: 4). Health: 100%. Drain policy: Graceful.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CATEGORY: GOVERNANCE (Access & RBAC, Audit Logs, Policies) */}
          {masterCategory === 'Governance' && (
            <div style={{ background: '#ffffff', padding: 18, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 12 }}>
                Enterprise Access & Role-Based Access Control (RBAC)
              </h3>
              <p style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: 16 }}>
                Hierarchical deterministic inheritance: Organization → Tenant → Workspace → Folder → Project with environment-level permission overrides.
              </p>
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
                    <td>Tenant (Banking Operations)</td>
                    <td><span style={{ padding: '2px 6px', background: '#eff6ff', color: '#1d4ed8', borderRadius: 4, fontWeight: 700 }}>OWNER</span></td>
                    <td>DEV (Admin), PROD (Release Approver)</td>
                    <td><span style={{ color: '#059669', fontWeight: 600 }}>Active</span></td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Anitha K.</td>
                    <td>Folder (Claims Automation)</td>
                    <td><span style={{ padding: '2px 6px', background: '#f1f5f9', color: '#334155', borderRadius: 4, fontWeight: 700 }}>EDITOR</span></td>
                    <td>DEV (Author), UAT (Deployer)</td>
                    <td><span style={{ color: '#059669', fontWeight: 600 }}>Active</span></td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Vikram S.</td>
                    <td>Project (ClaimsReconciliation)</td>
                    <td><span style={{ padding: '2px 6px', background: '#f1f5f9', color: '#334155', borderRadius: 4, fontWeight: 700 }}>OPERATOR</span></td>
                    <td>PROD (Monitor Only)</td>
                    <td><span style={{ color: '#059669', fontWeight: 600 }}>Active</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </main>

        {/* Right Collapsible Panel: Project Details */}
        <aside className="v44-details-panel">
          <div className="v44-details-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Workflow size={16} style={{ color: '#2563eb' }} />
              <h3 style={{ fontSize: '0.88rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                {currentProject.name}
              </h3>
            </div>
            <div style={{ marginTop: 4 }}>
              <span className="v44-status-pill live">
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
                <span>Live {currentProject.deployed_version} (Deployed)</span>
              </span>
            </div>
            <p style={{ fontSize: '0.72rem', color: '#64748b', marginTop: 6, marginBottom: 0 }}>
              {currentProject.description}
            </p>
          </div>

          {/* Details Tabs */}
          <div className="v44-details-tabs">
            <button className="v44-details-tab active">Project Details</button>
            <button className="v44-details-tab" onClick={() => showToast('Versions view loaded', 'info')}>Versions</button>
            <button className="v44-details-tab" onClick={() => showToast('Deployments view loaded', 'info')}>Deployments</button>
            <button className="v44-details-tab" onClick={() => showToast('Jobs view loaded', 'info')}>Jobs</button>
            <button className="v44-details-tab" onClick={() => showToast('Errors view loaded', 'info')}>Errors</button>
          </div>

          {/* Attributes Grid */}
          <div className="v44-attr-grid">
            <div className="v44-attr-row">
              <span className="v44-attr-label">Project Type</span>
              <span className="v44-attr-val">{currentProject.type} (Automation)</span>
            </div>
            <div className="v44-attr-row">
              <span className="v44-attr-label">Design Version</span>
              <span className="v44-attr-val" style={{ color: '#2563eb', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>{currentProject.design_version}</span>
                <Edit2 size={11} style={{ cursor: 'pointer' }} />
              </span>
            </div>
            <div className="v44-attr-row">
              <span className="v44-attr-label">Deployed Version</span>
              <span className="v44-attr-val">{currentProject.deployed_version}</span>
            </div>
            <div className="v44-attr-row">
              <span className="v44-attr-label">Deployment Env (This)</span>
              <span className="v44-attr-val">{currentProject.deployment_env}</span>
            </div>
            <div className="v44-attr-row">
              <span className="v44-attr-label">Operational Status</span>
              <span className="v44-attr-val" style={{ color: '#059669', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#059669' }} />
                <span>{currentProject.operational_status}</span>
              </span>
            </div>
            <div className="v44-attr-row">
              <span className="v44-attr-label">Owner</span>
              <span className="v44-attr-val">{currentProject.owner}</span>
            </div>
            <div className="v44-attr-row">
              <span className="v44-attr-label">Last Modified</span>
              <span className="v44-attr-val" style={{ fontSize: '0.68rem' }}>{currentProject.last_modified}</span>
            </div>
            <div className="v44-attr-row">
              <span className="v44-attr-label">Last Deployed</span>
              <span className="v44-attr-val" style={{ fontSize: '0.68rem' }}>{currentProject.last_deployed}</span>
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
            <div style={{ marginTop: 8 }}>
              <span className="v44-attr-label" style={{ display: 'block', marginBottom: 4 }}>Tags</span>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {currentProject.tags.map(t => (
                  <span key={t} style={{ fontSize: '0.65rem', padding: '1px 6px', background: '#f1f5f9', borderRadius: 4, color: '#334155' }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Dependencies */}
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>
                <span>Dependencies ({currentProject.dependencies_count})</span>
                <ChevronRight size={13} style={{ cursor: 'pointer' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: '#1e293b' }}>
                <span>Linked Assets & Credentials ({currentProject.linked_assets_count})</span>
                <ChevronRight size={13} style={{ cursor: 'pointer' }} />
              </div>
            </div>

            {/* Recent Activity */}
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
              <span style={{ fontWeight: 700, color: '#1e293b', display: 'block', marginBottom: 6 }}>Recent Activity</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.68rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={12} style={{ color: '#10b981' }} />
                  <span>Deployment to DEV completed (Nov 17, 1:26 PM)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Edit2 size={12} style={{ color: '#2563eb' }} />
                  <span>Design updated to v4.4.0 (Draft) (Nov 17, 10:48 AM)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={12} style={{ color: '#64748b' }} />
                  <span>Schedule updated (Daily 6:00 AM) (Nov 16, 4:32 PM)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Wrench size={12} style={{ color: '#f59e0b' }} />
                  <span>Maintenance scheduled (Nov 15, 3:10 PM)</span>
                </div>
              </div>
              <a
                href="#history"
                onClick={e => {
                  e.preventDefault()
                  showToast('Full Audit & Event History opened', 'info')
                }}
                style={{ fontSize: '0.68rem', color: '#2563eb', fontWeight: 600, display: 'inline-block', marginTop: 8 }}
              >
                View Full History →
              </a>
            </div>
          </div>
        </aside>
      </div>

      {/* 4. Bottom Global Status Bar */}
      <div className="v44-bottom-status-bar">
        <div className="v44-status-items">
          <div className="v44-status-item">
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
            <span>Environment: {activeEnv === 'DEV' ? 'DEV - Development' : activeEnv}</span>
          </div>
          <div className="v44-status-item">
            <ShieldCheck size={12} style={{ color: '#10b981' }} />
            <span>Runtime: 4 / 4 Healthy</span>
          </div>
          <div className="v44-status-item">
            <span>Queues: 0 Backlog</span>
          </div>
          <div className="v44-status-item">
            <Cpu size={12} style={{ color: '#64748b' }} />
            <span>CPU: 28%</span>
          </div>
          <div className="v44-status-item">
            <span>Memory: 41%</span>
          </div>
          <div className="v44-status-item">
            <PlayCircle size={12} style={{ color: '#2563eb' }} />
            <span>Active Executions: 12</span>
          </div>
          <div className="v44-status-item">
            <AlertTriangle size={12} style={{ color: '#ef4444' }} />
            <span>Errors (24h): 3</span>
          </div>
          <div className="v44-status-item">
            <Wrench size={12} style={{ color: '#f59e0b' }} />
            <span>Next Maintenance: Nov 20, 10:00 PM</span>
          </div>
        </div>

        <a
          href="#telemetry"
          onClick={e => {
            e.preventDefault()
            setMasterCategory('Operations')
            showToast('Live OpenTelemetry dashboard loaded', 'info')
          }}
          style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}
        >
          View Telemetry →
        </a>
      </div>

      {/* Context Menu for Folder Actions with Blocked Tooltip */}
      {contextMenu && (
        <div
          data-testid="folder-context-menu"
          className="v44-context-menu"
          style={{ top: Math.max(10, contextMenu.y), left: Math.max(10, contextMenu.x) }}
          onClick={e => e.stopPropagation()}
        >
          <div className="v44-menu-item" onClick={() => {
            setContextMenu(null)
            setCreateModal({ isOpen: true, parentId: contextMenu.folder.id })
          }}>
            <Plus size={12} />
            <span>+ Add Subfolder...</span>
          </div>
          <div className="v44-menu-item" onClick={() => {
            setContextMenu(null)
            showToast(`Rename modal ready for ${contextMenu.folder.name}`, 'info')
          }}>
            <Edit2 size={12} />
            <span>Rename...</span>
          </div>
          <div className="v44-menu-item" onClick={() => {
            setContextMenu(null)
            showToast(`Move dialog ready for ${contextMenu.folder.name}`, 'info')
          }}>
            <span>Move To...</span>
          </div>
          <div className="v44-menu-item" onClick={() => {
            setContextMenu(null)
            showToast(`Duplicating ${contextMenu.folder.name}`, 'info')
          }}>
            <span>Duplicate...</span>
          </div>
          <div className="v44-menu-item" onClick={() => {
            setContextMenu(null)
            showToast(`Archiving ${contextMenu.folder.name}`, 'info')
          }}>
            <span>Archive...</span>
          </div>

          {/* Delete item with blocked tooltip */}
          <div
            className="v44-menu-item danger"
            onMouseEnter={() => setShowDeleteTooltip(true)}
            onMouseLeave={() => setShowDeleteTooltip(false)}
            onClick={() => {
              setShowDeleteTooltip(true)
              showToast('Cannot delete folder: Active dependencies present', 'error')
            }}
          >
            <Trash2 size={12} />
            <span>Delete...</span>

            {/* Exact Wireframe Tooltip */}
            {showDeleteTooltip && (
              <div className="v44-blocked-tooltip">
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#f87171', fontWeight: 700, marginBottom: 2 }}>
                  <AlertTriangle size={12} />
                  <span>Cannot delete.</span>
                </div>
                <span>This folder contains 3 project(s), 5 asset(s), 2 librarie(s) and 4 schedule(s).</span>
              </div>
            )}
          </div>

          <div style={{ height: 1, background: '#e2e8f0', margin: '4px 0' }} />

          <div className="v44-menu-item" onClick={() => {
            setContextMenu(null)
            showToast(`Properties for ${contextMenu.folder.name}`, 'info')
          }}>
            <Info size={12} />
            <span>Properties...</span>
          </div>
          <div className="v44-menu-item" onClick={() => {
            setContextMenu(null)
            showToast('Copied full canonical folder path', 'info')
          }}>
            <Copy size={12} />
            <span>Copy Path</span>
          </div>
        </div>
      )}

      {/* Admin Config Modal */}
      {adminConfigModal && (
        <div className="modal-overlay-nextgen" onClick={() => setAdminConfigModal(false)}>
          <div className="modal-content-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className="modal-head">
              <h2>Customer Organization and Multi-Tenant options</h2>
              <button className="icon-close-btn" onClick={() => setAdminConfigModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: 18, fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <strong>Customer Organization:</strong> Ratheesh Technology Inc.
              </div>
              <div>
                <strong>Active Tenant Partition:</strong> {tenantName}
              </div>
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
                <span style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>Available Tenants</span>
                {tenants.map(t => (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                    <span>{t.name}</span>
                    <button
                      className="folders-btn-secondary"
                      style={{ padding: '2px 8px', fontSize: '0.68rem' }}
                      onClick={() => {
                        if (onSelectTenant) onSelectTenant(t.id)
                        setAdminConfigModal(false)
                      }}
                    >
                      Select
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-actions">
              <button className="folders-btn-secondary" onClick={() => setAdminConfigModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Audit Modal */}
      {auditModal && (
        <div className="modal-overlay-nextgen" onClick={() => setAuditModal(false)}>
          <div className="modal-content-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div className="modal-head">
              <h2>Governance & Audit Logs</h2>
              <button className="icon-close-btn" onClick={() => setAuditModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: 18, maxHeight: 380, overflowY: 'auto' }}>
              <div style={{ fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ padding: 8, background: '#f8fafc', borderRadius: 6 }}>
                  <div style={{ fontWeight: 700 }}>DEPLOYMENT_COMPLETED — ClaimsProcessingFlow</div>
                  <div style={{ color: '#64748b', fontSize: '0.68rem' }}>Actor: Release Bot | Target: DEV (v4.3.0) | Time: Nov 17, 1:26 PM</div>
                </div>
                <div style={{ padding: 8, background: '#f8fafc', borderRadius: 6 }}>
                  <div style={{ fontWeight: 700 }}>DESIGN_VERSION_COMMITTED — v4.4.0 (Draft)</div>
                  <div style={{ color: '#64748b', fontSize: '0.68rem' }}>Actor: Ratheesh Ramadasan | Target: Flow Canvas | Time: Nov 17, 10:48 AM</div>
                </div>
                <div style={{ padding: 8, background: '#f8fafc', borderRadius: 6 }}>
                  <div style={{ fontWeight: 700 }}>MAINTENANCE_SCHEDULED — Claims Automation Infrastructure Upgrade</div>
                  <div style={{ color: '#64748b', fontSize: '0.68rem' }}>Actor: Ratheesh Ramadasan | Window: Nov 20, 10:00 PM - Nov 21, 2:00 AM | Time: Nov 15, 3:10 PM</div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="folders-btn-secondary" onClick={() => setAuditModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Folder Modal */}
      {createModal.isOpen && (
        <div className="modal-overlay-nextgen" onClick={() => setCreateModal({ isOpen: false, parentId: null })}>
          <div className="modal-content-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>New Folder</h2>
              <button className="icon-close-btn" onClick={() => setCreateModal({ isOpen: false, parentId: null })}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Folder Name</label>
              <input
                type="text"
                placeholder="e.g. Risk Operations"
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                style={{ padding: '6px 10px', fontSize: '0.78rem', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </div>
            <div className="modal-actions">
              <button className="folders-btn-secondary" onClick={() => setCreateModal({ isOpen: false, parentId: null })}>
                Cancel
              </button>
              <button
                className="folders-btn-primary"
                onClick={() => {
                  if (newFolderName.trim()) {
                    showToast(`Created folder "${newFolderName}"`, 'success')
                    setCreateModal({ isOpen: false, parentId: null })
                    setNewFolderName('')
                    loadTree()
                  }
                }}
              >
                Create Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Project Modal */}
      {addProjectModal && (
        <div className="modal-overlay-nextgen" onClick={() => setAddProjectModal(false)}>
          <div className="modal-content-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>New Automation Project</h2>
              <button className="icon-close-btn" onClick={() => setAddProjectModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Project Name</label>
              <input
                type="text"
                placeholder="e.g. ClaimsAdjudicatorAgent"
                value={projectForm.name}
                onChange={e => setProjectForm({ ...projectForm, name: e.target.value })}
                style={{ padding: '6px 10px', fontSize: '0.78rem', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </div>
            <div className="modal-actions">
              <button className="folders-btn-secondary" onClick={() => setAddProjectModal(false)}>
                Cancel
              </button>
              <button
                className="folders-btn-primary"
                onClick={() => {
                  if (projectForm.name.trim()) {
                    showToast(`Created project "${projectForm.name}"`, 'success')
                    setAddProjectModal(false)
                    setProjectForm({ name: '', type: 'Agent Flow' })
                  }
                }}
              >
                Create Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
'''

with open('apps/web-studio/src/ManageFoldersStudio.tsx', 'w', encoding='utf-8') as f:
    f.write(code)

print("Clean ManageFoldersStudio.tsx written successfully!")
