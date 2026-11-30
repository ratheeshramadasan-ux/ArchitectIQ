import sys

path = 'apps/web-studio/src/components/designer-framework/canvas/AdvancedFlowEdge.tsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace React imports
content = content.replace(
    "import React, { useState, useMemo, useRef, useEffect } from 'react'",
    "import React, { useMemo } from 'react'"
)

# Replace unused lucide icons
old_icons = """  ShieldAlert,
  Edit2,
  X,
  Trash2,
  Variable,
} from 'lucide-react'"""

new_icons = """  ShieldAlert,
} from 'lucide-react'"""

content = content.replace(old_icons, new_icons)

# Use sourceLabel and targetLabel in badge title
badge_target = """          <div
            data-testid={`connector-badge-${id}`}
            onClick={selectConnector}"""

badge_replacement = """          <div
            data-testid={`connector-badge-${id}`}
            onClick={selectConnector}
            title={`${sourceLabel} → ${targetLabel} (${executionMode})`}"""

content = content.replace(badge_target, badge_replacement)

# Use ConfigIcon inside badge if hasCustomLabel
old_icon_render = "{(hasCustomLabel || hasCondition) && <span>{displayLabel}</span>}"
new_icon_render = "{(hasCustomLabel || hasCondition) && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>{ConfigIcon && <ConfigIcon size={10} />}{displayLabel}</span>}"

content = content.replace(old_icon_render, new_icon_render)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print('Cleaned up unused variables in AdvancedFlowEdge.tsx')
