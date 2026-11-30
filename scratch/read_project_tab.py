with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('Projects (')
print(text[idx-100:idx+1500])
