import re

with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add import
if 'UniversalExpressionBuilderModal' not in content:
    content = content.replace(
        "import { UniversalExpressionEditor } from './UniversalExpressionEditor'",
        "import { UniversalExpressionEditor } from './UniversalExpressionEditor'\nimport { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'"
    )

# 2. Add state and helper mappings
state_injection = """  // Asset picker state
  const [isAssetPickerOpen, setIsAssetPickerOpen] = useState(false)
  const [activeAssetField, setActiveAssetField] = useState<string | null>(null)
  const [assetsList, setAssetsList] = useState<Array<{ id: string; name: string; uri: string; category: string; masked_preview?: string }>>([])
  const [assetSearch, setAssetSearch] = useState('')

  // Universal Expression Builder Modal state
  const [expressionBuilderField, setExpressionBuilderField] = useState<{
    name: string
    label?: string
    value: string
  } | null>(null)
  const [focusedFieldName, setFocusedFieldName] = useState<string | null>(null)

  const mappedVariables = useMemo(() => {
    return (workflowVariables || []).map((v: any, idx: number) => ({
      id: v.id || `var-${idx}`,
      name: v.name,
      type: v.type || 'String',
      defaultValue: v.defaultValue ?? v.default_value,
      isSecret: Boolean(v.isSecret || v.is_secret),
      description: v.description,
    }))
  }, [workflowVariables])

  const mappedAssets = useMemo(() => {
    return (assetsList || []).map((a: any) => ({
      id: a.id,
      name: a.name,
      type: a.category || 'Asset',
      value: a.uri,
    }))
  }, [assetsList])
"""

if 'const [expressionBuilderField, setExpressionBuilderField]' not in content:
    target_state = """  // Asset picker state
  const [isAssetPickerOpen, setIsAssetPickerOpen] = useState(false)
  const [activeAssetField, setActiveAssetField] = useState<string | null>(null)
  const [assetsList, setAssetsList] = useState<Array<{ id: string; name: string; uri: string; category: string; masked_preview?: string }>>([])
  const [assetSearch, setAssetSearch] = useState('')"""
    content = content.replace(target_state, state_injection, 1)

# 3. Add Ctrl+Shift+E shortcut hook
shortcut_hook = """  // Universal Expression Builder shortcut (Ctrl+Shift+E)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'E' || e.key === 'e')) {
        e.preventDefault()
        const targetField = focusedFieldName || 'message' || (componentSchema.fields[0]?.name)
        if (targetField) {
          const fieldDef = componentSchema.fields.find((f: any) => f.name === targetField)
          setExpressionBuilderField({
            name: targetField,
            label: fieldDef?.label || targetField,
            value: String(config[targetField] ?? ''),
          })
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [focusedFieldName, componentSchema, config])
"""

if 'Universal Expression Builder shortcut (Ctrl+Shift+E)' not in content:
    content = content.replace(
        "const handleLabelChange = (newLabel: string) => {",
        shortcut_hook + "\n  const handleLabelChange = (newLabel: string) => {"
    )

# 4. Replace bind-expr-btn onClick handlers
# In Message Box / custom rendering and general fields loop:
old_expr_click = "onClick={() => handleFieldChange(field.name, String(val).startsWith('={') ? val : `={${val || 'expression'}}`)}"
new_expr_click = "onClick={() => setExpressionBuilderField({ name: field.name, label: field.label, value: String(val ?? '') })}"

content = content.replace(old_expr_click, new_expr_click)

# 5. Render UniversalExpressionBuilderModal at the end of the root container
modal_render = """      {/* Universal Expression Builder & Function Library Modal */}
      {expressionBuilderField && (
        <UniversalExpressionBuilderModal
          isOpen={Boolean(expressionBuilderField)}
          fieldName={expressionBuilderField.name}
          fieldLabel={expressionBuilderField.label || expressionBuilderField.name}
          initialValue={expressionBuilderField.value}
          studioName={studioAdapter?.displayName || 'Flow Studio'}
          availableVariables={mappedVariables}
          availableAssets={mappedAssets}
          onApply={(appliedValue) => {
            handleFieldChange(expressionBuilderField.name, appliedValue)
            setExpressionBuilderField(null)
          }}
          onClose={() => setExpressionBuilderField(null)}
        />
      )}
    </div>
  )
}"""

if '<UniversalExpressionBuilderModal' not in content:
    content = content.replace(
        "    </div>\n  )\n}",
        modal_render
    )

with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated UniversalPropertiesInspector.tsx successfully.")
