import re
from pathlib import Path

target_path = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
content = target_path.read_text(encoding="utf-8")

# 1. Update Projects panel empty states & New Project button logic
old_projects_block = """                  <div className="v44-table-header-controls">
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
                    <button
                      className="v44-btn-secondary"
                      onClick={() => setAddProjectModal(true)}
                    >
                      + New Project
                    </button>
                  </div>
                </div>

                {/* Empty State when no deployments or projects in environment */}
                {projectsList.length === 0 ? (
                  <div className="v44-empty-state-card">
                    <Workflow size={32} className="v44-empty-icon" />
                    <h4>No Projects in this Folder</h4>
                    <p>Create a workflow or agent project from scratch to get started.</p>
                    <button className="v44-btn-primary" onClick={() => setAddProjectModal(true)}>
                      <Plus size={13} />
                      <span>Create Project</span>
                    </button>
                  </div>"""

new_projects_block = """                  <div className="v44-table-header-controls">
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
                  </div>"""

if old_projects_block in content:
    content = content.replace(old_projects_block, new_projects_block)
    print("Updated Projects panel button rules successfully!")
else:
    print("Could not find exact old_projects_block, trying pattern...")

# 2. Add Lifecycle Modals before the closing `</div>\n  )\n}`
lifecycle_modals_jsx = """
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
"""

end_marker = "    </div>\n  )\n}"
if end_marker in content and "data-testid=\"move-folder-modal\"" not in content:
    idx = content.rfind(end_marker)
    content = content[:idx] + lifecycle_modals_jsx + content[idx:]
    print("Inserted 4 lifecycle modals successfully!")
else:
    print("Could not insert lifecycle modals or already inserted.")

target_path.write_text(content, encoding="utf-8")
