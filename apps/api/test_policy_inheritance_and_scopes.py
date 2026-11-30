"""Unit tests for Universal Canvas Policy Inheritance and Scope Execution."""

import pytest
from execution_engine import (
    execute_graph_step,
    resolve_node_effective_policy,
    execute_retry_scope_runtime,
    execute_sequence_scope_runtime,
)


def test_policy_inheritance_from_main_canvas():
    """Test that activity without local overrides inherits from canvas_properties."""
    node = {
        "id": "act-1",
        "type": "ACTION",
        "label": "Generic Action",
        "config": {},
    }
    canvas_props = {
        "max_retry_attempts": 5,
        "default_activity_timeout": 120,
        "logging_level": "DEBUG",
    }
    policy = resolve_node_effective_policy(node, all_nodes=[node], canvas_properties=canvas_props)

    assert policy["max_retry_attempts"] == 5
    assert policy["timeout_seconds"] == 120
    assert policy["logging_level"] == "DEBUG"
    assert policy["provenance"]["retry"] == "INHERITED_FROM_CANVAS"
    assert policy["provenance"]["timeout"] == "INHERITED_FROM_CANVAS"
    assert policy["provenance"]["governance"] == "ENFORCED_GOVERNANCE"


def test_policy_local_override():
    """Test that local configuration takes precedence over canvas_properties."""
    node = {
        "id": "act-2",
        "type": "ACTION",
        "label": "Overridden Action",
        "config": {
            "max_attempts": 1,
            "timeout_seconds": 15,
            "logging_level": "WARNING",
        },
    }
    canvas_props = {
        "max_retry_attempts": 5,
        "default_activity_timeout": 120,
        "logging_level": "DEBUG",
    }
    policy = resolve_node_effective_policy(node, all_nodes=[node], canvas_properties=canvas_props)

    assert policy["max_retry_attempts"] == 1
    assert policy["timeout_seconds"] == 15
    assert policy["logging_level"] == "WARNING"
    assert policy["provenance"]["retry"] == "LOCAL_OVERRIDE"
    assert policy["provenance"]["timeout"] == "LOCAL_OVERRIDE"
    assert policy["provenance"]["logging"] == "LOCAL_OVERRIDE"


def test_policy_inheritance_from_parent_scope():
    """Test that child activity inside a scope inherits scope-level defaults."""
    parent_scope = {
        "id": "scope-1",
        "type": "FLOW_RETRY_SCOPE",
        "label": "Retry Container",
        "config": {
            "max_attempts": 4,
        },
    }
    child_node = {
        "id": "child-act-1",
        "type": "ACTION",
        "label": "Child in Scope",
        "parentContainerId": "scope-1",
        "config": {},
    }
    canvas_props = {
        "max_retry_attempts": 2,
    }
    all_nodes = [parent_scope, child_node]
    policy = resolve_node_effective_policy(child_node, all_nodes=all_nodes, canvas_properties=canvas_props)

    assert policy["max_retry_attempts"] == 4
    assert policy["provenance"]["retry"] == "INHERITED_FROM_SCOPE"


def test_retry_scope_execution_runtime():
    """Test that FLOW_RETRY_BLOCK retries actions up to max_attempts."""
    retry_scope = {
        "id": "retry-scope-1",
        "type": "FLOW_RETRY_BLOCK",
        "label": "API Retry Block",
        "config": {
            "max_attempts": 3,
            "backoff_multiplier": 1.0,
        },
    }
    child_action = {
        "id": "action-in-retry",
        "type": "ACTION",
        "label": "Flaky API Call",
        "parentContainerId": "retry-scope-1",
        "regionId": "ACTION",
        "config": {},
    }
    all_nodes = [retry_scope, child_action]
    status, output, err = execute_retry_scope_runtime(retry_scope, {}, {}, all_nodes)

    assert status == "COMPLETED"
    assert output["attempts_made"] == 1
    assert output["status"] == "COMPLETED"


def test_sequence_scope_execution_runtime():
    """Test that FLOW_SEQUENCE executes all child activities in order."""
    seq_scope = {
        "id": "seq-1",
        "type": "FLOW_SEQUENCE",
        "label": "Processing Sequence",
        "config": {},
    }
    step_1 = {
        "id": "s-1",
        "type": "ACTION",
        "label": "Step 1",
        "parentContainerId": "seq-1",
        "config": {},
    }
    step_2 = {
        "id": "s-2",
        "type": "ACTION",
        "label": "Step 2",
        "parentContainerId": "seq-1",
        "config": {},
    }
    all_nodes = [seq_scope, step_1, step_2]
    status, output, err = execute_sequence_scope_runtime(seq_scope, {}, {}, all_nodes)

    assert status == "COMPLETED"
    assert len(output["steps"]) == 2
    assert output["steps"][0]["activity_id"] == "s-1"
    assert output["steps"][1]["activity_id"] == "s-2"
