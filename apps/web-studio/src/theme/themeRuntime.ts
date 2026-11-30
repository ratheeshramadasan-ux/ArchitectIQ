import type { ThemeConfig, ThemeName, FontName, IconSetName, TextSize } from '../ThemeAppearanceStudio'

export type WallpaperMode =
  | 'theme-preset'
  | 'solid'
  | 'linear-gradient'
  | 'radial-gradient'
  | 'multi-layer-gradient'
  | 'static-image'
  | 'abstract-vector'
  | 'svg-pattern'
  | 'glass'
  | 'custom-upload'

export interface WallpaperConfig {
  mode: WallpaperMode
  assetRef?: string | null
  position: 'center center' | 'top center' | 'bottom center'
  scaling: 'cover' | 'contain' | 'auto'
  repeat: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y'
  attachment: 'fixed' | 'scroll'
  overlayColor?: string
  overlayOpacity: number
  blurIntensity: number
  brightness: number
  contrast: number
  responsiveVariant: 'auto' | 'desktop-hd' | 'compact-mobile'
  patternId?: 'blueprint-grid' | 'architect-dots' | 'isometric-mesh' | 'topographic-vector'
}

export interface OrgThemePolicy {
  enforcedTheme?: ThemeName | null
  enforcedFont?: FontName | null
  disallowCustomWallpapers?: boolean
  disallowDarkThemes?: boolean
  minContrastRatio?: number
  lockedByOrgAdmin?: boolean
}

export interface ModuleSemanticVariant {
  moduleId: string
  canvasSurfaceTint?: string
  elevatedPanelTint?: string
}

export interface ResolvedThemeTokens {
  themeName: ThemeName
  activeTheme: ThemeName
  themeClass: string
  iconSetClass: string
  isDark: boolean
  isGlass: boolean
  fontFamily: string
  fontMono: string
  rootFontSizePx: string
  textScaleRem: string
  panelOpacity: number
  contrastRatio: number
  tokens: Record<string, string>
  cssVariables: Record<string, string>
  wallpaper: WallpaperConfig
  wallpaperCss: {
    backgroundImage: string
    backgroundSize: string
    backgroundPosition: string
    backgroundRepeat: string
    backgroundAttachment: string
    overlayColor: string
    overlayOpacity: number
    filterCss: string
  }
  contrastReport: {
    foregroundOnBackgroundRatio: number
    foregroundOnCardRatio: number
    meetsWcagAA: boolean
    autoAdjusted: boolean
  }
  policyApplied: boolean
}

export const THEME_STORAGE_KEY = 'nextgen.theme.config.v2'
export const ORG_THEME_POLICY_KEY = 'architectiq.org.theme.policy.v1'
export const THEME_UPDATED_EVENT = 'architectiq:theme_updated'

export const GLASS_THEMES: ThemeName[] = [
  'Aurora Glass',
  'Frosted Glass',
  'Obsidian Glass',
  'Silk Glass',
  'Horizon Glass',
  'Lavender Mist',
  'Champagne Glass',
]

export const DARK_THEMES: ThemeName[] = [
  'Woodland',
  'Midnight Aurora',
  'Wraith',
  'Next Gen Ultra',
  'Deep Space',
  'Cyberpunk Neon',
  'Emerald Empire',
  'Crimson Velvet',
  'Oceanic Depth',
  'Jet Black',
  'Obsidian Glass',
  'Aurora Glass',
]

export const FONT_FAMILIES: Record<FontName, string> = {
  Inter: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  Roboto: "'Roboto', -apple-system, BlinkMacSystemFont, sans-serif",
  'Open Sans': "'Open Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  Lato: "'Lato', -apple-system, BlinkMacSystemFont, sans-serif",
  Montserrat: "'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif",
  Helvetica: "'Helvetica', 'Arial', sans-serif",
  Avenir: "'Avenir Next', 'Segoe UI', sans-serif",
  'Playfair Display': "'Playfair Display', Georgia, serif",
  Cambria: "'Cambria', Georgia, serif",
  'JetBrains Mono': "'JetBrains Mono', ui-monospace, monospace",
  'Plus Jakarta Sans': "'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif",
}

export const ROOT_FONT_SIZE_MAP: Record<TextSize, string> = {
  Tiny: '13px',
  Small: '14.5px',
  Regular: '16px',
  Large: '17.5px',
  'Extra Large': '19.5px',
  Gigantic: '22px',
}

export const TEXT_SCALE_REM_MAP: Record<TextSize, string> = {
  Tiny: '0.85rem',
  Small: '0.92rem',
  Regular: '1rem',
  Large: '1.08rem',
  'Extra Large': '1.18rem',
  Gigantic: '1.3rem',
}

export interface ThemePaletteDefinition {
  background: string
  foreground: string
  card: string
  cardForeground: string
  primary: string
  primaryForeground: string
  accent: string
  accentForeground: string
  muted: string
  mutedForeground: string
  border: string
  sidebar: string
  presetGradient?: string
}

export const THEME_PALETTE_REGISTRY: Record<ThemeName, ThemePaletteDefinition> = {
  'Sand Serenity': {
    background: '#E5D8C9',
    foreground: '#2A1F12',
    card: '#F2E9E1',
    cardForeground: '#2A1F12',
    primary: '#5A3521',
    primaryForeground: '#FDFBF7',
    accent: '#8C583A',
    accentForeground: '#FFFFFF',
    muted: '#D0B9A7',
    mutedForeground: '#4A2C1B',
    border: '#C8B4A1',
    sidebar: '#F2E9E1',
  },
  'Ink Wash': {
    background: '#F8F9FA',
    foreground: '#111111',
    card: '#FFFFFF',
    cardForeground: '#111111',
    primary: '#111111',
    primaryForeground: '#F8F9FA',
    accent: '#4B5563',
    accentForeground: '#FFFFFF',
    muted: '#E5E7EB',
    mutedForeground: '#374151',
    border: '#D1D5DB',
    sidebar: '#FFFFFF',
  },
  'Jade Pebble': {
    background: '#E6ECE6',
    foreground: '#1F291C',
    card: '#F4F7F4',
    cardForeground: '#1F291C',
    primary: '#3F5E34',
    primaryForeground: '#FFFFFF',
    accent: '#43615D',
    accentForeground: '#FFFFFF',
    muted: '#C8D6C1',
    mutedForeground: '#2E3B29',
    border: '#B5C6AD',
    sidebar: '#F4F7F4',
  },
  Opaline: {
    background: '#F4F4F6',
    foreground: '#111113',
    card: '#FFFFFF',
    cardForeground: '#111113',
    primary: '#D9462F',
    primaryForeground: '#FFFFFF',
    accent: '#4F46E5',
    accentForeground: '#FFFFFF',
    muted: '#E7E7EC',
    mutedForeground: '#3F3F46',
    border: '#D4D4D8',
    sidebar: '#FFFFFF',
  },
  'Arctic Reflection': {
    background: '#F4FCFB',
    foreground: '#162A36',
    card: '#FFFFFF',
    cardForeground: '#162A36',
    primary: '#2B6CB0',
    primaryForeground: '#FFFFFF',
    accent: '#1E4E68',
    accentForeground: '#FFFFFF',
    muted: '#D5E6E8',
    mutedForeground: '#243C4C',
    border: '#B8CFD2',
    sidebar: '#FFFFFF',
  },
  'Mocha Espresso': {
    background: '#FDFBF7',
    foreground: '#2C1810',
    card: '#FFFFFF',
    cardForeground: '#2C1810',
    primary: '#4E342E',
    primaryForeground: '#FFFFFF',
    accent: '#795548',
    accentForeground: '#FFFFFF',
    muted: '#F3ECE7',
    mutedForeground: '#5D4037',
    border: '#E0D6D0',
    sidebar: '#FFFFFF',
  },
  'Minimalist Slate': {
    background: '#F8FAFC',
    foreground: '#0F172A',
    card: '#FFFFFF',
    cardForeground: '#0F172A',
    primary: '#334155',
    primaryForeground: '#FFFFFF',
    accent: '#2563EB',
    accentForeground: '#FFFFFF',
    muted: '#F1F5F9',
    mutedForeground: '#475569',
    border: '#CBD5E1',
    sidebar: '#FFFFFF',
  },
  'Pure Alabaster': {
    background: '#FFFFFF',
    foreground: '#09090B',
    card: '#FFFFFF',
    cardForeground: '#09090B',
    primary: '#09090B',
    primaryForeground: '#FFFFFF',
    accent: '#27272A',
    accentForeground: '#FFFFFF',
    muted: '#F4F4F5',
    mutedForeground: '#52525B',
    border: '#E4E4E7',
    sidebar: '#FFFFFF',
  },
  Woodland: {
    background: '#2E2D1D',
    foreground: '#F8FAF1',
    card: '#3A3824',
    cardForeground: '#F8FAF1',
    primary: '#AAD31E',
    primaryForeground: '#1A1C0D',
    accent: '#D4AF9F',
    accentForeground: '#2A2819',
    muted: '#4A4730',
    mutedForeground: '#E2E6D5',
    border: '#6B6644',
    sidebar: '#3A3824',
  },
  'Midnight Aurora': {
    background: '#020617',
    foreground: '#F8FAFC',
    card: '#0F172A',
    cardForeground: '#F8FAFC',
    primary: '#14B8A6',
    primaryForeground: '#020617',
    accent: '#F43F5E',
    accentForeground: '#FFFFFF',
    muted: '#1E293B',
    mutedForeground: '#CBD5E1',
    border: '#334155',
    sidebar: '#0F172A',
  },
  Wraith: {
    background: '#161102',
    foreground: '#F3F2F3',
    card: '#261804',
    cardForeground: '#F3F2F3',
    primary: '#10B981',
    primaryForeground: '#052E16',
    accent: '#D4AF37',
    accentForeground: '#161102',
    muted: '#38260B',
    mutedForeground: '#D6D3CD',
    border: '#4D3614',
    sidebar: '#261804',
  },
  'Next Gen Ultra': {
    background: '#050505',
    foreground: '#F4F4F6',
    card: '#0D0D12',
    cardForeground: '#F4F4F6',
    primary: '#00D1FF',
    primaryForeground: '#000000',
    accent: '#A855F7',
    accentForeground: '#FFFFFF',
    muted: '#1A1A22',
    mutedForeground: '#A1A1B5',
    border: '#272732',
    sidebar: '#0D0D12',
  },
  'Deep Space': {
    background: '#020205',
    foreground: '#F4F4F8',
    card: '#0B0B14',
    cardForeground: '#F4F4F8',
    primary: '#6366F1',
    primaryForeground: '#FFFFFF',
    accent: '#F43F5E',
    accentForeground: '#FFFFFF',
    muted: '#16162A',
    mutedForeground: '#A5A5C8',
    border: '#252542',
    sidebar: '#0B0B14',
  },
  'Cyberpunk Neon': {
    background: '#050508',
    foreground: '#F0F0F5',
    card: '#0C0C12',
    cardForeground: '#F0F0F5',
    primary: '#FF00FF',
    primaryForeground: '#050508',
    accent: '#00FFFF',
    accentForeground: '#050508',
    muted: '#181824',
    mutedForeground: '#B0B0C5',
    border: '#2E2E42',
    sidebar: '#0C0C12',
  },
  'Emerald Empire': {
    background: '#020C0A',
    foreground: '#ECFDF5',
    card: '#051814',
    cardForeground: '#ECFDF5',
    primary: '#10B981',
    primaryForeground: '#022C22',
    accent: '#FBBF24',
    accentForeground: '#020C0A',
    muted: '#063227',
    mutedForeground: '#A7F3D0',
    border: '#065F46',
    sidebar: '#051814',
  },
  'Crimson Velvet': {
    background: '#0A0202',
    foreground: '#FEF2F2',
    card: '#180606',
    cardForeground: '#FEF2F2',
    primary: '#EF4444',
    primaryForeground: '#FFFFFF',
    accent: '#FCD34D',
    accentForeground: '#0A0202',
    muted: '#2D0A0A',
    mutedForeground: '#FECACA',
    border: '#5C1414',
    sidebar: '#180606',
  },
  'Oceanic Depth': {
    background: '#010409',
    foreground: '#E6EDF3',
    card: '#0D1117',
    cardForeground: '#E6EDF3',
    primary: '#388BFD',
    primaryForeground: '#FFFFFF',
    accent: '#2EA043',
    accentForeground: '#FFFFFF',
    muted: '#161B22',
    mutedForeground: '#9BA4B0',
    border: '#30363D',
    sidebar: '#0D1117',
  },
  'Jet Black': {
    background: '#000000',
    foreground: '#FFFFFF',
    card: '#0A0A0A',
    cardForeground: '#FFFFFF',
    primary: '#FFFFFF',
    primaryForeground: '#000000',
    accent: '#A1A1AA',
    accentForeground: '#000000',
    muted: '#18181B',
    mutedForeground: '#A1A1AA',
    border: '#27272A',
    sidebar: '#0A0A0A',
  },
  'Aurora Glass': {
    background: '#120A05',
    foreground: '#F5E6D3',
    card: '#22150D',
    cardForeground: '#F5E6D3',
    primary: '#FBBF24',
    primaryForeground: '#1A0F05',
    accent: '#F97316',
    accentForeground: '#FFFFFF',
    muted: '#331F14',
    mutedForeground: '#DEC4A4',
    border: '#5C3A24',
    sidebar: '#1E140A',
    presetGradient: 'linear-gradient(135deg, #2A1608 0%, #4A1D0A 50%, #120A05 100%)',
  },
  'Frosted Glass': {
    background: '#EEF2FF',
    foreground: '#1A1A2E',
    card: '#FFFFFF',
    cardForeground: '#1A1A2E',
    primary: '#4F46E5',
    primaryForeground: '#FFFFFF',
    accent: '#DB2777',
    accentForeground: '#FFFFFF',
    muted: '#E0E7FF',
    mutedForeground: '#3730A3',
    border: '#C7D2FE',
    sidebar: '#FFFFFF',
    presetGradient: 'linear-gradient(135deg, #FFDEE9 0%, #B5FFFC 100%)',
  },
  'Obsidian Glass': {
    background: '#05050A',
    foreground: '#F0F0F8',
    card: '#12121A',
    cardForeground: '#F0F0F8',
    primary: '#1DB954',
    primaryForeground: '#05050A',
    accent: '#38BDF8',
    accentForeground: '#05050A',
    muted: '#1E1E2C',
    mutedForeground: '#A8A8C8',
    border: '#2E2E44',
    sidebar: '#0D0D16',
    presetGradient: 'linear-gradient(135deg, #060624 0%, #051828 100%)',
  },
  'Silk Glass': {
    background: '#FAF9F6',
    foreground: '#1F1B1B',
    card: '#FFFFFF',
    cardForeground: '#1F1B1B',
    primary: '#C85A44',
    primaryForeground: '#FFFFFF',
    accent: '#8C624A',
    accentForeground: '#FFFFFF',
    muted: '#F0EDE8',
    mutedForeground: '#4A4340',
    border: '#DED9D2',
    sidebar: '#FFFFFF',
    presetGradient: 'linear-gradient(135deg, #FAF9F6 0%, #DED9D5 100%)',
  },
  'Horizon Glass': {
    background: '#F0F7FF',
    foreground: '#0F172A',
    card: '#FFFFFF',
    cardForeground: '#0F172A',
    primary: '#2563EB',
    primaryForeground: '#FFFFFF',
    accent: '#7C3AED',
    accentForeground: '#FFFFFF',
    muted: '#E2E8F0',
    mutedForeground: '#334155',
    border: '#CBD5E1',
    sidebar: '#FFFFFF',
    presetGradient: 'linear-gradient(135deg, #D9EEFF 0%, #E2E4FF 100%)',
  },
  'Lavender Mist': {
    background: '#F5F3FF',
    foreground: '#2E1065',
    card: '#FFFFFF',
    cardForeground: '#2E1065',
    primary: '#6D28D9',
    primaryForeground: '#FFFFFF',
    accent: '#7C3AED',
    accentForeground: '#FFFFFF',
    muted: '#EDE9FE',
    mutedForeground: '#4C1D95',
    border: '#DDD6FE',
    sidebar: '#FFFFFF',
    presetGradient: 'linear-gradient(135deg, #F5F3FF 0%, #DDD6FE 100%)',
  },
  'Champagne Glass': {
    background: '#FAF7F0',
    foreground: '#14120E',
    card: '#FFFFFF',
    cardForeground: '#14120E',
    primary: '#14120E',
    primaryForeground: '#FEFEFE',
    accent: '#9A7B21',
    accentForeground: '#FFFFFF',
    muted: '#F0EAD8',
    mutedForeground: '#4A4332',
    border: '#D8C898',
    sidebar: '#FFFFFF',
    presetGradient: 'linear-gradient(135deg, #FEFEFE 0%, #EFE6C8 55%, #D8C17A 100%)',
  },
}

// Built-in SVG & Vector Wallpaper Data URIs
export const BUILTIN_SVG_PATTERNS: Record<string, { label: string; dataUri: string }> = {
  'blueprint-grid': {
    label: 'Architectural Blueprint Grid',
    dataUri:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cg fill='none' stroke='%23888888' stroke-width='0.6' stroke-opacity='0.22'%3E%3Cpath d='M0 20h40M20 0v40M0 0h40v40H0z'/%3E%3C/g%3E%3C/svg%3E\")",
  },
  'architect-dots': {
    label: 'Precision Dot Matrix',
    dataUri:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='1.1' fill='%23888888' fill-opacity='0.28'/%3E%3C/svg%3E\")",
  },
  'isometric-mesh': {
    label: 'Isometric Enterprise Mesh',
    dataUri:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='32' viewBox='0 0 56 32'%3E%3Cpath d='M28 0L56 16L28 32L0 16Z' fill='none' stroke='%23888888' stroke-width='0.6' stroke-opacity='0.2'/%3E%3C/svg%3E\")",
  },
  'topographic-vector': {
    label: 'Abstract Vector Waves',
    dataUri:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60' viewBox='0 0 120 60'%3E%3Cpath d='M0 30 Q 30 5, 60 30 T 120 30' fill='none' stroke='%23BA9731' stroke-width='0.8' stroke-opacity='0.22'/%3E%3C/svg%3E\")",
  },
}

export function parseHexRgb(hexColor: string): [number, number, number] | null {
  const cleaned = hexColor.trim().replace('#', '')
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16)
    const g = parseInt(cleaned[1] + cleaned[1], 16)
    const b = parseInt(cleaned[2] + cleaned[2], 16)
    if ([r, g, b].some(Number.isNaN)) return null
    return [r, g, b]
  }
  if (cleaned.length >= 6) {
    const r = parseInt(cleaned.slice(0, 2), 16)
    const g = parseInt(cleaned.slice(2, 4), 16)
    const b = parseInt(cleaned.slice(4, 6), 16)
    if ([r, g, b].some(Number.isNaN)) return null
    return [r, g, b]
  }
  return null
}

/**
 * WCAG 2.2 relative luminance calculation (0.0 darkest to 1.0 lightest)
 */
export function computeRelativeLuminance(hexColor: string): number {
  const rgb = parseHexRgb(hexColor)
  if (!rgb) return 0.5
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * WCAG 2.2 contrast ratio between two hex colors (1.0 to 21.0)
 */
export function computeContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = computeRelativeLuminance(foregroundHex)
  const l2 = computeRelativeLuminance(backgroundHex)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))
}

/**
 * Ensures foreground color meets WCAG 2.2 AA minimum contrast against background
 */
export function ensureAccessibleContrast(
  foregroundHex: string,
  backgroundHex: string,
  minRatio = 4.5
): { color: string; ratio: number; adjusted: boolean } {
  const initialRatio = computeContrastRatio(foregroundHex, backgroundHex)
  if (initialRatio >= minRatio) {
    return { color: foregroundHex, ratio: initialRatio, adjusted: false }
  }
  const bgLum = computeRelativeLuminance(backgroundHex)
  const fallback = bgLum > 0.42 ? '#0F172A' : '#F8FAFC'
  const fallbackRatio = computeContrastRatio(fallback, backgroundHex)
  return { color: fallback, ratio: fallbackRatio, adjusted: true }
}

/**
 * Validates a user-uploaded wallpaper file or data URI for security and size compliance
 */
export function validateUploadedWallpaper(input: {
  name: string
  mimeType?: string
  type?: string
  sizeBytes?: number
  size?: number
  contentPreview?: string
  dataUrl?: string
}): { valid: boolean; reason?: string; error?: string; sanitizedUrl?: string } {
  const mime = (input.mimeType || input.type || '').toLowerCase()
  const size = input.sizeBytes ?? input.size ?? 0
  const preview = input.contentPreview || input.dataUrl || ''

  const allowedMimes = ['image/png', 'image/jpeg', 'image/webp']
  if (!allowedMimes.includes(mime)) {
    const msg = `Unsupported MIME type '${mime}'. Allowed: PNG, JPEG, WEBP.`
    return { valid: false, reason: msg, error: msg }
  }
  const maxBytes = 5 * 1024 * 1024 // 5 MB max
  if (size <= 0 || size > maxBytes) {
    const msg = `Wallpaper file size (${size} bytes) exceeds 5MB security limit.`
    return { valid: false, reason: msg, error: msg }
  }
  if (preview) {
    const lower = preview.toLowerCase()
    const forbidden = ['<script', 'javascript:', 'onload=', 'onerror=', '<foreignobject', '<iframe']
    for (const token of forbidden) {
      if (lower.includes(token)) {
        const msg = `Blocked unsafe executable payload ('${token}') in wallpaper asset.`
        return { valid: false, reason: msg, error: msg }
      }
    }
  }
  return { valid: true, sanitizedUrl: preview || `/backgrounds/custom/${input.name}` }
}

export function loadOrgThemePolicy(): OrgThemePolicy | null {
  try {
    const raw = localStorage.getItem(ORG_THEME_POLICY_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function saveOrgThemePolicy(policy: OrgThemePolicy | null): void {
  try {
    if (!policy) {
      localStorage.removeItem(ORG_THEME_POLICY_KEY)
    } else {
      localStorage.setItem(ORG_THEME_POLICY_KEY, JSON.stringify(policy))
    }
    window.dispatchEvent(new CustomEvent(THEME_UPDATED_EVENT))
  } catch {}
}

/**
 * 5-Stage Unified Theme Resolution Hierarchy:
 * 1. Platform Design-System Constraints
 * 2. Platform or Organization Theme Policy
 * 3. User Appearance Preferences
 * 4. Approved Module-Specific Semantic Variants
 * 5. Final Computed Theme Tokens
 */
export function resolveUnifiedTheme(
  userConfig: ThemeConfig & { wallpaperConfig?: Partial<WallpaperConfig> },
  orgPolicy?: OrgThemePolicy | null,
  moduleVariant?: ModuleSemanticVariant
): ResolvedThemeTokens {
  const policy = orgPolicy !== undefined ? orgPolicy : loadOrgThemePolicy()
  let policyApplied = false

  // Stage 1 & 2: Apply Organization Policy over User Preference
  let effectiveThemeName: ThemeName = userConfig.activeTheme || 'Champagne Glass'
  if (policy?.enforcedTheme && THEME_PALETTE_REGISTRY[policy.enforcedTheme]) {
    effectiveThemeName = policy.enforcedTheme
    policyApplied = true
  } else if (policy?.disallowDarkThemes && DARK_THEMES.includes(effectiveThemeName)) {
    effectiveThemeName = 'Champagne Glass'
    policyApplied = true
  }

  let effectiveFontName: FontName = userConfig.activeFont || 'Plus Jakarta Sans'
  if (policy?.enforcedFont && FONT_FAMILIES[policy.enforcedFont]) {
    effectiveFontName = policy.enforcedFont
    policyApplied = true
  }

  const effectiveIconSet: IconSetName = userConfig.activeIconSet || 'Glassmorphic Hologram'
  const effectiveTextSize: TextSize = userConfig.activeTextSize || 'Small'

  // Clamp panel opacity to platform safety bounds [0.25, 1.0]
  const rawOpacity = typeof userConfig.panelOpacity === 'number' ? userConfig.panelOpacity : 0.85
  const panelOpacity = Math.max(0.25, Math.min(1.0, rawOpacity))

  const basePalette = THEME_PALETTE_REGISTRY[effectiveThemeName] || THEME_PALETTE_REGISTRY['Champagne Glass']

  // Stage 3: User Design Lab overrides (unless locked by org policy)
  const bgHex = (!policy?.enforcedTheme && userConfig.backgroundColor) || basePalette.background
  const rawFgHex = (!policy?.enforcedTheme && userConfig.foregroundColor) || basePalette.foreground
  const cardHex = (!policy?.enforcedTheme && userConfig.cardColor) || basePalette.card
  const rawCardFgHex = (!policy?.enforcedTheme && userConfig.cardFg) || basePalette.cardForeground
  const primaryHex = (!policy?.enforcedTheme && userConfig.primaryColor) || basePalette.primary
  const primaryFgHex = (!policy?.enforcedTheme && userConfig.primaryFg) || basePalette.primaryForeground
  const accentHex = (!policy?.enforcedTheme && userConfig.accentColor) || basePalette.accent
  const accentFgHex = (!policy?.enforcedTheme && userConfig.accentFg) || basePalette.accentForeground
  const borderHex = (!policy?.enforcedTheme && userConfig.borderColor) || basePalette.border

  // Stage 1 Accessibility Constraint: Ensure WCAG 2.2 AA contrast on background and card surfaces
  const minContrast = policy?.minContrastRatio || 4.5
  const fgCheck = ensureAccessibleContrast(rawFgHex, bgHex, minContrast)
  const cardFgCheck = ensureAccessibleContrast(rawCardFgHex, cardHex, minContrast)

  const finalFg = fgCheck.color
  const finalCardFg = cardFgCheck.color
  const isDark = computeRelativeLuminance(bgHex) < 0.35 || DARK_THEMES.includes(effectiveThemeName)
  const isGlass = GLASS_THEMES.includes(effectiveThemeName)

  const themeClass = `theme-${effectiveThemeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const iconSetClass = `icon-set-${effectiveIconSet.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const fontFamily = FONT_FAMILIES[effectiveFontName] || FONT_FAMILIES['Plus Jakarta Sans']
  const fontMono = FONT_FAMILIES['JetBrains Mono']
  const rootFontSizePx = ROOT_FONT_SIZE_MAP[effectiveTextSize] || '14.5px'
  const textScaleRem = TEXT_SCALE_REM_MAP[effectiveTextSize] || '0.92rem'

  // Stage 3 & 4: Resolve Global Wallpaper & Background Engine
  const wpConfig: WallpaperConfig = {
    mode: userConfig.activeBackground ? 'static-image' : isGlass ? 'glass' : 'theme-preset',
    assetRef: userConfig.activeBackground || null,
    position: 'center center',
    scaling: 'cover',
    repeat: 'no-repeat',
    attachment: 'fixed',
    overlayOpacity: userConfig.activeBackground ? (isDark ? 0.45 : 0.25) : 0,
    blurIntensity: 0,
    brightness: 100,
    contrast: 100,
    responsiveVariant: 'auto',
    ...userConfig.wallpaperConfig,
  }

  if (policy?.disallowCustomWallpapers && (wpConfig.mode === 'custom-upload' || wpConfig.mode === 'static-image')) {
    wpConfig.mode = 'theme-preset'
    wpConfig.assetRef = null
    policyApplied = true
  }

  let backgroundImage = 'none'
  let backgroundRepeat: string = wpConfig.repeat
  let backgroundSize: string = wpConfig.scaling

  switch (wpConfig.mode) {
    case 'solid':
      backgroundImage = 'none'
      break
    case 'linear-gradient':
      backgroundImage = `linear-gradient(135deg, ${bgHex} 0%, ${cardHex} 55%, color-mix(in srgb, ${accentHex} 28%, ${bgHex}) 100%)`
      break
    case 'radial-gradient':
      backgroundImage = `radial-gradient(circle at 20% 20%, color-mix(in srgb, ${accentHex} 24%, ${bgHex}) 0%, ${bgHex} 75%)`
      break
    case 'multi-layer-gradient':
      backgroundImage = `radial-gradient(at 15% 15%, color-mix(in srgb, ${accentHex} 22%, transparent) 0px, transparent 50%), radial-gradient(at 85% 80%, color-mix(in srgb, ${primaryHex} 18%, transparent) 0px, transparent 50%), linear-gradient(135deg, ${bgHex} 0%, ${cardHex} 100%)`
      break
    case 'svg-pattern': {
      const pat = BUILTIN_SVG_PATTERNS[wpConfig.patternId || 'blueprint-grid'] || BUILTIN_SVG_PATTERNS['blueprint-grid']
      backgroundImage = pat.dataUri
      backgroundRepeat = 'repeat'
      backgroundSize = 'auto'
      break
    }
    case 'abstract-vector':
      backgroundImage = BUILTIN_SVG_PATTERNS['topographic-vector'].dataUri
      backgroundRepeat = 'repeat'
      backgroundSize = '120px 60px'
      break
    case 'static-image':
    case 'custom-upload':
      if (wpConfig.assetRef) {
        backgroundImage = wpConfig.assetRef.startsWith('url(') ? wpConfig.assetRef : `url('${wpConfig.assetRef}')`
      }
      break
    case 'glass':
    case 'theme-preset':
    default:
      if (wpConfig.assetRef) {
        backgroundImage = wpConfig.assetRef.startsWith('url(') ? wpConfig.assetRef : `url('${wpConfig.assetRef}')`
      } else if (basePalette.presetGradient) {
        backgroundImage = basePalette.presetGradient
      }
      break
  }

  const overlayColor = wpConfig.overlayColor || (isDark ? '#05050A' : '#FFFFFF')
  const filterCss =
    wpConfig.blurIntensity > 0 || wpConfig.brightness !== 100 || wpConfig.contrast !== 100
      ? `blur(${wpConfig.blurIntensity}px) brightness(${wpConfig.brightness}%) contrast(${wpConfig.contrast}%)`
      : 'none'

  // Stage 5: Final Computed Semantic Design Tokens
  const cssVariables: Record<string, string> = {
    '--font-main': fontFamily,
    '--font-mono': fontMono,
    '--app-font-size': rootFontSizePx,
    '--panel-opacity': String(panelOpacity),

    // Core Surfaces & Canvas
    '--background': bgHex,
    '--bg-canvas': moduleVariant?.canvasSurfaceTint || `color-mix(in srgb, ${bgHex} 68%, ${cardHex})`,
    '--card': cardHex,
    '--bg-card': `color-mix(in srgb, ${cardHex} calc(${panelOpacity} * 100%), transparent)`,
    '--surface': `color-mix(in srgb, ${cardHex} calc(${panelOpacity} * 100%), transparent)`,
    '--surface-elevated': moduleVariant?.elevatedPanelTint || `color-mix(in srgb, ${cardHex} 92%, ${finalFg} 8%)`,
    '--surface-muted': `color-mix(in srgb, ${finalFg} 5%, ${cardHex})`,
    '--sidebar': basePalette.sidebar,
    '--bg-sidebar': basePalette.sidebar,
    '--bg-header': basePalette.sidebar,
    '--bg-element': `color-mix(in srgb, ${finalFg} 6%, ${cardHex})`,
    '--bg-input': `color-mix(in srgb, ${cardHex} 90%, ${bgHex})`,

    // Typography & Text Hierarchy
    '--foreground': finalFg,
    '--card-foreground': finalCardFg,
    '--text-primary': finalFg,
    '--text-secondary': `color-mix(in srgb, ${finalFg} 82%, transparent)`,
    '--muted': basePalette.muted,
    '--muted-foreground': basePalette.mutedForeground,
    '--text-muted': basePalette.mutedForeground,

    // Brand, Actions & Borders
    '--primary': primaryHex,
    '--primary-foreground': primaryFgHex,
    '--accent': accentHex,
    '--accent-foreground': accentFgHex,
    '--border': borderHex,
    '--border-main': borderHex,
    '--border-strong': `color-mix(in srgb, ${borderHex} 85%, ${finalFg} 15%)`,
    '--divider': `color-mix(in srgb, ${borderHex} 75%, transparent)`,

    // Interactive States
    '--interactive-hover': `color-mix(in srgb, ${accentHex} 14%, transparent)`,
    '--interactive-active': `color-mix(in srgb, ${accentHex} 22%, transparent)`,
    '--focus-ring': `0 0 0 3px color-mix(in srgb, ${accentHex} 35%, transparent)`,

    // Semantic Status Tokens
    '--status-success': isDark ? '#34D399' : '#059669',
    '--status-warning': isDark ? '#FBBF24' : '#D97706',
    '--status-danger': isDark ? '#F87171' : '#DC2626',
    '--status-info': isDark ? '#38BDF8' : '#0284C7',

    // Visual Geometry & Elevation Tokens
    '--radius-sm': '8px',
    '--radius-md': '12px',
    '--radius-lg': '18px',
    '--shadow-card': isDark ? '0 10px 30px rgba(0, 0, 0, 0.35)' : '0 8px 28px rgba(15, 23, 42, 0.08)',
    '--shadow-elevated': isDark ? '0 20px 50px rgba(0, 0, 0, 0.55)' : '0 18px 44px rgba(15, 23, 42, 0.14)',
    '--backdrop-blur': 'blur(20px) saturate(165%)',

    // Shared Typography Role Tokens (13 Roles)
    '--type-display-size': '2rem',
    '--type-page-title-size': '1.45rem',
    '--type-section-title-size': '1.12rem',
    '--type-card-title-size': '0.95rem',
    '--type-body-size': '0.875rem',
    '--type-label-size': '0.78rem',
    '--type-secondary-size': '0.8rem',
    '--type-caption-size': '0.72rem',
    '--type-table-cell-size': '0.82rem',
    '--type-nav-size': '0.82rem',
    '--type-button-size': '0.82rem',
    '--type-tooltip-size': '0.72rem',
    '--type-technical-size': '0.78rem',

    // Universal Interface Density & Flat Architecture Tokens V5.0
    '--density-panel-header-h': '38px',
    '--density-toolbar-h': '30px',
    '--density-search-h': '28px',
    '--density-input-h': '28px',
    '--density-tree-row-h': '26px',
    '--density-activity-compact-h': '28px',
    '--density-activity-detailed-h': '44px',
    '--density-category-header-h': '30px',
    '--density-property-row-h': '32px',
    '--density-tab-h': '32px',
    '--density-icon-size': '14px',
    '--density-panel-pad': '8px 12px',
    '--density-item-gap': '4px',
    '--density-section-gap': '10px',
    '--density-hover-bg': `color-mix(in srgb, ${accentHex} 9%, transparent)`,
    '--density-selected-bg': `color-mix(in srgb, ${accentHex} 16%, transparent)`,
    '--density-border-subtle': `1px solid color-mix(in srgb, ${borderHex} 65%, transparent)`,

    // Wallpaper Engine CSS Variables
    '--wallpaper-url': backgroundImage,
    '--wallpaper-image': backgroundImage,
    '--wallpaper-size': backgroundSize,
    '--wallpaper-position': wpConfig.position,
    '--wallpaper-repeat': backgroundRepeat,
    '--wallpaper-attachment': wpConfig.attachment,
    '--wallpaper-overlay-color': overlayColor,
    '--wallpaper-overlay-opacity': String(wpConfig.overlayOpacity),
    '--wallpaper-filter': filterCss,
  }

  return {
    themeName: effectiveThemeName,
    activeTheme: effectiveThemeName,
    themeClass,
    iconSetClass,
    isDark,
    isGlass,
    fontFamily,
    fontMono,
    rootFontSizePx,
    textScaleRem,
    panelOpacity,
    contrastRatio: fgCheck.ratio,
    tokens: cssVariables,
    cssVariables,
    wallpaper: wpConfig,
    wallpaperCss: {
      backgroundImage,
      backgroundSize,
      backgroundPosition: wpConfig.position,
      backgroundRepeat,
      backgroundAttachment: wpConfig.attachment,
      overlayColor,
      overlayOpacity: wpConfig.overlayOpacity,
      filterCss,
    },
    contrastReport: {
      foregroundOnBackgroundRatio: fgCheck.ratio,
      foregroundOnCardRatio: cardFgCheck.ratio,
      meetsWcagAA: fgCheck.ratio >= 4.5 && cardFgCheck.ratio >= 4.5,
      autoAdjusted: fgCheck.adjusted || cardFgCheck.adjusted,
    },
    policyApplied,
  }
}

/**
 * Applies resolved theme tokens atomically to document.documentElement and document.body
 */
export function applyResolvedThemeToDocument(resolved: ResolvedThemeTokens): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement

  const preservedClasses = Array.from(root.classList).filter(
    (c) => !c.startsWith('theme-') && !c.startsWith('icon-set-') && c !== 'dark' && c !== 'glass-mode'
  )
  preservedClasses.push(resolved.themeClass, resolved.iconSetClass)
  if (resolved.isDark) preservedClasses.push('dark')
  if (resolved.isGlass) preservedClasses.push('glass-mode')

  root.className = preservedClasses.join(' ')
  if (document.body) {
    document.body.className = root.className
    document.body.style.fontFamily = resolved.fontFamily
  }

  root.style.fontSize = resolved.rootFontSizePx

  for (const [key, value] of Object.entries(resolved.cssVariables)) {
    root.style.setProperty(key, value)
    // Theme classes also live on <body> so portals inherit the active theme.
    // Mirror the resolved values inline to keep those class declarations from
    // shadowing organization/user configuration lower in the CSS cascade.
    document.body?.style.setProperty(key, value)
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(THEME_UPDATED_EVENT, { detail: resolved }))
  }
}
