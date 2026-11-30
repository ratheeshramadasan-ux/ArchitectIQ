import React, { useState, useEffect } from 'react';
import { 
  GitBranch, CheckCircle2, AlertTriangle,  RefreshCw, 
   ArrowRight,    Activity, 
} from 'lucide-react';

interface ProcessNode {
  id: string;
  name: string;
  type: string;
  status: string;
  executions: number;
  avg_ms: number;
  errors: number;
}

interface ProcessItem {
  id: string;
  name: string;
  business_domain: string;
  project_name: string;
  flow_count: number;
  agent_count: number;
  execution_count: number;
  success_rate: number;
  avg_duration: string;
  last_execution: string;
  health_status: string;
  nodes: ProcessNode[];
}

interface ProcessDashboardViewProps {
  tenant: string;
  folderId?: string | null;
  activeEnv: string;
}

export const ProcessDashboardView: React.FC<ProcessDashboardViewProps> = ({
  tenant,
  folderId,
  activeEnv,
}) => {
  const [processes, setProcesses] = useState<ProcessItem[]>([]);
  const [selectedProcess, setSelectedProcess] = useState<ProcessItem | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProcesses = async () => {
    try {
      setLoading(true);
      const url = `/api/v1/tenants/${tenant}/dashboard/process-view?environment_name=${encodeURIComponent(activeEnv)}${folderId ? `&folder_id=${folderId}` : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        const procs = json.processes || [];
        setProcesses(procs);
        if (procs.length > 0 && !selectedProcess) {
          setSelectedProcess(procs[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load process dashboard view:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProcesses();
  }, [tenant, folderId, activeEnv]);

  return (
    <div className="v47-process-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '4px' }}>
      {/* Header Panel */}
      <div className="aiq-glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderRadius: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <GitBranch size={22} style={{ color: 'var(--accent)' }} />
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: 'var(--foreground)' }}>
              Business Process & Workflow Topology
            </h3>
            <span style={{ fontSize: '12px', background: 'color-mix(in srgb, var(--accent) 15%, transparent)', color: 'var(--accent)', padding: '2px 8px', borderRadius: '6px', fontWeight: 500 }}>
              {activeEnv}
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--muted-foreground)' }}>
            End-to-end business transaction health, step-level activity latency, and execution path diagnostics.
          </p>
        </div>

        <button
          onClick={fetchProcesses}
          disabled={loading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 14px',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            background: 'var(--card)',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Process Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {processes.map((proc) => {
          const isSelected = selectedProcess?.id === proc.id;
          return (
            <div
              key={proc.id}
              className={`aiq-glass-panel ${isSelected ? 'selected-card' : ''}`}
              onClick={() => setSelectedProcess(proc)}
              style={{
                padding: '18px',
                borderRadius: '12px',
                cursor: 'pointer',
                border: isSelected ? '2px solid var(--accent)' : '1px solid color-mix(in srgb, var(--border) 60%, transparent)',
                background: isSelected ? 'color-mix(in srgb, var(--accent) 5%, transparent)' : undefined,
                transition: 'all 0.2s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {proc.business_domain}
                  </span>
                  <h4 style={{ margin: '4px 0 0', fontSize: '16px', fontWeight: 600, color: 'var(--foreground)' }}>
                    {proc.name}
                  </h4>
                  <div style={{ fontSize: '12px', color: 'var(--muted-foreground)', marginTop: '2px' }}>
                    {proc.project_name}
                  </div>
                </div>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: '12px',
                  background: proc.health_status === 'HEALTHY' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  color: proc.health_status === 'HEALTHY' ? '#059669' : '#dc2626',
                }}>
                  {proc.health_status === 'HEALTHY' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                  {proc.health_status}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '16px', borderTop: '1px solid color-mix(in srgb, var(--border) 50%, transparent)', paddingTop: '12px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>SUCCESS RATE</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: proc.success_rate > 95 ? '#059669' : '#dc2626', marginTop: '2px' }}>
                    {proc.success_rate}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>EXECUTIONS</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--foreground)', marginTop: '2px' }}>
                    {proc.execution_count}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>AVG DURATION</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--foreground)', marginTop: '2px' }}>
                    {proc.avg_duration}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', fontSize: '11px', color: 'var(--muted-foreground)' }}>
                <span>{proc.flow_count} Flows • {proc.agent_count} Agents</span>
                <span>Last run: {proc.last_execution}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Process Detail / Workflow Pipeline Overlay */}
      {selectedProcess && (
        <div className="aiq-glass-panel" style={{ padding: '24px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={18} style={{ color: 'var(--accent)' }} />
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--foreground)' }}>
                  Execution Pipeline: {selectedProcess.name}
                </h4>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--muted-foreground)' }}>
                Directed workflow graph with step latency metrics, error frequency, and execution state.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
              <div>
                <span style={{ color: 'var(--muted-foreground)' }}>Workflow Nodes: </span>
                <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>{selectedProcess.nodes.length}</span>
              </div>
              <div>
                <span style={{ color: 'var(--muted-foreground)' }}>Domain: </span>
                <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>{selectedProcess.business_domain}</span>
              </div>
            </div>
          </div>

          {/* Node Flow Diagram / Pipeline Chain */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            overflowX: 'auto',
            padding: '24px 16px',
            background: 'rgba(248, 250, 252, 0.7)',
            borderRadius: '12px',
            border: '1px solid color-mix(in srgb, var(--border) 50%, transparent)',
          }}>
            {selectedProcess.nodes.map((node, idx) => (
              <React.Fragment key={node.id}>
                <div style={{
                  minWidth: '200px',
                  background: 'var(--card)',
                  border: node.status === 'FAILED' ? '1px solid #ef4444' : '1px solid var(--border)',
                  borderRadius: '10px',
                  padding: '14px',
                  boxShadow: '0 2px 8px color-mix(in srgb, var(--border) 30%, transparent)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: node.type === 'TRIGGER' ? 'rgba(59,130,246,0.1)' : 'rgba(107,114,128,0.1)',
                      color: node.type === 'TRIGGER' ? 'var(--accent)' : '#4b5563',
                    }}>
                      {node.type}
                    </span>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: node.status === 'COMPLETED' ? '#059669' : '#dc2626',
                    }}>
                      {node.status}
                    </span>
                  </div>

                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground)', wordBreak: 'break-word' }}>
                    {node.name}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px', fontSize: '11px', color: 'var(--muted-foreground)', borderTop: '1px solid color-mix(in srgb, var(--background) 60%, var(--card))', paddingTop: '8px' }}>
                    <div>
                      <span>Avg: </span>
                      <strong style={{ color: 'var(--foreground)' }}>{node.avg_ms}ms</strong>
                    </div>
                    <div>
                      <span>Errors: </span>
                      <strong style={{ color: node.errors > 0 ? '#dc2626' : 'var(--foreground)' }}>{node.errors}</strong>
                    </div>
                  </div>
                </div>

                {idx < selectedProcess.nodes.length - 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', color: 'var(--muted-foreground)' }}>
                    <ArrowRight size={20} />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
