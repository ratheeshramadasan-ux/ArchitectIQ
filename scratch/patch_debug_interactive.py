with open('apps/api/debug_engine.py', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Update DebugStepIn schema
old_step_in = """class DebugStepIn(BaseModel):
    session_id: str
    action: str = "STEP_OVER"  # STEP_OVER, STEP_INTO, STEP_OUT, RESUME, PAUSE
    current_variables: Dict[str, Any] = Field(default_factory=dict)
    breakpoints: List[BreakpointModel] = Field(default_factory=list)"""

new_step_in = """class DebugStepIn(BaseModel):
    session_id: str
    action: str = "STEP_OVER"  # STEP_OVER, STEP_INTO, STEP_OUT, RESUME, PAUSE, USER_INPUT
    user_input: Optional[str] = None
    output_variable: Optional[str] = None
    current_variables: Dict[str, Any] = Field(default_factory=dict)
    breakpoints: Any = Field(default_factory=list)"""

if old_step_in in code:
    code = code.replace(old_step_in, new_step_in)
    print("Updated DebugStepIn schema.")
else:
    print("Warning: old_step_in not found.")

# 2. Check for message box activity and pause if no user_input
old_msg_block = """        elif "MESSAGE" in act_type:
            # Result variable for Message Box
            out_var = nconfig.get("output_variable", "message_box_result")
            session["variables"][out_var] = {
                "name": out_var,
                "scope": "Flow",
                "type": "String",
                "current_value": "OK",
                "previous_value": eval_context.get(out_var),
                "source_activity": nlabel,
                "last_updated": now,
                "is_changed": True,
                "is_secret": False,
                "is_pinned": False,
            }
            changes_in_step.append({"name": out_var, "before": eval_context.get(out_var), "after": "OK"})"""

new_msg_block = """        elif "MESSAGE" in act_type or "MESSAGE" in nlabel.upper() or ndata.get("activity_id") == "MESSAGE_BOX" or nconfig.get("activity_id") == "MESSAGE_BOX":
            out_var = req.output_variable or nconfig.get("output_variable") or "message_box_result"
            # If user has not answered the message box yet, pause execution and prompt the user!
            if req.action != "USER_INPUT":
                raw_title = str(nconfig.get("title") or "Notification")
                raw_msg = str(nconfig.get("message") or "Workflow execution step completed.")
                
                # Evaluate variables in message
                import re
                def _sub_var(m):
                    vn = m.group(1).strip()
                    if vn.startswith("Flow."): vn = vn[5:]
                    elif vn.startswith("Global."): vn = vn[7:]
                    v = eval_context.get(vn)
                    return str(v) if v is not None else m.group(0)
                evaluated_msg = re.sub(r"\\$\\{([^}]+)\\}", _sub_var, raw_msg)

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
            changes_in_step.append({"name": out_var, "before": old_val, "after": user_choice})"""

if old_msg_block in code:
    code = code.replace(old_msg_block, new_msg_block)
    print("Replaced old_msg_block with interactive prompt logic.")
else:
    print("Warning: old_msg_block not found.")

with open('apps/api/debug_engine.py', 'w', encoding='utf-8') as f:
    f.write(code)

print("Finished updating apps/api/debug_engine.py")
