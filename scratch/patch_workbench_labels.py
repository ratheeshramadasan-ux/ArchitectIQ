with open('apps/web-studio/src/components/designer-framework/UniversalExecutionWorkbench.tsx', 'r', encoding='utf-8') as f:
    s = f.read()

s = s.replace("label: 'Logs'", "label: 'Console & Logs'")
s = s.replace("label: 'Trace'", "label: 'Telemetry & Trace'")
s = s.replace("label: 'Problems'", "label: 'Problems & Diagnostics'")

with open('apps/web-studio/src/components/designer-framework/UniversalExecutionWorkbench.tsx', 'w', encoding='utf-8') as f:
    f.write(s)
print('Updated tab labels')
