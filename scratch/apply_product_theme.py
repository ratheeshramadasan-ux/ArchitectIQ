import sys

css_path = r'apps\web-studio\src\ManageFoldersStudio.css'

with open(css_path, 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('/* ==========================================================================\n   ArchitectIQ V4.7')
if idx != -1:
    text = text[:idx]

canonical_v47_css = """/* ==========================================================================
   ArchitectIQ V4.7 — Canonical Product Theme for Enterprise Dashboard & Observability
   Strictly utilizes global design tokens and theme variables:
   var(--card), var(--background), var(--foreground), var(--border), 
   var(--primary), var(--primary-foreground), var(--accent), var(--muted-foreground)
   ========================================================================== */

.aiq-glass-panel {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  color: var(--foreground);
  box-sizing: border-box;
}

.spin {
  animation: v47-spin 1s linear infinite;
}

@keyframes v47-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.v47-dashboard-container,
.v47-capacity-container,
.v47-process-container,
.v47-reporting-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  color: var(--foreground);
}

/* 1. Filter Bar */
.v47-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  gap: 12px;
  flex-wrap: wrap;
}

.v47-filter-left {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.74rem;
  color: var(--foreground);
}

.v47-context-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  border: 1px solid var(--border);
  border-radius: 5px;
  font-weight: 500;
}

.v47-dot-live {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
}

.v47-env-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  background: color-mix(in srgb, var(--card) 90%, transparent);
  border: 1px solid var(--border);
  border-radius: 5px;
  font-weight: 500;
  color: var(--muted-foreground);
}

.v47-subfolders-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.72rem;
  color: var(--muted-foreground);
  cursor: pointer;
}

.v47-filter-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.v47-time-range-group {
  display: flex;
  align-items: center;
  gap: 3px;
  background: color-mix(in srgb, var(--background) 70%, var(--card));
  padding: 2px;
  border-radius: 6px;
  border: 1px solid var(--border);
}

.v47-time-btn {
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 0.7rem;
  font-weight: 500;
  background: transparent;
  color: var(--muted-foreground);
  border: none;
  cursor: pointer;
  transition: all 0.15s ease;
}

.v47-time-btn:hover {
  color: var(--foreground);
}

.v47-time-btn.active {
  background: var(--primary);
  color: var(--primary-foreground);
  font-weight: 600;
}

.v47-btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border-radius: 5px;
  background: var(--card);
  border: 1px solid var(--border);
  color: var(--foreground);
  cursor: pointer;
  transition: all 0.15s ease;
}

.v47-btn-icon:hover {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 15%, var(--card));
}

/* 2. 12 KPI Grid */
.v47-kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}

@media (max-width: 1400px) {
  .v47-kpi-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 1100px) {
  .v47-kpi-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.v47-kpi-card {
  padding: 10px 12px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 84px;
  cursor: pointer;
  transition: all 0.15s ease;
  box-sizing: border-box;
}

.v47-kpi-card:hover {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, var(--card));
  transform: translateY(-1px);
}

.v47-kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.v47-kpi-title {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--muted-foreground);
  text-transform: uppercase;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.v47-kpi-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  opacity: 0.9;
}

.v47-kpi-value {
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--foreground);
  margin: 4px 0;
  letter-spacing: -0.02em;
}

.v47-kpi-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.66rem;
  color: var(--muted-foreground);
  border-top: 1px solid color-mix(in srgb, var(--border) 40%, transparent);
  padding-top: 4px;
}

.v47-kpi-trend {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.v47-kpi-trend.up {
  color: #10b981;
}

.v47-kpi-trend.down {
  color: #ef4444;
}

.v47-kpi-drill {
  font-weight: 600;
  color: var(--accent);
  margin-left: 4px;
  white-space: nowrap;
}

/* 3. Common Panels */
.v47-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 50%, transparent);
}

.v47-panel-title {
  display: flex;
  align-items: center;
  gap: 7px;
}

.v47-panel-title h5 {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--foreground);
}

.v47-badge-neutral {
  font-size: 0.66rem;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--border) 35%, transparent);
  color: var(--muted-foreground);
}

.v47-chain-panel,
.v47-action-panel,
.v47-trends-panel,
.v47-runtime-panel,
.v47-proc-panel,
.v47-failures-panel,
.v47-events-panel {
  padding: 12px 14px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
}

/* Row 2: Chain + Action Center */
.v47-row-2 {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 12px;
}

.v47-chain-steps {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
}

.v47-chain-step {
  flex: 1;
  min-width: 135px;
  padding: 8px 10px;
  background: color-mix(in srgb, var(--background) 50%, var(--card));
  border: 1px solid var(--border);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.v47-chain-step-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.v47-step-num {
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--accent);
}

.v47-step-badge {
  font-size: 0.62rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;
  text-transform: uppercase;
}

.v47-step-badge.healthy,
.v47-step-badge.active,
.v47-step-badge.verified {
  background: color-mix(in srgb, #10b981 15%, transparent);
  color: #10b981;
}

.v47-step-badge.busy {
  background: color-mix(in srgb, #f59e0b 15%, transparent);
  color: #f59e0b;
}

.v47-step-name {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--foreground);
  margin-top: 2px;
}

.v47-step-desc {
  font-size: 0.66rem;
  color: var(--muted-foreground);
  line-height: 1.3;
}

.v47-step-count {
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--foreground);
  margin-top: 3px;
}

.v47-step-latency {
  font-size: 0.64rem;
  color: var(--accent);
  font-weight: 500;
}

.v47-chain-arrow {
  color: var(--border);
  flex-shrink: 0;
}

.v47-action-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.v47-action-card {
  padding: 8px 10px;
  background: color-mix(in srgb, var(--background) 50%, var(--card));
  border: 1px solid var(--border);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.v47-action-card.severity-high {
  border-left: 3px solid #ef4444;
}

.v47-action-card.severity-medium {
  border-left: 3px solid #f59e0b;
}

.v47-action-card.severity-low {
  border-left: 3px solid #3b82f6;
}

.v47-action-title {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--foreground);
}

.v47-action-subtitle {
  font-size: 0.66rem;
  color: var(--muted-foreground);
  margin-top: 1px;
}

.v47-action-btn {
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 0.68rem;
  font-weight: 600;
  background: var(--primary);
  color: var(--primary-foreground);
  border: none;
  cursor: pointer;
  white-space: nowrap;
}

.v47-action-btn:hover {
  opacity: 0.9;
}

/* Row 3: Trends + Runtime Health */
.v47-row-3 {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 12px;
}

.v47-chart-wrap {
  width: 100%;
  overflow: hidden;
}

.v47-trend-svg {
  width: 100%;
  height: auto;
  display: block;
}

.v47-chart-legend {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid color-mix(in srgb, var(--border) 40%, transparent);
}

.v47-legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.68rem;
  color: var(--muted-foreground);
}

.v47-legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}

.v47-gauge-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.v47-gauge-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.v47-gauge-header {
  display: flex;
  justify-content: space-between;
  font-size: 0.68rem;
  color: var(--muted-foreground);
  font-weight: 500;
}

.v47-gauge-header strong {
  color: var(--foreground);
}

.v47-progress-track {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--border) 40%, transparent);
  overflow: hidden;
}

.v47-progress-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.3s ease;
}

.v47-progress-fill.healthy {
  background: #10b981;
}

.v47-progress-fill.cpu {
  background: var(--accent);
}

.v47-progress-fill.memory {
  background: #f59e0b;
}

.v47-runtime-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 12px;
  border-top: 1px solid color-mix(in srgb, var(--border) 40%, transparent);
  padding-top: 10px;
}

.v47-runtime-stat-box {
  padding: 6px;
  background: color-mix(in srgb, var(--background) 50%, var(--card));
  border: 1px solid var(--border);
  border-radius: 5px;
  text-align: center;
}

.v47-rt-label {
  font-size: 0.62rem;
  color: var(--muted-foreground);
  text-transform: uppercase;
}

.v47-rt-val {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--foreground);
  margin-top: 2px;
}

/* Row 4: Process Breakdown + Failing Activities */
.v47-row-4 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.v47-process-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.v47-process-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  background: color-mix(in srgb, var(--background) 50%, var(--card));
  border: 1px solid var(--border);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.v47-process-row:hover {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, var(--card));
}

.v47-proc-title-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.76rem;
  color: var(--foreground);
}

.v47-proc-sub {
  font-size: 0.66rem;
  color: var(--muted-foreground);
  margin-top: 2px;
}

.v47-proc-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.v47-proc-success-pill {
  font-size: 0.66rem;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, #10b981 15%, transparent);
  color: #10b981;
}

.v47-link-btn {
  background: none;
  border: none;
  color: var(--accent);
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.v47-link-btn:hover {
  text-decoration: underline;
}

.v47-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.72rem;
}

.v47-table th {
  text-align: left;
  padding: 6px 8px;
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--muted-foreground);
  border-bottom: 1px solid var(--border);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.v47-table td {
  padding: 7px 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 40%, transparent);
  color: var(--foreground);
}

.v47-cat-pill {
  font-size: 0.62rem;
  padding: 2px 6px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--border) 40%, transparent);
  color: var(--muted-foreground);
  font-weight: 600;
}

.v47-btn-table-action {
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 0.66rem;
  font-weight: 600;
  background: color-mix(in srgb, var(--accent) 15%, var(--card));
  color: var(--foreground);
  border: 1px solid var(--border);
  cursor: pointer;
}

.v47-btn-table-action:hover {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-foreground);
}

/* Row 5: Operational Events Feed */
.v47-events-feed {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 240px;
  overflow-y: auto;
}

.v47-event-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: color-mix(in srgb, var(--background) 50%, var(--card));
  border: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
  border-radius: 5px;
  font-size: 0.7rem;
}

.v47-event-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.v47-event-dot.info {
  background: #3b82f6;
}

.v47-event-dot.warning {
  background: #f59e0b;
}

.v47-event-dot.error {
  background: #ef4444;
}

.v47-event-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.v47-event-type {
  font-weight: 700;
  color: var(--foreground);
}

.v47-event-msg {
  color: var(--muted-foreground);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.v47-event-corr {
  font-family: monospace;
  font-size: 0.64rem;
  color: var(--muted-foreground);
  opacity: 0.7;
}

.v47-event-time {
  font-size: 0.65rem;
  color: var(--muted-foreground);
  white-space: nowrap;
}
"""

with open(css_path, 'w', encoding='utf-8') as f:
    f.write(text + '\n' + canonical_v47_css)

print('Updated ManageFoldersStudio.css with canonical product theme styling.')
