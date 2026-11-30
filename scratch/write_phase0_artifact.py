import os

artifact_path = r"C:\Users\rathe\.gemini\antigravity\brain\306ac399-39a3-443d-b0b5-7717319eb441\human_task_framework_phase0_audit_and_plan.md"

content = """# ArchitectIQ V4.3 — Enterprise Human Task Management Framework
## Phase 0: Repository-Backed Architecture Audit, Gap Analysis & Implementation Plan

**Milestone:** V4.3 Enterprise Human Task Management Framework  
**Status:** Phase 0 Architecture Audit Complete — Awaiting User Approval Gate  
**Date:** 2026-11-29  
**Target Platform:** ArchitectIQ Universal Designer & Control Plane (All 8 Studios)

---

## 1. Executive Summary & Objective

The objective of this audit is to establish the exact technical baseline of the ArchitectIQ repository prior to implementing the **Enterprise Human Task Management Framework**. 

As ArchitectIQ scales into an enterprise-grade automation and AI platform, human participation must transition from a simplistic, binary "Approve / Reject" trigger into a **first-class, shared platform service** available seamlessly across all eight Studios (**Flow, Process Capture, Agent, App, Document, Skills, Knowledge, Test**).

In accordance with architectural directives, **Phase 0** performs a comprehensive codebase inspection of data models, runtime execution handlers, REST APIs, frontend components, and test coverage without introducing premature or breaking schema modifications.

### Key Audit Highlights:
1. **Dual-Table Schema Redundancy**: Two separate tables exist in PostgreSQL (`approval_tasks` and `human_tasks`) serving disconnected execution contexts (`approvals_rules.py` vs. `execution_engine.py`). They must be unified into a single authoritative schema.
2. **`assignee_role` Architectural Defect**: The property is defined in `activity_registry.py` as an unvalidated string literal defaulting to `"Claims Supervisor"`, rendered in `UniversalPropertiesInspector.tsx` as a raw text field, and mismatched in `execution_engine.py` (which queries `required_role`, defaulting to `"ADMIN"`).
3. **Empty Activity Catalogue Schemas**: 5 of the 9 Human Task activities in `activity_registry.py` contain zero configurable properties (`HUMAN_REVIEW_TASK`, `HUMAN_EXCEPTION_TRIAGE`, `HUMAN_DUAL_AUTHORIZATION`, `HUMAN_SURVEY_FORM`, `HUMAN_SIGNATURE_REQUEST`).
4. **Lifecycle Deficits**: There is currently no backend state machine, database column, or frontend interaction for **Send Back** (correction loops, versioned input tracking) or **Hold** (SLA pause policies, duration-based resume).
5. **Decoupled SLA Tracking**: SLA breach logging (`sla_breach_events`) is purely reactive and post-hoc; there is no dual-clock mechanism distinguishing between **Process SLA** (e.g. 72 hours) and **Task SLA** (e.g. 24 hours), nor any pre-breach predictive alert mechanism.

---

## 2. 25-Point Comprehensive Repository Audit Matrix

The following matrix documents the exact repository findings across all 25 required audit areas:

| # | Audit Area | Relevant Source Files & Lines | Current Implementation Status | Gap / Technical Debt Identified |
|---|---|---|---|---|
| **1** | **`approval_tasks` Schema** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L838-L865) | Table `approval_tasks` with columns: `id`, `tenant_id`, `project_id`, `task_type`, `title`, `description`, `required_role`, `target_environment`, `status` (PENDING, APPROVED, REJECTED), `requested_by`, `approver_id`, timestamps, `audit_metadata`. | Disconnected from runtime workflow runs (`run_id` absent). Lacks SEND_BACK, HOLD, SLA timers, revision tracking, or multi-stage approval. |
| **2** | **`human_tasks` Schema** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L1285-L1315) | Table `human_tasks` with columns: `id`, `run_id`, `workflow_id`, `project_id`, `tenant_id`, `step_id`, `task_type`, `prompt`, `required_role`, `status` (PENDING, COMPLETED), `decision`, `input_data`, `resolution_data`, `assigned_to`, `resolved_by`, timestamps. | Disconnected from `approval_tasks`. Only tracks PENDING vs. COMPLETED. No revision history, no SLA deadlines, no four-eyes audit fields. |
| **3** | **Approvals Rules API** | [approvals_rules.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/approvals_rules.py#L1-L180) | Implements CRUD: `POST /approvals`, `GET /approvals`, `GET /approvals/{id}`, `POST /approvals/{id}/resolve`. | Only supports decisions `APPROVED` and `REJECTED`. Rejection reason is optional. No integration with workflow engine execution pause/resume. |
| **4** | **Human Task Execution Runtime** | [execution_engine.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/execution_engine.py#L610-L650) | In `execute_graph_step`, detects `HUMAN_APPROVAL` and `MESSAGE_BOX`, persists `HumanTask`, and pauses execution run status to `SUSPENDED_ON_HUMAN`. | Queries `node_config.get("required_role", "ADMIN")`, but activity catalog registers property as `assignee_role`. Does not resolve users or groups. |
| **5** | **Human Task Resolution Runtime** | [execution_engine.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/execution_engine.py#L1280-L1345) | `resolve_human_task` updates `HumanTask` and resumes workflow run. | Does not validate permissions of resolver against `required_role` or project membership. Does not support Send Back or Hold. |
| **6** | **Activity Registry Definition** | [activity_registry.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/activity_registry.py#L1825-L1910) | 9 activities defined under category `"Human Task"`. | 5 activities have zero properties. `MESSAGE_BOX` is placed in Human Task category rather than Interaction. |
| **7** | **`assignee_role` Property Spec** | [activity_registry.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/activity_registry.py#L1839) | `PropertyFieldSpec(name="assignee_role", label="Assignee Role", type="string", default_value="Claims Supervisor", required=True)` | Hardcoded text field defaulting to insurance sample text. No foreign key, enum, or API lookup into Role Master. |
| **8** | **Form Schema Management** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py) & [activity_registry.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/activity_registry.py#L1855) | `HUMAN_DATA_INPUT_FORM` has property `form_schema_id` (string). | No dedicated `FormSchema` table in `models.py`. Schema payloads are unvalidated JSON blobs. |
| **9** | **User & Role Master Models** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L40-L120) | `User` table (`id`, `email`, `full_name`, `role`, `status`, `tenant_id`, `created_at`). | User roles are basic string enums (`ADMIN`, `DEVELOPER`, `OPERATOR`, `VIEWER`). No hierarchical custom roles or dynamic user group tables. |
| **10** | **Project Membership & RBAC** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L720-L760) | `ProjectMembership` (`project_id`, `user_id`, `role`, `permissions`). | API endpoints exist for managing project members (`GET/POST /projects/{id}/members`), but are never evaluated during approval resolution. |
| **11** | **Folder Membership & RBAC** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L780-L820) | `FolderMembership` (`folder_id`, `user_id`, `role`, `permissions`). | Fully modeled in PostgreSQL, but isolated from activity assignee resolution. |
| **12** | **Multi-Tenancy & Environment** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L150-L240) | Multi-tenant hierarchy: `Tenant` -> `Project` -> `ProjectEnvironment` (`DEV`, `TEST`, `STAGING`, `PROD`). | Approval rules allow specifying `target_environment`, but environment approval policies are not linked to Human Approval activities. |
| **13** | **SLA Persistence Models** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L1350-L1380) | `SLABreachEvent` table (`id`, `run_id`, `workflow_id`, `tenant_id`, `sla_target_seconds`, `actual_duration_seconds`, `breach_time`). | Purely records post-execution breaches. No forward-looking target expiration timestamp (`target_completion_time`), no pre-breach alerts. |
| **14** | **SLA Observability Endpoints** | [observability.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/observability.py#L410-L460) | `GET /observability/sla-breaches` returns list of historical breaches. | No live monitoring of active in-flight tasks approaching SLA threshold (50%, 75%, 90%). |
| **15** | **Workflow Queue Integration** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L900-L940) | `WorkflowQueue` table exists (`name`, `status`, `concurrency_limit`, `priority`). | Human tasks cannot currently be routed to or claimed from a pooled `WorkflowQueue`. |
| **16** | **Frontend Approvals Inbox** | [ApprovalsInbox.tsx](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/web-studio/src/ApprovalsInbox.tsx#L1-L320) | Renders task table and an Approve/Reject modal dialog. | Lacks Send Back, Hold, SLA countdown clocks, escalation status, filter by assigned user/group, or Four-Eyes audit log. |
| **17** | **Properties Inspector Rendering** | [UniversalPropertiesInspector.tsx](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/web-studio/src/components/designer-framework/inspector/UniversalPropertiesInspector.tsx) | Dynamically renders activity fields based on `field_specs`. | Lacks `HelpTooltip` on field labels. Lacks dropdown lookup for Users, Groups, and Roles. Lacks SLA policy inheritance indicators. |
| **18** | **Universal Palette Categorization** | [UniversalPalette.tsx](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/web-studio/src/components/designer-framework/palette/UniversalPalette.tsx) | Displays activities grouped by category (`Human Task`). | Displays legacy 9 activities without rationalization (e.g. `MESSAGE_BOX` is grouped under Human Task instead of Interaction). |
| **19** | **Scope Contract Bindings** | [UniversalScopeContract.ts](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/web-studio/src/components/designer-framework/UniversalScopeContract.ts) | Defines 17 canonical kernels for execution scopes. | Human tasks are leaf nodes (action nodes), but can be placed inside Try/Catch, For Each, or Retry scopes. |
| **20** | **Notification & Email Dispatchers** | [email_service.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/email_service.py) & connectors | Connectors exist for SMTP/Email and Webhooks. | Not wired to human task creation, reminders, escalation timers, or approval notifications. |
| **21** | **Durable Timers / Lifecycle** | [scheduler.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/scheduler.py) & [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py#L600) | `Schedule` and cron execution engines exist. | No durable timer or background worker to auto-escalate, remind, or expire pending human tasks after $N$ hours. |
| **22** | **Four-Eyes Authorization** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py) | No data structures exist for multi-signer approvals. | `HUMAN_DUAL_AUTHORIZATION` activity has 0 properties and zero backend runtime logic. |
| **23** | **Send Back & Revision Cycles** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py) | Absent. | No revision counter (`revision_number`), no parent task tracking, no correction comments data model. |
| **24** | **Hold State & SLA Pause** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py) | Absent. | No `HOLD` state in task or run enums. No tracking of cumulative paused time to adjust SLA breach calculation. |
| **25** | **Digital Signatures & Cryptography** | [models.py](file:///C:/Users/rathe/Documents/Projects/ArchitectIQ/apps/api/models.py) | Absent. | `HUMAN_SIGNATURE_REQUEST` has 0 properties, no hashing/checksumming, and no certificate or e-sign compliance metadata. |

---

## 3. Gap Analysis & Architecture Deficiencies

### 3.1 The Dual-Table Schema Conflict (`approval_tasks` vs. `human_tasks`)
Currently, two disparate implementations exist in the backend:
- `approval_tasks` (managed by `approvals_rules.py`): Used primarily for project environment promotion gates.
- `human_tasks` (managed by `execution_engine.py`): Used when a workflow graph encounters a `HUMAN_APPROVAL` node.
**Resolution:** Consolidate these into a unified, authoritative schema: **`human_tasks`** (or a unified `ApprovalTask` entity) that supports both workflow runtime execution (`run_id`, `step_id`, `workflow_id`) and governance/promotion gates (`project_id`, `target_environment`).

### 3.2 `assignee_role` & Approver Management Gap
The current property definition in `activity_registry.py`:
```python
PropertyFieldSpec(
    name="assignee_role",
    label="Assignee Role",
    type="string",
    default_value="Claims Supervisor",
    required=True
)
```
**Architecture Defect:**
1. Hardcoded string default (`"Claims Supervisor"`) represents domain dummy data rather than an enterprise platform capability.
2. The UI renders this as a basic freeform text input with no autocompletion, no validation against existing roles in the system, and no connection to `ProjectMembership` or `FolderMembership`.
3. The runtime engine looks for `required_role` defaulting to `"ADMIN"`, causing an immediate configuration disconnect between what the user types in `assignee_role` and what the engine enforces.

### 3.3 The Missing Universal Contextual Help (`HelpTooltip`)
Currently, in `UniversalPropertiesInspector.tsx`, property labels are rendered as plain text. The user has specifically mandated a **Universal Contextual Help Framework** where every property displays an information icon (`Info`) with a popover documenting:
- Property Name & Technical Identifier
- Purpose and Business Objective
- Data Type & Required Status
- Allowed Values & Permitted Expressions
- Option Descriptions (with trade-offs)
- Inheritance Behavior (Canvas default vs. Activity override)
- Production Examples (strictly inside the popover, never prepopulating live fields)

---

## 4. Activity Catalogue Rationalization Strategy (9 -> 6)

In alignment with the architectural direction, the 9 existing activities will be rationalized into 6 core, enterprise-ready activities:

```mermaid
flowchart TD
    subgraph LegacyCatalog["Legacy 9 Activities"]
        L1["MESSAGE_BOX"]
        L2["HUMAN_APPROVAL"]
        L3["HUMAN_DATA_INPUT_FORM"]
        L4["HUMAN_REVIEW_TASK"]
        L5["HUMAN_EXCEPTION_TRIAGE"]
        L6["HUMAN_DUAL_AUTHORIZATION"]
        L7["HUMAN_ESCALATION_TIMER"]
        L8["HUMAN_SURVEY_FORM"]
        L9["HUMAN_SIGNATURE_REQUEST"]
    end

    subgraph RationalizedCatalog["Target 6 Enterprise Activities"]
        T1["MESSAGE_BOX<br/>(Category: Interaction)"]
        T2["HUMAN_APPROVAL<br/>(Includes Four-Eyes Policy)"]
        T3["HUMAN_DATA_INPUT_FORM<br/>(Data Entry, Correction & Validation)"]
        T4["HUMAN_REVIEW_TASK<br/>(Exception Review & Controlled Retry)"]
        T5["TASK_ASSIGNMENT_TRIAGE<br/>(Classification, Routing & Capacity)"]
        T6["SURVEY_CONFIRMATION<br/>(Attestation & Feedback)"]
        T7["HUMAN_SIGNATURE_REQUEST<br/>(Electronic & Cryptographic Signature)"]
        T8["Common Task Lifecycle Policy<br/>(Reminders, Escalation, Expiration)"]
    end

    L1 -->|Move Category| T1
    L2 -->|Major Enhancement| T2
    L6 -->|Consolidate into Policy| T2
    L3 -->|Major Enhancement| T3
    L4 -->|Major Enhancement| T4
    L5 -->|Rename & Spec| T5
    L8 -->|Rename & Spec| T6
    L9 -->|Major Enhancement| T7
    L7 -->|Consolidate into Policy| T8
```

1. **`MESSAGE_BOX`**: Retain full functionality; move from `"Human Task"` category to `"Interaction"` category.
2. **`HUMAN_APPROVAL`**: Consolidate `HUMAN_DUAL_AUTHORIZATION` into this activity via a configurable **Four-Eyes Authorization Policy** (`four_eyes_enabled`, `prevent_self_approval`, `second_approver_role`). Support primary decisions: `APPROVE`, `REJECT` (mandatory comment), `SEND_BACK` (mandatory revision instructions), and `HOLD` (mandatory reason & SLA pause).
3. **`HUMAN_DATA_INPUT_FORM`**: Enhance with structured schema binding, field validations, draft auto-save, and correction tracking.
4. **`HUMAN_REVIEW_TASK`**: Rename/enhance to support Exception Review, controlled workflow retry, step skipping, and error compensation.
5. **`HUMAN_EXCEPTION_TRIAGE`**: Rename to **`Task Assignment & Triage`** with skills-based routing, pool queues, and workload balancing.
6. **`HUMAN_ESCALATION_TIMER`**: Retire as a standalone activity; consolidate reminder intervals, escalation paths, and auto-expiration into the **Common Task Lifecycle Policy** inherited by all human tasks.
7. **`HUMAN_SURVEY_FORM`**: Rename to **`Survey & Confirmation`** for attestation, multi-choice feedback, and user confirmation.
8. **`HUMAN_SIGNATURE_REQUEST`**: Retain as a dedicated activity; introduce compliance modes (E-Sign checkbox vs. cryptographic SHA-256 digital signature with certificate audit trail).

---

## 5. Enterprise SLA Management Framework Architecture

The framework establishes an authoritative dual-clock SLA model:

```mermaid
flowchart LR
    subgraph ProcessClock["Process-Level SLA (e.g. 72 Hours)"]
        P1["Process Start"] --> P2["Task 1 (Human Approval)"]
        P2 --> P3["Automated Steps"]
        P3 --> P4["Task 2 (Signature Request)"]
        P4 --> P5["Process Complete"]
    end

    subgraph TaskClock["Task-Level SLA (e.g. 24 Hours)"]
        T1["Task Created"] --> T2["50% Warning"]
        T2 --> T3["75% Alert"]
        T3 --> T4["90% Imminent Breach"]
        T4 --> T5["100% Breached / Auto-Escalate"]
    end

    subgraph HoldIntervention["Hold State (SLA Paused)"]
        H1["Put on Hold (Reason: Waiting on Vendor)"]
        H2["Task SLA Clock Suspended"]
        H3["Resume -> Target Completion Time Shifted"]
    end

    P2 -.-> T1
    T2 -.->|Hold Triggered| H1
    H3 -.-> T3
```

- **Process SLA vs. Task SLA**: Process SLA measures total elapsed time from workflow initiation to terminal completion. Task SLA measures elapsed time within a specific human step.
- **Pre-Breach Notification Thresholds**: Automated evaluation at 50%, 75%, and 90% of SLA duration with proactive webhook/email notifications.
- **Hold Policy & Clock Suspension**: When a task is placed on `HOLD`, the SLA clock suspends (`sla_clock_paused = True`). Upon resume, `target_completion_time` is dynamically extended by the exact paused duration, preventing artificial breach logging during authorized holds.

---

## 6. Approver Management & Project Responsibility Mapping

Rather than relying on unvalidated string inputs, approvers are resolved hierarchically:

```mermaid
flowchart TD
    A["Approver Specification"] --> B{"Resolution Type"}
    B -->|Direct User| C["Lookup User Master (User ID / Email)"]
    B -->|User Group / Pool| D["Lookup WorkflowQueue / Group Pool"]
    B -->|Role Master| E["Lookup ProjectMembership / FolderMembership Role"]
    B -->|Approval Profile| F["Lookup Defined Approval Policy Matrix"]

    C --> G["Validate Project & Environment Permissions"]
    D --> G
    E --> G
    F --> G
    G --> H["Authorized Approver Pool"]
```

- **User Master Binding**: Direct assignment to verified user entities in `User`.
- **Project/Folder Responsibility**: Validation that the approver possesses active `ProjectMembership` with the required role in the target execution environment.
- **Segregation of Duties (SOD)**: Enforcement of SOD constraints (e.g., the workflow initiator / submitter cannot approve their own request).

---

## 7. 28-Item Release Acceptance Checklist

| # | Acceptance Requirement | Target Phase | Verification Method |
|---|---|---|---|
| **1** | Repository audit matrix and baseline documented without regressions | Phase 0 | Architecture report approval |
| **2** | All 41 existing Pytest and 14 Vitest tests continue to pass with 0 failures | Phase 0-9 | Automated test suite execution |
| **3** | Unified `human_tasks` table supporting both runtime runs and governance | Phase 1 | Alembic migration & model audit |
| **4** | Activity catalog rationalized from 9 to 6 activities | Phase 1 | `activity_registry.py` validation |
| **5** | `MESSAGE_BOX` moved cleanly to Interaction category | Phase 1 | Palette inspector verification |
| **6** | `HUMAN_DUAL_AUTHORIZATION` consolidated into Human Approval Four-Eyes policy | Phase 1 | Spec inspection |
| **7** | `HUMAN_ESCALATION_TIMER` consolidated into Common Lifecycle policy | Phase 1 | Spec inspection |
| **8** | Universal Contextual Help (`HelpTooltip`) implemented on all properties | Phase 1 | Component unit tests & UI check |
| **9** | Contextual help popovers document Name, Purpose, Type, Allowed Values, Examples | Phase 1 | DOM snapshot verification |
| **10** | Live fields contain zero dummy data or sample strings | Phase 1 | Visual inspection |
| **11** | Approver resolution supports Users, Groups, and Project Roles | Phase 2 | API endpoint integration test |
| **12** | Project and Folder membership RBAC enforced during task resolution | Phase 2 | Permission denial unit test |
| **13** | Primary action: `APPROVE` functions with optional comments | Phase 3 | State transition unit test |
| **14** | Primary action: `REJECT` enforces mandatory reason/comment | Phase 3 | Validation rejection test |
| **15** | Four-Eyes authorization prevents self-approval by requester | Phase 3 | SOD constraint test |
| **16** | Four-Eyes authorization requires distinct second approver | Phase 3 | Multi-approver test |
| **17** | Primary action: `SEND_BACK` creates revision cycle and tracks history | Phase 4 | Revision tree verification |
| **18** | Primary action: `HOLD` pauses execution with mandatory reason | Phase 4 | State machine verification |
| **19** | Hold state pauses task SLA clock without causing false breaches | Phase 4 | SLA calculation test |
| **20** | Task resume extends `target_completion_time` by exact paused duration | Phase 4 | Clock offset unit test |
| **21** | Durable lifecycle scheduler handles reminders, escalation, and expiry | Phase 5 | Scheduler mock trigger test |
| **22** | Pre-breach alert notifications triggered at 50%, 75%, and 90% | Phase 6 | Alert dispatcher test |
| **23** | Dual-clock reporting distinguishes Process SLA vs. Task SLA | Phase 6 | Observability API test |
| **24** | Approvals Inbox UI enhanced with Send Back, Hold, and revision viewer | Phase 7 | Playwright E2E test |
| **25** | Data Input Form enhanced with schema validation and draft save | Phase 8 | Form runner test |
| **26** | Exception Review activity supports retry, skip, and compensation | Phase 8 | Execution engine test |
| **27** | Digital Signature Request supports SHA-256 cryptographic attestation | Phase 8 | Crypto verification test |
| **28** | Complete regression and E2E test suite certified clean | Phase 9 | Vitest, Pytest, Playwright |

---

## 8. 10-Phase Implementation Roadmap

The implementation is structured into 10 sequential phases to ensure stability, continuous testing, and zero regressions:

```mermaid
flowchart TD
    P0["Phase 0: Baseline Audit & Plan (Current)"] --> P1["Phase 1: Common Schema & Contextual Help"]
    P1 --> P2["Phase 2: Approver Management & RBAC"]
    P2 --> P3["Phase 3: Enhanced Human Approval & Four-Eyes"]
    P3 --> P4["Phase 4: Send Back, Hold & SLA Pause Engine"]
    P4 --> P5["Phase 5: Durable Lifecycle & Escalation Timers"]
    P5 --> P6["Phase 6: Enterprise SLA & Multi-Clock Observability"]
    P6 --> P7["Phase 7: Approvals Inbox & Operations Portal"]
    P7 --> P8["Phase 8: Rationalized Activities (Form, Review, Triage, Sign)"]
    P8 --> P9["Phase 9: Comprehensive Automated Verification & Closure"]
```

- **Phase 0 (Current)**: Repository audit, baseline establishment, gap analysis, and user approval gate.
- **Phase 1**: Common Human Task schema contract, unified `human_tasks` model, activity registry rationalization (9 -> 6), and universal property `HelpTooltip` framework.
- **Phase 2**: Approver Management integration (User/Group/Role resolution, project responsibility bindings, segregation of duties).
- **Phase 3**: Enhanced Human Approval decision engine (`APPROVE`, `REJECT` with mandatory comments, Four-Eyes authorization policy).
- **Phase 4**: Send Back engine (revision history, correction cycles) and Hold engine (SLA pause policies, auto/manual resume).
- **Phase 5**: Durable task lifecycle engine (reminders, escalation paths, auto-expiration via background scheduler).
- **Phase 6**: Enterprise SLA Management (Process SLA vs. Task SLA dual clocks, 50%/75%/90% pre-breach alerts, predictive analysis).
- **Phase 7**: Operations Portal & Approvals Inbox UI enhancement (Send Back, Hold, SLA countdown badges, audit drawer).
- **Phase 8**: Rationalization of remaining activities (Data Input Form, Exception Review, Triage, Survey, Digital Signature).
- **Phase 9**: End-to-end automated testing, regression verification (Pytest, Vitest, Playwright), and final release closure report.

---

## 9. Recommendation & Approval Gate

Phase 0 confirms that the repository has a solid foundation in `UniversalScopeContract.ts`, `UniversalPropertiesInspector.tsx`, and `execution_engine.py`, but requires architectural unification of the dual-table task persistence and rationalization of the human task catalog.

**No destructive schema or code modifications have been made during Phase 0.**

Upon confirmation and approval of this plan, we will proceed immediately to **Phase 1 (Common Schema & Contextual Help Framework)**.
"""

with open(artifact_path, "w", encoding="utf-8") as f:
    f.write(content)

print(f"Phase 0 Audit and Plan artifact written successfully to {artifact_path}")
print(f"File size: {len(content)} bytes")
