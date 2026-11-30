with open('apps/web-studio/src/App.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

print("Length of App.tsx:", len(text))
print(text[:1200])
