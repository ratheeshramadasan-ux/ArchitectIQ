import re

with open("apps/web-studio/src/components/designer-framework/UniversalScopeContract.ts", "r", encoding="utf-8") as f:
    content = f.read()

# Find keys in UNIVERSAL_SCOPE_REGISTRY
reg_match = re.search(r'export const UNIVERSAL_SCOPE_REGISTRY: Record<string, ScopeCapabilityDefinition> = \{([\s\S]*?)\n\};', content)
if reg_match:
    block = reg_match.group(1)
    keys = re.findall(r'^\s{2}([A-Za-z0-9_]+):', block, re.MULTILINE)
    print(f"Total keys in UNIVERSAL_SCOPE_REGISTRY: {len(keys)}")
    print("Keys:", keys)

# Find aliases in SCOPE_ALIASES or similar
aliases_match = re.search(r'export const SCOPE_ACTIVITY_ALIASES: Record<string, string> = \{([\s\S]*?)\n\};', content)
if aliases_match:
    block = aliases_match.group(1)
    alias_keys = re.findall(r'^\s{2}([A-Za-z0-9_]+):', block, re.MULTILINE)
    print(f"\nTotal alias keys: {len(alias_keys)}")
    print("Alias keys:", alias_keys)

