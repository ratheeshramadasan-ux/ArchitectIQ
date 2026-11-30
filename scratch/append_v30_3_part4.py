import os
import sys

out_path = r"C:\Users\rathe\.gemini\antigravity\brain\306ac399-39a3-443d-b0b5-7717319eb441\architectiq_v30_3_conditional_rationalization_and_batch1a_detailed_design.md"

doc = []

# ==============================================================================
# 7. DELIVERABLE 6: BATCH 1A START AND TRIGGER INVENTORY
# ==============================================================================
doc.append("## 7. Deliverable 6: Batch 1A Start and Trigger Inventory (11 Activities)\n")
doc.append("A deep audit of all 11 existing Start and Trigger activities from `activity_registry.py` reveals their current state, operational mechanics, and architectural gaps:\n")

activities_audit = [
    {
        "id": "FLOW_START",
        "name": "Start",
        "purpose": "Universal entry point of an executable flow or artifact. Initiates workflow execution and passes initial payload / arguments.",
        "props": "`start_mode` (Select: manual, auto), `require_input_payload` (Boolean)",
        "inputs": "None (Consumes Main Canvas declared input arguments)",
        "outputs": "`triggered_by` (string), `start_time` (datetime), `payload` (object)",
        "handler": "builtin (`execution_engine.py:execute_graph_step`)",
        "mechanism": "Direct invocation via API `POST /runs`, Designer Shell Run button, or subflow invocation.",
        "connections": "None required.",
        "credentials": "Authenticated session / caller token.",
        "deployment": "Active upon workflow save/publish; requires no background listener daemon.",
        "testing": "Design-time 'Run Artifact' with test input argument values in Workbench.",
        "limitations": "Currently duplicates `start_mode` configuration with `TRG_MANUAL_START`. Does not enforce strict type validation of incoming payload against declared Canvas Arguments.",
        "recommendation": "**CANONICAL ENTRY POINT**. Alias `TRG_MANUAL_START` and `TRG_CHILD_WORKFLOW_TRIGGER` into `FLOW_START` with execution mode selection."
    },
    {
        "id": "TRG_MANUAL_START",
        "name": "Manual Start",
        "purpose": "Initiates workflow on-demand via Designer Shell, API call, or operator action.",
        "props": "`allowed_roles` (string: Tenant Operator, Designer), `require_input_payload` (Boolean)",
        "inputs": "None",
        "outputs": "`triggered_by` (string), `start_time` (datetime)",
        "handler": "builtin (`execution_engine.py`)",
        "mechanism": "Direct operator click or manual API trigger.",
        "connections": "None.",
        "credentials": "User Role Authorization.",
        "deployment": "No background listener.",
        "testing": "Instant execution in designer.",
        "limitations": "Redundant with `FLOW_START(start_mode='manual')`. Does not receive full payload object.",
        "recommendation": "**ALIAS TO FLOW_START**. Backward compatibility maintained via redirect."
    },
    {
        "id": "TRG_SCHEDULE_CRON",
        "name": "Schedule / Cron",
        "purpose": "Time-based periodic execution driven by standard 5-part cron or fixed interval.",
        "props": "`cron_expression` (string: 0 8 * * 1-5), `timezone` (string: UTC), `catchup_window_sec` (number: 60)",
        "inputs": "None",
        "outputs": "`scheduled_fire_time` (datetime), `schedule_id` (string)",
        "handler": "builtin (`scheduler.py` via APScheduler / croniter)",
        "mechanism": "Background scheduler polling / cron clock dispatching execution jobs to Redis / Celery queue.",
        "connections": "Optional Calendar resource connection (for business day exclusions).",
        "credentials": "Service Account execution identity.",
        "deployment": "Requires active registration in `schedules` table with enabled state.",
        "testing": "Cron expression syntax validator, next-10-run times preview, and on-demand 'Trigger Now' mock execution.",
        "limitations": "Lacks holiday calendar awareness, misfire grace periods, and overlap prevention policies (skip, queue, parallel).",
        "recommendation": "**CANONICAL SCHEDULE TRIGGER**. Expand properties to include overlap policy, calendar binding, and catch-up controls."
    },
    {
        "id": "TRG_WEBHOOK",
        "name": "Webhook Inbound",
        "purpose": "Listens for external HTTP POST/PUT requests with HMAC signature or token validation.",
        "props": "`path` (string: /inbound/claims), `auth_method` (select: hmac, bearer, apikey), `secret_key_ref` (binding: vault.webhook_secret)",
        "inputs": "None",
        "outputs": "`headers` (object), `body` (object), `query_params` (object)",
        "handler": "builtin (`webhooks.py` router mounted on FastAPI)",
        "mechanism": "HTTP request ingress listener with synchronous HMAC-SHA256 signature verification.",
        "connections": "Inbound Webhook Endpoint registration in API Gateway.",
        "credentials": "Vault secret reference or API Key.",
        "deployment": "Requires endpoint route registration and active tenant API route listener.",
        "testing": "Generated temporary webhook URL (sandbox TTL 1 hour) with live cURL / Postman tester and mock payload injector.",
        "limitations": "Lacks rate limiting, payload schema JSON Schema validation, and IP whitelist filtering.",
        "recommendation": "**CANONICAL WEBHOOK TRIGGER**. Add JSON Schema validation, response code/body configuration, and replay protection."
    },
    {
        "id": "TRG_QUEUE_MESSAGE",
        "name": "Queue Message Received",
        "purpose": "Fires whenever a message arrives on a message queue (Redis, RabbitMQ, SQS, Kafka).",
        "props": "`queue_name` (string), `batch_size` (number: 1), `ack_mode` (select: auto, manual)",
        "inputs": "None",
        "outputs": "`message_id` (string), `payload` (object), `delivery_tag` (string)",
        "handler": "builtin (`queue_consumer.py` worker process)",
        "mechanism": "Long-polling / push event subscription via connection pool.",
        "connections": "Message Broker Connection Reference (RabbitMQ, SQS, Azure Service Bus, Redis).",
        "credentials": "Connection credentials managed in Secure Vault.",
        "deployment": "Requires dedicated consumer worker process attached to target queue.",
        "testing": "Connection ping test, queue depth inspection, and dead-letter message injection in sandbox.",
        "limitations": "Dead-letter queue (DLQ) behavior and poison-message handling not exposed in property schema.",
        "recommendation": "**CANONICAL QUEUE TRIGGER**. Expose connection reference, DLQ policy, prefetch count, and visibility timeout."
    },
    {
        "id": "TRG_FILE_ARRIVAL",
        "name": "File Arrival",
        "purpose": "Monitors local directory, network share, S3 bucket, or SFTP folder for incoming files.",
        "props": "`directory_or_bucket` (string), `file_pattern` (string: *.pdf), `polling_interval_sec` (number: 15)",
        "inputs": "None",
        "outputs": "`file_path` (string), `file_size_bytes` (number), `checksum_sha256` (string)",
        "handler": "builtin (`file_watcher.py` / watchdog / S3 event notifications)",
        "mechanism": "Filesystem event watcher (ReadDirectoryChangesW/inotify) or S3 event bridge / polling loop.",
        "connections": "Filesystem Path or Storage Connection Reference (S3/Azure Blob/SFTP).",
        "credentials": "Storage bucket IAM role or network share credentials.",
        "deployment": "Background polling agent or cloud event bridge subscription.",
        "testing": "Directory accessibility test, mock file drop trigger in sandbox folder.",
        "limitations": "File-in-use / write-completion locking detection (preventing triggers on partially uploaded files) is unconfigured.",
        "recommendation": "**CANONICAL FILE ARRIVAL TRIGGER**. Add file stabilization delay (wait for write lock release) and archive-after-read policy."
    },
    {
        "id": "TRG_EMAIL_RECEIVED",
        "name": "Email Received",
        "purpose": "Triggers on incoming IMAP/Exchange/Gmail message with attachment and subject filters.",
        "props": "`connection_id` (select: conn_exchange, conn_imap), `subject_filter` (string), `save_attachments` (boolean: True)",
        "inputs": "None",
        "outputs": "`sender` (string), `subject` (string), `attachments` (array)",
        "handler": "builtin (`email_listener.py` background poller / MS Graph webhook)",
        "mechanism": "IMAP IDLE push notification or Microsoft Graph webhook subscription.",
        "connections": "Email Connection Reference (Microsoft 365, Google Workspace, IMAP/SMTP).",
        "credentials": "OAuth2 Client Credentials or App Password in Vault.",
        "deployment": "Requires active mail listener subscription or mailbox webhook lease.",
        "testing": "Mailbox connection test, folder list inspection, and synthetic email event trigger.",
        "limitations": "Hardcoded connection IDs (`conn_exchange`). Does not expose body text/HTML, CC, or header metadata in outputs.",
        "recommendation": "**CANONICAL EMAIL TRIGGER**. Integrate with centrally managed Mail Connection Master and full MIME output contract."
    },
    {
        "id": "TRG_DATABASE_EVENT",
        "name": "Database Change Event",
        "purpose": "CDC trigger listening to PostgreSQL WAL, SQL Server CDC, or LISTEN/NOTIFY channels.",
        "props": "`channel_name` (string: claims_updates), `table_name` (string: claims)",
        "inputs": "None",
        "outputs": "`table` (string), `operation` (string), `record_data` (object)",
        "handler": "builtin (`db_listener.py` asyncpg LISTEN/NOTIFY / Debezium)",
        "mechanism": "Asynchronous database connection listening to notify socket or CDC Kafka topic.",
        "connections": "Relational Database Connection Reference (PostgreSQL, SQL Server, Oracle).",
        "credentials": "Database user credentials with replication or LISTEN privileges.",
        "deployment": "Persistent DB socket connection daemon.",
        "testing": "Channel subscription verification and test notification emit in test schema.",
        "limitations": "Lacks column-level filter criteria, operation filter (INSERT, UPDATE, DELETE), and schema migration handling.",
        "recommendation": "**CANONICAL DATABASE CDC TRIGGER**. Add operation filter, where-clause predicate, and previous/current row state."
    },
    {
        "id": "TRG_BUSINESS_EVENT",
        "name": "Business Event (Kafka/EventGrid)",
        "purpose": "Fires on domain CloudEvents envelope published to enterprise event mesh.",
        "props": "`topic` (string), `schema_validation` (boolean: True)",
        "inputs": "None",
        "outputs": "`event_type` (string), `source` (string), `data` (object)",
        "handler": "builtin (`event_mesh.py` Kafka consumer / Azure Event Grid endpoint)",
        "mechanism": "Consumer group subscription in event streaming cluster.",
        "connections": "Event Streaming Connection Reference (Kafka, Azure Event Hubs, AWS EventBridge).",
        "credentials": "SASL/SCRAM, TLS Certificates, or IAM credentials.",
        "deployment": "Distributed consumer group subscriber with partition checkpointing.",
        "testing": "Topic connectivity test, schema registry validation, and sample event publish in sandbox topic.",
        "limitations": "Consumer group ID and offset reset policy (earliest vs latest) not exposed in property schema.",
        "recommendation": "**CANONICAL BUSINESS EVENT TRIGGER**. Add CloudEvents 1.0 schema contract, consumer group, and offset management."
    },
    {
        "id": "TRG_DOCUMENT_ARRIVAL",
        "name": "Document Ingestion Arrival",
        "purpose": "Fires when a new document is uploaded to the Document Studio intake repository.",
        "props": "`schema_id` (string: sch-dental-837d), `min_pages` (number: 1)",
        "inputs": "None",
        "outputs": "`document_id` (string), `mime_type` (string), `page_count` (number)",
        "handler": "builtin (`document_service.py` intake webhook)",
        "mechanism": "Document Studio ingestion event bridge notification.",
        "connections": "Document Studio Intake Repository binding.",
        "credentials": "Tenant Service Token.",
        "deployment": "Automatic upon binding to Document Schema.",
        "testing": "Mock document upload trigger with sample PDF in test workspace.",
        "limitations": "Cross-Studio contract is hardcoded; does not validate document classification confidence.",
        "recommendation": "**DOMAIN-SPECIFIC TRIGGER (DOCUMENT STUDIO)**. Retain as specialized cross-Studio entry point."
    },
    {
        "id": "TRG_CHILD_WORKFLOW_TRIGGER",
        "name": "Child Workflow Invocation",
        "purpose": "Receives execution signal and typed parameters when called as a sub-workflow.",
        "props": "`strict_parameter_contract` (boolean: True)",
        "inputs": "`input_parameters` (object)",
        "outputs": "`parent_workflow_id` (string), `invocation_token` (string)",
        "handler": "builtin (`execution_engine.py:trigger_workflow_run`)",
        "mechanism": "Synchronous or asynchronous subflow invocation from parent workflow step.",
        "connections": "None (Internal platform execution context).",
        "credentials": "Inherited parent execution context.",
        "deployment": "Available immediately upon publishing workflow.",
        "testing": "Subflow parameter testing via Workbench Test Runner.",
        "limitations": "Duplicative of `FLOW_START`. A subflow is simply a workflow executed with `start_mode = 'SUBFLOW_INVOCATION'`.",
        "recommendation": "**CONSOLIDATE INTO FLOW_START**. Handled natively by Main Canvas input arguments."
    }
]

for a in activities_audit:
    doc.append(f"### {a['id']} — {a['name']}")
    doc.append(f"- **Functional Purpose**: {a['purpose']}")
    doc.append(f"- **Existing Properties**: {a['props']}")
    doc.append(f"- **Input / Output Contract**: Inputs: {a['inputs']} | Outputs: {a['outputs']}")
    doc.append(f"- **Runtime Handler**: `{a['handler']}`")
    doc.append(f"- **Listener / Invocation Mechanism**: {a['mechanism']}")
    doc.append(f"- **Connection & Credentials**: Connection: {a['connections']} | Auth: {a['credentials']}")
    doc.append(f"- **Deployment Requirements**: {a['deployment']}")
    doc.append(f"- **Design-Time Testing**: {a['testing']}")
    doc.append(f"- **Identified Limitations**: {a['limitations']}")
    doc.append(f"- **Architectural Recommendation**: {a['recommendation']}\n")

doc.append("---\n")

# ==============================================================================
# 8. DELIVERABLE 7: BATCH 1A CANONICAL ACTIVITY RECOMMENDATIONS
# ==============================================================================
doc.append("## 8. Deliverable 7: Batch 1A Canonical Activity Recommendations\n")
doc.append("To achieve maximum architectural clarity without sacrificing specialized protocols, the 11 activities are rationalized into **1 Universal Start Entry Point**, **7 Canonical Enterprise Triggers**, and **1 Cross-Studio Trigger**:\n")

doc.append("```mermaid")
doc.append("flowchart TD")
doc.append("    subgraph UniversalEntry[\"Universal Workflow Entry Point\"]")
doc.append("        FS[\"FLOW_START (Start)<br/>*Universal Entry Point*\"]")
doc.append("        MS[\"TRG_MANUAL_START\"] -.->|Alias into start_mode='MANUAL'| FS")
doc.append("        CW[\"TRG_CHILD_WORKFLOW_TRIGGER\"] -.->|Consolidate into start_mode='SUBFLOW'| FS")
doc.append("    end")
doc.append("")
doc.append("    subgraph CanonicalTriggers[\"7 Canonical Infrastructure Triggers\"]")
doc.append("        T1[\"TRG_SCHEDULE_CRON (Schedule / Cron)\"]")
doc.append("        T2[\"TRG_WEBHOOK (Webhook Inbound)\"]")
doc.append("        T3[\"TRG_QUEUE_MESSAGE (Queue Message Received)\"]")
doc.append("        T4[\"TRG_FILE_ARRIVAL (File Arrival / Storage Watch)\"]")
doc.append("        T5[\"TRG_EMAIL_RECEIVED (Email Received)\"]")
doc.append("        T6[\"TRG_DATABASE_EVENT (Database CDC / Change Event)\"]")
doc.append("        T7[\"TRG_BUSINESS_EVENT (Business Event - CloudEvents/Kafka)\"]")
doc.append("    end")
doc.append("")
doc.append("    subgraph DomainTriggers[\"Cross-Studio Domain Triggers\"]")
doc.append("        DT1[\"TRG_DOCUMENT_ARRIVAL (Document Ingestion Arrival)\"]")
doc.append("    end")
doc.append("```\n")

doc.append("### 7.1 Canonical Architecture Summary")
doc.append("1. **`FLOW_START` (The Universal Entry Point)**: Every workflow artifact begins with `FLOW_START`. It defines the entry contract and maps input arguments. The invocation mode (`MANUAL`, `API`, `SCHEDULED`, `SUBFLOW`, `EVENT`) is provided at runtime by the execution context rather than requiring separate Start activities.")
doc.append("2. **Dedicated Trigger Nodes**: Trigger activities (`TRG_SCHEDULE_CRON`, `TRG_WEBHOOK`, etc.) represent **inbound event listener registrations**. When an event fires, the trigger listener extracts the payload, maps it to the Main Canvas input arguments, and initiates execution at `FLOW_START`.")
doc.append("3. **Single Responsibility Principle**: Triggers listen and extract; `FLOW_START` receives and initiates. This cleanly decouples event ingestion infrastructure from workflow execution logic.\n")
doc.append("---\n")

# Write section 7 & 8
with open(out_path, "a", encoding="utf-8") as f:
    f.write("\n".join(doc))

print("Deliverables 6 & 7 written successfully.")
