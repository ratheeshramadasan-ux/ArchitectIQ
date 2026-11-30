import { useCallback, useState } from 'react'
import { useReactFlow, type Node } from '@xyflow/react'
import type {
  BoundsBox,
  ScopeBranch,
  ScopeFocusEntry,
  ViewportState,
} from './scopeNavigation'

export interface FitOptions {
  padding?: number // px around target box (default: 48)
  minZoom?: number // lower zoom clamp (default: 0.15)
  maxZoom?: number // upper zoom clamp (default: 1.25)
  duration?: number // animation ms (default: 220)
}

export function getNodesBounds(nodes: Node[]): BoundsBox | null {
  if (!nodes.length) return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const node of nodes) {
    const width =
      node.measured?.width ??
      (node.style?.width ? Number(node.style.width) : null) ??
      node.width ??
      180
    const height =
      node.measured?.height ??
      (node.style?.height ? Number(node.style.height) : null) ??
      node.height ??
      80
    const x = node.position.x
    const y = node.position.y

    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x + width > maxX) maxX = x + width
    if (y + height > maxY) maxY = y + height
  }

  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null
}

export function useScopeZoom(
  viewportWidth: number,
  viewportHeight: number,
  explicitRfInstance?: any
) {
  let hookInstance: any = null
  try {
    hookInstance = useReactFlow()
  } catch {
    // Graceful fallback if rendered outside a ReactFlowProvider
  }

  const rf = explicitRfInstance || hookInstance
  const [scopeStack, setScopeStack] = useState<ScopeFocusEntry[]>([])

  const getNodes = useCallback((): Node[] => {
    if (typeof rf?.getNodes === 'function') return rf.getNodes()
    return []
  }, [rf])

  const getViewport = useCallback((): ViewportState => {
    if (typeof rf?.getViewport === 'function') return rf.getViewport()
    return { x: 0, y: 0, zoom: 1 }
  }, [rf])

  const setViewport = useCallback(
    (viewport: ViewportState, options?: { duration?: number }) => {
      if (typeof rf?.setViewport === 'function') {
        rf.setViewport(viewport, options)
      }
    },
    [rf]
  )

  const fitView = useCallback(
    (options?: { padding?: number; duration?: number }) => {
      if (typeof rf?.fitView === 'function') {
        rf.fitView(options)
      }
    },
    [rf]
  )

  const computeFitViewport = useCallback(
    (bounds: BoundsBox, opts: FitOptions = {}): ViewportState => {
      const padding = opts.padding ?? 48
      const minZoom = opts.minZoom ?? 0.15
      const maxZoom = opts.maxZoom ?? 1.25

      const boxWidth = Math.max(bounds.maxX - bounds.minX, 1)
      const boxHeight = Math.max(bounds.maxY - bounds.minY, 1)

      const effectiveVpW = Math.max(viewportWidth || window.innerWidth || 1200, 400)
      const effectiveVpH = Math.max(viewportHeight || window.innerHeight || 800, 300)

      const availW = Math.max(effectiveVpW - padding * 2, 100)
      const availH = Math.max(effectiveVpH - padding * 2, 100)

      const rawZoom = Math.min(availW / boxWidth, availH / boxHeight)
      const zoom = Math.min(Math.max(rawZoom, minZoom), maxZoom)

      const centerX = (bounds.minX + bounds.maxX) / 2
      const centerY = (bounds.minY + bounds.maxY) / 2

      return {
        x: effectiveVpW / 2 - centerX * zoom,
        y: effectiveVpH / 2 - centerY * zoom,
        zoom,
      }
    },
    [viewportWidth, viewportHeight]
  )

  /**
   * 1) Auto-fit dropped flow/nodes inside a Try/Catch Scope
   * Pass either the newly dropped node IDs or the scope container itself.
   */
  const fitFlowInScope = useCallback(
    (
      scopeNodeId: string,
      targetNodeIds?: string[],
      branch?: ScopeBranch,
      opts: FitOptions = {}
    ) => {
      const allNodes = getNodes()
      const scopeNode = allNodes.find((n) => n.id === scopeNodeId)
      if (!scopeNode) return

      const childIds = new Set(
        ((scopeNode.data as any)?.childNodeIds as string[]) ||
        (scopeNode.data as any)?.config?.children ||
        []
      )

      const selectedTargets = targetNodeIds?.length
        ? allNodes.filter((n) => targetNodeIds.includes(n.id))
        : allNodes.filter(
            (n) =>
              n.parentId === scopeNodeId ||
              n.data?.parentContainerId === scopeNodeId ||
              childIds.has(n.id)
          )

      // Include the scope container itself if no child/dropped nodes exist yet
      const targetsToFit = selectedTargets.length
        ? [...selectedTargets, scopeNode]
        : [scopeNode]

      const bounds = getNodesBounds(targetsToFit)
      if (!bounds) return

      const currentViewport = getViewport()
      setScopeStack((prev) => {
        const alreadyTop = prev[prev.length - 1]?.scopeNodeId === scopeNodeId
        if (alreadyTop) {
          return prev.map((entry, idx) =>
            idx === prev.length - 1 ? { ...entry, branch: branch ?? entry.branch } : entry
          )
        }
        return [
          ...prev,
          {
            scopeNodeId,
            scopeLabel: String(scopeNode.data?.label ?? 'Scope'),
            branch,
            previousViewport: currentViewport,
          },
        ]
      })

      const nextViewport = computeFitViewport(bounds, opts)
      setViewport(nextViewport, { duration: opts.duration ?? 220 })
    },
    [computeFitViewport, getNodes, getViewport, setViewport]
  )

  /**
   * 2) Zoom INTO a Try/Catch scope (double-click, Drill In button, or Enter key)
   */
  const drillIntoScope = useCallback(
    (scopeNodeId: string, branch?: ScopeBranch, opts: FitOptions = {}) => {
      const allNodes = getNodes()
      const scopeNode = allNodes.find((n) => n.id === scopeNodeId)
      if (!scopeNode) return

      const childIds = new Set(
        ((scopeNode.data as any)?.childNodeIds as string[]) ||
        (scopeNode.data as any)?.config?.children ||
        []
      )

      const children = allNodes.filter(
        (n) =>
          n.parentId === scopeNodeId ||
          n.data?.parentContainerId === scopeNodeId ||
          childIds.has(n.id)
      )
      const bounds = getNodesBounds([scopeNode, ...children])
      if (!bounds) return

      const currentViewport = getViewport()
      setScopeStack((prev) => [
        ...prev,
        {
          scopeNodeId,
          scopeLabel: String(scopeNode.data?.label ?? 'Try / Catch Scope'),
          branch,
          previousViewport: currentViewport,
        },
      ])

      const nextViewport = computeFitViewport(bounds, {
        padding: 40,
        maxZoom: 1.35,
        duration: 220,
        ...opts,
      })
      setViewport(nextViewport, { duration: opts.duration ?? 220 })
    },
    [computeFitViewport, getNodes, getViewport, setViewport]
  )

  /**
   * 3) Zoom BACK OUT to the parent view or Main Canvas
   */
  const stepOutOfScope = useCallback(
    (toMainCanvas = false, duration = 220) => {
      setScopeStack((prev) => {
        if (prev.length === 0) return prev

        if (toMainCanvas) {
          const rootEntry = prev[0]
          setViewport(rootEntry.previousViewport, { duration })
          return []
        }

        const popped = prev[prev.length - 1]
        setViewport(popped.previousViewport, { duration })
        return prev.slice(0, -1)
      })
    },
    [setViewport]
  )

  /**
   * 4) Fit the entire Main Canvas flow cleanly
   */
  const fitMainCanvas = useCallback(
    (duration = 250) => {
      setScopeStack([])
      fitView({ padding: 0.14, duration })
    },
    [fitView]
  )

  /**
   * 5) Switch active branch (TRY, CATCH, FINALLY) in the current active scope
   */
  const selectBranch = useCallback((branch: ScopeBranch) => {
    setScopeStack((prev) => {
      if (prev.length === 0) return prev
      return prev.map((entry, idx) =>
        idx === prev.length - 1 ? { ...entry, branch } : entry
      )
    })
  }, [])

  /**
   * 6) Fit activities belonging to currently active canvas
   */
  const fitCurrentView = useCallback(
    (activeScopeNodeId?: string | null, duration = 250) => {
      if (!activeScopeNodeId || activeScopeNodeId === 'root') {
        fitMainCanvas(duration)
        return
      }
      const allNodes = getNodes()
      const scopeNode = allNodes.find((n) => n.id === activeScopeNodeId)
      const childIds = new Set(
        ((scopeNode?.data as any)?.childNodeIds as string[]) ||
        (scopeNode?.data as any)?.config?.children ||
        []
      )
      const childNodes = allNodes.filter(
        (n) =>
          n.parentId === activeScopeNodeId ||
          n.data?.parentContainerId === activeScopeNodeId ||
          childIds.has(n.id)
      )
      const targets = childNodes.length > 0 ? childNodes : (scopeNode ? [scopeNode] : [])
      const bounds = getNodesBounds(targets)
      if (bounds) {
        const vp = computeFitViewport(bounds, { padding: 48, minZoom: 0.2, maxZoom: 1.25 })
        setViewport(vp, { duration })
      }
    },
    [computeFitViewport, fitMainCanvas, getNodes, setViewport]
  )

  /**
   * Jump directly to an ancestor at arbitrary depth (e.g. from Level 10 to Level 2)
   */
  const jumpToDepth = useCallback(
    (index: number, duration = 220) => {
      setScopeStack((prev) => {
        if (index < 0) {
          if (prev.length > 0) {
            setViewport(prev[0].previousViewport, { duration })
          }
          return []
        }
        if (index >= prev.length) return prev
        const targetEntry = prev[index]
        setViewport(targetEntry.previousViewport, { duration })
        return prev.slice(0, index + 1)
      })
    },
    [setViewport]
  )

  const activeScope = scopeStack[scopeStack.length - 1] ?? null

  return {
    scopeStack,
    activeScope,
    fitFlowInScope,
    drillIntoScope,
    stepOutOfScope,
    jumpToDepth,
    fitMainCanvas,
    selectBranch,
    fitCurrentView,
    computeFitViewport,
    getViewport,
    setViewport,
  }
}
