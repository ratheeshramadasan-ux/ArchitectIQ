import re

with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
    code = f.read()

# Replacement for query_artifacts, preferences, execute, runs
target = '''@router.get("/artifacts")
def query_artifacts(
    studio_id: Optional[str] = Query(None, description="Filter by studio (flow, agent, document, etc.)"),
    project_id: Optional[str] = Query(None, description="Filter by project"),
    kind: Optional[str] = Query(None, description="Filter by artifact kind"),
    search: Optional[str] = Query(None, description="Search term in name or description"),
):
    """Query canonical artifacts across all 8 Studios with organizational filtering."""
    results = CANONICAL_ARTIFACTS
    if studio_id:
        results = [a for a in results if a.get("studio_id") == studio_id.lower()]
    if project_id:
        results = [a for a in results if a.get("project_id") == project_id]
    if kind:
        results = [a for a in results if a.get("kind") == kind]
    if search:
        s = search.lower()
        results = [
            a for a in results
            if s in a.get("name", "").lower() or s in a.get("description", "").lower()
        ]
    return {"artifacts": results, "total": len(results)}'''

replacement = '''@router.get("/activities")
def list_canonical_activities(
    category: Optional[str] = Query(None, description="Category filter"),
    search: Optional[str] = Query(None, description="Search keyword in name or description"),
):
    """Retrieve canonical 134-activity registry across 12 standard categories."""
    activities = ACTIVITIES_CATALOG
    if category and category.upper() != "ALL":
        activities = [a for a in activities if a.category.lower() == category.lower()]
    if search:
        s = search.lower()
        activities = [a for a in activities if s in a.name.lower() or s in a.description.lower() or s in a.id.lower()]
    return {
        "activities": [a.model_dump() for a in activities],
        "total": len(activities),
        "categories": [
            "Triggers & Events", "Control Flow", "Time & Waiting", "Data & Mapping",
            "Integrations", "AI & Agents", "Documents", "Human Tasks",
            "Desktop & Browser", "Reliability & Security", "Development & Testing", "Reusable Modules"
        ]
    }


@router.get("/activities/{activity_id}")
def get_canonical_activity(activity_id: str):
    """Retrieve full contract and schema definition for an activity."""
    act = get_activity_by_id(activity_id)
    if not act:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Activity '{activity_id}' not found")
    return act.model_dump()


@router.get("/artifacts")
def query_artifacts(
    tenant_id: Optional[UUID] = Query(None, description="Active tenant ID"),
    studio_id: Optional[str] = Query(None, description="Filter by studio (flow, agent, document, etc.)"),
    project_id: Optional[str] = Query(None, description="Filter by project"),
    kind: Optional[str] = Query(None, description="Filter by artifact kind"),
    search: Optional[str] = Query(None, description="Search term in name or description"),
    include_demo: bool = Query(False, description="Whether to include explicitly labeled demo datasets"),
):
    """Query genuine persisted artifacts across all 8 Studios from real PostgreSQL database."""
    results: List[Dict[str, Any]] = []
    
    # 1. Query real database entities with provenance
    try:
        db = SessionLocal()
        try:
            # Query Workflows
            if not studio_id or studio_id.lower() == "flow":
                q_wf = db.query(WorkflowDefinition)
                if tenant_id:
                    q_wf = q_wf.filter(WorkflowDefinition.tenant_id == tenant_id)
                for w in q_wf.limit(50).all():
                    results.append({
                        "id": str(w.id),
                        "studio_id": "flow",
                        "kind": "flow",
                        "name": w.name,
                        "version": 1,
                        "status": w.status,
                        "folder_path": "/Workflows",
                        "description": w.description or "Automated workflow definition.",
                        "tenant_id": str(w.tenant_id),
                        "project_id": str(w.project_id) if w.project_id else None,
                        "provenance": {
                            "data_source": "db:workflow_definitions",
                            "record_id": str(w.id),
                            "tenant_id": str(w.tenant_id),
                            "lifecycle_status": w.status,
                            "is_demo": False,
                        }
                    })

            # Query AI Agents
            if not studio_id or studio_id.lower() == "agent":
                q_agent = db.query(AIAgent)
                if tenant_id:
                    q_agent = q_agent.filter(AIAgent.tenant_id == tenant_id)
                for a in q_agent.limit(50).all():
                    results.append({
                        "id": str(a.id),
                        "studio_id": "agent",
                        "kind": "agent",
                        "name": a.name,
                        "version": a.version or 1,
                        "status": a.status or "ACTIVE",
                        "folder_path": "/Agents",
                        "description": a.system_prompt[:80] if a.system_prompt else "Autonomous AI agent.",
                        "tenant_id": str(a.tenant_id),
                        "project_id": str(a.project_id) if a.project_id else None,
                        "provenance": {
                            "data_source": "db:ai_agents",
                            "record_id": str(a.id),
                            "tenant_id": str(a.tenant_id),
                            "lifecycle_status": a.status or "ACTIVE",
                            "is_demo": False,
                        }
                    })

            # Query Document Schemas
            if not studio_id or studio_id.lower() == "document":
                q_doc = db.query(DocumentSchema)
                if tenant_id:
                    q_doc = q_doc.filter(DocumentSchema.tenant_id == tenant_id)
                for d in q_doc.limit(50).all():
                    results.append({
                        "id": str(d.id),
                        "studio_id": "document",
                        "kind": "document_schema",
                        "name": d.name,
                        "version": 1,
                        "status": "ACTIVE",
                        "folder_path": "/Schemas",
                        "description": "Document extraction schema.",
                        "tenant_id": str(d.tenant_id),
                        "project_id": str(d.project_id) if d.project_id else None,
                        "provenance": {
                            "data_source": "db:document_schemas",
                            "record_id": str(d.id),
                            "tenant_id": str(d.tenant_id),
                            "lifecycle_status": "ACTIVE",
                            "is_demo": False,
                        }
                    })

            # Query Capture Sessions
            if not studio_id or studio_id.lower() == "capture":
                q_cap = db.query(CaptureSession)
                if tenant_id:
                    q_cap = q_cap.filter(CaptureSession.tenant_id == tenant_id)
                for c in q_cap.limit(50).all():
                    results.append({
                        "id": str(c.id),
                        "studio_id": "capture",
                        "kind": "capture_session",
                        "name": getattr(c, "name", f"Capture Session {str(c.id)[:8]}"),
                        "version": 1,
                        "status": "ACTIVE",
                        "folder_path": "/Captures",
                        "description": "Desktop UIA process capture sequence.",
                        "tenant_id": str(c.tenant_id),
                        "project_id": str(c.project_id) if c.project_id else None,
                        "provenance": {
                            "data_source": "db:capture_sessions",
                            "record_id": str(c.id),
                            "tenant_id": str(c.tenant_id),
                            "lifecycle_status": "ACTIVE",
                            "is_demo": False,
                        }
                    })

            # Query Reusable Modules
            if not studio_id or studio_id.lower() == "flow":
                q_reg = db.query(FlowRegistryItem)
                for r in q_reg.limit(50).all():
                    results.append({
                        "id": str(r.id),
                        "studio_id": "flow",
                        "kind": "reusable_module",
                        "name": r.name,
                        "version": 1,
                        "status": "PUBLISHED",
                        "folder_path": "/Modules",
                        "description": r.description or "Shared enterprise reusable subflow module.",
                        "tenant_id": str(r.tenant_id),
                        "provenance": {
                            "data_source": "db:flow_registry_items",
                            "record_id": str(r.id),
                            "tenant_id": str(r.tenant_id),
                            "lifecycle_status": "PUBLISHED",
                            "is_demo": False,
                        }
                    })
        finally:
            db.close()
    except Exception as e:
        print(f"Error querying db artifacts: {e}")

    # 2. If no tenant records exist or include_demo is True, provide explicitly labeled DEMO records
    if len(results) == 0 or include_demo:
        for ca in CANONICAL_ARTIFACTS:
            demo_item = dict(ca)
            demo_item["name"] = f"[DEMO] {ca['name']}"
            demo_item["provenance"] = {
                "data_source": "demo_environment:canonical_seeds",
                "record_id": ca["id"],
                "tenant_id": "demo-tenant-isolated",
                "lifecycle_status": ca.get("status", "DRAFT"),
                "is_demo": True,
            }
            results.append(demo_item)

    # 3. Apply filters
    if studio_id:
        results = [a for a in results if a.get("studio_id") == studio_id.lower()]
    if project_id:
        results = [a for a in results if a.get("project_id") == project_id]
    if kind:
        results = [a for a in results if a.get("kind") == kind]
    if search:
        s = search.lower()
        results = [
            a for a in results
            if s in a.get("name", "").lower() or s in a.get("description", "").lower()
        ]
    return {"artifacts": results, "total": len(results)}'''

if target in code:
    code = code.replace(target, replacement, 1)
    print("Replaced query_artifacts and added activities endpoints")
elif target.replace('\n', '\r\n') in code:
    code = code.replace(target.replace('\n', '\r\n'), replacement.replace('\n', '\r\n'), 1)
    print("Replaced query_artifacts CRLF")
else:
    print("Target for query_artifacts not found")

with open('apps/api/universal_designer.py', 'w', encoding='utf-8') as f:
    f.write(code)
