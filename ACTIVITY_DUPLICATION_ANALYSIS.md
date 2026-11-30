# ArchitectIQ — Activity Duplication and Redundancy Analysis
> **Audit Focus:** Identification of overlapping activities, redundant schemas, duplicate execution paths, and consolidation opportunities.

## 1. Executive Duplication Findings

The audit identified **7 major clusters of duplication and overlap** across the 429 registered activities:

### Cluster 1: Legacy Filesystem vs. Modern Enterprise File/Folder Activities
- **Overlapping IDs:**
  - `FS_CREATE_FOLDER` vs `FOLDER_CREATE`
  - `FS_READ_FILE` vs `FILE_READ_TEXT`
  - `FS_WRITE_FILE` vs `FILE_WRITE_TEXT`
  - `FS_DELETE_FILE` vs `FILE_DELETE`
  - `FS_DELETE_FOLDER` vs `FOLDER_DELETE`
  - `FS_CHECK_FOLDER` vs `FOLDER_CHECK_EXISTS`
- **Source Evidence:** Both sets exist in `apps/api/activity_registry.py`. In `execution_engine.py` (lines 207-224) and `universal_designer.py` (lines 1067-1140 and 1333-1450), both map to identical underlying `os.path` operations, but `FS_` activities use simplified property schemas (`path`, `folder_path`) while `FILE_`/`FOLDER_` activities feature modern enterprise parameters (`encoding`, `overwrite`, `recursive`, `fail_if_exists`).
- **Recommendation:** Deprecate legacy `FS_*` activities and map them to unified `FILE_*` and `FOLDER_*` adapters.

### Cluster 2: Triggers & Events Redundancy
- **Overlapping Pairs:**
  - `FLOW_START` vs `TRG_MANUAL_START`
  - `TRG_FILE_ARRIVAL` vs `TRG_DOCUMENT_ARRIVAL`
- **Source Evidence:** `apps/api/activity_registry.py` defines both `FLOW_START` (Start) and `TRG_MANUAL_START` (Manual Start). In `execution_engine.py` (line 119), both are processed identically under `TRIGGER_NODE_TYPES`. `TRG_FILE_ARRIVAL` and `TRG_DOCUMENT_ARRIVAL` both trigger on inbound PDF/document arrival; `TRG_FILE_ARRIVAL` tracks filesystem/S3 events while `TRG_DOCUMENT_ARRIVAL` tracks Document AI events.
- **Recommendation:** Unify `FLOW_START` and `TRG_MANUAL_START` into a single Start Trigger with an `execution_trigger_mode` dropdown.

### Cluster 3: Control Flow & Loop Iteration Overlap
- **Overlapping IDs:**
  - `FLOW_FOR_EACH` vs `DATATABLE_FOR_EACH_ROW` vs `DT_FOR_EACH_ROW`
  - `FLOW_FOR_LOOP_NUMERIC` vs `FLOW_REPEAT_N`
  - `TIME_DELAY` vs `FLOW_DELAY`
- **Source Evidence:** `FLOW_FOR_LOOP_NUMERIC` and `FLOW_REPEAT_N` both count iterations; `FLOW_FOR_LOOP_NUMERIC` offers step and direction controls while `FLOW_REPEAT_N` simply fixes N. `DATATABLE_FOR_EACH_ROW` and `DT_FOR_EACH_ROW` have duplicate definitions between `Control Flow` and `DataTable Management`.
- **Recommendation:** Consolidate `DT_FOR_EACH_ROW` into the canonical `DATATABLE_FOR_EACH_ROW`.

### Cluster 4: Network Protocols & Transport Layer
- **Overlapping IDs:** `SFTP_*` (8 activities) vs `FTP_*` (unregistered / alias) and `INT_HTTP_REQUEST` vs `REST_API_CALL`.
- **Source Evidence:** `SFTP_CONNECT`, `SFTP_UPLOAD`, `SFTP_DOWNLOAD`, etc. exist alongside generic network file transfer activities.
- **Recommendation:** Provide a single unified `Network Transport Adapter` (HTTP, SFTP, FTP, FTPS) with a protocol dropdown.

### Cluster 5: Inconsistent Activity ID Prefixes
- **Finding:** Activity IDs use mixed naming conventions:
  - Categorical prefixes: `FLOW_`, `FS_`, `DT_`, `MSO_`, `SYS_`, `SCRIPT_`, `TRG_`, `CAP_`
  - Domain prefixes: `INT_HTTP_REQUEST`, `AI_AGENT_PROMPT`
  - No prefix: `MESSAGE_BOX`, `HUMAN_APPROVAL`, `SUPERVISOR_AGENT`, `SPECIALIST_AGENT`
- **Recommendation:** Standardize on `<STUDIO>_<CATEGORY>_<ACTION>` naming convention in V5.0.

### Cluster 6: Simulated Handlers vs Real Adapters
- **Finding:** 112 activities (DataTable, Microsoft Office, System Shell, SFTP, Scripts) have mock execution handlers in `execution_engine.py` that return synthetic data (e.g. `DT_` returns hardcoded `CLM-9921`, `MSO_` returns success timestamp, `SYS_` returns exit code 0).
- **Source Evidence:** `apps/api/execution_engine.py` lines 187-250.

### Cluster 7: Cross-Studio Activity Duplication
- **Finding:** Reusable Modules and AI Agent activities appear in multiple studios with slight variations in properties.
- **Source Evidence:** `apps/api/multi_studio_catalog.py` vs `apps/api/activity_registry.py`.

