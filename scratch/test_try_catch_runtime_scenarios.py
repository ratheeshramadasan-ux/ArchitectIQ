import os
import sys

# Set dummy env vars for settings.py import
os.environ.setdefault("DATABASE_URL", "postgresql://dummy:dummy@localhost:5432/dummy")
os.environ.setdefault("APP_DATABASE_URL", "postgresql://dummy:dummy@localhost:5432/dummy")
os.environ.setdefault("IAM_DATABASE_URL", "postgresql://dummy:dummy@localhost:5432/dummy")
os.environ.setdefault("AUDIT_DATABASE_URL", "postgresql://dummy:dummy@localhost:5432/dummy")

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "apps", "api"))

from execution_engine import execute_graph_step, execute_try_catch_runtime

def run_tests():
    print("=== Testing Try/Catch Runtime Execution Scenarios ===")

    # Scenario 1: Successful TRY execution
    scope_s1 = {
        "id": "scope-1",
        "type": "TRY_CATCH_SCOPE",
        "config": {
            "try_activities": [
                {"id": "act-1", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "x", "expression": "100"}},
                {"id": "act-2", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "y", "expression": "200"}},
            ],
            "catch_activities": [
                {"id": "act-catch", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "handled", "expression": "'true'"}},
            ],
            "finally_activities": [
                {"id": "act-finally", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "cleaned", "expression": "'true'"}},
            ],
        }
    }
    ctx1 = {}
    status, out, err = execute_graph_step(scope_s1, ctx1, {})
    assert status == "COMPLETED", f"Scenario 1 failed: {err}"
    assert ctx1.get("x") == 100 and ctx1.get("y") == 200, "Scenario 1 variables not set"
    assert bool(ctx1.get("cleaned")), "Scenario 1 FINALLY was not executed"
    assert "handled" not in ctx1, "Scenario 1 CATCH should not execute on success"
    print("✓ Scenario 1: Successful TRY execution passed (TRY activities executed, FINALLY executed, CATCH bypassed).")

    # Scenario 2: Failure in TRY with a matching CATCH
    scope_s2 = {
        "id": "scope-2",
        "type": "TRY_CATCH_SCOPE",
        "config": {
            "catch_error_pattern": "*",
            "try_activities": [
                {"id": "act-1", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "x", "expression": "100"}},
                # Unimplemented generic ACTION without simulation fails under No-Mock Policy!
                {"id": "act-fail", "nodeType": "ACTION", "config": {}},
            ],
            "catch_activities": [
                {"id": "act-catch", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "handled", "expression": "'true'"}},
            ],
            "finally_activities": [
                {"id": "act-finally", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "cleaned", "expression": "'true'"}},
            ],
        }
    }
    ctx2 = {}
    status, out, err = execute_graph_step(scope_s2, ctx2, {})
    assert status == "COMPLETED", f"Scenario 2 should complete handled: {err}"
    assert out.get("error_caught") is True, "Error was not caught"
    assert out.get("error_handled") is True, "Error was not marked handled"
    assert bool(ctx2.get("handled")), "CATCH activity was not executed"
    assert bool(ctx2.get("cleaned")), "FINALLY was not executed"
    print("✓ Scenario 2: Failure in TRY with matching CATCH passed (Exception trapped, CATCH executed, FINALLY executed, scope completed).")

    # Scenario 3: Failure in TRY without a matching CATCH
    scope_s3 = {
        "id": "scope-3",
        "type": "TRY_CATCH_SCOPE",
        "config": {
            "catch_error_pattern": "*NetworkTimeout*",
            "try_activities": [
                {"id": "act-fail", "nodeType": "ACTION", "config": {}},
            ],
            "catch_activities": [
                {"id": "act-catch", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "handled", "expression": "'true'"}},
            ],
            "finally_activities": [
                {"id": "act-finally", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "cleaned", "expression": "'true'"}},
            ],
        }
    }
    ctx3 = {}
    status, out, err = execute_graph_step(scope_s3, ctx3, {})
    assert status == "FAILED", "Scenario 3 should fail because pattern did not match"
    assert "handled" not in ctx3, "CATCH should not execute on unmatching pattern"
    assert bool(ctx3.get("cleaned")), "FINALLY must still execute even on unhandled exception!"
    print("✓ Scenario 3: Failure in TRY without matching CATCH passed (Pattern mismatch, CATCH skipped, FINALLY executed, error propagated).")

    # Scenario 4: Failure within CATCH
    scope_s4 = {
        "id": "scope-4",
        "type": "TRY_CATCH_SCOPE",
        "config": {
            "catch_error_pattern": "*",
            "try_activities": [
                {"id": "act-fail", "nodeType": "ACTION", "config": {}},
            ],
            "catch_activities": [
                {"id": "act-catch-fail", "nodeType": "ACTION", "config": {}},
            ],
            "finally_activities": [
                {"id": "act-finally", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "cleaned", "expression": "'true'"}},
            ],
        }
    }
    ctx4 = {}
    status, out, err = execute_graph_step(scope_s4, ctx4, {})
    assert status == "FAILED", "Scenario 4 should fail"
    assert "Failure within CATCH block" in str(err), f"Expected CATCH failure message, got: {err}"
    assert bool(ctx4.get("cleaned")), "FINALLY must still execute even if CATCH fails!"
    print("✓ Scenario 4: Failure within CATCH passed (CATCH exception captured, FINALLY executed, failure propagated).")

    # Scenario 5: FINALLY execution following success
    # Verified in Scenario 1 (ctx1["cleaned"] == True)
    print("✓ Scenario 5: FINALLY execution following success passed.")

    # Scenario 6: FINALLY execution following handled failure
    # Verified in Scenario 2 (ctx2["cleaned"] == True)
    print("✓ Scenario 6: FINALLY execution following handled failure passed.")

    # Scenario 7: FINALLY execution following unhandled failure
    # Verified in Scenario 3 (ctx3["cleaned"] == True)
    print("✓ Scenario 7: FINALLY execution following unhandled failure passed.")

    # Scenario 8: Failure within FINALLY
    scope_s8 = {
        "id": "scope-8",
        "type": "TRY_CATCH_SCOPE",
        "config": {
            "try_activities": [
                {"id": "act-1", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "x", "expression": "50"}},
            ],
            "finally_activities": [
                {"id": "act-finally-fail", "nodeType": "ACTION", "config": {}},
            ],
        }
    }
    ctx8 = {}
    status, out, err = execute_graph_step(scope_s8, ctx8, {})
    assert status == "FAILED", "Scenario 8 should fail due to FINALLY failure"
    assert "Failure within FINALLY block" in str(err), f"Expected FINALLY failure message, got: {err}"
    print("✓ Scenario 8: Failure within FINALLY passed (FINALLY error took precedence).")

    # Scenario 9: Nested Try/Catch recursion
    scope_inner = {
        "id": "scope-inner",
        "nodeType": "TRY_CATCH_SCOPE",
        "config": {
            "try_activities": [
                {"id": "inner-act-fail", "nodeType": "ACTION", "config": {}},
            ],
            "catch_activities": [
                {"id": "inner-catch", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "inner_handled", "expression": "'true'"}},
            ],
            "finally_activities": [
                {"id": "inner-finally", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "inner_cleaned", "expression": "'true'"}},
            ],
        }
    }
    scope_outer = {
        "id": "scope-outer",
        "type": "TRY_CATCH_SCOPE",
        "config": {
            "try_activities": [
                scope_inner,
                {"id": "outer-act-after", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "outer_proceeded", "expression": "'true'"}},
            ],
            "finally_activities": [
                {"id": "outer-finally", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "outer_cleaned", "expression": "'true'"}},
            ],
        }
    }
    ctx9 = {}
    status, out, err = execute_graph_step(scope_outer, ctx9, {})
    assert status == "COMPLETED", f"Scenario 9 nested scope failed: {err}"
    assert bool(ctx9.get("inner_handled")), "Inner catch did not execute"
    assert bool(ctx9.get("inner_cleaned")), "Inner finally did not execute"
    assert bool(ctx9.get("outer_proceeded")), "Outer flow did not proceed after inner handled error"
    assert bool(ctx9.get("outer_cleaned")), "Outer finally did not execute"
    print("✓ Scenario 9: Nested Try/Catch passed (Inner scope handled exception, outer scope continued smoothly).")

    # Scenario 10: Rethrow and exception propagation
    scope_s10 = {
        "id": "scope-10",
        "type": "TRY_CATCH_SCOPE",
        "config": {
            "rethrow": True,
            "catch_error_pattern": "*",
            "try_activities": [
                {"id": "act-fail", "nodeType": "ACTION", "config": {}},
            ],
            "catch_activities": [
                {"id": "act-catch", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "rethrow_logged", "expression": "'true'"}},
            ],
            "finally_activities": [
                {"id": "act-finally", "nodeType": "DATA_SET_VARIABLE", "config": {"variable_name": "rethrow_cleaned", "expression": "'true'"}},
            ],
        }
    }
    ctx10 = {}
    status, out, err = execute_graph_step(scope_s10, ctx10, {})
    assert status == "FAILED", "Scenario 10 should fail when rethrow is True"
    assert bool(ctx10.get("rethrow_logged")), "Catch activity should run before rethrow"
    assert bool(ctx10.get("rethrow_cleaned")), "Finally activity should run before rethrow"
    print("✓ Scenario 10: Rethrow and exception propagation passed (Catch logged, Finally cleaned, error rethrown).")

    # Scenario 11: Scope with child nodes passed via all_nodes (Hierarchical Canvas representation)
    canvas_scope = {
        "id": "scope-canvas-1",
        "type": "compositeNode",
        "data": {
            "nodeType": "TRY_CATCH_SCOPE",
            "childNodeIds": ["child-1", "child-2"],
        },
        "config": {
            "catch_error_pattern": "*",
        }
    }
    all_canvas_nodes = [
        canvas_scope,
        {
            "id": "child-1",
            "type": "actionNode",
            "data": {
                "parentContainerId": "scope-canvas-1",
                "region": "TRY",
                "nodeType": "DATA_SET_VARIABLE",
                "config": {"variable_name": "canvas_val", "expression": "'hello from scope'"}
            }
        },
        {
            "id": "child-2",
            "type": "actionNode",
            "data": {
                "parentContainerId": "scope-canvas-1",
                "region": "FINALLY",
                "nodeType": "DATA_SET_VARIABLE",
                "config": {"variable_name": "canvas_cleaned", "expression": "'true'"}
            }
        }
    ]
    ctx11 = {}
    status, out, err = execute_graph_step(canvas_scope, ctx11, {}, all_nodes=all_canvas_nodes)
    assert status == "COMPLETED", f"Scenario 11 failed: {err}"
    assert ctx11.get("canvas_val") == "hello from scope", "Child 1 was not executed via all_nodes"
    assert bool(ctx11.get("canvas_cleaned")), "Child 2 FINALLY was not executed via all_nodes"
    print("✓ Scenario 11: Canvas all_nodes hierarchy passed (Child nodes successfully resolved and executed).")

    print("\nALL 11 RUNTIME TRY/CATCH SCENARIOS PASSED WITH 100% SUCCESS!")

if __name__ == "__main__":
    run_tests()
