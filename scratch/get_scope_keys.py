with open("apps/web-studio/src/components/designer-framework/UniversalScopeContract.ts", "r", encoding="utf-8") as f:
    lines = f.readlines()

in_registry = False
keys = []
for line in lines:
    if "export const UNIVERSAL_SCOPE_REGISTRY:" in line:
        in_registry = True
        continue
    if in_registry:
        if line.startswith("}") or line.startswith("export const"):
            in_registry = False
            break
        # Match keys like '  FLOW_TRY_CATCH:' or "  'FLOW_TRY_CATCH':"
        trimmed = line.strip()
        if trimmed.endswith(":{") or trimmed.endswith(": {"):
            k = trimmed.split(":")[0].strip().replace("'", "").replace('"', '')
            keys.append(k)

print(f"Total entries in UNIVERSAL_SCOPE_REGISTRY: {len(keys)}")
for i, k in enumerate(keys):
    print(f"  {i+1}. {k}")
