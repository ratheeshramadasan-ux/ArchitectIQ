import os, re

def inspect_file(path, patterns):
    if not os.path.exists(path):
        return f"File not found: {path}"
    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    results = {}
    for name, pat in patterns.items():
        matches = re.findall(pat, content)
        results[name] = matches
    return results

print("=== CHECKING UNIVERSAL DESIGNER SHELL ===")
shell_checks = inspect_file('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', {
    'menu_items': r'\{\s*id:\s*[\'"]([^\'"]+)[\'"],\s*label:\s*[\'"]([^\'"]+)[\'"]',
    'toolbar_handlers': r'onClick=\{([^}]+)\}',
    'keydown_handlers': r'case [\'"]([^\'"]+)[\'"]:',
    'active_tabs': r'studioId === [\'"]([^\'"]+)[\'"]',
})
print("Menu items in Shell:", len(shell_checks['menu_items']))
for m_id, m_label in shell_checks['menu_items'][:15]:
    print(f"  {m_id}: {m_label}")

print("\nKeydown cases in Shell:", shell_checks['keydown_handlers'])

print("\n=== CHECKING FLOW CANVAS ===")
canvas_checks = inspect_file('apps/web-studio/src/components/designer-framework/canvas/FlowCanvas.tsx', {
    'reconnect': r'reconnect|onReconnect',
    'edge_click': r'onEdgeClick|onEdgeContextMenu',
    'zoom': r'zoom|minZoom|maxZoom|fitView',
    'context_menu': r'contextMenu|ContextMenu',
    'node_types': r'([a-zA-Z0-9]+Node):',
})
print("Canvas reconnect:", canvas_checks['reconnect'])
print("Canvas edge events:", canvas_checks['edge_click'])
print("Canvas zoom:", canvas_checks['zoom'][:10])
print("Canvas context menus:", canvas_checks['context_menu'])
print("Canvas node types:", canvas_checks['node_types'])

print("\n=== CHECKING ADVANCED FLOW EDGE ===")
edge_checks = inspect_file('apps/web-studio/src/components/designer-framework/canvas/AdvancedFlowEdge.tsx', {
    'connector_types': r'type|connectorType|edgeType',
    'label_editing': r'isEditing|onEdit|input',
    'condition': r'condition|expression',
})
print("AdvancedFlowEdge checks:", {k: len(v) for k, v in edge_checks.items()})

print("\n=== CHECKING PROPERTIES INSPECTOR ===")
insp_checks = inspect_file('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', {
    'fields': r'field\.type === [\'"]([^\'"]+)[\'"]',
    'f2_shortcut': r'F2|f2|picker|expression',
    'help_examples': r'example|help|guidance|description',
    'connector_inspector': r'connector|edge|isEdge',
})
print("Inspector field types:", set(insp_checks['fields']))
print("Inspector F2 references:", insp_checks['f2_shortcut'])
print("Inspector help/examples:", len(insp_checks['help_examples']))
print("Inspector connector support:", len(insp_checks['connector_inspector']))

print("\n=== CHECKING WORKBENCH ===")
wb_checks = inspect_file('apps/web-studio/src/components/designer-framework/UniversalExecutionWorkbench.tsx', {
    'tabs': r'id:\s*[\'"]([^\'"]+)[\'"],\s*label:\s*[\'"]([^\'"]+)[\'"]',
    'mock_data': r'mock|dummy|fake|sample|Run-\d+|Execution Run',
    'run_state': r'status|state|logs|trace',
})
print("Workbench tabs found:", wb_checks['tabs'])
print("Workbench mock data references count:", len(wb_checks['mock_data']))

print("\n=== CHECKING VARIABLES & ARGUMENTS ===")
var_checks = inspect_file('apps/web-studio/src/components/designer-framework/UniversalVariablesEditor.tsx', {
    'arguments': r'argument|in_out|IN|OUT|direction',
    'scopes': r'scope|global|project|flow',
})
print("VariablesEditor argument references:", var_checks['arguments'])
print("VariablesEditor scopes:", set(var_checks['scopes']))
