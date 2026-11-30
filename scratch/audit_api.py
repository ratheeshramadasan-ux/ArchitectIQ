import re

with open('apps/api/workflow_designer.py', 'r', encoding='utf-8') as f:
    text = f.read()

endpoints = re.findall(r'@router\.(?:get|post|put|delete|patch)\(([^)]+)\)', text)
print("Endpoints in workflow_designer.py:")
for ep in endpoints:
    print(" ", ep.split(',')[0].strip())
