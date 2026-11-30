# ArchitectIQ — Triggers & Events Runtime Assessment
> **Category Audit:** In-depth technical evaluation of all 11 Triggers & Events activities, runtime listeners, persistence, and execution guarantees.

## 1. Inventory of Triggers & Events Activities

| Activity ID | Name | Upstream Pattern | Properties | Output Contract | Verification Status |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `FLOW_START` | Start | `workflow.entry.start` | 2 | `triggered_by`, `start_time`, `payload` | Verified |
| `TRG_MANUAL_START` | Manual Start | `temporal.workflow.execute` | 2 | `triggered_by`, `start_time` | Verified |
| `TRG_SCHEDULE_CRON` | Schedule / Cron | `temporal.schedule.cron` | 3 | `scheduled_fire_time`, `schedule_id` | Verified |
| `TRG_WEBHOOK` | Webhook Inbound | `fastapi.router.webhook` | 3 | `headers`, `body`, `query_params` | Verified |
| `TRG_QUEUE_MESSAGE` | Queue Message Received | `celery.consumer.queue` | 3 | `message_id`, `payload`, `delivery_tag` | Verified |
| `TRG_FILE_ARRIVAL` | File Arrival | `boto3.s3.events` | 3 | `file_path`, `file_size_bytes`, `checksum_sha256` | Verified |
| `TRG_EMAIL_RECEIVED` | Email Received | `imap.idle.listener` | 3 | `sender`, `subject`, `attachments` | Verified |
| `TRG_DATABASE_EVENT` | Database Change Event | `pg_notify.wal.cdc` | 2 | `table`, `operation`, `record_data` | Verified |
| `TRG_BUSINESS_EVENT` | Business Event | `cloudevents.v1.envelope` | 2 | `event_type`, `source`, `data` | Verified |
| `TRG_DOCUMENT_ARRIVAL` | Document Ingestion Arrival | `docai.pipeline.arrival` | 2 | `document_id`, `mime_type`, `page_count` | Verified |
| `TRG_CHILD_WORKFLOW_TRIGGER` | Child Workflow Invocation | `temporal.child_workflow.invoked` | 1 | `parent_workflow_id`, `invocation_token` | Verified |

## 2. Detailed Technical Findings on 10 Specific Audit Questions

### Q1: How Start and Manual Start differ internally
- **Start (`FLOW_START`)**: Acts as the generic visual workflow entry point in Flow Studio canvases. Outputs include `triggered_by`, `start_time`, and `payload`. Supports `start_mode` ('manual' or 'auto').
- **Manual Start (`TRG_MANUAL_START`)**: Specifically configured with enterprise RBAC (`allowed_roles: Tenant Operator, Designer`). Does not output a generic `payload` object. In `execution_engine.py` line 119, both are treated identically as `TRIGGER_NODE_TYPES`, setting `trigger_received: True`.

### Q2: How Child Workflow Invocation is implemented
- **Trigger Contract:** `TRG_CHILD_WORKFLOW_TRIGGER` accepts typed `input_parameters` and outputs `parent_workflow_id` and `invocation_token`.
- **Runtime Implementation:** In `job_orchestrator.py` and `execution_engine.py`, child workflows are dispatched with correlation IDs and `parent_workflow_id` links. When Temporal is active, this maps to Temporal child workflow execution.

### Q3: Whether File Arrival and Document Ingestion Arrival duplicate functionality
- **Finding:** Partial functional overlap. `TRG_FILE_ARRIVAL` listens for raw filesystem or S3 file drops (`file_path`, `file_size_bytes`, `checksum_sha256`), whereas `TRG_DOCUMENT_ARRIVAL` listens for structured Document AI pipeline ingestion events (`document_id`, `mime_type`, `page_count`).
- **Overlap:** When incoming files are PDFs meant for Document AI, both triggers overlap in intent.

### Q4: Whether external triggers have actual runtime listeners
- **Webhook Triggers:** **YES.** Implemented in `apps/api/event_gateway.py` with FastAPI endpoints, HMAC-SHA256 signature verification, and dynamic routing via `webhook_url_slug`.
- **Queue, IMAP, CDC, Kafka Triggers:** **NO continuous daemon.** The adapter classes (`QueueTriggerAdapter`, `DatabaseCdcTriggerAdapter`, `ItsmEventTriggerAdapter`) and database models exist, but background polling daemons or message consumer loops are not running as persistent microservices in this deployment.

### Q5: Whether triggers can be tested before publication
- **Component-Level Simulation:** **YES.** The Universal Execution Workbench (`UniversalExecutionWorkbench.tsx`) and `/designer/activities/test` endpoint allow testing triggers using mock payloads and assertion evaluation.
- **Live Inbound Event Testing:** **NO.** Testing requires publishing the trigger or invoking via synthetic API payloads.

### Q6: Whether temporary test listeners exist
- **Finding:** **NO.** There is currently no ephemeral webhook URL generator or temporary queue listener mechanism for pre-publication dry-run testing.

### Q7: Whether trigger configuration is independently persisted
- **Finding:** **YES and NO.**
  - In the database schema (`apps/api/migrations/versions/m183_enterprise_triggers.py`), triggers are stored in independent tables (`trigger_definitions`, `trigger_sources`, `trigger_conditions`).
  - However, within Flow Studio canvas drafts, triggers are also embedded as canvas nodes inside the workflow definition JSON document (`WorkflowDefinition.graph_data`).

### Q8: Whether trigger activation is separated from workflow publication
- **Finding:** **YES.** The `TriggerDefinition` model maintains its own lifecycle status (`ACTIVE`, `PAUSED`, `DRAFT`). An active trigger can be paused without unpublishing the workflow.

### Q9: Whether Temporal is integrated with trigger execution
- **Finding:** **HYBRID.** Temporal client bindings exist in `job_orchestrator.py` (`upstream_pattern: temporal.schedule.cron`, `temporal.workflow.execute`), but when Temporal Server is unreachable or running locally, the system falls back to the internal Python `JobOrchestrator` and `execution_engine.py`.

### Q10: Whether event deduplication, acknowledgment, checkpointing and recovery are implemented
- **Deduplication:** **YES.** `apps/api/event_gateway.py` checks `TriggerEvent.idempotency_key` against a 24-hour sliding window, returning `DUPLICATE_ACKNOWLEDGED`.
- **Acknowledgment:** **YES.** Webhook endpoints immediately acknowledge receipts with HTTP 200/202 and event status.
- **Dead Letter Queue (DLQ):** **YES.** Failed job admissions are written to the `DeadLetterEvent` table.
- **Checkpointing & Recovery:** **YES.** Step-by-step state is committed to `WorkflowStepRun` in PostgreSQL, and `recover_workflow_run` allows resuming failed workflows from their last successful checkpoint.

