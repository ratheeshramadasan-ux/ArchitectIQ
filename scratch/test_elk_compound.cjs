const path = require('path')
const ELK = require(path.resolve(__dirname, '../apps/web-studio/node_modules/elkjs'))
const elk = new ELK()

const compoundGraph = {
  id: 'root',
  layoutOptions: {
    'elk.algorithm': 'layered',
    'elk.direction': 'RIGHT',
    'elk.spacing.nodeNode': '40',
    'elk.layered.spacing.nodeNodeBetweenLayers': '60',
  },
  children: [
    { id: 'start', width: 60, height: 60 },
    {
      id: 'tryCatchScope',
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': 'RIGHT',
        'elk.padding': '[top=40,left=20,bottom=20,right=20]',
      },
      children: [
        { id: 'tryAction1', width: 160, height: 50 },
        { id: 'tryAction2', width: 160, height: 50 },
      ],
      edges: [
        { id: 'inner_e1', sources: ['tryAction1'], targets: ['tryAction2'] },
      ],
    },
    { id: 'end', width: 60, height: 60 },
  ],
  edges: [
    { id: 'e1', sources: ['start'], targets: ['tryCatchScope'] },
    { id: 'e2', sources: ['tryCatchScope'], targets: ['end'] },
  ],
}

elk.layout(compoundGraph).then((res) => {
  console.log('ELK Compound Layout Result:')
  res.children.forEach((c) => {
    console.log(`${c.id}: x=${c.x}, y=${c.y}, w=${c.width}, h=${c.height}`)
    if (c.children) {
      c.children.forEach((inner) => {
        console.log(`  -> inner ${inner.id}: x=${inner.x}, y=${inner.y}`)
      })
    }
  })
})
