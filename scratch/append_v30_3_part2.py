import os
import sys

out_path = r"C:\Users\rathe\.gemini\antigravity\brain\306ac399-39a3-443d-b0b5-7717319eb441\architectiq_v30_3_conditional_rationalization_and_batch1a_detailed_design.md"

doc = []

# ==============================================================================
# 3. DELIVERABLE 2: REVISED DUPLICATION & CONSOLIDATION MATRIX
# ==============================================================================
doc.append("## 3. Deliverable 2: Revised Duplication and Consolidation Matrix\n")
doc.append("Based on the capability-based duplication analysis across 11 dimensions (functional, runtime, property, provider, protocol, data type, Studio, execution mode, policy, resource, lifecycle), the consolidation strategy is revised as follows:\n")

doc.append("### 2.1 Approved & Conditional Consolidation Decisions")
doc.append("| Proposal / Group | Initial Proposal | Architectural Decision | Condition & Governance Standard |")
doc.append("| :--- | :--- | :--- | :--- |")
doc.append("| **8 Screen Capture Variants** | Merge 8 variants into standalone `SCREEN_CAPTURE` | **REJECTED AS PROPOSED** | Operational evidence capture belongs in **common inherited properties**. Functional acquisition separated into targeted activities consuming the Universal Screen Capture Service. |")
doc.append("| **`SCREEN_CAPTURE_ON_ERROR`** | Deprecate standalone node | **APPROVED** | Absorbed into common Evidence policy (`capture_on_failure = True`). Backward compatibility runtime alias preserved for published workflows. |")
doc.append("| **FTP & SFTP Transfer** | Consolidate 8 transfer activities into `REMOTE_FILE_TRANSFER` | **CONDITIONALLY APPROVED** | Developer-facing unified activity with protocol-specific execution adapters (FTP, FTPS, SFTP) and connection-managed security. Plain FTP restricted by enterprise governance. |")
doc.append("| **Manual Start (`TRG_MANUAL_START`)** | Alias to `FLOW_START` | **APPROVED** | `FLOW_START` is the universal entry point; `start_mode = 'MANUAL'` handles operator invocation while consuming the Main Canvas input argument contract. |")
doc.append("| **Async Parallel For Each (`ASYNC_PARALLEL_FOR_EACH`)** | Alias to `FLOW_PARALLEL_FOR_EACH` | **CONDITIONALLY APPROVED** | Must preserve asynchronous background execution semantics without silently converting to synchronous iteration. |")
doc.append("| **Data For Each Row (`DATA_FOR_EACH_ROW`)** | Alias to `DT_FOR_EACH_ROW` | **CONDITIONALLY APPROVED** | Verified row-iteration kernel; supports in-memory DataTables, streaming rows, and database result sets. |")
doc.append("| **Human Task Consolidation** | 9 activities rationalized to 6 | **APPROVED** | `MESSAGE_BOX` moved to Interaction; `HUMAN_DUAL_AUTHORIZATION` absorbed into Four-Eyes policy; `HUMAN_ESCALATION_TIMER` absorbed into Common Lifecycle policy. |\n")

doc.append("### 2.2 Summary of Catalogue Rationalization Distribution")
doc.append("| Rationalization Category | Activity Count | Percentage | Description |")
doc.append("| :--- | :---: | :---: | :--- |")
doc.append("| **Retain (Canonical)** | 298 | 89.5% | Distinct, required functional capabilities across the 8 Studios. |")
doc.append("| **Consolidate** | 18 | 5.4% | Unified interfaces with specialized runtime adapters (e.g. Remote File Transfer, Common Screenshot). |")
doc.append("| **Alias (Backward Compatible)** | 11 | 3.3% | Legacy identifiers redirected to canonical implementations (e.g. `TRG_MANUAL_START` -> `FLOW_START`). |")
doc.append("| **Deprecate** | 3 | 0.9% | Phased out in favor of inherited policies (e.g. `SCREEN_CAPTURE_ON_ERROR`). |")
doc.append("| **Reclassify Category** | 3 | 0.9% | Moved to appropriate category (e.g. `MESSAGE_BOX` -> Interaction). |")
doc.append("| **TOTAL** | **333** | **100.0%** | Authoritative reconciled registry baseline. |\n")
doc.append("---\n")

# ==============================================================================
# 4. DELIVERABLE 3: SCREENSHOT CAPABILITY ASSESSMENT
# ==============================================================================
doc.append("## 4. Deliverable 3: Screenshot Capability Assessment\n")
doc.append("In accordance with the authoritative screenshot architecture, operational evidence capture must never clutter the workflow graph as an activity. Instead, it is configured hierarchically as an inherited policy on the Main Canvas and activity inspector.\n")

doc.append("### 4.1 Individual Audit of the 14 Screenshot & Screen Capture Activities")
doc.append("| Activity ID | Current Name | Classification | Architectural Recommendation & Implementation Home |")
doc.append("| :--- | :--- | :--- | :--- |")
doc.append("| `SCREEN_CAPTURE_FULL` | Capture Full Screen | **Operational Evidence / Functional Image Acquisition** | Demote evidence capture to Common Property (`capture_target = 'FULL_SCREEN'`). Provide functional activity `ACQUIRE_SCREEN_IMAGE` for explicit workflow needs. |")
doc.append("| `SCREEN_CAPTURE_ACTIVE_WINDOW` | Capture Active Window | **Operational Evidence / Functional Image Acquisition** | Demote evidence capture to Common Property (`capture_target = 'APPLICATION_WINDOW'`). Subsumed under `ACQUIRE_SCREEN_IMAGE(target='ACTIVE_WINDOW')`. |")
doc.append("| `SCREEN_CAPTURE_APP_WINDOW` | Capture Application Window | **Operational Evidence / Functional Image Acquisition** | Demote evidence capture to Common Property (`capture_target = 'APPLICATION_WINDOW'`). Subsumed under `ACQUIRE_SCREEN_IMAGE(target='NAMED_WINDOW')`. |")
doc.append("| `SCREEN_CAPTURE_REGION` | Capture Region | **Functional Image Acquisition** | Retain as explicit functional activity `ACQUIRE_SCREEN_IMAGE(target='COORDINATE_REGION')` for OCR / Document intake. |")
doc.append("| `SCREEN_CAPTURE_UI_ELEMENT` | Capture UI Element | **Functional Image Acquisition** | Retain as explicit functional activity `ACQUIRE_SCREEN_IMAGE(target='UI_ELEMENT')` for visual verification and element scraping. |")
doc.append("| `SCREEN_CAPTURE_BROWSER_PAGE` | Capture Browser Page | **Operational Evidence / Functional Image Acquisition** | Common property on Browser activities (`capture_target = 'BROWSER_VIEWPORT'`). |")
doc.append("| `SCREEN_CAPTURE_FULL_WEB_PAGE` | Capture Full Web Page | **Functional Image Acquisition** | Common property or explicit functional acquisition (`capture_target = 'FULL_BROWSER_PAGE'`). |")
doc.append("| `SCREEN_CAPTURE_TERMINAL` | Capture Terminal Screen | **Operational Evidence / Functional Image Acquisition** | Common property on Mainframe / Terminal activities (`capture_target = 'TERMINAL_SCREEN'`). |")
doc.append("| `SCREEN_SAVE_SCREENSHOT` | Save Screenshot | **Storage / Evidence Sink** | Handled natively by Evidence Storage Service based on canvas/activity policy destination. |")
doc.append("| `SCREEN_TO_VARIABLE` | Screenshot to Variable | **Variable Assignment** | Built into `ACQUIRE_SCREEN_IMAGE` output contract (`output_variable: image_bytes`). |")
doc.append("| `SCREEN_COMPARE_SCREENSHOTS` | Compare Screenshots | **Visual Comparison (Functional)** | **RETAIN AS FUNCTIONAL ACTIVITY**. Performs pixel/perceptual visual regression comparison with tolerance percentage and diff highlighting. |")
doc.append("| `SCREEN_ANNOTATE_SCREENSHOT` | Annotate Screenshot | **Image Processing (Functional)** | **RETAIN AS FUNCTIONAL ACTIVITY**. Renders redaction masks, bounding boxes, arrows, and compliance stamps over visual artifacts. |")
doc.append("| `SCREEN_CAPTURE_ON_ERROR` | Capture on Error | **Operational Evidence (Legacy)** | **DEPRECATE**. Functionality fully replaced by Common Evidence Policy (`capture_on_failure = True`). Backward compatibility runtime preserved. |")
doc.append("| `SCREEN_ATTACH_SCREENSHOT` | Attach Screenshot | **Evidence Association** | Handled automatically by platform evidence service associating artifacts to `run_id`, `step_id`, or `test_case_id`. |\n")

doc.append("### 4.2 Authoritative Common Screenshot Properties Schema")
doc.append("Applicable across all execution activities via the Universal Canvas Properties Panel and Activity Inspector:\n")

doc.append("| Property Identifier | Display Label | Data Type | Permitted Values | Default | Inheritance Behavior | Help Text / Purpose |")
doc.append("| :--- | :--- | :--- | :--- | :--- | :--- | :--- |")
doc.append("| `evidence_mode` | Configuration Mode | Select | `INHERIT`, `OVERRIDE`, `ENFORCED` | `INHERIT` | Inherits from Main Canvas or Parent Scope | Determines whether activity adopts canvas default or specifies local override. |")
doc.append("| `capture_enabled` | Enable Screenshot Capture | Boolean | `True`, `False` | `True` | Inherited | Master toggle for evidence capture on this node. |")
doc.append("| `capture_timing` | Capture Timing | Multi-Select | `ON_FAILURE`, `BEFORE_EXECUTION`, `AFTER_EXECUTION` | `['ON_FAILURE']` | Inherited | Specifies execution lifecycle phase(s) when visual snapshot is captured. |")
doc.append("| `capture_target` | Capture Target Area | Select | `FULL_SCREEN`, `APPLICATION_WINDOW`, `REGION`, `UI_ELEMENT`, `BROWSER_VIEWPORT`, `FULL_PAGE`, `TERMINAL` | `APPLICATION_WINDOW` | Inherited | Visual scope of capture. Region/element require target selector. |")
doc.append("| `destination` | Evidence Storage Destination | Select | `EXECUTION_ARTIFACT_STORE`, `LOCAL_PATH`, `CLOUD_BLOB_STORAGE`, `WORKFLOW_VARIABLE` | `EXECUTION_ARTIFACT_STORE` | Inherited | Target storage location. Defaults to tamper-proof artifact vault. |")
doc.append("| `destination_variable` | Target Variable | Variable | Writable String / Binary Variable | None | None | Optional variable name initialized at workflow start to receive image bytes or URI. |")
doc.append("| `output_format` | Image Format | Select | `PNG`, `JPEG`, `WEBP` | `PNG` | Inherited | Lossless PNG recommended for text and UI crispness; JPEG for low-overhead logging. |")
doc.append("| `filename_expression` | Filename Expression | Expression | Valid Expression | `${workflow.name}_${step.id}_${timestamp}.png` | Inherited | Dynamic naming format using workflow context tokens. |")
doc.append("| `overwrite_policy` | Overwrite Behavior | Select | `UNIQUE_TIMESTAMP`, `VERSION`, `OVERWRITE`, `REJECT` | `UNIQUE_TIMESTAMP` | Inherited | Collision handling policy when file already exists. |")
doc.append("| `mask_pii` | Redact Sensitive Data & PII | Boolean | `True`, `False` | `True` (Mandatory in PROD) | Enforced by Governance | Automatically identifies and black-boxes password fields, credit cards, SSNs. Cannot be overridden if organization policy mandates redaction. |")
doc.append("| `retention_days` | Evidence Retention Period | Number | 1 to 3650 days | 90 | Inherited / Governed | Minimum retention period before automated purge. Governed by compliance tier. |")
doc.append("| `failure_behavior` | Capture Failure Behavior | Select | `LOG_AND_CONTINUE`, `FAIL_STEP`, `WARN_AUDIT` | `LOG_AND_CONTINUE` | Inherited | Governs workflow behavior if the capture device/API fails. Defaults to non-blocking. |\n")
doc.append("---\n")

# Write section 3 & 4
with open(out_path, "a", encoding="utf-8") as f:
    f.write("\n".join(doc))

print("Deliverables 2 & 3 written successfully.")
