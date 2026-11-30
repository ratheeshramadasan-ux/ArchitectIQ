with open('apps/api/debug_engine.py', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Update DebugSessionStartIn schema
old_schema = """class DebugSessionStartIn(BaseModel):
    artifact_id: Optional[str] = None
    flow_name: str = "Active Flow"
    nodes: List[Dict[str, Any]] = Field(default_factory=list)
    edges: List[Dict[str, Any]] = Field(default_factory=list)
    variables: List[Dict[str, Any]] = Field(default_factory=list)
    mode: str = "FULL_FLOW"  # FULL_FLOW, SELECTED_RANGE, SINGLE_ACTIVITY
    selected_node_ids: List[str] = Field(default_factory=list)
    mock_inputs: Dict[str, Any] = Field(default_factory=dict)
    breakpoints: List[BreakpointModel] = Field(default_factory=list)
    execution_speed_ms: int = 1000"""

new_schema = """class DebugSessionStartIn(BaseModel):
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
    execution_speed_ms: int = 1000"""

code = code.replace(old_schema, new_schema)

# 2. Update breakpoint normalization in start_session
old_bp = """        # Build initial breakpoints map
        bp_map = {b.node_id: b for b in req.breakpoints}"""

new_bp = """        # Handle target_node_ids alias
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
                        )"""

code = code.replace(old_bp, new_bp)

# 3. Update session_data breakpoints serialization
old_ser = '"breakpoints": {b.node_id: b.model_dump() for b in req.breakpoints},'
new_ser = '"breakpoints": {nid: b.model_dump() for nid, b in bp_map.items()},'
code = code.replace(old_ser, new_ser)

with open('apps/api/debug_engine.py', 'w', encoding='utf-8') as f:
    f.write(code)

print("Updated apps/api/debug_engine.py")

# 4. Update stop endpoint in universal_designer.py
with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
    ud = f.read()

old_stop = """@router.post("/debug/stop")
def stop_debug_session(session_id: str = Query(...)):
    \"\"\"Safely terminate an active debug session without altering production state.\"\"\"
    return {"session_id": session_id, "status": "STOPPED"}"""

new_stop = """@router.post("/debug/stop")
def stop_debug_session(session_id: Optional[str] = Query(None), body: Optional[Dict[str, Any]] = None):
    \"\"\"Safely terminate an active debug session without altering production state.\"\"\"
    sid = session_id or (body.get("session_id") if isinstance(body, dict) else None)
    return {"session_id": sid, "status": "STOPPED"}"""

ud = ud.replace(old_stop, new_stop)

with open('apps/api/universal_designer.py', 'w', encoding='utf-8') as f:
    f.write(ud)

print("Updated apps/api/universal_designer.py")
