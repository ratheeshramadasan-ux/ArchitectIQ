with open('apps/web-studio/src/components/designer-framework/UniversalPalette.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('CATEGORY_ICON_MAP')
print(text[idx:idx+1200])
