"""ArchitectIQ Activity Classification Framework V5.0.

Provides authoritative mode classification, toolset assignment, architecture dimensions,
and complexity levels for all registered activities across Business, Developer, and Architect Designer Modes.
"""

from typing import Any, Dict, List, Optional
from enum import Enum
from pydantic import BaseModel, Field


class ModeVisibility(str, Enum):
    PRIMARY = "PRIMARY"
    SIMPLIFIED = "SIMPLIFIED"
    ADVANCED = "ADVANCED"
    HIDDEN = "HIDDEN"


class ToolsetSpec(BaseModel):
    id: str
    name: str
    description: str
    icon: str
    default_business: bool = True
    default_developer: bool = True
    default_architect: bool = True


# Authoritative 15 Standard Toolsets
TOOLSETS_CATALOG: List[ToolsetSpec] = [
    ToolsetSpec(
        id="core-flow",
        name="Core Flow",
        description="Flow control, branching, loops, subflows, and reusable modules",
        icon="GitFork",
        default_business=True,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="business-rules",
        name="Business Rules & Approvals",
        description="Decision tables, approvals, human tasks, and input forms",
        icon="UserCheck",
        default_business=True,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="app-automation",
        name="Application Automation",
        description="Desktop UIA, browser automation, keyboard/mouse, and terminal mainframe",
        icon="AppWindow",
        default_business=True,
        default_developer=True,
        default_architect=False,
    ),
    ToolsetSpec(
        id="variables-data",
        name="Data & Variables",
        description="Variable assignments, object schemas, data mapping, and DataTable operations",
        icon="Variable",
        default_business=True,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="files-documents",
        name="Files & Documents",
        description="File systems, folder operations, PDF manipulation, and document AI OCR",
        icon="FileText",
        default_business=True,
        default_developer=True,
        default_architect=False,
    ),
    ToolsetSpec(
        id="email-communication",
        name="Email & Communication",
        description="Outlook mail, notifications, messaging, and attachment management",
        icon="Mail",
        default_business=True,
        default_developer=True,
        default_architect=False,
    ),
    ToolsetSpec(
        id="api-integration",
        name="API & Integration",
        description="REST APIs, HTTP endpoints, SOAP, GraphQL, webhooks, and MCP connectors",
        icon="Network",
        default_business=True,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="database",
        name="Database",
        description="SQL queries, stored procedures, transactions, and project Data Manager",
        icon="Database",
        default_business=False,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="ai-agents",
        name="AI & Agents",
        description="AI agents, LLM prompts, RAG retrieval, tool calling, and cognitive tasks",
        icon="Bot",
        default_business=True,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="security-protection",
        name="Security & Data Protection",
        description="Vault credential retrieval, encryption, digital signing, and PII masking",
        icon="Lock",
        default_business=False,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="reliability-recovery",
        name="Reliability & Recovery",
        description="Rate limiting, circuit breakers, idempotency locks, and health checks",
        icon="ShieldCheck",
        default_business=False,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="code-scripting",
        name="Code & Scripting",
        description="PowerShell, JavaScript, VBScript, and custom script execution",
        icon="Code2",
        default_business=False,
        default_developer=True,
        default_architect=False,
    ),
    ToolsetSpec(
        id="infrastructure",
        name="Infrastructure Automation",
        description="Windows services, command line shells, and system process controls",
        icon="Terminal",
        default_business=False,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="queues-transactions",
        name="Queues & Transactions",
        description="Queue triggers, message queuing, deferred transactions, and status updates",
        icon="Layers",
        default_business=True,
        default_developer=True,
        default_architect=True,
    ),
    ToolsetSpec(
        id="monitoring-observability",
        name="Monitoring & Observability",
        description="Testing assertions, mocks, benchmark timers, chaos testing, and telemetry",
        icon="BarChart3",
        default_business=False,
        default_developer=True,
        default_architect=True,
    ),
]


def classify_activity(activity_id: str, name: str, category: str) -> Dict[str, Any]:
    """
    Returns the authoritative classification contract for any registered activity.
    Determines visibility across Business, Developer, and Architect modes,
    assigned toolsets, architecture dimensions, and complexity.
    """
    act_id_upper = activity_id.upper()
    cat_lower = category.lower()
    name_lower = name.lower()

    # Defaults
    biz_vis = ModeVisibility.PRIMARY.value
    biz_profile = "standard"
    dev_vis = ModeVisibility.PRIMARY.value
    dev_profile = "technical"
    arch_vis = ModeVisibility.PRIMARY.value
    arch_profile = "architecture"
    toolsets = ["core-flow"]
    arch_dimensions = ["dependencies"]
    complexity = "INTERMEDIATE"

    # 1. TRIGGERS & EVENTS
    if "trigger" in cat_lower or "event" in cat_lower or "trg_" in act_id_upper or act_id_upper == "FLOW_START":
        toolsets = ["core-flow"]
        arch_dimensions = ["dependencies", "deployment-topology"]
        complexity = "BASIC"
        if act_id_upper in ("FLOW_START", "TRG_MANUAL_START", "TRG_SCHEDULE_CRON"):
            biz_vis = ModeVisibility.PRIMARY.value
            biz_profile = "guided"
        elif "WEBHOOK" in act_id_upper:
            biz_vis = ModeVisibility.SIMPLIFIED.value
            biz_profile = "guided"
            toolsets.append("api-integration")
        elif "QUEUE" in act_id_upper:
            biz_vis = ModeVisibility.PRIMARY.value
            toolsets = ["queues-transactions"]
        else:
            biz_vis = ModeVisibility.SIMPLIFIED.value

    # 2. CONTROL FLOW & ORCHESTRATION
    elif "control" in cat_lower or "orchestration" in cat_lower:
        toolsets = ["core-flow"]
        arch_dimensions = ["dependencies", "reliability"]
        if act_id_upper in ("FLOW_END", "FLOW_DECISION", "FLOW_FOR_EACH"):
            biz_vis = ModeVisibility.PRIMARY.value
            biz_profile = "guided"
            complexity = "BASIC"
        elif act_id_upper in ("FLOW_SWITCH_CASE", "ASYNC_INVOKE_FLOW", "ASYNC_PARALLEL_FOR_EACH"):
            biz_vis = ModeVisibility.SIMPLIFIED.value
            biz_profile = "guided"
            complexity = "INTERMEDIATE"
        elif "WHILE" in act_id_upper or "LOOP" in act_id_upper or "BREAK" in act_id_upper or "CONTINUE" in act_id_upper:
            biz_vis = ModeVisibility.ADVANCED.value
            arch_vis = ModeVisibility.ADVANCED.value
            complexity = "ADVANCED"
        elif "BARRIER" in act_id_upper or "JOIN" in act_id_upper or "SPLIT" in act_id_upper or "FORK" in act_id_upper:
            biz_vis = ModeVisibility.HIDDEN.value
            arch_vis = ModeVisibility.PRIMARY.value
            arch_dimensions.append("reliability")
            complexity = "ADVANCED"
        else:
            biz_vis = ModeVisibility.SIMPLIFIED.value

    # 3. DATA & VARIABLES, DATATABLE, JSON, XML
    elif any(k in cat_lower for k in ("data", "variable", "datatable", "json", "xml")):
        toolsets = ["variables-data"]
        arch_dimensions = ["data-lineage"]
        if "SQL" in act_id_upper or "DATABASE" in act_id_upper:
            toolsets.append("database")
            arch_dimensions.append("dependencies")

        if act_id_upper in ("DATA_SET_VARIABLE", "DATA_MAP_OBJECT", "DATA_TRANSFORM_DATA"):
            biz_vis = ModeVisibility.SIMPLIFIED.value
            biz_profile = "guided"
            arch_vis = ModeVisibility.PRIMARY.value
            complexity = "BASIC"
        elif any(k in act_id_upper for k in ("CALCULATE", "CONCATENATE", "FORMAT_DATE", "VALIDATE_DATA", "FILTER", "AGGREGATE", "ADD_ROW", "UPDATE_ROW")):
            biz_vis = ModeVisibility.PRIMARY.value
            arch_vis = ModeVisibility.ADVANCED.value
            complexity = "BASIC"
        elif any(k in act_id_upper for k in ("JOIN_DATATABLES", "MERGE_DATATABLES", "BUILD_DATATABLE", "READ_RANGE")):
            biz_vis = ModeVisibility.SIMPLIFIED.value
            arch_vis = ModeVisibility.ADVANCED.value
            complexity = "INTERMEDIATE"
        elif any(k in act_id_upper for k in ("SERIALIZE", "DESERIALIZE", "XPATH", "XSLT", "JSON_POINTER", "JSON_PATH", "VALIDATE_SCHEMA", "VALIDATE_XSD")):
            biz_vis = ModeVisibility.ADVANCED.value
            arch_vis = ModeVisibility.ADVANCED.value
            complexity = "ADVANCED"
        else:
            biz_vis = ModeVisibility.SIMPLIFIED.value
            arch_vis = ModeVisibility.ADVANCED.value

    # 4. BUSINESS RULES & HUMAN TASKS
    elif "human" in cat_lower or "rule" in cat_lower or "approval" in cat_lower:
        toolsets = ["business-rules"]
        arch_dimensions = ["governance", "dependencies"]
        biz_vis = ModeVisibility.PRIMARY.value
        biz_profile = "guided"
        complexity = "BASIC"
        if "SLA" in act_id_upper:
            biz_vis = ModeVisibility.SIMPLIFIED.value
            arch_dimensions.append("reliability")

    # 5. INTEGRATIONS, HTTP, REST, SOAP, SFTP
    elif "integration" in cat_lower or "sftp" in cat_lower:
        if "sftp" in cat_lower:
            toolsets = ["files-documents", "api-integration"]
            arch_dimensions = ["dependencies", "security", "data-lineage"]
            biz_vis = ModeVisibility.ADVANCED.value
            arch_vis = ModeVisibility.PRIMARY.value
            complexity = "ADVANCED"
        else:
            toolsets = ["api-integration"]
            arch_dimensions = ["dependencies", "security", "reliability"]
            if act_id_upper == "INT_HTTP_REQUEST" or "HTTP" in act_id_upper or "REST" in act_id_upper:
                biz_vis = ModeVisibility.SIMPLIFIED.value
                biz_profile = "guided"
                arch_vis = ModeVisibility.PRIMARY.value
                arch_profile = "architecture"
                complexity = "INTERMEDIATE"
            elif "SQL" in act_id_upper:
                toolsets = ["database"]
                biz_vis = ModeVisibility.ADVANCED.value
                arch_vis = ModeVisibility.PRIMARY.value
                complexity = "ADVANCED"
            elif any(k in act_id_upper for k in ("SOAP", "GRAPHQL")):
                biz_vis = ModeVisibility.ADVANCED.value
                arch_vis = ModeVisibility.PRIMARY.value
                complexity = "ADVANCED"
            elif "MCP" in act_id_upper:
                toolsets.append("ai-agents")
                biz_vis = ModeVisibility.SIMPLIFIED.value
                arch_vis = ModeVisibility.PRIMARY.value
                complexity = "INTERMEDIATE"
            else:
                biz_vis = ModeVisibility.SIMPLIFIED.value
                arch_vis = ModeVisibility.PRIMARY.value

    # 6. DESKTOP, BROWSER, KEYBOARD, MOUSE, TERMINAL, SCREENSHOT
    elif any(k in cat_lower for k in ("desktop", "browser", "keyboard", "mouse", "terminal", "screenshot")):
        toolsets = ["app-automation"]
        arch_dimensions = ["dependencies", "deployment-topology"]
        arch_vis = ModeVisibility.ADVANCED.value
        complexity = "INTERMEDIATE"
        if any(k in act_id_upper for k in ("CLICK", "TYPE", "OPEN", "NAVIGATE", "GET_TEXT", "SELECT", "EXISTS", "CAPTURE")):
            biz_vis = ModeVisibility.PRIMARY.value
            biz_profile = "guided"
        elif "TERMINAL" in cat_lower or "TERM_" in act_id_upper:
            if "SESSION" in act_id_upper or "OPEN" in act_id_upper:
                biz_vis = ModeVisibility.SIMPLIFIED.value
                arch_vis = ModeVisibility.PRIMARY.value
            else:
                biz_vis = ModeVisibility.PRIMARY.value
        elif any(k in act_id_upper for k in ("MOUSE", "HOVER", "DRAG", "WAIT_FOR")):
            biz_vis = ModeVisibility.SIMPLIFIED.value
        else:
            biz_vis = ModeVisibility.PRIMARY.value

    # 7. FILES, FOLDERS, DOCUMENTS, PDF
    elif any(k in cat_lower for k in ("file", "folder", "document", "pdf")):
        toolsets = ["files-documents"]
        arch_dimensions = ["data-lineage", "dependencies"]
        arch_vis = ModeVisibility.ADVANCED.value
        complexity = "BASIC"
        if any(k in act_id_upper for k in ("READ", "WRITE", "COPY", "MOVE", "EXISTS", "CREATE", "LIST", "EXTRACT", "MERGE", "SPLIT", "OCR", "WAIT")):
            biz_vis = ModeVisibility.PRIMARY.value
            biz_profile = "guided"
        elif "DELETE" in act_id_upper:
            biz_vis = ModeVisibility.SIMPLIFIED.value
        else:
            biz_vis = ModeVisibility.PRIMARY.value

    # 8. MICROSOFT OFFICE & EMAIL
    elif "office" in cat_lower or "mail" in cat_lower or "outlook" in cat_lower:
        if "excel" in name_lower or "excel" in act_id_upper:
            toolsets = ["files-documents"]
        else:
            toolsets = ["email-communication"]
        arch_dimensions = ["dependencies", "data-lineage"]
        biz_vis = ModeVisibility.PRIMARY.value
        biz_profile = "guided"
        arch_vis = ModeVisibility.ADVANCED.value
        complexity = "BASIC"

    # 9. AI & AGENTS
    elif "ai" in cat_lower or "agent" in cat_lower:
        toolsets = ["ai-agents"]
        arch_dimensions = ["dependencies", "governance", "reliability"]
        arch_vis = ModeVisibility.PRIMARY.value
        arch_profile = "architecture"
        complexity = "INTERMEDIATE"
        if act_id_upper in ("AI_AGENT_RUN", "AI_LLM_PROMPT", "AI_RAG_RETRIEVE"):
            biz_vis = ModeVisibility.PRIMARY.value
            biz_profile = "guided"
        elif any(k in act_id_upper for k in ("CHAIN_OF_THOUGHT", "TOOL_CALLING", "HANDOFF")):
            biz_vis = ModeVisibility.SIMPLIFIED.value
        elif any(k in act_id_upper for k in ("EMBEDDING", "TOKEN_BUDGET", "MODEL_ROUTING")):
            biz_vis = ModeVisibility.HIDDEN.value
            complexity = "ADVANCED"
        else:
            biz_vis = ModeVisibility.SIMPLIFIED.value

    # 10. SECURITY & CRYPTOGRAPHY
    elif "security" in cat_lower or "cryptography" in cat_lower or "identity" in cat_lower:
        toolsets = ["security-protection"]
        arch_dimensions = ["security", "governance"]
        arch_vis = ModeVisibility.PRIMARY.value
        arch_profile = "architecture"
        complexity = "ADVANCED"
        if act_id_upper == "GET_CREDENTIAL" or "CREDENTIAL" in act_id_upper:
            biz_vis = ModeVisibility.SIMPLIFIED.value
            biz_profile = "guided"
            complexity = "BASIC"
        elif any(k in act_id_upper for k in ("ENCRYPT", "DECRYPT", "SIGN", "VERIFY")):
            biz_vis = ModeVisibility.SIMPLIFIED.value
        elif any(k in act_id_upper for k in ("PII", "MASK", "REDACT", "CLASSIFICATION")):
            biz_vis = ModeVisibility.PRIMARY.value
            biz_profile = "guided"
        elif any(k in act_id_upper for k in ("HASH", "HMAC", "TOKENIZE", "SCAN")):
            biz_vis = ModeVisibility.ADVANCED.value
        else:
            biz_vis = ModeVisibility.SIMPLIFIED.value

    # 11. RELIABILITY & RECOVERY
    elif "reliability" in cat_lower:
        toolsets = ["reliability-recovery"]
        arch_dimensions = ["reliability", "governance"]
        arch_vis = ModeVisibility.PRIMARY.value
        arch_profile = "architecture"
        complexity = "ADVANCED"
        if any(k in act_id_upper for k in ("RATE_LIMIT", "HEALTH_PROBE")):
            biz_vis = ModeVisibility.SIMPLIFIED.value
        elif any(k in act_id_upper for k in ("CIRCUIT_BREAKER", "IDEMPOTENCY_LOCK", "TOKEN_BUCKET", "LOCK", "RELEASE")):
            biz_vis = ModeVisibility.HIDDEN.value
        else:
            biz_vis = ModeVisibility.ADVANCED.value

    # 12. CODE & SCRIPTING
    elif "script" in cat_lower or "code" in cat_lower:
        toolsets = ["code-scripting"]
        arch_dimensions = ["dependencies", "governance"]
        biz_vis = ModeVisibility.HIDDEN.value
        arch_vis = ModeVisibility.ADVANCED.value
        complexity = "ADVANCED"

    # 13. SYSTEM & SHELL (INFRASTRUCTURE)
    elif "system" in cat_lower or "shell" in cat_lower or "cmd" in act_id_upper:
        toolsets = ["infrastructure"]
        arch_dimensions = ["dependencies", "security", "deployment-topology"]
        biz_vis = ModeVisibility.HIDDEN.value
        arch_vis = ModeVisibility.PRIMARY.value
        complexity = "ADVANCED"

    # 14. TIME & WAITING
    elif "time" in cat_lower or "waiting" in cat_lower:
        toolsets = ["core-flow"]
        arch_dimensions = ["reliability"]
        complexity = "BASIC"
        if act_id_upper in ("TIME_DELAY_TIMER", "TIME_WAIT_UNTIL_TIME"):
            biz_vis = ModeVisibility.PRIMARY.value
            biz_profile = "guided"
        elif "QUEUE" in act_id_upper:
            toolsets = ["queues-transactions"]
            biz_vis = ModeVisibility.SIMPLIFIED.value
        elif "EVENT" in act_id_upper or "WEBHOOK" in act_id_upper:
            biz_vis = ModeVisibility.SIMPLIFIED.value
            arch_vis = ModeVisibility.PRIMARY.value
        else:
            biz_vis = ModeVisibility.SIMPLIFIED.value

    # 15. REUSABLE MODULES
    elif "reusable" in cat_lower or "module" in cat_lower:
        toolsets = ["core-flow"]
        arch_dimensions = ["dependencies", "governance"]
        biz_vis = ModeVisibility.PRIMARY.value
        biz_profile = "guided"
        arch_vis = ModeVisibility.PRIMARY.value
        complexity = "INTERMEDIATE"

    # 16. DEVELOPMENT & TESTING
    elif "development" in cat_lower or "testing" in cat_lower:
        toolsets = ["monitoring-observability"]
        arch_dimensions = ["governance", "reliability"]
        biz_vis = ModeVisibility.ADVANCED.value
        arch_vis = ModeVisibility.PRIMARY.value
        complexity = "ADVANCED"
        if "BENCHMARK" in act_id_upper or "CHAOS" in act_id_upper:
            biz_vis = ModeVisibility.HIDDEN.value

    return {
        "supported_modes": {
            "business": {
                "visibility": biz_vis,
                "property_profile": biz_profile,
            },
            "developer": {
                "visibility": dev_vis,
                "property_profile": dev_profile,
            },
            "architect": {
                "visibility": arch_vis,
                "property_profile": arch_profile,
            },
        },
        "toolsets": toolsets,
        "architecture_dimensions": arch_dimensions,
        "complexity_level": complexity,
    }
