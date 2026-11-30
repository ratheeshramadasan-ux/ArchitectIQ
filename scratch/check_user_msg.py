import json

with open(r'C:\Users\rathe\.gemini\antigravity\brain\306ac399-39a3-443d-b0b5-7717319eb441\.system_generated\logs\transcript.jsonl', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if '"source":"USER"' in l:
        data = json.loads(l)
        print(f"Index {i}, step {data.get('step_index')}")
        content = str(data.get('content', ''))
        print(f"Content: {content[:300]}...")
