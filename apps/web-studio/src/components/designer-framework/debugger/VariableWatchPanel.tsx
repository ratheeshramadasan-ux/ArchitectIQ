import React, { useState, useMemo } from 'react'
import {
  Search,
  Check,
  Star,
  StarOff,
  ArrowRight,
  Edit2,
  Lock,
  Code,
  Table,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import type { DebugVariable, VariableChangeItem } from './FlowDebugState'
import { UniversalExpressionEvaluator } from '../UniversalExpressionEvaluator'
import { DataTableModalViewer } from './DataTableModalViewer'

export interface VariableWatchPanelProps {
  variables: Record<string, DebugVariable>
  changesInStep: VariableChangeItem[]
  isPaused: boolean
  onUpdateVariableValue?: (varName: string, newValue: any) => void
  onTogglePin?: (varName: string) => void
}

export const VariableWatchPanel: React.FC<VariableWatchPanelProps> = ({
  variables,
  changesInStep,
  isPaused,
  onUpdateVariableValue,
  onTogglePin,
}) => {
  const [changedOnly, setChangedOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedScope, setSelectedScope] = useState<string>('All')
  const [editingVar, setEditingVar] = useState<{ name: string; val: string } | null>(null)
  const [evalExpr, setEvalExpr] = useState('')
  const [expandedObjects, setExpandedObjects] = useState<Record<string, boolean>>({})
  const [selectedTable, setSelectedTable] = useState<{ name: string; data: any[] } | null>(null)

  const varList = useMemo(() => {
    let list = Object.values(variables)
    if (changedOnly) {
      list = list.filter((v) => v.isChanged)
    }
    if (selectedScope !== 'All') {
      list = list.filter((v) => v.scope?.toLowerCase() === selectedScope.toLowerCase())
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          String(v.currentValue).toLowerCase().includes(q) ||
          String(v.type).toLowerCase().includes(q)
      )
    }
    // Sort pinned to top, then alphabetical
    return list.sort((a, b) => {
      if (b.isPinned !== a.isPinned) return (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0)
      return a.name.localeCompare(b.name)
    })
  }, [variables, changedOnly, selectedScope, searchQuery])

  // Real-time expression evaluation against debug variable state
  const evalResult = useMemo(() => {
    if (!evalExpr.trim()) return null
    const varMap: Record<string, any> = {}
    Object.values(variables).forEach((v) => {
      varMap[v.name] = v.currentValue
      const short = v.name.replace(/^(Flow\.|Global\.|Project\.|variables\.)/, '')
      varMap[short] = v.currentValue
    })
    const evaluator = new UniversalExpressionEvaluator(varMap, {})
    return evaluator.evaluate(evalExpr)
  }, [evalExpr, variables])

  const handleSaveEdit = () => {
    if (editingVar) {
      let parsedVal: any = editingVar.val
      try {
        if (!isNaN(Number(parsedVal)) && parsedVal.trim() !== '') {
          parsedVal = Number(parsedVal)
        } else if (parsedVal === 'true') {
          parsedVal = true
        } else if (parsedVal === 'false') {
          parsedVal = false
        }
      } catch {}
      onUpdateVariableValue?.(editingVar.name, parsedVal)
      setEditingVar(null)
    }
  }

  const toggleExpandObject = (name: string) => {
    setExpandedObjects((prev) => ({ ...prev, [name]: !prev[name] }))
  }

  const isTabularData = (val: any, type: string) => {
    if (type?.toLowerCase().includes('datatable') || type?.toLowerCase().includes('table')) return true
    if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object') return true
    if (val && typeof val === 'object' && Array.isArray(val.rows)) return true
    return false
  }

  const extractTableRows = (val: any): any[] => {
    if (Array.isArray(val)) return val
    if (val && typeof val === 'object' && Array.isArray(val.rows)) return val.rows
    return []
  }

  return (
    <div
      data-testid="variable-watch-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 6,
        fontSize: '0.70rem',
        color: 'var(--foreground)',
      }}
    >
      {/* 1. TOP TOOLBAR: Changed only toggle + Scope filter + Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          paddingBottom: 4,
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Changed Only Checkbox */}
          <label
            data-testid="changed-only-toggle"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.66rem',
              color: changedOnly ? 'var(--accent, #BA9731)' : 'var(--foreground)',
            }}
          >
            <input
              type="checkbox"
              checked={changedOnly}
              onChange={(e) => setChangedOnly(e.target.checked)}
              style={{ cursor: 'pointer', accentColor: 'var(--accent, #BA9731)' }}
            />
            <span>Show changed variables only ({Object.values(variables).filter((v) => v.isChanged).length})</span>
          </label>

          {/* Scope Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {['All', 'Flow', 'Global', 'Project', 'Activity'].map((scope) => (
              <button
                key={scope}
                type="button"
                data-testid={`scope-filter-${scope.toLowerCase()}`}
                onClick={() => setSelectedScope(scope)}
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: selectedScope === scope ? 'var(--accent, #BA9731)' : 'var(--border)',
                  background:
                    selectedScope === scope
                      ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)'
                      : 'transparent',
                  color: selectedScope === scope ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                  cursor: 'pointer',
                }}
              >
                {scope}
              </button>
            ))}
          </div>
        </div>

        {/* Search input */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: 'color-mix(in srgb, var(--foreground) 4%, transparent)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            padding: '2px 8px',
            width: 180,
          }}
        >
          <Search size={11} style={{ color: 'var(--muted-foreground)' }} />
          <input
            type="text"
            data-testid="search-variables-input"
            placeholder="Search variables..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '0.64rem',
              color: 'var(--foreground)',
            }}
          />
        </div>
      </div>

      {/* 2. CHANGES IN THIS STEP BOX */}
      {changesInStep.length > 0 && (
        <div
          data-testid="changes-in-step-box"
          style={{
            background: 'color-mix(in srgb, var(--accent, #BA9731) 10%, var(--card))',
            border: '1px solid var(--accent, #BA9731)',
            borderRadius: 5,
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              fontSize: '0.60rem',
              fontWeight: 800,
              color: 'var(--accent, #BA9731)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Step Changes ({changesInStep.length}):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {changesInStep.map((ch, idx) => (
              <div
                key={idx}
                data-testid={`step-change-${ch.name}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 3,
                  padding: '1px 6px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.64rem',
                }}
              >
                <span style={{ fontWeight: 800, color: 'var(--foreground)' }}>{ch.name}:</span>
                <span style={{ color: 'var(--muted-foreground)' }}>{String(ch.before ?? 'null')}</span>
                <ArrowRight size={9} style={{ color: 'var(--accent, #BA9731)' }} />
                <span style={{ fontWeight: 800, color: 'var(--accent, #BA9731)' }}>{String(ch.after)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. VARIABLE WATCH TABLE */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          border: '1px solid var(--border)',
          borderRadius: 6,
          background: 'var(--card)',
        }}
      >
        <table
          data-testid="runtime-variables-table"
          style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.66rem' }}
        >
          <thead>
            <tr
              style={{
                position: 'sticky',
                top: 0,
                borderBottom: '1px solid var(--border)',
                background: 'color-mix(in srgb, var(--card) 95%, #000)',
                color: 'var(--muted-foreground)',
                fontSize: '0.62rem',
                zIndex: 2,
              }}
            >
              <th style={{ width: 28, padding: '5px 6px', textAlign: 'center' }}>Pin</th>
              <th style={{ padding: '5px 8px' }}>Variable</th>
              <th style={{ padding: '5px 8px', width: 70 }}>Type</th>
              <th style={{ padding: '5px 8px', width: 65 }}>Scope</th>
              <th style={{ padding: '5px 8px', width: 85 }}>Previous</th>
              <th style={{ padding: '5px 8px' }}>Current Value</th>
              <th style={{ padding: '5px 8px', width: 70 }}>Status</th>
              <th style={{ padding: '5px 8px', width: 110 }}>Last Modified By</th>
              <th style={{ padding: '5px 8px', width: 75 }}>Time</th>
              <th style={{ width: 50, padding: '5px 6px', textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {varList.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)' }}>
                  No variables match current filter.
                </td>
              </tr>
            ) : (
              varList.map((v) => {
                const isSecret = v.isSecret
                const isTable = isTabularData(v.currentValue, v.type)
                const isObj =
                  v.currentValue && typeof v.currentValue === 'object' && !isTable && !isSecret
                const isExpanded = Boolean(expandedObjects[v.name])
                const displayVal = isSecret
                  ? '••••••••'
                  : isTable
                  ? `DataTable (${extractTableRows(v.currentValue).length} rows)`
                  : typeof v.currentValue === 'object'
                  ? JSON.stringify(v.currentValue)
                  : String(v.currentValue ?? '—')

                const displayPrev = isSecret
                  ? '••••••••'
                  : typeof v.previousValue === 'object'
                  ? JSON.stringify(v.previousValue)
                  : String(v.previousValue ?? '—')

                return (
                  <React.Fragment key={v.name}>
                    <tr
                      data-testid={`var-watch-row-${v.name}`}
                      style={{
                        borderBottom: '1px solid color-mix(in srgb, var(--border) 40%, transparent)',
                        background: v.isChanged
                          ? 'color-mix(in srgb, var(--accent, #BA9731) 14%, var(--card))'
                          : 'transparent',
                        transition: 'background 0.2s ease',
                      }}
                    >
                      {/* Pin column */}
                      <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                        <button
                          type="button"
                          data-testid={`pin-var-${v.name}`}
                          onClick={() => onTogglePin?.(v.name)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: 0,
                            color: v.isPinned ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                          }}
                        >
                          {v.isPinned ? (
                            <Star size={11} fill="var(--accent, #BA9731)" />
                          ) : (
                            <StarOff size={11} />
                          )}
                        </button>
                      </td>

                      {/* Name */}
                      <td style={{ padding: '4px 8px', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          {isSecret && <Lock size={10} style={{ color: '#ef4444' }} />}
                          <span>{v.name}</span>
                        </div>
                      </td>

                      {/* Type */}
                      <td
                        style={{
                          padding: '4px 8px',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--muted-foreground)',
                          fontSize: '0.62rem',
                        }}
                      >
                        {v.type}
                      </td>

                      {/* Scope */}
                      <td style={{ padding: '4px 8px', color: 'var(--muted-foreground)', fontSize: '0.62rem' }}>
                        {v.scope}
                      </td>

                      {/* Previous Value */}
                      <td
                        style={{
                          padding: '4px 8px',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--muted-foreground)',
                          maxWidth: 100,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={displayPrev}
                      >
                        {displayPrev}
                      </td>

                      {/* Current Value */}
                      <td style={{ padding: '4px 8px', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                        {editingVar?.name === v.name ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <input
                              type="text"
                              value={editingVar.val}
                              onChange={(e) => setEditingVar({ name: v.name, val: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEdit()
                                if (e.key === 'Escape') setEditingVar(null)
                              }}
                              autoFocus
                              style={{
                                padding: '1px 4px',
                                fontSize: '0.64rem',
                                fontFamily: 'var(--font-mono)',
                                background: 'var(--background)',
                                border: '1px solid var(--accent, #BA9731)',
                                color: 'var(--foreground)',
                                borderRadius: 3,
                                width: 110,
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              style={{
                                background: 'var(--accent, #BA9731)',
                                border: 'none',
                                color: '#000',
                                padding: '1px 4px',
                                borderRadius: 2,
                                cursor: 'pointer',
                              }}
                            >
                              <Check size={10} />
                            </button>
                          </div>
                        ) : isTable ? (
                          <button
                            type="button"
                            data-testid={`view-table-btn-${v.name}`}
                            onClick={() =>
                              setSelectedTable({
                                name: v.name,
                                data: extractTableRows(v.currentValue),
                              })
                            }
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                              border: '1px solid var(--accent, #BA9731)',
                              color: 'var(--accent, #BA9731)',
                              fontSize: '0.62rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            <Table size={11} />
                            <span>View Table ({extractTableRows(v.currentValue).length} rows)</span>
                          </button>
                        ) : isObj ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <button
                              type="button"
                              onClick={() => toggleExpandObject(v.name)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 2,
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--accent, #BA9731)',
                                cursor: 'pointer',
                                padding: 0,
                                fontSize: '0.64rem',
                              }}
                            >
                              {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                              <span>Object ({Object.keys(v.currentValue || {}).length} keys)</span>
                            </button>
                          </div>
                        ) : (
                          <span
                            style={{
                              color: v.isChanged ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                              maxWidth: 160,
                              display: 'inline-block',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              verticalAlign: 'middle',
                            }}
                            title={displayVal}
                          >
                            {displayVal}
                          </span>
                        )}
                      </td>

                      {/* Status / Changed badge */}
                      <td style={{ padding: '4px 8px' }}>
                        {v.isChanged ? (
                          <span
                            data-testid={`badge-changed-${v.name}`}
                            style={{
                              fontSize: '0.56rem',
                              fontWeight: 900,
                              padding: '1px 5px',
                              borderRadius: 3,
                              background: 'color-mix(in srgb, var(--accent, #BA9731) 25%, transparent)',
                              border: '1px solid var(--accent, #BA9731)',
                              color: 'var(--accent, #BA9731)',
                            }}
                          >
                            MODIFIED
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.56rem', color: 'var(--muted-foreground)' }}>UNMODIFIED</span>
                        )}
                      </td>

                      {/* Last Modified By (Source Activity) */}
                      <td
                        style={{
                          padding: '4px 8px',
                          color: 'var(--muted-foreground)',
                          fontSize: '0.62rem',
                          maxWidth: 110,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={v.sourceActivity || 'Initial Scope'}
                      >
                        {v.sourceActivity || 'Initial Scope'}
                      </td>

                      {/* Time */}
                      <td
                        style={{
                          padding: '4px 8px',
                          color: 'var(--muted-foreground)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.60rem',
                        }}
                      >
                        {v.lastUpdated ? new Date(v.lastUpdated).toLocaleTimeString() : '—'}
                      </td>

                      {/* Action */}
                      <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                        {isPaused && !isTable && !isSecret && (
                          <button
                            type="button"
                            data-testid={`edit-var-${v.name}`}
                            title="Edit variable value in paused state"
                            onClick={() =>
                              setEditingVar({ name: v.name, val: String(v.currentValue ?? '') })
                            }
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--muted-foreground)',
                              cursor: 'pointer',
                              padding: 2,
                            }}
                          >
                            <Edit2 size={11} />
                          </button>
                        )}
                      </td>
                    </tr>

                    {/* Expandable JSON/Object Tree View */}
                    {isObj && isExpanded && (
                      <tr style={{ background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))' }}>
                        <td colSpan={10} style={{ padding: '6px 12px 8px 36px' }}>
                          <pre
                            style={{
                              margin: 0,
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.62rem',
                              lineHeight: 1.4,
                              color: 'var(--foreground)',
                              background: 'var(--background)',
                              border: '1px solid var(--border)',
                              borderRadius: 4,
                              padding: '6px 10px',
                              maxHeight: 180,
                              overflow: 'auto',
                            }}
                          >
                            {JSON.stringify(v.currentValue, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4. REAL-TIME EXPRESSION EVALUATION BAR */}
      <div
        data-testid="expression-evaluation-bar"
        style={{
          border: '1px solid var(--border)',
          borderRadius: 6,
          background: 'var(--card)',
          padding: '6px 10px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent, #BA9731)' }}>
          <Code size={12} />
          <span style={{ fontSize: '0.62rem', fontWeight: 800 }}>EVAL:</span>
        </div>
        <input
          type="text"
          data-testid="eval-expression-input"
          placeholder="Evaluate expression against active variables (e.g. val1 + val2, amount > 1000)..."
          value={evalExpr}
          onChange={(e) => setEvalExpr(e.target.value)}
          style={{
            flex: 1,
            background: 'color-mix(in srgb, var(--foreground) 3%, transparent)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            padding: '3px 8px',
            fontSize: '0.66rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--foreground)',
            outline: 'none',
          }}
        />
        {evalResult && (
          <div
            data-testid="eval-expression-result"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: evalResult.valid
                ? 'color-mix(in srgb, #10b981 12%, var(--card))'
                : 'color-mix(in srgb, #ef4444 12%, var(--card))',
              border: `1px solid ${evalResult.valid ? '#10b981' : '#ef4444'}`,
              borderRadius: 4,
              padding: '2px 8px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.64rem',
            }}
          >
            <span style={{ color: 'var(--muted-foreground)' }}>Result:</span>
            <span
              style={{
                fontWeight: 800,
                color: evalResult.valid ? '#10b981' : '#ef4444',
              }}
            >
              {evalResult.valid ? JSON.stringify(evalResult.result) : `Error: ${evalResult.error}`}
            </span>
            {evalResult.valid && (
              <span style={{ color: 'var(--muted-foreground)', fontSize: '0.58rem' }}>
                ({typeof evalResult.result})
              </span>
            )}
          </div>
        )}
      </div>

      {/* 5. DATA TABLE MODAL VIEWER */}
      {selectedTable && (
        <DataTableModalViewer
          isOpen={Boolean(selectedTable)}
          tableName={selectedTable.name}
          data={selectedTable.data}
          onClose={() => setSelectedTable(null)}
        />
      )}
    </div>
  )
}
