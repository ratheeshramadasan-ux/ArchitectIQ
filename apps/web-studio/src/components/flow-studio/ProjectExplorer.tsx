import React, { useState } from 'react'
import {
  ChevronRight,
  ChevronDown,
  Workflow,
  Bot,
  FileText,
  BookOpen,
  AppWindow,
  Wrench,
  Layers3,
  Search,
} from 'lucide-react'

export interface ProjectArtifact {
  id: string
  name: string
  kind: 'flow' | 'agent' | 'document' | 'knowledge' | 'app' | 'skill' | 'reusable_module'
  version: number
  description?: string
  status?: string
}

export interface ProjectExplorerProps {
  tenantId: string
  currentProjectId?: string
  onSelectFlow?: (flowId: string) => void
  onDragStartArtifact?: (e: React.DragEvent, artifact: ProjectArtifact) => void
}

const DEFAULT_ARTIFACTS: ProjectArtifact[] = [
  { id: 'wf-101', name: 'Dental Claims Intake', kind: 'flow', version: 2, status: 'PUBLISHED' },
  { id: 'wf-102', name: 'Identity & Access Review', kind: 'flow', version: 1, status: 'DRAFT' },
  { id: 'mod-subflow-eligibility', name: 'Dental Eligibility Subflow', kind: 'reusable_module', version: 3, description: 'Reusable claims eligibility validation module' },
  { id: 'mod-subflow-sod-check', name: 'SoD Privilege Review Gate', kind: 'reusable_module', version: 2, description: 'Reusable segregation-of-duties compliance gate' },
  { id: 'agent-claims-classifier', name: 'Claims Classifier Agent', kind: 'agent', version: 1, description: 'LangGraph bounded classification agent' },
  { id: 'doc-schema-edi-837d', name: 'EDI 837D Dental Form Spec', kind: 'document', version: 1 },
  { id: 'kb-policy-guidelines', name: 'Healthcare Claims Knowledge Base', kind: 'knowledge', version: 1 },
  { id: 'app-payer-portal', name: 'Payer Portal Integration', kind: 'app', version: 1 },
  { id: 'skill-cyberark-fetch', name: 'CyberArk PAM Secret Fetcher', kind: 'skill', version: 2 },
]

export const ProjectExplorer: React.FC<ProjectExplorerProps> = ({
  tenantId: _tenantId,
  currentProjectId = 'proj-enterprise-core',
  onSelectFlow,
  onDragStartArtifact,
}) => {
  const [search, setSearch] = useState('')
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'folder-claims': true,
    'folder-reusable': true,
    'folder-agents': true,
  })

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }))
  }

  const handleDragStart = (e: React.DragEvent, artifact: ProjectArtifact) => {
    const nodePayload = {
      type: artifact.kind === 'agent' ? 'AI_AGENT' : artifact.kind === 'reusable_module' ? 'REUSE' : 'ACTION',
      label: artifact.name,
      category: artifact.kind === 'reusable_module' ? 'REUSE' : artifact.kind === 'agent' ? 'AI_AND_AGENT' : 'CONTROL_FLOW',
      config: {
        artifact_id: artifact.id,
        version: artifact.version,
        subflow_id: artifact.kind === 'reusable_module' ? artifact.id : undefined,
      },
    }
    e.dataTransfer.setData('application/architectiq-node', JSON.stringify(nodePayload))
    e.dataTransfer.effectAllowed = 'copy'
    if (onDragStartArtifact) {
      onDragStartArtifact(e, artifact)
    }
  }

  const filteredArtifacts = DEFAULT_ARTIFACTS.filter(
    (a) => a.name.toLowerCase().includes(search.toLowerCase()) || a.kind.toLowerCase().includes(search.toLowerCase())
  )

  const reusableModules = filteredArtifacts.filter((a) => a.kind === 'reusable_module')
  const flows = filteredArtifacts.filter((a) => a.kind === 'flow')
  const agents = filteredArtifacts.filter((a) => a.kind === 'agent')
  const others = filteredArtifacts.filter((a) => !['reusable_module', 'flow', 'agent'].includes(a.kind))

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        color: 'var(--foreground)',
        fontFamily: 'var(--font-main)',
        fontSize: '0.74rem',
      }}
    >
      {/* Top Search */}
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '4px 8px',
          }}
        >
          <Search size={12} style={{ color: 'var(--muted-foreground)' }} />
          <input
            type="text"
            placeholder="Search artifacts & modules..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--foreground)',
              fontSize: '0.72rem',
              width: '100%',
            }}
          />
        </div>
      </div>

      {/* Hierarchy Path Badge */}
      <div
        style={{
          padding: '6px 10px',
          background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          borderBottom: '1px solid var(--border)',
          fontSize: '0.64rem',
          color: 'var(--muted-foreground)',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        <span>Org</span>
        <span>/</span>
        <span>Tenant</span>
        <span>/</span>
        <span style={{ fontWeight: 700, color: 'var(--foreground)' }}>{currentProjectId}</span>
      </div>

      {/* Tree View */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 4px' }}>
        {/* REUSABLE MODULES (Draggable onto canvas) */}
        <div style={{ marginBottom: 6 }}>
          <div
            onClick={() => toggleFolder('folder-reusable')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 6px',
              borderRadius: 4,
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.7rem',
              color: 'var(--accent, #BA9731)',
            }}
          >
            {expandedFolders['folder-reusable'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <Layers3 size={13} />
            <span>Reusable Modules ({reusableModules.length})</span>
          </div>

          {expandedFolders['folder-reusable'] && (
            <div style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
              {reusableModules.map((mod) => (
                <div
                  key={mod.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, mod)}
                  title="Drag module onto Flow Studio canvas to instantiate"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    borderRadius: 5,
                    background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
                    border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
                    cursor: 'grab',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <Layers3 size={12} style={{ color: 'var(--accent, #BA9731)', flexShrink: 0 }} />
                    <span style={{ fontWeight: 600, fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {mod.name}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: '0.58rem',
                      fontWeight: 700,
                      padding: '1px 4px',
                      borderRadius: 3,
                      background: 'var(--card)',
                      color: 'var(--accent, #BA9731)',
                      border: '1px solid var(--border)',
                      flexShrink: 0,
                    }}
                  >
                    v{mod.version}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* WORKFLOWS */}
        <div style={{ marginBottom: 6 }}>
          <div
            onClick={() => toggleFolder('folder-claims')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 6px',
              borderRadius: 4,
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.7rem',
              color: 'var(--foreground)',
            }}
          >
            {expandedFolders['folder-claims'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <Workflow size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span>Flows ({flows.length})</span>
          </div>

          {expandedFolders['folder-claims'] && (
            <div style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
              {flows.map((f) => (
                <div
                  key={f.id}
                  onClick={() => onSelectFlow && onSelectFlow(f.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 8px',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Workflow size={11} style={{ color: 'var(--muted-foreground)' }} />
                    <span style={{ fontSize: '0.72rem' }}>{f.name}</span>
                  </div>
                  <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>v{f.version}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AGENTS */}
        <div style={{ marginBottom: 6 }}>
          <div
            onClick={() => toggleFolder('folder-agents')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 6px',
              borderRadius: 4,
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.7rem',
              color: 'var(--foreground)',
            }}
          >
            {expandedFolders['folder-agents'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <Bot size={13} style={{ color: 'var(--accent, #BA9731)' }} />
            <span>Agents ({agents.length})</span>
          </div>

          {expandedFolders['folder-agents'] && (
            <div style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
              {agents.map((ag) => (
                <div
                  key={ag.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, ag)}
                  title="Drag agent onto canvas"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 8px',
                    borderRadius: 4,
                    cursor: 'grab',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Bot size={11} style={{ color: 'var(--accent, #BA9731)' }} />
                    <span style={{ fontSize: '0.72rem' }}>{ag.name}</span>
                  </div>
                  <span style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>v{ag.version}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* OTHER ARTIFACTS */}
        {others.length > 0 && (
          <div style={{ paddingLeft: 8, marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--muted-foreground)', padding: '2px 4px' }}>
              Other Assets
            </span>
            {others.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 8px',
                  borderRadius: 4,
                  color: 'var(--muted-foreground)',
                  fontSize: '0.7rem',
                }}
              >
                {item.kind === 'document' && <FileText size={11} />}
                {item.kind === 'knowledge' && <BookOpen size={11} />}
                {item.kind === 'app' && <AppWindow size={11} />}
                {item.kind === 'skill' && <Wrench size={11} />}
                <span>{item.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
