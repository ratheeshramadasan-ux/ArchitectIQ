const path = require('path')
const ELK = require(path.resolve(__dirname, '../apps/web-studio/node_modules/elkjs'))
const elk = new ELK()

const loopGraph = {
  id: 'root',
  layoutOptions: {
    'elk.algorithm': 'layered',
    'elk.direction': 'RIGHT',
    'elk.spacing.nodeNode': '40',
    'elk.layered.spacing.nodeNodeBetweenLayers': '60',
    'elk.layered.cycleBreaking.strategy': 'GREEDY',
  },
  children: [
    { id: 'start', width: 60, height: 60 },
    { id: 'loopHead', width: 180, height: 70 },
    { id: 'loopBody1', width: 160, height: 50 },
    { id: 'loopBody2', width: 160, height: 50 },
    { id: 'end', width: 60, height: 60 },
  ],
  edges: [
    { id: 'e1', sources: ['start'], targets: ['loopHead'] },
    { id: 'e2', sources: ['loopHead'], targets: ['loopBody1'] },
    { id: 'e3', sources: ['loopBody1'], targets: ['loopBody2'] },
    { id: 'loopBack', sources: ['loopBody2'], targets: ['loopHead'] }, // Cycle / Return Edge
    { id: 'e4', sources: ['loopHead'], targets: ['end'] },
  ],
}

elk.layout(loopGraph).then((res) => {
  console.log('ELK Loop Layout Result:')
  res.children.forEach((c) => console.log(`${c.id}: x=${c.x}, y=${c.y}`))
})
