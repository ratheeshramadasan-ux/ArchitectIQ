with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('def query_artifacts')
print(text[idx:idx+1500])
