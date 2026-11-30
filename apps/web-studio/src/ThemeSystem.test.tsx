import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import fs from 'node:fs';
import path from 'node:path';
import ThemeAppearanceStudio, { themes, fonts, type ThemeConfig } from './ThemeAppearanceStudio';
import {
  resolveUnifiedTheme,
  applyResolvedThemeToDocument,
  validateUploadedWallpaper,
  computeContrastRatio,
  ensureAccessibleContrast,
  FONT_FAMILIES,
  BUILTIN_SVG_PATTERNS,
  type OrgThemePolicy,
  type WallpaperMode,
} from './theme/themeRuntime';
import {
  auditSourceForThemeGovernance,
  validateThemeTokens,
  REQUIRED_SEMANTIC_TOKENS,
} from './theme/themeGovernance';
import {
  AiqButton,
  AiqInput,
  AiqSelect,
  AiqCheckbox,
  AiqRadioGroup,
  AiqTabs,
  AiqCard,
  AiqTable,
  AiqModal,
  AiqDrawer,
  AiqTooltip,
  AiqToast,
  AiqContextMenu,
  AiqNavItem,
  AiqSearchControl,
  AiqTreeView,
  AiqWorkflowNodeCard,
  AiqDiagramToolbar,
  AiqPropertyInspector,
  AiqStatusBadge,
  AiqEmptyState,
  AiqLoadingState,
} from './components/DesignSystem';

const DEFAULT_CONFIG: ThemeConfig = {
  activeTheme: 'Champagne Glass',
  activeIconSet: 'Standard',
  activeFont: 'Plus Jakarta Sans',
  activeTextSize: 'Small',
  panelOpacity: 0.72,
  activeBackground: null,
};

describe('ArchitectIQ Unified Global Theme, Wallpaper & Design System', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
    localStorage.clear();
  });

  it('resolves all 25 themes with 100% required semantic tokens and WCAG 2.2 AA contrast (>= 4.5:1)', () => {
    expect(themes.length).toBe(25);
    for (const t of themes) {
      const config: ThemeConfig = {
        ...DEFAULT_CONFIG,
        activeTheme: t.name,
      };
      const resolved = resolveUnifiedTheme(config);

      expect(resolved.activeTheme).toBe(t.name);
      expect(resolved.contrastRatio).toBeGreaterThanOrEqual(4.5);
      expect(resolved.contrastReport.meetsWcagAA).toBe(true);

      const tokenViolations = validateThemeTokens(resolved.tokens);
      expect(tokenViolations).toEqual([]);
      expect(Object.keys(resolved.tokens).length).toBeGreaterThanOrEqual(REQUIRED_SEMANTIC_TOKENS.length);
    }
  });

  it('automatically remediates low-contrast custom foreground colors to meet WCAG 2.2 AA (>= 4.5:1)', () => {
    const lowContrastRatio = computeContrastRatio('#f5f5f5', '#ffffff');
    expect(lowContrastRatio).toBeLessThan(2.0);

    const remediated = ensureAccessibleContrast('#f5f5f5', '#ffffff', 4.5);
    expect(remediated.adjusted).toBe(true);
    expect(computeContrastRatio(remediated.color, '#ffffff')).toBeGreaterThanOrEqual(4.5);

    const resolved = resolveUnifiedTheme({
      ...DEFAULT_CONFIG,
      activeTheme: 'Pure Alabaster',
      backgroundColor: '#ffffff',
      foregroundColor: '#f5f5f5',
    });
    expect(resolved.contrastRatio).toBeGreaterThanOrEqual(4.5);
  });

  it('enforces the 5-stage Unified Theme Resolution Hierarchy where Organization Policy overrides user preferences', () => {
    const orgPolicy: OrgThemePolicy = {
      enforcedTheme: 'Minimalist Slate',
      enforcedFont: 'Inter',
      disallowCustomWallpapers: true,
      minContrastRatio: 7.0,
    };

    const userConfig: ThemeConfig = {
      activeTheme: 'Cyberpunk Neon',
      activeIconSet: 'Futuristic Cyber',
      activeFont: 'Playfair Display',
      activeTextSize: 'Regular',
      panelOpacity: 0.1, // below platform safety bound (0.25)
      activeBackground:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      wallpaperConfig: {
        mode: 'custom-upload',
      },
    };

    const resolved = resolveUnifiedTheme(userConfig, orgPolicy, {
      moduleId: 'flow-studio',
      canvasSurfaceTint: '#f1f5f9',
    });

    // Org policy must win over conflicting user preferences
    expect(resolved.activeTheme).toBe('Minimalist Slate');
    expect(resolved.tokens['--font-main']).toContain('Inter');
    expect(resolved.panelOpacity).toBe(0.25);
    expect(resolved.wallpaper.mode).toBe('theme-preset');
    expect(resolved.tokens['--bg-canvas']).toBe('#f1f5f9');
    expect(resolved.contrastRatio).toBeGreaterThanOrEqual(7.0);
  });

  it('supports all 10 Global Wallpaper & Background Engine modes and 11 wallpaper properties', () => {
    const modes: WallpaperMode[] = [
      'solid',
      'linear-gradient',
      'radial-gradient',
      'multi-layer-gradient',
      'static-image',
      'abstract-vector',
      'svg-pattern',
      'glass',
      'theme-preset',
      'custom-upload',
    ];

    const validPngDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    for (const mode of modes) {
      const resolved = resolveUnifiedTheme({
        ...DEFAULT_CONFIG,
        activeBackground: mode === 'static-image' ? '/backgrounds/dashboard/alpine-lake.png' : validPngDataUrl,
        wallpaperConfig: {
          mode,
          assetRef: mode === 'static-image' ? '/backgrounds/dashboard/alpine-lake.png' : validPngDataUrl,
          patternId: 'blueprint-grid',
          position: 'top center',
          scaling: 'contain',
          repeat: 'repeat-x',
          overlayColor: 'rgba(15, 23, 42, 0.4)',
          overlayOpacity: 0.35,
          blurIntensity: 14,
          brightness: 95,
          contrast: 105,
          attachment: 'scroll',
        },
      });

      expect(resolved.wallpaper.mode).toBe(mode);
      expect(resolved.tokens['--wallpaper-position']).toBe('top center');
      expect(resolved.tokens['--wallpaper-size']).toBe(
        mode === 'svg-pattern' ? 'auto' : mode === 'abstract-vector' ? '120px 60px' : 'contain'
      );
      expect(resolved.tokens['--wallpaper-repeat']).toBe(
        mode === 'svg-pattern' || mode === 'abstract-vector' ? 'repeat' : 'repeat-x'
      );
      expect(resolved.tokens['--wallpaper-attachment']).toBe('scroll');
      expect(resolved.tokens['--wallpaper-overlay-opacity']).toBe('0.35');
      expect(resolved.tokens['--wallpaper-filter']).toContain('blur(14px)');
      expect(resolved.tokens['--wallpaper-filter']).toContain('brightness(95%)');
      expect(resolved.tokens['--wallpaper-filter']).toContain('contrast(105%)');
    }

    expect(Object.keys(BUILTIN_SVG_PATTERNS)).toEqual([
      'blueprint-grid',
      'architect-dots',
      'isometric-mesh',
      'topographic-vector',
    ]);
  });

  it('validates user-uploaded wallpapers for security (MIME allowlist, size limit, XSS/script prevention)', () => {
    // Reject SVG uploads (script injection vector)
    const svgResult = validateUploadedWallpaper({
      name: 'malicious.svg',
      type: 'image/svg+xml',
      size: 1024,
      dataUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+',
    });
    expect(svgResult.valid).toBe(false);

    // Reject oversized files (> 5MB)
    const oversizedResult = validateUploadedWallpaper({
      name: 'huge.png',
      type: 'image/png',
      size: 6 * 1024 * 1024,
      dataUrl: 'data:image/png;base64,AAAA',
    });
    expect(oversizedResult.valid).toBe(false);

    // Accept valid PNG data URL
    const validPng = validateUploadedWallpaper({
      name: 'enterprise-bg.png',
      type: 'image/png',
      size: 2048,
      dataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    });
    expect(validPng.valid).toBe(true);
    expect(validPng.sanitizedUrl).toContain('data:image/png;base64,');
  });

  it('applies resolved theme tokens to document root and dispatches live theme update event without page reload', () => {
    const eventListener = vi.fn();
    window.addEventListener('architectiq:theme_updated', eventListener);

    for (const f of fonts) {
      const resolved = resolveUnifiedTheme({
        ...DEFAULT_CONFIG,
        activeTheme: 'Midnight Aurora',
        activeFont: f.name,
        activeTextSize: 'Large',
      });
      applyResolvedThemeToDocument(resolved);

      expect(document.documentElement.classList.contains('theme-midnight-aurora')).toBe(true);
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(document.documentElement.style.getPropertyValue('--font-main')).toBe(FONT_FAMILIES[f.name]);
      expect(document.documentElement.style.getPropertyValue('--app-font-size')).toBe('17.5px');
      expect(document.body.style.getPropertyValue('--font-main')).toBe(FONT_FAMILIES[f.name]);
      expect(document.body.style.getPropertyValue('--background')).toBe(resolved.tokens['--background']);
      expect(document.body.style.getPropertyValue('--text-primary')).toBe(resolved.tokens['--text-primary']);
    }

    expect(eventListener).toHaveBeenCalled();
    window.removeEventListener('architectiq:theme_updated', eventListener);
  });

  it('renders Appearance Studio with live WCAG contrast badge, theme switcher, and Global Wallpaper Engine controls', () => {
    const onChange = vi.fn();
    render(<ThemeAppearanceStudio config={DEFAULT_CONFIG} onChange={onChange} />);

    expect(screen.getByText(/WCAG AA/i)).toBeInTheDocument();
    expect(screen.getByText(/Dashboard Background & Global Wallpaper Engine/i)).toBeInTheDocument();

    // Switch theme
    fireEvent.click(screen.getByText('Midnight Aurora'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ activeTheme: 'Midnight Aurora' }));

    // Change Wallpaper Engine Mode
    const modeSelect = screen.getByLabelText('Wallpaper Engine Mode');
    fireEvent.change(modeSelect, { target: { value: 'svg-pattern' } });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        wallpaperConfig: expect.objectContaining({ mode: 'svg-pattern' }),
      })
    );
  });

  it('renders all 22 standardized Shared Component Library components using centralized theme tokens', () => {
    const noop = vi.fn();
    render(
      <div>
        <AiqButton variant="primary">Run Action</AiqButton>
        <AiqInput label="Workflow Name" defaultValue="Invoice Orchestration" helperText="Required" />
        <AiqSelect label="Environment" options={[{ value: 'prod', label: 'Production' }]} defaultValue="prod" />
        <AiqCheckbox label="Enable Audit Trail" defaultChecked />
        <AiqRadioGroup
          name="mode"
          value="auto"
          options={[{ value: 'auto', label: 'Automatic' }]}
          onChange={noop}
        />
        <AiqTabs tabs={[{ id: 't1', label: 'Overview', badge: 3 }]} activeTab="t1" onChange={noop} />
        <AiqCard title="Telemetry Summary" subtitle="Real-time metrics">
          Card Body
        </AiqCard>
        <AiqTable
          columns={[{ key: 'name', header: 'Name', render: (r: { id: string; name: string }) => r.name }]}
          data={[{ id: '1', name: 'Node A' }]}
          rowKey={(r) => r.id}
        />
        <AiqModal open={true} title="Governance Policy" onClose={noop}>
          Modal Content
        </AiqModal>
        <AiqDrawer open={true} title="Inspector Drawer" onClose={noop}>
          Drawer Content
        </AiqDrawer>
        <AiqTooltip content="Helpful tip">
          <span>Hover Target</span>
        </AiqTooltip>
        <AiqToast message="Saved successfully" tone="success" onDismiss={noop} />
        <AiqContextMenu items={[{ id: 'dup', label: 'Duplicate Node', onClick: noop }]} />
        <AiqNavItem label="Flow Studio" active />
        <AiqSearchControl value="" onChange={noop} placeholder="Filter nodes..." />
        <AiqTreeView nodes={[{ id: 'root', label: 'Workspace Root', children: [{ id: 'c1', label: 'Child' }] }]} />
        <AiqWorkflowNodeCard title="LLM Agent" category="AI & Agents" selected status="running" />
        <AiqDiagramToolbar>Toolbar Controls</AiqDiagramToolbar>
        <AiqPropertyInspector
          title="Node Properties"
          fields={[{ label: 'Timeout', value: '30s', technical: true }]}
        />
        <AiqStatusBadge label="HEALTHY" status="success" />
        <AiqEmptyState title="No items found" description="Create your first workflow" />
        <AiqLoadingState label="Synchronizing state..." />
      </div>
    );

    expect(screen.getByText('Run Action')).toBeInTheDocument();
    expect(screen.getByText('Telemetry Summary')).toBeInTheDocument();
    expect(screen.getByText('Governance Policy')).toBeInTheDocument();
    expect(screen.getByText('LLM Agent')).toBeInTheDocument();
    expect(screen.getByText('HEALTHY')).toBeInTheDocument();
    expect(screen.getByText('Synchronizing state...')).toBeInTheDocument();
  });

  it('passes static Theme Governance Audit across all TSX and CSS files in apps/web-studio/src', () => {
    const srcDir = path.resolve(__dirname);
    const collectFiles = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const results: string[] = [];
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...collectFiles(fullPath));
        } else if (
          (entry.name.endsWith('.tsx') || entry.name.endsWith('.css')) &&
          !entry.name.endsWith('.test.tsx')
        ) {
          results.push(fullPath);
        }
      }
      return results;
    };

    const allFiles = collectFiles(srcDir);
    expect(allFiles.length).toBeGreaterThan(25);

    const allViolations = allFiles.flatMap((filePath) => {
      const content = fs.readFileSync(filePath, 'utf-8');
      return auditSourceForThemeGovernance(filePath, content);
    });

    expect(allViolations).toEqual([]);
  });

  it('keeps enterprise studios on the shared professional module baseline', () => {
    const governedModules = [
      'DocumentStudio.tsx',
      'ObservabilityConsole.tsx',
      'JobsMonitor.tsx',
      'PlatformControlCenterStudio.tsx',
    ];

    for (const moduleFile of governedModules) {
      const source = fs.readFileSync(path.join(__dirname, moduleFile), 'utf8');
      expect(source).toContain('professional-module');
    }
  });
});
