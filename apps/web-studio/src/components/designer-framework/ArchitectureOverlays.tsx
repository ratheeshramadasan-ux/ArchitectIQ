import React from 'react'
import {
  Network,
  Shield,
  GitBranch,
  RotateCcw,
  Server,
  Layers,
} from 'lucide-react'

export type ArchitectureOverlayType =
  | 'dependencies'
  | 'security'
  | 'lineage'
  | 'reliability'
  | 'topology'

export interface ArchitectureOverlaysProps {
  activeOverlay: ArchitectureOverlayType | null
  onToggleOverlay: (type: ArchitectureOverlayType) => void
  canvasNodesCount?: number
}

export const ArchitectureOverlaysBar: React.FC<ArchitectureOverlaysProps> = ({
  activeOverlay,
  onToggleOverlay,
}) => {
  const overlays: Array<{
    id: ArchitectureOverlayType
    label: string
    icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>
    description: string
  }> = [
    {
      id: 'dependencies',
      label: 'System Dependencies',
      icon: Network,
      description: 'Upstream services, APIs, databases, and message broker links',
    },
    {
      id: 'security',
      label: 'Security Boundaries',
      icon: Shield,
      description: 'Authentication zones, trust boundaries, and PII masking status',
    },
    {
      id: 'lineage',
      label: 'Data Lineage',
      icon: GitBranch,
      description: 'Variable propagation, payload schemas, and data lifecycle paths',
    },
    {
      id: 'reliability',
      label: 'Reliability & Resilience',
      icon: RotateCcw,
      description: 'Retry policies, timeouts, circuit breakers, and fallback handlers',
    },
    {
      id: 'topology',
      label: 'Deployment Topology',
      icon: Server,
      description: 'Worker pool distribution, infrastructure targets, and host zones',
    },
  ]

  return (
    <div
      data-testid="architecture-overlays-bar"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 8px',
        borderRadius: 6,
        background: 'color-mix(in srgb, var(--card) 90%, var(--foreground))',
        border: '1px solid var(--border)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
        zIndex: 10,
        fontFamily: 'var(--font-main, inherit)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginRight: 4 }}>
        <Layers size={13} style={{ color: 'var(--accent, #BA9731)' }} />
        <span
          style={{
            fontSize: '0.64rem',
            fontWeight: 800,
            color: 'var(--accent, #BA9731)',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Architect Overlays
        </span>
      </div>

      <div style={{ display: 'inline-flex', gap: 3 }}>
        {overlays.map((ov) => {
          const isActive = activeOverlay === ov.id
          const Icon = ov.icon

          return (
            <button
              key={ov.id}
              type="button"
              data-testid={`overlay-btn-${ov.id}`}
              title={ov.description}
              onClick={() => onToggleOverlay(ov.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 8px',
                borderRadius: 4,
                border: '1px solid',
                borderColor: isActive ? 'var(--accent, #BA9731)' : 'var(--border)',
                background: isActive
                  ? 'color-mix(in srgb, var(--accent, #BA9731) 20%, var(--card))'
                  : 'transparent',
                color: isActive ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                fontSize: '0.64rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.12s ease',
              }}
            >
              <Icon size={11} />
              <span>{ov.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Returns overlay badge metadata for a given canvas node under the active architecture overlay.
 */
export function getArchitectureNodeOverlayBadge(
  node: any,
  overlay: ArchitectureOverlayType | null
): { label: string; color: string; subtext?: string } | null {
  if (!overlay) return null

  const d = node?.data || {}
  const actId = String(d.activity_id || d.nodeType || node.type || '').toUpperCase()

  switch (overlay) {
    case 'dependencies':
      if (actId.includes('HTTP') || actId.includes('REST') || actId.includes('SOAP')) {
        return { label: 'EXT API', color: '#3b82f6', subtext: 'Citibank Payments Core Gateway' }
      }
      if (actId.includes('SQL') || actId.includes('DATABASE')) {
        return { label: 'RDBMS', color: '#10b981', subtext: 'PostgreSQL 16 High-Availability' }
      }
      if (actId.includes('QUEUE') || actId.includes('EVENT')) {
        return { label: 'BROKER', color: '#f59e0b', subtext: 'Kafka Payments Ingestion Cluster' }
      }
      if (actId.includes('FILE') || actId.includes('FOLDER')) {
        return { label: 'STORAGE', color: '#6366f1', subtext: 'Enterprise DFS / Managed Storage' }
      }
      return { label: 'INTERNAL', color: 'var(--muted-foreground)', subtext: 'Temporal Orchestration Engine' }

    case 'security':
      if (actId.includes('CREDENTIAL') || actId.includes('VAULT') || actId.includes('CRYPTO')) {
        return { label: 'ZONE 0 (VAULT)', color: '#ef4444', subtext: 'CyberArk / HashiCorp Vault' }
      }
      if (actId.includes('HTTP') || actId.includes('WEBHOOK')) {
        return { label: 'ZONE 2 (DMZ)', color: '#f97316', subtext: 'OAuth2 PKCE + Strict TLS 1.3' }
      }
      return { label: 'ZONE 1 (CORE)', color: '#10b981', subtext: 'mTLS Internal Trust Boundary' }

    case 'lineage':
      if (actId.includes('START') || actId.includes('TRIGGER')) {
        return { label: 'SOURCE (INBOUND)', color: '#10b981', subtext: 'Payload: { transaction_id, amount }' }
      }
      if (actId.includes('VARIABLE') || actId.includes('MAP') || actId.includes('TRANSFORM')) {
        return { label: 'TRANSFORM', color: '#3b82f6', subtext: 'Lineage: raw_input -> val1, val2' }
      }
      if (actId.includes('END') || actId.includes('TERMINAL')) {
        return { label: 'SINK (OUTBOUND)', color: '#8b5cf6', subtext: 'Return: result -> Caller Contract' }
      }
      return { label: 'PASS-THROUGH', color: 'var(--muted-foreground)', subtext: 'State Preserved' }

    case 'reliability':
      if (actId.includes('DECISION') || actId.includes('SWITCH')) {
        return { label: 'RULE ENGINE', color: '#10b981', subtext: 'Deterministic In-Memory Eval' }
      }
      if (actId.includes('HTTP') || actId.includes('INTEGRATION')) {
        return { label: 'RETRY 3x EXP', color: '#ef4444', subtext: 'Timeout: 30s • Circuit Breaker: 5 errs' }
      }
      return { label: 'TEMPORAL DURABLE', color: '#3b82f6', subtext: 'Zero Data Loss Execution Guarantee' }

    case 'topology':
      if (actId.includes('BROWSER') || actId.includes('DESKTOP') || actId.includes('CAPTURE')) {
        return { label: 'EDGE AGENT', color: '#f59e0b', subtext: 'Windows 11 Dedicated Worker Pool' }
      }
      return { label: 'CLOUD WORKER', color: '#3b82f6', subtext: 'K8s Pod Cluster: us-east-prod' }

    default:
      return null
  }
}
