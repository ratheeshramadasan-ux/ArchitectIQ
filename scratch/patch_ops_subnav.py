import re
from pathlib import Path

target = Path("apps/web-studio/src/ManageFoldersStudio.tsx")
content = target.read_text(encoding="utf-8")

# 1. Check Operations subnav in content
ops_old_subnav = """          {masterCategory === 'Operations' && (
            <div className="v44-subnav-group">
              {(
                ['Errors', 'Jobs', 'Schedules', 'Runtime', 'Maintenance', 'Telemetry', 'Logs & Traces', 'Cost & Capacity'] as const
              ).map(sub => (
                <button
                  key={sub}
                  className={`v44-subnav-btn ${operationsSubNav === sub ? 'active' : ''}`}
                  onClick={() => setOperationsSubNav(sub)}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}"""

ops_new_subnav = """          {masterCategory === 'Operations' && (
            <div className="v44-operations-subnav-container">
              {/* RUN & MANAGE */}
              <div className="v44-subnav-cluster" data-testid="ops-run-manage-group">
                <span className="v44-cluster-label">RUN & MANAGE</span>
                <div className="v44-cluster-buttons">
                  {(['Jobs', 'Schedules', 'Runtime', 'Maintenance', 'Cost & Capacity'] as const).map(sub => {
                    const count =
                      sub === 'Jobs'
                        ? jobsList.length
                        : sub === 'Schedules'
                        ? schedulesList.length
                        : sub === 'Runtime'
                        ? runtimePoolsList.length
                        : sub === 'Maintenance'
                        ? maintenanceList.length
                        : null
                    return (
                      <button
                        key={sub}
                        className={`v44-subnav-btn ${operationsSubNav === sub ? 'active' : ''}`}
                        onClick={() => setOperationsSubNav(sub)}
                        data-testid={`subnav-${sub.toLowerCase().replace(/\\s+/g, '-')}`}
                      >
                        {count !== null ? `${sub} (${count})` : sub}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="v44-subnav-vertical-divider" />

              {/* OBSERVE & DIAGNOSE */}
              <div className="v44-subnav-cluster" data-testid="ops-observe-diagnose-group">
                <span className="v44-cluster-label">OBSERVE & DIAGNOSE</span>
                <div className="v44-cluster-buttons">
                  {(['Errors', 'Metrics & Health', 'Logs', 'Traces'] as const).map(sub => {
                    const count =
                      sub === 'Errors'
                        ? errorsList.filter(e => e.status !== 'RESOLVED').length
                        : sub === 'Logs'
                        ? logsList.length
                        : sub === 'Traces'
                        ? tracesList.length
                        : null
                    return (
                      <button
                        key={sub}
                        className={`v44-subnav-btn ${operationsSubNav === sub ? 'active' : ''}`}
                        onClick={() => setOperationsSubNav(sub)}
                        data-testid={`subnav-${sub.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      >
                        {count !== null ? `${sub} (${count})` : sub}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}"""

if ops_old_subnav in content:
    content = content.replace(ops_old_subnav, ops_new_subnav)
    print("Replaced operations sub-navigation successfully!")
else:
    print("Could not find exact ops_old_subnav, searching pattern...")
    pattern = r"\{masterCategory === 'Operations' && \(\s*<div className=\"v44-subnav-group\">.*?<\/div>\s*\)\}"
    m = re.search(pattern, content, flags=re.DOTALL)
    if m:
        content = content[:m.start()] + ops_new_subnav + content[m.end():]
        print("Replaced via regex pattern!")
    else:
        print("Pattern match failed!")

target.write_text(content, encoding="utf-8")
