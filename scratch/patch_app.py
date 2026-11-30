with open('apps/web-studio/src/App.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Define isDesignStudio around line 570
target_anchor = "const isTestStudio = active === 'Test Studio'"
replacement_anchor = """const isTestStudio = active === 'Test Studio'
 const isDesignStudio =
   active === 'Universal Designer' ||
   active === 'Flow Studio' ||
   active === 'Agent Studio' ||
   active === 'Agent Builder' ||
   active === 'Document Studio' ||
   active === 'Knowledge Studio' ||
   active === 'App Studio' ||
   active === 'Process Capture Studio' ||
   active === 'Skills Studio' ||
   active === 'Test Studio'"""

if target_anchor in content:
    content = content.replace(target_anchor, replacement_anchor)
    print("Added isDesignStudio definition")

# 2. Mount UniversalDesignerShell for isDesignStudio
target_mount = """      {(active === 'Universal Designer' || active === 'Skills Studio') && (
        <UniversalDesignerShell
          token={token}
          tenant={tenants.find(t => t.id === tenant)?.name || tenant}
          currentEnv={currentEnv}
          initialStudioId={active === 'Skills Studio' ? 'skills' : 'flow'}
          initialProjectId={selected?.kind === 'project' ? selected.id : undefined}
        />
      )}
      {active === 'Flow Studio' && <FlowStudio token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />}
      {active === 'Process Capture Studio' && (
        <ProcessCaptureStudio
          token={token}
          tenant={tenants.find(t => t.id === tenant) || null}
          folderId={selected?.kind === 'folder' ? selected.id : undefined}
          currentEnv={currentEnv}
          onNavigateFlowStudio={(_wfId) => navigate('Flow Studio')}
          onNavigateAdmin={() => navigate('Process Capture Administration')}
        />
      )}
      {active === 'Process Capture Administration' && (
        <ProcessCaptureAdmin
          token={token}
          tenant={tenants.find(t => t.id === tenant) || null}
          currentEnv={currentEnv}
        />
      )}
      {(active === 'Agent Studio' || active === 'Agent Builder') && <AgentStudio token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />}
      {active === 'Document Studio' && <DocumentStudio token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />}"""

replacement_mount = """      {isDesignStudio && (
        <UniversalDesignerShell
          token={token}
          tenant={tenants.find(t => t.id === tenant)?.name || tenant}
          currentEnv={currentEnv}
          initialStudioId={
            active === 'Flow Studio' ? 'flow' :
            (active === 'Agent Studio' || active === 'Agent Builder') ? 'agent' :
            active === 'Document Studio' ? 'document' :
            active === 'Knowledge Studio' ? 'knowledge' :
            active === 'App Studio' ? 'app' :
            active === 'Process Capture Studio' ? 'capture' :
            active === 'Skills Studio' ? 'skills' :
            active === 'Test Studio' ? 'test' : 'flow'
          }
          initialProjectId={selected?.kind === 'project' ? selected.id : undefined}
          onNavigateStudio={(studioId) => {
            const studioNameMap: Record<string, string> = {
              flow: 'Flow Studio',
              agent: 'Agent Studio',
              document: 'Document Studio',
              knowledge: 'Knowledge Studio',
              app: 'App Studio',
              capture: 'Process Capture Studio',
              skills: 'Skills Studio',
              test: 'Test Studio',
            }
            if (studioNameMap[studioId]) {
              navigate(studioNameMap[studioId])
            }
          }}
        />
      )}
      {active === 'Process Capture Administration' && (
        <ProcessCaptureAdmin
          token={token}
          tenant={tenants.find(t => t.id === tenant) || null}
          currentEnv={currentEnv}
        />
      )}"""

if target_mount in content:
    content = content.replace(target_mount, replacement_mount)
    print("Updated studio mount to UniversalDesignerShell for all 8 studios")
else:
    print("Warning: target_mount not matched exactly in App.tsx")

# 3. Exclude isDesignStudio from generic fallback
target_fallback = """        active !== 'Flow Studio' &&
        active !== 'Process Capture Studio' &&
        active !== 'Process Capture Administration' &&
        active !== 'Agent Studio' &&
        active !== 'Agent Builder' &&
        active !== 'Document Studio' &&"""

replacement_fallback = """        !isDesignStudio &&
        active !== 'Process Capture Administration' &&"""

if target_fallback in content:
    content = content.replace(target_fallback, replacement_fallback)
    print("Updated fallback condition with !isDesignStudio")
else:
    print("Warning: target_fallback not matched")

with open('apps/web-studio/src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("App.tsx patched successfully")
