import React, { useState } from 'react'
import {
  Mail,
  Inbox,
  Plus,
  RefreshCw,
} from 'lucide-react'

export interface MailAccount {
  id: string
  name: string
  email: string
  protocol: 'EXCHANGE_GRAPH' | 'IMAP_SMTP' | 'GMAIL_WORKSPACE'
  host: string
  port: number
  status: 'CONNECTED' | 'AUTHENTICATION_REQUIRED' | 'DISCONNECTED'
  inboxCount: number
  lastSync: string
  authMethod: 'OAuth 2.0 (Azure AD)' | 'Service Principal' | 'App Password'
}

const SEED_ACCOUNTS: MailAccount[] = [
  {
    id: 'mail-trade-inbox',
    name: 'Trade Finance Inbound Gateway',
    email: 'trade-finance-inbound@citigroup.internal',
    protocol: 'EXCHANGE_GRAPH',
    host: 'graph.microsoft.com',
    port: 443,
    status: 'CONNECTED',
    inboxCount: 42,
    lastSync: 'Just now',
    authMethod: 'OAuth 2.0 (Azure AD)',
  },
  {
    id: 'mail-claims-support',
    name: 'Claims EDI Processing Queue',
    email: 'edi-claims-processing@citigroup.internal',
    protocol: 'EXCHANGE_GRAPH',
    host: 'graph.microsoft.com',
    port: 443,
    status: 'CONNECTED',
    inboxCount: 18,
    lastSync: '1 min ago',
    authMethod: 'OAuth 2.0 (Azure AD)',
  },
  {
    id: 'mail-notifications-smtp',
    name: 'Operations Outbound SMTP Relay',
    email: 'automation-notifications@citigroup.com',
    protocol: 'IMAP_SMTP',
    host: 'smtp.citigroup.internal',
    port: 587,
    status: 'CONNECTED',
    inboxCount: 0,
    lastSync: '3 mins ago',
    authMethod: 'Service Principal',
  },
]

export const MailManagementStudio: React.FC<{
  token?: string
  tenant?: string
  currentEnv?: string
  onClose?: () => void
}> = ({ currentEnv = 'DEV', tenant = 'Citibank Global' }) => {
  const [accounts, setAccounts] = useState<MailAccount[]>(SEED_ACCOUNTS)
  const [selectedAccountId, setSelectedAccountId] = useState<string>(SEED_ACCOUNTS[0].id)
  const [activeTab, setActiveTab] = useState<'inbox' | 'templates' | 'rules' | 'config'>('inbox')
  const [notification, setNotification] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setNotification(msg)
    setTimeout(() => setNotification(null), 3000)
  }

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0]

  return (
    <div
      data-testid="mail-management-studio"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: 'var(--background)',
        color: 'var(--foreground)',
        fontFamily: 'var(--font-main, Plus Jakarta Sans, sans-serif)',
      }}
    >
      {/* Studio Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          background: 'var(--card)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: 'color-mix(in srgb, #0ea5e9 15%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0ea5e9',
            }}
          >
            <Mail size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Mail Manager &amp; Inbox Automation</h2>
              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 9999,
                  background: 'rgba(16, 185, 129, 0.15)',
                  color: '#10b981',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                }}
              >
                {currentEnv}
              </span>
              <span style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>Tenant: {tenant}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
              Governed enterprise email connectors, Microsoft Graph triggers, attachment extraction, and templated outbound delivery.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => showToast('Synchronized email servers & health checks.')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 6,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              color: 'var(--foreground)',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={13} />
            <span>Test Connection</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const email = prompt('Enter mailbox address (e.g. claims-intake@citigroup.com):')
              if (email && email.trim()) {
                const newAcc: MailAccount = {
                  id: `mail-${Date.now()}`,
                  name: email.split('@')[0],
                  email: email.trim(),
                  protocol: 'EXCHANGE_GRAPH',
                  host: 'graph.microsoft.com',
                  port: 443,
                  status: 'CONNECTED',
                  inboxCount: 0,
                  lastSync: 'Just now',
                  authMethod: 'OAuth 2.0 (Azure AD)',
                }
                setAccounts([newAcc, ...accounts])
                setSelectedAccountId(newAcc.id)
                showToast(`Configured mailbox '${email.trim()}'.`)
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 6,
              background: 'var(--accent, #BA9731)',
              border: 'none',
              color: '#000',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            <span>Connect Mailbox</span>
          </button>
        </div>
      </div>

      {notification && (
        <div
          style={{
            background: '#0ea5e9',
            color: '#fff',
            padding: '4px 16px',
            fontSize: '0.75rem',
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          {notification}
        </div>
      )}

      {/* Main Dual-Pane */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Left Mailbox Accounts */}
        <div
          style={{
            width: 320,
            borderRight: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--card) 95%, transparent)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', fontSize: '0.75rem', fontWeight: 700 }}>
            Configured Mail Accounts ({accounts.length})
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px' }}>
            {accounts.map((acc) => {
              const isSelected = acc.id === selectedAccount.id
              return (
                <div
                  key={acc.id}
                  onClick={() => setSelectedAccountId(acc.id)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 6,
                    marginBottom: 4,
                    cursor: 'pointer',
                    background: isSelected ? 'color-mix(in srgb, #0ea5e9 15%, var(--card))' : 'transparent',
                    border: isSelected ? '1px solid #0ea5e9' : '1px solid transparent',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.80rem', fontWeight: 700, color: 'var(--foreground)' }}>
                      {acc.name}
                    </span>
                    <span
                      style={{
                        fontSize: '0.60rem',
                        fontWeight: 700,
                        padding: '1px 5px',
                        borderRadius: 4,
                        background: 'rgba(16, 185, 129, 0.15)',
                        color: '#10b981',
                      }}
                    >
                      {acc.status}
                    </span>
                  </div>
                  <div style={{ margin: '4px 0 0', fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>
                    <code>{acc.email}</code>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>
                    <span>{acc.protocol}</span>
                    <span>Synced: {acc.lastSync}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Details */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 20px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--card)',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Inbox size={16} style={{ color: '#0ea5e9' }} />
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800, margin: 0 }}>{selectedAccount.name}</h3>
                <span
                  style={{
                    fontSize: '0.60rem',
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(14, 165, 233, 0.15)',
                    color: '#0ea5e9',
                  }}
                >
                  {selectedAccount.protocol}
                </span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
                Host: <code>{selectedAccount.host}:{selectedAccount.port}</code> | Auth: {selectedAccount.authMethod}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 4 }}>
              {(['inbox', 'templates', 'rules', 'config'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 4,
                    border: 'none',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: activeTab === tab ? '#0ea5e9' : 'transparent',
                    color: activeTab === tab ? '#fff' : 'var(--muted-foreground)',
                    textTransform: 'uppercase',
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, padding: 20, overflowY: 'auto' }}>
            {activeTab === 'inbox' && (
              <div>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700 }}>Monitored Inbound Messages</h4>
                <div style={{ padding: 16, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', fontSize: '0.75rem' }}>
                  <p style={{ margin: 0, color: 'var(--muted-foreground)' }}>
                    Listening for incoming messages with trigger binding: <code>TRG_EMAIL_RECEIVED</code>. Unprocessed attachments are automatically extracted and staged into workflow context storage.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'templates' && (
              <div>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700 }}>Templated Outbound Drafts &amp; Notifications</h4>
                <div style={{ padding: 16, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', fontSize: '0.75rem' }}>
                  <p style={{ margin: 0, color: 'var(--muted-foreground)' }}>
                    Available templates: <code>TradeSettlementNotice.html</code>, <code>ClaimAdjudicationReport.html</code>, <code>SLA_EscalationAlert.html</code>.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'rules' && (
              <div>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700 }}>Intelligent Routing &amp; Filtering Rules</h4>
                <div style={{ padding: 16, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', fontSize: '0.75rem' }}>
                  <p style={{ margin: 0, color: 'var(--muted-foreground)' }}>
                    Rule 1: Subject contains <code>[EDI-837D]</code> ➔ Route to <code>Claims Processing Temporal Workflow</code>.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'config' && (
              <div>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700 }}>Connection &amp; Secret Vault Configuration</h4>
                <div style={{ padding: 16, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', fontSize: '0.75rem' }}>
                  <p style={{ margin: 0, color: 'var(--muted-foreground)' }}>
                    Secrets managed in HashiCorp Vault / AWS Secrets Manager reference: <code>vault://citi-tenant/mail/credentials</code>.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
export default MailManagementStudio
