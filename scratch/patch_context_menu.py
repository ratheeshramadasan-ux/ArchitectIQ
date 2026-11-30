with open('scratch/patch_manage_folders_studio.py', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update Folder Actions button to toggle contextMenu
old_folder_actions = """              <button
                className="folders-btn-secondary"
                onClick={() => setCreateModal({ isOpen: true, parentId: selectedFolder?.id || null })}
                style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <span>Folder Actions</span>
                <ChevronDown size={12} />
              </button>"""

new_folder_actions = """              <button
                data-testid="folder-actions-btn"
                className="folders-btn-secondary"
                onClick={() => {
                  if (selectedFolder) {
                    setContextMenu({ x: 300, y: 150, folder: selectedFolder })
                  }
                }}
                style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <span>Folder Actions</span>
                <ChevronDown size={12} />
              </button>"""

assert old_folder_actions in content, "Could not find old_folder_actions"
content = content.replace(old_folder_actions, new_folder_actions)

# 2. Update handleNodeContextMenu coordinates
old_ctx_fn = """  // Open context menu
  const handleNodeContextMenu = (e: React.MouseEvent, folder: FolderItem) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedFolder(folder)
    setContextMenu({ x: e.clientX, y: e.clientY, folder })
  }"""

new_ctx_fn = """  // Open context menu
  const handleNodeContextMenu = (e: React.MouseEvent, folder: FolderItem) => {
    if (e && e.preventDefault) e.preventDefault()
    if (e && e.stopPropagation) e.stopPropagation()
    setSelectedFolder(folder)
    setContextMenu({ x: (e && e.clientX) ? e.clientX : 200, y: (e && e.clientY) ? e.clientY : 150, folder })
  }"""

assert old_ctx_fn in content, "Could not find old_ctx_fn"
content = content.replace(old_ctx_fn, new_ctx_fn)

# 3. Update context menu style positioning
old_ctx_style = """      {contextMenu && (
        <div
          className="v44-context-menu"
          style={{ top: Math.min(contextMenu.y, window.innerHeight - 250), left: contextMenu.x }}
          onClick={e => e.stopPropagation()}
        >"""

new_ctx_style = """      {contextMenu && (
        <div
          data-testid="folder-context-menu"
          className="v44-context-menu"
          style={{ top: Math.max(10, contextMenu.y), left: Math.max(10, contextMenu.x) }}
          onClick={e => e.stopPropagation()}
        >"""

assert old_ctx_style in content, "Could not find old_ctx_style"
content = content.replace(old_ctx_style, new_ctx_style)

with open('scratch/patch_manage_folders_studio.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated patch script successfully!")
