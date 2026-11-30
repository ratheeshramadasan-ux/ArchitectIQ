import sys
import os
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, 'apps/api')
from activity_registry import ACTIVITIES_CATALOG

print(f"Total registry activities: {len(ACTIVITIES_CATALOG)}")

# Categorize into Batch 1 groups
batch_1a = [] # Start & Triggers
batch_1b = [] # Control Flow (Sequencing & Branching)
batch_1c = [] # Loops & Iteration
batch_1d = [] # Exception Handling & Reliability
batch_1e = [] # Variables & Expressions
batch_1f = [] # Data Processing & Collections
batch_1g = [] # Artifact & Workflow Invocation

loop_ids = {
    'FLOW_FOR_LOOP_NUMERIC', 'FLOW_FOR_EACH', 'FLOW_FOR_EACH_KEY_VALUE', 'FLOW_WHILE',
    'FLOW_DO_WHILE', 'FLOW_REPEAT_N', 'FLOW_PARALLEL_FOR_EACH', 'DATA_FOR_EACH_ROW',
    'DT_FOR_EACH_ROW', 'FLOW_BREAK', 'FLOW_CONTINUE', 'FLOW_EXIT'
}

exception_ids = {
    'FLOW_TRY_CATCH', 'FLOW_RETRY_BLOCK', 'FLOW_TIMEOUT_SCOPE', 'FLOW_COMPENSATION_SCOPE',
    'FLOW_THROW', 'FLOW_RETHROW', 'FLOW_COMPENSATE', 'FLOW_RETRY_SCOPE'
}

for a in ACTIVITIES_CATALOG:
    cid = a.id
    cat = a.category
    
    # 1A: Start & Triggers
    if cat == "Triggers & Events" or cid.startswith("TRG_") or cid in ['FLOW_START']:
        batch_1a.append(a)
    # 1C: Loops & Iteration
    elif cid in loop_ids or "loop" in a.name.lower() or "for each" in a.name.lower() or "while" in a.name.lower():
        batch_1c.append(a)
    # 1D: Exception Handling
    elif cid in exception_ids or cat == "Reliability & Security" and ("throw" in a.name.lower() or "retry" in a.name.lower() or "catch" in a.name.lower()):
        batch_1d.append(a)
    # 1B: Control Flow (Branching, sequencing)
    elif cat == "Control Flow" or cid in ['GROUP_SEQUENTIAL', 'GROUP_PARALLEL', 'GROUP_CONDITIONAL', 'FLOW_IF_ELSE', 'FLOW_SWITCH_CASE', 'FLOW_STATE_MACHINE']:
        batch_1b.append(a)
    # 1E: Variables & Expressions
    elif cid in ['DATA_SET_VARIABLE', 'DATA_GET_VARIABLE', 'DATA_CLEAR_VARIABLE'] or ("variable" in a.name.lower() and cat in ["Data & Mapping", "Control Flow"]):
        batch_1e.append(a)
    # 1F: Data Processing & DataTables & JSON & XML
    elif cat in ["DataTable Management", "JSON Data Processing", "Data & Mapping", "XML & SOAP Services"]:
        batch_1f.append(a)
    # 1G: Artifact & Workflow Invocation
    elif cat in ["Reusable Modules", "Async & Sync Orchestration"] and any(k in a.name.lower() for k in ["invoke", "subflow", "workflow", "artifact", "child"]):
        batch_1g.append(a)

print(f"Batch 1A (Start & Triggers): {len(batch_1a)}")
for a in batch_1a:
    print(f"  * {a.id}: {a.name} (props: {len(a.properties)})")

print(f"\nBatch 1C (Loops & Iteration): {len(batch_1c)}")
for a in batch_1c:
    print(f"  * {a.id}: {a.name}")

print(f"\nBatch 1D (Exception Handling): {len(batch_1d)}")
for a in batch_1d:
    print(f"  * {a.id}: {a.name}")

print(f"\nBatch 1B (Control Flow - Remaining): {len(batch_1b)}")
for a in batch_1b:
    print(f"  * {a.id}: {a.name}")

print(f"\nBatch 1E (Variables & Expressions): {len(batch_1e)}")
for a in batch_1e:
    print(f"  * {a.id}: {a.name}")

print(f"\nBatch 1G (Artifact Invocation): {len(batch_1g)}")
for a in batch_1g:
    print(f"  * {a.id}: {a.name}")

