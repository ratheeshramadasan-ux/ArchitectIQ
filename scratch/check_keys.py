import json

with open(r'C:\Users\rathe\.gemini\antigravity\brain\306ac399-39a3-443d-b0b5-7717319eb441\.system_generated\logs\transcript.jsonl', 'r', encoding='utf-8') as f:
    for i in range(10):
        l = f.readline()
        if not l: break
        data = json.loads(l)
        print(data.keys(), data.get('source'))
