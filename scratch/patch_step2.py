import re
from pathlib import Path

tsx_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
css_path = Path("apps/web-studio/src/ManageFoldersStudio.css")

tsx = tsx_path.read_text(encoding="utf-8")
css = css_path.read_text(encoding="utf-8")

# Verify lucide imports
required_icons = ["Settings", "Activity", "FileText", "GitFork", "DollarSign", "SlidersHorizontal", "Shield", "Undo2", "Terminal", "Gauge"]
for icon in required_icons:
    if icon not in tsx:
        tsx = tsx.replace("  FolderTree,", f"  FolderTree,\n  {icon},")

# State additions for Observability & Folder Settings
state_marker = "  // Folder Tree State"
new_states = """  // Operations & Observability State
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
    formData: null
  })

  // Folder Tree State"""

if "const [folderSettingsModal, setFolderSettingsModal]" not in tsx:
    tsx = tsx.replace(state_marker, new_states)

# Loaders for Observability & Folder Settings
loader_marker = "  // Retry Failed Step Handler in Error Workbench"
new_loaders = """  // Load Observability Metrics & Health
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
      const [rawRes, effRes, impRes] = await Promise.all([
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/settings`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/settings/effective?environment_name=${activeEnv}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/v1/tenants/${tenant}/control-plane/folders/${folder.id}/impact`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      const raw = rawRes.ok ? await rawRes.json() : null
      const eff = effRes.ok ? await effRes.json() : null
      const imp = impRes.ok ? await impRes.json() : null

      setFolderSettingsModal(prev => ({
        ...prev,
        loading: false,
        rawSettings: raw,
        effectiveSettings: eff,
        impactData: imp,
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

      loadTree(activeEnv)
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

  // Retry Failed Step Handler in Error Workbench"""

if "handleOpenFolderSettings" not in tsx:
    tsx = tsx.replace(loader_marker, new_loaders)

tsx_path.write_text(tsx, encoding="utf-8")
print("Added loaders and handlers to ManageFoldersStudio.tsx")
