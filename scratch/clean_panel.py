with open('apps/web-studio/src/components/designer-framework/UniversalCanvasPropertiesPanel.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

bad_block = """      {isMatrixModalOpen && (
        <EffectiveConfigurationModal
          activityLabel={canvasTitle}
          activityId="main-canvas"
          effectiveResult={resolveEffectiveConfiguration({
            canvasProperties: effectiveCanvasProps,
            allNodes,
          })}
          onClose={() => setIsMatrixModalOpen(false)}
        />
      )}"""

cleaned = text.replace(bad_block + '\n    </div>', '    </div>')
cleaned = cleaned.replace(bad_block + '\n', '')
cleaned = cleaned.replace(bad_block, '')

target = '{isImpactModalOpen && impactReport && ('
idx = cleaned.find(target)
if idx != -1:
    end_pattern = '      )}\n    </div>\n  )\n}'
    end_idx = cleaned.find(end_pattern, idx)
    if end_idx != -1:
        replacement = '      )}\n\n      {isMatrixModalOpen && (\n        <EffectiveConfigurationModal\n          activityLabel={canvasTitle}\n          activityId="main-canvas"\n          effectiveResult={resolveEffectiveConfiguration({\n            canvasProperties: effectiveCanvasProps,\n            allNodes,\n          })}\n          onClose={() => setIsMatrixModalOpen(false)}\n        />\n      )}\n    </div>\n  )\n}'
        cleaned = cleaned[:end_idx] + replacement + cleaned[end_idx + len(end_pattern):]
        print('Successfully inserted single modal at the end!')
    else:
        print('end_pattern not found, idx:', idx)
else:
    print('target not found')

with open('apps/web-studio/src/components/designer-framework/UniversalCanvasPropertiesPanel.tsx', 'w', encoding='utf-8') as f:
    f.write(cleaned)

print('Cleaned file written. Total length:', len(cleaned))
