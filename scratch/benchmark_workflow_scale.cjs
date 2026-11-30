/**
 * ArchitectIQ V29 Performance & Scalability Benchmark Suite
 * Evaluates graph capacity across 100, 500, 1000, 2500, and 5000 activities.
 */

const {
  deriveScopeChildrenIndex,
  validateGraphOwnershipIntegrity,
  resolveHierarchicalVariables,
  calculateScopeDepth,
  getScopeDepthPolicy,
  updateScopeDepthPolicy,
} = require('../apps/web-studio/src/components/designer-framework/UniversalScopeContract.ts');

function generateBenchmarkWorkflow(totalActivities, maxDepth) {
  const nodes = [];
  const edges = [];
  let currentScopeId = 'root';
  let currentDepth = 1;

  // Root start node
  nodes.push({
    id: 'start-node',
    type: 'FLOW_START',
    data: { label: 'Start Flow', nodeType: 'FLOW_START' },
  });

  const scopeIdsByDepth = { 1: 'root' };

  // Create scope hierarchy up to maxDepth
  for (let d = 2; d <= maxDepth; d++) {
    const parentId = scopeIdsByDepth[d - 1];
    const scopeId = `scope-level-${d}`;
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
    });
    scopeIdsByDepth[d] = scopeId;
  }

  // Distribute remaining atomic activities across scopes
  const activitiesPerScope = Math.floor((totalActivities - maxDepth) / maxDepth);
  let actCounter = 0;

  for (let d = 1; d <= maxDepth; d++) {
    const parentScopeId = scopeIdsByDepth[d];
    for (let i = 0; i < activitiesPerScope; i++) {
      actCounter++;
      const actId = `act-${d}-${i}`;
      nodes.push({
        id: actId,
        type: 'defaultNode',
        data: {
          label: `Activity ${actCounter}`,
          nodeType: 'DATA_SET_VARIABLE',
          parentContainerId: parentScopeId === 'root' ? undefined : parentScopeId,
          regionId: 'BODY',
        },
      });

      // Sequential edge within scope
      if (i > 0) {
        edges.push({
          id: `edge-${actId}`,
          source: `act-${d}-${i - 1}`,
          target: actId,
        });
      }
    }
  }

  return { nodes, edges };
}

function runBenchmark() {
  console.log('=== ARCHITECTIQ V29 SCALABILITY BENCHMARK SUITE ===\n');

  // Allow admin depth up to 50 for capacity tests
  updateScopeDepthPolicy({ maxConfigurableCanvasDepth: 50, defaultMaxCanvasDepth: 50 });

  const benchmarkMatrix = [
    { activities: 100, depth: 5, label: 'Normal Development' },
    { activities: 500, depth: 10, label: 'Medium Enterprise Workflow' },
    { activities: 1000, depth: 20, label: 'Large Enterprise Workflow' },
    { activities: 2500, depth: 20, label: 'Scalability Stress Test' },
    { activities: 5000, depth: 50, label: 'Architectural Capacity Test' },
  ];

  const results = [];

  for (const test of benchmarkMatrix) {
    if (global.gc) global.gc();
    const memBefore = process.memoryUsage().heapUsed;

    const t0 = performance.now();
    const { nodes, edges } = generateBenchmarkWorkflow(test.activities, test.depth);
    const tGen = performance.now() - t0;

    // 1. Child Index Derivation
    const tIdx0 = performance.now();
    const indexedNodes = deriveScopeChildrenIndex(nodes);
    const tIndex = performance.now() - tIdx0;

    // 2. Ownership & Integrity Validation
    const tVal0 = performance.now();
    const integrityResult = validateGraphOwnershipIntegrity(indexedNodes, edges);
    const tValidate = performance.now() - tVal0;

    // 3. Deep Hierarchical Variable Resolution
    const tVar0 = performance.now();
    const rootVars = [{ name: 'globalSessionId', type: 'string', value: 'sess_123' }];
    const targetScopeId = `scope-level-${test.depth}`;
    const resolvedVars = resolveHierarchicalVariables(targetScopeId, indexedNodes, rootVars);
    const tVarResolve = performance.now() - tVar0;

    // 4. Active Canvas Isolation (Simulate DOM unmounting)
    const activeLevel1Nodes = indexedNodes.filter((n) => !n.data?.parentContainerId);
    const activeDeepNodes = indexedNodes.filter((n) => n.data?.parentContainerId === targetScopeId);

    const memAfter = process.memoryUsage().heapUsed;
    const memDeltaMB = ((memAfter - memBefore) / (1024 * 1024)).toFixed(2);

    results.push({
      activities: test.activities,
      depth: test.depth,
      label: test.label,
      generationMs: tGen.toFixed(2),
      indexingMs: tIndex.toFixed(2),
      validationMs: tValidate.toFixed(2),
      varResolutionMs: tVarResolve.toFixed(2),
      totalProcessedNodes: nodes.length,
      activeDomMountedLevel1: activeLevel1Nodes.length,
      activeDomMountedDeep: activeDeepNodes.length,
      domReductionRatio: `${((1 - activeDeepNodes.length / nodes.length) * 100).toFixed(1)}%`,
      graphValid: integrityResult.isValid,
      memoryAllocMB: memDeltaMB,
    });
  }

  console.table(results);
  return results;
}

if (require.main === module) {
  runBenchmark();
}

module.exports = { runBenchmark };
