with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# The block to move
block_start = "  const handleFieldChange = (key: string, value: unknown) => {"
block_end = "  // Lookup schema from dynamic registry, specialized schemas, or Studio Adapter"

start_idx = text.find(block_start)
end_idx = text.find(block_end)

if start_idx == -1 or end_idx == -1:
    print("Error finding block:", start_idx, end_idx)
    exit(1)

hooks_block = text[start_idx:end_idx]
text = text[:start_idx] + text[end_idx:]

# Insert before if (!selectedComponent) {
target = "  if (!selectedComponent) {"
t_idx = text.find(target)
if t_idx == -1:
    print("Error finding target")
    exit(1)

text = text[:t_idx] + hooks_block + "\n" + text[t_idx:]

with open('apps/web-studio/src/components/designer-framework/UniversalPropertiesInspector.tsx', 'w', encoding='utf-8') as f:
    f.write(text)

print("Successfully moved hooks before if (!selectedComponent) in UniversalPropertiesInspector.tsx")
