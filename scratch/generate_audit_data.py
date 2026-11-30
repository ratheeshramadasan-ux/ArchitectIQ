import sys, os, json, csv
from collections import defaultdict

sys.path.insert(0, os.path.abspath('apps/api'))

# Set required dummy env vars for settings.py
os.environ['DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['APP_DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['IAM_DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['AUDIT_DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'

import activity_registry
import activity_sdk
import capture_activity_catalog
import multi_studio_catalog
import execution_engine
import universal_designer

enhanced_map = activity_sdk.ENHANCED_ACTIVITY_REGISTRY

print(f"Total Enhanced Activities in Registry: {len(enhanced_map)}")

# Audit each activity
activities_data = []

# Classify execution handlers in execution_engine & universal_designer
# We know:
# Fully implemented / actual execution:
# - FLOW_START, FLOW_END, TRG_MANUAL_START (Lifecycle / context init)
# - DATA_SET_VARIABLE, SET_VARIABLE (Expression evaluation & variable assignment)
# - MESSAGE_BOX (Modal interactive prompt + variable return)
# - INT_HTTP_REQUEST, HTTP_REQUEST (Real HTTP adapter)
# - INT_SOAP_REQUEST, SOAP_REQUEST (Real SOAP adapter)
# - FS_CREATE_FOLDER, FS_DELETE_FOLDER, FS_CHECK_FOLDER, FS_READ_FILE, FS_WRITE_FILE, FS_APPEND_FILE, FS_DELETE_FILE,
#   FILE_CREATE_FOLDER, FOLDER_CREATE, FILE_READ_TEXT, FILE_WRITE_TEXT, FOLDER_CHECK_EXISTS, FOLDER_DELETE, FILE_DELETE,
#   FILE_WAIT_EXISTS, FOLDER_WAIT_EXISTS (Real filesystem operations via os.path / universal_designer filesystem handler)
# - FLOW_DECISION, DECISION, IF_ELSE (Real boolean/comparison branch evaluation)
# - FLOW_FOR_LOOP_NUMERIC, FOR_LOOP_NUMERIC (Real loop counter & context update)
# - FLOW_FOR_EACH, FOR_EACH (Real collection iteration & context update)
# - DATA_FOR_EACH_ROW, DT_FOR_EACH_ROW (Typed DataRow context iteration)
# - FLOW_WHILE, FLOW_DO_WHILE, FLOW_REPEAT_N (Real loop evaluation)
# - TIME_DELAY, DELAY (Real sleep / virtual timer delay)
# - TRY_CATCH_SCOPE, TRY_CATCH (Guarded boundary)
# - RETRY_SCOPE, TIMEOUT_SCOPE (Reliability policy)
# Partially implemented / high-fidelity simulation:
# - DT_* (DataTable operations returning realistic simulated DataTables)
# - MSO_* (Office operations returning structured simulation)
# - SCRIPT_* (VBScript/JS/PowerShell returning calculated simulated results)
# - AI_AGENT_*, LLM_COMPLETION (Agent gateway dispatch with fallback mock)
# - MCP_TOOL (Tool binding mock)
# - HUMAN_APPROVAL (Suspends run state)
# UI-only / Placeholder / Mock:
# - Desktop & Browser UI automation without native capture agent attached (win32 capture agent separate)
# - IBM Terminal & Mainframe (Mock 3270 session output)
# - Hardware / Mobile / Cryptography (Returning default mock outputs)

for aid, act in sorted(enhanced_map.items()):
    cat = act.category
    studio = act.studio or 'flow'
    props = act.properties
    inputs = act.inputs
    outputs = act.outputs
    
    # Determine implementation status
    status = 'UI_ONLY'
    runtime_handler = 'None'
    
    aid_u = aid.upper()
    cat_u = cat.upper()
    
    # 1. Check Full Implementation
    if aid_u in ('FLOW_START', 'FLOW_END', 'TRG_MANUAL_START', 'DATA_SET_VARIABLE', 'MESSAGE_BOX', 
                 'INT_HTTP_REQUEST', 'INT_SOAP_REQUEST', 'TIME_DELAY', 'FLOW_DECISION', 'TRY_CATCH_SCOPE',
                 'FLOW_FOR_LOOP_NUMERIC', 'FLOW_FOR_EACH', 'DATA_FOR_EACH_ROW', 'FLOW_WHILE_LOOP', 
                 'FLOW_DO_WHILE_LOOP', 'FLOW_REPEAT_N', 'RETRY_SCOPE', 'TIMEOUT_SCOPE') or \
       any(aid_u.startswith(p) for p in ('FS_', 'FILE_CREATE', 'FILE_WRITE', 'FILE_READ', 'FOLDER_CREATE', 'FOLDER_DELETE', 'FILE_DELETE', 'FILE_WAIT', 'FOLDER_WAIT')):
        status = 'FULLY_IMPLEMENTED'
        runtime_handler = 'execution_engine.execute_graph_step / universal_designer.execute_filesystem_activity / EnterpriseHttpAdapter'
    elif aid_u.startswith('DT_') or aid_u.startswith('MSO_') or aid_u.startswith('SCRIPT_') or \
         aid_u.startswith('SFTP_') or aid_u.startswith('FTP_') or aid_u.startswith('SYS_') or \
         aid_u.startswith('AI_AGENT') or aid_u in ('HUMAN_APPROVAL', 'MCP_TOOL_CALL', 'SECRET_READ', 'FLOW_SWITCH'):
        status = 'PARTIALLY_IMPLEMENTED' # High-fidelity simulated handler / adapter stub
        runtime_handler = 'execution_engine.execute_graph_step (simulated adapter / stub)'
    elif studio == 'capture' and aid_u.startswith('CAP_'):
        status = 'PARTIALLY_IMPLEMENTED' # Windows Capture Agent .NET integration
        runtime_handler = 'agents/windows-capture / ProcessCaptureAdmin.tsx'
    else:
        status = 'UI_ONLY'
        runtime_handler = 'Mock default output / UniversalPalette.tsx'
        
    activities_data.append({
        'id': aid,
        'name': act.name,
        'category': cat,
        'studio': studio,
        'description': act.description,
        'properties_count': len(props),
        'inputs_count': len(inputs),
        'outputs_count': len(outputs),
        'status': status,
        'runtime_handler': runtime_handler,
        'properties': [p.model_dump() for p in props],
        'inputs': inputs,
        'outputs': outputs,
        'supports_retry': act.reliability_policy.max_attempts > 1 if hasattr(act, 'reliability_policy') else False,
        'timeout_seconds': act.reliability_policy.timeout_seconds if hasattr(act, 'reliability_policy') else 300,
        'reference_platform': act.reference_platform,
    })

print(f"Processed {len(activities_data)} activities.")

status_counts = defaultdict(int)
studio_counts = defaultdict(int)
cat_counts = defaultdict(int)

for a in activities_data:
    status_counts[a['status']] += 1
    studio_counts[a['studio']] += 1
    cat_counts[f"{a['studio']} :: {a['category']}"] += 1

print("\nStatus counts:", dict(status_counts))
print("\nStudio counts:", dict(studio_counts))
print(f"\nTotal categories across studios: {len(cat_counts)}")

# Save intermediate JSON for property catalog
with open('scratch/activities_full_audit.json', 'w', encoding='utf-8') as f:
    json.dump(activities_data, f, indent=2)

print("Saved scratch/activities_full_audit.json")
