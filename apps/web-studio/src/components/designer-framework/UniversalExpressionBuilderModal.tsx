import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  Code,
  Calculator,
  Search,
  CheckCircle2,
  AlertCircle,
  Copy,
  Plus,
  X,
  Check,
  HelpCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import {
  UNIVERSAL_FUNCTION_LIBRARY,
  UNIVERSAL_FUNCTION_CATEGORIES,
  type FunctionCategory,
  type FunctionDefinition,
} from './UniversalFunctionRegistry'
import {
  UniversalExpressionEvaluator,
  type EvaluationResult,
} from './UniversalExpressionEvaluator'

export interface UniversalExpressionBuilderModalProps {
  isOpen: boolean
  fieldName: string
  fieldLabel?: string
  initialValue: string
  studioName?: string
  availableVariables?: Array<{
    id: string
    name: string
    type: string
    defaultValue?: any
    isSecret?: boolean
    description?: string
  }>
  availableAssets?: Array<{
    id: string
    name: string
    type: string
    value?: string
  }>
  onApply: (appliedValue: string) => void
  onClose: () => void
}

export type EntryMode = 'literal' | 'reference' | 'expression'

export const UniversalExpressionBuilderModal: React.FC<UniversalExpressionBuilderModalProps> = ({
  isOpen,
  fieldName,
  fieldLabel,
  initialValue,
  studioName = 'Flow Studio',
  availableVariables = [],
  availableAssets = [],
  onApply,
  onClose,
}) => {
  const [isMaximized, setIsMaximized] = useState(false)

  // Determine initial entry mode based on value structure
  const [entryMode, setEntryMode] = useState<EntryMode>(() => {
    if (!initialValue) return 'literal'
    const trimmed = String(initialValue).trim()
    if (trimmed.startsWith('={') || /^[A-Z_]+\(/.test(trimmed)) return 'expression'
    if (trimmed.includes('${') || /\b(TO_STRING|SUM|CONCAT|IF|MIN|MAX|NOW|FORMAT|ROUND|FLOOR)\b/i.test(trimmed)) return 'expression'
    if (trimmed.startsWith('${') && trimmed.endsWith('}')) return 'reference'
    return 'literal'
  })

  // Expression buffer - starts empty unless user passed existing value (no dummy defaults)
  const [expression, setExpression] = useState<string>(() => {
    let clean = String(initialValue || '')
    if (clean.startsWith('={') && clean.endsWith('}')) {
      clean = clean.slice(2, -1).trim()
    }
    return clean || ''
  })

  // Reference mode selected item
  const [selectedReference, setSelectedReference] = useState<string>(() => {
    const trimmed = String(initialValue || '').trim()
    if (trimmed.startsWith('${') && trimmed.endsWith('}')) {
      return trimmed.slice(2, -1)
    }
    return availableVariables[0]?.name ? availableVariables[0].name : ''
  })

  // Category and Search state
  const [selectedCategory, setSelectedCategory] = useState<FunctionCategory>('All')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedFunction, setSelectedFunction] = useState<FunctionDefinition>(
    UNIVERSAL_FUNCTION_LIBRARY[0] // Default: SUM
  )

  // Copy feedback
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null)

  // Test Console state - no dummy mock records
  const [testVariables, setTestVariables] = useState<Record<string, any>>({})

  // Function arguments builder state (initially empty arguments)
  const [functionArgs, setFunctionArgs] = useState<Record<string, string>>({})
  const [activeArgHelp, setActiveArgHelp] = useState<string | null>(null)
  const [isFunctionHelpOpen, setIsFunctionHelpOpen] = useState<boolean>(false)

  useEffect(() => {
    const initArgs: Record<string, string> = {}
    if (selectedFunction && selectedFunction.parameters) {
      selectedFunction.parameters.forEach((p) => {
        initArgs[p.name] = ''
      })
    }
    setFunctionArgs(initArgs)
    setActiveArgHelp(null)
    setIsFunctionHelpOpen(false)
  }, [selectedFunction])

  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Sync test variables when availableVariables prop changes (only real user variables, no fabricated test data)
  useEffect(() => {
    if (availableVariables.length > 0) {
      setTestVariables((prev) => {
        const next = { ...prev }
        availableVariables.forEach((v) => {
          next[v.name] = v.defaultValue ?? ''
          next[`Flow.${v.name}`] = v.defaultValue ?? ''
        })
        return next
      })
    }
  }, [availableVariables])

  // Filtered function catalogue
  const filteredFunctions = useMemo(() => {
    return UNIVERSAL_FUNCTION_LIBRARY.filter((fn) => {
      const matchCategory = selectedCategory === 'All' || fn.category === selectedCategory
      if (!matchCategory) return false

      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      return (
        fn.name.toLowerCase().includes(q) ||
        fn.description.toLowerCase().includes(q) ||
        fn.syntax.toLowerCase().includes(q) ||
        (fn.tags && fn.tags.some((t) => t.toLowerCase().includes(q)))
      )
    })
  }, [selectedCategory, searchQuery])

  // Live Evaluator
  const evaluator = useMemo(() => {
    const assetsMap: Record<string, any> = {}
    availableAssets.forEach((a) => {
      assetsMap[a.name] = a.value || `[Asset Content: ${a.name}]`
    })
    return new UniversalExpressionEvaluator(testVariables, assetsMap)
  }, [testVariables, availableAssets])

  // Live evaluation result
  const evalResult: EvaluationResult = useMemo(() => {
    return evaluator.evaluate(expression)
  }, [evaluator, expression])

  // Insert token at cursor or append
  const insertToken = (token: string) => {
    if (textareaRef.current) {
      const el = textareaRef.current
      const start = el.selectionStart || 0
      const end = el.selectionEnd || 0
      const updated = expression.substring(0, start) + token + expression.substring(end)
      setExpression(updated)
      setTimeout(() => {
        el.focus()
        el.setSelectionRange(start + token.length, start + token.length)
      }, 0)
    } else {
      setExpression((prev) => (prev ? `${prev} ${token}` : token))
    }
  }

  // Copy helper
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopyFeedback(label)
    setTimeout(() => setCopyFeedback(null), 2000)
  }

  // Handle Apply
  const handleApplyFinal = () => {
    if (entryMode === 'literal') {
      onApply(expression)
    } else if (entryMode === 'reference') {
      onApply(`\${${selectedReference}}`)
    } else {
      const trimmed = expression.trim()
      let formatted = trimmed
      if (trimmed.startsWith('={')) {
        formatted = trimmed
      } else if (trimmed.includes('${') || trimmed.includes('&') || trimmed.includes('+') || !/^[A-Z_]+\(/.test(trimmed)) {
        formatted = trimmed
      } else if (/^[A-Z_]+\(/.test(trimmed)) {
        formatted = `={${trimmed}}`
      }
      onApply(formatted)
    }
    onClose()
  }

  // Keyboard shortcuts: Escape to close, Ctrl+Enter to apply
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        handleApplyFinal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, handleApplyFinal, onClose])

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="universal-expression-builder-modal"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isMaximized ? 0 : 20,
        fontFamily: 'var(--font-main, Inter, sans-serif)',
      }}
    >
      <div
        style={{
          width: isMaximized ? '100vw' : '92vw',
          maxWidth: isMaximized ? '100vw' : 1260,
          height: isMaximized ? '100vh' : '88vh',
          maxHeight: isMaximized ? '100vh' : '92vh',
          background: 'var(--card, #1A1A1A)',
          border: isMaximized ? 'none' : '1.5px solid var(--accent, #BA9731)',
          borderRadius: isMaximized ? 0 : 12,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: 'var(--foreground, #FFFFFF)',
          transition: 'all 0.15s ease',
        }}
      >
        {/* 1. MODAL HEADER */}
        <div
          style={{
            padding: '12px 20px',
            borderBottom: '1px solid var(--border, #333)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card, #1A1A1A))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'var(--accent, #BA9731)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#000',
              }}
            >
              <Calculator size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, letterSpacing: '-0.01em' }}>
                  Universal Expression Builder & Function Library
                </h2>
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(186, 151, 49, 0.18)',
                    color: 'var(--accent, #BA9731)',
                    border: '1px solid rgba(186, 151, 49, 0.3)',
                  }}
                >
                  {studioName}
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground, #888)', marginTop: 2 }}>
                Target Parameter: <strong style={{ color: 'var(--foreground)' }}>{fieldLabel || fieldName}</strong> ({fieldName})
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              data-testid="expression-builder-maximize-btn"
              onClick={() => setIsMaximized((m) => !m)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted-foreground, #888)',
                cursor: 'pointer',
                padding: 6,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title={isMaximized ? 'Restore Window (Esc)' : 'Maximize Window'}
            >
              {isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              type="button"
              data-testid="expression-builder-close-btn"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted-foreground, #888)',
                cursor: 'pointer',
                padding: 6,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Close builder (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 2. THREE-ENTRY-MODE SELECTOR */}
        <div
          style={{
            padding: '10px 20px',
            borderBottom: '1px solid var(--border, #333)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--muted-foreground)' }}>
              Entry Mode:
            </span>
            <div
              style={{
                display: 'inline-flex',
                background: 'var(--background, #121212)',
                borderRadius: 6,
                padding: 2,
                border: '1px solid var(--border, #333)',
              }}
            >
              {[
                { id: 'literal', label: 'Literal Value', desc: 'Fixed constant' },
                { id: 'reference', label: 'Variable / Asset Reference', desc: 'Select identifier' },
                { id: 'expression', label: 'Expression f(x)', desc: 'Calculated formula' },
              ].map((m) => {
                const isSel = entryMode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`entry-mode-btn-${m.id}`}
                    onClick={() => setEntryMode(m.id as EntryMode)}
                    style={{
                      border: 'none',
                      background: isSel ? 'var(--accent, #BA9731)' : 'transparent',
                      color: isSel ? '#000' : 'var(--muted-foreground)',
                      fontWeight: isSel ? 800 : 500,
                      fontSize: '0.68rem',
                      padding: '4px 12px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    title={m.desc}
                  >
                    {m.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>
            {entryMode === 'literal'
              ? 'Plain string, numeric, or JSON literal'
              : entryMode === 'reference'
              ? 'Bound directly to dynamic variable or approved asset'
              : 'Evaluated dynamically by ArchitectIQ Deterministic AST Engine'}
          </div>
        </div>

        {/* 3. MODAL BODY */}
        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: '14px 20px' }}>
          {/* REFERENCE MODE VIEW */}
          {entryMode === 'reference' && (
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                background: 'var(--background, #121212)',
                border: '1px solid var(--border, #333)',
                borderRadius: 8,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                Select Bound Variable or Asset Reference
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {/* Workflow Variables */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700 }}>
                    Workflow Variables ({availableVariables.length})
                  </label>
                  <select
                    size={6}
                    value={selectedReference.startsWith('Asset:') ? '' : selectedReference}
                    onChange={(e) => setSelectedReference(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--card)',
                      color: 'var(--foreground)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: 6,
                      fontSize: '0.75rem',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {availableVariables.map((v) => (
                      <option key={v.id} value={`Flow.${v.name}`}>
                        {v.name} ({v.type})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Approved Assets */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700 }}>
                    Approved Assets ({availableAssets.length})
                  </label>
                  <select
                    size={6}
                    value={selectedReference.startsWith('Asset:') ? selectedReference : ''}
                    onChange={(e) => setSelectedReference(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--card)',
                      color: 'var(--foreground)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: 6,
                      fontSize: '0.75rem',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {availableAssets.map((a) => (
                      <option key={a.id} value={`Asset:${a.name}`}>
                        {a.name} ({a.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>Synthesized Binding:</span>
                <code
                  style={{
                    background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                    color: 'var(--accent, #BA9731)',
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontSize: '0.75rem',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                  }}
                >
                  ${`{${selectedReference}}`}
                </code>
              </div>
            </div>
          )}

          {/* LITERAL & EXPRESSION MODE VIEW - 2-COLUMN RESPONSIVE LAYOUT */}
          {entryMode !== 'reference' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(420px, 1.2fr) minmax(440px, 1.25fr)',
                gap: 16,
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              {/* LEFT COLUMN: FORMULA EDITOR & LIVE AST EVALUATION */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  minHeight: 0,
                  height: '100%',
                }}
              >
                {/* FORMULA BAR & MONOSPACE TEXTAREA */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    flex: 1,
                    minHeight: 0,
                    background: 'var(--background, #121212)',
                    border: '1px solid var(--border, #333)',
                    borderRadius: 8,
                    padding: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <label style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--foreground)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Code size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                      <span>Expression Composition Canvas</span>
                    </label>

                    {/* QUICK INSERTS BAR */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {/* Insert Variable Dropdown */}
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            insertToken(`\${${e.target.value}}`)
                            e.target.value = ''
                          }
                        }}
                        style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          border: '1px solid var(--border, #444)',
                          background: 'var(--card, #222)',
                          color: 'var(--foreground, #FFF)',
                          fontSize: '0.64rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">(x) Insert Variable...</option>
                        {availableVariables.map((v) => (
                          <option key={v.id || v.name} value={v.name}>
                            {v.name} ({v.type})
                          </option>
                        ))}
                      </select>

                      {/* Insert Asset Dropdown */}
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            insertToken(`\${Asset:${e.target.value}}`)
                            e.target.value = ''
                          }
                        }}
                        style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          border: '1px solid var(--border, #444)',
                          background: 'var(--card, #222)',
                          color: 'var(--foreground, #FFF)',
                          fontSize: '0.64rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">🏷️ Insert Asset...</option>
                        {availableAssets.map((a) => (
                          <option key={a.id || a.name} value={a.name}>
                            {a.name} ({a.type})
                          </option>
                        ))}
                      </select>

                      {/* Quick Function Buttons */}
                      <button
                        type="button"
                        onClick={() => insertToken('IF()')}
                        style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'var(--background)',
                          border: '1px solid var(--border)',
                          color: 'var(--accent, #BA9731)',
                          fontSize: '0.64rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        IF
                      </button>
                      <button
                        type="button"
                        onClick={() => insertToken('SUM()')}
                        style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'var(--background)',
                          border: '1px solid var(--border)',
                          color: 'var(--accent, #BA9731)',
                          fontSize: '0.64rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        SUM
                      </button>
                      <button
                        type="button"
                        onClick={() => insertToken('CONCAT()')}
                        style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'var(--background)',
                          border: '1px solid var(--border)',
                          color: 'var(--accent, #BA9731)',
                          fontSize: '0.64rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        CONCAT
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpression('')}
                        style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--muted-foreground)',
                          fontSize: '0.64rem',
                          cursor: 'pointer',
                        }}
                        title="Clear formula bar"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div style={{ position: 'relative', flex: 1, minHeight: 140, display: 'flex' }}>
                    <textarea
                      ref={textareaRef}
                      data-testid="universal-expression-input"
                      value={expression}
                      onChange={(e) => setExpression(e.target.value)}
                      placeholder='Compose formula, expression, or template string (e.g. ${val1} + 100 or CONCAT("Hello ", ${name}))...'
                      style={{
                        width: '100%',
                        height: '100%',
                        background: 'color-mix(in srgb, var(--card) 60%, var(--background))',
                        color: 'var(--foreground, #FFF)',
                        border: `1.5px solid ${evalResult.valid ? 'var(--border, #444)' : '#ef4444'}`,
                        borderRadius: 8,
                        padding: '12px 14px',
                        fontSize: '0.88rem',
                        fontFamily: 'var(--font-mono, monospace)',
                        resize: 'none',
                        outline: 'none',
                        lineHeight: 1.5,
                        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3)',
                      }}
                    />
                  </div>
                </div>

                {/* LIVE TEST & EVALUATION CONSOLE DOCKED RIGHT UNDER TEXTAREA */}
                <div
                  style={{
                    background: 'var(--background, #121212)',
                    border: `1.5px solid ${evalResult.valid ? 'rgba(16, 185, 129, 0.4)' : '#ef4444'}`,
                    borderRadius: 8,
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                  data-testid="expression-test-console"
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {evalResult.valid ? <CheckCircle2 size={13} color="#10b981" /> : <AlertCircle size={13} color="#ef4444" />}
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: evalResult.valid ? '#10b981' : '#ef4444' }}>
                        {evalResult.valid ? 'Valid Expression (Deterministic AST Preview)' : 'Expression Evaluation Error'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                      <span>Type: <strong style={{ color: 'var(--foreground)' }}>{evalResult.returnType}</strong></span>
                      <span>Duration: <strong style={{ color: 'var(--accent, #BA9731)' }}>{evalResult.durationMs}ms</strong></span>
                      {evalResult.referencedVariables.length > 0 && (
                        <span>
                          Dependencies: <strong style={{ color: 'var(--foreground)' }}>{evalResult.referencedVariables.join(', ')}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Output Value Display */}
                  <div
                    style={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '8px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <span style={{ fontSize: '0.58rem', fontWeight: 800, color: 'var(--muted-foreground)', textTransform: 'uppercase' }}>
                      Evaluated Output Value
                    </span>
                    <span
                      data-testid="evaluated-result-value"
                      style={{
                        fontSize: '0.95rem',
                        fontWeight: 800,
                        fontFamily: 'var(--font-mono)',
                        color: evalResult.valid ? 'var(--foreground)' : '#ef4444',
                        wordBreak: 'break-all',
                        maxHeight: 80,
                        overflowY: 'auto',
                      }}
                    >
                      {evalResult.formattedResult}
                    </span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: FUNCTION CATALOGUE & INTERACTIVE PARAMETER BUILDER */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  minHeight: 0,
                  height: '100%',
                }}
              >
                {/* 1. FUNCTION CATALOGUE BROWSER */}
                <div
                  style={{
                    flex: '1 1 45%',
                    minHeight: 180,
                    background: 'var(--background, #121212)',
                    border: '1px solid var(--border, #333)',
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  {/* Category Filter & Search Header */}
                  <div
                    style={{
                      padding: 10,
                      borderBottom: '1px solid var(--border, #333)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      background: 'color-mix(in srgb, var(--foreground) 3%, var(--background))',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 800 }}>
                        <Calculator size={13} style={{ color: 'var(--accent, #BA9731)' }} />
                        <span>Function Library</span>
                        <span style={{ fontSize: '0.62rem', color: 'var(--accent, #BA9731)', fontWeight: 800 }}>
                          ({filteredFunctions.length} functions)
                        </span>
                      </div>
                      <select
                        data-testid="function-category-select"
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value as FunctionCategory)}
                        style={{
                          background: 'var(--card)',
                          color: 'var(--foreground)',
                          border: '1px solid var(--border)',
                          borderRadius: 4,
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                        }}
                      >
                        {UNIVERSAL_FUNCTION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ position: 'relative' }}>
                      <Search size={12} style={{ position: 'absolute', top: 8, left: 8, color: 'var(--muted-foreground)' }} />
                      <input
                        type="text"
                        data-testid="function-library-search-input"
                        placeholder="Search functions by name, syntax, or tags (e.g. SUM, JSON, DATE)..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{
                          width: '100%',
                          background: 'var(--card)',
                          border: '1px solid var(--border)',
                          borderRadius: 4,
                          padding: '4px 8px 4px 26px',
                          fontSize: '0.7rem',
                          color: 'var(--foreground)',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  {/* Function List */}
                  <div style={{ flex: 1, overflowY: 'auto', padding: 6 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      {filteredFunctions.map((fn) => {
                        const isSelected = selectedFunction.name === fn.name
                        return (
                          <div
                            key={fn.name}
                            data-testid={`function-item-${fn.name}`}
                            onClick={() => setSelectedFunction(fn)}
                            style={{
                              padding: '6px 8px',
                              borderRadius: 6,
                              background: isSelected
                                ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, var(--card))'
                                : 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                              border: `1px solid ${isSelected ? 'var(--accent, #BA9731)' : 'var(--border, #333)'}`,
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 2,
                              transition: 'all 0.12s ease',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.72rem', color: isSelected ? 'var(--accent, #BA9731)' : 'var(--foreground)' }}>
                                {fn.name}
                              </span>
                              <span style={{ fontSize: '0.52rem', padding: '1px 4px', borderRadius: 3, background: 'color-mix(in srgb, var(--foreground) 6%, transparent)', color: 'var(--muted-foreground)' }}>
                                {fn.category}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {fn.syntax}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* 2. FUNCTION DOCUMENTATION & ACTION CARD */}
                <div
                  style={{
                    flex: '1 1 55%',
                    minHeight: 220,
                    background: 'var(--background, #121212)',
                    border: '1px solid var(--border, #333)',
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      padding: '8px 12px',
                      borderBottom: '1px solid var(--border, #333)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'color-mix(in srgb, var(--foreground) 3%, var(--background))',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--accent, #BA9731)' }}>
                        {selectedFunction.name}
                      </span>
                      <button
                        type="button"
                        data-testid="func-help-icon"
                        onClick={() => setIsFunctionHelpOpen((prev) => !prev)}
                        title={`Contextual Help: ${selectedFunction.name}`}
                        style={{
                          background: isFunctionHelpOpen ? 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)' : 'transparent',
                          border: 'none',
                          color: isFunctionHelpOpen ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                          cursor: 'pointer',
                          padding: '1px 3px',
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <HelpCircle size={13} />
                      </button>
                      <span style={{ fontSize: '0.58rem', padding: '1px 6px', borderRadius: 4, background: 'rgba(186, 151, 49, 0.15)', color: 'var(--accent, #BA9731)', fontWeight: 700 }}>
                        {selectedFunction.category}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.6rem', color: 'var(--muted-foreground)', fontWeight: 700 }}>
                      Returns: {selectedFunction.returnType}
                    </span>
                  </div>

                  {/* Function Contextual Help Popover */}
                  {isFunctionHelpOpen && (
                    <div
                      data-testid="func-help-popover"
                      style={{
                        margin: 8,
                        padding: 8,
                        background: 'var(--card, #1c1917)',
                        border: '1.5px solid var(--accent, #BA9731)',
                        borderRadius: 6,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        fontSize: '0.66rem',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 800, color: 'var(--accent, #BA9731)' }}>
                          💡 {selectedFunction.name} Documentation & Reference
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsFunctionHelpOpen(false)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', padding: 0 }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                      <div>
                        <strong>Purpose:</strong> {selectedFunction.description}
                      </div>
                      <div>
                        <strong>Syntax:</strong> <code style={{ color: '#10b981', fontFamily: 'var(--font-mono)' }}>{selectedFunction.syntax}</code>
                      </div>
                      <div>
                        <strong>Return Type & Null-Handling:</strong> Returns <code>{selectedFunction.returnType}</code>. Returns null if any required parameter is null or invalid.
                      </div>
                      <div style={{ background: 'var(--background)', padding: '5px 8px', borderRadius: 4, border: '1px solid var(--border)' }}>
                        <div style={{ fontWeight: 700, color: 'var(--muted-foreground)', fontSize: '0.58rem', textTransform: 'uppercase' }}>Documented Example</div>
                        <code style={{ color: 'var(--foreground)', fontFamily: 'var(--font-mono)' }}>{selectedFunction.example}</code>
                        <div style={{ color: 'var(--accent, #BA9731)', fontWeight: 700, fontSize: '0.62rem' }}>Expected Result: {selectedFunction.exampleResult}</div>
                      </div>
                    </div>
                  )}

                  <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ fontSize: '0.72rem', color: 'var(--foreground)', lineHeight: 1.4, margin: 0 }}>
                      {selectedFunction.description}
                    </p>

                    <div>
                      <div style={{ fontSize: '0.62rem', fontWeight: 800, color: 'var(--muted-foreground)', textTransform: 'uppercase', marginBottom: 3 }}>
                        Syntax
                      </div>
                      <code
                        style={{
                          display: 'block',
                          background: 'var(--card)',
                          padding: '4px 8px',
                          borderRadius: 4,
                          border: '1px solid var(--border)',
                          fontSize: '0.7rem',
                          fontFamily: 'var(--font-mono)',
                          color: '#10b981',
                        }}
                      >
                        {selectedFunction.syntax}
                      </code>
                    </div>

                    {/* Interactive Argument Fields */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
                      <div style={{ fontSize: '0.62rem', fontWeight: 800, color: 'var(--muted-foreground)', textTransform: 'uppercase' }}>
                        Arguments (Initially Blank)
                      </div>
                      {selectedFunction.parameters.length === 0 ? (
                        <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', fontStyle: 'italic' }}>
                          This function takes no arguments.
                        </div>
                      ) : (
                        selectedFunction.parameters.map((param) => (
                          <div key={param.name} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--foreground)' }}>
                                  {param.name} {!param.optional && <span style={{ color: '#ef4444' }}>*</span>}
                                </span>
                                <span style={{ fontSize: '0.56rem', color: 'var(--muted-foreground)', fontStyle: 'italic' }}>
                                  ({param.type})
                                </span>
                                <button
                                  type="button"
                                  data-testid={`arg-help-btn-${param.name}`}
                                  onClick={() => setActiveArgHelp(activeArgHelp === param.name ? null : param.name)}
                                  title={`Help for argument ${param.name}`}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: activeArgHelp === param.name ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                                    cursor: 'pointer',
                                    padding: '1px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                  }}
                                >
                                  <HelpCircle size={11} />
                                </button>
                              </div>

                              {/* Variable picker for this argument */}
                              <select
                                data-testid={`arg-var-picker-${param.name}`}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    setFunctionArgs((prev) => ({ ...prev, [param.name]: `\${${e.target.value}}` }))
                                    e.target.value = ''
                                  }
                                }}
                                style={{
                                  fontSize: '0.58rem',
                                  padding: '1px 5px',
                                  background: 'var(--card)',
                                  color: 'var(--foreground)',
                                  border: '1px solid var(--border)',
                                  borderRadius: 3,
                                  cursor: 'pointer',
                                }}
                              >
                                <option value="">Insert Var...</option>
                                {availableVariables.map((v) => (
                                  <option key={v.id || v.name} value={v.name}>
                                    {v.name} ({v.type})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {activeArgHelp === param.name && (
                              <div
                                data-testid={`arg-help-popover-${param.name}`}
                                style={{
                                  background: 'var(--card)',
                                  border: '1px solid var(--accent, #BA9731)',
                                  borderRadius: 4,
                                  padding: '4px 6px',
                                  fontSize: '0.6rem',
                                  color: 'var(--foreground)',
                                }}
                              >
                                <div><strong>Required Type:</strong> {param.type} ({param.optional ? 'Optional' : 'Required'})</div>
                                <div><strong>Description:</strong> {param.description}</div>
                              </div>
                            )}

                            <input
                              type="text"
                              data-testid={`func-arg-input-${param.name}`}
                              value={functionArgs[param.name] ?? ''}
                              onChange={(e) => setFunctionArgs({ ...functionArgs, [param.name]: e.target.value })}
                              placeholder={`Enter ${param.name}...`}
                              style={{
                                width: '100%',
                                padding: '4px 8px',
                                borderRadius: 4,
                                background: 'var(--card)',
                                border: '1px solid var(--border)',
                                color: 'var(--foreground)',
                                fontSize: '0.68rem',
                                fontFamily: 'var(--font-mono)',
                              }}
                            />
                          </div>
                        ))
                      )}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                      <button
                        type="button"
                        data-testid="btn-insert-function"
                        onClick={() => {
                          const args = selectedFunction.parameters
                            .map((p) => (functionArgs[p.name] ?? '').trim())
                            .filter(Boolean)
                          if (args.length > 0) {
                            insertToken(`${selectedFunction.name}(${args.join(', ')})`)
                          } else {
                            insertToken(`${selectedFunction.name}()`)
                          }
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          padding: '6px 8px',
                          borderRadius: 4,
                          background: 'var(--accent, #BA9731)',
                          color: '#000',
                          border: 'none',
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={11} />
                        Insert Function
                      </button>

                      <button
                        type="button"
                        data-testid="btn-insert-syntax"
                        onClick={() => insertToken(`${selectedFunction.name}()`)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          padding: '6px 8px',
                          borderRadius: 4,
                          background: 'var(--card)',
                          color: 'var(--foreground)',
                          border: '1px solid var(--border)',
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Code size={11} />
                        Insert Blank Template
                      </button>

                      <button
                        type="button"
                        data-testid="btn-copy-expression"
                        onClick={() => handleCopy(selectedFunction.example, 'Expression')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          padding: '4px 6px',
                          borderRadius: 4,
                          background: 'transparent',
                          color: 'var(--muted-foreground)',
                          border: '1px solid var(--border)',
                          fontSize: '0.62rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Copy size={10} />
                        {copyFeedback === 'Expression' ? 'Copied!' : 'Copy Expression'}
                      </button>

                      <button
                        type="button"
                        data-testid="btn-copy-binding"
                        onClick={() => handleCopy(`={${selectedFunction.example}}`, 'Binding')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          padding: '4px 6px',
                          borderRadius: 4,
                          background: 'transparent',
                          color: 'var(--muted-foreground)',
                          border: '1px solid var(--border)',
                          fontSize: '0.62rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Copy size={10} />
                        {copyFeedback === 'Binding' ? 'Copied!' : 'Copy Binding'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 6. MODAL FOOTER */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--border, #333)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span>Safe, sandboxed runtime without arbitrary eval() • Dual TypeScript & Python AST Parity</span>
            <span style={{ opacity: 0.7 }}>•</span>
            <span style={{ color: 'var(--accent, #BA9731)', fontWeight: 600 }}>Ctrl+Enter to Apply • Esc to Cancel</span>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              data-testid="expression-builder-cancel-btn"
              onClick={onClose}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                background: 'transparent',
                border: '1px solid var(--border)',
                color: 'var(--foreground)',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>

            <button
              type="button"
              data-testid="expression-builder-apply-btn"
              onClick={handleApplyFinal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 16px',
                borderRadius: 6,
                background: 'var(--accent, #BA9731)',
                border: 'none',
                color: '#000',
                fontSize: '0.74rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <Check size={13} />
              Apply to Property
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
