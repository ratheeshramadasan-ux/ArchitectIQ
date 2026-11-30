import re

src_file = "apps/web-studio/src/ManageFoldersStudio.tsx"
with open(src_file, "r", encoding="utf-8") as f:
    code = f.read()

# 1. Ensure lucide-react has Users, Sliders
if "Users," not in code:
    code = code.replace("  Database\n} from 'lucide-react'", "  Database,\n  Users,\n  Sliders\n} from 'lucide-react'")

# 2. Add CRUD handlers after handleDeployRelease
crud_handlers = '''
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
    setScheduleForm({
      name: '',
      project_id: currentProject?.id || projectsList[0]?.id || '',
      cron_expression: '0 0 * * *',
      timezone: 'America/Denver',
      is_enabled: true
    })
    setScheduleModal({ isOpen: true, schedule: null })
  }

  const handleOpenEditSchedule = (sched: any) => {
    setScheduleForm({
      name: sched.name,
      project_id: sched.project_id,
      cron_expression: sched.cron_expression,
      timezone: sched.timezone || 'America/Denver',
      is_enabled: sched.is_enabled
    })
    setScheduleModal({ isOpen: true, schedule: sched })
  }

  const handleSaveSchedule = async () => {
    if (!scheduleForm.name.trim()) return
    const projId = scheduleForm.project_id || currentProject?.id || projectsList[0]?.id
    if (!projId) {
      showToast('Please select a project for the schedule', 'error')
      return
    }
    try {
      if (scheduleModal.schedule?.id) {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/schedules/${scheduleModal.schedule.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: scheduleForm.name.trim(),
            cron_expression: scheduleForm.cron_expression,
            timezone: scheduleForm.timezone,
            is_enabled: scheduleForm.is_enabled
          })
        })
        showToast(`Updated schedule "${scheduleForm.name}"`, 'success')
      } else {
        await fetch(`/api/v1/tenants/${tenant}/control-plane/schedules`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: scheduleForm.name.trim(),
            project_id: projId,
            cron_expression: scheduleForm.cron_expression,
            timezone: scheduleForm.timezone,
            is_enabled: scheduleForm.is_enabled,
            folder_id: selectedFolder?.id
          })
        })
        showToast(`Created schedule "${scheduleForm.name}"`, 'success')
      }
      setScheduleModal({ isOpen: false, schedule: null })
      if (selectedFolder) {
        loadSchedules(selectedFolder.id)
        loadKpisAndSummary(selectedFolder.id, activeEnv)
      } else {
        loadSchedules()
      }
      loadAuditLogs()
    } catch {
      showToast('Error saving schedule', 'error')
    }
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
'''

target_str = "setDeployModal({ isOpen: false, project: null })\n    }\n  }"
if target_str in code:
    idx = code.find(target_str) + len(target_str)
    code = code[:idx] + "\n" + crud_handlers + code[idx:]
    print("Successfully inserted CRUD handlers!")
else:
    print("Target string still not found!")

with open(src_file, "w", encoding="utf-8") as f:
    f.write(code)
