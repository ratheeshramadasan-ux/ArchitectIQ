import React, { useState, useEffect } from 'react'
import {
  Info,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  X,
  Clock,
  Sparkles,
} from 'lucide-react'

export interface MessageBoxModalProps {
  isOpen: boolean
  title?: string
  message: string
  icon?: 'INFO' | 'WARNING' | 'ERROR' | 'QUESTION' | string
  buttons?: 'OK' | 'OK_CANCEL' | 'YES_NO' | 'YES_NO_CANCEL' | 'RETRY_CANCEL' | string
  outputVariable?: string
  autoDismissTimeout?: number
  onResolve: (action: string) => void
  onClose?: () => void
}

interface ButtonConfig {
  label: string
  value: string
  variant: 'primary' | 'secondary' | 'outline' | 'danger'
}

export const MessageBoxModal: React.FC<MessageBoxModalProps> = ({
  isOpen,
  title = 'Notification',
  message,
  icon = 'INFO',
  buttons = 'OK',
  outputVariable,
  autoDismissTimeout = 0,
  onResolve,
  onClose,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(autoDismissTimeout)

  // Derive buttons list based on buttons config
  const buttonConfigs: ButtonConfig[] = React.useMemo(() => {
    const bType = String(buttons || 'OK').toUpperCase().replace(/\s+/g, '_').replace(/,/g, '_')
    if (bType.includes('YES') && bType.includes('NO') && bType.includes('CANCEL')) {
      return [
        { label: 'Yes', value: 'Yes', variant: 'primary' },
        { label: 'No', value: 'No', variant: 'secondary' },
        { label: 'Cancel', value: 'Cancel', variant: 'outline' },
      ]
    }
    if (bType.includes('YES') && bType.includes('NO')) {
      return [
        { label: 'Yes', value: 'Yes', variant: 'primary' },
        { label: 'No', value: 'No', variant: 'secondary' },
      ]
    }
    if (bType.includes('RETRY') && bType.includes('CANCEL')) {
      return [
        { label: 'Retry', value: 'Retry', variant: 'primary' },
        { label: 'Cancel', value: 'Cancel', variant: 'secondary' },
      ]
    }
    if (bType.includes('OK') && bType.includes('CANCEL')) {
      return [
        { label: 'OK', value: 'OK', variant: 'primary' },
        { label: 'Cancel', value: 'Cancel', variant: 'secondary' },
      ]
    }
    return [{ label: 'OK', value: 'OK', variant: 'primary' }]
  }, [buttons])

  // Auto Dismiss Timer
  useEffect(() => {
    if (!isOpen || !autoDismissTimeout || autoDismissTimeout <= 0) {
      setSecondsRemaining(0)
      return
    }

    setSecondsRemaining(autoDismissTimeout)
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          // Default resolve on timeout
          const defaultVal = buttonConfigs[0]?.value || 'OK'
          onResolve(defaultVal)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [isOpen, autoDismissTimeout, buttonConfigs, onResolve])

  if (!isOpen) return null

  // Render Dialog Icon
  const renderIcon = () => {
    const iconUpper = String(icon || 'INFO').toUpperCase()
    if (iconUpper.includes('WARN')) {
      return (
        <div
          data-testid="messagebox-icon-warning"
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'rgba(245, 158, 11, 0.15)',
            border: '1.5px solid #f59e0b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#f59e0b',
            flexShrink: 0,
          }}
        >
          <AlertTriangle size={20} />
        </div>
      )
    }
    if (iconUpper.includes('ERR')) {
      return (
        <div
          data-testid="messagebox-icon-error"
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1.5px solid #ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ef4444',
            flexShrink: 0,
          }}
        >
          <AlertCircle size={20} />
        </div>
      )
    }
    if (iconUpper.includes('QUEST') || iconUpper.includes('HELP')) {
      return (
        <div
          data-testid="messagebox-icon-question"
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'rgba(168, 85, 247, 0.15)',
            border: '1.5px solid #a855f7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#a855f7',
            flexShrink: 0,
          }}
        >
          <HelpCircle size={20} />
        </div>
      )
    }
    // Default: INFO
    return (
      <div
        data-testid="messagebox-icon-info"
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          background: 'rgba(14, 165, 233, 0.15)',
          border: '1.5px solid #0ea5e9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#0ea5e9',
          flexShrink: 0,
        }}
      >
        <Info size={20} />
      </div>
    )
  }

  const handleButtonClick = (val: string) => {
    onResolve(val)
  }

  const handleClose = () => {
    if (onClose) {
      onClose()
    } else {
      // If user dismisses via close button, resolve with Cancel if available, or default value
      const cancelBtn = buttonConfigs.find((b) => b.value.toLowerCase() === 'cancel')
      onResolve(cancelBtn ? cancelBtn.value : buttonConfigs[0]?.value || 'OK')
    }
  }

  return (
    <div
      data-testid="messagebox-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
        padding: 16,
        animation: 'fadeIn 0.15s ease-out',
      }}
    >
      <div
        data-testid="messagebox-modal-container"
        role="dialog"
        aria-labelledby="messagebox-title"
        aria-describedby="messagebox-content"
        style={{
          width: '100%',
          maxWidth: 480,
          background: 'var(--card, #1c1917)',
          border: '1.5px solid var(--accent, #BA9731)',
          borderRadius: 12,
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5), 0 0 20px rgba(186, 151, 49, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: 'var(--foreground, #FFFFFF)',
          animation: 'scaleUp 0.15s ease-out',
        }}
      >
        {/* 1. MODAL HEADER */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border, #333)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb, var(--accent, #BA9731) 10%, var(--card, #1c1917))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={15} style={{ color: 'var(--accent, #BA9731)' }} />
            <h3
              id="messagebox-title"
              data-testid="messagebox-modal-title"
              style={{
                fontSize: '0.86rem',
                fontWeight: 800,
                margin: 0,
                letterSpacing: '-0.01em',
                color: 'var(--foreground)',
              }}
            >
              {title}
            </h3>
          </div>

          <button
            type="button"
            data-testid="messagebox-modal-close-btn"
            onClick={handleClose}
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
            title="Dismiss Message Box"
          >
            <X size={16} />
          </button>
        </div>

        {/* 2. AUTO-DISMISS BANNER (If configured) */}
        {autoDismissTimeout > 0 && secondsRemaining > 0 && (
          <div
            data-testid="messagebox-timeout-banner"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 16px',
              background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
              borderBottom: '1px solid color-mix(in srgb, var(--accent, #BA9731) 30%, transparent)',
              fontSize: '0.68rem',
              color: 'var(--accent, #BA9731)',
              fontWeight: 700,
            }}
          >
            <Clock size={12} />
            <span>
              Auto-dismissing in <strong>{secondsRemaining}s</strong> (Default: {buttonConfigs[0]?.label})
            </span>
          </div>
        )}

        {/* 3. MODAL BODY */}
        <div
          id="messagebox-content"
          style={{
            padding: '20px 20px 16px 20px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 16,
          }}
        >
          {renderIcon()}

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div
              data-testid="messagebox-modal-text"
              style={{
                fontSize: '0.84rem',
                lineHeight: 1.5,
                color: 'var(--foreground)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {message || 'Workflow execution step completed.'}
            </div>

            {outputVariable && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '0.62rem',
                  color: 'var(--muted-foreground)',
                  fontFamily: 'var(--font-mono)',
                  marginTop: 4,
                }}
              >
                <span>Result will be assigned to:</span>
                <span
                  style={{
                    padding: '1px 5px',
                    borderRadius: 3,
                    background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                    color: 'var(--accent, #BA9731)',
                    fontWeight: 700,
                  }}
                >
                  {String(outputVariable).replace(/^variables\./, '').replace(/^\$\{|\}$/g, '').trim()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 4. MODAL FOOTER / ACTION BUTTONS */}
        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--border, #333)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 8,
            background: 'color-mix(in srgb, var(--foreground) 2%, var(--card, #1c1917))',
          }}
        >
          {buttonConfigs.map((btn) => {
            const isPrimary = btn.variant === 'primary'
            return (
              <button
                key={btn.value}
                type="button"
                data-testid={`messagebox-btn-${btn.value.toLowerCase()}`}
                onClick={() => handleButtonClick(btn.value)}
                style={{
                  padding: '7px 18px',
                  borderRadius: 6,
                  border: isPrimary
                    ? 'none'
                    : '1px solid var(--border, #444)',
                  background: isPrimary
                    ? 'var(--accent, #BA9731)'
                    : 'var(--card, #262626)',
                  color: isPrimary ? '#000' : 'var(--foreground, #FFF)',
                  fontWeight: isPrimary ? 800 : 600,
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: isPrimary
                    ? '0 2px 8px rgba(186, 151, 49, 0.4)'
                    : 'none',
                }}
              >
                {btn.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
