import React, { useState } from 'react'
import {
  X,
  Variable,
  Plus,
  Trash2,
  Lock,
  Unlock,
  AlertTriangle,
  Search,
} from 'lucide-react'

export type VariableType =
  | 'string'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'duration'
  | 'array'
  | 'object'
  | 'json'
  | 'file_ref'
  | 'schema_ref'

export type VariableScope =
  | 'workflow'
  | 'activity'
  | 'group'
  | 'subflow'
  | 'environment'
  | 'project'

export interface ExtendedVariableDef {
  name: string
  type: VariableType
  scope: VariableScope
  direction?: 'IN' | 'OUT' | 'IN_OUT' | 'Both'
  default_value: unknown
  is_secret: boolean
  required?: boolean
  description?: string
  current_debug_value?: unknown
}

export interface VariablesManagerModalProps {
  isOpen: boolean
  variables: ExtendedVariableDef[]
  onSaveVariables: (updated: ExtendedVariableDef[]) => void
  onRefactorVariable?: (oldName: string, newName: string) => Promise<{ success: boolean; total_references_updated: number; updated_nodes: string[] }>
  onCheckImpact?: (varName: string) => Promise<{ is_used: boolean; affected_nodes_count: number; affected_nodes: { id: string; label: string }[] }>
  onClose: () => void
}

export const VariablesManagerModal: React.FC<VariablesManagerModalProps> = ({
  isOpen,
  variables,
  onSaveVariables,
  onRefactorVariable,
  onCheckImpact,
  onClose,
}) => {
  if (!isOpen) return null

  const [varList, setVarList] = useState<ExtendedVariableDef[]>([...variables])
  const [search, setSearch] = useState('')
  const [editingVar, setEditingVar] = useState<ExtendedVariableDef | null>(null)
  const [refactorOldName, setRefactorOldName] = useState<string | null>(null)
  const [refactorNewName, setRefactorNewName] = useState('')
  const [refactorStatus, setRefactorStatus] = useState<string | null>(null)
  const [deleteWarning, setDeleteWarning] = useState<{ varName: string; affectedCount: number } | null>(null)
  const [busy, setBusy] = useState(false)

  const handleCreateNew = () => {
    const newName = `variable_${varList.length + 1}`
    const newVar: ExtendedVariableDef = {
      name: newName,
      type: 'string',
      scope: 'workflow',
      direction: 'IN_OUT',
      default_value: '',
      is_secret: false,
      required: false,
      description: '',
    }
    setVarList((prev) => [...prev, newVar])
    setEditingVar(newVar)
  }

  const handleDelete = async (varName: string) => {
    if (onCheckImpact) {
      setBusy(true)
      try {
        const impact = await onCheckImpact(varName)
        if (impact.is_used) {
          setDeleteWarning({ varName, affectedCount: impact.affected_nodes_count })
          setBusy(false)
          return
        }
      } catch {
        // proceed
      } finally {
        setBusy(false)
      }
    }
    confirmDelete(varName)
  }

  const confirmDelete = (varName: string) => {
    const nextList = varList.filter((v) => v.name !== varName)
    setVarList(nextList)
    if (editingVar?.name === varName) setEditingVar(null)
    setDeleteWarning(null)
    onSaveVariables(nextList)
  }

  const handleStartRefactor = (vName: string) => {
    setRefactorOldName(vName)
    setRefactorNewName(vName)
    setRefactorStatus(null)
  }

  const handleExecuteRefactor = async () => {
    if (!refactorOldName || !refactorNewName || !onRefactorVariable) return
    setBusy(true)
    try {
      const res = await onRefactorVariable(refactorOldName, refactorNewName)
      if (res.success) {
        setVarList((prev) =>
          prev.map((v) => (v.name === refactorOldName ? { ...v, name: refactorNewName } : v))
        )
        setRefactorStatus(`Successfully updated ${res.total_references_updated} reference(s) across nodes!`)
        setTimeout(() => {
          setRefactorOldName(null)
          setRefactorStatus(null)
        }, 2000)
      }
    } catch {
      setRefactorStatus('Refactor failed. Check identifier validity.')
    } finally {
      setBusy(false)
    }
  }

  const handleSaveEdit = (updated: ExtendedVariableDef) => {
    const nextList = varList.map((v) => (v.name === updated.name ? updated : v))
    setVarList(nextList)
    setEditingVar(null)
    onSaveVariables(nextList)
  }

  const filtered = varList.filter((v) => v.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div
      role="dialog"
      aria-label="Workflow Variables & Scopes"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 860,
          maxHeight: '85vh',
          background: 'var(--card)',
          border: '1.5px solid var(--border)',
          borderRadius: 14,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: 'var(--foreground)',
          fontFamily: 'var(--font-main)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Variable size={16} style={{ color: 'var(--accent, #BA9731)' }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>Workflow Variables & Scopes</div>
              <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)' }}>
                Typed parameterization, refactoring & secret masking
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={handleCreateNew}
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '6px 12px',
                borderRadius: 6,
                background: 'var(--accent, #BA9731)',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Plus size={13} />
              Add Variable
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Dialog"
              className="icon-button"
              style={{ background: 'transparent', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', padding: 4 }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{ padding: '8px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={14} style={{ color: 'var(--muted-foreground)' }} />
          <input
            type="text"
            placeholder="Search variables by identifier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--foreground)',
              fontSize: '0.76rem',
            }}
          />
        </div>

        {/* Body Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--muted-foreground)', fontSize: '0.8rem' }}>
              No workflow variables declared yet. Click "Add Variable" to create one.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted-foreground)' }}>
                  <th style={{ padding: '8px 10px' }}>Variable Name</th>
                  <th style={{ padding: '8px 10px' }}>Type</th>
                  <th style={{ padding: '8px 10px' }}>Scope</th>
                  <th style={{ padding: '8px 10px' }}>Default Value</th>
                  <th style={{ padding: '8px 10px' }}>Secret</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.name} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 700, fontFamily: 'monospace', color: 'var(--accent, #BA9731)' }}>
                      {v.name}
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      <span
                        style={{
                          fontSize: '0.64rem',
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'color-mix(in srgb, var(--foreground) 6%, var(--card))',
                          border: '1px solid var(--border)',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        }}
                      >
                        {v.type}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', textTransform: 'capitalize' }}>{v.scope}</td>
                    <td style={{ padding: '8px 10px', fontFamily: 'monospace', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {v.is_secret ? '••••••••' : String(v.default_value ?? '')}
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      {v.is_secret ? <Lock size={13} style={{ color: '#ef4444' }} /> : <Unlock size={13} style={{ color: 'var(--muted-foreground)' }} />}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => handleStartRefactor(v.name)}
                          title="Refactor & Rename everywhere"
                          style={{
                            fontSize: '0.66rem',
                            padding: '3px 7px',
                            borderRadius: 4,
                            background: 'var(--card)',
                            border: '1px solid var(--border)',
                            color: 'var(--foreground)',
                            cursor: 'pointer',
                          }}
                        >
                          Rename...
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingVar(v)}
                          title="Edit variable configuration"
                          style={{
                            fontSize: '0.66rem',
                            padding: '3px 7px',
                            borderRadius: 4,
                            background: 'var(--card)',
                            border: '1px solid var(--border)',
                            color: 'var(--foreground)',
                            cursor: 'pointer',
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(v.name)}
                          title="Delete variable"
                          style={{
                            fontSize: '0.66rem',
                            padding: '3px 7px',
                            borderRadius: 4,
                            background: 'transparent',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Delete Warning Prompt */}
          {deleteWarning && (
            <div
              style={{
                marginTop: 14,
                padding: 12,
                borderRadius: 8,
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid #ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.74rem', color: '#ef4444', fontWeight: 600 }}>
                <AlertTriangle size={16} />
                <span>
                  Variable <strong>{deleteWarning.varName}</strong> is used in {deleteWarning.affectedCount} node(s) or expressions. Deleting it may cause compilation errors.
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setDeleteWarning(null)}
                  style={{ fontSize: '0.7rem', padding: '4px 8px', borderRadius: 4, background: 'var(--card)', border: '1px solid var(--border)' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => confirmDelete(deleteWarning.varName)}
                  style={{ fontSize: '0.7rem', padding: '4px 8px', borderRadius: 4, background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700 }}
                >
                  Delete Anyway
                </button>
              </div>
            </div>
          )}

          {/* Refactor Dialog */}
          {refactorOldName && (
            <div
              style={{
                marginTop: 14,
                padding: 14,
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
                border: '1px solid var(--accent, #BA9731)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                Refactor Variable: {refactorOldName}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
                Renaming this variable will safely update all node configuration references and expressions across the flow.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="text"
                  value={refactorNewName}
                  onChange={(e) => setRefactorNewName(e.target.value)}
                  placeholder="newVariableName"
                  style={{
                    flex: 1,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    padding: '6px 10px',
                    borderRadius: 6,
                    fontSize: '0.76rem',
                    fontFamily: 'monospace',
                  }}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleExecuteRefactor}
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '6px 14px',
                    borderRadius: 6,
                    background: 'var(--accent, #BA9731)',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Confirm Refactor
                </button>
                <button
                  type="button"
                  onClick={() => setRefactorOldName(null)}
                  style={{
                    fontSize: '0.74rem',
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
              {refactorStatus && (
                <div style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 600 }}>{refactorStatus}</div>
              )}
            </div>
          )}

          {/* Edit Variable Dialog */}
          {editingVar && (
            <div
              style={{
                marginTop: 14,
                padding: 14,
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 800 }}>Edit Variable: {editingVar.name}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Direction
                  <select
                    value={editingVar.direction === 'IN_OUT' ? 'Both' : (editingVar.direction || 'Both')}
                    onChange={(e) => setEditingVar({ ...editingVar, direction: (e.target.value === 'Both' ? 'IN_OUT' : e.target.value) as any })}
                    style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '5px 8px', borderRadius: 6, fontSize: '0.74rem' }}
                  >
                    <option value="IN">IN</option>
                    <option value="OUT">OUT</option>
                    <option value="Both">Both (IN/OUT)</option>
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Data Type
                  <select
                    value={editingVar.type}
                    onChange={(e) => setEditingVar({ ...editingVar, type: e.target.value as VariableType })}
                    style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '5px 8px', borderRadius: 6, fontSize: '0.74rem' }}
                  >
                    <option value="string">String</option>
                    <option value="integer">Integer</option>
                    <option value="decimal">Decimal</option>
                    <option value="boolean">Boolean</option>
                    <option value="date">Date</option>
                    <option value="datetime">DateTime</option>
                    <option value="duration">Duration (ISO 8601)</option>
                    <option value="array">Array</option>
                    <option value="object">Object</option>
                    <option value="json">JSON</option>
                    <option value="file_ref">Binary / File Ref</option>
                    <option value="schema_ref">Custom Schema</option>
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Scope
                  <select
                    value={editingVar.scope}
                    onChange={(e) => setEditingVar({ ...editingVar, scope: e.target.value as VariableScope })}
                    style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '5px 8px', borderRadius: 6, fontSize: '0.74rem' }}
                  >
                    <option value="workflow">Workflow</option>
                    <option value="activity">Activity (Local)</option>
                    <option value="group">Group</option>
                    <option value="subflow">Subflow</option>
                    <option value="environment">Environment</option>
                    <option value="project">Project Configuration</option>
                  </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.72rem', fontWeight: 600 }}>
                  Default Value
                  <input
                    type="text"
                    value={String(editingVar.default_value ?? '')}
                    onChange={(e) => setEditingVar({ ...editingVar, default_value: e.target.value })}
                    style={{ background: 'var(--card)', border: '1px solid var(--border)', padding: '5px 8px', borderRadius: 6, fontSize: '0.74rem' }}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem' }}>
                  <input
                    type="checkbox"
                    checked={editingVar.is_secret}
                    onChange={(e) => setEditingVar({ ...editingVar, is_secret: e.target.checked })}
                  />
                  <span>Sensitive / Secret (Mask in logs & require vault://)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(editingVar.required)}
                    onChange={(e) => setEditingVar({ ...editingVar, required: e.target.checked })}
                  />
                  <span>Required</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setEditingVar(null)}
                  style={{ fontSize: '0.72rem', padding: '5px 10px', borderRadius: 5, background: 'transparent', border: '1px solid var(--border)' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveEdit(editingVar)}
                  style={{ fontSize: '0.72rem', padding: '5px 12px', borderRadius: 5, background: 'var(--accent, #BA9731)', color: '#fff', border: 'none', fontWeight: 700 }}
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
