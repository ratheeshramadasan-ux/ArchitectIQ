"""ArchitectIQ V4.4 — Trigger Source Registry & Pluggable Adapters.

Implements versioned trigger source adapters following enterprise specifications
from UiPath, Automation Anywhere, ServiceNow, and Ansible Automation Platform.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import re
from abc import ABC, abstractmethod
from typing import Any
from uuid import UUID


class BaseTriggerAdapter(ABC):
    """Abstract contract for all trigger source adapters."""

    @property
    @abstractmethod
    def adapter_family(self) -> str:
        """Family name: TIME_SCHEDULE, WEBHOOK_API, QUEUE_MESSAGE, FILE_STORAGE, DATABASE_CDC, ITSM_EVENT, WORKFLOW_AGENT, COMPOSITE."""
        pass

    @property
    @abstractmethod
    def supported_event_types(self) -> list[str]:
        """List of canonical event types supported by this adapter."""
        pass

    @abstractmethod
    def validate_source_config(self, config: dict[str, Any]) -> tuple[bool, str | None]:
        """Validates configuration parameters for this source adapter."""
        pass

    @abstractmethod
    def normalize_payload(self, raw_payload: dict[str, Any], headers: dict[str, Any]) -> dict[str, Any]:
        """Transforms heterogeneous incoming event into canonical trigger envelope."""
        pass

    def evaluate_condition(
        self,
        condition_type: str,
        field_path: str,
        operator: str,
        expected_value: str,
        event_data: dict[str, Any],
    ) -> bool:
        """Evaluates a single condition against the normalized event data."""
        # 1. Extract value using dot-notation or JSONPath
        val = self._extract_value(field_path, event_data)
        if operator == "EXISTS":
            return val is not None

        if val is None:
            return False

        str_val = str(val)

        if operator == "EQUALS":
            return str_val.strip().lower() == expected_value.strip().lower()
        if operator == "NOT_EQUALS":
            return str_val.strip().lower() != expected_value.strip().lower()
        if operator == "CONTAINS":
            return expected_value.strip().lower() in str_val.strip().lower()
        if operator == "REGEX_MATCH":
            try:
                return bool(re.search(expected_value, str_val))
            except Exception:
                return False

        # Numeric comparisons
        try:
            num_val = float(val)
            expected_num = float(expected_value)
            if operator == "GREATER_THAN" or operator == "GT":
                return num_val > expected_num
            if operator == "LESS_THAN" or operator == "LT":
                return num_val < expected_num
            if operator == "GREATER_OR_EQUAL" or operator == "GTE":
                return num_val >= expected_num
            if operator == "LESS_OR_EQUAL" or operator == "LTE":
                return num_val <= expected_num
        except (ValueError, TypeError):
            pass

        return False

    def _extract_value(self, path: str, data: dict[str, Any]) -> Any:
        cleaned_path = path.strip()
        if cleaned_path.startswith("$."):
            cleaned_path = cleaned_path[2:]
        elif cleaned_path.startswith("$"):
            cleaned_path = cleaned_path[1:]

        parts = cleaned_path.split(".")
        curr: Any = data
        for p in parts:
            if not p:
                continue
            if isinstance(curr, dict) and p in curr:
                curr = curr[p]
            elif isinstance(curr, list) and p.isdigit() and int(p) < len(curr):
                curr = curr[int(p)]
            else:
                return None
        return curr

    def health_check(self, source_config: dict[str, Any]) -> dict[str, Any]:
        """Returns health diagnostic for this adapter."""
        return {
            "status": "HEALTHY",
            "message": f"{self.adapter_family} adapter operational",
            "supported_events": self.supported_event_types,
        }


class ScheduleTriggerAdapter(BaseTriggerAdapter):
    @property
    def adapter_family(self) -> str:
        return "TIME_SCHEDULE"

    @property
    def supported_event_types(self) -> list[str]:
        return ["CRON_TICK", "INTERVAL_ELAPSED", "ONE_TIME_SCHEDULE", "BUSINESS_CALENDAR_WINDOW"]

    def validate_source_config(self, config: dict[str, Any]) -> tuple[bool, str | None]:
        from schedule_engine import ScheduleEngine
        cron = config.get("cron_expression")
        interval = config.get("interval_seconds")
        if not cron and not interval:
            return False, "Either cron_expression or interval_seconds must be configured."
        if cron:
            valid, err = ScheduleEngine.validate_cron_expression(cron)
            if not valid:
                return False, err
        return True, None

    def normalize_payload(self, raw_payload: dict[str, Any], headers: dict[str, Any]) -> dict[str, Any]:
        return {
            "source_type": "TIME_SCHEDULE",
            "scheduled_time": raw_payload.get("scheduled_time"),
            "cron_expression": raw_payload.get("cron_expression"),
            "timezone": raw_payload.get("timezone", "UTC"),
            "execution_context": raw_payload.get("context", {}),
        }


class WebhookTriggerAdapter(BaseTriggerAdapter):
    @property
    def adapter_family(self) -> str:
        return "WEBHOOK_API"

    @property
    def supported_event_types(self) -> list[str]:
        return ["HTTP_POST", "REST_CALLBACK", "SIGNED_WEBHOOK", "APP_EVENT"]

    def validate_source_config(self, config: dict[str, Any]) -> tuple[bool, str | None]:
        auth_type = config.get("auth_type", "NONE")
        if auth_type not in ["NONE", "HMAC_SHA256", "BEARER_TOKEN", "API_KEY", "MUTUAL_TLS"]:
            return False, f"Unsupported auth_type: {auth_type}"
        return True, None

    def verify_signature(self, secret: str, payload_bytes: bytes, signature_header: str) -> bool:
        """Verifies HMAC-SHA256 signature for signed webhooks."""
        if not secret or not signature_header:
            return False
        expected = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
        # Handle prefixes like sha256=xxx
        actual = signature_header.removeprefix("sha256=")
        return hmac.compare_digest(expected.lower(), actual.lower())

    def normalize_payload(self, raw_payload: dict[str, Any], headers: dict[str, Any]) -> dict[str, Any]:
        return {
            "source_type": "WEBHOOK_API",
            "headers": {k.lower(): v for k, v in headers.items()},
            "payload": raw_payload,
            "origin_ip": headers.get("x-forwarded-for") or headers.get("remote-addr"),
            "content_type": headers.get("content-type", "application/json"),
        }


class QueueTriggerAdapter(BaseTriggerAdapter):
    @property
    def adapter_family(self) -> str:
        return "QUEUE_MESSAGE"

    @property
    def supported_event_types(self) -> list[str]:
        return ["QUEUE_ITEM_ARRIVED", "QUEUE_DEPTH_THRESHOLD", "BATCH_WINDOW_READY"]

    def validate_source_config(self, config: dict[str, Any]) -> tuple[bool, str | None]:
        queue_name = config.get("queue_name")
        if not queue_name:
            return False, "queue_name is required for queue trigger source."
        return True, None

    def normalize_payload(self, raw_payload: dict[str, Any], headers: dict[str, Any]) -> dict[str, Any]:
        return {
            "source_type": "QUEUE_MESSAGE",
            "queue_name": raw_payload.get("queue_name"),
            "message_id": raw_payload.get("message_id") or headers.get("message-id"),
            "priority": raw_payload.get("priority", 50),
            "payload": raw_payload.get("data") or raw_payload,
        }


class DatabaseCdcTriggerAdapter(BaseTriggerAdapter):
    @property
    def adapter_family(self) -> str:
        return "DATABASE_CDC"

    @property
    def supported_event_types(self) -> list[str]:
        return ["RECORD_INSERT", "RECORD_UPDATE", "RECORD_DELETE", "CHANGE_STREAM"]

    def validate_source_config(self, config: dict[str, Any]) -> tuple[bool, str | None]:
        table = config.get("table_name")
        if not table:
            return False, "table_name is required for Database CDC trigger."
        return True, None

    def normalize_payload(self, raw_payload: dict[str, Any], headers: dict[str, Any]) -> dict[str, Any]:
        return {
            "source_type": "DATABASE_CDC",
            "table_name": raw_payload.get("table_name"),
            "operation": raw_payload.get("operation", "INSERT").upper(),
            "before": raw_payload.get("before", {}),
            "after": raw_payload.get("after", {}),
            "lsn": raw_payload.get("lsn"),
        }


class ItsmEventTriggerAdapter(BaseTriggerAdapter):
    @property
    def adapter_family(self) -> str:
        return "ITSM_EVENT"

    @property
    def supported_event_types(self) -> list[str]:
        return ["INCIDENT_CREATED", "INCIDENT_UPDATED", "CHANGE_REQUEST_APPROVED", "IAM_ACCESS_REQUEST"]

    def validate_source_config(self, config: dict[str, Any]) -> tuple[bool, str | None]:
        entity = config.get("entity_type")
        if not entity:
            return False, "entity_type (e.g. 'incident', 'change_request') is required."
        return True, None

    def normalize_payload(self, raw_payload: dict[str, Any], headers: dict[str, Any]) -> dict[str, Any]:
        return {
            "source_type": "ITSM_EVENT",
            "system": raw_payload.get("system", "ServiceNow"),
            "entity_type": raw_payload.get("entity_type"),
            "ticket_number": raw_payload.get("number") or raw_payload.get("id"),
            "priority": raw_payload.get("priority"),
            "state": raw_payload.get("state"),
            "assigned_to": raw_payload.get("assigned_to"),
            "payload": raw_payload,
        }


class WorkflowAgentTriggerAdapter(BaseTriggerAdapter):
    @property
    def adapter_family(self) -> str:
        return "WORKFLOW_AGENT"

    @property
    def supported_event_types(self) -> list[str]:
        return ["FLOW_COMPLETED", "FLOW_FAILED", "AGENT_HANDOFF", "HUMAN_TASK_APPROVED"]

    def validate_source_config(self, config: dict[str, Any]) -> tuple[bool, str | None]:
        target = config.get("source_flow_id") or config.get("source_agent_id")
        if not target:
            return False, "source_flow_id or source_agent_id must be provided."
        return True, None

    def normalize_payload(self, raw_payload: dict[str, Any], headers: dict[str, Any]) -> dict[str, Any]:
        return {
            "source_type": "WORKFLOW_AGENT",
            "source_artifact_id": raw_payload.get("artifact_id"),
            "execution_id": raw_payload.get("execution_id"),
            "event": raw_payload.get("event"),
            "outputs": raw_payload.get("outputs", {}),
        }


class TriggerSourceRegistry:
    """Central registry of all approved trigger source adapters."""

    _adapters: dict[str, BaseTriggerAdapter] = {
        "TIME_SCHEDULE": ScheduleTriggerAdapter(),
        "WEBHOOK_API": WebhookTriggerAdapter(),
        "QUEUE_MESSAGE": QueueTriggerAdapter(),
        "DATABASE_CDC": DatabaseCdcTriggerAdapter(),
        "ITSM_EVENT": ItsmEventTriggerAdapter(),
        "WORKFLOW_AGENT": WorkflowAgentTriggerAdapter(),
    }

    @classmethod
    def get_adapter(cls, trigger_type: str) -> BaseTriggerAdapter:
        adapter = cls._adapters.get(trigger_type)
        if not adapter:
            # Fallback to WebhookTriggerAdapter for generic event ingestion
            return cls._adapters["WEBHOOK_API"]
        return adapter

    @classmethod
    def list_supported_families(cls) -> list[dict[str, Any]]:
        return [
            {
                "family": k,
                "supported_events": v.supported_event_types,
                "status": "ACTIVE",
            }
            for k, v in cls._adapters.items()
        ]
