import json

with open(r'C:\Users\rathe\.gemini\antigravity\brain\306ac399-39a3-443d-b0b5-7717319eb441\.system_generated\logs\transcript.jsonl', 'r', encoding='utf-8') as f:
    for line in f:
        data = json.loads(line)
        if 'USER' in data.get('source', ''):
            print(f"step_index: {data.get('step_index')}, source: {data.get('source')}, content length: {len(data.get('content', ''))}")
            print("Content preview:", data.get('content', '')[:200])
            print("Media:", data.get('media'))
            print("="*60)
