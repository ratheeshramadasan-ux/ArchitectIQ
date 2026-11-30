import React, { useState } from 'react'
import {
  X,
  Search,
  Check,
  RotateCcw,
  SlidersHorizontal,
  GitFork,
  UserCheck,
  AppWindow,
  Variable,
  FileText,
  Mail,
  Network,
  Database,
  Bot,
  Lock,
  ShieldCheck,
  Code2,
  Terminal,
  Layers,
  BarChart3,
  Sparkles,
} from 'lucide-react'
import {
  STANDARD_TOOLSETS,
  type DesignerMode,
  getDefaultToolsetsForMode,
} from './activityClassification'

export interface ToolsetsModalProps {
  isOpen: boolean
  onClose: () => void
  currentMode: DesignerMode
  enabledToolsets: string[]
  showAdvanced: boolean
  onUpdateToolsets: (toolsets: string[], showAdvanced: boolean) => void
  activityCountsByToolset?: Record<string, number>
}

const TOOLSET_ICON_MAP: Record<string, React.ComponentType<{ size?: number; style?: React.CSSProperties }>> = {
  GitFork,
  UserCheck,
  AppWindow,
  Variable,
  FileText,
  Mail,
  Network,
  Database,
  Bot,
  Lock,
  ShieldCheck,
  Code2,
  Terminal,
  Layers,
  BarChart3,
}

export const ToolsetsModal: React.FC<ToolsetsModalProps> = ({
  isOpen,
  onClose,
  currentMode,
  enabledToolsets,
  showAdvanced,
  onUpdateToolsets,
  activityCountsByToolset = {},
}) => {
  const [search, setSearch] = useState('')

  if (!isOpen) return null

  const filteredToolsets = STANDARD_TOOLSETS.filter((t) => {
    const s = search.toLowerCase()
    return t.name.toLowerCase().includes(s) || t.description.toLowerCase().includes(s)
  })

  const toggleToolset = (id: string) => {
    const next = enabledToolsets.includes(id)
      ? enabledToolsets.filter((t) => t !== id)
      : [...enabledToolsets, id]
    onUpdateToolsets(next, showAdvanced)
  }

  const handleResetDefaults = () => {
    const defaults = getDefaultToolsetsForMode(currentMode)
    onUpdateToolsets(defaults, false)
  }

  const handleEnableAll = () => {
    onUpdateToolsets(
      STANDARD_TOOLSETS.map((t) => t.id),
      showAdvanced
    )
  }

  const handleDisableAll = () => {
    // Keep at least core-flow so canvas palette is not empty
    onUpdateToolsets(['core-flow'], showAdvanced)
  }

  const handleToggleAdvanced = () => {
    onUpdateToolsets(enabledToolsets, !showAdvanced)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(2px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        data-testid="toolsets-modal"
        style={{
          width: 520,
          maxWidth: '92vw',
          maxHeight: '85vh',
          background: 'var(--card, #ffffff)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: 'var(--font-main, inherit)',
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
            background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SlidersHorizontal size={15} style={{ color: 'var(--accent, #BA9731)' }} />
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
                Configure Toolsets
              </div>
              <div style={{ fontSize: '0.70rem', color: 'var(--muted-foreground)' }}>
                Mode: <strong style={{ textTransform: 'capitalize', color: 'var(--foreground)' }}>{currentMode.toLowerCase()}</strong> •{' '}
                <span style={{ color: 'var(--accent, #BA9731)', fontWeight: 600 }}>
                  {enabledToolsets.length} of {STANDARD_TOOLSETS.length} enabled
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-toolsets-modal-btn"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--muted-foreground)',
              cursor: 'pointer',
              padding: 4,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Search & Mode Scope Info */}
        <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 10 }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'color-mix(in srgb, var(--foreground) 4%, var(--card))',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '4px 8px',
            }}
          >
            <Search size={13} style={{ color: 'var(--muted-foreground)' }} />
            <input
              type="text"
              data-testid="toolsets-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search toolsets..."
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                width: '100%',
                fontSize: '0.76rem',
                color: 'var(--foreground)',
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

          {/* Show Advanced Toggle */}
          <button
            type="button"
            data-testid="toggle-show-advanced-btn"
            onClick={handleToggleAdvanced}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              fontSize: '0.72rem',
              fontWeight: 600,
              borderRadius: 6,
              border: '1px solid',
              borderColor: showAdvanced ? 'var(--accent, #BA9731)' : 'var(--border)',
              background: showAdvanced
                ? 'color-mix(in srgb, var(--accent, #BA9731) 14%, var(--card))'
                : 'transparent',
              color: showAdvanced ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
              cursor: 'pointer',
            }}
          >
            <Sparkles size={12} />
            <span>Show Advanced</span>
          </button>
        </div>

        {/* Toolsets List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '8px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {filteredToolsets.map((toolset) => {
            const isEnabled = enabledToolsets.includes(toolset.id)
            const Icon = TOOLSET_ICON_MAP[toolset.iconName] || Layers
            const count = activityCountsByToolset[toolset.id]

            return (
              <div
                key={toolset.id}
                data-testid={`toolset-item-${toolset.id}`}
                onClick={() => toggleToolset(toolset.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid',
                  borderColor: isEnabled ? 'color-mix(in srgb, var(--accent, #BA9731) 30%, var(--border))' : 'var(--border)',
                  background: isEnabled
                    ? 'color-mix(in srgb, var(--accent, #BA9731) 5%, var(--card))'
                    : 'transparent',
                  cursor: 'pointer',
                  userSelect: 'none',
                  transition: 'background 0.1s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Custom Checkbox */}
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 4,
                      border: '1.5px solid',
                      borderColor: isEnabled ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                      background: isEnabled ? 'var(--accent, #BA9731)' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isEnabled && <Check size={11} color="#ffffff" strokeWidth={3} />}
                  </div>

                  <Icon
                    size={15}
                    style={{
                      color: isEnabled ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                      flexShrink: 0,
                    }}
                  />

                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--foreground)' }}>
                      {toolset.name}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)', lineHeight: 1.2 }}>
                      {toolset.description}
                    </div>
                  </div>
                </div>

                {count !== undefined && (
                  <span
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      color: isEnabled ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'color-mix(in srgb, var(--foreground) 5%, transparent)',
                    }}
                  >
                    {count} acts
                  </span>
                )}
              </div>
            )
          })}
        </div>

        {/* Footer Actions */}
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
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              data-testid="toolsets-reset-defaults-btn"
              onClick={handleResetDefaults}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: '0.70rem',
                color: 'var(--foreground)',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={11} />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              data-testid="toolsets-enable-all-btn"
              onClick={handleEnableAll}
              style={{
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: '0.70rem',
                color: 'var(--foreground)',
                cursor: 'pointer',
              }}
            >
              Enable All
            </button>
            <button
              type="button"
              data-testid="toolsets-disable-all-btn"
              onClick={handleDisableAll}
              style={{
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: '0.70rem',
                color: 'var(--foreground)',
                cursor: 'pointer',
              }}
            >
              Disable All
            </button>
          </div>

          <button
            type="button"
            data-testid="toolsets-done-btn"
            onClick={onClose}
            style={{
              background: 'var(--accent, #BA9731)',
              border: 'none',
              borderRadius: 4,
              padding: '5px 12px',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#ffffff',
              cursor: 'pointer',
            }}
          >
            Apply & Close
          </button>
        </div>
      </div>
    </div>
  )
}
