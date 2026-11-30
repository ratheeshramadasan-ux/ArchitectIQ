import React, { useState, useMemo } from 'react'
import {
  Variable,
  Search,
  X,
  Check,
  Code,
  ArrowRightLeft,
} from 'lucide-react'
import type { UniversalVariableDef, UniversalArgumentDef } from './UniversalVariablesEditor'

export interface VariableArgumentPickerModalProps {
  isOpen: boolean
  onClose: () => void
  variables: UniversalVariableDef[]
  argumentsList?: UniversalArgumentDef[]
  activeNodeId?: string
  initialFilter?: 'ALL' | 'VARIABLES' | 'ARGUMENTS' | 'GLOBAL'
  onSelect: (expression: string) => void
}

export const VariableArgumentPickerModal: React.FC<VariableArgumentPickerModalProps> = ({
  isOpen,
  onClose,
  variables,
  argumentsList = [],
  activeNodeId: _activeNodeId,
  initialFilter = 'ALL',
  onSelect,
}) => {
  const [search, setSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'VARIABLES' | 'ARGUMENTS' | 'GLOBAL'>(initialFilter)
  const [selectedItem, setSelectedItem] = useState<{
    name: string
    type: string
    category: 'variable' | 'argument'
    scope?: string
    direction?: string
    description?: string
  } | null>(null)

  React.useEffect(() => {
    if (isOpen) {
      setScopeFilter(initialFilter)
    }
  }, [isOpen, initialFilter])

  const items = useMemo(() => {
    const list: Array<{
      name: string
      type: string
      category: 'variable' | 'argument'
      scope?: string
      direction?: string
      description?: string
      expression: string
    }> = []

    for (const v of variables) {
      list.push({
        name: v.name,
        type: v.type,
        category: 'variable',
        scope: v.scope || 'FLOW',
        description: v.description,
        expression: `\${${v.name}}`,
      })
    }

    for (const a of argumentsList) {
      list.push({
        name: a.name,
        type: a.type,
        category: 'argument',
        direction: a.direction || 'IN',
        description: a.description,
        expression: `\${arguments.${a.name}}`,
      })
    }

    return list
  }, [variables, argumentsList])

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (scopeFilter === 'VARIABLES' && item.category !== 'variable') return false
      if (scopeFilter === 'ARGUMENTS' && item.category !== 'argument') return false
      if (scopeFilter === 'GLOBAL' && item.scope !== 'GLOBAL' && item.scope !== 'ORGANIZATION') return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return item.name.toLowerCase().includes(q) || (item.description || '').toLowerCase().includes(q)
      }
      return true
    })
  }, [items, scopeFilter, search])

  if (!isOpen) return null

  const handleConfirmSelect = () => {
    if (selectedItem) {
      const expr = selectedItem.category === 'argument'
        ? `\${arguments.${selectedItem.name}}`
        : `\${${selectedItem.name}}`
      onSelect(expr)
      onClose()
    }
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
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={onClose}
    >
      <div
        data-testid="variable-argument-picker-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 580,
          maxHeight: '80vh',
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: 'var(--font-main)',
          color: 'var(--foreground)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderBottom: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'var(--accent, #BA9731)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <Code size={16} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>Expression & Variable Picker (F2)</div>
              <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)' }}>
                Select an in-scope variable, argument, or secret to bind to the active expression
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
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

        {/* Toolbar & Filter Tabs */}
        <div
          style={{
            padding: '10px 16px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          }}
        >
          {/* Search Input */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 10px',
              borderRadius: 6,
              background: 'var(--background)',
              border: '1px solid var(--border)',
            }}
          >
            <Search size={14} style={{ color: 'var(--muted-foreground)' }} />
            <input
              type="text"
              autoFocus
              data-testid="f2-picker-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search variables, arguments, types, or descriptions..."
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--foreground)',
                fontSize: '0.74rem',
                width: '100%',
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Scope Filter Tabs */}
          <div style={{ display: 'flex', gap: 6 }}>
            {(['ALL', 'VARIABLES', 'ARGUMENTS', 'GLOBAL'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                data-testid={`f2-filter-tab-${tab.toLowerCase()}`}
                onClick={() => setScopeFilter(tab)}
                style={{
                  padding: '3px 8px',
                  borderRadius: 4,
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: scopeFilter === tab ? 'var(--accent, #BA9731)' : 'var(--border)',
                  background:
                    scopeFilter === tab
                      ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)'
                      : 'transparent',
                  color: scopeFilter === tab ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                }}
              >
                {tab === 'ALL'
                  ? `All Items (${items.length})`
                  : tab === 'VARIABLES'
                  ? `Variables (${variables.length})`
                  : tab === 'ARGUMENTS'
                  ? `Arguments (${argumentsList.length})`
                  : 'Global / Org'}
              </button>
            ))}
          </div>
        </div>

        {/* List of Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {filteredItems.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.74rem' }}>
              No variables or arguments found matching your filter.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isSelected = selectedItem?.name === item.name && selectedItem?.category === item.category
              return (
                <div
                  key={`${item.category}-${item.name}`}
                  data-testid={`f2-picker-item-${item.name}`}
                  onClick={() => setSelectedItem(item)}
                  onDoubleClick={() => {
                    setSelectedItem(item)
                    handleConfirmSelect()
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: isSelected
                      ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)'
                      : 'transparent',
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--accent, #BA9731)' : 'transparent',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'color-mix(in srgb, var(--foreground) 4%, transparent)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'transparent'
                    }
                  }}
                >
                  {/* Category Icon */}
                  <div style={{ color: item.category === 'argument' ? '#06b6d4' : 'var(--accent, #BA9731)' }}>
                    {item.category === 'argument' ? <ArrowRightLeft size={14} /> : <Variable size={14} />}
                  </div>

                  {/* Name and Details */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}>
                        {item.name}
                      </span>
                      <span
                        style={{
                          fontSize: '0.58rem',
                          padding: '1px 5px',
                          borderRadius: 3,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          background: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                          color: 'var(--muted-foreground)',
                        }}
                      >
                        {item.type}
                      </span>
                      {item.direction && (
                        <span
                          style={{
                            fontSize: '0.56rem',
                            padding: '1px 4px',
                            borderRadius: 3,
                            fontWeight: 800,
                            background: item.direction === 'IN' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                            color: item.direction === 'IN' ? '#3b82f6' : '#10b981',
                          }}
                        >
                          {item.direction}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.description}
                      </div>
                    )}
                  </div>

                  {/* Expression Badge */}
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.64rem',
                      color: 'var(--accent, #BA9731)',
                      background: 'color-mix(in srgb, var(--accent, #BA9731) 10%, transparent)',
                      padding: '2px 6px',
                      borderRadius: 4,
                    }}
                  >
                    {item.expression}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            borderTop: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
          }}
        >
          <div style={{ fontSize: '0.66rem', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>Tip: Press <strong>Enter</strong> or double-click to insert</span>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '6px 12px',
                borderRadius: 5,
                border: '1px solid var(--border)',
                background: 'transparent',
                color: 'var(--foreground)',
                fontSize: '0.72rem',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="f2-picker-insert-btn"
              disabled={!selectedItem}
              onClick={handleConfirmSelect}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 14px',
                borderRadius: 5,
                border: 'none',
                background: selectedItem ? 'var(--accent, #BA9731)' : 'var(--border)',
                color: selectedItem ? '#000' : 'var(--muted-foreground)',
                fontWeight: 700,
                fontSize: '0.72rem',
                cursor: selectedItem ? 'pointer' : 'not-allowed',
              }}
            >
              <Check size={13} />
              <span>Insert Binding</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
