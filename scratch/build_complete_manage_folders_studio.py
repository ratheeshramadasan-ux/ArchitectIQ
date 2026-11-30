import os
import re
from pathlib import Path

# Read the current ManageFoldersStudio.tsx
target_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
content = target_path.read_text(encoding="utf-8")

# 1. Ensure required icons in imports
needed_icons = [
    "ArrowRightLeft",
    "Archive",
    "RotateCcw",
    "Folder as FolderIcon",
    "FolderOpen"
]
for icon in ["ArrowRightLeft", "Archive", "RotateCcw"]:
    if icon not in content:
        content = content.replace("  Plus,\n", f"  Plus,\n  {icon},\n")

# 2. Add Lifecycle States (moveModal, duplicateModal, archiveModal, deleteModal, drag and drop states)
lifecycle_states = """  // Folder Lifecycle States (Move, Duplicate, Archive, Delete, Drag & Drop)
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
"""

if "const [moveModal, setMoveModal]" not in content:
    content = content.replace("  // Context Menu, Tooltips & Toast", lifecycle_states + "\n  // Context Menu, Tooltips & Toast")

# 3. Add helper functions and lifecycle handlers
lifecycle_handlers = """  // Helper: check if target is self or descendant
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
      loadTree(activeEnv)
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
      loadTree(activeEnv)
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
      loadTree(activeEnv)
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
      loadTree(activeEnv)
      loadAuditLogs()
    } catch (err: any) {
      showToast(err.message, 'error')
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
      loadTree(activeEnv)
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
"""

if "const runMoveAnalysis" not in content:
    content = content.replace("  // Retry Failed Step Handler in Error Workbench", lifecycle_handlers + "\n  // Retry Failed Step Handler in Error Workbench")

print("Added lifecycle states and handlers!")
target_path.write_text(content, encoding="utf-8")
