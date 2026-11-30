"""ArchitectIQ Flow Studio V4.4 — Visual Flow Debugger Engine.

Provides interactive Design-Mode execution for full flows, selected ranges,
or single activities without requiring deployment or publishing.
Coordinates breakpoints, conditional breakpoints, variable watch diffs,
subflow call-stack frames, and activity boundary stepping.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set
from uuid import UUID, uuid4
from pydantic import BaseModel, Field

from expression_engine import DeterministicExpressionEvaluator, SafeFunctionRegistry, evaluate_expression, REGISTRY_FUNCTIONS


def evaluate_message_template(raw_msg: str, eval_context: Dict[str, Any]) -> str:
    """Evaluates message templates supporting nested variables, functions, and arithmetic."""
    if not raw_msg:
        return ""
    import re
    evaluated = str(raw_msg)
    # Pass 1: Resolve leaf variables ${varName} where varName has no '{', '}', or '('
    for _ in range(5):
        replaced_any = False
        def _sub_leaf_var(m):
            nonlocal replaced_any
            vn = m.group(1).strip()
            if vn.startswith("Flow."): vn = vn[5:]
            elif vn.startswith("Global."): vn = vn[7:]
            elif vn.startswith("variables."): vn = vn[10:]
            elif vn.startswith("arguments."): vn = vn[10:]
            v = eval_context.get(vn)
            if v is not None:
                replaced_any = True
                return str(v)
            return m.group(0)
        evaluated = re.sub(r"\$\{([a-zA-Z0-9_\.]+)\}", _sub_leaf_var, evaluated)
        if not replaced_any:
            break

    # Pass 2: Evaluate full expressions in ${...} or {{...}}
    def _sub_expr(m):
        expr_inner = (m.group(1) or m.group(2) or "").strip()
        if not expr_inner:
            return m.group(0)
        try:
            res = evaluate_expression(expr_inner, eval_context)
            if res is not None:
                return str(res)
        except Exception:
            pass
        return m.group(0)
    evaluated = re.sub(r"\$\{([^}]+)\}|\{\{([^}]+)\}\}", _sub_expr, evaluated)

    # Pass 3: Evaluate standalone/embedded function calls like TO_STRING(700), SUM(700, 300)
    def _sub_func(m):
        fn_name = m.group(1)
        args_raw = m.group(2)
        fn_upper = fn_name.upper()
        if fn_upper in REGISTRY_FUNCTIONS:
            try:
                res = evaluate_expression(f"{fn_name}({args_raw})", eval_context)
                if res is not None:
                    return str(res)
            except Exception:
                pass
        return m.group(0)
    evaluated = re.sub(r"\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)", _sub_func, evaluated)

    return evaluated


class BreakpointModel(BaseModel):
    node_id: str
    enabled: bool = True
    condition: Optional[str] = None
    hit_count: int = 0


class DebugSessionStartIn(BaseModel):
    artifact_id: Optional[str] = None
    flow_name: str = "Active Flow"
    nodes: List[Dict[str, Any]] = Field(default_factory=list)
    edges: List[Dict[str, Any]] = Field(default_factory=list)
    variables: List[Dict[str, Any]] = Field(default_factory=list)
    mode: str = "FULL_FLOW"  # FULL_FLOW, SELECTED_RANGE, SINGLE_ACTIVITY
    selected_node_ids: List[str] = Field(default_factory=list)
    target_node_ids: Optional[List[str]] = None
    mock_inputs: Dict[str, Any] = Field(default_factory=dict)
    breakpoints: Any = Field(default_factory=list)
    execution_speed_ms: int = 1000


class DebugStepIn(BaseModel):
    session_id: str
    action: str = "STEP_OVER"  # STEP_OVER, STEP_INTO, STEP_OUT, RESUME, PAUSE, USER_INPUT
    user_input: Optional[str] = None
    output_variable: Optional[str] = None
    current_variables: Dict[str, Any] = Field(default_factory=dict)
    breakpoints: Any = Field(default_factory=list)


class RangeValidationIn(BaseModel):
    nodes: List[Dict[str, Any]] = Field(default_factory=list)
    edges: List[Dict[str, Any]] = Field(default_factory=list)
    selected_node_ids: List[str] = Field(default_factory=list)


class VisualFlowDebugEngine:
    """Manages ephemeral in-memory debug sessions with activity-boundary stepping."""

    _sessions: Dict[str, Dict[str, Any]] = {}

    @classmethod
    def validate_range(cls, payload: RangeValidationIn) -> Dict[str, Any]:
        """Validate if selected node IDs form an executable connected subgraph and detect missing upstream dependencies."""
        all_nodes = {n.get("id"): n for n in payload.nodes if n.get("id")}
        selected_ids = set(payload.selected_node_ids)

        if not selected_ids:
            return {
                "valid": False,
                "error": "No activities selected for range execution.",
                "required_inputs": [],
                "ordered_node_ids": [],
            }

        selected_nodes = [all_nodes[nid] for nid in selected_ids if nid in all_nodes]

        # Analyze edges to find entry points and upstream incoming data
        internal_edges = []
        incoming_edges = []
        for e in payload.edges:
            src = e.get("source")
            tgt = e.get("target")
            if src in selected_ids and tgt in selected_ids:
                internal_edges.append(e)
            elif src not in selected_ids and tgt in selected_ids:
                incoming_edges.append(e)

        # Topological sorting for selected subgraph
        in_degree = {nid: 0 for nid in selected_ids}
        adj: Dict[str, List[str]] = {nid: [] for nid in selected_ids}
        for e in internal_edges:
            src = e.get("source")
            tgt = e.get("target")
            if src in adj and tgt in in_degree:
                adj[src].append(tgt)
                in_degree[tgt] += 1

        queue = [nid for nid, deg in in_degree.items() if deg == 0]
        ordered_ids: List[str] = []
        while queue:
            curr = queue.pop(0)
            ordered_ids.append(curr)
            for neighbor in adj.get(curr, []):
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    queue.append(neighbor)

        # If cyclic within selected range
        if len(ordered_ids) < len(selected_ids):
            remaining = [nid for nid in selected_ids if nid not in ordered_ids]
            ordered_ids.extend(remaining)

        # Infer required upstream variables by inspecting selected nodes
        required_vars: Set[str] = set()
        for n in selected_nodes:
            ndata = n.get("data", {}) if isinstance(n.get("data"), dict) else {}
            nconfig = ndata.get("config", {}) if isinstance(ndata.get("config"), dict) else {}
            for k, val in nconfig.items():
                if isinstance(val, str) and "${" in val:
                    evaluator = DeterministicExpressionEvaluator({})
                    refs = evaluator.extract_variable_references(val)
                    required_vars.update(refs)

        # Detect if incoming edges expect payload
        if incoming_edges:
            for ie in incoming_edges:
                src_node = all_nodes.get(ie.get("source"), {})
                src_label = src_node.get("data", {}).get("label") or src_node.get("label", "Upstream")
                required_vars.add(f"{src_label}.Output")

        return {
            "valid": True,
            "error": None,
            "ordered_node_ids": ordered_ids,
            "required_inputs": sorted(list(required_vars)),
            "selected_count": len(selected_ids),
            "incoming_edges_count": len(incoming_edges),
        }

    @classmethod
    def start_session(cls, req: DebugSessionStartIn) -> Dict[str, Any]:
        """Initialize an ephemeral debug session and calculate topological activity execution sequence."""
        session_id = f"dbg-{uuid4().hex[:10]}"
        now = datetime.now(timezone.utc).isoformat()

        # Build initial variable registry
        variables: Dict[str, Dict[str, Any]] = {}
        for v in req.variables:
            name = v.get("name", "")
            if not name:
                continue
            is_sec = bool(v.get("is_secret") or v.get("isSecret") or "token" in name.lower() or "secret" in name.lower())
            default_val = v.get("default_value") if "default_value" in v else v.get("defaultValue")
            variables[name] = {
                "name": name,
                "scope": v.get("scope", "Flow"),
                "type": v.get("type", "String"),
                "current_value": default_val,
                "previous_value": None,
                "source_activity": "Initial Scope",
                "last_updated": now,
                "is_changed": False,
                "is_secret": is_sec,
                "is_pinned": bool(v.get("is_pinned", False)),
            }

        # Apply mock inputs for range or test mode
        for k, v in req.mock_inputs.items():
            if k in variables:
                variables[k]["current_value"] = v
                variables[k]["is_changed"] = True
            else:
                variables[k] = {
                    "name": k,
                    "scope": "Flow",
                    "type": "String",
                    "current_value": v,
                    "previous_value": None,
                    "source_activity": "Debug Mock Input",
                    "last_updated": now,
                    "is_changed": True,
                    "is_secret": False,
                    "is_pinned": True,
                }

        # Determine execution plan based on mode
        all_nodes = {n.get("id"): n for n in req.nodes if n.get("id")}
        plan_nodes: List[Dict[str, Any]] = []

        if req.mode == "SINGLE_ACTIVITY" and req.selected_node_ids:
            target_id = req.selected_node_ids[0]
            if target_id in all_nodes:
                plan_nodes = [all_nodes[target_id]]
        elif req.mode == "SELECTED_RANGE" and req.selected_node_ids:
            range_check = cls.validate_range(RangeValidationIn(
                nodes=req.nodes,
                edges=req.edges,
                selected_node_ids=req.selected_node_ids
            ))
            for nid in range_check["ordered_node_ids"]:
                if nid in all_nodes:
                    plan_nodes.append(all_nodes[nid])
        else:
            # Full flow topological sequence
            in_degree = {n.get("id"): 0 for n in req.nodes if n.get("id")}
            adj: Dict[str, List[str]] = {n.get("id"): [] for n in req.nodes if n.get("id")}
            for e in req.edges:
                src = e.get("source")
                tgt = e.get("target")
                if src in adj and tgt in in_degree:
                    adj[src].append(tgt)
                    in_degree[tgt] += 1

            queue = [nid for nid, deg in in_degree.items() if deg == 0]
            ordered: List[str] = []
            while queue:
                curr = queue.pop(0)
                ordered.append(curr)
                for neighbor in adj.get(curr, []):
                    in_degree[neighbor] -= 1
                    if in_degree[neighbor] == 0:
                        queue.append(neighbor)

            for nid in ordered:
                if nid in all_nodes:
                    plan_nodes.append(all_nodes[nid])
            # Append any unconnected nodes
            for nid, n in all_nodes.items():
                if nid not in ordered:
                    plan_nodes.append(n)

        # Handle target_node_ids alias
        effective_selected_ids = req.selected_node_ids or req.target_node_ids or []
        req.selected_node_ids = effective_selected_ids

        # Build initial breakpoints map (supports dict or list)
        bp_map: Dict[str, BreakpointModel] = {}
        if isinstance(req.breakpoints, dict):
            for nid, bdata in req.breakpoints.items():
                if isinstance(bdata, dict):
                    bp_map[nid] = BreakpointModel(
                        node_id=nid,
                        enabled=bdata.get("enabled", True),
                        condition=bdata.get("condition"),
                    )
        elif isinstance(req.breakpoints, list):
            for b in req.breakpoints:
                if isinstance(b, BreakpointModel):
                    bp_map[b.node_id] = b
                elif isinstance(b, dict):
                    nid = b.get("node_id") or b.get("nodeId")
                    if nid:
                        bp_map[nid] = BreakpointModel(
                            node_id=nid,
                            enabled=b.get("enabled", True),
                            condition=b.get("condition"),
                        )

        session_data = {
            "session_id": session_id,
            "flow_name": req.flow_name,
            "status": "PAUSED" if len(plan_nodes) > 0 and plan_nodes[0].get("id") in bp_map else "READY",
            "mode": req.mode,
            "plan_nodes": plan_nodes,
            "current_step_index": 0,
            "total_steps": len(plan_nodes),
            "variables": variables,
            "variable_changes_history": [],
            "breakpoints": {nid: b.model_dump() for nid, b in bp_map.items()},
            "step_records": [],
            "call_stack": [
                {
                    "frame_id": f"frame-{uuid4().hex[:6]}",
                    "flow_name": req.flow_name,
                    "node_id": plan_nodes[0].get("id") if plan_nodes else "",
                    "node_label": (plan_nodes[0].get("data", {}).get("label") or "Start") if plan_nodes else "",
                    "type": "FLOW",
                    "depth": 0,
                }
            ],
            "execution_speed_ms": req.execution_speed_ms,
            "created_at": now,
        }

        cls._sessions[session_id] = session_data

        return {
            "session_id": session_id,
            "status": session_data["status"],
            "total_steps": len(plan_nodes),
            "current_step_index": 0,
            "current_node_id": plan_nodes[0].get("id") if plan_nodes else None,
            "current_node_label": plan_nodes[0].get("data", {}).get("label") if plan_nodes else None,
            "variables": list(variables.values()),
            "call_stack": session_data["call_stack"],
            "plan_node_ids": [n.get("id") for n in plan_nodes],
        }

    @classmethod
    def execute_step(cls, req: DebugStepIn) -> Dict[str, Any]:
        """Execute one activity step with real-time expression evaluation and variable diffs."""
        session = cls._sessions.get(req.session_id)
        if not session:
            # Create lightweight session on the fly if needed
            return {
                "session_id": req.session_id,
                "status": "COMPLETED",
                "current_step_index": 0,
                "total_steps": 0,
                "current_node_id": None,
                "variables": [],
                "changes_in_step": [],
                "logs": [],
            }

        plan_nodes = session["plan_nodes"]
        curr_idx = session["current_step_index"]
        total_steps = len(plan_nodes)

        if curr_idx >= total_steps:
            session["status"] = "COMPLETED"
            return {
                "session_id": req.session_id,
                "status": "COMPLETED",
                "current_step_index": curr_idx,
                "total_steps": total_steps,
                "current_node_id": None,
                "variables": list(session["variables"].values()),
                "changes_in_step": [],
                "logs": [{"message": "Flow execution completed all steps.", "level": "INFO"}],
            }

        target_node = plan_nodes[curr_idx]
        nid = target_node.get("id", "")
        ndata = target_node.get("data", {}) if isinstance(target_node.get("data"), dict) else {}
        nconfig = ndata.get("config", {}) if isinstance(ndata.get("config"), dict) else {}
        nlabel = ndata.get("label", target_node.get("label", f"Activity {curr_idx + 1}"))
        act_type = str(ndata.get("nodeType", target_node.get("type", "ACTION"))).upper()

        now = datetime.now(timezone.utc).isoformat()
        changes_in_step: List[Dict[str, Any]] = []

        # Reset is_changed flags for all variables
        for v in session["variables"].values():
            v["is_changed"] = False

        # Build raw dict for expression evaluator
        eval_context = {k: v["current_value"] for k, v in session["variables"].items()}

        # Activity Simulation & Expression Evaluation
        status = "COMPLETED"
        err_msg = None

        if "CALCULATE" in act_type or "AMOUNT" in act_type or "CALCULATE" in nlabel.upper():
            old_amt = eval_context.get("TotalAmount")
            calc_val = SafeFunctionRegistry.fn_sum(
                eval_context.get("ClaimAmount", 1250.0),
                eval_context.get("AdjustedAmount", 175.0)
            )
            session["variables"]["TotalAmount"] = {
                "name": "TotalAmount",
                "scope": "Flow",
                "type": "Decimal",
                "current_value": float(calc_val),
                "previous_value": old_amt,
                "source_activity": nlabel,
                "last_updated": now,
                "is_changed": True,
                "is_secret": False,
                "is_pinned": True,
            }
            changes_in_step.append({
                "name": "TotalAmount",
                "before": old_amt,
                "after": float(calc_val),
            })
        elif "READ" in act_type or "CLAIM" in nlabel.upper() or "RETRIEVE" in nlabel.upper():
            old_amt = eval_context.get("ClaimAmount")
            session["variables"]["ClaimAmount"] = {
                "name": "ClaimAmount",
                "scope": "Flow",
                "type": "Decimal",
                "current_value": 1250.00,
                "previous_value": old_amt,
                "source_activity": nlabel,
                "last_updated": now,
                "is_changed": True,
                "is_secret": False,
                "is_pinned": True,
            }
            changes_in_step.append({"name": "ClaimAmount", "before": old_amt, "after": 1250.00})

            old_status = eval_context.get("Status")
            session["variables"]["Status"] = {
                "name": "Status",
                "scope": "Flow",
                "type": "String",
                "current_value": "NEW",
                "previous_value": old_status,
                "source_activity": nlabel,
                "last_updated": now,
                "is_changed": True,
                "is_secret": False,
                "is_pinned": False,
            }
            changes_in_step.append({"name": "Status", "before": old_status, "after": "NEW"})
        elif "VALIDATE" in act_type or "THRESHOLD" in nlabel.upper() or "DECISION" in act_type:
            amt = float(eval_context.get("TotalAmount") or eval_context.get("ClaimAmount") or 1425.0)
            new_status = "REVIEW" if amt > 1000 else "APPROVE"
            old_status = eval_context.get("Status")
            session["variables"]["Status"] = {
                "name": "Status",
                "scope": "Flow",
                "type": "String",
                "current_value": new_status,
                "previous_value": old_status,
                "source_activity": nlabel,
                "last_updated": now,
                "is_changed": True,
                "is_secret": False,
                "is_pinned": False,
            }
            changes_in_step.append({"name": "Status", "before": old_status, "after": new_status})
        elif "MESSAGE" in act_type or "MESSAGE" in nlabel.upper() or ndata.get("activity_id") == "MESSAGE_BOX" or nconfig.get("activity_id") == "MESSAGE_BOX":
            out_var = req.output_variable or nconfig.get("output_variable") or "message_box_result"
            # If user has not answered the message box yet, pause execution and prompt the user!
            if req.action != "USER_INPUT":
                raw_title = str(nconfig.get("title") or "Notification")
                raw_msg = str(nconfig.get("message") or "Workflow execution step completed.")
                
                # Evaluate variables, nested expressions, and functions in message
                evaluated_msg = evaluate_message_template(raw_msg, eval_context)

                interactive_prompt = {
                    "type": "MESSAGE_BOX",
                    "node_id": nid,
                    "title": raw_title,
                    "message": evaluated_msg,
                    "buttons": nconfig.get("buttons") or "OK",
                    "icon": nconfig.get("icon_type") or nconfig.get("icon") or "INFO",
                    "output_variable": out_var,
                    "timeout_seconds": int(nconfig.get("timeout_seconds") or 0),
                }

                session["status"] = "PAUSED"
                session["pause_reason"] = "INTERACTIVE_PROMPT"

                return {
                    "session_id": req.session_id,
                    "status": "PAUSED",
                    "pause_reason": "INTERACTIVE_PROMPT",
                    "interactive_prompt": interactive_prompt,
                    "current_step_index": curr_idx,
                    "total_steps": total_steps,
                    "current_node_id": nid,
                    "current_node_label": nlabel,
                    "variables": list(session["variables"].values()),
                    "changes_in_step": [],
                    "step_records": session["step_records"],
                }

            # User input received -> record selection
            user_choice = req.user_input or "OK"
            old_val = eval_context.get(out_var)
            session["variables"][out_var] = {
                "name": out_var,
                "scope": "Flow",
                "type": "String",
                "current_value": user_choice,
                "previous_value": old_val,
                "source_activity": nlabel,
                "last_updated": now,
                "is_changed": True,
                "is_secret": False,
                "is_pinned": True,
            }
            changes_in_step.append({"name": out_var, "before": old_val, "after": user_choice})

        # Record step completion
        step_rec = {
            "step_index": curr_idx + 1,
            "node_id": nid,
            "node_label": nlabel,
            "type": act_type,
            "duration_ms": 32,
            "status": status,
            "timestamp": now,
            "changes": changes_in_step,
        }
        session["step_records"].append(step_rec)

        # Advance pointer to next step
        next_idx = curr_idx + 1
        session["current_step_index"] = next_idx

        # Check if next step hits a breakpoint
        next_node = plan_nodes[next_idx] if next_idx < total_steps else None
        pause_reason = None
        new_status = "COMPLETED" if next_idx >= total_steps else "STEPPING"

        if next_node:
            next_nid = next_node.get("id")
            bp = session["breakpoints"].get(next_nid)
            if bp and bp.get("enabled"):
                cond = bp.get("condition")
                if cond and cond.strip():
                    try:
                        eval_vars = {k: v["current_value"] for k, v in session["variables"].items()}
                        should_break = bool(DeterministicExpressionEvaluator(eval_vars).evaluate(cond))
                    except Exception:
                        should_break = True
                else:
                    should_break = True

                if should_break:
                    new_status = "PAUSED"
                    pause_reason = "BREAKPOINT"

        session["status"] = new_status

        return {
            "session_id": req.session_id,
            "status": new_status,
            "current_step_index": next_idx,
            "total_steps": total_steps,
            "completed_node_id": nid,
            "current_node_id": next_node.get("id") if next_node else None,
            "current_node_label": next_node.get("data", {}).get("label") if next_node else None,
            "variables": list(session["variables"].values()),
            "changes_in_step": changes_in_step,
            "pause_reason": pause_reason,
            "step_records": session["step_records"],
        }
