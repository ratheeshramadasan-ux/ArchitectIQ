const path = require('path')
const ELK = require(path.resolve(__dirname, '../apps/web-studio/node_modules/elkjs'))
const elk = new ELK()

const testGraph = {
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
    { id: 'decision', width: 180, height: 70 },
    { id: 'branchTrue', width: 160, height: 50 },
    { id: 'branchFalse', width: 160, height: 50 },
    { id: 'join', width: 60, height: 60 },
    { id: 'end', width: 60, height: 60 },
  ],
  edges: [
    { id: 'e1', sources: ['start'], targets: ['decision'] },
    { id: 'e2', sources: ['decision'], targets: ['branchTrue'] },
    { id: 'e3', sources: ['decision'], targets: ['branchFalse'] },
    { id: 'e4', sources: ['branchTrue'], targets: ['join'] },
    { id: 'e5', sources: ['branchFalse'], targets: ['join'] },
    { id: 'e6', sources: ['join'], targets: ['end'] },
  ],
}

elk.layout(testGraph).then((res) => {
  console.log('ELK Layout Result:')
  res.children.forEach((c) => console.log(`${c.id}: x=${c.x}, y=${c.y}`))
})
