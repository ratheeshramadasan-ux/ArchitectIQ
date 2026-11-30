import os
import sys
import json
from collections import defaultdict
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.insert(0, 'apps/api')
from activity_registry import ACTIVITIES_CATALOG

out_path = r"C:\Users\rathe\.gemini\antigravity\brain\306ac399-39a3-443d-b0b5-7717319eb441\architectiq_v30_3_conditional_rationalization_and_batch1a_detailed_design.md"

doc = []
doc.append("# ArchitectIQ V30.3 — Conditional Rationalization Approval & Batch 1A Detailed Design")
doc.append("**Milestone:** V30.3 Activity Catalogue Rationalization & Batch 1A Start & Trigger Architecture  ")
doc.append("**Status:** Architectural Specification & Detailed Design Complete — Awaiting Approval Gate  ")
doc.append("**Date:** 2026-11-29  ")
doc.append("**Scope:** Authoritative Registry Reconciliation (333 Activities), Screenshot Architecture Alignment, Full Catalogue Maturity Audit (L0–L5), and Batch 1A Start & Trigger Detailed Design  \n")
doc.append("---\n")

# ==============================================================================
# 1. EXECUTIVE SUMMARY & ARCHITECTURAL DECISIONS
# ==============================================================================
doc.append("## 1. Executive Summary & Architectural Decisions\n")
doc.append("In accordance with the architectural review for **ArchitectIQ V30.1 & V30.2**, this deliverable establishes the formal architectural baseline for **V30.3**, implementing the required course corrections before executing any registry or code modifications.\n")
doc.append("### Key Decisions Adopted:")
doc.append("1. **Rejection of Standalone SCREEN_CAPTURE for Evidence**: The proposal to merge eight screen capture variants into a single standalone `SCREEN_CAPTURE` activity is **rejected**. Operational evidence capture (on failure, before/after execution, test/governance evidence) remains an **inherited common property of all applicable activities and the Main Canvas**. Operational screenshot capture will not clutter the workflow canvas as a functional activity.")
doc.append("2. **Separation of Evidence Capture vs. Functional Image Acquisition**: Functional image acquisition (where a workflow intentionally acquires a visual artifact for visual diffing, OCR, visual AI, or document inspection) is strictly decoupled from operational evidence capture. Both consume the single underlying **Universal Screen Capture Service**.")
doc.append("3. **Deprecation of `SCREEN_CAPTURE_ON_ERROR`**: Approved with strict backward compatibility. Its functionality is absorbed into the common **Evidence & Observability Policy** group (`capture_on_failure = True`).")
doc.append("4. **Consolidation of `TRG_MANUAL_START` into `FLOW_START`**: Approved as an alias/execution mode of `FLOW_START`. `FLOW_START` serves as the universal entry point consuming the Main Canvas input argument contract.")
doc.append("5. **Controlled Workstream Staging (Batch 1A First)**: Staging of Batch 1 (106 activities) into 7 discrete workstreams (1A–1G). This release presents the **complete detailed design, property contracts, testing lifecycle, and deployment architecture for Batch 1A (Start and Triggers)**.")
doc.append("6. **Dual-Axis Activity Classification**: Every activity is classified on two orthogonal axes: **Rationalization Decision** (Retain, Consolidate, Alias, Redesign, Deprecate, Reclassify) and **Implementation Maturity** (L0 Designed, L1 UI Implemented, L2 Persistence Verified, L3 Runtime Verified, L4 Governance Verified, L5 Enterprise Ready).")
doc.append("7. **Zero Code/Registry Mutation Gate**: In accordance with the mandate, **zero code or registry edits** have been made. This deliverable serves as the architectural contract submitted for formal approval.\n")
doc.append("---\n")

# ==============================================================================
# 2. DELIVERABLE 1: RECONCILED ACTIVITY CATALOGUE
# ==============================================================================
doc.append("## 2. Deliverable 1: Reconciled Activity Catalogue Statistics\n")
doc.append("A thorough reconciliation between the backend Python registry (`activity_registry.py`), the frontend designer contract (`UniversalScopeContract.ts`), and the execution runtime (`execution_engine.py`) clarifies previously reported discrepancies:\n")

doc.append("### 2.1 Numerical Count Reconciliation")
doc.append("| Metric | Count | Architectural Explanation |")
doc.append("| :--- | :---: | :--- |")
doc.append("| **Authoritative Registered Activities** | **333** | Unique, registered activity instances in `ACTIVITIES_CATALOG` (`activity_registry.py`). |")
doc.append("| **Functional Activity Categories** | **28** | Logical categories in the Universal Designer Palette grouping all 333 activities. |")
doc.append("| **Scope-Capable Activities in Catalog** | **20** | Registered activities with `owns_scope = True` and child regions (e.g. `FLOW_IF_ELSE`, `FLOW_TRY_CATCH`, `GROUP_SEQUENTIAL`). |")
doc.append("| **Canonical Runtime Scope Kernels** | **17** | Unique container execution paradigms defined in `UniversalScopeContract.ts` (e.g. Guarded, Iterative, Branching, Sequential). |")
doc.append("| **Registered Scope Registry Keys** | **48** | Key entries in `UNIVERSAL_SCOPE_REGISTRY` (`UniversalScopeContract.ts`), comprising the 17 canonical kernels + Studio-specific scopes + legacy backward-compatible aliases (e.g. `TRY_CATCH`, `FOR_EACH`). |")
doc.append("| **Universal Studio Count** | **8** | Universal Designer Studios: Flow, Process Capture, Agent, App, Document, Skills, Knowledge, Test. |\n")

doc.append("### 2.2 Studio Distribution & Cross-Studio Reuse")
doc.append("Every activity is assigned a **Primary Studio** (its authoring/governance home) and an inventory of **Permitted Reusable Studios** where it can be invoked via the Universal Designer Framework:\n")

doc.append("| Category Name | Total Activities | Primary Studio | Reusable Across Studios |")
doc.append("| :--- | :---: | :--- | :--- |")
doc.append("| **Control Flow** | 39 | Flow Studio | All 8 Studios (Universal Orchestration Kernel) |")
doc.append("| **Microsoft Office** | 23 | Flow Studio | App, Document, Test |")
doc.append("| **Keyboard & Mouse** | 19 | Process Capture | Flow, Test |")
doc.append("| **Async & Sync Orchestration** | 15 | Flow Studio | Agent, App, Test |")
doc.append("| **Data & Mapping** | 15 | Flow Studio | All 8 Studios (Universal Data Transformer) |")
doc.append("| **Desktop & Browser** | 14 | Process Capture | Flow, Test |")
doc.append("| **Integrations** | 14 | Flow Studio | Agent, App, Document |")
doc.append("| **Screenshot & Screen Capture** | 14 | Process Capture | Flow, Test, Document |")
doc.append("| **PDF & Documents** | 13 | Document Studio | Flow, Skills, Knowledge |")
doc.append("| **Cryptography & Security** | 12 | Flow Studio | All 8 Studios |")
doc.append("| **IBM Terminal & Mainframe** | 12 | Process Capture | Flow, Test |")
doc.append("| **Reliability & Security** | 12 | Flow Studio | All 8 Studios (Universal Governance) |")
doc.append("| **XML & SOAP Services** | 12 | Flow Studio | Integrations, Test |")
doc.append("| **AI & Agents** | 11 | Agent Studio | Flow, Knowledge, Skills |")
doc.append("| **DataTable Management** | 11 | Flow Studio | Document, App, Test |")
doc.append("| **Triggers & Events** | 11 | Flow Studio | All 8 Studios (Universal Inbound Entry) |")
doc.append("| **Development & Testing** | 10 | Test Studio | Flow, Skills |")
doc.append("| **Documents** | 10 | Document Studio | Flow, Knowledge |")
doc.append("| **JSON Data Processing** | 10 | Flow Studio | All 8 Studios |")
doc.append("| **Folder Operations** | 9 | Flow Studio | Document, Test |")
doc.append("| **Human Tasks** | 9 | Flow Studio | App, Agent (Universal Human-in-the-Loop) |")
doc.append("| **FTP & SFTP Transfer** | 8 | Flow Studio | Document, Process Capture |")
doc.append("| **Reusable Modules** | 8 | Flow Studio | All 8 Studios |")
doc.append("| **Time & Waiting** | 8 | Flow Studio | All 8 Studios |")
doc.append("| **File Operations** | 7 | Flow Studio | Document, Test, Process Capture |")
doc.append("| **Scripting & Code Assistance** | 3 | Flow Studio | Agent, Skills, Test |")
doc.append("| **System & Shell** | 3 | Flow Studio | Process Capture, Test |")
doc.append("| **Security & Identity** | 1 | Flow Studio | All 8 Studios |")
doc.append("| **TOTAL** | **333** | | |\n")
doc.append("---\n")

# Write section 1 & 2 to verify
with open(out_path, "a", encoding="utf-8") as f:
    f.write("\n".join(doc))

print("Deliverables 1 written successfully.")
