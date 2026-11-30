with open('apps/web-studio/src/components/designer-framework/ProcessCaptureEditor.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('steps.map')
print(text[idx-50:idx+600])
