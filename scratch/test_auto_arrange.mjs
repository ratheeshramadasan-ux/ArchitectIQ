import path from 'path'
import http from 'http'
import { executeSmartLayout } from '../apps/web-studio/src/components/designer-framework/layout/SmartLayoutEngine.ts'

async function run() {
  const req = http.request('http://localhost:8000/designer/artifacts/91664fdd-7ea2-4082-9902-279f52ab3be4', (res) => {
    let data = ''
    res.on('data', chunk => data += chunk)
    res.on('end', async () => {
      const artifact = JSON.parse(data)
      const inputNodes = artifact.definition.nodes
      const inputEdges = artifact.definition.edges

      console.log('INPUT NODES COUNT:', inputNodes.length)
      console.log('INPUT EDGES COUNT:', inputEdges.length)
      console.log('INPUT NODES IDS:', inputNodes.map(n => `${n.id} (${n.data?.label || n.type})`))
      console.log('INPUT EDGES:')
      inputEdges.forEach(e => console.log(`  ${e.id}: ${e.source} [${e.sourceHandle}] ➔ ${e.target} [${e.targetHandle}] (${e.label || ''})`))

      const resH = await executeSmartLayout(inputNodes, inputEdges, {
        preferredStrategy: 'HORIZONTAL',
        preferredDirection: 'RIGHT',
      })

      console.log('\n--- HORIZONTAL ARRANGE RESULT ---')
      console.log('OUTPUT NODES COUNT:', resH.nodes.length)
      console.log('OUTPUT EDGES COUNT:', resH.edges.length)
      console.log('OUTPUT EDGES:')
      resH.edges.forEach(e => console.log(`  ${e.id}: ${e.source} [${e.sourceHandle}] ➔ ${e.target} [${e.targetHandle}] (${e.label || ''})`))

      // Check differences
      const inNodeIds = new Set(inputNodes.map(n => n.id))
      const outNodeIds = new Set(resH.nodes.map(n => n.id))
      const addedNodes = resH.nodes.filter(n => !inNodeIds.has(n.id))
      const deletedNodes = inputNodes.filter(n => !outNodeIds.has(n.id))
      console.log('Added Nodes:', addedNodes.length, addedNodes)
      console.log('Deleted Nodes:', deletedNodes.length, deletedNodes)

      const inEdgeIds = new Set(inputEdges.map(e => e.id))
      const outEdgeIds = new Set(resH.edges.map(e => e.id))
      const addedEdges = resH.edges.filter(e => !inEdgeIds.has(e.id))
      const deletedEdges = inputEdges.filter(e => !outEdgeIds.has(e.id))
      console.log('Added Edges:', addedEdges.length, addedEdges)
      console.log('Deleted Edges:', deletedEdges.length, deletedEdges)

      // Check changed sources/targets
      resH.edges.forEach(e => {
        const orig = inputEdges.find(oe => oe.id === e.id)
        if (orig) {
          if (orig.source !== e.source || orig.target !== e.target) {
            console.log(`CHANGED CONNECTION for ${e.id}: was ${orig.source}➔${orig.target}, now ${e.source}➔${e.target}`)
          }
          if (orig.sourceHandle !== e.sourceHandle || orig.targetHandle !== e.targetHandle) {
            console.log(`CHANGED HANDLES for ${e.id}: was [${orig.sourceHandle}]➔[${orig.targetHandle}], now [${e.sourceHandle}]➔[${e.targetHandle}]`)
          }
        }
      })

      const resV = await executeSmartLayout(inputNodes, inputEdges, {
        preferredStrategy: 'VERTICAL',
        preferredDirection: 'DOWN',
      })
      console.log('\n--- VERTICAL ARRANGE RESULT ---')
      console.log('OUTPUT NODES COUNT:', resV.nodes.length)
      console.log('OUTPUT EDGES COUNT:', resV.edges.length)
      console.log('OUTPUT EDGES:')
      resV.edges.forEach(e => console.log(`  ${e.id}: ${e.source} [${e.sourceHandle}] ➔ ${e.target} [${e.targetHandle}] (${e.label || ''})`))
      resV.edges.forEach(e => {
        const orig = inputEdges.find(oe => oe.id === e.id)
        if (orig) {
          if (orig.source !== e.source || orig.target !== e.target) {
            console.log(`CHANGED CONNECTION for ${e.id}: was ${orig.source}➔${orig.target}, now ${e.source}➔${e.target}`)
          }
          if (orig.sourceHandle !== e.sourceHandle || orig.targetHandle !== e.targetHandle) {
            console.log(`CHANGED HANDLES for ${e.id}: was [${orig.sourceHandle}]➔[${orig.targetHandle}], now [${e.sourceHandle}]➔[${e.targetHandle}]`)
          }
        }
      })
    })
  })
  req.end()
}

run().catch(console.error)
