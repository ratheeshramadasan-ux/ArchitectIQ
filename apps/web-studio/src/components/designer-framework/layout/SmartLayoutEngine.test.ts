import { describe, it, expect } from 'vitest'
import {
  executeSmartLayout,
  resolveCollisions,
  adjustGroupContainers,
  optimizeConnectorsOnly,
  evaluateLayoutQuality,
  type SmartLayoutOptions,
} from './SmartLayoutEngine'
import type { Node, Edge } from '@xyflow/react'

describe('SmartLayoutEngine V5.0', () => {
  const sampleNodes: Node[] = [
    { id: 'start', type: 'activityNode', position: { x: 0, y: 0 }, data: { label: 'Start', nodeType: 'FLOW_START' } },
    { id: 'step1', type: 'activityNode', position: { x: 10, y: 10 }, data: { label: 'Step 1', nodeType: 'DATA_SET_VARIABLE' } },
    { id: 'decision', type: 'activityNode', position: { x: 20, y: 20 }, data: { label: 'Decision', nodeType: 'FLOW_DECISION' } },
    { id: 'branchTrue', type: 'activityNode', position: { x: 30, y: 30 }, data: { label: 'Branch True', nodeType: 'ACTION' } },
    { id: 'branchFalse', type: 'activityNode', position: { x: 40, y: 40 }, data: { label: 'Branch False', nodeType: 'ACTION' } },
    { id: 'end', type: 'activityNode', position: { x: 50, y: 50 }, data: { label: 'End', nodeType: 'FLOW_END' } },
  ]

  const sampleEdges: Edge[] = [
    { id: 'e1', source: 'start', target: 'step1' },
    { id: 'e2', source: 'step1', target: 'decision' },
    { id: 'e3', source: 'decision', target: 'branchTrue', label: 'True', sourceHandle: 'true' },
    { id: 'e4', source: 'decision', target: 'branchFalse', label: 'False', sourceHandle: 'false' },
    { id: 'e5', source: 'branchTrue', target: 'end' },
    { id: 'e6', source: 'branchFalse', target: 'end' },
  ]

  it('1. Generates 0-overlap Horizontal layout preserving connectivity', async () => {
    const res = await executeSmartLayout(sampleNodes, sampleEdges, {
      preferredStrategy: 'HORIZONTAL',
      viewportWidth: 1200,
      viewportHeight: 800,
    })

    expect(res.metrics.overlapCount).toBe(0)
    expect(res.nodes.length).toBe(sampleNodes.length)
    expect(res.edges.length).toBe(sampleEdges.edges?.length || sampleEdges.length)

    // Start must be to the left of Step1
    const startPos = res.nodes.find((n) => n.id === 'start')!.position
    const step1Pos = res.nodes.find((n) => n.id === 'step1')!.position
    expect(startPos.x).toBeLessThan(step1Pos.x)
  })

  it('2. Generates 0-overlap Vertical layout with horizontally balanced branches', async () => {
    const res = await executeSmartLayout(sampleNodes, sampleEdges, {
      preferredStrategy: 'VERTICAL',
      viewportWidth: 1200,
      viewportHeight: 800,
    })

    expect(res.metrics.overlapCount).toBe(0)

    // Start must be above Step1
    const startPos = res.nodes.find((n) => n.id === 'start')!.position
    const step1Pos = res.nodes.find((n) => n.id === 'step1')!.position
    expect(startPos.y).toBeLessThan(step1Pos.y)

    // Branches should be distributed horizontally (different X positions)
    const bTruePos = res.nodes.find((n) => n.id === 'branchTrue')!.position
    const bFalsePos = res.nodes.find((n) => n.id === 'branchFalse')!.position
    expect(bTruePos.x).not.toBe(bFalsePos.x)
  })

  it('3. Generates Adaptive Fit Within View with high readability score', async () => {
    const res = await executeSmartLayout(sampleNodes, sampleEdges, {
      preferredStrategy: 'FIT_VIEW',
      viewportWidth: 1200,
      viewportHeight: 800,
    })

    expect(res.metrics.overlapCount).toBe(0)
    expect(res.metrics.readabilityScore).toBeGreaterThanOrEqual(75)
    expect(res.recommendedZoom).toBeGreaterThanOrEqual(0.75)
    expect(res.recommendedZoom).toBeLessThanOrEqual(1.0)
  })

  it('4. Preserves pinned node position exactly', async () => {
    const pinnedNode: Node = {
      ...sampleNodes[1],
      position: { x: 999, y: 888 },
      data: { ...sampleNodes[1].data, isPinned: true },
    }
    const nodesWithPinned = [sampleNodes[0], pinnedNode, ...sampleNodes.slice(2)]

    const res = await executeSmartLayout(nodesWithPinned, sampleEdges, {
      preferredStrategy: 'HORIZONTAL',
    })

    const foundPinned = res.nodes.find((n) => n.id === 'step1')!
    expect(foundPinned.position.x).toBe(999)
    expect(foundPinned.position.y).toBe(888)
  })

  it('5. Adjusts Group container bounds around children', () => {
    const groupNode: Node = {
      id: 'grp1',
      type: 'groupNode',
      position: { x: 0, y: 0 },
      data: {
        label: 'Payment Processing',
        nodeType: 'GROUP',
        childNodeIds: ['c1', 'c2'],
      },
    }
    const child1: Node = {
      id: 'c1',
      type: 'activityNode',
      position: { x: 100, y: 100 },
      data: { label: 'Child 1', parentGroupId: 'grp1' },
    }
    const child2: Node = {
      id: 'c2',
      type: 'activityNode',
      position: { x: 250, y: 150 },
      data: { label: 'Child 2', parentGroupId: 'grp1' },
    }

    const adjusted = adjustGroupContainers([groupNode, child1, child2])
    const updatedGroup = adjusted.find((n) => n.id === 'grp1')!

    // Group position should enclose child1 with left and top padding
    expect(updatedGroup.position.x).toBeLessThanOrEqual(child1.position.x)
    expect(updatedGroup.position.y).toBeLessThanOrEqual(child1.position.y)
    expect((updatedGroup.data as any).width).toBeGreaterThan(200)
    expect((updatedGroup.data as any).height).toBeGreaterThan(150)
  })

  it('6. Optimizes connectors without changing node positions', () => {
    const initialPositions = sampleNodes.map((n) => ({ id: n.id, pos: { ...n.position } }))
    const optimizedEdges = optimizeConnectorsOnly(sampleNodes, sampleEdges, 'RIGHT')

    expect(optimizedEdges.length).toBe(sampleEdges.length)
    // Nodes should not have moved
    sampleNodes.forEach((n, i) => {
      expect(n.position.x).toBe(initialPositions[i].pos.x)
      expect(n.position.y).toBe(initialPositions[i].pos.y)
    })
  })
})
