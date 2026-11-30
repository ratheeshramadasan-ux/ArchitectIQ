import re
from pathlib import Path

target_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
content = target_path.read_text(encoding="utf-8")

# 1. Update tree stats calculations
old_tree_stats = "  // Folder Tree State"
new_tree_stats = """  // Folder Tree Stats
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

  // Folder Tree State"""
if "const rootFoldersCount" not in content:
    content = content.replace(old_tree_stats, new_tree_stats)

# 2. Update renderTreeNode
old_render_node = """  const renderTreeNode = (node: FolderItem, depth = 0) => {
    const isExpanded = !!expandedNodes[node.id]
    const isSelected = selectedFolder?.id === node.id
    const hasChildren = node.children && node.children.length > 0

    return (
      <div key={node.id} style={{ paddingLeft: depth > 0 ? 14 : 0 }}>
        <div
          className={`v44-tree-node ${isSelected ? 'selected' : ''}`}
          onClick={() => setSelectedFolder(node)}
          onContextMenu={e => handleNodeContextMenu(e, node)}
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
            {node.status && <span className="v44-tree-status-pill">{node.status}</span>}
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
  }"""

new_render_node = """  const renderTreeNode = (node: FolderItem, depth = 0) => {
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
              title="Folder Actions"
            />
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div>{node.children!.map(child => renderTreeNode(child, depth + 1))}</div>
        )}
      </div>
    )
  }"""

if old_render_node in content:
    content = content.replace(old_render_node, new_render_node)
    print("Replaced renderTreeNode successfully!")
else:
    print("Could not find exact old_render_node!")

# 3. Update Folder Sidebar Header and Tree Scroll with Root Drop Zone
old_sidebar_section = """          <div className="v44-folder-sidebar-header">
            <span className="v44-sidebar-title">Folder Explorer</span>
            <div className="v44-sidebar-actions">
              <button
                className="v44-icon-btn"
                onClick={() => setCreateFolderModal({ isOpen: true, parentId: null })}
                title="Add Root Folder"
              >
                <Plus size={14} />
              </button>
              <button className="v44-icon-btn" onClick={loadTree} title="Refresh Tree">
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
          </div>"""

new_sidebar_section = """          <div className="v44-folder-sidebar-header">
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
              <button className="v44-icon-btn" onClick={() => loadTree(activeEnv)} title="Refresh Tree" data-testid="refresh-tree-btn">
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
          </div>"""

if old_sidebar_section in content:
    content = content.replace(old_sidebar_section, new_sidebar_section)
    print("Replaced sidebar section successfully!")
else:
    print("Could not find exact old_sidebar_section!")

# 4. Update Folder Summary Card
old_summary_card = """          {/* Folder Summary Card */}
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
          </div>"""

new_summary_card = """          {/* Folder Summary Card */}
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
          )}"""

if old_summary_card in content:
    content = content.replace(old_summary_card, new_summary_card)
    print("Replaced summary card successfully!")
else:
    print("Could not find exact old_summary_card!")

# 5. Update Active Folder Header (removing Operational and CANONICAL FOLDER badges, removing Folder Actions button)
old_folder_header = """          {/* Active Folder Header */}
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
                  <Copy
                    size={12}
                    className="v44-copy-icon"
                    onClick={() => showToast('Path copied to clipboard', 'info')}
                    title="Copy path"
                  />
                </div>
              </div>
            </div>

            <div className="v44-folder-header-buttons">
              <button className="v44-btn-primary" onClick={() => setAddProjectModal(true)}>
                <Plus size={13} />
                <span>+ New Project</span>
              </button>

              <button
                data-testid="folder-actions-btn"
                className="v44-btn-secondary"
                onClick={e => {
                  e.stopPropagation()
                  if (selectedFolder) {
                    setContextMenu({ x: 300, y: 150, folder: selectedFolder })
                  }
                }}
              >
                <span>Folder Actions</span>
                <ChevronDown size={12} />
              </button>
            </div>
          </div>"""

new_folder_header = """          {/* Active Folder Header */}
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
                      title="Copy path"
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
          )}"""

if old_folder_header in content:
    content = content.replace(old_folder_header, new_folder_header)
    print("Replaced folder header successfully!")
else:
    print("Could not find exact old_folder_header!")

# 6. Update Context Menu items for lifecycle actions
old_context_menu_items = """          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              showToast(`Move dialog ready for ${contextMenu.folder.name}`, 'info')
            }}
          >
            <span>Move To...</span>
          </div>

          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              showToast(`Duplicating ${contextMenu.folder.name}`, 'info')
            }}
          >
            <span>Duplicate...</span>
          </div>

          <div
            className="v44-menu-item"
            onClick={() => {
              setContextMenu(null)
              showToast(`Archiving ${contextMenu.folder.name}`, 'info')
            }}
          >
            <span>Archive...</span>
          </div>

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
          </div>"""

new_context_menu_items = """          <div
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
              handleOpenDeleteModal(target)
            }}
          >
            <Trash2 size={12} />
            <span>Delete...</span>
          </div>"""

if old_context_menu_items in content:
    content = content.replace(old_context_menu_items, new_context_menu_items)
    print("Replaced context menu items successfully!")
else:
    print("Could not find exact old_context_menu_items!")

target_path.write_text(content, encoding="utf-8")
