with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

c = c.replace(
    "status: data.status === 'PAUSED_BREAKPOINT' ? 'PAUSED' : 'RUNNING',",
    "status: data.status === 'RUNNING' ? 'RUNNING' : 'PAUSED',"
)

with open('apps/web-studio/src/components/designer-framework/UniversalDesignerShell.tsx', 'w', encoding='utf-8') as f:
    f.write(c)

print('Updated status in UniversalDesignerShell.tsx')
