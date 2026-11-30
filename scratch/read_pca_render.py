with open('apps/web-studio/src/components/designer-framework/adapters/ProcessCaptureStudioAdapter.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('renderEditor')
print(text[idx-50:idx+800])
