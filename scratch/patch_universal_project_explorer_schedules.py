with open('apps/web-studio/src/components/designer-framework/UniversalProjectExplorer.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Add import
if 'AssistedScheduleBuilderModal' not in text:
    text = "import { AssistedScheduleBuilderModal } from '../scheduling/AssistedScheduleBuilderModal'\n" + text
    print("Added AssistedScheduleBuilderModal import to UniversalProjectExplorer!")

# Check lucide icons
for icon in ['Clock', 'Zap', 'Activity']:
    if icon not in text:
        text = text.replace('import {', f'import {{\n  {icon},')
        print(f"Added {icon} to lucide imports!")

# 2. Add state
old_state_marker = 'const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)'
new_state = '''const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [scheduleBuilderModal, setScheduleBuilderModal] = useState<{ isOpen: boolean; projectId?: string; folderId?: string } | null>(null)'''

if old_state_marker in text and 'scheduleBuilderModal' not in text:
    text = text.replace(old_state_marker, new_state)
    print("Added scheduleBuilderModal state!")

# 3. Replace Project Children with full enterprise sub-navigation
old_proj_children = '''        {/* Workflows inside Project — ONLY VISIBLE ONCE OPENED */}
        {isExpanded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, marginTop: 1 }}>
            {projectFlows.length === 0 ? (
              <div
                style={{
                  padding: '5px 8px',
                  paddingLeft: `${24 + indentLevel * 14}px`,
                  fontSize: '0.62rem',
                  color: 'var(--muted-foreground)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span>No flows in this project.</span>
                <button
                  type="button"
                  onClick={() => {
                    setCreateTargetProjectId(p.id)
                    setCreateStudio('flow')
                    setIsCreateModalOpen(true)
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px dashed var(--accent, #BA9731)',
                    color: 'var(--accent, #BA9731)',
                    padding: '1px 6px',
                    borderRadius: 3,
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  + Add Flow
                </button>
              </div>
            ) : (
              projectFlows.map((art) => renderArtifactRow(art, indentLevel + 1))
            )}
          </div>
        )}'''

new_proj_children = '''        {/* Enterprise Project Hierarchy: Flows, Agents, Triggers, Schedules, Jobs, Execution History, Maintenance */}
        {isExpanded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2, paddingLeft: `${14 + indentLevel * 14}px` }}>
            {/* 1. Flows Section */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <div
                onClick={() => toggleNode(`sub-flows-${p.id}`)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 6px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: '0.66rem',
                  fontWeight: 600,
                  color: 'var(--foreground)',
                }}
              >
                <span>{expandedNodes[`sub-flows-${p.id}`] ? <ChevronDown size={11} /> : <ChevronRight size={11} />}</span>
                <Workflow size={12} color="var(--accent, #BA9731)" />
                <span style={{ flex: 1 }}>Flows</span>
                <span style={{ fontSize: '0.58rem', opacity: 0.7 }}>{projectFlows.length}</span>
              </div>
              {expandedNodes[`sub-flows-${p.id}`] !== false && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 1, paddingLeft: 12 }}>
                  {projectFlows.length === 0 ? (
                    <div style={{ padding: '3px 6px', fontSize: '0.6rem', color: 'var(--muted-foreground)' }}>No flows in project</div>
                  ) : (
                    projectFlows.map((art) => renderArtifactRow(art, indentLevel + 2))
                  )}
                </div>
              )}
            </div>

            {/* 2. Agents */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 6px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: '0.66rem',
                color: 'var(--muted-foreground)',
              }}
            >
              <ChevronRight size={11} style={{ opacity: 0.5 }} />
              <Bot size={12} />
              <span style={{ flex: 1 }}>Agents</span>
              <span style={{ fontSize: '0.58rem', opacity: 0.6 }}>0</span>
            </div>

            {/* 3. Triggers */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 6px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: '0.66rem',
                color: 'var(--foreground)',
              }}
              data-testid={`project-triggers-node-${p.id}`}
            >
              <ChevronRight size={11} style={{ opacity: 0.5 }} />
              <Zap size={12} color="#f59e0b" />
              <span style={{ flex: 1 }}>Triggers</span>
              <span style={{ fontSize: '0.58rem', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', padding: '1px 5px', borderRadius: 8, fontWeight: 700 }}>
                1
              </span>
            </div>

            {/* 4. Schedules (Assisted Schedule Builder modal trigger) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 6px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: '0.66rem',
                color: 'var(--foreground)',
              }}
              onClick={() => setScheduleBuilderModal({ isOpen: true, projectId: p.id, folderId: _folderId })}
              data-testid={`project-schedules-node-${p.id}`}
              title="Click to open Assisted Schedule Builder"
            >
              <Clock size={12} color="#10b981" />
              <span style={{ flex: 1, fontWeight: 600 }}>Schedules</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setScheduleBuilderModal({ isOpen: true, projectId: p.id, folderId: _folderId })
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '1px 3px',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'var(--accent, #BA9731)',
                }}
                title="Create Schedule"
              >
                <Plus size={11} />
              </button>
              <span style={{ fontSize: '0.58rem', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '1px 5px', borderRadius: 8, fontWeight: 700 }}>
                1
              </span>
            </div>

            {/* 5. Jobs */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 6px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: '0.66rem',
                color: 'var(--muted-foreground)',
              }}
            >
              <Layers size={12} />
              <span style={{ flex: 1 }}>Jobs</span>
              <span style={{ fontSize: '0.58rem', opacity: 0.6 }}>0</span>
            </div>

            {/* 6. Execution History */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 6px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: '0.66rem',
                color: 'var(--muted-foreground)',
              }}
            >
              <Activity size={12} />
              <span style={{ flex: 1 }}>Execution History</span>
            </div>

            {/* 7. Maintenance */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 6px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: '0.66rem',
                color: 'var(--muted-foreground)',
              }}
            >
              <Wrench size={12} />
              <span style={{ flex: 1 }}>Maintenance</span>
            </div>
          </div>
        )}'''

if old_proj_children in text:
    text = text.replace(old_proj_children, new_proj_children)
    print("Replaced project hierarchy with enterprise sub-navigation!")
else:
    print("old_proj_children not found!")

# 4. Add modal JSX before closing </div>
modal_jsx = '''      {/* Assisted Schedule Builder Modal */}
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
}'''

last_closing = '    </div>\n  )\n}'
if last_closing in text and '{scheduleBuilderModal?.isOpen && (' not in text:
    text = text.replace(last_closing, modal_jsx)
    print("Added AssistedScheduleBuilderModal JSX to UniversalProjectExplorer!")

with open('apps/web-studio/src/components/designer-framework/UniversalProjectExplorer.tsx', 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved UniversalProjectExplorer.tsx!")
