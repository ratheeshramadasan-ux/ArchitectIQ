import React, { useState, useMemo, useEffect, useCallback } from 'react'
import * as LucideIcons from 'lucide-react'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  Star,
  X,
  Layers,
  GitFork,
  GitBranch,
  Clock,
  Variable,
  Globe,
  Bot,
  FileText,
  UserCheck,
  AppWindow,
  ShieldCheck,
  ShieldAlert,
  FlaskConical,
  Boxes,
  RotateCcw,
  Video,
  MousePointer,
  Camera,
  Cpu,
  Sparkles,
  Database,
  UploadCloud,
  Table,
  CheckCircle,
  FolderInput,
  Scissors,
  Binary,
  LayoutGrid,
  List,
  Type,
  PlayCircle,
  FileCheck,
  Radio,
  CheckSquare,
  ZapOff,
  Download,
  Award,
  Folder,
  Briefcase,
  Network,
  Terminal,
  Lock,
  Split,
  Braces,
  Code2,
} from 'lucide-react'
import type { PaletteCategoryDefinition, PaletteItemDefinition } from './StudioAdapter'
import {
  type DesignerMode,
  isActivityVisibleInMode,
  getStoredToolsetsForMode,
} from './activityClassification'

export interface UniversalPaletteProps {
  activeStudioId?: string
  categories?: PaletteCategoryDefinition[]
  onInsertItem?: (item: PaletteItemDefinition) => void
  onDragStartItem?: (e: React.DragEvent, item: PaletteItemDefinition) => void
  onClose?: () => void
  selectedComponent?: Record<string, any> | null
  activeParameter?: { name: string; value: any } | null
  canvasNodes?: any[]
  adaptiveMode?: DesignerMode
  enabledToolsets?: string[]
  showAdvanced?: boolean
  onOpenToolsets?: () => void
  onToggleShowAdvanced?: () => void
}

const CATEGORY_ICON_MAP: Record<string, any> = {
  // Flow Studio
  'Triggers & Events': Clock,
  'Control Flow': GitFork,
  'DataTable Management': Table,
  'Microsoft Office': Briefcase,
  'File Operations': FileText,
  'Folder Operations': Folder,
  'FTP & SFTP Transfer': Network,
  'Time & Waiting': RotateCcw,
  'Data & Mapping': Variable,
  'Integrations': Globe,
  'AI & Agents': Bot,
  'Documents': FileText,
  'Human Tasks': UserCheck,
  'Desktop & Browser': AppWindow,
  'Keyboard & Mouse': MousePointer,
  'Screenshot & Screen Capture': Camera,
  'Reliability & Security': ShieldCheck,
  'Development & Testing': FlaskConical,
  'Reusable Modules': Boxes,
  'PDF & Documents': FileCheck,
  'IBM Terminal & Mainframe': Terminal,
  'JSON Data Processing': Braces,
  'XML & SOAP Services': Code2,
  'Cryptography & Security': Lock,
  'Security & Identity': Lock,
  'Credential Management': ShieldCheck,
  'Async & Sync Orchestration': Split,
  // Process Capture Studio
  'Capture Session': Video,
  'Application & Window': AppWindow,
  'Mouse & Keyboard': MousePointer,
  'UI Element Discovery': Search,
  'Browser Capture': Globe,
  'Screen & Evidence': Camera,
  'Privacy & Governance': ShieldCheck,
  'Process Reconstruction': GitFork,
  'Replay & Validation': RotateCcw,
  // Agent Studio
  'Agent Roles & Personas': Bot,
  'Models & Prompts': Sparkles,
  'Tools & Integrations': Cpu,
  'Multi-Agent Topology': GitBranch,
  'Memory & State': Database,
  'Guardrails & Safety': ShieldAlert,
  // Document Studio
  'Ingestion & Preprocessing': UploadCloud,
  'Extraction Models': Table,
  'Rules & Confidence Gate': CheckCircle,
  'Classification & Routing': Layers,
  'Human-in-the-Loop Review': UserCheck,
  'Export & Publishing': Download,
  // Knowledge Studio
  'Connectors & Ingestion': FolderInput,
  'Chunking & Partitioning': Scissors,
  'Embedding Models': Binary,
  'Vector Indexing': Database,
  'Retrieval & Reranking': Search,
  'Grounding & Evaluation': Award,
  // App Studio
  'Layout & Containers': LayoutGrid,
  'Form Inputs & Controls': Type,
  'Data Displays & Grids': Table,
  'Interactive Actions': PlayCircle,
  // Skills Studio
  'MCP Protocol Tools': Cpu,
  'Governed Skill Contracts': FileCheck,
  'Security & Governance': ShieldCheck,
  // Test Studio
  'Fixtures & Datasets': Database,
  'Mocks & Stubs': Radio,
  'Assertions & Evaluators': CheckSquare,
  'Fault Injection & Chaos': ZapOff,
}

/**
 * Resolves a function-specific Lucide icon component by name,
 * with category and global fallbacks so every tool has a distinctive visual indicator.
 */
export function getActivityIcon(iconName?: any, category?: string) {
  if (iconName && (typeof iconName === 'function' || typeof iconName === 'object')) {
    return iconName
  }
  if (iconName && typeof iconName === 'string' && (LucideIcons as any)[iconName]) {
    return (LucideIcons as any)[iconName]
  }
  if (category && CATEGORY_ICON_MAP[category]) {
    return CATEGORY_ICON_MAP[category]
  }
  return Layers
}

export const DEFAULT_STUDIO_FAVORITES: Record<string, string[]> = {
  flow: ['FLOW_START', 'FLOW_END', 'TRG_MANUAL_START', 'FLOW_DECISION', 'MESSAGE_BOX', 'INT_HTTP_REQUEST', 'AI_AGENT_RUN'],
  capture: ['CAP_START_RECORD', 'CAP_MOUSE_CLICK', 'CAP_TYPE_TEXT', 'CAP_PII_BLUR_REGION'],
  agent: ['SUPERVISOR_AGENT', 'SPECIALIST_AGENT', 'MCP_TOOL_BINDING', 'AGENT_SAFETY_GUARDRAIL'],
  document: ['DOC_INGESTION', 'OCR_PREPROCESSOR', 'FORM_KEY_VALUE', 'CONFIDENCE_THRESHOLD_GATE'],
  knowledge: ['KNOW_CONNECTOR_INGEST', 'KNOW_SEMANTIC_CHUNKER', 'KNOW_HYBRID_SEARCH'],
  app: ['APP_GRID_LAYOUT', 'APP_FORM_INPUT', 'APP_TRIGGER_BUTTON'],
  skills: ['SKILL_MCP_CONNECTOR', 'SKILL_GOVERNED_CONTRACT'],
  test: ['TEST_GOLDEN_FIXTURE', 'TEST_MOCK_SERVICE', 'TEST_ASSERTION_VERIFIER'],
}

export function getStudioFavorites(studioId?: string): string[] {
  const studio = (studioId || 'flow').toLowerCase()
  const fallback = DEFAULT_STUDIO_FAVORITES[studio] || DEFAULT_STUDIO_FAVORITES.flow
  try {
    const raw = localStorage.getItem(`architectiq:palette_favorites_${studio}`)
    if (raw !== null && raw !== undefined) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {}
  return fallback
}

export function setStudioFavorites(studioId: string | undefined, favs: string[]) {
  const studio = (studioId || 'flow').toLowerCase()
  try {
    localStorage.setItem(`architectiq:palette_favorites_${studio}`, JSON.stringify(favs))
    window.dispatchEvent(
      new CustomEvent('architectiq:favorites_updated', {
        detail: { studio, favorites: favs },
      })
    )
  } catch {}
}

export const UniversalPalette: React.FC<UniversalPaletteProps> = ({
  activeStudioId,
  categories: _initialCategories,
  onInsertItem,
  onDragStartItem,
  onClose,
  selectedComponent,
  activeParameter,
  canvasNodes,
  adaptiveMode = 'DEVELOPER',
  enabledToolsets,
  showAdvanced = false,
  onOpenToolsets: _onOpenToolsets,
  onToggleShowAdvanced: _onToggleShowAdvanced,
}) => {
  const [canonicalActivities, setCanonicalActivities] = useState<any[]>([])
  const [categoriesList, setCategoriesList] = useState<string[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [favorites, setFavorites] = useState<string[]>(() => getStudioFavorites(activeStudioId))
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [activePaletteTab, setActivePaletteTab] = useState<'activities' | 'favorites'>('activities')
  const [favFilterSearch, setFavFilterSearch] = useState('')
  const [presentationMode, setPresentationMode] = useState<'compact' | 'detailed'>('compact')

  const currentToolsets = useMemo(() => {
    if (enabledToolsets && enabledToolsets.length > 0) return enabledToolsets
    return getStoredToolsetsForMode(adaptiveMode)
  }, [enabledToolsets, adaptiveMode])

  // Studio-specific configuration on activeStudioId change
  useEffect(() => {
    setSelectedCategory('ALL')
    setCanonicalActivities([])
    setLoading(true)

    const studio = (activeStudioId || 'flow').toLowerCase()
    setFavorites(getStudioFavorites(studio))

    // Always open Activities Palette in collapse mode by category
    setExpanded({})
  }, [activeStudioId])

  // Fetch activities from backend registry API filtered by active Studio
  useEffect(() => {
    let isCancelled = false
    const controller = new AbortController()

    const fetchActivities = async () => {
      setLoading(true)
      try {
        const studioParam = activeStudioId ? `?studio_id=${encodeURIComponent(activeStudioId)}` : ''
        const baseUrl = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
          ? window.location.origin
          : 'http://localhost'
        const res = await fetch(`${baseUrl}/designer/activities${studioParam}`, {
          signal: controller.signal,
        })
        if (res.ok && !isCancelled) {
          const data = await res.json()
          setCanonicalActivities(data.activities || [])
          setCategoriesList(data.categories || [])
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          // Graceful fallback to adapter categories
        }
      } finally {
        if (!isCancelled) {
          setLoading(false)
        }
      }
    }

    fetchActivities()

    return () => {
      isCancelled = true
      controller.abort()
    }
  }, [activeStudioId])

  const toggleCategory = (catName: string) => {
    setExpanded((prev) => {
      const current = prev[catName] !== undefined ? prev[catName] : true
      return { ...prev, [catName]: !current }
    })
  }

  const expandAllCategories = () => {
    const next: Record<string, boolean> = {}
    orderedCategoryEntries.forEach(([catName]) => {
      next[catName] = true
    })
    setExpanded(next)
  }

  const collapseAllCategories = () => {
    const next: Record<string, boolean> = {}
    orderedCategoryEntries.forEach(([catName]) => {
      next[catName] = false
    })
    setExpanded(next)
  }

  const toggleFavorite = (idOrItem: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    const targetId = typeof idOrItem === 'string' ? idOrItem : idOrItem.id || idOrItem.type
    if (!targetId) return

    setFavorites((prev) => {
      const isAlready = prev.some((f) => {
        if (f === targetId) return true
        if (typeof idOrItem === 'object') {
          if (idOrItem.id && f === idOrItem.id) return true
          if (idOrItem.type && f === idOrItem.type) return true
          if (idOrItem.name && f === idOrItem.name) return true
        }
        return false
      })

      const next = isAlready
        ? prev.filter((f) => {
            if (f === targetId) return false
            if (typeof idOrItem === 'object') {
              if (idOrItem.id && f === idOrItem.id) return false
              if (idOrItem.type && f === idOrItem.type) return false
              if (idOrItem.name && f === idOrItem.name) return false
            }
            return true
          })
        : [...prev, targetId]

      setStudioFavorites(activeStudioId, next)
      return next
    })
  }

  const resetFavorites = () => {
    const studio = (activeStudioId || 'flow').toLowerCase()
    const defaults = DEFAULT_STUDIO_FAVORITES[studio] || DEFAULT_STUDIO_FAVORITES.flow
    setFavorites(defaults)
    setStudioFavorites(studio, defaults)
  }

  const handleDragStart = (e: React.DragEvent, item: any) => {
    const payload = {
      type: item.id || item.type,
      label: item.name || item.label,
      category: item.category,
      icon: item.icon,
      config: item.initialConfig || {},
      inputs: item.inputs || [],
      outputs: item.outputs || [],
    }
    e.dataTransfer.setData('application/architectiq-node', JSON.stringify(payload))
    e.dataTransfer.effectAllowed = 'copy'
    if (onDragStartItem) {
      onDragStartItem(e, item)
    }
  }

  // Filtered Activities
  const effectiveActivities = useMemo(() => {
    if (canonicalActivities.length > 0) return canonicalActivities
    if (_initialCategories && _initialCategories.length > 0) {
      const items: any[] = []
      _initialCategories.forEach((cat) => {
        (cat.items || []).forEach((it) => {
          items.push({
            id: it.id || it.type,
            name: it.label || it.name,
            category: cat.title || cat.name || it.category || 'General',
            description: it.description || '',
            initialConfig: it.initialConfig,
            type: it.type,
          })
        })
      })
      return items
    }
    return []
  }, [canonicalActivities, _initialCategories])

  const filteredActivities = useMemo(() => {
    const s = search.toLowerCase()
    return effectiveActivities
      .map((act) => {
        const visCheck = isActivityVisibleInMode(
          act,
          adaptiveMode,
          currentToolsets,
          showAdvanced
        )
        return {
          ...act,
          isVisibleInMode: visCheck.visible,
          isGuided: visCheck.isGuided,
          isAdvanced: visCheck.isAdvanced,
        }
      })
      .filter((act) => {
        if (!act.isVisibleInMode) return false
        const matchCat = selectedCategory === 'ALL' || act.category === selectedCategory
        const cleanS = s.trim().replace(/[^a-z0-9]/g, '')
        const cleanName = (act.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
        const cleanId = (act.id || '').toLowerCase().replace(/[^a-z0-9]/g, '')
        const matchSearch =
          !s ||
          (act.name || '').toLowerCase().includes(s) ||
          (act.id || '').toLowerCase().includes(s) ||
          (act.description || '').toLowerCase().includes(s) ||
          (act.category || '').toLowerCase().includes(s) ||
          (cleanS.length >= 2 && (cleanName.includes(cleanS) || cleanId.includes(cleanS)))
        return matchCat && matchSearch
      })
  }, [effectiveActivities, search, selectedCategory, adaptiveMode, currentToolsets, showAdvanced])

  // Group by category
  const groupedCategories = useMemo(() => {
    const groups: Record<string, any[]> = {}
    filteredActivities.forEach((act) => {
      const cat = act.category || 'General'
      if (!groups[cat]) groups[cat] = []
      groups[cat].push(act)
    })
    return groups
  }, [filteredActivities])

  // Ordered categories respecting studio canonical sequence, strictly hiding empty categories
  const orderedCategoryEntries = useMemo(() => {
    const entries = Object.entries(groupedCategories).filter(([_, items]) => items.length > 0)
    if (categoriesList.length === 0) return entries
    return entries.sort(([catA], [catB]) => {
      const idxA = categoriesList.indexOf(catA)
      const idxB = categoriesList.indexOf(catB)
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return catA.localeCompare(catB)
    })
  }, [groupedCategories, categoriesList])

  // Listen to global expand / collapse commands from main menu
  useEffect(() => {
    const handleExpand = () => {
      const next: Record<string, boolean> = {}
      orderedCategoryEntries.forEach(([catName]) => {
        next[catName] = true
      })
      setExpanded(next)
    }
    const handleCollapse = () => {
      const next: Record<string, boolean> = {}
      orderedCategoryEntries.forEach(([catName]) => {
        next[catName] = false
      })
      setExpanded(next)
    }
    window.addEventListener('architectiq:expand_palette_categories', handleExpand)
    window.addEventListener('architectiq:collapse_palette_categories', handleCollapse)
    return () => {
      window.removeEventListener('architectiq:expand_palette_categories', handleExpand)
      window.removeEventListener('architectiq:collapse_palette_categories', handleCollapse)
    }
  }, [orderedCategoryEntries])

  // Check whether an activity is favorited
  const checkIsFav = useCallback(
    (item: any) => {
      if (!Array.isArray(favorites) || favorites.length === 0) return false
      return favorites.some(
        (f) =>
          f === item.id ||
          (item.type && f === item.type) ||
          (item.name && f === item.name)
      )
    },
    [favorites]
  )

  // Favorites list
  const favoriteItems = useMemo(() => {
    return effectiveActivities.filter(checkIsFav)
  }, [effectiveActivities, checkIsFav])

  // Filtered favorites for dedicated Favorites Tab view
  const filteredFavorites = useMemo(() => {
    const s = favFilterSearch.trim().toLowerCase()
    if (!s) return favoriteItems
    return favoriteItems.filter((fav) => {
      return (
        (fav.name || '').toLowerCase().includes(s) ||
        (fav.id || '').toLowerCase().includes(s) ||
        (fav.description || '').toLowerCase().includes(s) ||
        (fav.category || '').toLowerCase().includes(s)
      )
    })
  }, [favoriteItems, favFilterSearch])

  // Check whether this activity is actually present on the current canvas
  const isItemInCanvas = useCallback(
    (item: any) => {
      if (!Array.isArray(canvasNodes) || canvasNodes.length === 0) return false
      const itemId = String(item.id || '').trim().toUpperCase()
      const itemType = String(item.type || '').trim().toUpperCase()
      const itemName = String(item.name || item.label || '').trim().toLowerCase()

      return canvasNodes.some((node: any) => {
        const d = node.data || {}
        const nActivityId = String(d.activity_id || d.nodeType || '').trim().toUpperCase()
        const nType = String(node.type || '').trim().toUpperCase()
        const nLabel = String(d.label || '').trim().toLowerCase()

        // 1. Exact match on unique activity ID
        if (itemId && nActivityId && itemId === nActivityId) {
          if (itemName && nLabel && itemName !== nLabel) return false
          return true
        }

        // 2. Exact match on activity label / name
        if (itemName && nLabel && itemName === nLabel) {
          return true
        }

        // 3. Match on node semantic type if activity ID not set, ensuring labels match
        if (itemType && (itemType === nActivityId || itemType === nType)) {
          if (itemName && nLabel && itemName !== nLabel) return false
          return true
        }

        return false
      })
    },
    [canvasNodes]
  )

  // Match helper to determine if a palette activity reflects the selected object in canvas
  const isItemMatched = useCallback((item: any) => {
    if (!selectedComponent) return false

    // If canvasNodes is supplied, ensure the selected component still exists on the canvas
    if (Array.isArray(canvasNodes)) {
      if (canvasNodes.length === 0) return false
      const stillInCanvas = canvasNodes.some((n) => n.id === selectedComponent.id)
      if (!stillInCanvas) return false
    }

    const targetActivityId = String(
      selectedComponent.activity_id ||
      selectedComponent.data?.activity_id ||
      selectedComponent.data?.nodeType ||
      ''
    ).trim().toUpperCase()
    const targetType = String(
      selectedComponent.nodeType ||
      selectedComponent.type ||
      selectedComponent.data?.type ||
      ''
    ).trim().toUpperCase()
    const targetLabel = String(selectedComponent.label || selectedComponent.name || '').trim().toLowerCase()

    const itemId = String(item.id || '').trim().toUpperCase()
    const itemType = String(item.type || '').trim().toUpperCase()
    const itemName = String(item.name || item.label || '').trim().toLowerCase()

    // 1. Exact match on unique activity ID
    if (itemId && targetActivityId && itemId === targetActivityId) {
      if (itemName && targetLabel && itemName !== targetLabel) {
        return false
      }
      return true
    }

    // 2. Exact match on activity label / name
    if (itemName && targetLabel && itemName === targetLabel) {
      return true
    }

    // 3. Fallback match on type, ensuring conflicting labels are not mismatched
    if (itemType && (itemType === targetType || itemType === targetActivityId)) {
      if (itemName && targetLabel && itemName !== targetLabel) {
        return false
      }
      return true
    }

    return false
  }, [selectedComponent, canvasNodes])

  // Automatically expand category holding the selected component
  useEffect(() => {
    if (!selectedComponent) return
    for (const [catName, catItems] of orderedCategoryEntries) {
      if (catItems.some(isItemMatched)) {
        setExpanded((prev) => ({ ...prev, [catName]: true }))
        break
      }
    }
  }, [selectedComponent, orderedCategoryEntries, isItemMatched])

  const studioDisplayName = (activeStudioId || 'flow').toUpperCase()

  return (
    <div
      data-testid="universal-activity-palette"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--card)',
        color: 'var(--foreground)',
        fontSize: '0.74rem',
      }}
    >
      {/* 1. Header Toolbar */}
      <div
        style={{
          padding: '8px 10px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'color-mix(in srgb, var(--foreground) 3%, var(--card))',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers size={14} color="var(--accent, #BA9731)" />
          <span style={{ fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.04em' }}>
            {studioDisplayName} PALETTE
          </span>
          <span
            data-testid="palette-activity-count-badge"
            style={{
              fontSize: '0.6rem',
              fontWeight: 800,
              padding: '1px 5px',
              borderRadius: 8,
              background: 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)',
              color: 'var(--accent, #BA9731)',
            }}
          >
            {canonicalActivities.length || effectiveActivities.length}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            data-testid="palette-collapse-btn"
            onClick={onClose}
            title="Collapse Activity Palette (Ctrl+P)"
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
            <ChevronLeft size={13} />
          </button>
        )}
      </div>

      {/* 2. Top Navigation Tabs: Activities vs Favorites */}
      <div
        data-testid="palette-tabs-nav"
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          background: 'color-mix(in srgb, var(--foreground) 2.5%, var(--card))',
          padding: '2px 6px 0 6px',
          gap: 4,
        }}
      >
        <button
          type="button"
          data-testid="palette-tab-activities"
          onClick={() => setActivePaletteTab('activities')}
          style={{
            flex: 1,
            padding: '5px 8px',
            border: 'none',
            borderBottom: activePaletteTab === 'activities' ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
            background: activePaletteTab === 'activities' ? 'var(--card)' : 'transparent',
            color: activePaletteTab === 'activities' ? 'var(--foreground)' : 'var(--muted-foreground)',
            fontWeight: activePaletteTab === 'activities' ? 800 : 600,
            fontSize: '0.68rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            borderRadius: '4px 4px 0 0',
            transition: 'all 0.15s ease',
          }}
        >
          <Layers size={11} style={{ color: activePaletteTab === 'activities' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)' }} />
          <span>Activities</span>
          <span
            data-testid="palette-tab-activities-count"
            style={{
              fontSize: '0.58rem',
              fontWeight: 700,
              padding: '1px 5px',
              borderRadius: 10,
              background: activePaletteTab === 'activities' ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)' : 'color-mix(in srgb, var(--foreground) 6%, transparent)',
              color: activePaletteTab === 'activities' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
            }}
          >
            {filteredActivities.length}
          </span>
        </button>

        <button
          type="button"
          data-testid="palette-tab-favorites"
          onClick={() => setActivePaletteTab('favorites')}
          style={{
            flex: 1,
            padding: '5px 8px',
            border: 'none',
            borderBottom: activePaletteTab === 'favorites' ? '2px solid var(--accent, #BA9731)' : '2px solid transparent',
            background: activePaletteTab === 'favorites' ? 'var(--card)' : 'transparent',
            color: activePaletteTab === 'favorites' ? 'var(--foreground)' : 'var(--muted-foreground)',
            fontWeight: activePaletteTab === 'favorites' ? 800 : 600,
            fontSize: '0.68rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            borderRadius: '4px 4px 0 0',
            transition: 'all 0.15s ease',
          }}
        >
          <Star size={11} color="var(--accent, #BA9731)" fill={favoriteItems.length > 0 ? 'var(--accent, #BA9731)' : 'none'} />
          <span>Favorites</span>
          <span
            data-testid="palette-tab-favorites-count"
            style={{
              fontSize: '0.58rem',
              fontWeight: 700,
              padding: '1px 5px',
              borderRadius: 10,
              background: activePaletteTab === 'favorites' ? 'color-mix(in srgb, var(--accent, #BA9731) 18%, transparent)' : 'color-mix(in srgb, var(--foreground) 6%, transparent)',
              color: activePaletteTab === 'favorites' ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
            }}
          >
            {favoriteItems.length}
          </span>
        </button>
      </div>

      {/* VIEW 1: ACTIVITIES TAB */}
      {activePaletteTab === 'activities' && (
        <>
          {/* Search & Category Select Bar */}
          <div style={{ padding: '6px 8px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 6 }}>
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--background)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '3px 6px',
              }}
            >
              <Search size={11} color="var(--muted-foreground)" />
              <input
                type="text"
                placeholder="Search activities & components..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--foreground)',
                  fontSize: '0.7rem',
                }}
              />
            </div>
            <select
              data-testid="palette-category-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                background: 'var(--background)',
                color: 'var(--foreground)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.66rem',
                padding: '2px 4px',
                outline: 'none',
              }}
            >
              <option value="ALL">All Categories</option>
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Categories Toolbar: Expand All & Collapse All Controls */}
          <div
            data-testid="palette-categories-toolbar"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '3px 8px',
              background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
              borderBottom: '1px solid var(--border)',
              fontSize: '0.62rem',
              color: 'var(--muted-foreground)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontWeight: 600 }}>{orderedCategoryEntries.length} Categories</span>
              <span>•</span>
              <span>{filteredActivities.length} Activities</span>
              <span
                data-testid="palette-mode-indicator-badge"
                style={{
                  fontSize: '0.54rem',
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  color: 'var(--accent, #BA9731)',
                  background: 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)',
                  padding: '1px 5px',
                  borderRadius: 3,
                }}
              >
                {adaptiveMode.toLowerCase()}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ display: 'inline-flex', borderRadius: 3, border: '1px solid var(--border)', overflow: 'hidden' }}>
                <button
                  type="button"
                  data-testid="palette-view-compact-btn"
                  title="Compact activity view"
                  aria-label="Compact activity view"
                  onClick={() => setPresentationMode('compact')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 20,
                    height: 20,
                    background: presentationMode === 'compact' ? 'var(--accent, #BA9731)' : 'transparent',
                    color: presentationMode === 'compact' ? '#fff' : 'var(--muted-foreground)',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                >
                  <List size={12} />
                </button>
                <button
                  type="button"
                  data-testid="palette-view-detailed-btn"
                  title="Detailed activity view"
                  aria-label="Detailed activity view"
                  onClick={() => setPresentationMode('detailed')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 20,
                    height: 20,
                    background: presentationMode === 'detailed' ? 'var(--accent, #BA9731)' : 'transparent',
                    color: presentationMode === 'detailed' ? '#fff' : 'var(--muted-foreground)',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                >
                  <LayoutGrid size={12} />
                </button>
              </div>
              <div style={{ width: 1, height: 12, background: 'var(--border)' }} />
              <button
                type="button"
                data-testid="palette-expand-all-btn"
                onClick={expandAllCategories}
                title="Expand all categories"
                aria-label="Expand all categories"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 20,
                  height: 20,
                  borderRadius: 3,
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <ChevronsDown size={12} />
              </button>
              <button
                type="button"
                data-testid="palette-collapse-all-btn"
                onClick={collapseAllCategories}
                title="Collapse all categories"
                aria-label="Collapse all categories"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 20,
                  height: 20,
                  borderRadius: 3,
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <ChevronsUp size={12} />
              </button>
            </div>
          </div>

      {/* Activities Grouped Tree - V5.0 Flat Architecture */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 2px' }}>
        {loading && (
          <div style={{ padding: 12, textAlign: 'center', fontSize: '0.68rem', color: 'var(--muted-foreground)' }}>
            Loading canonical activities...
          </div>
        )}
        {orderedCategoryEntries.map(([category, items]) => {
          const isExpanded = search.trim() !== '' ? true : (expanded[category] !== undefined ? expanded[category] : true)
          const CatIcon = CATEGORY_ICON_MAP[category] || Layers
          const activeCount = items.filter(isItemInCanvas).length
          const hasActiveItem = activeCount > 0
          const hasSelectedItem = items.some(isItemMatched)

          return (
            <div
              key={category}
              data-testid={`palette-category-group-${category}`}
              style={{
                marginBottom: 2,
                borderBottom: '1px solid var(--border)',
                background: 'transparent',
                transition: 'background 0.15s ease',
              }}
            >
              {/* Flat IDE-style Category Header */}
              <div
                data-testid={`palette-category-${category}`}
                onClick={() => toggleCategory(category)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 8px',
                  minHeight: 28,
                  cursor: 'pointer',
                  userSelect: 'none',
                  borderLeft: hasSelectedItem
                    ? '3px solid var(--accent, #BA9731)'
                    : '3px solid transparent',
                  background: hasSelectedItem
                    ? 'color-mix(in srgb, var(--accent, #BA9731) 12%, transparent)'
                    : isExpanded
                    ? 'color-mix(in srgb, var(--foreground) 3%, transparent)'
                    : 'transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', color: hasSelectedItem ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)' }}>
                  {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </span>
                <CatIcon
                  size={13}
                  color={hasSelectedItem ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)'}
                  style={{ flexShrink: 0 }}
                />
                <span
                  style={{
                    flex: 1,
                    fontSize: '0.70rem',
                    fontWeight: 600,
                    color: hasSelectedItem ? 'var(--accent, #BA9731)' : 'var(--foreground)',
                    letterSpacing: '0.01em',
                  }}
                >
                  {category}
                </span>

                {/* Active in Canvas Indicator Pill */}
                {hasActiveItem && (
                  <span
                    data-testid={`category-active-pill-${category}`}
                    title={`${activeCount} activity currently active in canvas`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      fontSize: '0.56rem',
                      fontWeight: 600,
                      background: 'color-mix(in srgb, var(--foreground) 5%, transparent)',
                      color: 'var(--muted-foreground)',
                      border: '1px solid var(--border)',
                      padding: '1px 5px',
                      borderRadius: 3,
                    }}
                  >
                    {activeCount} in Canvas
                  </span>
                )}

                <span
                  style={{
                    fontSize: '0.60rem',
                    color: 'var(--muted-foreground)',
                    padding: '0 3px',
                    fontWeight: 600,
                  }}
                >
                  {items.length}
                </span>
              </div>

              {isExpanded && (
                <div style={{ padding: '2px 4px 4px 14px', display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {items.map((item) => {
                    const isFav = checkIsFav(item)
                    const inCanvas = isItemInCanvas(item)
                    const isReflected = isItemMatched(item)
                    const isCompact = presentationMode === 'compact'

                    return (
                      <div
                        key={`${category}-${item.id || item.type}-${item.name || ''}`}
                        data-testid={`palette-item-${item.id || item.type}`}
                        data-reflected={isReflected ? 'true' : 'false'}
                        data-in-canvas={inCanvas ? 'true' : 'false'}
                        ref={(el) => {
                          if (el && isReflected && typeof el.scrollIntoView === 'function') {
                            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                          }
                        }}
                        draggable
                        onDragStart={(e) => handleDragStart(e, item)}
                        onClick={() => onInsertItem && onInsertItem(item)}
                        style={{
                          display: 'flex',
                          alignItems: isCompact ? 'center' : 'flex-start',
                          gap: 6,
                          padding: isCompact ? '3px 6px' : '5px 8px',
                          minHeight: isCompact ? 26 : 42,
                          borderRadius: 3,
                          cursor: 'grab',
                          background: isReflected
                            ? 'color-mix(in srgb, var(--accent, #BA9731) 14%, transparent)'
                            : 'transparent',
                          borderLeft: isReflected
                            ? '3px solid var(--accent, #BA9731)'
                            : '3px solid transparent',
                          borderTop: 'none',
                          borderRight: 'none',
                          borderBottom: 'none',
                          transition: 'background 0.12s ease',
                        }}
                        onMouseEnter={(e) => {
                          if (!isReflected) (e.currentTarget as HTMLElement).style.background = 'color-mix(in srgb, var(--foreground) 5%, transparent)'
                        }}
                        onMouseLeave={(e) => {
                          if (!isReflected) (e.currentTarget as HTMLElement).style.background = 'transparent'
                        }}
                      >
                        {(() => {
                          const ItemIcon = getActivityIcon(item.icon, category)
                          return (
                            <ItemIcon
                              size={12}
                              color={isReflected ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)'}
                              style={{ flexShrink: 0, opacity: 0.9, marginTop: isCompact ? 0 : 2 }}
                            />
                          )
                        })()}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
                            <span style={{ fontWeight: 500, fontSize: '0.67rem', color: isReflected ? 'var(--accent, #BA9731)' : 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.name}
                            </span>
                            {item.isGuided && (
                              <span
                                data-testid="palette-guided-badge"
                                style={{
                                  fontSize: '0.50rem',
                                  fontWeight: 700,
                                  background: 'color-mix(in srgb, var(--accent, #BA9731) 14%, transparent)',
                                  color: 'var(--accent, #BA9731)',
                                  border: '1px solid color-mix(in srgb, var(--accent, #BA9731) 32%, transparent)',
                                  padding: '0 3px',
                                  borderRadius: 2,
                                  flexShrink: 0,
                                  letterSpacing: '0.02em',
                                }}
                              >
                                Guided
                              </span>
                            )}
                            {item.isAdvanced && (
                              <span
                                data-testid="palette-advanced-badge"
                                style={{
                                  fontSize: '0.50rem',
                                  fontWeight: 600,
                                  background: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                                  color: 'var(--muted-foreground)',
                                  border: '1px solid var(--border)',
                                  padding: '0 3px',
                                  borderRadius: 2,
                                  flexShrink: 0,
                                }}
                              >
                                Adv
                              </span>
                            )}
                            {inCanvas && (
                              <span
                                data-testid="palette-reflected-badge"
                                style={{
                                  fontSize: '0.52rem',
                                  fontWeight: 600,
                                  background: isReflected ? 'var(--accent, #BA9731)' : 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                                  color: isReflected ? '#fff' : 'var(--muted-foreground)',
                                  border: isReflected ? '1px solid var(--accent, #BA9731)' : '1px solid var(--border)',
                                  padding: '1px 4px',
                                  borderRadius: 2,
                                  flexShrink: 0,
                                }}
                              >
                                {isReflected ? 'Active in Canvas (Selected)' : 'Active in Canvas'}
                              </span>
                            )}
                          </div>
                          {!isCompact && item.description && (
                            <div
                              style={{
                                fontSize: '0.58rem',
                                color: 'var(--muted-foreground)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                marginTop: 1,
                              }}
                            >
                              {item.description}
                            </div>
                          )}
                          {isReflected && activeParameter && (
                            <div
                              style={{
                                fontSize: '0.56rem',
                                color: 'var(--accent, #BA9731)',
                                fontWeight: 700,
                                marginTop: 1,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 3,
                              }}
                            >
                              <span>Reflecting:</span>
                              <code style={{ background: 'color-mix(in srgb, var(--accent, #BA9731) 20%, transparent)', padding: '0 3px', borderRadius: 2 }}>
                                {activeParameter.name}
                              </code>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          data-testid={`fav-toggle-${item.id || item.type}`}
                          onClick={(e) => toggleFavorite(item, e)}
                          title={isFav ? 'Favorited — Click to remove from favorites' : 'Add to favorites'}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: isFav ? 'var(--accent, #BA9731)' : 'var(--muted-foreground)',
                            padding: 2,
                            opacity: isFav ? 1 : 0.6,
                            flexShrink: 0,
                          }}
                        >
                          <Star size={10} fill={isFav ? 'var(--accent, #BA9731)' : 'none'} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
      </>
      )}

      {/* VIEW 2: FAVORITES TAB */}
      {activePaletteTab === 'favorites' && (
        <div data-testid="palette-favorites-tab-content" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {/* Header controls for favorites: Search & Actions */}
          <div
            style={{
              padding: '6px 8px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              background: 'color-mix(in srgb, var(--foreground) 2%, var(--card))',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Star size={11} color="#eab308" fill="#eab308" />
                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--foreground)' }}>
                  Saved Favorites ({favoriteItems.length})
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  data-testid="palette-favorites-clear-btn"
                  onClick={() => {
                    setFavorites([])
                    setStudioFavorites(activeStudioId, [])
                  }}
                  title="Clear all saved favorites"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.6rem',
                    color: 'var(--muted-foreground)',
                    textDecoration: 'underline',
                  }}
                >
                  Clear All
                </button>
                <button
                  type="button"
                  data-testid="palette-favorites-reset-btn"
                  onClick={resetFavorites}
                  title="Reset favorites to default suggestions"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.6rem',
                    color: 'var(--muted-foreground)',
                    textDecoration: 'underline',
                  }}
                >
                  Reset Defaults
                </button>
              </div>
            </div>

            {/* Search filter for favorites */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--background)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                padding: '3px 6px',
              }}
            >
              <Search size={11} color="var(--muted-foreground)" />
              <input
                type="text"
                data-testid="palette-favorites-search"
                placeholder="Filter saved favorites..."
                value={favFilterSearch}
                onChange={(e) => setFavFilterSearch(e.target.value)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--foreground)',
                  fontSize: '0.68rem',
                }}
              />
              {favFilterSearch && (
                <button
                  type="button"
                  onClick={() => setFavFilterSearch('')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', padding: 0 }}
                >
                  <X size={10} />
                </button>
              )}
            </div>
          </div>

          {/* Favorites List or Empty State */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px' }}>
            {filteredFavorites.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {filteredFavorites.map((fav) => {
                  const FavIcon = getActivityIcon(fav.icon, fav.category)
                  const inCanvas = isItemInCanvas(fav)
                  const isSelected = isItemMatched(fav)

                  return (
                    <div
                      key={`fav-card-${fav.id || fav.type}-${fav.name}`}
                      data-testid={`fav-card-${fav.id || fav.type}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, fav)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 6,
                        border: isSelected
                          ? '1.5px solid var(--accent, #BA9731)'
                          : '1px solid var(--border)',
                        background: isSelected
                          ? 'color-mix(in srgb, var(--accent, #BA9731) 8%, var(--card))'
                          : 'var(--card)',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        cursor: 'grab',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <div
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 4,
                              background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <FavIcon size={12} color="var(--accent, #BA9731)" />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {fav.name}
                            </div>
                            <div style={{ fontSize: '0.58rem', color: 'var(--muted-foreground)' }}>
                              {fav.category}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          {inCanvas && (
                            <span
                              style={{
                                fontSize: '0.56rem',
                                fontWeight: 600,
                                padding: '1px 5px',
                                borderRadius: 3,
                                background: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
                                color: 'var(--muted-foreground)',
                                border: '1px solid var(--border)',
                              }}
                            >
                              In Canvas
                            </span>
                          )}
                          <button
                            type="button"
                            data-testid={`fav-insert-${fav.id || fav.type}`}
                            onClick={() => onInsertItem && onInsertItem(fav)}
                            title="Insert activity into canvas"
                            style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: 'var(--accent, #BA9731)',
                              color: '#fff',
                              border: 'none',
                              fontSize: '0.6rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            + Insert
                          </button>
                          <button
                            type="button"
                            data-testid={`fav-remove-${fav.id || fav.type}`}
                            onClick={(e) => toggleFavorite(fav, e)}
                            title="Remove from favorites"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '2px',
                              color: 'var(--muted-foreground)',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>

                      {fav.description && (
                        <div style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)', lineHeight: 1.3 }}>
                          {fav.description}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div
                data-testid="palette-favorites-empty-view"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '30px 16px',
                  textAlign: 'center',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: 'color-mix(in srgb, var(--accent, #BA9731) 15%, transparent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Star size={20} color="var(--accent, #BA9731)" />
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--foreground)', marginBottom: 4 }}>
                    {favFilterSearch ? 'No matching favorites found' : 'No favorites saved yet'}
                  </div>
                  <div style={{ fontSize: '0.64rem', color: 'var(--muted-foreground)', maxWidth: 220 }}>
                    {favFilterSearch
                      ? 'Try clearing the search filter.'
                      : 'Star any activity in the Activities tab to pin it here for rapid access.'}
                  </div>
                </div>
                {!favFilterSearch && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setActivePaletteTab('activities')}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 4,
                        background: 'var(--accent, #BA9731)',
                        color: '#fff',
                        border: 'none',
                        fontSize: '0.64rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Browse Activities
                    </button>
                    <button
                      type="button"
                      onClick={resetFavorites}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 4,
                        background: 'transparent',
                        border: '1px solid var(--border)',
                        color: 'var(--foreground)',
                        fontSize: '0.64rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Load Defaults
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Footer info */}
      <div
        style={{
          padding: '4px 8px',
          borderTop: '1px solid var(--border)',
          fontSize: '0.62rem',
          color: 'var(--muted-foreground)',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>Activities: {filteredActivities.length}</span>
        <span>Drag or click to insert</span>
      </div>
    </div>
  )
}
export default UniversalPalette
