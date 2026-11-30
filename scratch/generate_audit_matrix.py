import sys
import os
import json
from collections import defaultdict

sys.path.insert(0, os.path.abspath('apps/api'))
from activity_registry import ACTIVITIES_CATALOG

# Studio Affinity Mapping Rules
def determine_studio_affinity(act):
    cat = act.category
    act_id = act.id
    
    if cat in ("Desktop & Browser", "Keyboard & Mouse", "Screenshot & Screen Capture"):
        return "Process Capture", ["Flow", "Test"]
    elif cat in ("AI & Agents", "Scripting & Code Assistance", "System & Shell"):
        return "Agent", ["Flow", "Skills"]
    elif cat in ("Human Tasks",):
        return "App", ["Flow"]
    elif cat in ("Documents", "PDF & Documents", "XML & SOAP Services", "JSON Data Processing"):
        return "Document", ["Flow", "Knowledge"]
    elif cat in ("Integrations", "FTP & SFTP Transfer", "Cryptography & Security", "Security & Identity", "IBM Terminal & Mainframe"):
        return "Skills", ["Flow"]
    elif cat in ("Data & Mapping", "DataTable Management"):
        return "Knowledge", ["Flow", "App"]
    elif cat in ("Development & Testing",):
        return "Test", ["Flow"]
    elif cat in ("Reliability & Security",):
        return "Flow", ["Test", "Skills"]
    elif cat in ("Microsoft Office",):
        return "Document", ["Flow", "App"]
    elif cat in ("File Operations", "Folder Operations"):
        return "Skills", ["Flow"]
    else: # Control Flow, Async & Sync Orchestration, Triggers & Events, Time & Waiting, Reusable Modules
        return "Flow", ["All Studios"]

# Run audit
audit_results = []
for a in ACTIVITIES_CATALOG:
    primary_studio, secondary_studios = determine_studio_affinity(a)
    
    # Recommendation logic based on architectural analysis
    rec = "RETAIN"
    rationalization_notes = ""
    target_canonical_id = None
    
    # Direct Duplications / Aliases
    if a.id == "TRG_MANUAL_START":
        rec = "ALIAS"
        target_canonical_id = "FLOW_START"
        rationalization_notes = "Redundant with FLOW_START; retain as alias for UI backward compatibility."
    elif a.id == "DATA_JSON_PARSE":
        rec = "CONSOLIDATE"
        target_canonical_id = "JSON_PARSE"
        rationalization_notes = "Consolidate into canonical JSON_PARSE in JSON Data Processing."
    elif a.id == "DATA_JSON_STRINGIFY":
        rec = "CONSOLIDATE"
        target_canonical_id = "JSON_STRINGIFY"
        rationalization_notes = "Consolidate into canonical JSON_STRINGIFY."
    elif a.id == "DATA_FOR_EACH_ROW":
        rec = "ALIAS"
        target_canonical_id = "DT_FOR_EACH_ROW"
        rationalization_notes = "DataTable loop duplicated between Control Flow and DataTable Management. Canonical is DT_FOR_EACH_ROW."
    elif a.id == "ASYNC_PARALLEL_FOR_EACH":
        rec = "ALIAS"
        target_canonical_id = "FLOW_PARALLEL_FOR_EACH"
        rationalization_notes = "Parallel iteration duplicated between Control Flow and Async Orchestration. Canonical is FLOW_PARALLEL_FOR_EACH."
    elif a.id == "INT_SFTP_TRANSFER":
        rec = "CONSOLIDATE"
        target_canonical_id = "SFTP_UPLOAD"
        rationalization_notes = "Consolidate generic INT_SFTP_TRANSFER into FTP & SFTP Transfer family."
    elif a.id == "DOC_EXCEL_READ_WRITE":
        rec = "CONSOLIDATE"
        target_canonical_id = "MSO_EXCEL_READ_RANGE"
        rationalization_notes = "Generic Excel activity conflicts with granular MSO_EXCEL suite; alias or consolidate."
    elif a.id == "SCREEN_CAPTURE_ON_ERROR":
        rec = "DEPRECATE"
        rationalization_notes = "Anti-pattern: Error screenshot policy belongs to Universal Observability Property rather than an in-canvas activity."
    elif a.id.startswith("SCREEN_CAPTURE_") and a.id not in ("SCREEN_CAPTURE_FULL", "SCREEN_CAPTURE_ELEMENT", "SCREEN_CAPTURE_DIFF_VERIFY"):
        rec = "CONSOLIDATE"
        target_canonical_id = "SCREEN_CAPTURE_CANONICAL"
        rationalization_notes = f"Fragmented capture mode ({a.name}). Consolidate into canonical SCREEN_CAPTURE with capture_mode property."
    elif a.id in ("FTP_UPLOAD_FILE", "FTP_DOWNLOAD_FILE", "FTP_DELETE_FILE", "FTP_LIST_FILES"):
        rec = "CONSOLIDATE"
        target_canonical_id = a.id.replace("FTP_", "SFTP_")
        rationalization_notes = "FTP/SFTP protocol split. Consolidate into unified file transfer with protocol selector (SFTP/FTP/FTPS)."
    elif a.id == "TIME_DELAY_TIMER":
        rec = "RETAIN"
        rationalization_notes = "Retain as explicit durable workflow pause."
    elif a.owns_scope:
        rec = "RETAIN"
        rationalization_notes = f"Canonical Scope container with regions: {','.join(a.regions)}."
    elif a.id in ("TEST_MOCK_ACTIVITY", "TEST_BENCHMARK_TIMER"):
        rec = "REDESIGN"
        rationalization_notes = "Should leverage Universal Testing & Verification property framework."
    else:
        rec = "RETAIN"
        rationalization_notes = "Distinct enterprise capability."
        
    audit_results.append({
        "id": a.id,
        "name": a.name,
        "category": a.category,
        "subcategory": a.subcategory or "General",
        "primary_studio": primary_studio,
        "secondary_studios": secondary_studios,
        "execution_kind": a.execution_kind,
        "owns_scope": a.owns_scope,
        "regions": a.regions,
        "inputs_count": len(a.inputs),
        "outputs_count": len(a.outputs),
        "props_count": len(a.properties),
        "status": a.status,
        "recommendation": rec,
        "target_canonical_id": target_canonical_id,
        "notes": rationalization_notes,
    })

# Summary counts
rec_counts = defaultdict(int)
studio_counts = defaultdict(int)
for r in audit_results:
    rec_counts[r["recommendation"]] += 1
    studio_counts[r["primary_studio"]] += 1

print("Recommendation Summary:")
for k, v in sorted(rec_counts.items(), key=lambda x: -x[1]):
    print(f"  {k}: {v}")

print("\nStudio Affinity Summary:")
for k, v in sorted(studio_counts.items(), key=lambda x: -x[1]):
    print(f"  {k}: {v}")

with open("scratch/v30_audit_summary.json", "w", encoding="utf-8") as f:
    json.dump({
        "total_activities": len(audit_results),
        "recommendations": rec_counts,
        "studio_affinity": studio_counts,
        "activities": audit_results,
    }, f, indent=2)

print("\nWrote scratch/v30_audit_summary.json successfully.")
