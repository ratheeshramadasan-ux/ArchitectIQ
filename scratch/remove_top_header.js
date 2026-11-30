const fs = require('fs');

let shell = fs.readFileSync('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'utf8').replace(/\r\n/g, '\n');

// 1. Export STUDIO_TABS
shell = shell.replace('const STUDIO_TABS:', 'export const STUDIO_TABS:');

// 2. Remove Bell and HelpCircle if only used in header
shell = shell.replace(/\n\s*Bell,/, '');
shell = shell.replace(/\n\s*HelpCircle,/, '');

// 3. Remove the entire <header> ... </header> block
const headerStartIdx = shell.indexOf('{/* 1. TOP GLOBAL STUDIO HEADER */}');
const navStartIdx = shell.indexOf('{/* 2. SIMPLIFIED MENU BAR (File | Edit | View | Design | Run | Tools | Governance | Help) */}');

if (headerStartIdx === -1 || navStartIdx === -1) {
  console.error('Could not find header markers in UniversalDesignerShell.tsx', { headerStartIdx, navStartIdx });
  process.exit(1);
}

shell = shell.slice(0, headerStartIdx) + shell.slice(navStartIdx);
fs.writeFileSync('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', shell, 'utf8');
console.log('Successfully removed duplicate top header from UniversalDesignerShell.tsx');
