import React, { useState, useEffect } from 'react'
import { X, Check, ShieldAlert, Sparkles, AlertCircle } from 'lucide-react'
import type { UniversalVariableDef, VariableType, VariableScope } from './UniversalVariablesEditor'

export interface CreateVariableDialogProps {
  isOpen: boolean
  onClose: () => void
  existingVariables: Array<{ name: string }>
  initialName?: string
  initialType?: VariableType | string
  initialScope?: VariableScope
  onSaveAndBind: (newVariable: UniversalVariableDef) => void
}

const VARIABLE_TYPES: Array<{ value: VariableType; label: string; desc: string }> = [
  { value: 'string', label: 'String', desc: 'Textual character data' },
  { value: 'integer', label: 'Integer', desc: 'Whole numbers (e.g. 42)' },
  { value: 'number', label: 'Number / Float', desc: 'Numeric with decimals' },
  { value: 'boolean', label: 'Boolean', desc: 'True or False flag' },
  { value: 'datetime', label: 'DateTime', desc: 'ISO timestamp' },
  { value: 'duration', label: 'Duration', desc: 'Time span in ms/seconds' },
  { value: 'array', label: 'Array / List', desc: 'Collection of elements' },
  { value: 'object', label: 'Object / Dictionary', desc: 'Key-value map' },
  { value: 'json', label: 'JSON', desc: 'Structured JSON payload' },
  { value: 'file_ref', label: 'File Reference', desc: 'Path or file handle' },
  { value: 'secret_ref', label: 'Secret Reference', desc: 'Secure credential reference' },
]

const VARIABLE_SCOPES: Array<{ value: VariableScope; label: string }> = [
  { value: 'FLOW', label: 'Flow (Current Flow Scope)' },
  { value: 'WORKFLOW', label: 'Workflow' },
  { value: 'PROJECT', label: 'Project' },
  { value: 'GLOBAL', label: 'Global (Organization-wide)' },
  { value: 'ACTIVITY', label: 'Activity (Local)' },
]

export const CreateVariableDialog: React.FC<CreateVariableDialogProps> = ({
  isOpen,
  onClose,
  existingVariables,
  initialName = '',
  initialType = 'string',
  initialScope = 'FLOW',
  onSaveAndBind,
}) => {
  const [name, setName] = useState(initialName)
  const [type, setType] = useState<VariableType>(
    (VARIABLE_TYPES.some((t) => t.value === initialType) ? initialType : 'string') as VariableType
  )
  const [scope, setScope] = useState<VariableScope>(initialScope)
  const [defaultValue, setDefaultValue] = useState('')
  const [isSecret, setIsSecret] = useState(false)
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setName(initialName)
      setType((VARIABLE_TYPES.some((t) => t.value === initialType) ? initialType : 'string') as VariableType)
      setScope(initialScope)
      setDefaultValue('')
      setIsSecret(false)
      setDescription('')
      setError(null)
    }
  }, [isOpen, initialName, initialType, initialScope])

  if (!isOpen) return null

  const handleValidateAndSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const cleanName = name.trim()

    if (!cleanName) {
      setError('Variable name is required.')
      return
    }

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(cleanName)) {
      setError('Variable name must start with a letter/underscore and contain only alphanumeric characters or underscores.')
      return
    }

    const isDuplicate = existingVariables.some(
      (v) => v.name.toLowerCase() === cleanName.toLowerCase()
    )
    if (isDuplicate) {
      setError(`A variable named "${cleanName}" already exists in the Workbench.`)
      return
    }

    const newVar: UniversalVariableDef = {
      id: `var-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name: cleanName,
      type,
      scope,
      defaultValue: defaultValue.trim() !== '' ? defaultValue : undefined,
      isSecret,
      description: description.trim() !== '' ? description : undefined,
      source: 'USER',
    }

    onSaveAndBind(newVar)
    onClose()
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: 'var(--card)',
          borderRadius: '10px',
          boxShadow: 'var(--shadow-elevated)',
          border: '1px solid var(--border)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 16px',
            background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))',
            color: 'var(--foreground)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                background: 'color-mix(in srgb, var(--accent, #BA9731) 22%, transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent, #BA9731)',
              }}
            >
              <Sparkles size={16} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: 'var(--foreground)' }}>Create New Variable</h3>
              <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>
                Workbench Single Source of Truth • Instant Binding
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleValidateAndSubmit} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {error && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '4px',
                background: 'color-mix(in srgb, var(--status-danger) 12%, var(--card))',
                border: '1px solid color-mix(in srgb, var(--status-danger) 30%, var(--border))',
                color: 'var(--status-danger)',
                fontSize: '11px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          {/* Name Field */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--foreground)', marginBottom: '4px' }}>
              Variable Name <span style={{ color: 'var(--status-danger)' }}>*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError(null)
              }}
              placeholder="e.g. strOutputText, customerId, isFound"
              style={{
                width: '100%',
                padding: '6px 10px',
                fontSize: '12px',
                borderRadius: '4px',
                border: error ? '1px solid var(--status-danger)' : '1px solid var(--border)',
                outline: 'none',
                fontFamily: 'monospace',
                background: 'var(--bg-element)',
                color: 'var(--foreground)',
              }}
            />
          </div>

          {/* Type and Scope Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--foreground)', marginBottom: '4px' }}>
                Data Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as VariableType)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '12px',
                  borderRadius: '4px',
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  outline: 'none',
                }}
              >
                {VARIABLE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--foreground)', marginBottom: '4px' }}>
                Scope
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as VariableScope)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '12px',
                  borderRadius: '4px',
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  outline: 'none',
                }}
              >
                {VARIABLE_SCOPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Default Value */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--foreground)', marginBottom: '4px' }}>
              Default Value (Optional)
            </label>
            <input
              type={isSecret ? 'password' : 'text'}
              value={defaultValue}
              onChange={(e) => setDefaultValue(e.target.value)}
              placeholder="Initial literal value..."
              style={{
                width: '100%',
                padding: '6px 10px',
                fontSize: '12px',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                outline: 'none',
              }}
            />
          </div>

          {/* Secret / Sensitive Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="checkbox"
              id="isSecretVar"
              checked={isSecret}
              onChange={(e) => setIsSecret(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            <label htmlFor="isSecretVar" style={{ fontSize: '11px', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <ShieldAlert size={13} color={isSecret ? 'var(--status-warning)' : 'var(--muted-foreground)'} />
              Mark as Secret / Sensitive (masks value in execution logs)
            </label>
          </div>

          {/* Description */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--foreground)', marginBottom: '4px' }}>
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain purpose of this variable..."
              style={{
                width: '100%',
                padding: '6px 10px',
                fontSize: '11px',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                outline: 'none',
              }}
            />
          </div>

          {/* Footer Buttons */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '4px',
              paddingTop: '10px',
              borderTop: '1px solid var(--border)',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '6px 14px',
                fontSize: '11px',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: '6px 16px',
                fontSize: '11px',
                borderRadius: '4px',
                border: 'none',
                background: 'var(--accent, #BA9731)',
                color: '#fff',
                cursor: 'pointer',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Check size={14} />
              Create & Bind
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
