// Test the compiled evaluator in dist
const fs = require('fs')
const path = require('path')

// Read the compiled JS bundle from apps/web-studio/dist/assets
const assetsDir = path.resolve(__dirname, '../apps/web-studio/dist/assets')
const jsFile = fs.readdirSync(assetsDir).find(f => f.startsWith('index-') && f.endsWith('.js'))
console.log('Using bundle:', jsFile)

// We can test against the source implementation directly using ts-node or a small test runner
const { UniversalExpressionEvaluator } = require(path.resolve(__dirname, '../apps/web-studio/src/components/designer-framework/UniversalExpressionEvaluator.ts'))
