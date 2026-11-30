with open('apps/web-studio/src/components/designer-framework/ProcessCaptureEditor.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('Captured Desktop Frame')
print(text[idx-50:idx+800])
