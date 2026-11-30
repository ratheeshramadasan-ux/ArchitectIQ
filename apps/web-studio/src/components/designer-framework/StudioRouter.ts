/**
 * ArchitectIQ Universal Studio Router & Registry
 * Single Source of Truth for Studio Navigation across Vertical Sidebar and Horizontal Tabs.
 */

import {
  Workflow,
  Bot,
  FileText,
  Database,
  AppWindow,
  Video,
  Wrench,
  FlaskConical,
  type LucideIcon,
} from 'lucide-react'
import type { StudioId } from './StudioAdapter'

export interface StudioRouteDef {
  id: StudioId
  sidebarName: string
  displayName: string
  shortLabel: string
  icon: LucideIcon
  description: string
  routePath: string
}

export const CANONICAL_STUDIO_ROUTES: Record<StudioId, StudioRouteDef> = {
  flow: {
    id: 'flow',
    sidebarName: 'Flow Studio',
    displayName: 'Flow Studio',
    shortLabel: 'Flow',
    icon: Workflow,
    description: 'Durable multi-step workflow orchestration powered by Temporal DAGs.',
    routePath: '/studios/flow',
  },
  agent: {
    id: 'agent',
    sidebarName: 'Agent Studio',
    displayName: 'Agent Studio',
    shortLabel: 'Agent',
    icon: Bot,
    description: 'Multi-agent graphs, LLM tools, state machines, and LangGraph runtimes.',
    routePath: '/studios/agent',
  },
  document: {
    id: 'document',
    sidebarName: 'Document Studio',
    displayName: 'Document Studio',
    shortLabel: 'Document',
    icon: FileText,
    description: 'Document extraction pipelines, OCR stages, schema entities, and accuracy testing.',
    routePath: '/studios/document',
  },
  knowledge: {
    id: 'knowledge',
    sidebarName: 'Knowledge Studio',
    displayName: 'Knowledge Studio',
    shortLabel: 'Knowledge',
    icon: Database,
    description: 'RAG ingestion graphs, vector indexing, chunking, and semantic retrieval evaluation.',
    routePath: '/studios/knowledge',
  },
  app: {
    id: 'app',
    sidebarName: 'App Studio',
    displayName: 'App Studio',
    shortLabel: 'App',
    icon: AppWindow,
    description: 'Visual user application canvas, responsive layouts, data bindings, and preview.',
    routePath: '/studios/app',
  },
  capture: {
    id: 'capture',
    sidebarName: 'Process Capture Studio',
    displayName: 'Process Capture Studio',
    shortLabel: 'Capture',
    icon: Video,
    description: 'Desktop and browser process recorder, UIA selectors, and step generation.',
    routePath: '/studios/capture',
  },
  skills: {
    id: 'skills',
    sidebarName: 'Skills Studio',
    displayName: 'Skills Studio',
    shortLabel: 'Skills',
    icon: Wrench,
    description: 'Versioned capability contracts, semantic skill packaging, and execution policies.',
    routePath: '/studios/skills',
  },
  test: {
    id: 'test',
    sidebarName: 'Test Studio',
    displayName: 'Test Studio',
    shortLabel: 'Test',
    icon: FlaskConical,
    description: 'Automated evaluation suites, test fixtures, mocks, assertions, and SLA checks.',
    routePath: '/studios/test',
  },
}

export const ALL_STUDIO_IDS: StudioId[] = [
  'flow',
  'capture',
  'agent',
  'app',
  'document',
  'knowledge',
  'skills',
  'test',
]

/**
 * Resolves a sidebar navigation name into a canonical StudioId.
 */
export function sidebarNameToStudioId(name: string): StudioId | null {
  const normalized = name.trim().toLowerCase()
  for (const [id, route] of Object.entries(CANONICAL_STUDIO_ROUTES)) {
    if (
      route.sidebarName.toLowerCase() === normalized ||
      route.displayName.toLowerCase() === normalized ||
      route.shortLabel.toLowerCase() === normalized ||
      id.toLowerCase() === normalized
    ) {
      return id as StudioId
    }
  }
  // Alternate aliases
  if (normalized === 'universal designer') return 'flow'
  if (normalized === 'agent builder') return 'agent'
  if (normalized === 'process capture') return 'capture'
  return null
}

/**
 * Resolves a StudioId into its canonical vertical sidebar label.
 */
export function studioIdToSidebarName(id: StudioId): string {
  return CANONICAL_STUDIO_ROUTES[id]?.sidebarName || 'Flow Studio'
}

/**
 * Synchronize browser URL query or hash with the active studio.
 */
export function syncStudioUrl(studioId: StudioId, artifactId?: string) {
  try {
    const url = new URL(window.location.href)
    url.searchParams.set('studio', studioId)
    if (artifactId) {
      url.searchParams.set('artifact', artifactId)
    } else {
      url.searchParams.delete('artifact')
    }
    const currentParam = new URLSearchParams(window.location.search).get('studio')
    if (currentParam === studioId) {
      window.history.replaceState({ studioId, artifactId }, '', url.toString())
    } else {
      window.history.pushState({ studioId, artifactId }, '', url.toString())
    }
  } catch {}
}

/**
 * Read studio from current URL query or hash.
 */
export function readStudioFromUrl(): { studioId: StudioId | null; artifactId: string | null } {
  try {
    const params = new URLSearchParams(window.location.search)
    const studioParam = params.get('studio')
    const artifactParam = params.get('artifact')
    if (studioParam) {
      const resolved = sidebarNameToStudioId(studioParam)
      if (resolved) {
        return { studioId: resolved, artifactId: artifactParam }
      }
    }
  } catch {}
  return { studioId: null, artifactId: null }
}
