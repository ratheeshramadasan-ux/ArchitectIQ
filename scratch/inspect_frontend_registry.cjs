const fs = require('fs');
const path = require('path');

const files = [
  'apps/web-studio/src/components/designer-framework/activityClassificationV5.ts',
  'apps/web-studio/src/components/designer-framework/activityClassification.ts',
  'apps/web-studio/src/components/designer-framework/UniversalActivitySchema.ts',
  'apps/web-studio/src/components/designer-framework/UniversalFunctionRegistry.ts'
];

for (const f of files) {
  if (fs.existsSync(f)) {
    const content = fs.readFileSync(f, 'utf8');
    console.log(`=== File: ${f} (${content.length} chars) ===`);
    const lines = content.split('\n');
    console.log(`  Lines: ${lines.length}`);
    const exports = lines.filter(l => l.startsWith('export const') || l.startsWith('export function') || l.startsWith('export interface') || l.startsWith('export type'));
    console.log(`  Exports:`, exports.slice(0, 10).map(l => l.trim()));
  } else {
    console.log(`=== File NOT FOUND: ${f} ===`);
  }
}
