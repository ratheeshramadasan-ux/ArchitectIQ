import React, { useState, useMemo, useEffect } from 'react'
import {
  Variable,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Search,
  Filter,
  ShieldAlert,
} from 'lucide-react'

export type VariableType =
  | 'string'
  | 'integer'
  | 'number'
  | 'decimal'
  | 'boolean'
  | 'datetime'
  | 'duration'
  | 'array'
  | 'object'
  | 'json'
  | 'enum'
  | 'file_ref'
  | 'secret_ref'
  | 'secret'

export type VariableScope =
  | 'GLOBAL'
  | 'ORGANIZATION'
  | 'TENANT'
  | 'ENVIRONMENT'
  | 'PROJECT'
  | 'FLOW'
  | 'WORKFLOW'
  | 'GROUP'
  | 'ACTIVITY'
  | 'LOCAL'
  | 'NODE'
  | 'LOOP'
  | 'SUBFLOW'
  | 'AGENT'
  | 'RELIABILITY_POLICY'

export type ArgumentDirection = 'IN' | 'OUT' | 'INOUT' | 'IN_OUT' | 'Both'

export interface VariableDefinition {
  id: string
  name: string
  dataType: string
  scope: string
  defaultValue?: unknown
  expression?: string
  isSecret?: boolean
  description?: string
  validationRules?: string
}

export interface ArgumentDefinition {
  id: string
  name: string
  dataType: string
  direction: 'IN' | 'OUT' | 'INOUT'
  required?: boolean
  defaultValue?: unknown
  description?: string
  validationRules?: string
}

export interface UniversalVariableDef {
  id: string
  name: string
  type: VariableType
  scope: VariableScope
  defaultValue?: unknown
  expression?: string
  description?: string
  isSecret?: boolean
  isRequired?: boolean
  validationRegex?: string
  source?: 'USER' | 'INFERRED' | 'OUTPUT' | 'INPUT'
}

export interface UniversalArgumentDef {
  id: string
  name: string
  type: VariableType
  direction: 'IN' | 'OUT' | 'INOUT' | 'IN_OUT' | 'Both'
  required?: boolean
  defaultValue?: unknown
  description?: string
  scope?: VariableScope | string
}

export interface UniversalVariablesEditorProps {
  isOpen: boolean
  variables: UniversalVariableDef[]
  arguments?: UniversalArgumentDef[]
  canvasNodes?: Array<{ id: string; label: string; config?: Record<string, any> }>
  onSaveVariables: (updated: UniversalVariableDef[]) => void
  onSaveArguments?: (updated: UniversalArgumentDef[]) => void
  onRenameVariable?: (oldName: string, newName: string) => void
  onRenameArgument?: (oldName: string, newName: string) => void
  onClose: () => void
}

export const UniversalVariablesEditor: React.FC<UniversalVariablesEditorProps> = ({
  isOpen,
  variables,
  arguments: workflowArguments = [],
  canvasNodes = [],
  onSaveVariables,
  onSaveArguments,
  onRenameVariable,
  onRenameArgument: _onRenameArgument,
  onClose,
}) => {
  const [varList, setVarList] = useState<UniversalVariableDef[]>(variables)
  const [argList, setArgList] = useState<UniversalArgumentDef[]>(workflowArguments)
  const [newArgument, setNewArgument] = useState<UniversalArgumentDef>({ id: '', name: '', type: 'string', direction: 'IN', required: false })
  const [search, setSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState<string>('ALL')
  const [editingVar, setEditingVar] = useState<UniversalVariableDef | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [newVar, setNewVar] = useState<UniversalVariableDef>({
    id: `var-${Date.now()}`,
    name: '',
    type: 'string',
    scope: 'WORKFLOW',
    defaultValue: '',
    description: '',
    isSecret: false,
    isRequired: false,
  })
  const [renameTarget, setRenameTarget] = useState<{ oldName: string; newName: string } | null>(null)
  const [deleteWarning, setDeleteWarning] = useState<{ varName: string; affectedNodes: string[] } | null>(null)

  // Keep varList in sync if props change
  useEffect(() => {
    setVarList(variables)
  }, [variables])
  useEffect(() => setArgList(workflowArguments), [workflowArguments])

  const addArgument = () => {
    const name = newArgument.name.trim()
    if (!name || argList.some((argument) => argument.name === name)) return
    const updated = [...argList, { ...newArgument, id: `arg-${Date.now()}`, name }]
    setArgList(updated)
    onSaveArguments?.(updated)
    setNewArgument({ id: '', name: '', type: 'string', direction: 'IN', required: false })
  }

  // Reference Impact Analysis: find nodes that reference a variable name
  const findReferencingNodes = (varName: string): string[] => {
    const hits: string[] = []
    const pattern = new RegExp(`(\\{\\{variables\\.${varName}\\}\\}|\\$\\{variables\\.${varName}\\}|\\$\\{${varName}\\}|\\$${varName}\\b)`, 'i')
    canvasNodes.forEach((node) => {
      const configStr = JSON.stringify(node.config || {})
      if (pattern.test(configStr)) {
        hits.push(node.label || node.id)
      }
    })
    return hits
  }

  // Filtered variables
  const filteredVars = useMemo(() => {
    return varList.filter((v) => {
      const matchSearch =
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        (v.description && v.description.toLowerCase().includes(search.toLowerCase()))
      const matchScope = scopeFilter === 'ALL' || v.scope === scopeFilter
      return matchSearch && matchScope
    })
  }, [varList, search, scopeFilter])

  // Handle Add New Variable
  const handleCreate = () => {
    if (!newVar.name.trim()) return
    const id = `var-${Date.now()}`
    const created: UniversalVariableDef = { ...newVar, id: id, name: newVar.name.trim() }
    const updated = [...varList, created]
    setVarList(updated)
    onSaveVariables(updated)
    setIsCreating(false)
    setNewVar({
      id: `var-${Date.now()}`,
      name: '',
      type: 'string',
      scope: 'WORKFLOW',
      defaultValue: '',
      description: '',
      isSecret: false,
      isRequired: false,
    })
  }

  // Handle Save Edit
  const handleSaveEdit = (edited: UniversalVariableDef) => {
    const original = varList.find((v) => v.id === edited.id)
    if (original && original.name !== edited.name) {
      // Trigger cascade rename
      const affected = findReferencingNodes(original.name)
      if (affected.length > 0) {
        setRenameTarget({ oldName: original.name, newName: edited.name })
      }
      onRenameVariable && onRenameVariable(original.name, edited.name)
    }

    const updated = varList.map((v) => (v.id === edited.id ? edited : v))
    setVarList(updated)
    onSaveVariables(updated)
    setEditingVar(null)
  }

  // Handle Delete with Impact Check
  const handleDeleteCheck = (v: UniversalVariableDef) => {
    const affected = findReferencingNodes(v.name)
    if (affected.length > 0) {
      setDeleteWarning({ varName: v.name, affectedNodes: affected })
    } else {
      confirmDelete(v.id)
    }
  }

  const confirmDelete = (varId: string) => {
    const updated = varList.filter((v) => v.id !== varId)
    setVarList(updated)
    onSaveVariables(updated)
    setDeleteWarning(null)
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workflow Variables & Scopes"
      aria-labelledby="var-manager-heading"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 820,
          maxHeight: '85vh',
          background: 'var(--card, #141416)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          color: 'var(--foreground)',
          fontSize: '0.74rem',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Variable size={16} color="var(--accent, #BA9731)" />
            <h2 id="var-manager-heading" style={{ margin: 0, fontSize: '0.86rem', fontWeight: 800 }}>
              Workflow Variables & Scopes
            </h2>
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                padding: '2px 6px',
                borderRadius: 4,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                color: 'var(--accent, #BA9731)',
              }}
            >
              {varList.length} Variables
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'var(--accent, #BA9731)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                padding: '5px 12px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={12} />
              <span>Add Variable</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Dialog"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted-foreground)',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Rename notification */}
        {renameTarget && (
          <div style={{ padding: '6px 16px', background: 'color-mix(in srgb, #059669 20%, var(--card))', color: '#10b981', fontSize: '0.68rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)' }}>
            <span>Cascade renamed variable &apos;{renameTarget.oldName}&apos; to &apos;{renameTarget.newName}&apos; across workflow references.</span>
            <button type="button" onClick={() => setRenameTarget(null)} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>&times;</button>
          </div>
        )}

        {/* Search & Filters */}
        <div
          style={{
            padding: '8px 16px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--background)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '4px 8px',
            }}
          >
            <Search size={12} color="var(--muted-foreground)" />
            <input
              type="text"
              placeholder="Search variables by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--foreground)',
                fontSize: '0.72rem',
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Filter size={12} color="var(--muted-foreground)" />
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              style={{
                background: 'var(--background)',
                color: 'var(--foreground)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.7rem',
                padding: '3px 6px',
              }}
            >
              <option value="ALL">All Scopes</option>
              <option value="WORKFLOW">Workflow</option>
              <option value="NODE">Node</option>
              <option value="GROUP">Group</option>
              <option value="PROJECT">Project</option>
              <option value="ENVIRONMENT">Environment</option>
            </select>
          </div>
        </div>

        {/* Delete Dependency Warning Banner */}
        {deleteWarning && (
          <div
            style={{
              padding: '10px 16px',
              background: 'color-mix(in srgb, #ef4444 15%, var(--card))',
              borderBottom: '1px solid #ef4444',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <ShieldAlert size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, color: '#ef4444' }}>
                Cannot Delete Variable '{deleteWarning.varName}' Safely
              </div>
              <div style={{ fontSize: '0.68rem', marginTop: 2 }}>
                This variable is actively referenced by {deleteWarning.affectedNodes.length} workflow node(s):{' '}
                <strong>{deleteWarning.affectedNodes.join(', ')}</strong>. Deleting it will break expression bindings.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setDeleteWarning(null)}
                style={{
                  padding: '4px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  fontSize: '0.68rem',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = varList.find((v) => v.name === deleteWarning.varName)
                  if (target) confirmDelete(target.id)
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: 4,
                  border: 'none',
                  background: '#ef4444',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.68rem',
                }}
              >
                Force Delete
              </button>
            </div>
          </div>
        )}

        {/* Variables Table */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
          <div style={{ marginBottom: 14, padding: 10, border: '1px solid var(--border)', borderRadius: 8 }}>
            <div style={{ fontWeight: 800, marginBottom: 8 }}>Workflow Interface Arguments ({argList.length})</div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 6, marginBottom: 8 }}>
              <input aria-label="Argument Name" placeholder="Argument name" value={newArgument.name} onChange={(event) => setNewArgument({ ...newArgument, name: event.target.value })} style={{ padding: '5px 7px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--background)', color: 'var(--foreground)' }} />
              <select aria-label="Argument Type" value={newArgument.type} onChange={(event) => setNewArgument({ ...newArgument, type: event.target.value as VariableType })} style={{ padding: '5px 7px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--background)', color: 'var(--foreground)' }}><option value="string">string</option><option value="number">number</option><option value="boolean">boolean</option><option value="object">object</option><option value="array">array</option></select>
              <select aria-label="Argument Direction" value={newArgument.direction} onChange={(event) => setNewArgument({ ...newArgument, direction: event.target.value as UniversalArgumentDef['direction'] })} style={{ padding: '5px 7px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--background)', color: 'var(--foreground)' }}><option value="IN">IN</option><option value="OUT">OUT</option><option value="INOUT">INOUT</option></select>
              <button type="button" onClick={addArgument} disabled={!newArgument.name.trim()} style={{ border: 'none', borderRadius: 4, padding: '5px 10px', background: 'var(--accent, #BA9731)', color: '#fff', fontWeight: 700 }}>Add</button>
            </div>
            {argList.map((argument) => (
              <div key={argument.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 6, alignItems: 'center', padding: '4px 0', borderTop: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'monospace' }}>{argument.name}</span><span>{argument.type}</span><strong>{argument.direction}</strong>
                <button type="button" aria-label={`Delete argument ${argument.name}`} onClick={() => { const updated = argList.filter((item) => item.id !== argument.id); setArgList(updated); onSaveArguments?.(updated) }} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
          {isCreating && (
            <div
              style={{
                marginBottom: 12,
                padding: 12,
                borderRadius: 8,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
                border: '1px solid var(--accent, #BA9731)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontWeight: 800, color: 'var(--accent, #BA9731)' }}>Define New Variable</div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 2fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>Name (camelCase)</label>
                  <input
                    type="text"
                    placeholder="e.g. claimId"
                    value={newVar.name}
                    onChange={(e) => setNewVar({ ...newVar, name: e.target.value })}
                    style={{ width: '100%', padding: '4px 8px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.72rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>Type</label>
                  <select
                    value={newVar.type}
                    onChange={(e) => setNewVar({ ...newVar, type: e.target.value as VariableType })}
                    style={{ width: '100%', padding: '4px 6px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.72rem' }}
                  >
                    <option value="string">String</option>
                    <option value="number">Integer</option>
                    <option value="decimal">Decimal</option>
                    <option value="boolean">Boolean</option>
                    <option value="object">Object (JSON)</option>
                    <option value="array">Array</option>
                    <option value="secret">Secret</option>
                    <option value="duration">Duration</option>
                    <option value="datetime">DateTime</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>Scope</label>
                  <select
                    value={newVar.scope}
                    onChange={(e) => setNewVar({ ...newVar, scope: e.target.value as VariableScope })}
                    style={{ width: '100%', padding: '4px 6px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.72rem' }}
                  >
                    <option value="WORKFLOW">Workflow</option>
                    <option value="PROJECT">Project</option>
                    <option value="GLOBAL">Global</option>
                    <option value="ACTIVITY">Activity</option>
                    <option value="NODE">Node</option>
                    <option value="ENVIRONMENT">Environment</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>Default Value</label>
                  <input
                    type="text"
                    placeholder="Default literal..."
                    value={String(newVar.defaultValue || '')}
                    onChange={(e) => setNewVar({ ...newVar, defaultValue: e.target.value })}
                    style={{ width: '100%', padding: '4px 8px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.72rem' }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  style={{ padding: '4px 10px', borderRadius: 4, background: 'transparent', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.7rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreate}
                  style={{ padding: '4px 12px', borderRadius: 4, background: 'var(--accent, #BA9731)', color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.7rem' }}
                >
                  Confirm Variable
                </button>
              </div>
            </div>
          )}

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)', fontSize: '0.66rem' }}>
                <th style={{ padding: '6px 8px' }}>NAME</th>
                <th style={{ padding: '6px 8px' }}>TYPE</th>
                                <th style={{ padding: '6px 8px' }}>SCOPE</th>
                <th style={{ padding: '6px 8px' }}>DEFAULT VALUE</th>
                <th style={{ padding: '6px 8px' }}>REFERENCES</th>
                <th style={{ padding: '6px 8px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredVars.map((v) => {
                const isEditing = editingVar?.id === v.id
                const refCount = findReferencingNodes(v.name).length

                if (isEditing) {
                  return (
                    <tr key={v.id} style={{ background: 'color-mix(in srgb, var(--accent, #BA9731) 6%, transparent)', borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: 6 }}>
                        <input
                          type="text"
                          value={editingVar.name}
                          onChange={(e) => setEditingVar({ ...editingVar, name: e.target.value })}
                          style={{ padding: '3px 6px', width: '100%', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.7rem' }}
                        />
                      </td>
                      <td style={{ padding: 6 }}>
                        <select
                          value={editingVar.type}
                          onChange={(e) => setEditingVar({ ...editingVar, type: e.target.value as VariableType })}
                          style={{ padding: '3px 4px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem' }}
                        >
                          <option value="string">string</option>
                          <option value="number">number</option>
                          <option value="decimal">decimal</option>
                          <option value="boolean">boolean</option>
                          <option value="object">object</option>
                          <option value="array">array</option>
                          <option value="secret">secret</option>
                          <option value="duration">duration</option>
                          <option value="datetime">datetime</option>
                        </select>
                      </td>

                      <td style={{ padding: 6 }}>
                        <select
                          value={editingVar.scope}
                          onChange={(e) => setEditingVar({ ...editingVar, scope: e.target.value as VariableScope })}
                          style={{ padding: '3px 4px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.68rem' }}
                        >
                          <option value="WORKFLOW">WORKFLOW</option>
                          <option value="PROJECT">PROJECT</option>
                          <option value="GLOBAL">GLOBAL</option>
                          <option value="ACTIVITY">ACTIVITY</option>
                          <option value="NODE">NODE</option>
                          <option value="ENVIRONMENT">ENVIRONMENT</option>
                        </select>
                      </td>
                      <td style={{ padding: 6 }}>
                        <input
                          type="text"
                          value={String(editingVar.defaultValue || '')}
                          onChange={(e) => setEditingVar({ ...editingVar, defaultValue: e.target.value })}
                          style={{ padding: '3px 6px', width: '100%', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.7rem' }}
                        />
                      </td>
                      <td style={{ padding: 6 }}>{refCount}</td>
                      <td style={{ padding: 6, textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(editingVar)}
                            title="Save Edits"
                            style={{ background: 'var(--accent, #BA9731)', color: '#fff', border: 'none', borderRadius: 4, padding: '3px 8px', cursor: 'pointer' }}
                          >
                            <Check size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingVar(null)}
                            title="Cancel"
                            style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--foreground)', borderRadius: 4, padding: '3px 6px', cursor: 'pointer' }}
                          >
                            <X size={11} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                }

                return (
                  <tr key={v.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 700, color: 'var(--accent, #BA9731)' }}>
                      <code>{v.name}</code>
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <span style={{ fontSize: '0.64rem', padding: '1px 5px', borderRadius: 3, background: 'color-mix(in srgb, var(--foreground) 6%, transparent)' }}>
                        {v.type}
                      </span>
                    </td>

                    <td style={{ padding: '6px 8px' }}>
                      <span style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                        {v.scope}
                      </span>
                    </td>
                    <td style={{ padding: '6px 8px', color: 'var(--foreground)' }}>
                      {v.isSecret ? '••••••••' : String(v.defaultValue ?? '—')}
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <span
                        style={{
                          fontSize: '0.62rem',
                          padding: '1px 5px',
                          borderRadius: 4,
                          background: refCount > 0 ? 'color-mix(in srgb, #10b981 15%, transparent)' : 'transparent',
                          color: refCount > 0 ? '#10b981' : 'var(--muted-foreground)',
                          fontWeight: refCount > 0 ? 800 : 500,
                        }}
                      >
                        {refCount} {refCount === 1 ? 'node' : 'nodes'}
                      </span>
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => setEditingVar(v)}
                          title="Edit Variable"
                          style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 4, padding: '3px 6px', cursor: 'pointer', color: 'var(--foreground)' }}
                        >
                          <Edit2 size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCheck(v)}
                          title="Delete Variable"
                          aria-label={`Delete variable ${v.name}`}
                          data-testid={`btn-delete-var-${v.name}`}
                          style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 4, padding: '3px 6px', cursor: 'pointer', color: '#ef4444' }}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '8px 16px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          }}
        >
          <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)' }}>
            Variable renaming automatically cascades references across workflow nodes.
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '5px 14px',
              borderRadius: 6,
              background: 'var(--accent, #BA9731)',
              color: '#fff',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.72rem',
              cursor: 'pointer',
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
export default UniversalVariablesEditor
