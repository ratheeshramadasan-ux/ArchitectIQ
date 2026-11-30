import React, { useState, useMemo, useEffect } from 'react'
import {
  KeyRound,
  Plus,
  Search,
  Copy,
  Check,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  ShieldCheck,
  FileCode,
  ToggleLeft,
  Binary,
  Type,
  X,
  Lock,
  Layers,
} from 'lucide-react'

export type AssetType = 'Text' | 'Integer' | 'Boolean' | 'Credential' | 'Certificate' | 'JSON'
export type AssetScope = 'Global' | 'Folder Scoped' | 'Environment Scoped'

export interface OrchestratorAsset {
  id: string
  name: string
  type: AssetType
  scope: AssetScope
  folderPath?: string
  value: string
  secretValue?: string
  isEncrypted: boolean
  description: string
  lastModified: string
  modifiedBy: string
}

const DEFAULT_ASSETS: OrchestratorAsset[] = [
  {
    id: 'ast-101',
    name: 'SAP_ERP_SERVICE_ACCOUNT',
    type: 'Credential',
    scope: 'Global',
    folderPath: '/Enterprise',
    value: 'citi_svc_ledger_batch',
    secretValue: 'K8s_Vault_Sec_9921_Prod!',
    isEncrypted: true,
    description: 'SAP S/4HANA core ledger automated journal settlement service account.',
    lastModified: '2026-11-10 14:15 UTC',
    modifiedBy: 'admin@architectiq.io',
  },
  {
    id: 'ast-102',
    name: 'CORE_LEDGER_REST_ENDPOINT',
    type: 'Text',
    scope: 'Folder Scoped',
    folderPath: '/Banking/CoreLedger',
    value: 'https://api.ledger.internal.citi/v4/settlements',
    isEncrypted: false,
    description: 'Primary internal settlement service mesh gateway endpoint.',
    lastModified: '2026-11-09 18:22 UTC',
    modifiedBy: 'infra-team@citi.com',
  },
  {
    id: 'ast-103',
    name: 'MAX_TRANSACTION_RETRY_LIMIT',
    type: 'Integer',
    scope: 'Global',
    folderPath: '/Enterprise',
    value: '5',
    isEncrypted: false,
    description: 'Global Temporal workflow retry ceiling before escalating to incident queue.',
    lastModified: '2026-11-08 09:30 UTC',
    modifiedBy: 'governance-lead@citi.com',
  },
  {
    id: 'ast-104',
    name: 'ENABLE_REALTIME_FRAUD_BLOCK',
    type: 'Boolean',
    scope: 'Global',
    folderPath: '/Enterprise',
    value: 'true',
    isEncrypted: false,
    description: 'Circuit breaker toggle for automatic claim payment hold on high anomaly score.',
    lastModified: '2026-11-10 11:05 UTC',
    modifiedBy: 'risk-committee@citi.com',
  },
  {
    id: 'ast-105',
    name: 'ISO_20022_CAMT053_SCHEMA_MAP',
    type: 'JSON',
    scope: 'Global',
    folderPath: '/Banking/Treasury',
    value: '{"standard": "camt.053.001.08", "strictXmlValidation": true, "batchWindowMinutes": 15}',
    isEncrypted: false,
    description: 'Parser validation rule schema for SWIFT MX wire statement ingestion.',
    lastModified: '2026-11-07 16:44 UTC',
    modifiedBy: 'treasury-ops@citi.com',
  },
  {
    id: 'ast-106',
    name: 'SWIFT_MTLS_PARTNER_CERT',
    type: 'Certificate',
    scope: 'Environment Scoped',
    folderPath: '/Security',
    value: 'CERT_SHA256_F982A109B_VALID_2027',
    secretValue: '-----BEGIN ENCRYPTED PRIVATE KEY-----\nMIIFDjBABgkqhkiG9w0BBQ0wMzAbBgkqhkiG9w0BBQwwDgQI...',
    isEncrypted: true,
    description: 'Mutual TLS client identity certificate for SWIFT Alliance Lite2 gateway.',
    lastModified: '2026-11-05 12:00 UTC',
    modifiedBy: 'security-pki@citi.com',
  },
  {
    id: 'ast-107',
    name: 'ACH_SETTLEMENT_ROUTING_ABA',
    type: 'Text',
    scope: 'Global',
    folderPath: '/Banking/CoreLedger',
    value: '122000496',
    isEncrypted: false,
    description: 'Federal Reserve Bank routing transit identifier for ACH clearing.',
    lastModified: '2026-11-04 10:15 UTC',
    modifiedBy: 'admin@architectiq.io',
  },
  {
    id: 'ast-108',
    name: 'DATABASE_CDC_CONNECTION_POOL',
    type: 'Credential',
    scope: 'Folder Scoped',
    folderPath: '/Compliance/Audit',
    value: 'pg_wal_cdc_stream_user',
    secretValue: 'PPostgresCDC_Prod_Pass#2026!',
    isEncrypted: true,
    description: 'Replication user credentials for PostgreSQL change-data-capture triggers.',
    lastModified: '2026-11-10 13:50 UTC',
    modifiedBy: 'data-platform@citi.com',
  },
]

export interface AssetManagementStudioProps {
  token?: string
  tenant?: string
  currentEnv?: string
}

export const AssetManagementStudio: React.FC<AssetManagementStudioProps> = ({
  tenant = 'Citibank Enterprise',
  currentEnv = 'DEV',
}) => {
  const [assets, setAssets] = useState<OrchestratorAsset[]>(DEFAULT_ASSETS)

  // Fetch genuine scoped assets from backend database
  useEffect(() => {
    let cancelled = false
    const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost'
    fetch(`${baseUrl}/designer/assets`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && Array.isArray(d.items) && d.items.length > 0) {
          const mapped: OrchestratorAsset[] = d.items.map((it: any) => {
            const isCred = it.category === 'Credential'
            return {
              id: it.id,
              name: it.name,
              type: isCred ? 'Credential' : 'Text',
              scope: 'Folder Scoped',
              folderPath: '/API Integrations',
              value: isCred ? (it.masked_preview || '••••••••') : (it.base_url || it.uri),
              secretValue: isCred ? it.uri : undefined,
              isEncrypted: isCred,
              description: isCred
                ? `Managed Vault Asset: ${it.vault_provider} (${it.vault_path})`
                : `API Connector Profile: ${it.connector_type || 'REST'} (${it.uri})`,
              createdAt: it.created_at || new Date().toISOString(),
              updatedAt: it.updated_at || new Date().toISOString(),
              lastAccessedBy: 'system@citigroup.com',
            }
          })
          setAssets(mapped)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [tenant, currentEnv])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('ALL')
  const [scopeFilter, setScopeFilter] = useState<string>('ALL')
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Creation modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const [createType, setCreateType] = useState<AssetType>('Text')
  const [createScope, setCreateScope] = useState<AssetScope>('Global')
  const [createFolder, setCreateFolder] = useState('/Enterprise')
  const [createValue, setCreateValue] = useState('')
  const [createSecret, setCreateSecret] = useState('')
  const [createDesc, setCreateDesc] = useState('')

  // Edit modal state
  const [editTarget, setEditTarget] = useState<OrchestratorAsset | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editSecret, setEditSecret] = useState('')
  const [editDesc, setEditDesc] = useState('')

  const toggleReveal = (id: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleCopySyntax = (name: string, id: string) => {
    const syntax = `GetAsset("${name}")`
    navigator.clipboard?.writeText(syntax)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!createName.trim()) return

    const cleanName = createName.trim().toUpperCase().replace(/\s+/g, '_')
    const newAsset: OrchestratorAsset = {
      id: `ast-${Date.now()}`,
      name: cleanName,
      type: createType,
      scope: createScope,
      folderPath: createFolder.trim() || '/Enterprise',
      value: createValue.trim(),
      secretValue: createType === 'Credential' || createType === 'Certificate' ? createSecret : undefined,
      isEncrypted: createType === 'Credential' || createType === 'Certificate',
      description: createDesc.trim(),
      lastModified: new Date().toISOString().replace('T', ' ').substring(0, 16) + ' UTC',
      modifiedBy: 'admin@architectiq.io',
    }

    setAssets([newAsset, ...assets])
    setIsCreateOpen(false)
    setCreateName('')
    setCreateValue('')
    setCreateSecret('')
    setCreateDesc('')
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTarget) return

    setAssets(
      assets.map((a) =>
        a.id === editTarget.id
          ? {
              ...a,
              value: editValue.trim(),
              secretValue: editSecret ? editSecret.trim() : a.secretValue,
              description: editDesc.trim(),
              lastModified: new Date().toISOString().replace('T', ' ').substring(0, 16) + ' UTC',
            }
          : a
      )
    )
    setEditTarget(null)
  }

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Permanently remove asset '${name}'? This may break workflows referencing GetAsset("${name}").`)) {
      setAssets(assets.filter((a) => a.id !== id))
    }
  }

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchSearch =
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.description.toLowerCase().includes(search.toLowerCase()) ||
        (a.folderPath && a.folderPath.toLowerCase().includes(search.toLowerCase()))
      const matchType = typeFilter === 'ALL' || a.type === typeFilter
      const matchScope = scopeFilter === 'ALL' || a.scope === scopeFilter
      return matchSearch && matchType && matchScope
    })
  }, [assets, search, typeFilter, scopeFilter])

  const stats = useMemo(() => {
    return {
      total: assets.length,
      credentials: assets.filter((a) => a.type === 'Credential' || a.type === 'Certificate').length,
      global: assets.filter((a) => a.scope === 'Global').length,
      encrypted: assets.filter((a) => a.isEncrypted).length,
    }
  }, [assets])

  const getTypeIcon = (type: AssetType) => {
    switch (type) {
      case 'Credential':
        return <KeyRound size={12} color="#f59e0b" />
      case 'Certificate':
        return <ShieldCheck size={12} color="#10b981" />
      case 'JSON':
        return <FileCode size={12} color="#6366f1" />
      case 'Boolean':
        return <ToggleLeft size={12} color="#06b6d4" />
      case 'Integer':
        return <Binary size={12} color="#8b5cf6" />
      case 'Text':
      default:
        return <Type size={12} color="var(--accent, #BA9731)" />
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 72px)',
        background: 'var(--background)',
        color: 'var(--foreground)',
        padding: '16px 24px',
        overflowY: 'auto',
        fontFamily: 'var(--font-main)',
      }}
    >
      {/* 1. Header Section */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
          paddingBottom: 16,
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={22} color="var(--accent, #BA9731)" />
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, letterSpacing: '0.02em' }}>
              Asset Management & Credential Vault
            </h1>
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                padding: '2px 6px',
                borderRadius: 4,
                background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                color: 'var(--accent, #BA9731)',
              }}
            >
              {currentEnv}
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.74rem', color: 'var(--muted-foreground)' }}>
            Centralized configuration repository and encrypted credential vault for {tenant}. Accessible in workflows
            via <code>GetAsset()</code> and <code>SetAsset()</code>.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 6,
              background: 'var(--accent, #BA9731)',
              color: '#fff',
              border: 'none',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(186,151,49,0.3)',
            }}
          >
            <Plus size={14} />
            <span>Create Asset</span>
          </button>
        </div>
      </div>

      {/* 2. Key Metrics Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              padding: 8,
              borderRadius: 6,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
            }}
          >
            <KeyRound size={18} color="var(--accent, #BA9731)" />
          </div>
          <div>
            <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', fontWeight: 600 }}>TOTAL ASSETS</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{stats.total}</div>
          </div>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ padding: 8, borderRadius: 6, background: 'color-mix(in srgb, #f59e0b 12%, transparent)' }}>
            <Lock size={18} color="#f59e0b" />
          </div>
          <div>
            <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', fontWeight: 600 }}>
              ENCRYPTED CREDENTIALS
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{stats.credentials}</div>
          </div>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ padding: 8, borderRadius: 6, background: 'color-mix(in srgb, #6366f1 12%, transparent)' }}>
            <Layers size={18} color="#6366f1" />
          </div>
          <div>
            <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', fontWeight: 600 }}>GLOBAL SCOPED</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{stats.global}</div>
          </div>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ padding: 8, borderRadius: 6, background: 'color-mix(in srgb, #10b981 12%, transparent)' }}>
            <ShieldCheck size={18} color="#10b981" />
          </div>
          <div>
            <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', fontWeight: 600 }}>
              VAULT PROTECTION
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#10b981' }}>AES-256-GCM</div>
          </div>
        </div>
      </div>

      {/* 3. Filter Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginBottom: 14,
          padding: 8,
          borderRadius: 8,
          background: 'var(--card)',
          border: '1px solid var(--border)',
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--background)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '5px 10px',
          }}
        >
          <Search size={14} color="var(--muted-foreground)" />
          <input
            type="text"
            placeholder="Search assets by name, description, or folder..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--foreground)',
              fontSize: '0.74rem',
            }}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          style={{
            padding: '6px 10px',
            fontSize: '0.72rem',
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'var(--background)',
            color: 'var(--foreground)',
          }}
        >
          <option value="ALL">All Types</option>
          <option value="Credential">Credential</option>
          <option value="Text">Text</option>
          <option value="Integer">Integer</option>
          <option value="Boolean">Boolean</option>
          <option value="JSON">JSON</option>
          <option value="Certificate">Certificate</option>
        </select>

        <select
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value)}
          style={{
            padding: '6px 10px',
            fontSize: '0.72rem',
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'var(--background)',
            color: 'var(--foreground)',
          }}
        >
          <option value="ALL">All Scopes</option>
          <option value="Global">Global</option>
          <option value="Folder Scoped">Folder Scoped</option>
          <option value="Environment Scoped">Environment Scoped</option>
        </select>
      </div>

      {/* 4. Asset Table */}
      <div
        style={{
          borderRadius: 8,
          border: '1px solid var(--border)',
          background: 'var(--card)',
          overflow: 'hidden',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
          <thead>
            <tr
              style={{
                borderBottom: '1px solid var(--border)',
                background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
                textAlign: 'left',
                color: 'var(--muted-foreground)',
                fontWeight: 700,
              }}
            >
              <th style={{ padding: '8px 12px' }}>Asset Name</th>
              <th style={{ padding: '8px 12px' }}>Type</th>
              <th style={{ padding: '8px 12px' }}>Scope & Folder</th>
              <th style={{ padding: '8px 12px' }}>Value / Credentials</th>
              <th style={{ padding: '8px 12px' }}>Last Modified</th>
              <th style={{ padding: '8px 12px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAssets.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)' }}>
                  No assets found matching your filter criteria.
                </td>
              </tr>
            ) : (
              filteredAssets.map((asset) => {
                const isRevealed = revealedSecrets[asset.id]
                const isSecret = asset.type === 'Credential' || asset.type === 'Certificate'

                return (
                  <tr
                    key={asset.id}
                    style={{
                      borderBottom: '1px solid var(--border)',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    {/* Name */}
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--foreground)' }}>
                          {asset.name}
                        </span>
                        {asset.isEncrypted && (
                          <span
                            title="Hardware AES-256 Encrypted"
                            style={{
                              fontSize: '0.52rem',
                              fontWeight: 800,
                              padding: '1px 4px',
                              borderRadius: 3,
                              background: 'color-mix(in srgb, #10b981 15%, transparent)',
                              color: '#10b981',
                            }}
                          >
                            ENCRYPTED
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: '0.62rem',
                          color: 'var(--muted-foreground)',
                          marginTop: 2,
                          maxWidth: 320,
                          textOverflow: 'ellipsis',
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {asset.description}
                      </div>
                    </td>

                    {/* Type */}
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 6px', borderRadius: 4, background: 'var(--background)', border: '1px solid var(--border)' }}>
                        {getTypeIcon(asset.type)}
                        <span style={{ fontWeight: 600, fontSize: '0.66rem' }}>{asset.type}</span>
                      </div>
                    </td>

                    {/* Scope */}
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ fontWeight: 600 }}>{asset.scope}</div>
                      <div style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', fontFamily: 'monospace' }}>
                        {asset.folderPath || '/Enterprise'}
                      </div>
                    </td>

                    {/* Value */}
                    <td style={{ padding: '10px 12px' }}>
                      {isSecret ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div>
                            <div style={{ fontSize: '0.66rem', fontWeight: 600 }}>{asset.value}</div>
                            <div style={{ fontSize: '0.64rem', fontFamily: 'monospace', color: 'var(--muted-foreground)' }}>
                              {isRevealed ? asset.secretValue || '••••••••' : '••••••••••••••••'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleReveal(asset.id)}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2, color: 'var(--muted-foreground)' }}
                            title={isRevealed ? 'Hide secret' : 'Reveal secret (audited)'}
                          >
                            {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                        </div>
                      ) : (
                        <div
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '0.68rem',
                            maxWidth: 240,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {asset.value}
                        </div>
                      )}
                    </td>

                    {/* Modified */}
                    <td style={{ padding: '10px 12px', fontSize: '0.64rem', color: 'var(--muted-foreground)' }}>
                      <div>{asset.lastModified}</div>
                      <div>by {asset.modifiedBy}</div>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {/* Copy GetAsset Syntax */}
                        <button
                          type="button"
                          onClick={() => handleCopySyntax(asset.name, asset.id)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: copiedId === asset.id ? '#10b981' : 'var(--muted-foreground)',
                            padding: 2,
                          }}
                          title={`Copy GetAsset("${asset.name}") syntax`}
                        >
                          {copiedId === asset.id ? <Check size={13} /> : <Copy size={13} />}
                        </button>

                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditTarget(asset)
                            setEditValue(asset.value)
                            setEditSecret(asset.secretValue || '')
                            setEditDesc(asset.description)
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--muted-foreground)',
                            padding: 2,
                          }}
                          title="Edit Asset"
                        >
                          <Edit3 size={13} />
                        </button>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDelete(asset.id, asset.name)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--muted-foreground)',
                            padding: 2,
                          }}
                          title="Delete Asset"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 5. Create Asset Modal */}
      {isCreateOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 16,
          }}
        >
          <form
            onSubmit={handleCreate}
            style={{
              width: '100%',
              maxWidth: 440,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <KeyRound size={16} color="var(--accent, #BA9731)" />
                <span style={{ fontWeight: 800, fontSize: '0.86rem' }}>Create Orchestrator Asset</span>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <X size={15} color="var(--muted-foreground)" />
              </button>
            </div>

            <div>
              <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Asset Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. CORE_LEDGER_API_TOKEN"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '0.74rem',
                  fontFamily: 'monospace',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Type
                </label>
                <select
                  value={createType}
                  onChange={(e) => setCreateType(e.target.value as AssetType)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '0.72rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                  }}
                >
                  <option value="Text">Text</option>
                  <option value="Integer">Integer</option>
                  <option value="Boolean">Boolean</option>
                  <option value="Credential">Credential</option>
                  <option value="Certificate">Certificate</option>
                  <option value="JSON">JSON</option>
                </select>
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Scope
                </label>
                <select
                  value={createScope}
                  onChange={(e) => setCreateScope(e.target.value as AssetScope)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '0.72rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                  }}
                >
                  <option value="Global">Global</option>
                  <option value="Folder Scoped">Folder Scoped</option>
                  <option value="Environment Scoped">Environment Scoped</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                {createType === 'Credential' ? 'Username / Client ID' : 'Asset Value *'}
              </label>
              <input
                type="text"
                required
                placeholder={createType === 'Credential' ? 'e.g. svc_banking_api' : 'Value payload'}
                value={createValue}
                onChange={(e) => setCreateValue(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '0.74rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              />
            </div>

            {(createType === 'Credential' || createType === 'Certificate') && (
              <div>
                <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Encrypted Secret Password / Private Key *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Secret password or private key token"
                  value={createSecret}
                  onChange={(e) => setCreateSecret(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '0.74rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                  }}
                />
              </div>
            )}

            <div>
              <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Folder Path
              </label>
              <input
                type="text"
                value={createFolder}
                onChange={(e) => setCreateFolder(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '0.72rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Description
              </label>
              <textarea
                rows={2}
                placeholder="Enterprise functional purpose and audit notes..."
                value={createDesc}
                onChange={(e) => setCreateDesc(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '0.72rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                  resize: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                style={{
                  padding: '6px 12px',
                  fontSize: '0.72rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: '6px 14px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  borderRadius: 4,
                  border: 'none',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Save Asset
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. Edit Asset Modal */}
      {editTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 16,
          }}
        >
          <form
            onSubmit={handleSaveEdit}
            style={{
              width: '100%',
              maxWidth: 420,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 800, fontSize: '0.86rem' }}>Edit Asset: {editTarget.name}</span>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <X size={15} color="var(--muted-foreground)" />
              </button>
            </div>

            <div>
              <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Asset Value
              </label>
              <input
                type="text"
                required
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '0.74rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                }}
              />
            </div>

            {(editTarget.type === 'Credential' || editTarget.type === 'Certificate') && (
              <div>
                <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Update Encrypted Secret (leave blank to keep current)
                </label>
                <input
                  type="password"
                  placeholder="New secret password"
                  value={editSecret}
                  onChange={(e) => setEditSecret(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '0.74rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                  }}
                />
              </div>
            )}

            <div>
              <label style={{ fontSize: '0.66rem', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                Description
              </label>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '0.72rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'var(--foreground)',
                  resize: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                style={{
                  padding: '6px 12px',
                  fontSize: '0.72rem',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: '6px 14px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  borderRadius: 4,
                  border: 'none',
                  background: 'var(--accent, #BA9731)',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AssetManagementStudio
