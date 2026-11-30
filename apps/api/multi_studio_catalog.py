"""ArchitectIQ V4.3 — Multi-Studio Native Activity Catalog.
Provides registered native activities for:
- Agent Studio (agent)
- Document Studio (document)
- Knowledge Studio (knowledge)
- App Studio (app)
- Skills Studio (skills)
- Test Studio (test)
Each studio includes its specialized native activity taxonomy + cross-studio Reusable Modules.
"""

from typing import List, Dict, Any
from activity_registry import ActivityContract, PropertyFieldSpec

# Studio category definitions
STUDIO_CATEGORIES: Dict[str, List[str]] = {
    "agent": [
        "Agent Roles & Personas",
        "Models & Prompts",
        "Tools & Integrations",
        "Multi-Agent Topology",
        "Memory & State",
        "Guardrails & Safety",
        "Reusable Modules",
    ],
    "document": [
        "Ingestion & Preprocessing",
        "Extraction Models",
        "Rules & Confidence Gate",
        "Classification & Routing",
        "Human-in-the-Loop Review",
        "Export & Publishing",
        "Reusable Modules",
    ],
    "knowledge": [
        "Connectors & Ingestion",
        "Chunking & Partitioning",
        "Embedding Models",
        "Vector Indexing",
        "Retrieval & Reranking",
        "Grounding & Evaluation",
        "Reusable Modules",
    ],
    "app": [
        "Layout & Containers",
        "Form Inputs & Controls",
        "Data Displays & Grids",
        "Interactive Actions",
        "Reusable Modules",
    ],
    "skills": [
        "MCP Protocol Tools",
        "Governed Skill Contracts",
        "Security & Governance",
        "Reusable Modules",
    ],
    "test": [
        "Fixtures & Datasets",
        "Mocks & Stubs",
        "Assertions & Evaluators",
        "Fault Injection & Chaos",
        "Reusable Modules",
    ],
}

MULTI_STUDIO_ACTIVITIES_RAW: List[Dict[str, Any]] = [
    # =========================================================================
    # AGENT STUDIO
    # =========================================================================
    {
        "id": "SUPERVISOR_AGENT",
        "name": "Supervisor Router Agent",
        "studio": "agent",
        "category": "Agent Roles & Personas",
        "icon": "Bot",
        "description": "Routes incoming tasks and delegates dynamically to specialist worker agents based on intent.",
        "properties": [
            {"name": "name", "label": "Supervisor Name", "type": "string", "default_value": "Lead Supervisor", "required": True},
            {"name": "model", "label": "Model Provider", "type": "select", "default_value": "gemini-1.5-pro", "options": [{"label": "Gemini 1.5 Pro", "value": "gemini-1.5-pro"}, {"label": "Claude 3.5 Sonnet", "value": "claude-3-5-sonnet"}, {"label": "GPT-4o", "value": "gpt-4o"}]},
            {"name": "system_prompt", "label": "System Instructions", "type": "textarea", "default_value": "You are a master workflow supervisor coordinating specialist worker agents."},
            {"name": "temperature", "label": "Temperature (0.0 - 1.0)", "type": "number", "default_value": 0.2},
            {"name": "recursion_limit", "label": "Max Delegation Hops", "type": "integer", "default_value": 25},
        ],
        "inputs": [{"name": "task_prompt", "type": "string"}],
        "outputs": [{"name": "agent_state", "type": "object"}, {"name": "routing_decision", "type": "string"}],
    },
    {
        "id": "SPECIALIST_AGENT",
        "name": "Specialist Worker Agent",
        "studio": "agent",
        "category": "Agent Roles & Personas",
        "icon": "Brain",
        "description": "Domain-specific worker agent equipped with bound tools and strict operational boundaries.",
        "properties": [
            {"name": "name", "label": "Worker Name", "type": "string", "default_value": "Claims Adjudication Agent", "required": True},
            {"name": "specialty", "label": "Domain Specialty", "type": "string", "default_value": "Medical Code & Policy Adjudication"},
            {"name": "model", "label": "Model Provider", "type": "select", "default_value": "gemini-1.5-pro", "options": [{"label": "Gemini 1.5 Pro", "value": "gemini-1.5-pro"}, {"label": "Claude 3.5 Sonnet", "value": "claude-3-5-sonnet"}]},
            {"name": "system_prompt", "label": "Worker Persona Prompt", "type": "textarea", "default_value": "Analyze provided claim documents, check policy limits, and produce adjudication recommendation."},
        ],
        "inputs": [{"name": "assigned_task", "type": "string"}],
        "outputs": [{"name": "result_text", "type": "string"}, {"name": "tool_calls_executed", "type": "list"}],
    },
    {
        "id": "CRITIC_AGENT",
        "name": "Critic & Validator Agent",
        "studio": "agent",
        "category": "Agent Roles & Personas",
        "icon": "ShieldCheck",
        "description": "Evaluates candidate outputs against formal quality criteria and compliance contracts.",
        "properties": [
            {"name": "validation_rubric", "label": "Validation Criteria", "type": "textarea", "default_value": "1. Must cite policy reference.\n2. Must verify patient eligibility.\n3. Output must be valid JSON."},
            {"name": "pass_threshold", "label": "Minimum Quality Score (%)", "type": "integer", "default_value": 85},
            {"name": "max_refinement_cycles", "label": "Max Revision Loops", "type": "integer", "default_value": 3},
        ],
        "inputs": [{"name": "candidate_output", "type": "string"}],
        "outputs": [{"name": "approved", "type": "boolean"}, {"name": "critique_notes", "type": "string"}],
    },
    {
        "id": "AGENT_PROMPT_TEMPLATE",
        "name": "Prompt Template Formatter",
        "studio": "agent",
        "category": "Models & Prompts",
        "icon": "FileCode",
        "description": "Interpolates typed variables into complex multi-shot prompting templates.",
        "properties": [
            {"name": "template", "label": "Prompt Template String", "type": "textarea", "default_value": "User request: {{user_input}}\nContext: {{context_data}}"},
            {"name": "escape_xml", "label": "XML Escape Inputs", "type": "boolean", "default_value": True},
        ],
        "inputs": [{"name": "variables", "type": "object"}],
        "outputs": [{"name": "formatted_prompt", "type": "string"}],
    },
    {
        "id": "MCP_TOOL_BINDING",
        "name": "MCP Tool Binding",
        "studio": "agent",
        "category": "Tools & Integrations",
        "icon": "Cpu",
        "description": "Binds governed Model Context Protocol server tools directly into the agent runtime.",
        "properties": [
            {"name": "mcp_server_id", "label": "MCP Server ID", "type": "string", "default_value": "mcp-cyberark-vault"},
            {"name": "tool_filter", "label": "Allowed Tools List", "type": "string", "default_value": "get_secret,list_accounts"},
            {"name": "timeout_seconds", "label": "Tool Call Timeout (s)", "type": "integer", "default_value": 30},
        ],
        "inputs": [],
        "outputs": [{"name": "tools_registered", "type": "list"}],
    },
    {
        "id": "KNOWLEDGE_RETRIEVAL_TOOL",
        "name": "RAG Knowledge Tool",
        "studio": "agent",
        "category": "Tools & Integrations",
        "icon": "Sparkles",
        "description": "Supplies real-time semantic RAG knowledge retrieval tool to the agent.",
        "properties": [
            {"name": "knowledge_base_id", "label": "Knowledge Collection", "type": "string", "default_value": "kb-dental-policies"},
            {"name": "top_k", "label": "Top K Documents", "type": "integer", "default_value": 5},
            {"name": "min_relevance_score", "label": "Minimum Relevance Score", "type": "float", "default_value": 0.75},
        ],
        "inputs": [{"name": "query_text", "type": "string"}],
        "outputs": [{"name": "retrieved_chunks", "type": "list"}],
    },
    {
        "id": "CODE_INTERPRETER_TOOL",
        "name": "Sandboxed Python Tool",
        "studio": "agent",
        "category": "Tools & Integrations",
        "icon": "Wrench",
        "description": "Provides sandboxed mathematical computation and Python data execution to the agent.",
        "properties": [
            {"name": "sandbox_timeout_ms", "label": "Sandbox Timeout (ms)", "type": "integer", "default_value": 5000},
            {"name": "allowed_modules", "label": "Whitelisted Modules", "type": "string", "default_value": "math,datetime,json,pandas"},
        ],
        "inputs": [{"name": "python_code", "type": "string"}],
        "outputs": [{"name": "stdout", "type": "string"}, {"name": "result_value", "type": "any"}],
    },
    {
        "id": "COLLABORATION_EDGE",
        "name": "Delegation Route",
        "studio": "agent",
        "category": "Multi-Agent Topology",
        "icon": "GitBranch",
        "description": "Conditional handoff edge connecting agents across a LangGraph topology.",
        "properties": [
            {"name": "source_agent", "label": "From Agent", "type": "string", "default_value": "Supervisor"},
            {"name": "target_agent", "label": "To Agent", "type": "string", "default_value": "Specialist"},
            {"name": "routing_condition", "label": "Route Condition Expression", "type": "string", "default_value": "state.next_action == 'adjudicate'"},
        ],
        "inputs": [],
        "outputs": [{"name": "route_taken", "type": "boolean"}],
    },
    {
        "id": "HUMAN_INTERRUPT",
        "name": "Human-in-the-Loop Gate",
        "studio": "agent",
        "category": "Multi-Agent Topology",
        "icon": "MessageSquare",
        "description": "Suspends LangGraph agent execution graph until human review or approval is provided.",
        "properties": [
            {"name": "prompt_text", "label": "Review Prompt Text", "type": "string", "default_value": "Review high-value claim determination."},
            {"name": "timeout_hours", "label": "SLA Expiration (hours)", "type": "integer", "default_value": 24},
        ],
        "inputs": [{"name": "state_snapshot", "type": "object"}],
        "outputs": [{"name": "decision", "type": "string"}, {"name": "feedback_notes", "type": "string"}],
    },
    {
        "id": "AGENT_CONVERSATION_MEMORY",
        "name": "Conversation Memory Store",
        "studio": "agent",
        "category": "Memory & State",
        "icon": "Database",
        "description": "Maintains persistent dialogue state and entity memory across conversational turns.",
        "properties": [
            {"name": "memory_type", "label": "Memory Window Type", "type": "select", "default_value": "summary_buffer", "options": [{"label": "Summary Buffer", "value": "summary_buffer"}, {"label": "Sliding Window", "value": "sliding_window"}, {"label": "Full History", "value": "full_history"}]},
            {"name": "max_token_limit", "label": "Max Memory Tokens", "type": "integer", "default_value": 4096},
        ],
        "inputs": [],
        "outputs": [{"name": "history_context", "type": "list"}],
    },
    {
        "id": "AGENT_SAFETY_GUARDRAIL",
        "name": "Content Safety Guardrail",
        "studio": "agent",
        "category": "Guardrails & Safety",
        "icon": "ShieldAlert",
        "description": "Inspects model prompts and outputs for toxicity, hallucination, PII leakage, and jailbreak attempts.",
        "properties": [
            {"name": "block_pii", "label": "Redact Sensitive PII", "type": "boolean", "default_value": True},
            {"name": "block_prompt_injection", "label": "Detect Prompt Injections", "type": "boolean", "default_value": True},
            {"name": "action_on_violation", "label": "Action on Violation", "type": "select", "default_value": "block", "options": [{"label": "Block & Alert", "value": "block"}, {"label": "Mask & Continue", "value": "mask"}]},
        ],
        "inputs": [{"name": "raw_text", "type": "string"}],
        "outputs": [{"name": "sanitized_text", "type": "string"}, {"name": "violation_detected", "type": "boolean"}],
    },

    # =========================================================================
    # DOCUMENT STUDIO
    # =========================================================================
    {
        "id": "DOC_INGESTION",
        "name": "Multi-Format Ingestion",
        "studio": "document",
        "category": "Ingestion & Preprocessing",
        "icon": "UploadCloud",
        "description": "Accepts PDF, TIFF, JPEG, PNG, and scanned claim documents from queue or object store.",
        "properties": [
            {"name": "name", "label": "Step Name", "type": "string", "default_value": "Document Intake", "required": True},
            {"name": "max_file_size_mb", "label": "Max File Size (MB)", "type": "number", "default_value": 25},
            {"name": "allowed_mime_types", "label": "Allowed Formats", "type": "string", "default_value": "application/pdf, image/tiff, image/jpeg, image/png"},
        ],
        "inputs": [{"name": "document_stream", "type": "binary"}],
        "outputs": [{"name": "document_id", "type": "string"}, {"name": "page_count", "type": "integer"}],
    },
    {
        "id": "OCR_PREPROCESSOR",
        "name": "Advanced OCR Normalizer",
        "studio": "document",
        "category": "Ingestion & Preprocessing",
        "icon": "Scan",
        "description": "Performs deskew, despeckle, contrast enhancement, and multi-engine OCR normalization.",
        "properties": [
            {"name": "auto_deskew", "label": "Automatic Deskew Angle Correction", "type": "boolean", "default_value": True},
            {"name": "resolution_dpi", "label": "Target Render DPI", "type": "integer", "default_value": 300},
            {"name": "ocr_engine", "label": "Primary OCR Engine", "type": "select", "default_value": "google_docai", "options": [{"label": "Google DocAI OCR", "value": "google_docai"}, {"label": "Tesseract 5", "value": "tesseract"}]},
        ],
        "inputs": [{"name": "document_id", "type": "string"}],
        "outputs": [{"name": "ocr_text", "type": "string"}, {"name": "hocr_layout", "type": "object"}],
    },
    {
        "id": "FORM_KEY_VALUE",
        "name": "Form Key-Value Extractor",
        "studio": "document",
        "category": "Extraction Models",
        "icon": "FileText",
        "description": "Extracts structured key-value pairs from health insurance and invoice forms.",
        "properties": [
            {"name": "schema_id", "label": "Target Document Schema", "type": "string", "default_value": "cms-1500-v2"},
            {"name": "confidence_threshold", "label": "Field Confidence Threshold (%)", "type": "integer", "default_value": 80},
        ],
        "inputs": [{"name": "document_id", "type": "string"}],
        "outputs": [{"name": "extracted_fields", "type": "object"}, {"name": "field_confidences", "type": "object"}],
    },
    {
        "id": "TABLE_EXTRACTOR",
        "name": "Table & Line-Item Parser",
        "studio": "document",
        "category": "Extraction Models",
        "icon": "Table",
        "description": "Identifies grid headers, rows, line items, and totals from billing statements.",
        "properties": [
            {"name": "table_mode", "label": "Table Detection Mode", "type": "select", "default_value": "grid_and_borderless", "options": [{"label": "Grid & Borderless", "value": "grid_and_borderless"}, {"label": "Explicit Lines Only", "value": "explicit_lines"}]},
            {"name": "extract_subtotals", "label": "Reconcile Line-Item Sums", "type": "boolean", "default_value": True},
        ],
        "inputs": [{"name": "document_id", "type": "string"}],
        "outputs": [{"name": "rows", "type": "list"}, {"name": "reconciliation_match", "type": "boolean"}],
    },
    {
        "id": "PII_REDACTOR",
        "name": "PII / HIPAA Redaction Mask",
        "studio": "document",
        "category": "Extraction Models",
        "icon": "EyeOff",
        "description": "Masks SSNs, dates of birth, and protected health identifiers on output artifacts.",
        "properties": [
            {"name": "redact_ssn", "label": "Redact Social Security Numbers", "type": "boolean", "default_value": True},
            {"name": "redact_phi", "label": "Redact Protected Health Identifiers", "type": "boolean", "default_value": True},
        ],
        "inputs": [{"name": "document_id", "type": "string"}],
        "outputs": [{"name": "redacted_document_id", "type": "string"}, {"name": "redactions_count", "type": "integer"}],
    },
    {
        "id": "CONFIDENCE_THRESHOLD_GATE",
        "name": "Confidence Threshold Gate",
        "studio": "document",
        "category": "Rules & Confidence Gate",
        "icon": "CheckCircle",
        "description": "Routes document to human adjudication queue if extraction confidence drops below SLA target.",
        "properties": [
            {"name": "min_overall_confidence", "label": "Minimum Overall Confidence (%)", "type": "integer", "default_value": 85},
            {"name": "critical_fields", "label": "Mandatory 100% Validated Fields", "type": "string", "default_value": "claim_id,member_id,total_amount"},
        ],
        "inputs": [{"name": "extracted_fields", "type": "object"}],
        "outputs": [{"name": "passed", "type": "boolean"}, {"name": "routing_tag", "type": "string"}],
    },
    {
        "id": "DOC_CLASSIFIER",
        "name": "Document Type Classifier",
        "studio": "document",
        "category": "Classification & Routing",
        "icon": "Layers",
        "description": "Automatically classifies document type (e.g. ADA Dental Claim, UB-04, CMS-1500, EOB).",
        "properties": [
            {"name": "supported_classes", "label": "Candidate Classes", "type": "string", "default_value": "ADA_DENTAL_2019,CMS_1500,EOB_EXPLANATION,RECEIPT"},
            {"name": "min_class_confidence", "label": "Classification Confidence Cutoff (%)", "type": "integer", "default_value": 75},
        ],
        "inputs": [{"name": "document_id", "type": "string"}],
        "outputs": [{"name": "classified_type", "type": "string"}, {"name": "confidence", "type": "float"}],
    },
    {
        "id": "DOC_HUMAN_REVIEW",
        "name": "Human Review Station",
        "studio": "document",
        "category": "Human-in-the-Loop Review",
        "icon": "UserCheck",
        "description": "Presents side-by-side original image and highlighted bounding boxes for operator review.",
        "properties": [
            {"name": "review_queue", "label": "Target Review Queue", "type": "string", "default_value": "Dental-Claims-Exceptions"},
            {"name": "allow_quick_approve", "label": "Allow Single-Click Approval", "type": "boolean", "default_value": True},
        ],
        "inputs": [{"name": "document_id", "type": "string"}],
        "outputs": [{"name": "adjudicated_data", "type": "object"}, {"name": "reviewer_notes", "type": "string"}],
    },

    # =========================================================================
    # KNOWLEDGE STUDIO
    # =========================================================================
    {
        "id": "KNOW_CONNECTOR_INGEST",
        "name": "Enterprise Connector Ingest",
        "studio": "knowledge",
        "category": "Connectors & Ingestion",
        "icon": "FolderInput",
        "description": "Ingests documentation and knowledge files from SharePoint, Confluence, S3, or shared drives.",
        "properties": [
            {"name": "source_type", "label": "Source Ingestion Type", "type": "select", "default_value": "SharePoint", "options": [{"label": "SharePoint", "value": "SharePoint"}, {"label": "AWS S3", "value": "S3"}, {"label": "Confluence", "value": "Confluence"}]},
            {"name": "target_directory", "label": "Source Path / Site", "type": "string", "default_value": "/sites/HealthcarePolicies"},
        ],
        "inputs": [],
        "outputs": [{"name": "ingested_documents", "type": "list"}],
    },
    {
        "id": "KNOW_SEMANTIC_CHUNKER",
        "name": "Semantic Chunking Partition",
        "studio": "knowledge",
        "category": "Chunking & Partitioning",
        "icon": "Scissors",
        "description": "Splits documents into coherent semantic passages respecting headers and paragraphs.",
        "properties": [
            {"name": "max_chunk_size_tokens", "label": "Max Chunk Size (tokens)", "type": "integer", "default_value": 512},
            {"name": "chunk_overlap_tokens", "label": "Overlap Tokens", "type": "integer", "default_value": 64},
        ],
        "inputs": [{"name": "document_stream", "type": "any"}],
        "outputs": [{"name": "chunks", "type": "list"}],
    },
    {
        "id": "KNOW_EMBEDDINGS_GEN",
        "name": "Dense Vector Embeddings",
        "studio": "knowledge",
        "category": "Embedding Models",
        "icon": "Binary",
        "description": "Generates dense mathematical embeddings using high-accuracy multimodal embedding models.",
        "properties": [
            {"name": "embedding_model", "label": "Embedding Model", "type": "select", "default_value": "text-embedding-004", "options": [{"label": "Google text-embedding-004", "value": "text-embedding-004"}, {"label": "OpenAI text-embedding-3-large", "value": "text-embedding-3-large"}]},
            {"name": "dimensions", "label": "Vector Dimensions", "type": "integer", "default_value": 768},
        ],
        "inputs": [{"name": "chunks", "type": "list"}],
        "outputs": [{"name": "vectors", "type": "list"}],
    },
    {
        "id": "KNOW_HYBRID_SEARCH",
        "name": "Hybrid Vector Retrieval",
        "studio": "knowledge",
        "category": "Retrieval & Reranking",
        "icon": "Search",
        "description": "Queries vector collection using combined dense vector cosine similarity and sparse BM25 keyword matching.",
        "properties": [
            {"name": "collection_name", "label": "Vector Collection", "type": "string", "default_value": "dental_provider_manuals"},
            {"name": "top_k", "label": "Top Candidates (k)", "type": "integer", "default_value": 10},
            {"name": "dense_weight", "label": "Dense Semantic Weight (0.0 - 1.0)", "type": "float", "default_value": 0.7},
        ],
        "inputs": [{"name": "query_text", "type": "string"}],
        "outputs": [{"name": "results", "type": "list"}],
    },
    {
        "id": "KNOW_RERANKER",
        "name": "Cross-Encoder Reranker",
        "studio": "knowledge",
        "category": "Retrieval & Reranking",
        "icon": "ArrowDownUp",
        "description": "Re-scores candidate chunks with deep cross-attention to filter irrelevant results.",
        "properties": [
            {"name": "reranker_model", "label": "Reranker Model", "type": "string", "default_value": "rerank-english-v3.0"},
            {"name": "top_n", "label": "Final Output Top N", "type": "integer", "default_value": 3},
        ],
        "inputs": [{"name": "candidate_results", "type": "list"}],
        "outputs": [{"name": "ranked_results", "type": "list"}],
    },

    # =========================================================================
    # APP STUDIO
    # =========================================================================
    {
        "id": "APP_GRID_LAYOUT",
        "name": "Responsive Grid Container",
        "studio": "app",
        "category": "Layout & Containers",
        "icon": "LayoutGrid",
        "description": "Configures multi-column responsive layout container for enterprise applications.",
        "properties": [
            {"name": "columns", "label": "Grid Columns", "type": "integer", "default_value": 12},
            {"name": "gap_px", "label": "Grid Gap (px)", "type": "integer", "default_value": 16},
        ],
        "inputs": [],
        "outputs": [],
    },
    {
        "id": "APP_FORM_INPUT",
        "name": "Form Input Field",
        "studio": "app",
        "category": "Form Inputs & Controls",
        "icon": "Type",
        "description": "Interactive text, number, or masked password form field with validation bindings.",
        "properties": [
            {"name": "field_name", "label": "Field Identifier", "type": "string", "default_value": "claimNumber", "required": True},
            {"name": "label", "label": "Display Label", "type": "string", "default_value": "Claim Reference Number"},
            {"name": "required", "label": "Mandatory Field", "type": "boolean", "default_value": True},
        ],
        "inputs": [],
        "outputs": [{"name": "current_value", "type": "string"}],
    },
    {
        "id": "APP_DATA_GRID",
        "name": "Data Grid Table",
        "studio": "app",
        "category": "Data Displays & Grids",
        "icon": "Table",
        "description": "Sortable, pageable enterprise data grid with row actions and inline cell editing.",
        "properties": [
            {"name": "data_binding", "label": "Data Source Binding", "type": "string", "default_value": "{{variables.claimsList}}"},
            {"name": "page_size", "label": "Page Size", "type": "integer", "default_value": 25},
        ],
        "inputs": [],
        "outputs": [{"name": "selected_row", "type": "object"}],
    },
    {
        "id": "APP_TRIGGER_BUTTON",
        "name": "Workflow Action Button",
        "studio": "app",
        "category": "Interactive Actions",
        "icon": "PlayCircle",
        "description": "Interactive button that triggers an asynchronous Flow or Agent execution.",
        "properties": [
            {"name": "button_text", "label": "Button Label", "type": "string", "default_value": "Adjudicate Claim"},
            {"name": "target_workflow_id", "label": "Target Flow ID", "type": "string", "default_value": "wf-101"},
            {"name": "variant", "label": "Button Variant", "type": "select", "default_value": "primary", "options": [{"label": "Primary", "value": "primary"}, {"label": "Secondary", "value": "secondary"}]},
        ],
        "inputs": [],
        "outputs": [{"name": "on_click", "type": "event"}],
    },

    # =========================================================================
    # SKILLS STUDIO
    # =========================================================================
    {
        "id": "SKILL_MCP_CONNECTOR",
        "name": "MCP Server Connector",
        "studio": "skills",
        "category": "MCP Protocol Tools",
        "icon": "Cpu",
        "description": "Connects to a remote or local Model Context Protocol server exposing tool definitions.",
        "properties": [
            {"name": "server_url", "label": "MCP Server Endpoint", "type": "string", "default_value": "http://mcp-vault.internal:8000/sse"},
            {"name": "auth_header", "label": "Bearer Auth Secret Reference", "type": "string", "default_value": "secrets.MCP_KEY"},
        ],
        "inputs": [],
        "outputs": [{"name": "available_tools", "type": "list"}],
    },
    {
        "id": "SKILL_GOVERNED_CONTRACT",
        "name": "Governed Skill Contract",
        "studio": "skills",
        "category": "Governed Skill Contracts",
        "icon": "FileCheck",
        "description": "Defines an immutable, versioned skill contract with input schema, output schema, and SLA.",
        "properties": [
            {"name": "skill_name", "label": "Skill Name", "type": "string", "default_value": "CyberArk Vault Credential Fetcher", "required": True},
            {"name": "version", "label": "SemVer Version", "type": "string", "default_value": "1.2.0"},
            {"name": "sla_timeout_ms", "label": "SLA Maximum Latency (ms)", "type": "integer", "default_value": 3000},
        ],
        "inputs": [{"name": "parameters", "type": "object"}],
        "outputs": [{"name": "response", "type": "object"}],
    },
    {
        "id": "SKILL_RBAC_POLICY",
        "name": "RBAC Security Gate",
        "studio": "skills",
        "category": "Security & Governance",
        "icon": "ShieldCheck",
        "description": "Restricts execution of bound tools to authorized IAM roles and callers.",
        "properties": [
            {"name": "allowed_roles", "label": "Allowed IAM Roles", "type": "string", "default_value": "ClaimsArchitect,PlatformAdmin"},
            {"name": "require_mfa", "label": "Require Step-Up Authentication", "type": "boolean", "default_value": True},
        ],
        "inputs": [],
        "outputs": [{"name": "access_granted", "type": "boolean"}],
    },

    # =========================================================================
    # TEST STUDIO
    # =========================================================================
    {
        "id": "TEST_GOLDEN_FIXTURE",
        "name": "Golden Dataset Fixture",
        "studio": "test",
        "category": "Fixtures & Datasets",
        "icon": "Database",
        "description": "Loads version-controlled golden sample records from regression repository.",
        "properties": [
            {"name": "fixture_path", "label": "Dataset Fixture Path", "type": "string", "default_value": "tests/fixtures/dental_claims_100.json"},
            {"name": "sample_count", "label": "Records To Sample", "type": "integer", "default_value": 100},
        ],
        "inputs": [],
        "outputs": [{"name": "records", "type": "list"}],
    },
    {
        "id": "TEST_MOCK_SERVICE",
        "name": "Mock External API",
        "studio": "test",
        "category": "Mocks & Stubs",
        "icon": "Radio",
        "description": "Simulates external third-party HTTP endpoints with programmable latency and status codes.",
        "properties": [
            {"name": "target_url_pattern", "label": "Intercept URL Pattern", "type": "string", "default_value": "https://api.cms.gov/*"},
            {"name": "mock_response_status", "label": "HTTP Status Code", "type": "integer", "default_value": 200},
            {"name": "mock_latency_ms", "label": "Simulated Latency (ms)", "type": "integer", "default_value": 120},
        ],
        "inputs": [],
        "outputs": [{"name": "invocations_intercepted", "type": "integer"}],
    },
    {
        "id": "TEST_ASSERTION_VERIFIER",
        "name": "Schema & Value Assertion",
        "studio": "test",
        "category": "Assertions & Evaluators",
        "icon": "CheckSquare",
        "description": "Validates runtime output against JSON schemas, numerical thresholds, and business rules.",
        "properties": [
            {"name": "assertion_expression", "label": "Assertion Condition", "type": "string", "default_value": "output.settlement_amount > 0 and output.status == 'ADJUDICATED'"},
            {"name": "critical_halt", "label": "Halt Suite On Failure", "type": "boolean", "default_value": True},
        ],
        "inputs": [{"name": "actual_output", "type": "any"}],
        "outputs": [{"name": "assertion_passed", "type": "boolean"}],
    },
    {
        "id": "TEST_CHAOS_INJECTOR",
        "name": "Fault & Latency Injector",
        "studio": "test",
        "category": "Fault Injection & Chaos",
        "icon": "ZapOff",
        "description": "Injects deliberate transient faults, network timeouts, or corrupted payloads for resilience testing.",
        "properties": [
            {"name": "fault_type", "label": "Fault Type", "type": "select", "default_value": "timeout", "options": [{"label": "Network Timeout", "value": "timeout"}, {"label": "HTTP 503 Service Unavailable", "value": "http_503"}, {"label": "Corrupted Response Payload", "value": "corrupted_payload"}]},
            {"name": "failure_rate_percent", "label": "Injection Probability (%)", "type": "integer", "default_value": 25},
        ],
        "inputs": [],
        "outputs": [{"name": "fault_injected", "type": "boolean"}],
    },
]

def build_multi_studio_contracts() -> List[ActivityContract]:
    """Compiles ActivityContract objects for all non-Flow, non-Capture studios."""
    contracts: List[ActivityContract] = []
    for item in MULTI_STUDIO_ACTIVITIES_RAW:
        props = [
            PropertyFieldSpec(
                name=p["name"],
                label=p["label"],
                type=p["type"],
                description=p.get("description"),
                default_value=p.get("default_value"),
                required=p.get("required", False),
                options=p.get("options"),
                binding_allowed=p.get("binding_allowed", True),
            )
            for p in item.get("properties", [])
        ]
        contract = ActivityContract(
            id=item["id"],
            name=item["name"],
            category=item["category"],
            studio=item["studio"],
            icon=item["icon"],
            description=item["description"],
            reference_platform=f"ArchitectIQ {item['studio'].capitalize()} Studio",
            upstream_pattern=f"{item['studio']}.native.activity",
            license_model="ArchitectIQ Enterprise Platform",
            inputs=item.get("inputs", []),
            outputs=item.get("outputs", []),
            properties=props,
            governance_tags=[item["studio"], "native_tool"],
            default_timeout_seconds=60,
            supports_retry=True,
            supports_fallback=True,
            execution_handler=f"{item['studio']}_engine",
            status="IMPLEMENTED",
        )
        contracts.append(contract)
    return contracts
