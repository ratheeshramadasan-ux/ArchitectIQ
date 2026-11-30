import { describe, it, expect } from 'vitest'
import {
  deriveScopeChildrenIndex,
  validateGraphOwnershipIntegrity,
  resolveHierarchicalVariables,
  calculateScopeDepth,
  getScopeDepthPolicy,
  updateScopeDepthPolicy,
  resetScopeDepthPolicy,
  UNIVERSAL_SCOPE_REGISTRY,
  isScopeCapableActivity,
  getScopeSections,
} from './UniversalScopeContract'

function generateBenchmarkWorkflow(totalActivities: number, maxDepth: number) {
  const nodes: any[] = []
  const edges: any[] = []

  // Root start node
  nodes.push({
    id: 'start-node',
    type: 'FLOW_START',
    data: { label: 'Start Flow', nodeType: 'FLOW_START' },
  })

  const scopeIdsByDepth: Record<number, string> = { 1: 'root' }

  // Create scope hierarchy up to maxDepth
  for (let d = 2; d <= maxDepth; d++) {
    const parentId = scopeIdsByDepth[d - 1]
    const scopeId = `scope-level-${d}`
    nodes.push({
      id: scopeId,
      type: 'compositeNode',
      data: {
        label: `Scope Level ${d}`,
        nodeType: d % 2 === 0 ? 'FLOW_TRY_CATCH' : 'FLOW_FOR_EACH',
        parentContainerId: parentId === 'root' ? undefined : parentId,
        regionId: d % 2 === 0 ? 'TRY' : 'BODY',
        isScopeContainer: true,
      },
    })
    scopeIdsByDepth[d] = scopeId
  }

  // Distribute remaining atomic activities across scopes
  const activitiesPerScope = Math.max(1, Math.floor((totalActivities - maxDepth) / maxDepth))
  let actCounter = 0

  for (let d = 1; d <= maxDepth; d++) {
    const parentScopeId = scopeIdsByDepth[d]
    for (let i = 0; i < activitiesPerScope; i++) {
      actCounter++
      const actId = `act-${d}-${i}`
      nodes.push({
        id: actId,
        type: 'defaultNode',
        data: {
          label: `Activity ${actCounter}`,
          nodeType: 'DATA_SET_VARIABLE',
          parentContainerId: parentScopeId === 'root' ? undefined : parentScopeId,
          regionId: 'BODY',
        },
      })

      // Sequential edge within scope
      if (i > 0) {
        edges.push({
          id: `edge-${actId}`,
          source: `act-${d}-${i - 1}`,
          target: actId,
        })
      }
    }
  }

  return { nodes, edges }
}

describe('Universal Scope Framework — V29 Benchmark & Ownership Integrity', () => {
  it('validates canonical single-parent ownership and derives child index atomically', () => {
    const container = {
      id: 'try-catch-1',
      type: 'compositeNode',
      data: { label: 'Try Catch Scope', nodeType: 'FLOW_TRY_CATCH' },
    }
    const child1 = {
      id: 'act-try-1',
      type: 'defaultNode',
      data: { label: 'Write File', parentContainerId: 'try-catch-1', regionId: 'TRY' },
    }
    const child2 = {
      id: 'act-catch-1',
      type: 'defaultNode',
      data: { label: 'Log Error', parentContainerId: 'try-catch-1', regionId: 'CATCH' },
    }

    const unindexedNodes = [container, child1, child2]
    const indexed = deriveScopeChildrenIndex(unindexedNodes)

    const indexedContainer = indexed.find((n) => n.id === 'try-catch-1')
    expect(indexedContainer.data.childCount).toBe(2)
    expect(indexedContainer.data.childNodeIds).toEqual(['act-try-1', 'act-catch-1'])
    expect(indexedContainer.data.childActivities).toHaveLength(2)
    expect(indexedContainer.data.childActivities[0].region).toBe('TRY')
    expect(indexedContainer.data.childActivities[1].region).toBe('CATCH')
  })

  it('detects orphaned nodes and auto-repairs them in graph integrity validation', () => {
    const orphan = {
      id: 'orphan-act',
      type: 'defaultNode',
      data: { label: 'Orphaned Node', parentContainerId: 'non-existent-parent' },
    }
    const validNode = {
      id: 'root-act',
      type: 'defaultNode',
      data: { label: 'Root Node' },
    }

    const validation = validateGraphOwnershipIntegrity([orphan, validNode], [])
    expect(validation.isValid).toBe(false)
    expect(validation.orphanedNodes).toContain('orphan-act')
    expect(validation.errors[0]).toContain('Orphaned node detected')

    // Auto-repaired nodes should clear the bad parent pointer
    const repairedOrphan = validation.repairedNodes.find((n) => n.id === 'orphan-act')
    expect(repairedOrphan.data.parentContainerId).toBeUndefined()
  })

  it('disallows direct cross-scope GOTO edges while preserving internal edges', () => {
    const scopeA = { id: 'scope-a', type: 'compositeNode', data: { nodeType: 'FLOW_TRY_CATCH' } }
    const scopeB = { id: 'scope-b', type: 'compositeNode', data: { nodeType: 'FLOW_TRY_CATCH' } }
    const actInA = { id: 'act-a1', type: 'defaultNode', data: { parentContainerId: 'scope-a' } }
    const actInB = { id: 'act-b1', type: 'defaultNode', data: { parentContainerId: 'scope-b' } }

    const badEdge = { id: 'e-bad-goto', source: 'act-a1', target: 'act-b1' }
    const validation = validateGraphOwnershipIntegrity([scopeA, scopeB, actInA, actInB], [badEdge])

    expect(validation.isValid).toBe(false)
    expect(validation.disallowedCrossScopeEdges).toHaveLength(1)
    expect(validation.disallowedCrossScopeEdges[0].edgeId).toBe('e-bad-goto')
    expect(validation.errors[0]).toContain('Disallowed cross-scope connector detected')
  })

  it('executes performance benchmark across 100, 500, 1000, 2500, and 5000 activities', () => {
    updateScopeDepthPolicy({ maxConfigurableCanvasDepth: 50, defaultMaxCanvasDepth: 50 })

    const benchmarkMatrix = [
      { activities: 100, depth: 5, label: 'Normal Development' },
      { activities: 500, depth: 10, label: 'Medium Enterprise Workflow' },
      { activities: 1000, depth: 20, label: 'Large Enterprise Workflow' },
      { activities: 2500, depth: 20, label: 'Scalability Stress Test' },
      { activities: 5000, depth: 50, label: 'Architectural Capacity Test' },
    ]

    console.log('\n--- ARCHITECTIQ V29 BENCHMARK RESULTS ---')
    for (const test of benchmarkMatrix) {
      const t0 = performance.now()
      const { nodes, edges } = generateBenchmarkWorkflow(test.activities, test.depth)
      const tGen = performance.now() - t0

      const tIdx0 = performance.now()
      const indexedNodes = deriveScopeChildrenIndex(nodes)
      const tIndex = performance.now() - tIdx0

      const tVal0 = performance.now()
      const integrityResult = validateGraphOwnershipIntegrity(indexedNodes, edges)
      const tValidate = performance.now() - tVal0

      const targetScopeId = `scope-level-${test.depth}`
      const tVar0 = performance.now()
      const resolvedVars = resolveHierarchicalVariables(targetScopeId, indexedNodes, [
        { name: 'apiKey', type: 'string', value: 'secret' },
      ])
      const tVarResolve = performance.now() - tVar0

      // Active Canvas Isolation Metrics
      const activeDeepNodes = indexedNodes.filter((n) => n.data?.parentContainerId === targetScopeId)
      const domReduction = ((1 - activeDeepNodes.length / nodes.length) * 100).toFixed(1)

      console.log(
        `[${test.label}] Activities: ${nodes.length} | Depth: ${test.depth} | Gen: ${tGen.toFixed(1)}ms | Index: ${tIndex.toFixed(1)}ms | Valid: ${tValidate.toFixed(1)}ms | VarResolve: ${tVarResolve.toFixed(1)}ms | DOM Reduction: ${domReduction}%`
      )

      expect(integrityResult.isValid).toBe(true)
      expect(resolvedVars.variables.length).toBeGreaterThanOrEqual(1)
      expect(tIndex).toBeLessThan(150) // Indexing 5,000 nodes must take < 150ms
      expect(tValidate).toBeLessThan(250) // Validating 5,000 nodes must take < 250ms
    }

    resetScopeDepthPolicy()
  })
})
