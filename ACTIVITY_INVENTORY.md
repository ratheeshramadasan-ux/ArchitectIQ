# ArchitectIQ — Comprehensive Activity Inventory Report
> **Audit Status:** Complete Read-Only Verification  > **Total Registered Activities:** 429  > **Total Unique Categories across Studios:** 63  > **Fully Implemented Activities:** 19  > **Partially Implemented Activities (High-Fidelity Simulation / Stub / Agent):** 112  > **UI-Only / Palette Placeholder Activities:** 298  
## 1. Executive Summary & Verification Sources
This inventory document establishes the complete, ground-truth inventory of all activities across ArchitectIQ and the Universal Designer Framework. Every figure in this audit is directly verified against source code.
### Source Files Supporting Every Count
1. **Backend Flow Studio Registry:** `apps/api/activity_registry.py` (333 canonical Flow activities)
2. **Backend Process Capture Registry:** `apps/api/capture_activity_catalog.py` (61 Process Capture activities)
3. **Multi-Studio Registry:** `apps/api/multi_studio_catalog.py` (35 multi-studio activities across Agent, Document, Knowledge, App, Skills, and Test Studios)
4. **Unified Activity SDK & 6-Section Schema:** `apps/api/activity_sdk.py` (429 unified `EnhancedActivityContract` models)
5. **Backend Execution Engine:** `apps/api/execution_engine.py` (Deterministic step execution via `execute_graph_step`)
6. **Universal Designer Engine:** `apps/api/universal_designer.py` (Filesystem, Postman HTTP/SOAP adapters, component-level test execution)
7. **Shared Event Gateway:** `apps/api/event_gateway.py` (Webhook ingestion, HMAC verification, idempotency deduplication)
8. **Frontend Universal Activity Palette:** `apps/web-studio/src/components/designer-framework/UniversalPalette.tsx` (Dynamic studio-filtered palette)
9. **Frontend Activity Schema:** `apps/web-studio/src/components/designer-framework/UniversalActivitySchema.ts` (Universal TypeScript schema definitions)
10. **Frontend Function Library:** `apps/web-studio/src/components/designer-framework/UniversalFunctionRegistry.ts` (11 function categories, 2,732 lines)

## 2. Studio-Wise & Category-Wise Activity Distribution
| Studio | Category | Activity Count | Sample Activity IDs |
| :--- | :--- | :---: | :--- |
| **Agent Studio** | Agent Roles & Personas | 3 | `CRITIC_AGENT, SPECIALIST_AGENT, SUPERVISOR_AGENT` |
| **Agent Studio** | Guardrails & Safety | 1 | `AGENT_SAFETY_GUARDRAIL` |
| **Agent Studio** | Memory & State | 1 | `AGENT_CONVERSATION_MEMORY` |
| **Agent Studio** | Models & Prompts | 1 | `AGENT_PROMPT_TEMPLATE` |
| **Agent Studio** | Multi-Agent Topology | 2 | `COLLABORATION_EDGE, HUMAN_INTERRUPT` |
| **Agent Studio** | Tools & Integrations | 3 | `CODE_INTERPRETER_TOOL, KNOWLEDGE_RETRIEVAL_TOOL, MCP_TOOL_BINDING` |
| **App Studio** | Data Displays & Grids | 1 | `APP_DATA_GRID` |
| **App Studio** | Form Inputs & Controls | 1 | `APP_FORM_INPUT` |
| **App Studio** | Interactive Actions | 1 | `APP_TRIGGER_BUTTON` |
| **App Studio** | Layout & Containers | 1 | `APP_GRID_LAYOUT` |
| **Capture Studio** | Application & Window | 6 | `CAP_ATTACH_WINDOW, CAP_CLOSE_WINDOW, CAP_ENUM_WINDOWS...` |
| **Capture Studio** | Browser Capture | 8 | `CAP_BROWSER_ATTACH, CAP_BROWSER_SCRIPT, CAP_DOM_CLICK...` |
| **Capture Studio** | Capture Session | 6 | `CAP_PAUSE_RECORD, CAP_RESUME_RECORD, CAP_SELECT_APPS...` |
| **Capture Studio** | Mouse & Keyboard | 8 | `CAP_DOUBLE_CLICK, CAP_KEY_COMBINATION, CAP_MOUSE_CLICK...` |
| **Capture Studio** | Privacy & Governance | 6 | `CAP_AUDIT_EVENT, CAP_BLACKLIST_WINDOW, CAP_CONSENT_PROMPT...` |
| **Capture Studio** | Process Reconstruction | 7 | `CAP_AGGREGATE_LOOPS, CAP_DETECT_BRANCHES, CAP_DISCARD_NOISE...` |
| **Capture Studio** | Replay & Validation | 7 | `CAP_ASSERTION_PROBE, CAP_BREAKPOINT_PAUSE, CAP_FULL_REPLAY...` |
| **Capture Studio** | Screen & Evidence | 6 | `CAP_EVIDENCE_PACKAGE, CAP_FULL_SCREENSHOT, CAP_HIGHLIGHT_ELEMENT...` |
| **Capture Studio** | UI Element Discovery | 7 | `CAP_ACCESSIBILITY_TREE, CAP_DOM_SELECTOR, CAP_ELEMENT_SCREENSHOT...` |
| **Document Studio** | Classification & Routing | 1 | `DOC_CLASSIFIER` |
| **Document Studio** | Extraction Models | 3 | `FORM_KEY_VALUE, PII_REDACTOR, TABLE_EXTRACTOR` |
| **Document Studio** | Human-in-the-Loop Review | 1 | `DOC_HUMAN_REVIEW` |
| **Document Studio** | Ingestion & Preprocessing | 2 | `DOC_INGESTION, OCR_PREPROCESSOR` |
| **Document Studio** | Rules & Confidence Gate | 1 | `CONFIDENCE_THRESHOLD_GATE` |
| **Flow Studio** | AI & Agents | 11 | `AI_AGENT_EVALUATE, AI_AGENT_RUN, AI_CHAIN_OF_THOUGHT...` |
| **Flow Studio** | Async & Sync Orchestration | 15 | `ASYNC_AWAIT_TASK, ASYNC_CALLBACK_LISTEN, ASYNC_CANCEL_TOKEN...` |
| **Flow Studio** | Control Flow | 39 | `DATA_FOR_EACH_ROW, FLOW_BREAK_LOOP, FLOW_CHECKPOINT...` |
| **Flow Studio** | Cryptography & Security | 12 | `CRYPTO_AES_GCM_DECRYPT, CRYPTO_AES_GCM_ENCRYPT, CRYPTO_DETOKENIZE_DATA...` |
| **Flow Studio** | Data & Mapping | 15 | `DATA_AGGREGATE_LIST, DATA_CSV_CONVERT, DATA_ENCRYPT_DECRYPT...` |
| **Flow Studio** | DataTable Management | 11 | `DT_ADD_DATA_COLUMN, DT_ADD_DATA_ROW, DT_BUILD_DATATABLE...` |
| **Flow Studio** | Desktop & Browser | 14 | `UI_BROWSER_OPEN, UI_CAPTURE_SCREENSHOT, UI_CLICK_ELEMENT...` |
| **Flow Studio** | Development & Testing | 10 | `TEST_ASSERT_EQUALS, TEST_ASSERT_SCHEMA, TEST_BENCHMARK_TIMER...` |
| **Flow Studio** | Documents | 10 | `DOC_BARCODE_QR_DECODE, DOC_DOCUMENT_CLASSIFY, DOC_DOCUMENT_SPLIT_MERGE...` |
| **Flow Studio** | FTP & SFTP Transfer | 8 | `FTP_DOWNLOAD, FTP_UPLOAD, SFTP_CONNECT...` |
| **Flow Studio** | File Operations | 7 | `FILE_APPEND_TEXT, FILE_DELETE, FILE_EXISTS...` |
| **Flow Studio** | Folder Operations | 9 | `FOLDER_COPY, FOLDER_CREATE, FOLDER_DELETE...` |
| **Flow Studio** | Human Tasks | 9 | `HUMAN_APPROVAL, HUMAN_DATA_INPUT_FORM, HUMAN_DUAL_AUTHORIZATION...` |
| **Flow Studio** | IBM Terminal & Mainframe | 12 | `TERM_ATTACH_SESSION, TERM_CAPTURE_SCREEN, TERM_CLOSE_SESSION...` |
| **Flow Studio** | Integrations | 14 | `INT_GENERIC_MCP_TOOL, INT_GRAPHQL_QUERY, INT_HTTP_REQUEST...` |
| **Flow Studio** | JSON Data Processing | 10 | `JSON_COMPARE_DIFF, JSON_FLATTEN, JSON_MERGE_OBJECTS...` |
| **Flow Studio** | Keyboard & Mouse | 19 | `KM_BLOCK_INPUT, KM_CLEAR_TEXT, KM_CLICK...` |
| **Flow Studio** | Microsoft Office | 23 | `MSO_EXCEL_APPEND_RANGE, MSO_EXCEL_AUTOFIT_COLUMNS, MSO_EXCEL_GET_SET_CELL...` |
| **Flow Studio** | PDF & Documents | 13 | `PDF_ADD_WATERMARK, PDF_CONVERT_FORMAT, PDF_DIGITAL_SIGN...` |
| **Flow Studio** | Reliability & Security | 12 | `REL_AUDIT_LOG_ENTRY, REL_AUTH0_TOKEN_FETCH, REL_CIRCUIT_BREAKER...` |
| **Flow Studio** | Reusable Modules | 8 | `MOD_CALL_FLOW_MODULE, MOD_EXPORT_OUTPUT_PACKAGE, MOD_IMPORT_SHARED_SUBFLOW...` |
| **Flow Studio** | Screenshot & Screen Capture | 14 | `SCREEN_ANNOTATE_SCREENSHOT, SCREEN_ATTACH_SCREENSHOT, SCREEN_CAPTURE_ACTIVE_WINDOW...` |
| **Flow Studio** | Scripting & Code Assistance | 3 | `SCRIPT_JAVASCRIPT_EXECUTE, SCRIPT_POWERSHELL_EXECUTE, SCRIPT_VBSCRIPT_EXECUTE` |
| **Flow Studio** | Security & Identity | 1 | `GET_CREDENTIAL` |
| **Flow Studio** | System & Shell | 3 | `SYS_CMD_EXECUTE, SYS_PROCESS_KILL, SYS_SERVICE_CONTROL` |
| **Flow Studio** | Time & Waiting | 8 | `TIME_DEBOUNCE_WAIT, TIME_DELAY_TIMER, TIME_POLLING_WAIT...` |
| **Flow Studio** | Triggers & Events | 11 | `FLOW_START, TRG_BUSINESS_EVENT, TRG_CHILD_WORKFLOW_TRIGGER...` |
| **Flow Studio** | XML & SOAP Services | 12 | `JSON_TO_XML, XML_CANONICALIZE_C14N, XML_GET_ELEMENT_ATTR...` |
| **Knowledge Studio** | Chunking & Partitioning | 1 | `KNOW_SEMANTIC_CHUNKER` |
| **Knowledge Studio** | Connectors & Ingestion | 1 | `KNOW_CONNECTOR_INGEST` |
| **Knowledge Studio** | Embedding Models | 1 | `KNOW_EMBEDDINGS_GEN` |
| **Knowledge Studio** | Retrieval & Reranking | 2 | `KNOW_HYBRID_SEARCH, KNOW_RERANKER` |
| **Skills Studio** | Governed Skill Contracts | 1 | `SKILL_GOVERNED_CONTRACT` |
| **Skills Studio** | MCP Protocol Tools | 1 | `SKILL_MCP_CONNECTOR` |
| **Skills Studio** | Security & Governance | 1 | `SKILL_RBAC_POLICY` |
| **Test Studio** | Assertions & Evaluators | 1 | `TEST_ASSERTION_VERIFIER` |
| **Test Studio** | Fault Injection & Chaos | 1 | `TEST_CHAOS_INJECTOR` |
| **Test Studio** | Fixtures & Datasets | 1 | `TEST_GOLDEN_FIXTURE` |
| **Test Studio** | Mocks & Stubs | 1 | `TEST_MOCK_SERVICE` |

## 3. Implementation Status Summary

| Status Category | Count | Percentage | Definition & Runtime Behavior |
| :--- | :---: | :---: | :--- |
| **Fully Implemented** | 19 | 4.4% | Real runtime execution with OS disk I/O (`os.path`), actual HTTP/SOAP network calls, live expression evaluation, variable binding, branching, and loops. |
| **Partially Implemented** | 112 | 26.1% | High-fidelity simulated execution engine handlers (DataTables, Office, Scripts, SFTP, AI Agent mock dispatch, Windows Capture Agent stubs). |
| **UI-Only / Palette Placeholder** | 298 | 69.5% | Registered in activity palette with complete 6-section schema contracts, but execution returns mock/default output schema. |
| **Total** | **429** | **100%** | **Complete ArchitectIQ System Inventory** |

## 4. Complete Activity Registry Table (All 429 Activities)

| Activity ID | Name | Studio | Category | Props | Inputs | Outputs | Status |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `AGENT_CONVERSATION_MEMORY` | Conversation Memory Store | Agent | Memory & State | 2 | 0 | 1 | `UI_ONLY` |
| `AGENT_PROMPT_TEMPLATE` | Prompt Template Formatter | Agent | Models & Prompts | 2 | 1 | 1 | `UI_ONLY` |
| `AGENT_SAFETY_GUARDRAIL` | Content Safety Guardrail | Agent | Guardrails & Safety | 3 | 1 | 2 | `UI_ONLY` |
| `AI_AGENT_EVALUATE` | Evaluate Agent Output | Flow | AI & Agents | 1 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `AI_AGENT_RUN` | Invoke AI Agent | Flow | AI & Agents | 4 | 2 | 3 | `PARTIALLY_IMPLEMENTED` |
| `AI_CHAIN_OF_THOUGHT` | Chain-of-Thought Reasoning | Flow | AI & Agents | 1 | 1 | 2 | `UI_ONLY` |
| `AI_CLASSIFY_TEXT` | Zero-Shot Text Classifier | Flow | AI & Agents | 1 | 1 | 2 | `UI_ONLY` |
| `AI_EMBEDDING_GENERATE` | Generate Embeddings | Flow | AI & Agents | 1 | 1 | 2 | `UI_ONLY` |
| `AI_EXTRACT_ENTITIES` | Named Entity Extraction (NER) | Flow | AI & Agents | 1 | 1 | 1 | `UI_ONLY` |
| `AI_GUARDRAIL_CHECK` | AI Guardrail & Moderation | Flow | AI & Agents | 1 | 1 | 3 | `UI_ONLY` |
| `AI_LLM_PROMPT` | LLM Single Prompt | Flow | AI & Agents | 2 | 2 | 2 | `UI_ONLY` |
| `AI_RAG_RETRIEVE` | RAG Knowledge Retrieval | Flow | AI & Agents | 3 | 1 | 2 | `UI_ONLY` |
| `AI_SEMANTIC_CACHE` | Semantic Response Cache | Flow | AI & Agents | 1 | 1 | 2 | `UI_ONLY` |
| `AI_TOOL_CALLING_AGENT` | Tool-Calling ReAct Loop | Flow | AI & Agents | 2 | 1 | 2 | `UI_ONLY` |
| `APP_DATA_GRID` | Data Grid Table | App | Data Displays & Grids | 2 | 0 | 1 | `UI_ONLY` |
| `APP_FORM_INPUT` | Form Input Field | App | Form Inputs & Controls | 3 | 0 | 1 | `UI_ONLY` |
| `APP_GRID_LAYOUT` | Responsive Grid Container | App | Layout & Containers | 2 | 0 | 0 | `UI_ONLY` |
| `APP_TRIGGER_BUTTON` | Workflow Action Button | App | Interactive Actions | 3 | 0 | 1 | `UI_ONLY` |
| `ASYNC_AWAIT_TASK` | Await Task / Flow Result | Flow | Async & Sync Orchestration | 2 | 1 | 2 | `UI_ONLY` |
| `ASYNC_CALLBACK_LISTEN` | Callback Listener | Flow | Async & Sync Orchestration | 2 | 0 | 2 | `UI_ONLY` |
| `ASYNC_CANCEL_TOKEN` | Cancellation Token Trigger | Flow | Async & Sync Orchestration | 2 | 1 | 1 | `UI_ONLY` |
| `ASYNC_EVENT_WAIT` | Event Wait / Signal | Flow | Async & Sync Orchestration | 3 | 2 | 1 | `UI_ONLY` |
| `ASYNC_FAN_IN_AGGREGATOR` | Fan-In Sync Aggregator | Flow | Async & Sync Orchestration | 1 | 1 | 1 | `UI_ONLY` |
| `ASYNC_FAN_OUT_SPLIT` | Fan-Out Parallel Split | Flow | Async & Sync Orchestration | 1 | 0 | 1 | `UI_ONLY` |
| `ASYNC_INVOKE_FLOW` | Async Invoke Flow | Flow | Async & Sync Orchestration | 3 | 2 | 2 | `UI_ONLY` |
| `ASYNC_MUTEX_LOCK` | Mutex Lock | Flow | Async & Sync Orchestration | 2 | 1 | 2 | `UI_ONLY` |
| `ASYNC_MUTEX_UNLOCK` | Mutex Unlock | Flow | Async & Sync Orchestration | 2 | 2 | 1 | `UI_ONLY` |
| `ASYNC_PARALLEL_FOR_EACH` | Parallel For Each | Flow | Async & Sync Orchestration | 3 | 1 | 1 | `UI_ONLY` |
| `ASYNC_SEMAPHORE_ACQUIRE` | Semaphore Acquire | Flow | Async & Sync Orchestration | 3 | 1 | 1 | `UI_ONLY` |
| `ASYNC_SEMAPHORE_RELEASE` | Semaphore Release | Flow | Async & Sync Orchestration | 1 | 1 | 1 | `UI_ONLY` |
| `ASYNC_TIMEOUT_GATE` | Timeout Gate | Flow | Async & Sync Orchestration | 2 | 0 | 1 | `UI_ONLY` |
| `ASYNC_WAIT_ALL_BARRIER` | Wait All (Join Barrier) | Flow | Async & Sync Orchestration | 2 | 1 | 2 | `UI_ONLY` |
| `ASYNC_WAIT_ANY_FIRST` | Wait Any (First Completed) | Flow | Async & Sync Orchestration | 2 | 1 | 2 | `UI_ONLY` |
| `CAP_ACCESSIBILITY_TREE` | Accessibility Tree | Capture | UI Element Discovery | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_AGGREGATE_LOOPS` | Aggregate Loops | Capture | Process Reconstruction | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_ASSERTION_PROBE` | Assertion Probe | Capture | Replay & Validation | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_ATTACH_WINDOW` | Attach Window | Capture | Application & Window | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_AUDIT_EVENT` | Audit Event | Capture | Privacy & Governance | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_BLACKLIST_WINDOW` | Blacklist Window | Capture | Privacy & Governance | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_BREAKPOINT_PAUSE` | Breakpoint Pause | Capture | Replay & Validation | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_BROWSER_ATTACH` | Attach Browser | Capture | Browser Capture | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_BROWSER_SCRIPT` | Browser Script | Capture | Browser Capture | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_CLOSE_WINDOW` | Close Window | Capture | Application & Window | 2 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_CONSENT_PROMPT` | Consent Prompt | Capture | Privacy & Governance | 2 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_DETECT_BRANCHES` | Detect Branches | Capture | Process Reconstruction | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_DISCARD_NOISE` | Discard Noise | Capture | Process Reconstruction | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_DOM_CLICK` | DOM Click | Capture | Browser Capture | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_DOM_FILL` | DOM Fill | Capture | Browser Capture | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_DOM_SELECTOR` | DOM Selector | Capture | UI Element Discovery | 4 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_DOUBLE_CLICK` | Double Click | Capture | Mouse & Keyboard | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_ELEMENT_SCREENSHOT` | Element Screenshot | Capture | UI Element Discovery | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_ENUM_WINDOWS` | Enumerate Windows | Capture | Application & Window | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_EVIDENCE_PACKAGE` | Evidence Package | Capture | Screen & Evidence | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_EXPORT_FLOW` | Export Flow | Capture | Process Reconstruction | 2 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_FALLBACK_SELECTOR` | Fallback Selector | Capture | UI Element Discovery | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_FOCUS_WINDOW` | Focus Window | Capture | Application & Window | 2 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_FRAME_SWITCH` | Frame Switch | Capture | Browser Capture | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_FULL_REPLAY` | Full Replay | Capture | Replay & Validation | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_FULL_SCREENSHOT` | Full Screenshot | Capture | Screen & Evidence | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_HIGHLIGHT_ELEMENT` | Highlight Element | Capture | Screen & Evidence | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_INSPECT_ELEMENT` | Inspect UI Element | Capture | UI Element Discovery | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_KEY_COMBINATION` | Key Combination | Capture | Mouse & Keyboard | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_LAUNCH_APP` | Launch Application | Capture | Application & Window | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_MASK_CREDIT_CARD` | Mask Credit Card | Capture | Privacy & Governance | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_MERGE_DUPLICATES` | Merge Duplicates | Capture | Process Reconstruction | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_MOUSE_CLICK` | Mouse Click | Capture | Mouse & Keyboard | 7 | 1 | 3 | `PARTIALLY_IMPLEMENTED` |
| `CAP_MOUSE_DRAG` | Mouse Drag | Capture | Mouse & Keyboard | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_MOUSE_MOVE` | Mouse Move | Capture | Mouse & Keyboard | 4 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_NAVIGATE_URL` | Navigate URL | Capture | Browser Capture | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_OCR_SCREEN` | OCR Screen | Capture | Screen & Evidence | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_PAUSE_RECORD` | Pause Recording | Capture | Capture Session | 2 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_PII_BLUR_REGION` | PII Blur Region | Capture | Privacy & Governance | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_REDACT_PASSWORD` | Redact Password | Capture | Privacy & Governance | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_REGION_SCREENSHOT` | Region Screenshot | Capture | Screen & Evidence | 4 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_RESUME_RECORD` | Resume Recording | Capture | Capture Session | 1 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_RIGHT_CLICK` | Right Click | Capture | Mouse & Keyboard | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_SCRAPE_TABLE` | Scrape Table | Capture | Browser Capture | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_SELECTOR_HEALTH` | Selector Health | Capture | Replay & Validation | 2 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_SELECT_APPS` | Select Applications | Capture | Capture Session | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_SEND_HOTKEY` | Send Hotkey | Capture | Mouse & Keyboard | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_SESSION_SETTINGS` | Session Settings | Capture | Capture Session | 3 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_SPEED_THROTTLE` | Speed Throttle | Capture | Replay & Validation | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_START_RECORD` | Start Recording | Capture | Capture Session | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_STEP_REPLAY` | Step Replay | Capture | Replay & Validation | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_STOP_RECORD` | Stop Recording | Capture | Capture Session | 2 | 1 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_SYNTHESIZE_SEQUENCE` | Synthesize Sequence | Capture | Process Reconstruction | 2 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_TAG_CONFIDENCE` | Tag Confidence | Capture | Process Reconstruction | 2 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_TYPE_TEXT` | Type Text | Capture | Mouse & Keyboard | 4 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_UIA_SELECTOR` | Windows UIA Selector | Capture | UI Element Discovery | 4 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CAP_VALIDATE_SELECTOR` | Selector Validation | Capture | UI Element Discovery | 3 | 0 | 3 | `PARTIALLY_IMPLEMENTED` |
| `CAP_VIDEO_CLIP` | Video Clip | Capture | Screen & Evidence | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_VISUAL_DIFF` | Visual Diff | Capture | Replay & Validation | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_WAIT_ELEMENT` | Wait Element | Capture | Browser Capture | 3 | 0 | 2 | `PARTIALLY_IMPLEMENTED` |
| `CAP_WINDOW_STATE` | Window State | Capture | Application & Window | 2 | 0 | 1 | `PARTIALLY_IMPLEMENTED` |
| `CODE_INTERPRETER_TOOL` | Sandboxed Python Tool | Agent | Tools & Integrations | 2 | 1 | 2 | `UI_ONLY` |
| `COLLABORATION_EDGE` | Delegation Route | Agent | Multi-Agent Topology | 3 | 0 | 1 | `UI_ONLY` |
| `CONFIDENCE_THRESHOLD_GATE` | Confidence Threshold Gate | Document | Rules & Confidence Gate | 2 | 1 | 2 | `UI_ONLY` |
| `CRITIC_AGENT` | Critic & Validator Agent | Agent | Agent Roles & Personas | 3 | 1 | 2 | `UI_ONLY` |
| `CRYPTO_AES_GCM_DECRYPT` | AES-GCM Decrypt | Flow | Cryptography & Security | 4 | 3 | 2 | `UI_ONLY` |
| `CRYPTO_AES_GCM_ENCRYPT` | AES-GCM Encrypt | Flow | Cryptography & Security | 3 | 2 | 3 | `UI_ONLY` |
| `CRYPTO_DETOKENIZE_DATA` | Detokenize Data | Flow | Cryptography & Security | 2 | 1 | 1 | `UI_ONLY` |
| `CRYPTO_DIGITAL_SIGN` | Digital Signature Sign | Flow | Cryptography & Security | 3 | 2 | 1 | `UI_ONLY` |
| `CRYPTO_DIGITAL_VERIFY` | Digital Signature Verify | Flow | Cryptography & Security | 3 | 3 | 1 | `UI_ONLY` |
| `CRYPTO_FORMAT_PRESERVING_ENC` | Format Preserving Encryption (FPE) | Flow | Cryptography & Security | 3 | 2 | 1 | `UI_ONLY` |
| `CRYPTO_GENERATE_KEYPAIR` | RSA / EC Key Pair Generation | Flow | Cryptography & Security | 2 | 0 | 2 | `UI_ONLY` |
| `CRYPTO_HASH_DATA` | Hash Data | Flow | Cryptography & Security | 2 | 1 | 2 | `UI_ONLY` |
| `CRYPTO_HMAC_GENERATE` | HMAC Generation & Verify | Flow | Cryptography & Security | 3 | 2 | 2 | `UI_ONLY` |
| `CRYPTO_KMS_VAULT_OP` | KMS / Vault Key Operation | Flow | Cryptography & Security | 3 | 2 | 2 | `UI_ONLY` |
| `CRYPTO_MASK_SENSITIVE_DATA` | Mask Sensitive Data / PII | Flow | Cryptography & Security | 2 | 1 | 1 | `UI_ONLY` |
| `CRYPTO_TOKENIZE_DATA` | Tokenize Data | Flow | Cryptography & Security | 2 | 1 | 1 | `UI_ONLY` |
| `DATA_AGGREGATE_LIST` | Aggregate List | Flow | Data & Mapping | 2 | 1 | 1 | `UI_ONLY` |
| `DATA_CSV_CONVERT` | CSV Parse / Export | Flow | Data & Mapping | 2 | 1 | 2 | `UI_ONLY` |
| `DATA_ENCRYPT_DECRYPT` | Encrypt / Decrypt Payload | Flow | Data & Mapping | 2 | 1 | 2 | `UI_ONLY` |
| `DATA_FILTER_ARRAY` | Filter Array | Flow | Data & Mapping | 1 | 1 | 2 | `UI_ONLY` |
| `DATA_FOR_EACH_ROW` | For Each Row in DataTable | Flow | Control Flow | 15 | 1 | 3 | `FULLY_IMPLEMENTED` |
| `DATA_JSON_PARSE` | JSON Parse | Flow | Data & Mapping | 1 | 1 | 1 | `UI_ONLY` |
| `DATA_JSON_STRINGIFY` | JSON Stringify | Flow | Data & Mapping | 1 | 1 | 1 | `UI_ONLY` |
| `DATA_MAP_OBJECT` | Map Object Schema | Flow | Data & Mapping | 1 | 1 | 1 | `UI_ONLY` |
| `DATA_MATH_EXPRESSION` | Math Expression Evaluator | Flow | Data & Mapping | 2 | 0 | 1 | `UI_ONLY` |
| `DATA_MERGE_OBJECTS` | Merge Objects (Deep) | Flow | Data & Mapping | 1 | 2 | 1 | `UI_ONLY` |
| `DATA_REGEX_EXTRACT` | Regex Extract | Flow | Data & Mapping | 2 | 1 | 2 | `UI_ONLY` |
| `DATA_SECRET_GET` | Retrieve Secret | Flow | Data & Mapping | 2 | 0 | 1 | `UI_ONLY` |
| `DATA_SET_VARIABLE` | Set Variable | Flow | Data & Mapping | 2 | 1 | 1 | `FULLY_IMPLEMENTED` |
| `DATA_STRING_TEMPLATE` | String Template Interpolate | Flow | Data & Mapping | 1 | 0 | 1 | `UI_ONLY` |
| `DATA_TRANSFORM_DATA` | Transform Data | Flow | Data & Mapping | 1 | 1 | 1 | `UI_ONLY` |
| `DATA_XML_TRANSFORM` | XML to JSON / XPath | Flow | Data & Mapping | 1 | 1 | 2 | `UI_ONLY` |
| `DOC_BARCODE_QR_DECODE` | Barcode & QR Code Decode | Flow | Documents | 0 | 1 | 2 | `UI_ONLY` |
| `DOC_CLASSIFIER` | Document Type Classifier | Document | Classification & Routing | 2 | 1 | 2 | `UI_ONLY` |
| `DOC_DOCUMENT_CLASSIFY` | Document Classifier | Flow | Documents | 1 | 1 | 2 | `UI_ONLY` |
| `DOC_DOCUMENT_SPLIT_MERGE` | Split / Merge PDF | Flow | Documents | 1 | 1 | 1 | `UI_ONLY` |
| `DOC_EXCEL_READ_WRITE` | Excel Read / Write | Flow | Documents | 2 | 1 | 1 | `UI_ONLY` |
| `DOC_HUMAN_REVIEW` | Human Review Station | Document | Human-in-the-Loop Review | 2 | 1 | 2 | `UI_ONLY` |
| `DOC_IMAGE_PREPROCESS` | Image Preprocessing / Deskew | Flow | Documents | 0 | 1 | 1 | `UI_ONLY` |
| `DOC_INGESTION` | Multi-Format Ingestion | Document | Ingestion & Preprocessing | 3 | 1 | 2 | `UI_ONLY` |
| `DOC_OCR_EXTRACT` | OCR & Text Extraction | Flow | Documents | 1 | 1 | 2 | `UI_ONLY` |
| `DOC_PDF_FORM_EXTRACT` | PDF Form Field Extractor | Flow | Documents | 0 | 1 | 1 | `UI_ONLY` |
| `DOC_PII_MASK_DOC` | Mask PII in Document | Flow | Documents | 0 | 1 | 1 | `UI_ONLY` |
| `DOC_SCHEMA_VALIDATE` | Validate Document Schema | Flow | Documents | 1 | 1 | 2 | `UI_ONLY` |
| `DOC_TABLE_EXTRACT` | Extract Tables from PDF | Flow | Documents | 1 | 1 | 2 | `UI_ONLY` |
| `DT_ADD_DATA_COLUMN` | Add Data Column | Flow | DataTable Management | 3 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `DT_ADD_DATA_ROW` | Add Data Row | Flow | DataTable Management | 1 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `DT_BUILD_DATATABLE` | Build Data Table | Flow | DataTable Management | 3 | 2 | 3 | `PARTIALLY_IMPLEMENTED` |
| `DT_CLEAR_DATATABLE` | Clear Data Table | Flow | DataTable Management | 0 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `DT_FILTER_DATATABLE` | Filter Data Table | Flow | DataTable Management | 4 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `DT_FOR_EACH_ROW` | For Each Row in DataTable | Flow | DataTable Management | 3 | 1 | 3 | `PARTIALLY_IMPLEMENTED` |
| `DT_JOIN_DATATABLES` | Join Data Tables | Flow | DataTable Management | 3 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `DT_OUTPUT_DATATABLE` | Output Data Table as Text / CSV | Flow | DataTable Management | 2 | 1 | 2 | `PARTIALLY_IMPLEMENTED` |
| `DT_READ_RANGE` | Read Range to DataTable | Flow | DataTable Management | 4 | 3 | 2 | `PARTIALLY_IMPLEMENTED` |
| `DT_REMOVE_DATA_ROW` | Remove Data Row | Flow | DataTable Management | 1 | 1 | 2 | `PARTIALLY_IMPLEMENTED` |
| `DT_SORT_DATATABLE` | Sort Data Table | Flow | DataTable Management | 2 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `FILE_APPEND_TEXT` | Append to Text File | Flow | File Operations | 3 | 2 | 1 | `UI_ONLY` |
| `FILE_DELETE` | Delete File | Flow | File Operations | 2 | 1 | 1 | `FULLY_IMPLEMENTED` |
| `FILE_EXISTS` | File Exists | Flow | File Operations | 4 | 2 | 3 | `UI_ONLY` |
| `FILE_READ_TEXT` | Read Text File | Flow | File Operations | 3 | 1 | 3 | `FULLY_IMPLEMENTED` |
| `FILE_REPLACE_TEXT` | Replace Text in File | Flow | File Operations | 4 | 3 | 1 | `UI_ONLY` |
| `FILE_WAIT_EXISTS` | Wait for File | Flow | File Operations | 6 | 4 | 3 | `FULLY_IMPLEMENTED` |
| `FILE_WRITE_TEXT` | Write Text File | Flow | File Operations | 4 | 2 | 2 | `FULLY_IMPLEMENTED` |
| `FLOW_BREAK_LOOP` | Break | Flow | Control Flow | 0 | 0 | 0 | `UI_ONLY` |
| `FLOW_CHECKPOINT` | Checkpoint | Flow | Control Flow | 1 | 0 | 0 | `UI_ONLY` |
| `FLOW_COMPENSATION_SCOPE` | Compensation Scope | Flow | Control Flow | 2 | 1 | 1 | `UI_ONLY` |
| `FLOW_CONTINUE_LOOP` | Continue | Flow | Control Flow | 0 | 0 | 0 | `UI_ONLY` |
| `FLOW_DECISION` | Decision | Flow | Control Flow | 2 | 1 | 2 | `FULLY_IMPLEMENTED` |
| `FLOW_DECISION_TABLE` | Flow Decision Table | Flow | Control Flow | 3 | 1 | 1 | `UI_ONLY` |
| `FLOW_DO_WHILE` | Do While | Flow | Control Flow | 8 | 0 | 2 | `UI_ONLY` |
| `FLOW_END` | End | Flow | Control Flow | 2 | 1 | 0 | `FULLY_IMPLEMENTED` |
| `FLOW_EXIT_SCOPE` | Exit Scope | Flow | Control Flow | 1 | 0 | 0 | `UI_ONLY` |
| `FLOW_FOR_EACH` | For Each Collection | Flow | Control Flow | 10 | 1 | 3 | `FULLY_IMPLEMENTED` |
| `FLOW_FOR_EACH_KEY_VALUE` | For Each Key / Value | Flow | Control Flow | 7 | 1 | 2 | `UI_ONLY` |
| `FLOW_FOR_LOOP_NUMERIC` | For N = Start to End | Flow | Control Flow | 13 | 0 | 2 | `FULLY_IMPLEMENTED` |
| `FLOW_IF_ELSE` | If / Else | Flow | Control Flow | 3 | 1 | 1 | `UI_ONLY` |
| `FLOW_INVOKE_COMPONENT` | Invoke Reusable Component | Flow | Control Flow | 1 | 1 | 1 | `UI_ONLY` |
| `FLOW_INVOKE_METHOD` | Invoke Method | Flow | Control Flow | 1 | 2 | 1 | `UI_ONLY` |
| `FLOW_JOIN_SYNC` | Parallel Join | Flow | Control Flow | 4 | 1 | 1 | `UI_ONLY` |
| `FLOW_PARALLEL_FORK` | Parallel Fork | Flow | Control Flow | 2 | 0 | 2 | `UI_ONLY` |
| `FLOW_PARALLEL_FOR_EACH` | Parallel For Each | Flow | Control Flow | 4 | 1 | 1 | `UI_ONLY` |
| `FLOW_REPEAT_N` | Repeat N Times | Flow | Control Flow | 6 | 0 | 1 | `FULLY_IMPLEMENTED` |
| `FLOW_RESOURCE_LOCK_SCOPE` | Resource Lock Scope | Flow | Control Flow | 3 | 0 | 0 | `UI_ONLY` |
| `FLOW_RETHROW_FAULT` | Rethrow Fault | Flow | Control Flow | 0 | 0 | 0 | `UI_ONLY` |
| `FLOW_RETRY_BLOCK` | Retry Scope | Flow | Control Flow | 5 | 0 | 1 | `UI_ONLY` |
| `FLOW_RETURN` | Return | Flow | Control Flow | 1 | 1 | 0 | `UI_ONLY` |
| `FLOW_START` | Start | Flow | Triggers & Events | 2 | 0 | 3 | `FULLY_IMPLEMENTED` |
| `FLOW_STATE_MACHINE` | State Machine | Flow | Control Flow | 2 | 0 | 1 | `UI_ONLY` |
| `FLOW_SUBFLOW_CALL` | Invoke Flow | Flow | Control Flow | 4 | 1 | 1 | `UI_ONLY` |
| `FLOW_SUSPEND_EXECUTION` | Suspend Execution | Flow | Control Flow | 1 | 0 | 1 | `UI_ONLY` |
| `FLOW_SWITCH_CASE` | Switch / Case | Flow | Control Flow | 3 | 1 | 1 | `UI_ONLY` |
| `FLOW_TERMINATE` | Terminate Flow | Flow | Control Flow | 2 | 0 | 0 | `UI_ONLY` |
| `FLOW_THROW_ERROR` | Throw Fault | Flow | Control Flow | 3 | 1 | 0 | `UI_ONLY` |
| `FLOW_TIMEOUT_SCOPE` | Timeout Scope | Flow | Control Flow | 3 | 0 | 1 | `UI_ONLY` |
| `FLOW_TRANSACTION_SCOPE` | Transaction Scope | Flow | Control Flow | 2 | 0 | 0 | `UI_ONLY` |
| `FLOW_TRY_CATCH` | Try / Catch / Finally | Flow | Control Flow | 4 | 0 | 1 | `UI_ONLY` |
| `FLOW_WAIT_ALL` | Wait for All | Flow | Control Flow | 2 | 1 | 1 | `UI_ONLY` |
| `FLOW_WAIT_ANY` | Wait for Any | Flow | Control Flow | 1 | 1 | 1 | `UI_ONLY` |
| `FLOW_WHILE` | While | Flow | Control Flow | 8 | 0 | 2 | `UI_ONLY` |
| `FOLDER_COPY` | Copy Folder | Flow | Folder Operations | 3 | 2 | 2 | `UI_ONLY` |
| `FOLDER_CREATE` | Create Folder | Flow | Folder Operations | 2 | 1 | 2 | `FULLY_IMPLEMENTED` |
| `FOLDER_DELETE` | Delete Folder | Flow | Folder Operations | 2 | 1 | 1 | `FULLY_IMPLEMENTED` |
| `FOLDER_EXISTS` | Folder Exists | Flow | Folder Operations | 4 | 2 | 2 | `UI_ONLY` |
| `FOLDER_GET_FILES` | Get Files in Folder | Flow | Folder Operations | 3 | 1 | 2 | `UI_ONLY` |
| `FOLDER_GET_SPECIAL` | Get Special Folder | Flow | Folder Operations | 3 | 0 | 1 | `UI_ONLY` |
| `FOLDER_GET_SUBFOLDERS` | Get Subfolders | Flow | Folder Operations | 1 | 1 | 2 | `UI_ONLY` |
| `FOLDER_MOVE_RENAME` | Move / Rename Folder | Flow | Folder Operations | 3 | 2 | 1 | `UI_ONLY` |
| `FOLDER_WAIT_EXISTS` | Wait for Folder | Flow | Folder Operations | 6 | 4 | 3 | `FULLY_IMPLEMENTED` |
| `FORM_KEY_VALUE` | Form Key-Value Extractor | Document | Extraction Models | 2 | 1 | 2 | `UI_ONLY` |
| `FTP_DOWNLOAD` | FTP Download File | Flow | FTP & SFTP Transfer | 5 | 3 | 2 | `PARTIALLY_IMPLEMENTED` |
| `FTP_UPLOAD` | FTP Upload File | Flow | FTP & SFTP Transfer | 5 | 3 | 2 | `PARTIALLY_IMPLEMENTED` |
| `GET_CREDENTIAL` | Get Credential | Flow | Security & Identity | 8 | 2 | 2 | `UI_ONLY` |
| `GROUP_CONDITIONAL` | Conditional Group | Flow | Control Flow | 2 | 0 | 0 | `UI_ONLY` |
| `GROUP_PARALLEL` | Parallel Group | Flow | Control Flow | 4 | 0 | 1 | `UI_ONLY` |
| `GROUP_SEQUENTIAL` | Sequential Group | Flow | Control Flow | 3 | 0 | 0 | `UI_ONLY` |
| `HUMAN_APPROVAL` | Human Approval | Flow | Human Tasks | 3 | 1 | 3 | `PARTIALLY_IMPLEMENTED` |
| `HUMAN_DATA_INPUT_FORM` | Data Input Form | Flow | Human Tasks | 1 | 1 | 1 | `UI_ONLY` |
| `HUMAN_DUAL_AUTHORIZATION` | Dual Authorization (Four-Eyes) | Flow | Human Tasks | 0 | 1 | 2 | `UI_ONLY` |
| `HUMAN_ESCALATION_TIMER` | Escalation Reminder Timer | Flow | Human Tasks | 1 | 0 | 0 | `UI_ONLY` |
| `HUMAN_EXCEPTION_TRIAGE` | Triage Assignment | Flow | Human Tasks | 0 | 0 | 1 | `UI_ONLY` |
| `HUMAN_INTERRUPT` | Human-in-the-Loop Gate | Agent | Multi-Agent Topology | 2 | 1 | 2 | `UI_ONLY` |
| `HUMAN_REVIEW_TASK` | Exception Review | Flow | Human Tasks | 0 | 1 | 1 | `UI_ONLY` |
| `HUMAN_SIGNATURE_REQUEST` | Digital Signature Request | Flow | Human Tasks | 0 | 1 | 2 | `UI_ONLY` |
| `HUMAN_SURVEY_FORM` | Customer Survey / Confirmation | Flow | Human Tasks | 0 | 0 | 1 | `UI_ONLY` |
| `INT_GENERIC_MCP_TOOL` | Model Context Protocol (MCP) Tool | Flow | Integrations | 2 | 1 | 1 | `UI_ONLY` |
| `INT_GRAPHQL_QUERY` | GraphQL Query / Mutation | Flow | Integrations | 2 | 1 | 2 | `UI_ONLY` |
| `INT_HTTP_REQUEST` | HTTP / REST Request | Flow | Integrations | 17 | 3 | 11 | `FULLY_IMPLEMENTED` |
| `INT_KAFKA_PUBLISH` | Kafka Producer | Flow | Integrations | 2 | 1 | 2 | `UI_ONLY` |
| `INT_MESSAGE_QUEUE_SEND` | Message Queue Publish | Flow | Integrations | 2 | 1 | 1 | `UI_ONLY` |
| `INT_OPENAPI_INVOKE` | OpenAPI / Swagger Invocation | Flow | Integrations | 2 | 1 | 1 | `UI_ONLY` |
| `INT_S3_STORAGE_OP` | S3 Cloud Storage | Flow | Integrations | 3 | 1 | 2 | `UI_ONLY` |
| `INT_SEND_SLACK_MSG` | Send Slack Message | Flow | Integrations | 2 | 1 | 1 | `UI_ONLY` |
| `INT_SEND_TEAMS_MSG` | Send MS Teams Message | Flow | Integrations | 1 | 1 | 1 | `UI_ONLY` |
| `INT_SFTP_TRANSFER` | SFTP / FTP Transfer | Flow | Integrations | 2 | 0 | 2 | `UI_ONLY` |
| `INT_SMTP_SEND_EMAIL` | Send SMTP Email | Flow | Integrations | 2 | 3 | 1 | `UI_ONLY` |
| `INT_SOAP_REQUEST` | SOAP Request | Flow | Integrations | 12 | 2 | 10 | `FULLY_IMPLEMENTED` |
| `INT_SQL_EXECUTE` | SQL Non-Query (Insert/Update) | Flow | Integrations | 2 | 1 | 1 | `UI_ONLY` |
| `INT_SQL_QUERY` | SQL Query (Select) | Flow | Integrations | 2 | 1 | 2 | `UI_ONLY` |
| `JSON_COMPARE_DIFF` | Compare JSON | Flow | JSON Data Processing | 2 | 2 | 2 | `UI_ONLY` |
| `JSON_FLATTEN` | Flatten JSON | Flow | JSON Data Processing | 2 | 1 | 1 | `UI_ONLY` |
| `JSON_MERGE_OBJECTS` | Merge JSON | Flow | JSON Data Processing | 3 | 2 | 1 | `UI_ONLY` |
| `JSON_PARSE` | Parse JSON | Flow | JSON Data Processing | 2 | 1 | 1 | `UI_ONLY` |
| `JSON_PATCH_RFC6902` | JSON Patch (RFC 6902) | Flow | JSON Data Processing | 2 | 2 | 1 | `UI_ONLY` |
| `JSON_PATH_QUERY` | JSONPath Query | Flow | JSON Data Processing | 2 | 2 | 2 | `UI_ONLY` |
| `JSON_POINTER_QUERY` | JSON Pointer Query | Flow | JSON Data Processing | 2 | 2 | 1 | `UI_ONLY` |
| `JSON_SERIALIZE` | Serialize JSON | Flow | JSON Data Processing | 2 | 1 | 1 | `UI_ONLY` |
| `JSON_TO_XML` | JSON to XML Convert | Flow | XML & SOAP Services | 2 | 1 | 1 | `UI_ONLY` |
| `JSON_TRANSFORM` | Transform JSON | Flow | JSON Data Processing | 2 | 1 | 1 | `UI_ONLY` |
| `JSON_VALIDATE_SCHEMA` | Validate JSON Schema | Flow | JSON Data Processing | 2 | 2 | 2 | `UI_ONLY` |
| `KM_BLOCK_INPUT` | Block User Input | Flow | Keyboard & Mouse | 2 | 0 | 1 | `UI_ONLY` |
| `KM_CLEAR_TEXT` | Clear Text | Flow | Keyboard & Mouse | 1 | 1 | 1 | `UI_ONLY` |
| `KM_CLICK` | Click | Flow | Keyboard & Mouse | 7 | 3 | 2 | `UI_ONLY` |
| `KM_DOUBLE_CLICK` | Double Click | Flow | Keyboard & Mouse | 3 | 3 | 1 | `UI_ONLY` |
| `KM_DRAG_AND_DROP` | Drag and Drop | Flow | Keyboard & Mouse | 3 | 2 | 1 | `UI_ONLY` |
| `KM_GET_CURSOR_POS` | Get Cursor Position | Flow | Keyboard & Mouse | 1 | 0 | 3 | `UI_ONLY` |
| `KM_HOVER` | Hover / Mouse Move | Flow | Keyboard & Mouse | 2 | 3 | 2 | `UI_ONLY` |
| `KM_KEY_DOWN` | Press Key (Key Down) | Flow | Keyboard & Mouse | 1 | 1 | 1 | `UI_ONLY` |
| `KM_KEY_UP` | Release Key (Key Up) | Flow | Keyboard & Mouse | 1 | 1 | 1 | `UI_ONLY` |
| `KM_MOUSE_DOWN` | Mouse Down (Press Button) | Flow | Keyboard & Mouse | 1 | 1 | 1 | `UI_ONLY` |
| `KM_MOUSE_UP` | Mouse Up (Release Button) | Flow | Keyboard & Mouse | 1 | 0 | 1 | `UI_ONLY` |
| `KM_RIGHT_CLICK` | Right Click (Context Click) | Flow | Keyboard & Mouse | 3 | 3 | 1 | `UI_ONLY` |
| `KM_SCROLL` | Scroll Mouse Wheel | Flow | Keyboard & Mouse | 3 | 1 | 1 | `UI_ONLY` |
| `KM_SEND_HOTKEY` | Send Hotkey | Flow | Keyboard & Mouse | 5 | 2 | 1 | `UI_ONLY` |
| `KM_SEND_SPECIAL_KEYS` | Send Special Keys | Flow | Keyboard & Mouse | 2 | 0 | 1 | `UI_ONLY` |
| `KM_SET_CURSOR_POS` | Set Cursor Position | Flow | Keyboard & Mouse | 3 | 2 | 1 | `UI_ONLY` |
| `KM_TYPE_TEXT` | Type Text (Type Into) | Flow | Keyboard & Mouse | 5 | 2 | 2 | `UI_ONLY` |
| `KM_UNBLOCK_INPUT` | Unblock User Input | Flow | Keyboard & Mouse | 1 | 0 | 1 | `UI_ONLY` |
| `KM_WAIT_FOR_KEY` | Wait for Key Press | Flow | Keyboard & Mouse | 2 | 0 | 2 | `UI_ONLY` |
| `KNOWLEDGE_RETRIEVAL_TOOL` | RAG Knowledge Tool | Agent | Tools & Integrations | 3 | 1 | 1 | `UI_ONLY` |
| `KNOW_CONNECTOR_INGEST` | Enterprise Connector Ingest | Knowledge | Connectors & Ingestion | 2 | 0 | 1 | `UI_ONLY` |
| `KNOW_EMBEDDINGS_GEN` | Dense Vector Embeddings | Knowledge | Embedding Models | 2 | 1 | 1 | `UI_ONLY` |
| `KNOW_HYBRID_SEARCH` | Hybrid Vector Retrieval | Knowledge | Retrieval & Reranking | 3 | 1 | 1 | `UI_ONLY` |
| `KNOW_RERANKER` | Cross-Encoder Reranker | Knowledge | Retrieval & Reranking | 2 | 1 | 1 | `UI_ONLY` |
| `KNOW_SEMANTIC_CHUNKER` | Semantic Chunking Partition | Knowledge | Chunking & Partitioning | 2 | 1 | 1 | `UI_ONLY` |
| `MCP_TOOL_BINDING` | MCP Tool Binding | Agent | Tools & Integrations | 3 | 0 | 1 | `UI_ONLY` |
| `MESSAGE_BOX` | Message Box | Flow | Human Tasks | 6 | 2 | 1 | `FULLY_IMPLEMENTED` |
| `MOD_CALL_FLOW_MODULE` | Call Reusable Module | Flow | Reusable Modules | 1 | 1 | 1 | `UI_ONLY` |
| `MOD_EXPORT_OUTPUT_PACKAGE` | Export Output Package | Flow | Reusable Modules | 0 | 1 | 2 | `UI_ONLY` |
| `MOD_IMPORT_SHARED_SUBFLOW` | Import Shared Subflow Template | Flow | Reusable Modules | 0 | 0 | 0 | `UI_ONLY` |
| `MOD_INVOKE_SKILL` | Invoke Skills Studio Contract | Flow | Reusable Modules | 1 | 1 | 1 | `UI_ONLY` |
| `MOD_MODULE_HEALTH_CHECK` | Module Dependency Health Probe | Flow | Reusable Modules | 0 | 0 | 1 | `UI_ONLY` |
| `MOD_PARAM_CONTRACT_BIND` | Parameter Contract Binding | Flow | Reusable Modules | 0 | 0 | 0 | `UI_ONLY` |
| `MOD_REGISTER_MODULE_VERSION` | Register Module Version | Flow | Reusable Modules | 2 | 0 | 1 | `UI_ONLY` |
| `MOD_VERSION_FALLBACK_CHECK` | Version Compatibility Check | Flow | Reusable Modules | 0 | 0 | 1 | `UI_ONLY` |
| `MSO_EXCEL_APPEND_RANGE` | Excel Append Range | Flow | Microsoft Office | 2 | 3 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_EXCEL_AUTOFIT_COLUMNS` | Excel AutoFit & Format Range | Flow | Microsoft Office | 4 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_EXCEL_GET_SET_CELL` | Excel Get / Set Cell | Flow | Microsoft Office | 5 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_EXCEL_READ_RANGE` | Excel Read Range | Flow | Microsoft Office | 5 | 3 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_EXCEL_RUN_MACRO` | Excel Run Macro / VBA | Flow | Microsoft Office | 3 | 3 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_EXCEL_WRITE_RANGE` | Excel Write Range | Flow | Microsoft Office | 4 | 4 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_ONENOTE_APPEND_NOTE` | Append to OneNote Page | Flow | Microsoft Office | 2 | 2 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_ONENOTE_CREATE_PAGE` | Create OneNote Page | Flow | Microsoft Office | 4 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_ONENOTE_GET_PAGES` | Get OneNote Pages | Flow | Microsoft Office | 2 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_OUTLOOK_GET_MESSAGES` | Get Outlook Messages | Flow | Microsoft Office | 5 | 1 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_OUTLOOK_MOVE_MAIL` | Move Outlook Mail | Flow | Microsoft Office | 1 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_OUTLOOK_SAVE_ATTACHMENTS` | Save Mail Attachments | Flow | Microsoft Office | 3 | 1 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_OUTLOOK_SEND_MAIL` | Send Outlook Mail | Flow | Microsoft Office | 7 | 4 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_PPT_ADD_SLIDE` | Add Slide to Presentation | Flow | Microsoft Office | 4 | 3 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_PPT_EXPORT_PDF` | Export Presentation to PDF | Flow | Microsoft Office | 2 | 2 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_PPT_INSERT_IMAGE` | Insert Image to Slide | Flow | Microsoft Office | 3 | 2 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_PPT_OPEN_PRES` | Open Presentation | Flow | Microsoft Office | 1 | 1 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_PPT_REPLACE_TEXT` | Replace Text in Presentation | Flow | Microsoft Office | 4 | 3 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_PPT_RUN_SLIDESHOW` | Run Slide Show | Flow | Microsoft Office | 2 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_WORD_APPEND_TEXT` | Append Text to Word | Flow | Microsoft Office | 3 | 2 | 1 | `PARTIALLY_IMPLEMENTED` |
| `MSO_WORD_EXPORT_PDF` | Export Word to PDF | Flow | Microsoft Office | 2 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `MSO_WORD_READ_DOC` | Read Word Document | Flow | Microsoft Office | 2 | 1 | 3 | `PARTIALLY_IMPLEMENTED` |
| `MSO_WORD_REPLACE_TEXT` | Replace Text in Word | Flow | Microsoft Office | 4 | 3 | 1 | `PARTIALLY_IMPLEMENTED` |
| `OCR_PREPROCESSOR` | Advanced OCR Normalizer | Document | Ingestion & Preprocessing | 3 | 1 | 2 | `UI_ONLY` |
| `PDF_ADD_WATERMARK` | Watermark PDF | Flow | PDF & Documents | 4 | 1 | 1 | `UI_ONLY` |
| `PDF_CONVERT_FORMAT` | Convert PDF | Flow | PDF & Documents | 3 | 1 | 1 | `UI_ONLY` |
| `PDF_DIGITAL_SIGN` | Sign PDF | Flow | PDF & Documents | 4 | 2 | 2 | `UI_ONLY` |
| `PDF_EXTRACT_METADATA` | Extract PDF Metadata | Flow | PDF & Documents | 1 | 1 | 3 | `UI_ONLY` |
| `PDF_EXTRACT_TABLES` | Extract PDF Tables | Flow | PDF & Documents | 3 | 1 | 2 | `UI_ONLY` |
| `PDF_EXTRACT_TEXT` | Extract PDF Text | Flow | PDF & Documents | 3 | 1 | 2 | `UI_ONLY` |
| `PDF_FILL_FORM_FIELDS` | Fill PDF Form Fields | Flow | PDF & Documents | 3 | 2 | 1 | `UI_ONLY` |
| `PDF_MERGE` | Merge PDF | Flow | PDF & Documents | 3 | 2 | 2 | `UI_ONLY` |
| `PDF_OCR_SCAN` | OCR Scanned PDF | Flow | PDF & Documents | 3 | 1 | 3 | `UI_ONLY` |
| `PDF_PROTECT_ENCRYPT` | Protect PDF | Flow | PDF & Documents | 5 | 2 | 1 | `UI_ONLY` |
| `PDF_READ_DOCUMENT` | Read PDF | Flow | PDF & Documents | 3 | 1 | 3 | `UI_ONLY` |
| `PDF_ROTATE_PAGES` | Rotate PDF Pages | Flow | PDF & Documents | 3 | 1 | 1 | `UI_ONLY` |
| `PDF_SPLIT` | Split PDF | Flow | PDF & Documents | 3 | 2 | 1 | `UI_ONLY` |
| `PII_REDACTOR` | PII / HIPAA Redaction Mask | Document | Extraction Models | 2 | 1 | 2 | `UI_ONLY` |
| `REL_AUDIT_LOG_ENTRY` | Write Audit Trail Event | Flow | Reliability & Security | 1 | 1 | 1 | `UI_ONLY` |
| `REL_AUTH0_TOKEN_FETCH` | OAuth2 / Auth0 Token Fetch | Flow | Reliability & Security | 0 | 0 | 2 | `UI_ONLY` |
| `REL_CIRCUIT_BREAKER` | Circuit Breaker Guard | Flow | Reliability & Security | 2 | 0 | 1 | `UI_ONLY` |
| `REL_DATA_MASK_PII` | Mask Sensitive PII | Flow | Reliability & Security | 0 | 1 | 1 | `UI_ONLY` |
| `REL_ENCRYPTION_VAULT` | Vault Secret Storage | Flow | Reliability & Security | 0 | 1 | 0 | `UI_ONLY` |
| `REL_HEALTH_PROBE` | Health Check Probe | Flow | Reliability & Security | 0 | 0 | 2 | `UI_ONLY` |
| `REL_IDEMPOTENCY_LOCK` | Idempotency Key Lock | Flow | Reliability & Security | 2 | 0 | 1 | `UI_ONLY` |
| `REL_IP_ALLOWLIST_CHECK` | IP / Subnet CIDR Allowlist | Flow | Reliability & Security | 0 | 1 | 1 | `UI_ONLY` |
| `REL_JWT_VERIFY` | JWT Signature & Claim Verify | Flow | Reliability & Security | 0 | 1 | 2 | `UI_ONLY` |
| `REL_RATE_LIMIT_CHECK` | Rate Limit Check | Flow | Reliability & Security | 1 | 0 | 1 | `UI_ONLY` |
| `REL_ROLE_PERMISSION_CHECK` | RBAC Permission Gate | Flow | Reliability & Security | 1 | 0 | 1 | `UI_ONLY` |
| `REL_TOKEN_BUCKET` | Token Bucket Throttle | Flow | Reliability & Security | 0 | 0 | 0 | `UI_ONLY` |
| `SCREEN_ANNOTATE_SCREENSHOT` | Annotate Screenshot | Flow | Screenshot & Screen Capture | 4 | 1 | 4 | `UI_ONLY` |
| `SCREEN_ATTACH_SCREENSHOT` | Attach Screenshot | Flow | Screenshot & Screen Capture | 4 | 1 | 4 | `UI_ONLY` |
| `SCREEN_CAPTURE_ACTIVE_WINDOW` | Capture Active Window | Flow | Screenshot & Screen Capture | 5 | 0 | 6 | `UI_ONLY` |
| `SCREEN_CAPTURE_APP_WINDOW` | Capture Application Window | Flow | Screenshot & Screen Capture | 6 | 1 | 5 | `UI_ONLY` |
| `SCREEN_CAPTURE_BROWSER_PAGE` | Capture Browser Page | Flow | Screenshot & Screen Capture | 4 | 1 | 5 | `UI_ONLY` |
| `SCREEN_CAPTURE_FULL` | Capture Full Screen | Flow | Screenshot & Screen Capture | 8 | 1 | 6 | `UI_ONLY` |
| `SCREEN_CAPTURE_FULL_WEB_PAGE` | Capture Full Web Page | Flow | Screenshot & Screen Capture | 5 | 1 | 5 | `UI_ONLY` |
| `SCREEN_CAPTURE_ON_ERROR` | Capture on Error | Flow | Screenshot & Screen Capture | 6 | 0 | 4 | `UI_ONLY` |
| `SCREEN_CAPTURE_REGION` | Capture Region | Flow | Screenshot & Screen Capture | 6 | 1 | 4 | `UI_ONLY` |
| `SCREEN_CAPTURE_TERMINAL` | Capture Terminal Screen | Flow | Screenshot & Screen Capture | 5 | 1 | 5 | `UI_ONLY` |
| `SCREEN_CAPTURE_UI_ELEMENT` | Capture UI Element | Flow | Screenshot & Screen Capture | 4 | 1 | 5 | `UI_ONLY` |
| `SCREEN_COMPARE_SCREENSHOTS` | Compare Screenshots | Flow | Screenshot & Screen Capture | 6 | 2 | 6 | `UI_ONLY` |
| `SCREEN_SAVE_SCREENSHOT` | Save Screenshot | Flow | Screenshot & Screen Capture | 10 | 1 | 7 | `UI_ONLY` |
| `SCREEN_TO_VARIABLE` | Screenshot to Variable | Flow | Screenshot & Screen Capture | 3 | 1 | 4 | `UI_ONLY` |
| `SCRIPT_JAVASCRIPT_EXECUTE` | Invoke JavaScript Function | Flow | Scripting & Code Assistance | 4 | 2 | 3 | `PARTIALLY_IMPLEMENTED` |
| `SCRIPT_POWERSHELL_EXECUTE` | Invoke PowerShell Script | Flow | Scripting & Code Assistance | 2 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `SCRIPT_VBSCRIPT_EXECUTE` | Invoke VBScript Function | Flow | Scripting & Code Assistance | 6 | 2 | 5 | `PARTIALLY_IMPLEMENTED` |
| `SFTP_CONNECT` | SFTP Connect Session | Flow | FTP & SFTP Transfer | 6 | 4 | 2 | `PARTIALLY_IMPLEMENTED` |
| `SFTP_DELETE_FILE` | SFTP Delete Remote File | Flow | FTP & SFTP Transfer | 1 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `SFTP_DISCONNECT` | SFTP Disconnect Session | Flow | FTP & SFTP Transfer | 0 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `SFTP_DOWNLOAD` | SFTP Download File | Flow | FTP & SFTP Transfer | 3 | 2 | 2 | `PARTIALLY_IMPLEMENTED` |
| `SFTP_LIST_DIRECTORY` | SFTP List Directory | Flow | FTP & SFTP Transfer | 2 | 1 | 2 | `PARTIALLY_IMPLEMENTED` |
| `SFTP_UPLOAD` | SFTP Upload File | Flow | FTP & SFTP Transfer | 3 | 2 | 3 | `PARTIALLY_IMPLEMENTED` |
| `SKILL_GOVERNED_CONTRACT` | Governed Skill Contract | Skills | Governed Skill Contracts | 3 | 1 | 1 | `UI_ONLY` |
| `SKILL_MCP_CONNECTOR` | MCP Server Connector | Skills | MCP Protocol Tools | 2 | 0 | 1 | `UI_ONLY` |
| `SKILL_RBAC_POLICY` | RBAC Security Gate | Skills | Security & Governance | 2 | 0 | 1 | `UI_ONLY` |
| `SPECIALIST_AGENT` | Specialist Worker Agent | Agent | Agent Roles & Personas | 4 | 1 | 2 | `UI_ONLY` |
| `SUPERVISOR_AGENT` | Supervisor Router Agent | Agent | Agent Roles & Personas | 5 | 1 | 2 | `UI_ONLY` |
| `SYS_CMD_EXECUTE` | Execute CMD / Shell Command | Flow | System & Shell | 5 | 2 | 4 | `PARTIALLY_IMPLEMENTED` |
| `SYS_PROCESS_KILL` | Kill System Process | Flow | System & Shell | 2 | 1 | 1 | `PARTIALLY_IMPLEMENTED` |
| `SYS_SERVICE_CONTROL` | Start / Control Windows Service | Flow | System & Shell | 4 | 2 | 3 | `PARTIALLY_IMPLEMENTED` |
| `TABLE_EXTRACTOR` | Table & Line-Item Parser | Document | Extraction Models | 2 | 1 | 2 | `UI_ONLY` |
| `TERM_ATTACH_SESSION` | Attach to Session | Flow | IBM Terminal & Mainframe | 2 | 1 | 1 | `UI_ONLY` |
| `TERM_CAPTURE_SCREEN` | Capture Terminal Screen | Flow | IBM Terminal & Mainframe | 2 | 1 | 2 | `UI_ONLY` |
| `TERM_CLOSE_SESSION` | Close Terminal Session | Flow | IBM Terminal & Mainframe | 1 | 1 | 1 | `UI_ONLY` |
| `TERM_EXEC_TRANSACTION` | Execute Terminal Transaction | Flow | IBM Terminal & Mainframe | 3 | 2 | 2 | `UI_ONLY` |
| `TERM_GET_CURSOR_POS` | Get Cursor Position | Flow | IBM Terminal & Mainframe | 1 | 1 | 2 | `UI_ONLY` |
| `TERM_OPEN_SESSION` | Open Terminal Session | Flow | IBM Terminal & Mainframe | 5 | 1 | 2 | `UI_ONLY` |
| `TERM_READ_COORDINATES` | Read Field by Coordinates | Flow | IBM Terminal & Mainframe | 4 | 1 | 1 | `UI_ONLY` |
| `TERM_READ_SCREEN` | Read Screen | Flow | IBM Terminal & Mainframe | 2 | 1 | 3 | `UI_ONLY` |
| `TERM_SEND_PF_KEY` | Send PF Key | Flow | IBM Terminal & Mainframe | 3 | 2 | 1 | `UI_ONLY` |
| `TERM_SET_FIELD` | Set Field | Flow | IBM Terminal & Mainframe | 5 | 2 | 1 | `UI_ONLY` |
| `TERM_WAIT_SCREEN` | Wait for Screen | Flow | IBM Terminal & Mainframe | 4 | 2 | 2 | `UI_ONLY` |
| `TERM_WRITE_TEXT_AT_CURSOR` | Write Text at Cursor | Flow | IBM Terminal & Mainframe | 2 | 2 | 1 | `UI_ONLY` |
| `TEST_ASSERTION_VERIFIER` | Schema & Value Assertion | Test | Assertions & Evaluators | 2 | 1 | 1 | `UI_ONLY` |
| `TEST_ASSERT_EQUALS` | Assert Equals | Flow | Development & Testing | 1 | 2 | 1 | `UI_ONLY` |
| `TEST_ASSERT_SCHEMA` | Assert JSON Schema | Flow | Development & Testing | 0 | 1 | 1 | `UI_ONLY` |
| `TEST_BENCHMARK_TIMER` | Benchmark Execution Timer | Flow | Development & Testing | 0 | 0 | 1 | `UI_ONLY` |
| `TEST_CHAOS_FAULT_INJECT` | Chaos Fault Injection | Flow | Development & Testing | 2 | 0 | 0 | `UI_ONLY` |
| `TEST_CHAOS_INJECTOR` | Fault & Latency Injector | Test | Fault Injection & Chaos | 2 | 0 | 1 | `UI_ONLY` |
| `TEST_CONSOLE_LOG` | Log Message to Console | Flow | Development & Testing | 2 | 1 | 0 | `UI_ONLY` |
| `TEST_FIXTURE_LOAD` | Load Test Dataset | Flow | Development & Testing | 0 | 0 | 1 | `UI_ONLY` |
| `TEST_GOLDEN_FIXTURE` | Golden Dataset Fixture | Test | Fixtures & Datasets | 2 | 0 | 1 | `UI_ONLY` |
| `TEST_INSPECT_MEMORY` | Inspect Variable Memory | Flow | Development & Testing | 0 | 0 | 1 | `UI_ONLY` |
| `TEST_MOCK_OUTPUT` | Mock Output Fixture | Flow | Development & Testing | 1 | 0 | 1 | `UI_ONLY` |
| `TEST_MOCK_SERVICE` | Mock External API | Test | Mocks & Stubs | 3 | 0 | 1 | `UI_ONLY` |
| `TEST_RECORD_METRIC` | Emit Custom Metric | Flow | Development & Testing | 1 | 0 | 0 | `UI_ONLY` |
| `TEST_VALIDATE_EXPRESSION` | Validate Safe Expression | Flow | Development & Testing | 0 | 0 | 2 | `UI_ONLY` |
| `TIME_DEBOUNCE_WAIT` | Debounce Wait | Flow | Time & Waiting | 1 | 0 | 1 | `UI_ONLY` |
| `TIME_DELAY_TIMER` | Delay / Durable Timer | Flow | Time & Waiting | 2 | 0 | 1 | `UI_ONLY` |
| `TIME_POLLING_WAIT` | Polling Wait Loop | Flow | Time & Waiting | 3 | 0 | 1 | `UI_ONLY` |
| `TIME_TIMEOUT_GUARD` | Timeout Guard | Flow | Time & Waiting | 1 | 0 | 0 | `UI_ONLY` |
| `TIME_WAIT_FOR_EVENT` | Wait for Workflow Signal / Event | Flow | Time & Waiting | 2 | 0 | 2 | `UI_ONLY` |
| `TIME_WAIT_FOR_QUEUE` | Wait for Queue Item | Flow | Time & Waiting | 2 | 0 | 1 | `UI_ONLY` |
| `TIME_WAIT_FOR_WEBHOOK` | Wait for Webhook Callback | Flow | Time & Waiting | 2 | 0 | 1 | `UI_ONLY` |
| `TIME_WAIT_UNTIL_TIME` | Wait Until Datetime | Flow | Time & Waiting | 1 | 0 | 1 | `UI_ONLY` |
| `TRG_BUSINESS_EVENT` | Business Event (Kafka/EventGrid) | Flow | Triggers & Events | 2 | 0 | 3 | `UI_ONLY` |
| `TRG_CHILD_WORKFLOW_TRIGGER` | Child Workflow Invocation | Flow | Triggers & Events | 1 | 1 | 2 | `UI_ONLY` |
| `TRG_DATABASE_EVENT` | Database Change Event | Flow | Triggers & Events | 2 | 0 | 3 | `UI_ONLY` |
| `TRG_DOCUMENT_ARRIVAL` | Document Ingestion Arrival | Flow | Triggers & Events | 2 | 0 | 3 | `UI_ONLY` |
| `TRG_EMAIL_RECEIVED` | Email Received | Flow | Triggers & Events | 3 | 0 | 3 | `UI_ONLY` |
| `TRG_FILE_ARRIVAL` | File Arrival | Flow | Triggers & Events | 3 | 0 | 3 | `UI_ONLY` |
| `TRG_MANUAL_START` | Manual Start | Flow | Triggers & Events | 2 | 0 | 2 | `FULLY_IMPLEMENTED` |
| `TRG_QUEUE_MESSAGE` | Queue Message Received | Flow | Triggers & Events | 3 | 0 | 3 | `UI_ONLY` |
| `TRG_SCHEDULE_CRON` | Schedule / Cron | Flow | Triggers & Events | 3 | 0 | 2 | `UI_ONLY` |
| `TRG_WEBHOOK` | Webhook Inbound | Flow | Triggers & Events | 3 | 0 | 3 | `UI_ONLY` |
| `UI_BROWSER_OPEN` | Open Browser (Playwright) | Flow | Desktop & Browser | 2 | 0 | 1 | `UI_ONLY` |
| `UI_CAPTURE_SCREENSHOT` | Take Screenshot | Flow | Desktop & Browser | 1 | 0 | 1 | `UI_ONLY` |
| `UI_CLICK_ELEMENT` | Click Element | Flow | Desktop & Browser | 2 | 0 | 1 | `UI_ONLY` |
| `UI_DESKTOP_APP_LAUNCH` | Launch Desktop App | Flow | Desktop & Browser | 1 | 0 | 1 | `UI_ONLY` |
| `UI_DESKTOP_CLICK` | Desktop UI Automation Click | Flow | Desktop & Browser | 1 | 0 | 0 | `UI_ONLY` |
| `UI_DESKTOP_TYPE` | Desktop Type Keystrokes | Flow | Desktop & Browser | 1 | 1 | 0 | `UI_ONLY` |
| `UI_GET_TEXT` | Get Element Text | Flow | Desktop & Browser | 1 | 0 | 1 | `UI_ONLY` |
| `UI_KEYBOARD_SHORTCUT` | Send Hotkey | Flow | Desktop & Browser | 1 | 0 | 0 | `UI_ONLY` |
| `UI_READ_CLIPBOARD` | Read Clipboard | Flow | Desktop & Browser | 0 | 0 | 1 | `UI_ONLY` |
| `UI_SCRAPE_TABLE` | Scrape Web Table Data | Flow | Desktop & Browser | 1 | 0 | 1 | `UI_ONLY` |
| `UI_SELECT_DROPDOWN` | Select Dropdown Option | Flow | Desktop & Browser | 2 | 0 | 0 | `UI_ONLY` |
| `UI_TYPE_TEXT` | Type Text / Fill Input | Flow | Desktop & Browser | 2 | 1 | 0 | `UI_ONLY` |
| `UI_WAIT_FOR_SELECTOR` | Wait for Element | Flow | Desktop & Browser | 2 | 0 | 1 | `UI_ONLY` |
| `UI_WRITE_CLIPBOARD` | Set Clipboard Text | Flow | Desktop & Browser | 0 | 1 | 0 | `UI_ONLY` |
| `XML_CANONICALIZE_C14N` | Canonicalize XML (C14N) | Flow | XML & SOAP Services | 2 | 1 | 1 | `UI_ONLY` |
| `XML_GET_ELEMENT_ATTR` | Get XML Element / Attribute | Flow | XML & SOAP Services | 3 | 1 | 2 | `UI_ONLY` |
| `XML_NAMESPACE_MANAGE` | XML Namespace Manager | Flow | XML & SOAP Services | 1 | 1 | 1 | `UI_ONLY` |
| `XML_PARSE` | Parse XML | Flow | XML & SOAP Services | 2 | 1 | 1 | `UI_ONLY` |
| `XML_SERIALIZE` | Serialize XML | Flow | XML & SOAP Services | 2 | 1 | 1 | `UI_ONLY` |
| `XML_SET_ELEMENT_ATTR` | Set XML Element / Attribute | Flow | XML & SOAP Services | 3 | 2 | 1 | `UI_ONLY` |
| `XML_SOAP_REQUEST` | SOAP Request Invocation | Flow | XML & SOAP Services | 4 | 2 | 3 | `UI_ONLY` |
| `XML_TO_JSON` | XML to JSON Convert | Flow | XML & SOAP Services | 2 | 1 | 1 | `UI_ONLY` |
| `XML_VALIDATE_XSD` | Validate XSD | Flow | XML & SOAP Services | 2 | 2 | 2 | `UI_ONLY` |
| `XML_XPATH_QUERY` | XPath Query | Flow | XML & SOAP Services | 2 | 2 | 2 | `UI_ONLY` |
| `XML_XSLT_TRANSFORM` | XSLT Transform | Flow | XML & SOAP Services | 2 | 2 | 1 | `UI_ONLY` |
