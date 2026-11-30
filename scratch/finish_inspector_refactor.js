const fs = require('fs');

let code = fs.readFileSync('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'utf8').replace(/\r\n/g, '\n');

// 1. Add onToggleExpand button in header and remove 'Open Advanced 6-Tab Config' button
const oldCollapseBtn = `            {onClose && (
              <button
                type="button"
                data-testid="inspector-collapse-btn"
                onClick={onClose}
                title="Collapse Properties Inspector (Ctrl+I)"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--muted-foreground)',
                  padding: '2px 4px',
                  borderRadius: 3,
                }}
              >
                <ChevronRight size={13} />
              </button>
            )}`;

const newCollapseAndExpandBtns = `            {onToggleExpand && (
              <button
                type="button"
                data-testid="inspector-expand-toggle-btn"
                onClick={onToggleExpand}
                title={isExpanded ? 'Restore Standard Width (360px)' : 'Expand Inspector Panel (560px)'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  color: isExpanded ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                  padding: '2px 5px',
                  borderRadius: 3,
                  fontSize: '0.60rem',
                  fontWeight: 700,
                  gap: 3,
                }}
              >
                <SlidersHorizontal size={11} />
                <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                data-testid="inspector-collapse-btn"
                onClick={onClose}
                title="Collapse Properties Inspector (Ctrl+I)"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--muted-foreground)',
                  padding: '2px 4px',
                  borderRadius: 3,
                }}
              >
                <ChevronRight size={13} />
              </button>
            )}`;

code = code.replace(oldCollapseBtn, newCollapseAndExpandBtns);

// Remove the Open Advanced 6-Tab Config button
const advBtnRegex = /<button\s+type="button"\s+aria-label="Open Advanced 6-Tab Config"[\s\S]*?<\/button>/;
code = code.replace(advBtnRegex, '');

// 2. Add 'comments' to the tabs list array in lines ~2475
const oldTabsList = `        {(
          [
            { id: 'properties', label: 'Properties', icon: Sliders },
            { id: 'variables', label: 'Variables', icon: Variable },
            { id: 'governance', label: 'Governance', icon: ShieldCheck },
            { id: 'reliability', label: 'Reliability', icon: RefreshCw },
            { id: 'execution', label: 'Execution', icon: Play },
          ] as const
        )`;

const newTabsList = `        {(
          [
            { id: 'properties', label: 'Properties', icon: Sliders },
            { id: 'variables', label: 'Variables', icon: Variable },
            { id: 'governance', label: 'Governance', icon: ShieldCheck },
            { id: 'reliability', label: 'Reliability', icon: RefreshCw },
            { id: 'execution', label: 'Execution', icon: Play },
            { id: 'comments', label: 'Comments', icon: MessageSquare },
          ] as const
        )`;

code = code.replace(oldTabsList, newTabsList);

fs.writeFileSync('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', code, 'utf8');
console.log('Successfully updated header and tabs list in UniversalPropertiesInspector.tsx!');
