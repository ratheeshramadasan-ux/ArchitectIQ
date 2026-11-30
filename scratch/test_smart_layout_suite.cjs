const path = require('path')
const ELK = require(path.resolve(__dirname, '../apps/web-studio/node_modules/elkjs'))
const elk = new ELK()

// Helper to check bounding box overlaps between any pair of nodes
function checkOverlaps(nodes) {
  let overlaps = 0
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]
      const b = nodes[j]
      const aW = a.width || 180
      const aH = a.height || 70
      const bW = b.width || 180
      const bH = b.height || 70

      const noOverlap =
        a.x + aW <= b.x ||
        b.x + bW <= a.x ||
        a.y + aH <= b.y ||
        b.y + bH <= a.y

      if (!noOverlap) {
        overlaps++
        console.error(`  [OVERLAP DETECTED] ${a.id} [${a.x},${a.y},${aW}x${aH}] vs ${b.id} [${b.x},${b.y},${bW}x${bH}]`)
      }
    }
  }
  return overlaps
}

async function runTestSuite() {
  console.log('=================================================================')
  console.log(' ArchitectIQ V4.3 — Smart Layout Engine Automated Topology Suite')
  console.log('=================================================================\n')

  let allPassed = true

  // 1. Sequential Linear Pipeline
  console.log('TEST 1: Sequential Linear Pipeline (Start -> Step1 -> Step2 -> End)')
  const test1 = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '40',
      'elk.layered.spacing.nodeNodeBetweenLayers': '60',
    },
    children: [
      { id: 'start', width: 60, height: 60 },
      { id: 'step1', width: 180, height: 70 },
      { id: 'step2', width: 180, height: 70 },
      { id: 'end', width: 60, height: 60 },
    ],
    edges: [
      { id: 'e1', sources: ['start'], targets: ['step1'] },
      { id: 'e2', sources: ['step1'], targets: ['step2'] },
      { id: 'e3', sources: ['step2'], targets: ['end'] },
    ],
  }
  const res1 = await elk.layout(test1)
  const o1 = checkOverlaps(res1.children)
  const isSeqOrdered = res1.children.find(c => c.id === 'start').x < res1.children.find(c => c.id === 'step1').x &&
                       res1.children.find(c => c.id === 'step1').x < res1.children.find(c => c.id === 'step2').x &&
                       res1.children.find(c => c.id === 'step2').x < res1.children.find(c => c.id === 'end').x
  console.log(`  Overlaps: ${o1}, Monotonic X-progression: ${isSeqOrdered ? 'PASS' : 'FAIL'}`)
  if (o1 > 0 || !isSeqOrdered) allPassed = false

  // 2. Conditional Decision Branching
  console.log('\nTEST 2: Conditional Decision Branching (Decision -> [True, False] -> Join)')
  const test2 = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '40',
      'elk.layered.spacing.nodeNodeBetweenLayers': '60',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
    },
    children: [
      { id: 'start', width: 60, height: 60 },
      { id: 'cond', width: 180, height: 70 },
      { id: 'trueBranch', width: 180, height: 70 },
      { id: 'falseBranch', width: 180, height: 70 },
      { id: 'join', width: 60, height: 60 },
      { id: 'end', width: 60, height: 60 },
    ],
    edges: [
      { id: 'e1', sources: ['start'], targets: ['cond'] },
      { id: 'e2', sources: ['cond'], targets: ['trueBranch'] },
      { id: 'e3', sources: ['cond'], targets: ['falseBranch'] },
      { id: 'e4', sources: ['trueBranch'], targets: ['join'] },
      { id: 'e5', sources: ['falseBranch'], targets: ['join'] },
      { id: 'e6', sources: ['join'], targets: ['end'] },
    ],
  }
  const res2 = await elk.layout(test2)
  const o2 = checkOverlaps(res2.children)
  const tBranch = res2.children.find(c => c.id === 'trueBranch')
  const fBranch = res2.children.find(c => c.id === 'falseBranch')
  const isBranchSeparated = Math.abs(tBranch.y - fBranch.y) >= 70
  console.log(`  Overlaps: ${o2}, Branch Y-separation: ${Math.abs(tBranch.y - fBranch.y)}px (>=70: ${isBranchSeparated ? 'PASS' : 'FAIL'})`)
  if (o2 > 0 || !isBranchSeparated) allPassed = false

  // 3. Parallel Fork/Join Execution
  console.log('\nTEST 3: Parallel Fork/Join Execution (3 Balanced Lanes)')
  const test3 = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '40',
      'elk.layered.spacing.nodeNodeBetweenLayers': '60',
    },
    children: [
      { id: 'fork', width: 120, height: 50 },
      { id: 'lane1', width: 180, height: 70 },
      { id: 'lane2', width: 180, height: 70 },
      { id: 'lane3', width: 180, height: 70 },
      { id: 'join', width: 120, height: 50 },
    ],
    edges: [
      { id: 'e1', sources: ['fork'], targets: ['lane1'] },
      { id: 'e2', sources: ['fork'], targets: ['lane2'] },
      { id: 'e3', sources: ['fork'], targets: ['lane3'] },
      { id: 'e4', sources: ['lane1'], targets: ['join'] },
      { id: 'e5', sources: ['lane2'], targets: ['join'] },
      { id: 'e6', sources: ['lane3'], targets: ['join'] },
    ],
  }
  const res3 = await elk.layout(test3)
  const o3 = checkOverlaps(res3.children)
  console.log(`  Overlaps: ${o3}`)
  if (o3 > 0) allPassed = false

  // 4. Loop Cycle with GREEDY cycle breaking
  console.log('\nTEST 4: Loop Cycle with Back-Edge (For Each -> Body -> Return Edge -> For Each)')
  const test4 = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '50',
      'elk.layered.spacing.nodeNodeBetweenLayers': '60',
      'elk.layered.cycleBreaking.strategy': 'GREEDY',
    },
    children: [
      { id: 'init', width: 160, height: 60 },
      { id: 'loopHead', width: 180, height: 70 },
      { id: 'body1', width: 180, height: 70 },
      { id: 'body2', width: 180, height: 70 },
      { id: 'exit', width: 100, height: 50 },
    ],
    edges: [
      { id: 'e1', sources: ['init'], targets: ['loopHead'] },
      { id: 'e2', sources: ['loopHead'], targets: ['body1'] },
      { id: 'e3', sources: ['body1'], targets: ['body2'] },
      { id: 'e_back', sources: ['body2'], targets: ['loopHead'] },
      { id: 'e_exit', sources: ['loopHead'], targets: ['exit'] },
    ],
  }
  const res4 = await elk.layout(test4)
  const o4 = checkOverlaps(res4.children)
  console.log(`  Overlaps: ${o4}, Cycle layout completed successfully: ${o4 === 0 ? 'PASS' : 'FAIL'}`)
  if (o4 > 0) allPassed = false

  // 5. Nested Composite Scope (Try/Catch/Finally Container)
  console.log('\nTEST 5: Nested Composite Scope (Try / Catch Container Compound Graph)')
  const test5 = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '40',
    },
    children: [
      { id: 'start', width: 60, height: 60 },
      {
        id: 'tryCatchContainer',
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': 'RIGHT',
          'elk.padding': '[top=35,left=20,bottom=20,right=20]',
        },
        children: [
          { id: 'try_step1', width: 160, height: 60 },
          { id: 'try_step2', width: 160, height: 60 },
        ],
        edges: [
          { id: 'sub_e1', sources: ['try_step1'], targets: ['try_step2'] },
        ],
      },
      { id: 'end', width: 60, height: 60 },
    ],
    edges: [
      { id: 'e1', sources: ['start'], targets: ['tryCatchContainer'] },
      { id: 'e2', sources: ['tryCatchContainer'], targets: ['end'] },
    ],
  }
  const res5 = await elk.layout(test5)
  const cCont = res5.children.find(c => c.id === 'tryCatchContainer')
  console.log(`  Container Envelope computed by ELK: width=${cCont.width}, height=${cCont.height}`)
  const isEnveloped = cCont.width > 200 && cCont.height > 60
  console.log(`  Container Enveloping valid: ${isEnveloped ? 'PASS' : 'FAIL'}`)
  if (!isEnveloped) allPassed = false

  // 6. Disconnected Islands (Multiple Components)
  console.log('\nTEST 6: Disconnected Islands (2 Independent Subgraphs)')
  const test6 = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '40',
      'elk.layered.spacing.nodeNodeBetweenLayers': '60',
    },
    children: [
      { id: 'island1_a', width: 140, height: 60 },
      { id: 'island1_b', width: 140, height: 60 },
      { id: 'island2_a', width: 140, height: 60 },
      { id: 'island2_b', width: 140, height: 60 },
    ],
    edges: [
      { id: 'e1', sources: ['island1_a'], targets: ['island1_b'] },
      { id: 'e2', sources: ['island2_a'], targets: ['island2_b'] },
    ],
  }
  const res6 = await elk.layout(test6)
  const o6 = checkOverlaps(res6.children)
  console.log(`  Overlaps: ${o6}`)
  if (o6 > 0) allPassed = false

  console.log('\n=================================================================')
  console.log(` SUITE RESULT: ${allPassed ? 'ALL TOPOLOGY TESTS PASSED (0 Overlaps)' : 'FAILURES DETECTED'}`)
  console.log('=================================================================')
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed:', err)
  process.exit(1)
})
