import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, Download, RefreshCw,  Search, 
  Table as TableIcon,    Calendar
} from 'lucide-react';

interface StandardReportMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  default_format: string;
}

interface ReportingCenterViewProps {
  tenant: string;
  activeEnv: string;
}

export const ReportingCenterView: React.FC<ReportingCenterViewProps> = ({
  tenant,
  activeEnv,
}) => {
  const [reports, setReports] = useState<StandardReportMeta[]>([]);
  const [selectedReport, setSelectedReport] = useState<StandardReportMeta | null>(null);
  const [reportData, setReportData] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  // const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeRange, setTimeRange] = useState('7d');

  // Load report list
  const fetchReportList = async () => {
    try {
      
      const res = await fetch(`/api/v1/tenants/${tenant}/dashboard/reports`);
      if (res.ok) {
        const json = await res.json();
        const reps = json.reports || [];
        setReports(reps);
        if (reps.length > 0 && !selectedReport) {
          setSelectedReport(reps[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load standard reports:', err);
    } finally {
      
    }
  };

  useEffect(() => {
    fetchReportList();
  }, [tenant]);

  // Load selected report tabular data
  const loadReportData = async (rep: StandardReportMeta) => {
    try {
      setDataLoading(true);
      const url = `/api/v1/tenants/${tenant}/dashboard/reports/${rep.id}/data?environment_name=${encodeURIComponent(activeEnv)}&time_range=${timeRange}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setReportData(json.rows || []);
      }
    } catch (err) {
      console.error(`Failed to load data for report ${rep.id}:`, err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (selectedReport) {
      loadReportData(selectedReport);
    }
  }, [selectedReport, activeEnv, timeRange]);

  const handleExportCSV = (repId: string) => {
    const url = `/api/v1/tenants/${tenant}/dashboard/reports/${repId}/export?environment_name=${encodeURIComponent(activeEnv)}&time_range=${timeRange}`;
    window.open(url, '_blank');
  };

  const categories = ['ALL', ...Array.from(new Set(reports.map(r => r.category)))];

  const filteredReports = reports.filter(r => {
    const matchesCat = categoryFilter === 'ALL' || r.category === categoryFilter;
    const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const columns = reportData.length > 0 ? Object.keys(reportData[0]) : [];

  return (
    <div className="v47-reporting-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '4px' }}>
      {/* Header Panel */}
      <div className="aiq-glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderRadius: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileSpreadsheet size={22} style={{ color: 'var(--accent)' }} />
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: 'var(--foreground)' }}>
              Standard Enterprise Reporting & Telemetry Export
            </h3>
            <span style={{ fontSize: '12px', background: 'color-mix(in srgb, var(--accent) 15%, transparent)', color: 'var(--accent)', padding: '2px 8px', borderRadius: '6px', fontWeight: 500 }}>
              15 Standard Enterprise Reports
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--muted-foreground)' }}>
            Generate, preview, and stream audit-grade CSV export records for compliance, capacity, and operational audits.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--muted-foreground)' }}>
            <Calendar size={15} />
            <span>Range:</span>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid var(--border)',
                background: 'var(--card)',
                fontSize: '13px',
                outline: 'none',
              }}
            >
              <option value="24h">Past 24 Hours</option>
              <option value="7d">Past 7 Days</option>
              <option value="30d">Past 30 Days</option>
              <option value="90d">Past 90 Days</option>
            </select>
          </div>

          <button
            onClick={() => selectedReport && loadReportData(selectedReport)}
            disabled={dataLoading}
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
            <RefreshCw size={14} className={dataLoading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout: Reports Directory + Active Report Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Left Column: Report Catalog */}
        <div className="aiq-glass-panel" style={{ padding: '16px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--muted-foreground)' }} />
              <input
                type="text"
                placeholder="Search reports..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 10px 7px 32px',
                  borderRadius: '6px',
                  border: '1px solid var(--border)',
                  fontSize: '13px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', paddingBottom: '4px' }}>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: categoryFilter === cat ? 'var(--primary)' : 'color-mix(in srgb, var(--card) 90%, transparent)',
                    color: categoryFilter === cat ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '560px', overflowY: 'auto' }}>
            {filteredReports.map((rep) => {
              const isSelected = selectedReport?.id === rep.id;
              return (
                <div
                  key={rep.id}
                  onClick={() => setSelectedReport(rep)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    border: isSelected ? '1px solid var(--accent)' : '1px solid color-mix(in srgb, var(--border) 30%, transparent)',
                    background: isSelected ? 'color-mix(in srgb, var(--accent) 15%, var(--card))' : 'var(--card)',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent)' }}>{rep.id}</span>
                    <span style={{ fontSize: '10px', color: 'var(--muted-foreground)', background: 'color-mix(in srgb, var(--border) 30%, transparent)', padding: '1px 6px', borderRadius: '4px' }}>
                      {rep.category}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground)', marginTop: '2px' }}>
                    {rep.name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '2px', lineHeight: '1.3' }}>
                    {rep.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Report Tabular Preview & Export */}
        <div className="aiq-glass-panel" style={{ padding: '20px', borderRadius: '12px' }}>
          {selectedReport ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid color-mix(in srgb, var(--border) 50%, transparent)', paddingBottom: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent)', background: 'color-mix(in srgb, var(--accent) 15%, transparent)', padding: '2px 6px', borderRadius: '4px' }}>
                      {selectedReport.id}
                    </span>
                    <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: 'var(--foreground)' }}>
                      {selectedReport.name}
                    </h3>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--muted-foreground)' }}>
                    {selectedReport.description}
                  </p>
                </div>

                <button
                  onClick={() => handleExportCSV(selectedReport.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'var(--primary)',
                    color: 'var(--primary-foreground)',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px color-mix(in srgb, var(--accent) 30%, transparent)',
                  }}
                >
                  <Download size={15} />
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Data Table */}
              {dataLoading ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--muted-foreground)' }}>
                  <RefreshCw size={24} className="spin" style={{ margin: '0 auto 8px' }} />
                  <div>Loading report rows from PostgreSQL...</div>
                </div>
              ) : reportData.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--muted-foreground)', background: 'color-mix(in srgb, var(--background) 40%, var(--card))', borderRadius: '8px' }}>
                  <TableIcon size={24} style={{ margin: '0 auto 8px', color: 'var(--muted-foreground)' }} />
                  <div>No data rows returned for the selected filter criteria.</div>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '12px', color: 'var(--muted-foreground)' }}>
                    <span>Previewing {reportData.length} live records</span>
                    <span>Format: UTF-8 Streaming RFC 4180 CSV</span>
                  </div>
                  <div style={{ overflowX: 'auto', maxHeight: '480px', border: '1px solid color-mix(in srgb, var(--border) 50%, transparent)', borderRadius: '8px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                      <thead style={{ position: 'sticky', top: 0, background: 'color-mix(in srgb, var(--background) 50%, var(--card))', borderBottom: '1px solid color-mix(in srgb, var(--border) 60%, transparent)' }}>
                        <tr>
                          {columns.map(col => (
                            <th key={col} style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--muted-foreground)', fontWeight: 600 }}>
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.map((row, rIdx) => (
                          <tr 
                            key={rIdx} 
                            style={{ borderBottom: '1px solid color-mix(in srgb, var(--border) 30%, transparent)' }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = 'transparent')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                          >
                            {columns.map(col => (
                              <td key={col} style={{ padding: '8px 12px', color: 'var(--foreground)' }}>
                                {String(row[col] ?? '—')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--muted-foreground)' }}>
              Select a report from the catalog to preview its records.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
