with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add import
if 'UniversalExpressionBuilderModal' not in content:
    content = content.replace(
        "import { UniversalVariablesEditor } from './UniversalVariablesEditor'",
        "import { UniversalVariablesEditor } from './UniversalVariablesEditor'\nimport { UniversalExpressionBuilderModal } from './UniversalExpressionBuilderModal'"
    )

# 2. Add state
if 'const [expressionBuilderOpen, setExpressionBuilderOpen]' not in content:
    content = content.replace(
        "const [variablesModalOpen, setVariablesModalOpen] = useState(false)",
        "const [variablesModalOpen, setVariablesModalOpen] = useState(false)\n  const [expressionBuilderOpen, setExpressionBuilderOpen] = useState(false)"
    )

# 3. Update command handler
old_cmd = """      case 'tools:expressions':
        window.dispatchEvent(new CustomEvent('architectiq:switch_inspector_tab', { detail: 'properties' }))
        break"""

new_cmd = """      case 'tools:expressions':
        setExpressionBuilderOpen(true)
        break"""

content = content.replace(old_cmd, new_cmd)

# 4. Update menu item label & shortcut
old_menu = "{ id: 'tools:expressions', label: 'Expression AST Editor', shortcut: 'Ctrl+Shift+X' },"
new_menu = "{ id: 'tools:expressions', label: 'Universal Expression Builder & Function Library', shortcut: 'Ctrl+Shift+E' },"
content = content.replace(old_menu, new_menu)

# 5. Render modal
modal_markup = """      {/* Universal Expression Builder & Function Library Standalone Modal */}
      {expressionBuilderOpen && (
        <UniversalExpressionBuilderModal
          isOpen={expressionBuilderOpen}
          fieldName="Global Expression"
          fieldLabel="Platform Expression & Function Evaluation"
          initialValue="SUM(${Flow.Amount1}, ${Flow.Amount2})"
          studioName={activeStudio?.displayName || 'ArchitectIQ Studio'}
          availableVariables={variables.map((v, idx) => ({
            id: v.id || `var-${idx}`,
            name: v.name,
            type: v.type,
            defaultValue: v.defaultValue,
            isSecret: v.isSecret,
            description: v.description,
          }))}
          availableAssets={[]}
          onApply={(val) => {
            showNotification(`Expression copied: ${val}`)
            setExpressionBuilderOpen(false)
          }}
          onClose={() => setExpressionBuilderOpen(false)}
        />
      )}
"""

if 'Universal Expression Builder & Function Library Standalone Modal' not in content:
    content = content.replace(
        "{/* Universal Activity Configuration Modal (Double Click) */}",
        modal_markup + "\n      {/* Universal Activity Configuration Modal (Double Click) */}"
    )

with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated UniversalDesignerShell.tsx successfully.")
