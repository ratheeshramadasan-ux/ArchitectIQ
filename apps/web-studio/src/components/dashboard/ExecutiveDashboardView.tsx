import React, { useState, useEffect } from 'react'
import {
  FolderClosed,
  PlayCircle,
  Workflow,
  Sparkles,
  Zap,
  Calendar,
  Activity,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Clock,
  Cpu,
  RotateCw,
  Layers,
  DollarSign,
  Database,
  Shield,
  ChevronRight,
  
} from 'lucide-react'

interface ExecutiveDashboardViewProps {
  tenant: string
  token: string
  activeEnv: string
  selectedFolder: any
  onNavigateTab: (masterTab: string, subTab?: string) => void
  showToast: (msg: string, type: 'info' | 'success' | 'error') => void
}

export function ExecutiveDashboardView({
  tenant,
  token,
  activeEnv,
  selectedFolder,
  onNavigateTab,
  showToast,
}: ExecutiveDashboardViewProps) {
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | '90d'>('7d')
  const [includeSubfolders, setIncludeSubfolders] = useState(true)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)
  const [hoveredPoint, setHoveredPoint] = useState<any>(null)

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const folderParam = selectedFolder ? `&folder_id=${selectedFolder.id}` : ''
      const res = await fetch(
        `/api/v1/tenants/${tenant}/dashboard/executive?environment_name=${activeEnv}&time_range=${timeRange}&include_subfolders=${includeSubfolders}${folderParam}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
      if (res.ok) {
        const json = await res.json()
        setData(json)
      } else {
        showToast('Failed to load executive dashboard data', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Error loading dashboard', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [tenant, token, activeEnv, timeRange, includeSubfolders, selectedFolder])

  const renderIcon = (name: string, size = 15) => {
    switch (name) {
      case 'FolderClosed': return <FolderClosed size={size} color="var(--primary)" />
      case 'PlayCircle': return <PlayCircle size={size} color="#10b981" />
      case 'Workflow': return <Workflow size={size} color="#3b82f6" />
      case 'Sparkles': return <Sparkles size={size} color="#8b5cf6" />
      case 'Zap': return <Zap size={size} color="#f59e0b" />
      case 'Calendar': return <Calendar size={size} color="#06b6d4" />
      case 'Activity': return <Activity size={size} color="var(--primary)" />
      case 'CheckCircle2': return <CheckCircle2 size={size} color="#10b981" />
      case 'AlertTriangle': return <AlertTriangle size={size} color="#ef4444" />
      case 'TrendingUp': return <TrendingUp size={size} color="#10b981" />
      case 'Clock': return <Clock size={size} color="#6366f1" />
      case 'Cpu': return <Cpu size={size} color="#ec4899" />
      default: return <Activity size={size} />
    }
  }

  if (loading && !data) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--muted-foreground)' }}>
        <RotateCw size={24} className="spin" style={{ margin: '0 auto 12px', display: 'block' }} />
        <p style={{ fontSize: '0.82rem', fontWeight: 600 }}>Loading Executive Dashboard telemetry...</p>
      </div>
    )
  }

  const kpis = data?.kpis || {}
  const chain = data?.execution_chain || []
  const runtime = data?.runtime_health || {}
  const trends = data?.execution_trends || []
  const processes = data?.process_distribution || []
  const topFailing = data?.top_failing_activities || []
  const events = data?.recent_events || []
  const actionItems = data?.action_center || []

  return (
    <div className="v47-dashboard-container">
      {/* Top Filter Bar */}
      <div className="aiq-glass-panel v47-filter-bar">
        <div className="v47-filter-left">
          <div className="v47-context-pill">
            <span className="v47-dot-live" />
            <span>Scope: <strong>{selectedFolder ? selectedFolder.name : 'All Tenant Folders'}</strong></span>
          </div>
          <div className="v47-env-badge">
            <span className="v47-env-dot" />
            <span>Environment: <strong>{activeEnv}</strong></span>
          </div>
          <label className="v47-subfolders-toggle">
            <input
              type="checkbox"
              checked={includeSubfolders}
              onChange={e => setIncludeSubfolders(e.target.checked)}
            />
            <span>Include Subfolders</span>
          </label>
        </div>

        <div className="v47-filter-right">
          <div className="v47-time-range-group">
            {(['24h', '7d', '30d', '90d'] as const).map(tr => (
              <button
                key={tr}
                type="button"
                className={`v47-time-btn ${timeRange === tr ? 'active' : ''}`}
                onClick={() => setTimeRange(tr)}
              >
                {tr === '24h' ? '24 Hours' : tr === '7d' ? '7 Days' : tr === '30d' ? '30 Days' : '90 Days'}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="v47-btn-icon"
            onClick={fetchDashboardData}
            title="Refresh Dashboard"
          >
            <RotateCw size={13} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {/* 12 Premium Neutral Glass KPI Cards */}
      <div className="v47-kpi-grid">
        {Object.entries(kpis).map(([k, item]: [string, any]) => (
          <div
            key={k}
            className="aiq-glass-panel v47-kpi-card"
            onClick={() => {
              if (k.includes('project')) onNavigateTab('Resources', 'Projects')
              else if (k.includes('flow')) onNavigateTab('Resources', 'Projects')
              else if (k.includes('trigger')) onNavigateTab('Execution & Operations', 'Triggers')
              else if (k.includes('schedule')) onNavigateTab('Execution & Operations', 'Schedules')
              else if (k.includes('worker')) onNavigateTab('Execution & Operations', 'Runtime')
              else if (k.includes('failed')) onNavigateTab('Observability & Diagnostics', 'Errors')
              else onNavigateTab('Execution & Operations', 'Jobs')
            }}
            title={`Click to view details for ${item.title}`}
          >
            <div className="v47-kpi-top">
              <span className="v47-kpi-title">{item.title}</span>
              <div className="v47-kpi-icon-wrap">
                {renderIcon(item.icon, 14)}
              </div>
            </div>
            <div className="v47-kpi-value">{item.value}</div>
            <div className="v47-kpi-bottom">
              {item.previous ? (
                <span className={`v47-kpi-trend ${item.trend.toLowerCase()}`}>
                  {item.trend === 'UP' ? '↑ ' : item.trend === 'DOWN' ? '↓ ' : '• '}
                  {item.previous} vs prev
                </span>
              ) : (
                <span className="v47-kpi-live-tag">Live Telemetry</span>
              )}
              <span className="v47-kpi-drill">
                Explore <ChevronRight size={11} style={{ display: 'inline', verticalAlign: 'middle' }} />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: Process Execution Chain + Action Center */}
      <div className="v47-row-2">
        {/* Process Execution Chain */}
        <div className="aiq-glass-panel v47-chain-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <Activity size={15} color="var(--primary)" />
              <h5>Process Execution Overview</h5>
            </div>
            <span className="v47-badge-neutral">Temporal + LangGraph Chain</span>
          </div>

          <div className="v47-chain-steps">
            {chain.map((step: any, idx: number) => (
              <React.Fragment key={step.stage}>
                <div className="v47-chain-step">
                  <div className="v47-chain-step-top">
                    <span className="v47-step-num">{idx + 1}</span>
                    <span className="v47-step-name">{step.stage}</span>
                    <span className={`v47-step-badge ${String(step.status).toLowerCase()}`}>{step.status}</span>
                  </div>
                  <div className="v47-step-count">{step.count}</div>
                  <div className="v47-step-desc">{step.description}</div>
                  <div className="v47-step-latency">Avg Latency: <strong>{step.avg_latency_ms} ms</strong></div>
                </div>
                {idx < chain.length - 1 && <div className="v47-chain-arrow">➔</div>}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Action Center */}
        <div className="aiq-glass-panel v47-action-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <AlertTriangle size={15} color="#f59e0b" />
              <h5>Action Center</h5>
            </div>
            <span className="v47-badge-warning">{actionItems.length} Pending</span>
          </div>

          <div className="v47-action-list">
            {actionItems.map((act: any) => (
              <div key={act.id} className="v47-action-card">
                <div>
                  <div className="v47-action-title">{act.title}</div>
                  <div className="v47-action-subtitle">{act.subtitle}</div>
                </div>
                <button
                  type="button"
                  className="v47-action-btn"
                  onClick={() => {
                    if (act.target_tab === 'Errors') onNavigateTab('Observability & Diagnostics', 'Errors')
                    else if (act.target_tab === 'Runtime') onNavigateTab('Execution & Operations', 'Runtime')
                    else if (act.target_tab === 'Maintenance') onNavigateTab('Execution & Operations', 'Maintenance')
                  }}
                >
                  {act.action_label}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Execution Trends + Runtime Health */}
      <div className="v47-row-3">
        {/* Execution Trends Chart */}
        <div className="aiq-glass-panel v47-trends-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <TrendingUp size={15} color="#10b981" />
              <h5>Execution Volume & Success Trends</h5>
            </div>
            <div className="v47-chart-legend">
              <span className="v47-legend-item"><span className="v47-legend-dot success" /> Success</span>
              <span className="v47-legend-item"><span className="v47-legend-dot failed" /> Failed</span>
            </div>
          </div>

          {/* SVG Smooth Interactive Trends Chart */}
          <div className="v47-chart-wrap">
            <svg viewBox="0 0 600 180" className="v47-trend-svg">
              {/* Gridlines */}
              <line x1="0" y1="40" x2="600" y2="40" stroke="var(--border)" strokeDasharray="3,3" opacity="0.4" />
              <line x1="0" y1="90" x2="600" y2="90" stroke="var(--border)" strokeDasharray="3,3" opacity="0.4" />
              <line x1="0" y1="140" x2="600" y2="140" stroke="var(--border)" strokeDasharray="3,3" opacity="0.4" />

              {/* Data bars / points */}
              {trends.map((pt: any, i: number) => {
                const x = 50 + i * 80
                const maxVol = Math.max(...trends.map((t: any) => t.volume), 20)
                const barHeight = (pt.volume / maxVol) * 110
                const y = 150 - barHeight
                const succHeight = (pt.success / maxVol) * 110
                const succY = 150 - succHeight

                return (
                  <g key={pt.date} className="v47-chart-col" onMouseEnter={() => setHoveredPoint(pt)} onMouseLeave={() => setHoveredPoint(null)}>
                    {/* Background bar */}
                    <rect x={x - 12} y={y} width="24" height={barHeight} rx="4" fill="color-mix(in srgb, #ef4444 30%, transparent)" />
                    {/* Success fill */}
                    <rect x={x - 12} y={succY} width="24" height={succHeight} rx="4" fill="color-mix(in srgb, var(--primary) 70%, transparent)" />
                    {/* Axis label */}
                    <text x={x} y="170" textAnchor="middle" fontSize="10" fill="var(--muted-foreground)">{pt.date}</text>
                  </g>
                )
              })}
            </svg>

            {hoveredPoint && (
              <div className="v47-chart-tooltip">
                <div><strong>{hoveredPoint.date}</strong></div>
                <div>Volume: {hoveredPoint.volume} runs</div>
                <div style={{ color: '#10b981' }}>Success: {hoveredPoint.success} ({hoveredPoint.success_rate}%)</div>
                <div style={{ color: '#ef4444' }}>Failed: {hoveredPoint.failed}</div>
              </div>
            )}
          </div>
        </div>

        {/* Runtime Fleet Health */}
        <div className="aiq-glass-panel v47-runtime-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <Cpu size={15} color="#ec4899" />
              <h5>Runtime Fleet Health</h5>
            </div>
            <button
              type="button"
              className="v47-link-btn"
              onClick={() => onNavigateTab('Execution & Operations', 'Runtime')}
            >
              All Workers →
            </button>
          </div>

          <div className="v47-runtime-stats-grid">
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Healthy Workers</span>
              <span className="v47-rt-val healthy">{runtime.healthy_workers}</span>
            </div>
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Busy Workers</span>
              <span className="v47-rt-val busy">{runtime.busy_workers}</span>
            </div>
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Available Slots</span>
              <span className="v47-rt-val slots">{runtime.available_slots} / {runtime.total_slots}</span>
            </div>
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Queue Backlog</span>
              <span className="v47-rt-val queue">{runtime.queue_backlog}</span>
            </div>
          </div>

          {/* Utilization Gauges */}
          <div className="v47-gauge-group">
            <div className="v47-gauge-item">
              <div className="v47-gauge-header">
                <span>CPU Fleet Utilization</span>
                <strong>{runtime.cpu_utilization_pct}%</strong>
              </div>
              <div className="v47-progress-track">
                <div className="v47-progress-fill" style={{ width: `${runtime.cpu_utilization_pct}%`, background: 'var(--primary)' }} />
              </div>
            </div>

            <div className="v47-gauge-item">
              <div className="v47-gauge-header">
                <span>Memory Allocation</span>
                <strong>{runtime.memory_utilization_pct}%</strong>
              </div>
              <div className="v47-progress-track">
                <div className="v47-progress-fill" style={{ width: `${runtime.memory_utilization_pct}%`, background: '#3b82f6' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Execution Distribution by Process + Top Failing Activities */}
      <div className="v47-row-4">
        {/* Process Distribution */}
        <div className="aiq-glass-panel v47-proc-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <Layers size={15} color="#8b5cf6" />
              <h5>Executions by Business Process</h5>
            </div>
            <span className="v47-badge-neutral">{processes.length} Processes</span>
          </div>

          <div className="v47-process-list">
            {processes.map((proc: any) => (
              <div
                key={proc.process}
                className="v47-process-row"
                onClick={() => onNavigateTab('Dashboard', 'Process View')}
                title="Click to view process execution graph"
              >
                <div className="v47-proc-info">
                  <div className="v47-proc-title-wrap">
                    {proc.category === 'Payments' ? <DollarSign size={13} color="#10b981" /> :
                     proc.category === 'Trade Finance' ? <Layers size={13} color="#3b82f6" /> :
                     proc.category === 'Treasury' ? <Database size={13} color="#f59e0b" /> :
                     <Shield size={13} color="#8b5cf6" />}
                    <strong>{proc.process}</strong>
                  </div>
                  <span className="v47-proc-sub">{proc.executions} Executions • {proc.percentage}% of total</span>
                </div>
                <div className="v47-proc-right">
                  <span className="v47-proc-success-pill">{proc.success_rate}% Success</span>
                  <ChevronRight size={13} color="var(--muted-foreground)" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Failing Activities Table */}
        <div className="aiq-glass-panel v47-failures-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <AlertTriangle size={15} color="#ef4444" />
              <h5>Top Failing Activities</h5>
            </div>
            <button
              type="button"
              className="v47-link-btn"
              onClick={() => onNavigateTab('Observability & Diagnostics', 'Errors')}
            >
              Error Workbench →
            </button>
          </div>

          <table className="v47-table">
            <thead>
              <tr>
                <th>Activity</th>
                <th>Process</th>
                <th>Failures</th>
                <th>Category</th>
                <th>Worker</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {topFailing.map((act: any) => (
                <tr key={act.activity_name}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>{act.activity_name}</td>
                  <td>{act.process}</td>
                  <td style={{ color: '#ef4444', fontWeight: 700 }}>{act.failure_count}</td>
                  <td><span className="v47-cat-pill">{act.error_category}</span></td>
                  <td style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>{act.worker}</td>
                  <td>
                    <button
                      type="button"
                      className="v47-btn-table-action"
                      onClick={() => onNavigateTab('Observability & Diagnostics', 'Errors')}
                    >
                      Triage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 5: Live Events Feed */}
      <div className="aiq-glass-panel v47-events-panel">
        <div className="v47-panel-header">
          <div className="v47-panel-title">
            <Clock size={15} color="var(--primary)" />
            <h5>Recent Operational &amp; Audit Events</h5>
          </div>
          <button
            type="button"
            className="v47-link-btn"
            onClick={() => onNavigateTab('Observability & Diagnostics', 'Events & History')}
          >
            Full Event Explorer →
          </button>
        </div>

        <div className="v47-events-feed">
          {events.map((evt: any) => (
            <div key={evt.id} className="v47-event-item">
              <span className={`v47-event-dot ${evt.severity.toLowerCase()}`} />
              <div className="v47-event-content">
                <span className="v47-event-type">{evt.type}</span>
                <span className="v47-event-msg">{evt.message}</span>
                <span className="v47-event-corr">Corr: {evt.correlation_id}</span>
              </div>
              <span className="v47-event-time">{evt.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
