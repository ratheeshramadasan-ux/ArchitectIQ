import React, { useState, useRef, useEffect } from 'react'
import {
  Variable,
  Code,
  HelpCircle,
  X,
  ChevronDown,
  Plus,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react'
import type { ParameterDirection } from './UniversalActivitySchema'
import type { UniversalVariableDef, UniversalArgumentDef } from './UniversalVariablesEditor'
import { CreateVariableDialog } from './CreateVariableDialog'

export interface UniversalPropertyFieldProps {
  id: string
  label: string
  value: any
  onChange: (newValue: any) => void
  direction?: ParameterDirection
  dataType?: string
  editorType?: 'text' | 'textarea' | 'number' | 'boolean' | 'select' | 'code' | 'variable' | 'expression' | string
  required?: boolean
  readOnly?: boolean
  sensitive?: boolean
  options?: Array<{ label: string; value: string }>
  placeholder?: string
  helpText?: string
  example?: string
  variables?: UniversalVariableDef[]
  argumentsList?: UniversalArgumentDef[]
  onEnsureVariable?: (variable: Partial<UniversalVariableDef> & { name: string }) => void
  onOpenExpressionBuilder?: (fieldName: string, initialVal: string) => void
  error?: string
}

export const UniversalPropertyField: React.FC<UniversalPropertyFieldProps> = ({
  id,
  label,
  value,
  onChange,
  direction = 'INPUT',
  dataType = 'string',
  editorType = 'text',
  required = false,
  readOnly = false,
  sensitive = false,
  options = [],
  placeholder = '',
  helpText,
  example,
  variables = [],
  argumentsList: _argumentsList = [],
  onEnsureVariable,
  onOpenExpressionBuilder,
  error,
}) => {
  const [showHelp, setShowHelp] = useState(false)
  const [showVarDropdown, setShowVarDropdown] = useState(false)
  const [showCreateVar, setShowCreateVar] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowVarDropdown(false)
      }
    }
    if (showVarDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showVarDropdown])

  // Handle Ctrl+K shortcut for variable creation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      setShowCreateVar(true)
    }
  }

  // Direction chip styling with centralized theme tokens
  const getDirectionBadge = () => {
    switch (direction) {
      case 'OUTPUT':
        return {
          label: 'OUT',
          bg: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
          color: 'var(--accent, #BA9731)',
          border: 'color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
        }
      case 'INOUT':
        return {
          label: 'IN/OUT',
          bg: 'color-mix(in srgb, var(--foreground) 8%, transparent)',
          color: 'var(--foreground)',
          border: 'var(--border)',
        }
      case 'CONFIGURATION':
        return {
          label: 'CFG',
          bg: 'color-mix(in srgb, var(--foreground) 5%, transparent)',
          color: 'var(--text-muted)',
          border: 'var(--border)',
        }
      case 'INPUT':
      default:
        return {
          label: 'IN',
          bg: 'color-mix(in srgb, var(--accent, #BA9731) 8%, transparent)',
          color: 'var(--accent, #BA9731)',
          border: 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
        }
    }
  }

  const badge = getDirectionBadge()
  const strVal = value === undefined || value === null ? '' : String(value)
  const isBoundToVariable =
    (strVal.startsWith('${') && strVal.endsWith('}')) ||
    variables.some((v) => v.name === strVal)

  const handleSelectVariable = (varName: string) => {
    if (direction === 'OUTPUT') {
      onChange(varName)
    } else {
      onChange(`\${${varName}}`)
    }
    setShowVarDropdown(false)
  }

  const handleCreateAndBind = (newVar: UniversalVariableDef) => {
    if (onEnsureVariable) {
      onEnsureVariable(newVar)
    }
    if (direction === 'OUTPUT') {
      onChange(newVar.name)
    } else {
      onChange(`\${${newVar.name}}`)
    }
  }

  return (
    <div style={{ marginBottom: '10px', position: 'relative' }} onKeyDown={handleKeyDown}>
      {/* Label Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '4px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <label
            htmlFor={`field-${id}`}
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--foreground)',
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
            }}
          >
            {label}
            {required && <span style={{ color: 'var(--status-danger)' }}>*</span>}
          </label>

          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              padding: '1px 5px',
              borderRadius: '3px',
              background: badge.bg,
              color: badge.color,
              border: `1px solid ${badge.border}`,
              letterSpacing: '0.04em',
            }}
            title={`Parameter Direction: ${direction}`}
          >
            {badge.label}
          </span>

          {helpText && (
            <button
              type="button"
              onClick={() => setShowHelp(!showHelp)}
              style={{
                background: 'none',
                border: 'none',
                padding: '1px',
                cursor: 'pointer',
                color: showHelp ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                display: 'flex',
                alignItems: 'center',
              }}
              title="Click for contextual help"
            >
              <HelpCircle size={12} />
            </button>
          )}
        </div>

        {/* Compact Right-Aligned Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {/* Variable Picker Adornment [x] */}
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setShowVarDropdown(!showVarDropdown)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                padding: '2px 5px',
                fontSize: '10px',
                fontWeight: 600,
                borderRadius: '3px',
                border: isBoundToVariable ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
                background: isBoundToVariable ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, var(--card))' : 'var(--card)',
                color: isBoundToVariable ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              title="Select Variable (or Ctrl+K to create new)"
            >
              <Variable size={11} />
              <span>{direction === 'OUTPUT' ? 'Target' : '{x}'}</span>
              <ChevronDown size={9} />
            </button>

            {/* Variable Dropdown */}
            {showVarDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '4px',
                  width: '240px',
                  maxHeight: '260px',
                  background: 'var(--card)',
                  borderRadius: '6px',
                  boxShadow: 'var(--shadow-card)',
                  border: '1px solid var(--border)',
                  zIndex: 50,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Create Variable Shortcut */}
                <button
                  type="button"
                  onClick={() => {
                    setShowVarDropdown(false)
                    setShowCreateVar(true)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    background: 'var(--bg-element)',
                    border: 'none',
                    borderBottom: '1px solid var(--border)',
                    color: 'var(--accent, #BA9731)',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Plus size={12} />
                    New Variable...
                  </span>
                  <span style={{ fontSize: '9px', color: 'var(--muted-foreground)', fontFamily: 'monospace' }}>Ctrl+K</span>
                </button>

                {/* Variable List */}
                <div style={{ overflowY: 'auto', maxHeight: '200px', padding: '3px 0' }}>
                  {variables.length === 0 ? (
                    <div style={{ padding: '10px', textAlign: 'center', fontSize: '11px', color: 'var(--muted-foreground)' }}>
                      No variables defined in Workbench
                    </div>
                  ) : (
                    variables.map((v) => (
                      <button
                        key={v.id || v.name}
                        type="button"
                        onClick={() => handleSelectVariable(v.name)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          padding: '5px 10px',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          fontSize: '11px',
                          color: 'var(--foreground)',
                          textAlign: 'left',
                          fontFamily: 'monospace',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--density-hover-bg)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {v.name}
                        </span>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', background: 'var(--bg-element)', padding: '1px 4px', borderRadius: '3px' }}>
                          {v.type}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Expression Editor Adornment f(x) */}
          {direction !== 'OUTPUT' && onOpenExpressionBuilder && (
            <button
              type="button"
              onClick={() => onOpenExpressionBuilder(id, strVal)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                padding: '2px 5px',
                fontSize: '10px',
                fontWeight: 600,
                borderRadius: '3px',
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--muted-foreground)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              title="Open Expression Builder"
            >
              <Code size={11} />
              <span>f(x)</span>
            </button>
          )}
        </div>
      </div>

      {/* Contextual Help Popover */}
      {showHelp && helpText && (
        <div
          style={{
            padding: '6px 8px',
            marginBottom: '6px',
            borderRadius: '4px',
            background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
            border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, var(--border))',
            fontSize: '11px',
            color: 'var(--foreground)',
            lineHeight: 1.4,
          }}
        >
          <div>{helpText}</div>
          {example && (
            <div style={{ marginTop: '4px', color: 'var(--accent, #BA9731)' }}>
              <strong>Example:</strong>{' '}
              <code style={{ background: 'var(--bg-element)', padding: '1px 4px', borderRadius: '3px' }}>{example}</code>
            </div>
          )}
        </div>
      )}

      {/* Input Field Rendering */}
      <div style={{ position: 'relative' }}>
        {editorType === 'boolean' ? (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 8px',
              borderRadius: '4px',
              border: '1px solid var(--border)',
              background: 'var(--bg-element)',
              cursor: 'pointer',
              fontSize: '11px',
              color: 'var(--foreground)',
            }}
          >
            <input
              type="checkbox"
              id={`field-${id}`}
              checked={Boolean(value)}
              disabled={readOnly}
              onChange={(e) => onChange(e.target.checked)}
              style={{ width: '14px', height: '14px', cursor: 'pointer' }}
            />
            <span>{value ? 'True (Enabled)' : 'False (Disabled)'}</span>
          </label>
        ) : editorType === 'select' ? (
          <select
            id={`field-${id}`}
            value={strVal}
            disabled={readOnly}
            onChange={(e) => onChange(e.target.value)}
            style={{
              width: '100%',
              padding: '5px 8px',
              fontSize: '11px',
              borderRadius: '4px',
              border: error ? '1px solid var(--status-danger)' : '1px solid var(--border)',
              background: 'var(--card)',
              outline: 'none',
              color: 'var(--foreground)',
            }}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : editorType === 'textarea' ? (
          <textarea
            id={`field-${id}`}
            rows={3}
            value={strVal}
            readOnly={readOnly}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 8px',
              fontSize: '11px',
              fontFamily: 'monospace',
              borderRadius: '4px',
              border: error ? '1px solid var(--status-danger)' : '1px solid var(--border)',
              outline: 'none',
              background: readOnly ? 'var(--bg-element)' : 'var(--card)',
              color: 'var(--foreground)',
              resize: 'vertical',
            }}
          />
        ) : (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              id={`field-${id}`}
              type={sensitive && !showPassword ? 'password' : 'text'}
              value={strVal}
              readOnly={readOnly}
              placeholder={placeholder || (direction === 'OUTPUT' ? 'Select or type target variable...' : 'Enter value or expression...')}
              onChange={(e) => onChange(e.target.value)}
              style={{
                width: '100%',
                padding: '5px 8px',
                paddingRight: sensitive || strVal ? '48px' : '8px',
                fontSize: '11px',
                fontFamily: isBoundToVariable ? 'monospace' : 'inherit',
                borderRadius: '4px',
                border: error
                  ? '1px solid var(--status-danger)'
                  : isBoundToVariable
                  ? '1px solid var(--accent, #BA9731)'
                  : '1px solid var(--border)',
                outline: 'none',
                background: isBoundToVariable
                  ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))'
                  : readOnly
                  ? 'var(--bg-element)'
                  : 'var(--card)',
                color: isBoundToVariable ? 'var(--accent, #BA9731)' : 'var(--foreground)',
              }}
            />

            <div style={{ position: 'absolute', right: '4px', display: 'flex', alignItems: 'center', gap: '2px' }}>
              {sensitive && (
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '2px',
                    cursor: 'pointer',
                    color: 'var(--muted-foreground)',
                  }}
                  title={showPassword ? 'Hide Secret' : 'Show Secret'}
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              )}

              {strVal && !readOnly && (
                <button
                  type="button"
                  onClick={() => onChange('')}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '2px',
                    cursor: 'pointer',
                    color: 'var(--muted-foreground)',
                  }}
                  title="Clear field"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Validation Error Message */}
      {error && (
        <div style={{ marginTop: '3px', fontSize: '10px', color: 'var(--status-danger)', display: 'flex', alignItems: 'center', gap: '3px' }}>
          <AlertCircle size={11} />
          <span>{error}</span>
        </div>
      )}

      {/* Inline Create Variable Dialog */}
      <CreateVariableDialog
        isOpen={showCreateVar}
        onClose={() => setShowCreateVar(false)}
        existingVariables={variables}
        initialName={direction === 'OUTPUT' ? `${id.replace(/_output$/, '')}Result` : ''}
        initialType={dataType}
        onSaveAndBind={handleCreateAndBind}
      />
    </div>
  )
}
