/**
 * ARCHITECTIQ — THEME GOVERNANCE & STATIC COMPLIANCE ENGINE (v1.0)
 *
 * Enforces Section 11 (Theme Governance Layer):
 * - Prevents hardcoded dark-slate/light-slate page backgrounds & text colors
 *   (#0f172a, #1e293b, #090d16, #181c27, #f8fafc, #e2e8f0, #cbd5e1, #94a3b8, #64748b)
 *   outside the centralized theme runtime (`themeRuntime.ts`) and appearance preview catalog.
 * - Prevents independent theme providers (`createContext` for theme or duplicate `ThemeProvider`).
 * - Prevents hardcoded non-monospace font families in page modules.
 * - Validates required semantic design tokens on any computed token map.
 */

export interface GovernanceViolation {
  filePath: string;
  ruleId:
    | 'NO_HARDCODED_SLATE_BACKGROUND'
    | 'NO_HARDCODED_SLATE_TEXT'
    | 'NO_INDEPENDENT_THEME_PROVIDER'
    | 'NO_HARDCODED_PAGE_FONT'
    | 'MISSING_REQUIRED_SEMANTIC_TOKEN';
  message: string;
  match: string;
}

export const REQUIRED_SEMANTIC_TOKENS: readonly string[] = [
  '--background',
  '--surface',
  '--surface-elevated',
  '--bg-canvas',
  '--bg-card',
  '--bg-sidebar',
  '--bg-header',
  '--bg-element',
  '--bg-input',
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--border',
  '--border-main',
  '--border-strong',
  '--divider',
  '--accent',
  '--primary',
  '--interactive-hover',
  '--interactive-active',
  '--focus-ring',
  '--status-success',
  '--status-warning',
  '--status-danger',
  '--status-info',
  '--radius-sm',
  '--radius-md',
  '--radius-lg',
  '--shadow-card',
  '--shadow-elevated',
  '--backdrop-blur',
  '--font-main',
  '--font-mono',
  '--app-font-size',
  '--type-display-size',
  '--type-page-title-size',
  '--type-section-title-size',
  '--type-card-title-size',
  '--type-body-size',
  '--type-label-size',
  '--type-secondary-size',
  '--type-caption-size',
  '--type-table-cell-size',
  '--type-nav-size',
  '--type-button-size',
  '--type-tooltip-size',
  '--type-technical-size',
];

const EXEMPT_FILES = [
  'themeRuntime.ts',
  'themeGovernance.ts',
  'ThemeAppearanceStudio.tsx', // Contains visual swatch previews for the 25 themes
];

export function isGovernanceExempt(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return EXEMPT_FILES.some((exempt) => normalized.endsWith(exempt));
}

export function auditSourceForThemeGovernance(
  filePath: string,
  sourceContent: string
): GovernanceViolation[] {
  if (isGovernanceExempt(filePath)) {
    return [];
  }

  const violations: GovernanceViolation[] = [];

  // 1. Check for hardcoded dark-slate backgrounds (#0f172a, #1e293b, #090d16, #181c27)
  // Ignore CSS fallback values inside var(--token, #fallback) and root CSS custom property declarations (--token: #hex)
  const strippedVarFallbacks = sourceContent
    .replace(/var\([^)]+\)/g, 'var(--token)')
    .replace(/--[a-zA-Z0-9_-]+\s*:\s*#[0-9a-fA-F]{3,8}/g, '--token: defined');

  const bgRegex = /#(0f172a|1e293b|090d16|181c27)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = bgRegex.exec(strippedVarFallbacks)) !== null) {
    violations.push({
      filePath,
      ruleId: 'NO_HARDCODED_SLATE_BACKGROUND',
      message: `Hardcoded slate background color "${match[0]}" found outside centralized theme runtime. Use var(--bg-card), var(--bg-element), or var(--surface-elevated).`,
      match: match[0],
    });
  }

  // 2. Check for hardcoded slate text colors (#f8fafc, #e2e8f0, #cbd5e1, #94a3b8, #64748b)
  const textRegex = /#(f8fafc|e2e8f0|cbd5e1|94a3b8|64748b)\b/gi;
  while ((match = textRegex.exec(strippedVarFallbacks)) !== null) {
    violations.push({
      filePath,
      ruleId: 'NO_HARDCODED_SLATE_TEXT',
      message: `Hardcoded slate text color "${match[0]}" found outside centralized theme runtime. Use var(--text-primary), var(--text-secondary), or var(--text-muted).`,
      match: match[0],
    });
  }

  // 3. Check for independent theme providers
  const providerRegex = /createContext\s*<[^>]*Theme|function\s+ThemeProvider\b/g;
  while ((match = providerRegex.exec(sourceContent)) !== null) {
    violations.push({
      filePath,
      ruleId: 'NO_INDEPENDENT_THEME_PROVIDER',
      message: `Independent theme provider "${match[0]}" is prohibited. Use the centralized theme runtime.`,
      match: match[0],
    });
  }

  // 4. Check for hardcoded non-monospace page font declarations in TSX inline styles
  const fontRegex = /fontFamily:\s*['"](?!var\(--font-main[^)]*\)|var\(--font-mono[^)]*\)|monospace|'JetBrains Mono'|"JetBrains Mono")([^'"]+)['"]/g;
  while ((match = fontRegex.exec(sourceContent)) !== null) {
    violations.push({
      filePath,
      ruleId: 'NO_HARDCODED_PAGE_FONT',
      message: `Hardcoded page fontFamily "${match[1]}" detected. Use var(--font-main) or var(--font-mono).`,
      match: match[0],
    });
  }

  return violations;
}

export function validateThemeTokens(tokens: Record<string, string>): GovernanceViolation[] {
  const violations: GovernanceViolation[] = [];
  for (const reqToken of REQUIRED_SEMANTIC_TOKENS) {
    if (!tokens[reqToken] || String(tokens[reqToken]).trim() === '') {
      violations.push({
        filePath: 'themeRuntime.ts',
        ruleId: 'MISSING_REQUIRED_SEMANTIC_TOKEN',
        message: `Required semantic token "${reqToken}" is missing or empty.`,
        match: reqToken,
      });
    }
  }
  return violations;
}
