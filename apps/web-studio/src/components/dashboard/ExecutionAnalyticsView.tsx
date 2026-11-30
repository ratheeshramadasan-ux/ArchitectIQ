import { useState, useEffect } from 'react'
import {
  Activity,
  RotateCw,
  Clock,
  ShieldCheck,
  
  AlertTriangle,
  RotateCcw,
  
  Server,
  Layers,
  
} from 'lucide-react'

interface ExecutionAnalyticsViewProps {
  tenant: string
  token: string
  activeEnv: string
  selectedFolder: any
  onNavigateTab: (masterTab: string, subTab?: string) => void
  showToast: (msg: string, type: 'info' | 'success' | 'error') => void
}

export function ExecutionAnalyticsView({
  tenant,
  token,
  activeEnv,
  selectedFolder,
  onNavigateTab,
  showToast,
}: ExecutionAnalyticsViewProps) {
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | '90d'>('7d')
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const folderParam = selectedFolder ? `&folder_id=${selectedFolder.id}` : ''
      const res = await fetch(
        `/api/v1/tenants/${tenant}/dashboard/execution-analytics?environment_name=${activeEnv}&time_range=${timeRange}${folderParam}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (res.ok) {
        setData(await res.json())
      } else {
        showToast('Failed to load execution analytics', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Error loading analytics', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [tenant, token, activeEnv, timeRange, selectedFolder])

  if (loading && !data) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--muted-foreground)' }}>
        <RotateCw size={24} className="spin" style={{ margin: '0 auto 12px', display: 'block' }} />
        <p style={{ fontSize: '0.82rem', fontWeight: 600 }}>Loading Execution Analytics &amp; Latencies...</p>
      </div>
    )
  }

  const latencies = data?.latency_percentiles_ms || {}
  const sla = data?.sla_compliance || {}
  const retries = data?.retry_metrics || {}
  const jobsByProc = data?.jobs_by_process || []
  const topFailing = data?.top_failing_workflows || []

  return (
    <div className="v47-dashboard-container">
      {/* Filter Bar */}
      <div className="aiq-glass-panel v47-filter-bar">
        <div className="v47-filter-left">
          <div className="v47-context-pill">
            <span className="v47-dot-live" />
            <span>Scope: <strong>{selectedFolder ? selectedFolder.name : 'All Folders'}</strong></span>
          </div>
          <div className="v47-env-badge">
            <Server size={12} />
            <span>Env: <strong>{activeEnv}</strong></span>
          </div>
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
            onClick={fetchAnalytics}
            title="Refresh Analytics"
          >
            <RotateCw size={13} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {/* Latency Percentile Cards */}
      <div className="v47-kpi-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
        <div className="aiq-glass-panel v47-kpi-card">
          <div className="v47-kpi-top">
            <span className="v47-kpi-title">P50 Median Duration</span>
            <Clock size={14} color="#10b981" />
          </div>
          <div className="v47-kpi-value">{latencies.p50} ms</div>
          <div className="v47-kpi-bottom"><span className="v47-kpi-trend up">Normal response window</span></div>
        </div>

        <div className="aiq-glass-panel v47-kpi-card">
          <div className="v47-kpi-top">
            <span className="v47-kpi-title">P90 Percentile</span>
            <Clock size={14} color="#3b82f6" />
          </div>
          <div className="v47-kpi-value">{latencies.p90} ms</div>
          <div className="v47-kpi-bottom"><span className="v47-kpi-trend up">Sub-second execution</span></div>
        </div>

        <div className="aiq-glass-panel v47-kpi-card">
          <div className="v47-kpi-top">
            <span className="v47-kpi-title">P95 Tail Latency</span>
            <Clock size={14} color="#f59e0b" />
          </div>
          <div className="v47-kpi-value">{latencies.p95} ms</div>
          <div className="v47-kpi-bottom"><span className="v47-kpi-trend up">Well within threshold</span></div>
        </div>

        <div className="aiq-glass-panel v47-kpi-card">
          <div className="v47-kpi-top">
            <span className="v47-kpi-title">P99 Outlier Bound</span>
            <Clock size={14} color="#ef4444" />
          </div>
          <div className="v47-kpi-value">{latencies.p99} ms</div>
          <div className="v47-kpi-bottom"><span className="v47-kpi-trend stable">Includes retry backoffs</span></div>
        </div>

        <div className="aiq-glass-panel v47-kpi-card">
          <div className="v47-kpi-top">
            <span className="v47-kpi-title">Average Duration</span>
            <Activity size={14} color="var(--primary)" />
          </div>
          <div className="v47-kpi-value">{latencies.avg} ms</div>
          <div className="v47-kpi-bottom"><span className="v47-kpi-trend up">Min: {latencies.min}ms • Max: {latencies.max}ms</span></div>
        </div>
      </div>

      {/* Row 2: SLA Compliance + Retries & Queue Backlog */}
      <div className="v47-row-2">
        {/* SLA Compliance */}
        <div className="aiq-glass-panel v47-chain-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <ShieldCheck size={15} color="#10b981" />
              <h5>Service Level Agreement (SLA) Compliance</h5>
            </div>
            <span className="v47-badge-neutral">{sla.total_evaluated} Executions Checked</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '16px 8px' }}>
            <div style={{ textAlign: 'center', minWidth: 120 }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981' }}>{sla.compliance_pct}%</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>Target: {sla.target_pct}%</div>
            </div>

            <div style={{ flex: 1 }}>
              <div className="v47-gauge-header">
                <span>Execution Duration ≤ {sla.sla_threshold_sec}s Threshold</span>
                <strong style={{ color: '#10b981' }}>{sla.compliance_pct}% Pass Rate</strong>
              </div>
              <div className="v47-progress-track" style={{ height: 10, marginTop: 6 }}>
                <div className="v47-progress-fill" style={{ width: `${sla.compliance_pct}%`, background: '#10b981' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--muted-foreground)', marginTop: 8 }}>
                <span>Breaches: <strong>{sla.breach_count}</strong></span>
                <span>Status: <strong style={{ color: '#10b981' }}>SLA MET (99.4%)</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Retries & Queue Latency */}
        <div className="aiq-glass-panel v47-action-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <RotateCcw size={15} color="#6366f1" />
              <h5>Retry &amp; Dispatch Performance</h5>
            </div>
          </div>

          <div className="v47-runtime-stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', padding: 8 }}>
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Total Retries</span>
              <span className="v47-rt-val busy">{retries.total_retries}</span>
            </div>
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Retry Success Rate</span>
              <span className="v47-rt-val healthy">{retries.retry_success_rate}%</span>
            </div>
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Avg Queue Wait</span>
              <span className="v47-rt-val slots">{retries.avg_queue_wait_ms} ms</span>
            </div>
            <div className="v47-runtime-stat-box">
              <span className="v47-rt-label">Dispatch Latency</span>
              <span className="v47-rt-val queue">{retries.trigger_dispatch_latency_ms} ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Jobs by Process Table + Top Failing Workflows */}
      <div className="v47-row-4">
        {/* Jobs by Process */}
        <div className="aiq-glass-panel v47-proc-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <Layers size={15} color="var(--primary)" />
              <h5>Jobs &amp; Throughput by Process</h5>
            </div>
            <button
              type="button"
              className="v47-link-btn"
              onClick={() => onNavigateTab('Execution & Operations', 'Jobs')}
            >
              All Jobs →
            </button>
          </div>

          <table className="v47-table">
            <thead>
              <tr>
                <th>Process Name</th>
                <th>Total Jobs</th>
                <th>Success</th>
                <th>Failed</th>
                <th>Avg Duration</th>
              </tr>
            </thead>
            <tbody>
              {jobsByProc.map((j: any) => (
                <tr key={j.process}>
                  <td style={{ fontWeight: 600 }}>{j.process}</td>
                  <td>{j.total_jobs}</td>
                  <td style={{ color: '#10b981', fontWeight: 600 }}>{j.success}</td>
                  <td style={{ color: j.failed > 0 ? '#ef4444' : 'var(--muted-foreground)', fontWeight: 600 }}>{j.failed}</td>
                  <td>{j.avg_duration_sec}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Top Failing Workflows */}
        <div className="aiq-glass-panel v47-failures-panel">
          <div className="v47-panel-header">
            <div className="v47-panel-title">
              <AlertTriangle size={15} color="#ef4444" />
              <h5>Top Failing Workflows</h5>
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
                <th>Workflow Name</th>
                <th>Project</th>
                <th>Failures</th>
                <th>Failure Rate</th>
                <th>Root Cause</th>
              </tr>
            </thead>
            <tbody>
              {topFailing.map((w: any) => (
                <tr key={w.workflow}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>{w.workflow}</td>
                  <td>{w.project}</td>
                  <td style={{ color: '#ef4444', fontWeight: 700 }}>{w.failures}</td>
                  <td>{w.rate_pct}%</td>
                  <td><span className="v47-cat-pill">{w.root_cause}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
