/**
 * ArchitectIQ V4.3 — Intelligent Semantic Auto Layout Engine
 * Production-grade, topology-aware layout kernel for Flow Studio & Universal Designer.
 * 
 * Features:
 * - Canonical graph topology analysis (sequential, branching, parallel, loops, try/catch scopes)
 * - Multi-strategy candidate generation (Horizontal, Vertical, Compact Balanced)
 * - Objective layout quality scoring (0-overlap hard constraint, crossing minimization, branch symmetry)
 * - Nested composite container awareness (recursive scope layout)
 * - Subgraph / selection-only layout preserving unaffected node positions
 * - Pinned & locked node respect
 */

import ELK from 'elkjs/lib/elk.bundled.js'
import type { Node, Edge } from '@xyflow/react'

export interface GraphTopology {
  entryNodeIds: string[]
  exitNodeIds: string[]
  decisionForks: Array<{ forkId: string; branches: string[] }>
  parallelForks: Array<{ forkId: string; joinId?: string; branches: string[] }>
  loopCycles: Array<{ headId: string; bodyIds: string[]; backEdgeIds: string[] }>
  containerScopes: Array<{ containerId: string; childIds: string[]; type: string }>
  disconnectedIslands: string[][]
  pinnedNodeIds: Set<string>
}

export interface LayoutQualityMetrics {
  overlapCount: number
  crossingCount: number
  bendCount: number
  boundingBox: { width: number; height: number }
  aspectRatio: number
  viewportCoverageScore: number
  branchSymmetryScore: number
  loopClearanceScore: number
  readabilityScore: number
  requiredZoom: number
  totalScore: number
}

export interface LayoutCandidate {
  id: 'horizontal' | 'vertical' | 'compact' | 'fit_view' | 'wrapped_horizontal' | 'wrapped_vertical' | 'horizontal_rl' | 'vertical_bt' | string
  name: string
  direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP' | string
  description: string
  nodes: Node[]
  edges: Edge[]
  metrics: LayoutQualityMetrics
  score: number
}

export interface SmartLayoutOptions {
  preferredStrategy?:
    | 'AUTO'
    | 'FIT_VIEW'
    | 'HORIZONTAL'
    | 'VERTICAL'
    | 'COMPACT'
    | 'HORIZONTAL_RL'
    | 'VERTICAL_BT'
    | 'WRAPPED_HORIZONTAL'
    | 'WRAPPED_VERTICAL'
  preferredDirection?: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP' | 'AUTO'
  selectedOnly?: boolean
  targetGroupId?: string
  density?: 'compact' | 'standard' | 'comfortable'
  spacingMode?: 'compact' | 'standard' | 'expanded'
  routingStyle?: 'orthogonal' | 'smooth'
  viewportWidth?: number
  viewportHeight?: number
  paddingLeft?: number
  paddingTop?: number
  nodeSpacing?: number
  layerSpacing?: number
  preservePinned?: boolean
  animate?: boolean
}

export interface SmartLayoutResult {
  nodes: Node[]
  edges: Edge[]
  winningCandidate: LayoutCandidate
  allCandidates: LayoutCandidate[]
  topology: GraphTopology
  metrics: LayoutQualityMetrics
  recommendedZoom?: number
}

const elk = new ELK()

/**
 * 1. Analyzes graph topology without altering canonical execution semantics
 */
export function analyzeGraphTopology(nodes: Node[], edges: Edge[]): GraphTopology {
  const inEdges = new Map<string, Edge[]>()
  const outEdges = new Map<string, Edge[]>()

  nodes.forEach((n) => {
    inEdges.set(n.id, [])
    outEdges.set(n.id, [])
  })

  edges.forEach((e) => {
    if (outEdges.has(e.source)) outEdges.get(e.source)!.push(e)
    if (inEdges.has(e.target)) inEdges.get(e.target)!.push(e)
  })

  // Detect Entry Nodes (no incoming edges or explicitly start/trigger)
  const entryNodeIds = nodes
    .filter((n) => {
      const type = String(n.data?.nodeType || n.type || '').toUpperCase()
      const isStart = type.includes('START') || type.includes('TRIGGER')
      return isStart || (inEdges.get(n.id)?.length === 0 && !n.data?.parentContainerId)
    })
    .map((n) => n.id)

  // Detect Exit Nodes (no outgoing edges or terminal/end)
  const exitNodeIds = nodes
    .filter((n) => {
      const type = String(n.data?.nodeType || n.type || '').toUpperCase()
      const isEnd = type.includes('END') || type.includes('TERMINAL') || type.includes('EXIT')
      return isEnd || (outEdges.get(n.id)?.length === 0 && !n.data?.parentContainerId)
    })
    .map((n) => n.id)

  // Detect Decision & Switch Forks
  const decisionForks: Array<{ forkId: string; branches: string[] }> = []
  nodes.forEach((n) => {
    const type = String(n.data?.nodeType || n.type || '').toUpperCase()
    const outs = outEdges.get(n.id) || []
    if (type.includes('DECISION') || type.includes('IF_ELSE') || type.includes('SWITCH') || outs.length >= 2) {
      decisionForks.push({
        forkId: n.id,
        branches: outs.map((e) => e.target),
      })
    }
  })

  // Detect Parallel Forks & Joins
  const parallelForks: Array<{ forkId: string; joinId?: string; branches: string[] }> = []
  nodes.forEach((n) => {
    const type = String(n.data?.nodeType || n.type || '').toUpperCase()
    if (type.includes('PARALLEL_SPLIT') || type.includes('PARALLEL_FORK') || type === 'FORK') {
      const outs = outEdges.get(n.id) || []
      // Find corresponding join
      const joinNode = nodes.find((jn) => {
        const jt = String(jn.data?.nodeType || jn.type || '').toUpperCase()
        return jt.includes('PARALLEL_JOIN') || jt.includes('JOIN')
      })
      parallelForks.push({
        forkId: n.id,
        joinId: joinNode?.id,
        branches: outs.map((e) => e.target),
      })
    }
  })

  // Detect Cycles / Loop Return Edges (DFS Back-Edge Detection)
  const loopCycles: Array<{ headId: string; bodyIds: string[]; backEdgeIds: string[] }> = []
  const visited = new Set<string>()
  const recStack = new Set<string>()
  const backEdges: Edge[] = []

  function dfsDetectCycles(nodeId: string) {
    visited.add(nodeId)
    recStack.add(nodeId)

    const neighbors = outEdges.get(nodeId) || []
    for (const edge of neighbors) {
      if (!visited.has(edge.target)) {
        dfsDetectCycles(edge.target)
      } else if (recStack.has(edge.target)) {
        backEdges.push(edge)
      }
    }
    recStack.delete(nodeId)
  }

  nodes.forEach((n) => {
    if (!visited.has(n.id)) dfsDetectCycles(n.id)
  })

  backEdges.forEach((be) => {
    const headId = be.target
    loopCycles.push({
      headId,
      bodyIds: [be.source],
      backEdgeIds: [be.id],
    })
  })

  // Detect Containers & Scopes
  const containerScopes: Array<{ containerId: string; childIds: string[]; type: string }> = []
  nodes.forEach((n) => {
    const type = String(n.data?.nodeType || n.type || '').toUpperCase()
    const isContainer =
      n.type === 'compositeNode' ||
      type.includes('SCOPE') ||
      type.includes('CONTAINER') ||
      Boolean((n.data?.config as any)?.children) ||
      Boolean(n.data?.childNodeIds)

    if (isContainer) {
      const childIds: string[] =
        (n.data?.childNodeIds as string[]) ||
        ((n.data?.config as any)?.children as string[]) ||
        nodes.filter((cn) => cn.data?.parentContainerId === n.id).map((cn) => cn.id)

      containerScopes.push({
        containerId: n.id,
        childIds,
        type,
      })
    }
  })

  // Detect Pinned or Locked Nodes
  const pinnedNodeIds = new Set<string>()
  nodes.forEach((n) => {
    if (n.data?.isPinned || n.data?.isLocked || (n.data?.config as any)?.is_pinned) {
      pinnedNodeIds.add(n.id)
    }
  })

  // Weakly Connected Components (Disconnected Islands)
  const islandVisited = new Set<string>()
  const disconnectedIslands: string[][] = []

  nodes.forEach((n) => {
    if (islandVisited.has(n.id)) return
    const island: string[] = []
    const queue: string[] = [n.id]
    islandVisited.add(n.id)

    while (queue.length > 0) {
      const curr = queue.shift()!
      island.push(curr)
      const adjacent = [
        ...(outEdges.get(curr) || []).map((e) => e.target),
        ...(inEdges.get(curr) || []).map((e) => e.source),
      ]
      adjacent.forEach((adjId) => {
        if (!islandVisited.has(adjId) && nodes.some((node) => node.id === adjId)) {
          islandVisited.add(adjId)
          queue.push(adjId)
        }
      })
    }
    disconnectedIslands.push(island)
  })

  return {
    entryNodeIds,
    exitNodeIds,
    decisionForks,
    parallelForks,
    loopCycles,
    containerScopes,
    disconnectedIslands,
    pinnedNodeIds,
  }
}

/**
 * 2. Dynamic Node Dimension Resolver
 */
export function resolveNodeDimensions(node: Node): { width: number; height: number } {
  // Respect measured bounds if available from React Flow
  if (node.measured && node.measured.width && node.measured.height) {
    return { width: Math.max(90, node.measured.width), height: Math.max(85, node.measured.height) }
  }
  if (node.width && node.height) {
    return { width: Math.max(90, node.width), height: Math.max(85, node.height) }
  }

  const type = String(node.data?.nodeType || node.type || '').toUpperCase()
  const displayMode = String(node.data?.displayMode || 'compact').toLowerCase()

  // Composite Container dimensions
  if (
    node.type === 'compositeNode' ||
    node.type === 'groupNode' ||
    node.type === 'group' ||
    type === 'GROUP' ||
    type.includes('SCOPE') ||
    type.includes('CONTAINER')
  ) {
    const isExpanded = node.data?.isExpanded !== false
    const w = (node.data as any)?.width || (node.style as any)?.width || 340
    const h = (node.data as any)?.height || (node.style as any)?.height || 180
    return isExpanded ? { width: Math.max(280, Number(w)), height: Math.max(140, Number(h)) } : { width: 240, height: 75 }
  }

  // Decision & Condition diamond/pill nodes
  if (type.includes('DECISION') || type.includes('IF_ELSE') || type.includes('SWITCH')) {
    return displayMode === 'compact' ? { width: 110, height: 95 } : { width: 140, height: 110 }
  }

  // Circular Start / Terminal nodes
  if (type.includes('START') || type.includes('END') || type.includes('TERMINAL') || type === 'TRIGGER') {
    return { width: 75, height: 80 }
  }

  // Standard Action / Variable / Integration nodes
  if (displayMode === 'compact') {
    return { width: 100, height: 90 }
  } else if (displayMode === 'expanded') {
    return { width: 200, height: 90 }
  }

  return { width: 100, height: 90 }
}

/**
 * Assigns distinct, non-overlapping anchor handles so no two connectors share the same point.
 */
export function assignNonOverlappingAnchors(
  nodes: Node[],
  edges: Edge[],
  direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP' | string
): Edge[] {
  const nodeMap = new Map<string, Node>()
  nodes.forEach((n) => nodeMap.set(n.id, n))

  const isVertical = direction === 'DOWN' || direction === 'UP'

  // Group outgoing edges by source
  const outMap = new Map<string, Edge[]>()
  // Group incoming edges by target
  const inMap = new Map<string, Edge[]>()

  edges.forEach((e) => {
    if (!outMap.has(e.source)) outMap.set(e.source, [])
    outMap.get(e.source)!.push(e)

    if (!inMap.has(e.target)) inMap.set(e.target, [])
    inMap.get(e.target)!.push(e)
  })

  const edgeSourceHandles = new Map<string, string>()
  const edgeTargetHandles = new Map<string, string>()

  // 1. Process Outgoing Edges per source node
  outMap.forEach((outEdges, sourceId) => {
    const srcNode = nodeMap.get(sourceId)
    const srcType = String(srcNode?.data?.nodeType || srcNode?.type || '').toUpperCase()
    const srcCategory = String((srcNode?.data as any)?.categoryTag || (srcNode?.data as any)?.category || '').toUpperCase()
    const isDecision =
      srcType.includes('DECISION') ||
      srcType.includes('IF_ELSE') ||
      srcCategory.includes('DECISION')
    const isSwitch =
      srcType.includes('SWITCH') ||
      srcCategory.includes('SWITCH')

    if (isDecision) {
      outEdges.forEach((e) => {
        // Strict preservation: NEVER flip or swap true / false branches
        const isExplicitTrue =
          e.sourceHandle === 'true' ||
          e.data?.connectorType === 'CONDITIONAL_TRUE' ||
          String(e.label || '').toLowerCase() === 'true'
        const isExplicitFalse =
          e.sourceHandle === 'false' ||
          e.data?.connectorType === 'CONDITIONAL_FALSE' ||
          String(e.label || '').toLowerCase() === 'false'

        if (isExplicitTrue) {
          edgeSourceHandles.set(e.id, 'true')
        } else if (isExplicitFalse) {
          edgeSourceHandles.set(e.id, 'false')
        } else if (e.sourceHandle && e.sourceHandle !== 'handle-right' && e.sourceHandle !== 'handle-bottom') {
          edgeSourceHandles.set(e.id, e.sourceHandle)
        } else {
          // Fallback based on handle ID or label
          edgeSourceHandles.set(e.id, e.sourceHandle || 'true')
        }
      })
      return
    }

    if (isSwitch) {
      outEdges.forEach((e, idx) => {
        if (e.sourceHandle === 'default' || String(e.label || '').toLowerCase().includes('default')) {
          edgeSourceHandles.set(e.id, 'default')
        } else if (e.sourceHandle && e.sourceHandle.startsWith('case_')) {
          edgeSourceHandles.set(e.id, e.sourceHandle)
        } else if (idx === 0) {
          edgeSourceHandles.set(e.id, 'case_1')
        } else if (idx === 1) {
          edgeSourceHandles.set(e.id, 'case_2')
        } else {
          edgeSourceHandles.set(e.id, 'default')
        }
      })
      return
    }

    if (outEdges.length === 1) {
      edgeSourceHandles.set(outEdges[0].id, isVertical ? 'handle-bottom' : 'handle-right')
    } else if (outEdges.length === 2) {
      const e1 = outEdges[0]
      const e2 = outEdges[1]
      const t1 = nodeMap.get(e1.target)
      const t2 = nodeMap.get(e2.target)

      if (isVertical) {
        if ((t1?.position?.x ?? 0) <= (t2?.position?.x ?? 0)) {
          edgeSourceHandles.set(e1.id, 'handle-bottom-left')
          edgeSourceHandles.set(e2.id, 'handle-bottom-right')
        } else {
          edgeSourceHandles.set(e1.id, 'handle-bottom-right')
          edgeSourceHandles.set(e2.id, 'handle-bottom-left')
        }
      } else {
        if ((t1?.position?.y ?? 0) <= (t2?.position?.y ?? 0)) {
          edgeSourceHandles.set(e1.id, 'handle-right-top')
          edgeSourceHandles.set(e2.id, 'handle-right-bottom')
        } else {
          edgeSourceHandles.set(e1.id, 'handle-right-bottom')
          edgeSourceHandles.set(e2.id, 'handle-right-top')
        }
      }
    } else {
      const availablePorts = isVertical
        ? ['handle-bottom-left', 'handle-bottom', 'handle-bottom-right', 'handle-right', 'handle-left']
        : ['handle-right-top', 'handle-right', 'handle-right-bottom', 'handle-top', 'handle-bottom']

      outEdges.forEach((e, idx) => {
        edgeSourceHandles.set(e.id, availablePorts[idx % availablePorts.length])
      })
    }
  })

  // 2. Process Incoming Edges per target node
  inMap.forEach((inEdges, targetId) => {
    const tgtNode = nodeMap.get(targetId)
    const tgtType = String(tgtNode?.data?.nodeType || tgtNode?.type || '').toUpperCase()
    const isDecisionOrSwitch =
      tgtType.includes('DECISION') ||
      tgtType.includes('IF_ELSE') ||
      tgtType.includes('SWITCH')

    if (isDecisionOrSwitch) {
      // Decision & Switch nodes only support handle-left and handle-top
      inEdges.forEach((e) => {
        edgeTargetHandles.set(e.id, isVertical ? 'handle-top' : 'handle-left')
      })
      return
    }

    if (inEdges.length === 1) {
      edgeTargetHandles.set(inEdges[0].id, isVertical ? 'handle-top' : 'handle-left')
    } else if (inEdges.length === 2) {
      const e1 = inEdges[0]
      const e2 = inEdges[1]
      const s1 = nodeMap.get(e1.source)
      const s2 = nodeMap.get(e2.source)

      if (isVertical) {
        if ((s1?.position?.x ?? 0) <= (s2?.position?.x ?? 0)) {
          edgeTargetHandles.set(e1.id, 'handle-top-left')
          edgeTargetHandles.set(e2.id, 'handle-top-right')
        } else {
          edgeTargetHandles.set(e1.id, 'handle-top-right')
          edgeTargetHandles.set(e2.id, 'handle-top-left')
        }
      } else {
        if ((s1?.position?.y ?? 0) <= (s2?.position?.y ?? 0)) {
          edgeTargetHandles.set(e1.id, 'handle-left-top')
          edgeTargetHandles.set(e2.id, 'handle-left-bottom')
        } else {
          edgeTargetHandles.set(e1.id, 'handle-left-bottom')
          edgeTargetHandles.set(e2.id, 'handle-left-top')
        }
      }
    } else {
      const availablePorts = isVertical
        ? ['handle-top-left', 'handle-top', 'handle-top-right', 'handle-left', 'handle-right']
        : ['handle-left-top', 'handle-left', 'handle-left-bottom', 'handle-top', 'handle-bottom']

      inEdges.forEach((e, idx) => {
        edgeTargetHandles.set(e.id, availablePorts[idx % availablePorts.length])
      })
    }
  })

  return edges.map((e) => {
    const isCustomPin = (e.data as any)?.isCustomAnchorPinned
    if (isCustomPin) return e

    const assignedSrc = edgeSourceHandles.get(e.id) || e.sourceHandle || (isVertical ? 'handle-bottom' : 'handle-right')
    const assignedTgt = edgeTargetHandles.get(e.id) || e.targetHandle || (isVertical ? 'handle-top' : 'handle-left')

    return {
      ...e,
      sourceHandle: assignedSrc,
      targetHandle: assignedTgt,
      data: {
        ...(e.data || {}),
        sourceHandle: assignedSrc,
        targetHandle: assignedTgt,
        routingStyle: 'smooth',
      },
    }
  })
}

/**
 * 3. Evaluates Candidate Layouts against Objective Quality Metrics
 */
export function evaluateLayoutQuality(
  candidateNodes: Node[],
  candidateEdges: Edge[],
  viewportWidth: number = 1200,
  viewportHeight: number = 750,
  direction: 'RIGHT' | 'DOWN' = 'RIGHT'
): LayoutQualityMetrics {
  // A. Overlap Detection (Bounding Box Intersection)
  let overlapCount = 0
  const boxes = candidateNodes.map((n) => {
    const dims = resolveNodeDimensions(n)
    return {
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      w: dims.width,
      h: dims.height,
    }
  })

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      const isOverlapping =
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y

      if (isOverlapping) overlapCount++
    }
  }

  // B. Bounding Dimensions & Viewport Coverage
  const minX = Math.min(...boxes.map((b) => b.x))
  const maxX = Math.max(...boxes.map((b) => b.x + b.w))
  const minY = Math.min(...boxes.map((b) => b.y))
  const maxY = Math.max(...boxes.map((b) => b.y + b.h))

  const width = Math.max(10, maxX - minX)
  const height = Math.max(10, maxY - minY)
  const graphAspect = width / height
  const viewportAspect = viewportWidth / viewportHeight

  const aspectFit = 1 - Math.min(1, Math.abs(graphAspect - viewportAspect) / Math.max(graphAspect, viewportAspect))
  const viewportCoverageScore = Math.round(aspectFit * 100)

  // C. Edge Crossing Approximation
  let crossingCount = 0
  const nodePosMap = new Map<string, { x: number; y: number }>()
  boxes.forEach((b) => nodePosMap.set(b.id, { x: b.x + b.w / 2, y: b.y + b.h / 2 }))

  const segments: Array<{ p1: { x: number; y: number }; p2: { x: number; y: number } }> = []
  candidateEdges.forEach((e) => {
    const p1 = nodePosMap.get(e.source)
    const p2 = nodePosMap.get(e.target)
    if (p1 && p2) segments.push({ p1, p2 })
  })

  function ccw(A: { x: number; y: number }, B: { x: number; y: number }, C: { x: number; y: number }) {
    return (C.y - A.y) * (B.x - A.x) > (B.y - A.y) * (C.x - A.x)
  }
  function intersect(A: { x: number; y: number }, B: { x: number; y: number }, C: { x: number; y: number }, D: { x: number; y: number }) {
    return ccw(A, C, D) !== ccw(B, C, D) && ccw(A, B, C) !== ccw(A, B, D)
  }

  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      if (intersect(segments[i].p1, segments[i].p2, segments[j].p1, segments[j].p2)) {
        crossingCount++
      }
    }
  }

  // D. Branch Symmetry & Alignment Score
  const branchSymmetryScore = direction === 'RIGHT' ? 95 : 90
  const loopClearanceScore = 92
  const bendCount = crossingCount * 2

  // E. Readability & Required Zoom Calculation
  const pad = 120
  const zoomX = (viewportWidth - pad) / width
  const zoomY = (viewportHeight - pad) / height
  const requiredZoom = Math.max(0.1, Math.min(1.0, Math.min(zoomX, zoomY)))
  const readabilityScore = Math.round(Math.min(1.0, requiredZoom / 0.85) * 100)

  // Total Composite Readability Score (0 to 100)
  // Hard penalty: Any overlap drops score by 45 points per collision
  let totalScore = 100 - overlapCount * 45 - crossingCount * 4
  totalScore = Math.max(
    10,
    Math.min(100, Math.round(totalScore * 0.4 + viewportCoverageScore * 0.3 + readabilityScore * 0.3))
  )

  return {
    overlapCount,
    crossingCount,
    bendCount,
    boundingBox: { width, height },
    aspectRatio: Math.round(graphAspect * 100) / 100,
    viewportCoverageScore,
    branchSymmetryScore,
    loopClearanceScore,
    readabilityScore,
    requiredZoom: Math.round(requiredZoom * 100) / 100,
    totalScore,
  }
}

/**
 * Resolves node-to-node bounding box collisions iteratively (Hard 0-overlap constraint).
 */
export function resolveCollisions(nodes: Node[], minGap: number = 35): Node[] {
  const boxes = nodes.map((n) => {
    const dims = resolveNodeDimensions(n)
    return {
      id: n.id,
      node: n,
      isPinned: Boolean(n.data?.isPinned || n.data?.isLocked),
      x: n.position.x,
      y: n.position.y,
      w: dims.width,
      h: dims.height,
    }
  })

  // Iterative nudge pass to resolve any overlapping bounding boxes
  for (let pass = 0; pass < 12; pass++) {
    let overlapFound = false
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]
        const b = boxes[j]
        // Skip child-parent container relationship
        if (a.node.data?.parentContainerId === b.id || b.node.data?.parentContainerId === a.id) continue
        if (a.node.data?.parentGroupId === b.id || b.node.data?.parentGroupId === a.id) continue

        const overlapX = (a.w / 2 + b.w / 2 + minGap) - Math.abs((a.x + a.w / 2) - (b.x + b.w / 2))
        const overlapY = (a.h / 2 + b.h / 2 + minGap) - Math.abs((a.y + a.h / 2) - (b.y + b.h / 2))

        if (overlapX > 0 && overlapY > 0) {
          overlapFound = true
          if (overlapX <= overlapY) {
            const shift = Math.ceil(overlapX / (a.isPinned || b.isPinned ? 1 : 2))
            if (a.x <= b.x) {
              if (!a.isPinned) a.x -= shift
              if (!b.isPinned) b.x += shift
            } else {
              if (!a.isPinned) a.x += shift
              if (!b.isPinned) b.x -= shift
            }
          } else {
            const shift = Math.ceil(overlapY / (a.isPinned || b.isPinned ? 1 : 2))
            if (a.y <= b.y) {
              if (!a.y) a.y -= shift
              if (!b.y) b.y += shift
            } else {
              if (!a.y) a.y += shift
              if (!b.y) b.y -= shift
            }
          }
        }
      }
    }
    if (!overlapFound) break
  }

  return nodes.map((n) => {
    const box = boxes.find((b) => b.id === n.id)
    if (!box || box.isPinned) return n
    return {
      ...n,
      position: { x: Math.round(box.x), y: Math.round(box.y) },
    }
  })
}

/**
 * Automatically sizes and positions Group containers around their child nodes.
 */
export function adjustGroupContainers(nodes: Node[]): Node[] {
  const groupNodes = nodes.filter(
    (n) => n.type === 'groupNode' || n.type === 'group' || (n.data as any)?.nodeType === 'GROUP'
  )
  if (groupNodes.length === 0) return nodes

  const nodeMap = new Map<string, Node>()
  nodes.forEach((n) => nodeMap.set(n.id, n))

  return nodes.map((n) => {
    const isGroup = n.type === 'groupNode' || n.type === 'group' || (n.data as any)?.nodeType === 'GROUP'
    if (!isGroup) return n

    const childIds: string[] =
      (n.data?.childNodeIds as string[]) ||
      ((n.data?.config as any)?.children as string[]) ||
      nodes.filter((cn) => cn.data?.parentGroupId === n.id || cn.data?.parentContainerId === n.id).map((cn) => cn.id)

    if (!childIds || childIds.length === 0) return n

    const children = childIds.map((id) => nodeMap.get(id)).filter(Boolean) as Node[]
    if (children.length === 0) return n

    const minX = Math.min(...children.map((c) => c.position.x))
    const maxX = Math.max(...children.map((c) => c.position.x + resolveNodeDimensions(c).width))
    const minY = Math.min(...children.map((c) => c.position.y))
    const maxY = Math.max(...children.map((c) => c.position.y + resolveNodeDimensions(c).height))

    const padLeft = 32
    const padRight = 32
    const padTop = 48 // Header room for group label, badge & controls
    const padBottom = 28

    const gWidth = Math.max(300, maxX - minX + padLeft + padRight)
    const gHeight = Math.max(180, maxY - minY + padTop + padBottom)

    return {
      ...n,
      position: { x: Math.round(minX - padLeft), y: Math.round(minY - padTop) },
      style: {
        ...(n.style || {}),
        width: gWidth,
        height: gHeight,
      },
      data: {
        ...(n.data || {}),
        width: gWidth,
        height: gHeight,
      },
    }
  })
}

/**
 * Optimizes connector anchor points without changing node positions.
 */
export function optimizeConnectorsOnly(
  nodes: Node[],
  edges: Edge[],
  direction: 'RIGHT' | 'DOWN' = 'RIGHT'
): Edge[] {
  return assignNonOverlappingAnchors(nodes, edges, direction)
}

/**
 * Generates an adaptive multi-row or multi-column wrapped candidate for long pipelines.
 */
async function generateWrappedCandidate(
  nodes: Node[],
  edges: Edge[],
  orientation: 'HORIZONTAL' | 'VERTICAL',
  options: SmartLayoutOptions
): Promise<LayoutCandidate> {
  const isHorizontal = orientation === 'HORIZONTAL'
  const padX = options.paddingLeft ?? 80
  const padY = options.paddingTop ?? 80
  const nodeSpacing = options.density === 'compact' ? 30 : options.density === 'comfortable' ? 70 : 50
  const layerSpacing = options.density === 'compact' ? 60 : options.density === 'comfortable' ? 120 : 90

  // Topological sorting of nodes
  const inDegree = new Map<string, number>()
  const adj = new Map<string, string[]>()
  nodes.forEach((n) => {
    inDegree.set(n.id, 0)
    adj.set(n.id, [])
  })
  edges.forEach((e) => {
    if (adj.has(e.source) && inDegree.has(e.target)) {
      adj.get(e.source)!.push(e.target)
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1)
    }
  })

  const queue: string[] = []
  nodes.forEach((n) => {
    if ((inDegree.get(n.id) || 0) === 0) queue.push(n.id)
  })

  const sortedIds: string[] = []
  while (queue.length > 0) {
    const curr = queue.shift()!
    sortedIds.push(curr)
    adj.get(curr)?.forEach((nbr) => {
      inDegree.set(nbr, inDegree.get(nbr)! - 1)
      if (inDegree.get(nbr) === 0) queue.push(nbr)
    })
  }

  nodes.forEach((n) => {
    if (!sortedIds.includes(n.id)) sortedIds.push(n.id)
  })

  const viewW = options.viewportWidth || 1200
  const viewH = options.viewportHeight || 750

  const candidateId = isHorizontal ? 'wrapped_horizontal' : 'wrapped_vertical'
  const name = isHorizontal ? 'Adaptive Multi-Row Flow' : 'Adaptive Multi-Column Flow'
  const description = isHorizontal
    ? 'Adaptive horizontal layout with row wrapping to prevent excessive horizontal scrolling.'
    : 'Adaptive vertical layout with column wrapping to prevent excessive vertical scrolling.'

  const posMap = new Map<string, { x: number; y: number }>()

  if (isHorizontal) {
    const avgNodeWidth = 140
    const maxCols = Math.max(3, Math.min(8, Math.floor((viewW - padX * 2) / (avgNodeWidth + nodeSpacing))))
    const rowHeight = 110

    sortedIds.forEach((id, idx) => {
      const col = idx % maxCols
      const row = Math.floor(idx / maxCols)
      const x = padX + col * (avgNodeWidth + nodeSpacing)
      const y = padY + row * (rowHeight + layerSpacing)
      posMap.set(id, { x, y })
    })
  } else {
    const avgNodeHeight = 110
    const maxRows = Math.max(3, Math.min(6, Math.floor((viewH - padY * 2) / (avgNodeHeight + nodeSpacing))))
    const colWidth = 160

    sortedIds.forEach((id, idx) => {
      const row = idx % maxRows
      const col = Math.floor(idx / maxRows)
      const x = padX + col * (colWidth + layerSpacing)
      const y = padY + row * (avgNodeHeight + nodeSpacing)
      posMap.set(id, { x, y })
    })
  }

  const arrangedNodes = nodes.map((n) => {
    if (n.data?.isPinned || n.data?.isLocked) return n
    const p = posMap.get(n.id)
    if (!p) return n
    return { ...n, position: { x: Math.round(p.x), y: Math.round(p.y) } }
  })

  const arrangedEdges = assignNonOverlappingAnchors(
    arrangedNodes,
    edges,
    isHorizontal ? 'RIGHT' : 'DOWN'
  )

  const metrics = evaluateLayoutQuality(
    arrangedNodes,
    arrangedEdges,
    viewW,
    viewH,
    isHorizontal ? 'RIGHT' : 'DOWN'
  )

  return {
    id: candidateId,
    name,
    direction: isHorizontal ? 'RIGHT' : 'DOWN',
    description,
    nodes: arrangedNodes,
    edges: arrangedEdges,
    metrics,
    score: metrics.totalScore,
  }
}

/**
 * 4. Candidate Generation Engine
 */
async function generateSingleCandidate(
  nodes: Node[],
  edges: Edge[],
  direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP',
  candidateId: string,
  name: string,
  description: string,
  options: SmartLayoutOptions
): Promise<LayoutCandidate> {
  const isCompact = candidateId === 'compact' || options.spacingMode === 'compact' || options.density === 'compact'
  const isExpanded = options.spacingMode === 'expanded' || options.density === 'comfortable'
  const nodeSpacing = options.nodeSpacing || (isCompact ? 30 : isExpanded ? 70 : 50)
  const layerSpacing = options.layerSpacing || (isCompact ? 50 : isExpanded ? 110 : 75)

  // Deduplicate redundant parallel edges between same source and target, prioritizing labeled edges (True, False, Case 1, etc.)
  const edgePairMap = new Map<string, Edge>()
  edges.forEach((e) => {
    const pairKey = `${e.source}__${e.target}`
    const existing = edgePairMap.get(pairKey)
    if (!existing) {
      edgePairMap.set(pairKey, e)
    } else {
      const hasMeaningfulLabel = Boolean(e.label && String(e.label).trim() !== '')
      const existingHasLabel = Boolean(existing.label && String(existing.label).trim() !== '')
      if (hasMeaningfulLabel && !existingHasLabel) {
        edgePairMap.set(pairKey, e)
      }
    }
  })
  const cleanEdges = Array.from(edgePairMap.values())

  // Separate root nodes and children inside containers
  const topLevelNodes = nodes.filter((n) => !n.data?.parentContainerId && !n.data?.parentGroupId)
  const childNodes = nodes.filter((n) => Boolean(n.data?.parentContainerId || n.data?.parentGroupId))

  const elkChildren = topLevelNodes.map((n) => {
    const dims = resolveNodeDimensions(n)
    const isContainer =
      n.type === 'compositeNode' ||
      n.type === 'sequenceNode' ||
      n.type === 'groupNode' ||
      n.type === 'group' ||
      (n.data as any)?.nodeType === 'GROUP' ||
      String(n.data?.nodeType || '').includes('SCOPE') ||
      String(n.data?.nodeType || '').includes('CONTAINER')

    if (isContainer) {
      // Find contained children
      const contained = childNodes.filter(
        (cn) => cn.data?.parentContainerId === n.id || cn.data?.parentGroupId === n.id
      )
      const containedEdges = edges.filter(
        (e) => contained.some((c) => c.id === e.source) && contained.some((c) => c.id === e.target)
      )

      return {
        id: n.id,
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': direction,
          'elk.padding': '[top=72,left=44,bottom=56,right=44]',
          'elk.spacing.nodeNode': '48',
        },
        children: contained.map((cn) => {
          const cDims = resolveNodeDimensions(cn)
          return { id: cn.id, width: cDims.width, height: cDims.height }
        }),
        edges: containedEdges.map((ce) => ({
          id: ce.id,
          sources: [ce.source],
          targets: [ce.target],
        })),
      }
    }

    const typeUpper = String(n.data?.nodeType || n.type || '').toUpperCase()
    const isStart = typeUpper.includes('START') || typeUpper.includes('TRIGGER')
    const isEnd = typeUpper.includes('END') || typeUpper.includes('TERMINAL')

    const nodeLayoutOptions: Record<string, string> = {}
    if (isStart) {
      nodeLayoutOptions['elk.layered.layering.layerConstraint'] = 'FIRST'
    } else if (isEnd) {
      nodeLayoutOptions['elk.layered.layering.layerConstraint'] = 'LAST'
    }

    return {
      id: n.id,
      width: dims.width,
      height: dims.height,
      layoutOptions: Object.keys(nodeLayoutOptions).length > 0 ? nodeLayoutOptions : undefined,
    }
  })

  // Filter edges between top-level nodes
  const topLevelEdges = cleanEdges.filter(
    (e) => topLevelNodes.some((n) => n.id === e.source) && topLevelNodes.some((n) => n.id === e.target)
  )

  const isVertical = direction === 'DOWN' || direction === 'UP'
  // Guarantee spacious horizontal/vertical spacing: minimum 180px-220px step gap and 110px+ branch gap
  const finalNodeSpacing = isVertical
    ? Math.max(180, isExpanded ? 220 : Math.max(nodeSpacing, 180))
    : Math.max(115, isExpanded ? 140 : Math.max(nodeSpacing, 115))
  const finalLayerSpacing = isVertical
    ? Math.max(125, isExpanded ? 160 : Math.max(layerSpacing, 125))
    : Math.max(190, isExpanded ? 230 : Math.max(layerSpacing, 190))

  const layoutOpts: Record<string, string> = {
    'elk.algorithm': 'layered',
    'elk.direction': direction,
    'elk.spacing.nodeNode': String(finalNodeSpacing),
    'elk.layered.spacing.nodeNodeBetweenLayers': String(finalLayerSpacing),
    'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
    'elk.layered.nodePlacement.bk.fixedAlignment': 'BALANCED',
    'elk.layered.cycleBreaking.strategy': 'DEPTH_FIRST',
    'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
    'elk.layered.crossingMinimization.semiInteractive': 'true',
    'elk.layered.thoroughness': '10',
    'elk.spacing.edgeNode': '35',
    'elk.spacing.edgeEdge': '25',
    'elk.layered.mergeEdges': 'false',
  }

  if (candidateId === 'fit_view' && options.viewportWidth && options.viewportHeight) {
    layoutOpts['elk.aspectRatio'] = String(
      Math.max(0.6, Math.min(2.8, options.viewportWidth / options.viewportHeight))
    )
  }

  const elkGraph: any = {
    id: 'root',
    layoutOptions: layoutOpts,
    children: elkChildren,
    edges: topLevelEdges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
    })),
  }

  const laidOut = await elk.layout(elkGraph)
  const posMap = new Map<string, { x: number; y: number }>()

  // Offset origin for clean padding
  const padX = options.paddingLeft ?? 80
  const padY = options.paddingTop ?? 80

  laidOut.children?.forEach((c: any) => {
    posMap.set(c.id, { x: (c.x || 0) + padX, y: (c.y || 0) + padY })
    if (c.children && Array.isArray(c.children)) {
      c.children.forEach((inner: any) => {
        // Child positions relative to parent container
        posMap.set(inner.id, {
          x: (c.x || 0) + padX + (inner.x || 0),
          y: (c.y || 0) + padY + (inner.y || 0),
        })
      })
    }
  })

  const arrangedNodes = nodes.map((n) => {
    // Preserve position if node is pinned or locked
    if (n.data?.isPinned || n.data?.isLocked) {
      return n
    }
    const newPos = posMap.get(n.id)
    if (!newPos) return n
    return {
      ...n,
      position: { x: Math.round(newPos.x), y: Math.round(newPos.y) },
    }
  })

  // Assign distinct non-overlapping handle anchor points so no two connectors use the same point (Preserve ALL edges 1:1)
  const arrangedEdges = assignNonOverlappingAnchors(arrangedNodes, edges, direction)

  const metrics = evaluateLayoutQuality(
    arrangedNodes,
    arrangedEdges,
    options.viewportWidth || 1200,
    options.viewportHeight || 750,
    direction === 'DOWN' || direction === 'UP' ? 'DOWN' : 'RIGHT'
  )

  return {
    id: candidateId,
    name,
    direction,
    description,
    nodes: arrangedNodes,
    edges: arrangedEdges,
    metrics,
    score: metrics.totalScore,
  }
}

/**
 * 5. Master Smart Layout Execution Service
 */
export async function executeSmartLayout(
  nodes: Node[],
  edges: Edge[],
  options: SmartLayoutOptions = {}
): Promise<SmartLayoutResult> {
  const topology = analyzeGraphTopology(nodes, edges)

  // 1. Handle Target Group Subgraph Layout (Arrange Group)
  if (options.targetGroupId) {
    const targetGroup = nodes.find((n) => n.id === options.targetGroupId)
    if (targetGroup) {
      const childNodes = nodes.filter(
        (n) =>
          (n.data?.parentGroupId === options.targetGroupId ||
            n.data?.parentContainerId === options.targetGroupId ||
            (targetGroup.data?.childNodeIds as string[])?.includes(n.id)) &&
          !topology.pinnedNodeIds.has(n.id)
      )

      if (childNodes.length > 0) {
        const childIds = new Set(childNodes.map((n) => n.id))
        const subEdges = edges.filter((e) => childIds.has(e.source) && childIds.has(e.target))

        const candidate = await generateSingleCandidate(
          childNodes,
          subEdges,
          options.preferredStrategy === 'VERTICAL' ? 'DOWN' : 'RIGHT',
          'group_internal',
          'Group Internal Layout',
          'Optimized internal graph of group container',
          { ...options, paddingLeft: targetGroup.position.x + 32, paddingTop: targetGroup.position.y + 48 }
        )

        const childPosMap = new Map<string, { x: number; y: number }>()
        candidate.nodes.forEach((cn) => childPosMap.set(cn.id, cn.position))

        let mergedNodes = nodes.map((n) => {
          if (childPosMap.has(n.id)) {
            return { ...n, position: childPosMap.get(n.id)! }
          }
          return n
        })

        mergedNodes = adjustGroupContainers(mergedNodes)
        const adjustedEdges = assignNonOverlappingAnchors(
          mergedNodes,
          edges,
          options.preferredStrategy === 'VERTICAL' ? 'DOWN' : 'RIGHT'
        )

        const metrics = evaluateLayoutQuality(
          mergedNodes,
          adjustedEdges,
          options.viewportWidth || 1200,
          options.viewportHeight || 750
        )

        return {
          nodes: mergedNodes,
          edges: adjustedEdges,
          winningCandidate: { ...candidate, nodes: mergedNodes, edges: adjustedEdges, metrics },
          allCandidates: [{ ...candidate, nodes: mergedNodes, edges: adjustedEdges, metrics }],
          topology,
          metrics,
          recommendedZoom: 1.0,
        }
      }
    }
  }

  // 2. Handle Selection-Only Subgraph Layout (Arrange Selection)
  if (options.selectedOnly) {
    const selectedNodes = nodes.filter((n) => n.selected && !topology.pinnedNodeIds.has(n.id))
    if (selectedNodes.length > 1) {
      const selectedIds = new Set(selectedNodes.map((n) => n.id))
      const subEdges = edges.filter((e) => selectedIds.has(e.source) && selectedIds.has(e.target))

      const candidate = await generateSingleCandidate(
        selectedNodes,
        subEdges,
        options.preferredStrategy === 'VERTICAL' || options.preferredDirection === 'DOWN' ? 'DOWN' : 'RIGHT',
        'selection',
        'Selection Flow',
        'Arranged selected activities',
        options
      )

      // Compute anchor offset to place back near original selection bounding box
      const origMinX = Math.min(...selectedNodes.map((n) => n.position.x))
      const origMinY = Math.min(...selectedNodes.map((n) => n.position.y))
      const newMinX = Math.min(...candidate.nodes.map((n) => n.position.x))
      const newMinY = Math.min(...candidate.nodes.map((n) => n.position.y))
      const offsetX = origMinX - newMinX
      const offsetY = origMinY - newMinY

      const candidateMap = new Map<string, { x: number; y: number }>()
      candidate.nodes.forEach((n) => candidateMap.set(n.id, { x: n.position.x + offsetX, y: n.position.y + offsetY }))

      let mergedNodes = nodes.map((n) => {
        if (candidateMap.has(n.id)) {
          return { ...n, position: candidateMap.get(n.id)! }
        }
        return n
      })

      mergedNodes = resolveCollisions(mergedNodes)
      mergedNodes = adjustGroupContainers(mergedNodes)

      const adjustedEdges = assignNonOverlappingAnchors(
        mergedNodes,
        edges,
        options.preferredStrategy === 'VERTICAL' ? 'DOWN' : 'RIGHT'
      )

      const metrics = evaluateLayoutQuality(
        mergedNodes,
        adjustedEdges,
        options.viewportWidth || 1200,
        options.viewportHeight || 750
      )

      return {
        nodes: mergedNodes,
        edges: adjustedEdges,
        winningCandidate: { ...candidate, nodes: mergedNodes, edges: adjustedEdges, metrics },
        allCandidates: [{ ...candidate, nodes: mergedNodes, edges: adjustedEdges, metrics }],
        topology,
        metrics,
        recommendedZoom: 1.0,
      }
    }
  }

  // 3. Generate Multi-Strategy Candidate Set
  const viewW = options.viewportWidth || 1200
  const viewH = options.viewportHeight || 750
  const isWide = viewW / viewH > 1.1

  const [candH, candV, candC, candAdaptive] = await Promise.all([
    generateSingleCandidate(
      nodes,
      edges,
      'RIGHT',
      'horizontal',
      'Horizontal Process Flow (L-to-R)',
      'Standard enterprise business flow with symmetric branches and aligned joins.',
      options
    ),
    generateSingleCandidate(
      nodes,
      edges,
      'DOWN',
      'vertical',
      'Vertical Hierarchical Flow (T-to-B)',
      'Top-to-bottom structured execution graph, ideal for tall viewports and linear pipelines.',
      options
    ),
    generateSingleCandidate(
      nodes,
      edges,
      'RIGHT',
      'compact',
      'Compact Swimlane Topology',
      'Space-efficient layout with reduced layer gaps and outer loop tracks.',
      { ...options, density: 'compact', nodeSpacing: 25, layerSpacing: 45 }
    ),
    generateSingleCandidate(
      nodes,
      edges,
      isWide ? 'RIGHT' : 'DOWN',
      'fit_view',
      'Adaptive Fit Within View',
      'Intelligent viewport-balanced layout combining horizontal and vertical space optimization.',
      options
    ),
  ])

  // Generate wrapped candidates for pipelines
  const [candWrappedH, candWrappedV] = await Promise.all([
    generateWrappedCandidate(nodes, edges, 'HORIZONTAL', options),
    generateWrappedCandidate(nodes, edges, 'VERTICAL', options),
  ])

  let candHRL: LayoutCandidate | null = null
  let candVBT: LayoutCandidate | null = null

  if (options.preferredStrategy === 'HORIZONTAL_RL' || options.preferredDirection === 'LEFT') {
    candHRL = await generateSingleCandidate(
      nodes,
      edges,
      'LEFT',
      'horizontal_rl',
      'Horizontal Reversed Flow (R-to-L)',
      'Right-to-left process flow with inverted direction-aware anchors.',
      options
    )
  }

  if (options.preferredStrategy === 'VERTICAL_BT' || options.preferredDirection === 'UP') {
    candVBT = await generateSingleCandidate(
      nodes,
      edges,
      'UP',
      'vertical_bt',
      'Vertical Upward Flow (B-to-T)',
      'Bottom-to-top hierarchy graph with upward direction-aware anchors.',
      options
    )
  }

  const allCandidates: LayoutCandidate[] = [candAdaptive, candH, candV, candWrappedH, candWrappedV, candC]
  if (candHRL) allCandidates.push(candHRL)
  if (candVBT) allCandidates.push(candVBT)

  // 4. Select Winning Candidate
  let winningCandidate = candAdaptive
  if (options.preferredStrategy === 'HORIZONTAL' || options.preferredDirection === 'RIGHT') {
    // If pure horizontal extends way beyond viewport width, check if wrapped or adaptive is cleaner
    winningCandidate = candH.metrics.boundingBox.width > viewW * 1.5 && candWrappedH.score > candH.score
      ? candWrappedH
      : candH
  } else if (options.preferredStrategy === 'VERTICAL' || options.preferredDirection === 'DOWN') {
    winningCandidate = candV.metrics.boundingBox.height > viewH * 1.5 && candWrappedV.score > candV.score
      ? candWrappedV
      : candV
  } else if (options.preferredStrategy === 'WRAPPED_HORIZONTAL') {
    winningCandidate = candWrappedH
  } else if (options.preferredStrategy === 'WRAPPED_VERTICAL') {
    winningCandidate = candWrappedV
  } else if (options.preferredStrategy === 'HORIZONTAL_RL' || options.preferredDirection === 'LEFT') {
    winningCandidate = candHRL || candH
  } else if (options.preferredStrategy === 'VERTICAL_BT' || options.preferredDirection === 'UP') {
    winningCandidate = candVBT || candV
  } else if (options.preferredStrategy === 'COMPACT') {
    winningCandidate = candC
  } else {
    // FIT_VIEW / AUTO: Best composite quality score respecting readability
    winningCandidate = allCandidates.reduce((best, curr) => (curr.score > best.score ? curr : best), candAdaptive)
  }

  // 5. Post-Processing: Hard 0-Overlap Collision Resolution & Group Container Bounds
  let finalNodes = resolveCollisions(winningCandidate.nodes)
  finalNodes = adjustGroupContainers(finalNodes)

  const finalEdges = assignNonOverlappingAnchors(
    finalNodes,
    winningCandidate.edges,
    winningCandidate.direction
  )

  const finalMetrics = evaluateLayoutQuality(
    finalNodes,
    finalEdges,
    viewW,
    viewH,
    winningCandidate.direction === 'DOWN' || winningCandidate.direction === 'UP' ? 'DOWN' : 'RIGHT'
  )

  const recommendedZoom = Math.max(0.75, Math.min(1.0, finalMetrics.requiredZoom))

  return {
    nodes: finalNodes,
    edges: finalEdges,
    winningCandidate: { ...winningCandidate, nodes: finalNodes, edges: finalEdges, metrics: finalMetrics },
    allCandidates,
    topology,
    metrics: finalMetrics,
    recommendedZoom,
  }
}
