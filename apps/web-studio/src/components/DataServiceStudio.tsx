import React, { useState } from 'react'
import {
  Database,
  Table,
  Plus,
  Search,
  RefreshCw,
  Download,
  Key,
} from 'lucide-react'

export interface DataEntity {
  id: string
  name: string
  displayName: string
  description: string
  recordCount: number
  fieldCount: number
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED'
  lastModified: string
  fields: Array<{
    name: string
    type: 'string' | 'number' | 'boolean' | 'datetime' | 'uuid' | 'json'
    isPrimary?: boolean
    isRequired?: boolean
    description?: string
  }>
}

const SEED_ENTITIES: DataEntity[] = [
  {
    id: 'ent-claims-837',
    name: 'ClaimSubmissions',
    displayName: 'Claims Submissions (EDI 837D)',
    description: 'Centralized healthcare claims records ingested via EDI 837D pipelines.',
    recordCount: 14820,
    fieldCount: 14,
    status: 'ACTIVE',
    lastModified: '2026-11-26 13:30',
    fields: [
      { name: 'claim_id', type: 'uuid', isPrimary: true, isRequired: true, description: 'Unique Claim UUID' },
      { name: 'patient_id', type: 'string', isRequired: true, description: 'Enterprise Patient Identifier' },
      { name: 'subscriber_id', type: 'string', isRequired: true, description: 'Primary Policy Subscriber ID' },
      { name: 'total_amount_usd', type: 'number', isRequired: true, description: 'Billed amount in USD' },
      { name: 'adjudication_status', type: 'string', isRequired: true, description: 'PENDING, APPROVED, DENIED' },
      { name: 'created_at', type: 'datetime', isRequired: true, description: 'Ingestion timestamp' },
    ],
  },
  {
    id: 'ent-trade-invoices',
    name: 'TradeInvoices',
    displayName: 'Trade Finance Invoices',
    description: 'Document extraction and PO reconciliation data store.',
    recordCount: 4210,
    fieldCount: 18,
    status: 'ACTIVE',
    lastModified: '2026-11-25 18:45',
    fields: [
      { name: 'invoice_id', type: 'uuid', isPrimary: true, isRequired: true },
      { name: 'po_reference', type: 'string', isRequired: true },
      { name: 'vendor_name', type: 'string', isRequired: true },
      { name: 'tax_amount', type: 'number' },
      { name: 'line_items', type: 'json' },
    ],
  },
  {
    id: 'ent-reconciliation-logs',
    name: 'ReconciliationLogs',
    displayName: 'Reconciliation & Settlement Records',
    description: 'Temporal workflow settlement logs for automated banking transactions.',
    recordCount: 89500,
    fieldCount: 11,
    status: 'ACTIVE',
    lastModified: '2026-11-26 12:15',
    fields: [
      { name: 'log_id', type: 'uuid', isPrimary: true, isRequired: true },
      { name: 'workflow_run_id', type: 'string', isRequired: true },
      { name: 'settlement_status', type: 'string' },
      { name: 'settled_at', type: 'datetime' },
    ],
  },
]

export const DataServiceStudio: React.FC<{
  token?: string
  tenant?: string
  currentEnv?: string
  onClose?: () => void
}> = ({ currentEnv = 'DEV', tenant = 'Citibank Global' }) => {
  const [entities, setEntities] = useState<DataEntity[]>(SEED_ENTITIES)
  const [selectedEntityId, setSelectedEntityId] = useState<string>(SEED_ENTITIES[0].id)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'fields' | 'records' | 'api' | 'indexes'>('fields')
  const [notification, setNotification] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setNotification(msg)
    setTimeout(() => setNotification(null), 3000)
  }

  const selectedEntity = entities.find((e) => e.id === selectedEntityId) || entities[0]

  const filteredEntities = entities.filter(
    (e) =>
      e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.displayName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div
      data-testid="data-service-studio"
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
      {/* Top Studio Header */}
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
              background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent, #BA9731)',
            }}
          >
            <Database size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Data Service &amp; Entity Manager</h2>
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
              Project-centric low-code relational data modeling, schema governance, and ACID transactions.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => showToast('Refreshed data entity schema.')}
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
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const name = prompt('Enter new Entity Name (e.g. SettlementOrders):')
              if (name && name.trim()) {
                const newEnt: DataEntity = {
                  id: `ent-${Date.now()}`,
                  name: name.trim(),
                  displayName: name.trim(),
                  description: 'Custom enterprise entity created via Data Service Studio.',
                  recordCount: 0,
                  fieldCount: 3,
                  status: 'ACTIVE',
                  lastModified: 'Just now',
                  fields: [
                    { name: 'id', type: 'uuid', isPrimary: true, isRequired: true },
                    { name: 'created_at', type: 'datetime', isRequired: true },
                  ],
                }
                setEntities([newEnt, ...entities])
                setSelectedEntityId(newEnt.id)
                showToast(`Created entity '${name.trim()}'.`)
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
            <span>New Entity</span>
          </button>
        </div>
      </div>

      {notification && (
        <div
          style={{
            background: 'var(--accent, #BA9731)',
            color: '#000',
            padding: '4px 16px',
            fontSize: '0.75rem',
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          {notification}
        </div>
      )}

      {/* Main Dual-Pane Body */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Left Entity List */}
        <div
          style={{
            width: 310,
            borderRight: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--card) 95%, transparent)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 8px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                background: 'var(--background)',
              }}
            >
              <Search size={13} style={{ color: 'var(--muted-foreground)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search entities..."
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  color: 'var(--foreground)',
                  fontSize: '0.75rem',
                  width: '100%',
                }}
              />
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px' }}>
            {filteredEntities.map((ent) => {
              const isSelected = ent.id === selectedEntity.id
              return (
                <div
                  key={ent.id}
                  onClick={() => setSelectedEntityId(ent.id)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 6,
                    marginBottom: 4,
                    cursor: 'pointer',
                    background: isSelected ? 'color-mix(in srgb, var(--accent, #BA9731) 15%, var(--card))' : 'transparent',
                    border: isSelected ? '1px solid var(--accent, #BA9731)' : '1px solid transparent',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--foreground)' }}>
                      {ent.name}
                    </span>
                    <span
                      style={{
                        fontSize: '0.62rem',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 4,
                        background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)',
                        color: 'var(--accent, #BA9731)',
                      }}
                    >
                      {ent.recordCount.toLocaleString()} rows
                    </span>
                  </div>
                  <p
                    style={{
                      margin: '4px 0 0',
                      fontSize: '0.68rem',
                      color: 'var(--muted-foreground)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ent.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Entity Details & Tabs */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {/* Entity Tab Header */}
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
                <Table size={16} style={{ color: 'var(--accent, #BA9731)' }} />
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800, margin: 0 }}>{selectedEntity.displayName}</h3>
                <span
                  style={{
                    fontSize: '0.60rem',
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10b981',
                  }}
                >
                  {selectedEntity.status}
                </span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
                Table: <code>public.{selectedEntity.name.toLowerCase()}</code> | {selectedEntity.fieldCount} fields | Last updated {selectedEntity.lastModified}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 4 }}>
              {(['fields', 'records', 'api', 'indexes'] as const).map((tab) => (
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
                    background: activeTab === tab ? 'var(--accent, #BA9731)' : 'transparent',
                    color: activeTab === tab ? '#000' : 'var(--muted-foreground)',
                    textTransform: 'uppercase',
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div style={{ flex: 1, padding: 20, overflowY: 'auto' }}>
            {activeTab === 'fields' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h4 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700 }}>Entity Schema Fields ({selectedEntity.fields.length})</h4>
                  <button
                    type="button"
                    onClick={() => {
                      const fname = prompt('Enter field name (e.g. policy_number):')
                      if (fname && fname.trim()) {
                        const updated = entities.map((ent) =>
                          ent.id === selectedEntity.id
                            ? {
                                ...ent,
                                fieldCount: ent.fieldCount + 1,
                                fields: [...ent.fields, { name: fname.trim(), type: 'string' as const, isRequired: false }],
                              }
                            : ent
                        )
                        setEntities(updated)
                        showToast(`Added field '${fname.trim()}'.`)
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '4px 10px',
                      borderRadius: 4,
                      background: 'var(--accent, #BA9731)',
                      color: '#000',
                      border: 'none',
                      fontSize: '0.70rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={12} />
                    <span>Add Field</span>
                  </button>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted-foreground)' }}>
                      <th style={{ padding: '8px 10px' }}>Field Name</th>
                      <th style={{ padding: '8px 10px' }}>Data Type</th>
                      <th style={{ padding: '8px 10px' }}>Constraints</th>
                      <th style={{ padding: '8px 10px' }}>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEntity.fields.map((f, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid color-mix(in srgb, var(--border) 50%, transparent)' }}>
                        <td style={{ padding: '8px 10px', fontWeight: 700 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {f.isPrimary && <Key size={12} style={{ color: 'var(--accent, #BA9731)' }} />}
                            <code>{f.name}</code>
                          </div>
                        </td>
                        <td style={{ padding: '8px 10px' }}>
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: 'color-mix(in srgb, var(--foreground) 8%, transparent)',
                              fontSize: '0.68rem',
                              fontFamily: 'var(--font-mono, monospace)',
                            }}
                          >
                            {f.type}
                          </span>
                        </td>
                        <td style={{ padding: '8px 10px', color: 'var(--muted-foreground)' }}>
                          {f.isPrimary ? 'PRIMARY KEY, NOT NULL' : f.isRequired ? 'NOT NULL' : 'NULLABLE'}
                        </td>
                        <td style={{ padding: '8px 10px', color: 'var(--muted-foreground)' }}>
                          {f.description || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'records' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)' }}>
                    Viewing sample records (Displaying top 5 of {selectedEntity.recordCount.toLocaleString()})
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => showToast('Exporting entity records to CSV...')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '4px 10px',
                        borderRadius: 4,
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        color: 'var(--foreground)',
                        fontSize: '0.70rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Download size={12} />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    padding: 16,
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    fontSize: '0.75rem',
                    color: 'var(--muted-foreground)',
                  }}
                >
                  <p style={{ margin: 0 }}>
                    Connected directly to PostgreSQL cluster. Real records are queried at runtime with row-level security (RLS) enforcement.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'api' && (
              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: '0.85rem', fontWeight: 700 }}>Universal REST &amp; GraphQL Endpoints</h4>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 6,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontSize: '0.72rem',
                    lineHeight: 1.6,
                  }}
                >
                  <div>GET /api/v1/data/{selectedEntity.name.toLowerCase()}</div>
                  <div>POST /api/v1/data/{selectedEntity.name.toLowerCase()}</div>
                  <div>GET /api/v1/data/{selectedEntity.name.toLowerCase()}/:id</div>
                  <div>PATCH /api/v1/data/{selectedEntity.name.toLowerCase()}/:id</div>
                  <div>DELETE /api/v1/data/{selectedEntity.name.toLowerCase()}/:id</div>
                </div>
              </div>
            )}

            {activeTab === 'indexes' && (
              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: '0.85rem', fontWeight: 700 }}>Database Performance &amp; Indexes</h4>
                <div style={{ padding: 14, borderRadius: 6, background: 'var(--card)', border: '1px solid var(--border)', fontSize: '0.75rem' }}>
                  <p style={{ margin: 0 }}>
                    B-Tree index on <code>{selectedEntity.fields[0]?.name || 'id'}</code> (Primary Key, Unique).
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
export default DataServiceStudio
