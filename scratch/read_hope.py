with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('handleOpenProjectInExplorer')
print(text[idx-50:idx+1500])
