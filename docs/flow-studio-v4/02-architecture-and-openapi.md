# ArchitectIQ Flow Studio V4.0 — Architecture, Schemas, OpenAPI Contracts, Runbook & SBOM

**Status:** Implementation Reference | **Milestone:** M1 | **Date:** 2026-10-28

---

## 1. Confirmed Architecture Decisions (ADR-001 to ADR-005)

| ADR | Decision | Binding Implementation Consequence |
|---|---|---|
| **ADR-001** | **Temporal orchestration + LangGraph agents** | Temporal-class durable parent orchestration owns the workflow lifecycle (`temporal_workflow_id`, `temporal_run_id`, durable timers, signals, heartbeats, idempotency deduplication, saga compensation, crash recovery); LangGraph runs bounded, version-pinned (`agent_version`, `langgraph_checkpoint_id`) agent subgraphs through activity adapters with strict token/cost budgets and human interrupts. |
| **ADR-002** | **Business / Developer / Architect adaptive modes** | A single canonical workflow graph is projected into three role-tailored views (`BUSINESS`, `DEVELOPER`, `ARCHITECT`). Switching modes projects appropriate inspector details and overlays without mutating the graph or granting elevated RBAC permissions. |
| **ADR-003** | **Unified versioned registry** | Shared discovery, semver resolution, SHA-256 package digests, signatures, and dependency lockfiles across distinct contracts: `ACTIVITY`, `SKILL`, `TOOL`, `CONNECTOR`, and `AGENT`. Unreviewed privileged packages are blocked at compile and execution time. |
| **ADR-004** | **Conflict-safe real-time collaboration** | Yjs-class CRDT draft synchronization (`WorkflowCollaborationSession`) with vector clocks, authenticated REST/WebSocket updates, post-merge server-side semantic graph validation, anchored comments (`WorkflowComment`), and immutable publication snapshots. |
| **ADR-005** | **One comprehensive implementation** | All 16 functional modules (`FS-01` through `FS-16`), 12 activity categories, and 3 reference enterprise workflows are delivered and verified in a single unified milestone (`M1`). |

---

## 2. Canonical Schemas

### 2.1 Canonical Workflow Graph (`schema_version: "4.0"`)
- `tenant_id`, `workspace_id`, `folder_id`, `project_id`, `workflow_id`, `version`, `state` (`DRAFT`, `IN_REVIEW`, `APPROVED`, `PUBLISHED`, `DEPRECATED`, `ARCHIVED`)
- `nodes[]`: `id`, `type`, `category`, `label`, `position`, `group_id`, `swimlane_id`, `config`, `input_ports`, `output_ports`, `error_ports`, `retry_policy`, `timeout_ms`, `idempotency_key_expr`, `compensation_node_id`, `security_classification`
- `edges[]`: `id`, `source`, `source_port`, `target`, `target_port`, `condition_expr`, `label`, `edge_type` (`CONTROL`, `DATA`, `ERROR`, `COMPENSATION`)
- `variables[]`: `name`, `type` (`STRING`, `NUMBER`, `BOOLEAN`, `OBJECT`, `ARRAY`, `SECRET_REF`, `DATE`, `FILE_REF`, `DECIMAL_CURRENCY`), `scope` (`WORKFLOW`, `NODE`, `ENVIRONMENT`), `default_value`, `secret_ref`, `sensitive`
- `groups[]`, `swimlanes[]`, `annotations[]`, `subflows[]`, `agent_refs[]`, `approval_gates[]`, `policies`, `test_cases[]`

### 2.2 Activity Manifest Contract
- `manifest_id`, `activity_type`, `category` (1 of 12 mandatory categories), `display_name`, `semver`, `package_digest`, `signed_by`, `review_status` (`APPROVED`, `UNREVIEWED`, `REVOKED`)
- `input_ports[]`, `output_ports[]`, `error_ports[]`
- `config_schema` (JSON Schema Draft 2020-12), `ui_schema`
- `executor_kind` (`DETERMINISTIC_WORKER`, `LANGGRAPH_AGENT_ADAPTER`, `HUMAN_TASK_GATE`, `EXTERNAL_DESKTOP_AGENT`, `SANDBOX_RUNNER`)
- `adapter_status` (`AVAILABLE`, `UNAVAILABLE_EXTERNAL_RUNTIME`)
- `required_permissions[]`, `egress_policy`, `retry_defaults`, `idempotency_required`, `supports_compensation`, `resource_budget`, `telemetry_redaction_fields[]`

### 2.3 Typed Domain Events (`WorkflowTypedEvent`)
- `flow.published`, `execution.started`, `execution.paused`, `execution.resumed`, `execution.completed`, `execution.failed`, `activity.started`, `activity.completed`, `activity.failed`, `approval.requested`, `approval.resolved`, `deployment.promoted`, `deployment.rolled_back`

---

## 3. OpenAPI 3.1 Endpoint Summary (`/api/v1/tenants/{tenant_id}/workspace`)

| Module | Method & Path | Description |
|---|---|---|
| **FS-01** | `GET/PUT /flow-studio/preferences` | Persist/retrieve adaptive mode (`BUSINESS`, `DEVELOPER`, `ARCHITECT`) and dock layout preferences. |
| **FS-02** | `POST /workflows/{workflow_id}/layout` | Server-assisted deterministic auto-layout and virtualization viewport query. |
| **FS-03** | `GET /flow-studio/catalog` | Retrieve all 12 categories and 95+ typed activity manifests with JSON/UI schemas and adapter statuses. |
| **FS-04** | `POST /workflows/{workflow_id}/variables/validate` | Validate scoped variables, expression types, and `vault://` secret references (rejecting plaintext secrets). |
| **FS-05** | `GET/POST /flow-studio/registry` | Unified versioned registry (`ACTIVITY`, `SKILL`, `TOOL`, `CONNECTOR`, `AGENT`) with semver lockfile resolution and signature verification. |
| **FS-06** | `POST /workflows/{workflow_id}/compile` | 7-stage compiler: parse, resolve lockfile, static type check, reachability & loop/join check, policy/secret gate, deterministic plan generation, SHA-256 signing. |
| **FS-07** | `POST /projects/{project_id}/workflows/{workflow_id}/runs` | Start durable Temporal-orchestrated workflow run with `idempotency_key` deduplication. |
| **FS-07** | `POST /projects/{project_id}/runs/{run_id}/recover` | Replay and recover interrupted/failed workflow run from last durable checkpoint or run saga compensation. |
| **FS-07** | `POST /projects/{project_id}/runs/{run_id}/signal` | Send durable signal (`PAUSE`, `RESUME`, `CANCEL`, `EXTERNAL_EVENT`) to an active workflow run. |
| **FS-08** | `POST /flow-studio/agents/execute-subgraph` | Execute bounded, version-pinned LangGraph agent subgraph with checkpointing and token budget gate. |
| **FS-09** | `POST /projects/{project_id}/human-tasks/{task_id}/resolve` | Resolve human approval task with Separation-of-Duties (SoD) validation, delegation, escalation, and SLA tracking. |
| **FS-10** | `POST /workflows/{workflow_id}/debug/sessions` | Start interactive debug/simulation session (`MOCK_DEBUG` guarantees zero production side effects, supports breakpoints, stepping, and variable watches). |
| **FS-10** | `POST /workflows/{workflow_id}/debug/sessions/{session_id}/step` | Step over / continue / evaluate watches in an active debug session. |
| **FS-10** | `POST /workflows/{workflow_id}/test-suite/run` | Execute workflow regression test cases with fixture inputs and output/contract assertions. |
| **FS-11** | `POST /workflows/{workflow_id}/collab/sync` | Synchronize Yjs-class CRDT state updates with vector clock merge and post-merge semantic graph validation. |
| **FS-11** | `GET/POST /workflows/{workflow_id}/comments` | Create, list, and resolve anchored node/edge comments with `@mentions`. |
| **FS-12** | `POST /workflows/{workflow_id}/deployments/promote` | Promote signed workflow package across `DEV -> TEST -> UAT -> CANARY -> PROD` with canary traffic percentage, impact analysis, and instant rollback. |
| **FS-14** | `GET /projects/{project_id}/runs/{run_id}/observability` | Correlated OpenTelemetry trace waterfall, token/cost attribution, data lineage, and redacted payloads. |
| **FS-15** | `POST /projects/{project_id}/workflows/import-capture/{session_id}` | Confidence-tagged Process Capture synthesis with uncertain mapping flags and mandatory designer review gate (`review_required: true`). |
| **FS-16** | `GET /flow-studio/templates` & `POST /projects/{project_id}/workflows/from-template` | List and instantiate runnable enterprise reference workflows (*Dental Claims Hyperautomation*, *Identity & Access Provisioning*, *Agentic Commission Operations*). |

---

## 4. UX Interaction Matrix & Accessibility (WCAG 2.2 AA)

| Interaction | Keyboard / Trigger | Behavior & Accessibility Contract |
|---|---|---|
| **Command Palette** | `Ctrl+K` / `Cmd+K` or Toolbar button | Opens modal command search with `role="dialog"`, `aria-label="Flow Studio Command Palette"`, arrow-key navigation, `Enter` to execute, `Escape` to close. |
| **Adaptive Mode Switch** | Mode segmented control (`Business`, `Developer`, `Architect`) | Projects the canonical graph without mutating nodes/edges; updates `aria-pressed` state and inspector detail level. |
| **Accessible Graph View** | Toolbar toggle `Accessible Graph Table` | Renders a full keyboard-navigable semantic `<table>` (`aria-label="Accessible Workflow Graph Table"`) allowing full node/edge inspection and selection without a mouse. |
| **Context Menu** | Right-click on canvas or node | Viewport-clamped (`Math.min(clientX, window.innerWidth - 220)`, `Math.min(clientY, window.innerHeight - 260)`) so menus are never clipped off-screen. |
| **High-Scale Virtualization** | Automatic / Toolbar stress-test generator (`100`, `300`, `1,000+` nodes) | Enables viewport culling (`onlyRenderVisibleElements`) and lightweight node chrome to sustain responsive editing at 1,000+ nodes. |

---

## 5. Operations, Failure Recovery & Disaster Recovery Runbook

1. **Idempotent Dispatch:** Pass `idempotency_key` when starting runs or dispatching activities. Duplicate requests return the existing `WorkflowRun` without re-executing external side effects.
2. **Worker Crash / Cutoff Recovery:** Invoke `POST /api/v1/tenants/{tenant_id}/workspace/projects/{project_id}/runs/{run_id}/recover`. The engine inspects completed step checkpoints (`WorkflowStepRun`), skips already-succeeded idempotent steps, and resumes execution from the failed or interrupted node.
3. **Saga Compensation:** If a run fails at a non-recoverable step and `trigger_compensation=true` is requested, upstream completed nodes with registered `compensation_node_id` or `COMPENSATION` handlers are executed in reverse topological order.
4. **Canary Rollback:** Invoke `POST /workflows/{workflow_id}/deployments/{deployment_id}/rollback` to immediately restore the previous signed release in `CANARY` or `PROD` while existing active runs remain pinned to their starting `workflow_version`.

---

## 6. Software Bill of Materials (SBOM) & License Notice

All dependencies used in Flow Studio V4.0 carry permissive open-source licenses compatible with enterprise distribution:

| Package | Version | License | Usage in Flow Studio V4.0 |
|---|---|---|---|
| `fastapi` | `>=0.115.0` | MIT | REST & WebSocket API routing and OpenAPI schema generation |
| `sqlalchemy` | `>=2.0.35` | MIT | Async/sync ORM and PostgreSQL Row-Level Security session management |
| `alembic` | `>=1.13.3` | MIT | Forward-only database schema migrations (`m170_flow_studio_v4`) |
| `pydantic` | `>=2.9.2` | MIT | Canonical graph, manifest, compiler, and event schema validation |
| `react` / `react-dom` | `^19.2.4` | MIT | Web Studio UI rendering |
| `@xyflow/react` | `^12.10.2` | MIT | Flow Studio interactive node/edge canvas |
| `elkjs` | `^0.11.1` | EPL-2.0 | Deterministic layered graph auto-layout |
| `lucide-react` | `^1.16.0` | ISC | Theme-adaptive iconography |
