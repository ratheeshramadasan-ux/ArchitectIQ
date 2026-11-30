# ArchitectIQ — Universal Activity Framework Gap Analysis
> **Strategic Assessment:** Architectural gaps between the current 429 activity implementations and the target Universal Designer Framework specification.

## 1. Executive Gap Matrix

| Framework Capability | Target Specification | Current State | Gap Severity | Source Reference |
| :--- | :--- | :--- | :---: | :--- |
| **Universal Node Renderers** | Custom semantic node renderers for all activity types | Fallback to `ActionNode` for ~80% of activities | **HIGH** | `apps/web-studio/src/components/flow-studio/FlowStudio.tsx` |
| **Runtime Execution Parity** | Real adapter execution for all registered activities | 19 Fully Implemented, 112 Simulated, 298 UI-Only | **CRITICAL** | `apps/api/execution_engine.py` |
| **Property Inspector Binding** | Universal property inspector with type-ahead expression & variable binding | Comprehensive 6-tab modal exists, but custom field editors vary | **MEDIUM** | `UniversalActivityConfigModal.tsx` |
| **Function Library Parity** | All 11 function categories evaluated in both Python & TypeScript | TS library has 104KB of functions; Python evaluates subset | **HIGH** | `UniversalFunctionRegistry.ts` vs `expression_engine.py` |
| **Process Capture Agent Pairing** | Seamless bidirectional pairing between web studio and Windows agent | .NET Windows Capture Agent built in C#, but WebSocket transport requires active pairing | **MEDIUM** | `agents/windows-capture/` |
| **Independent Activity Testing** | Mock & sandbox testing across all 429 activities | Implemented in backend `/designer/activities/test` and UI workbench | **LOW** | `universal_designer.py:805` |

## 2. In-Depth Architectural Gaps

### Gap 1: Runtime Engine Execution Handlers vs. Palette Catalog
- **Current Reality:** Out of 429 registered activities in the palette:
  - **19 activities (4.4%)** execute actual system logic (OS files, directories, live HTTP/SOAP, loop iteration, variable assignments).
  - **112 activities (26.1%)** execute simulated logic returning realistic mock data.
  - **298 activities (69.5%)** return default mock schema outputs.
- **Impact:** Workflows utilizing Desktop/Browser, Terminal 3270, Cryptography, or Office activities cannot execute against live production systems without deploying real runtime adapters.

### Gap 2: Dual Expression Evaluation Engines
- **Frontend:** `UniversalExpressionEvaluator.ts` and `UniversalFunctionRegistry.ts` (11 categories: String, Math, DateTime, Collection, DataTable, Conversion, Inspection, Crypto, Network, System, Financial).
- **Backend:** `apps/api/expression_engine.py` implements regex-based `${variable}` replacement and a basic Python AST evaluator.
- **Gap:** Complex expressions (e.g. `DATATABLE_SELECT(...)` or `CRYPTO_HMAC(...)`) evaluated in the frontend expression builder may not evaluate with 100% fidelity on the backend execution engine.

### Gap 3: Canvas Composite Node Embedding & Container Auto-Fit
- **Current Reality:** Composite activities (`TRY_CATCH_SCOPE`, `RETRY_SCOPE`, `FLOW_FOR_EACH`) exist on the canvas. Auto-fit on drop, drill-in navigation, and containment bounds have been resolved for Try/Catch Scope, but generic nesting for arbitrary composite containers requires standardized container protocols.

### Gap 4: Trigger Daemons vs Event Gateway
- **Current Reality:** Webhooks are fully implemented via FastAPI and HMAC verification. However, queue consumers (RabbitMQ/SQS), Kafka stream listeners, and database CDC listeners exist only as database models and adapter classes without persistent worker processes.

## 3. Recommended Remediation Roadmap

1. **Phase 1: Activity Registry Deduplication & Schema Consolidation**
   - Merge `FS_*` into `FILE_*` and `FOLDER_*`.
   - Consolidate duplicate loop and trigger activities.
   - Standardize activity IDs to `<STUDIO>_<CATEGORY>_<ACTION>`.

2. **Phase 2: Adapter Implementation for High-Priority Simulated Activities**
   - Implement real `DataTable` operations using `pandas` / `polars`.
   - Implement real `Microsoft Office` operations using `openpyxl`, `python-docx`, and Graph API.
   - Implement real `System Shell` operations using governed subprocessing.

3. **Phase 3: Python Expression Engine Parity**
   - Port the 11 function categories from `UniversalFunctionRegistry.ts` to `apps/api/expression_engine.py`.

4. **Phase 4: Universal Composite Container Protocol**
   - Standardize the inner-scope parenting and bounding-box fit across all loop, scope, and sequence containers.
