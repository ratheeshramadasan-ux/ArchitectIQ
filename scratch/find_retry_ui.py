with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('propertyKey="max_retry_attempts"')
if idx != -1:
    print(text[idx-200:idx+2500])
