from uuid import UUID
from database import SessionLocal
from models import WorkflowDefinition, AIAgent, DocumentSchema, CaptureSession, Project, Folder, Tenant

db = SessionLocal()
try:
    print('Querying real entities:')
    wfs = db.query(WorkflowDefinition).limit(5).all()
    print('Workflows:', [(w.id, w.name, str(w.tenant_id)) for w in wfs])

    agents = db.query(AIAgent).limit(5).all()
    print('Agents:', [(a.id, a.name, str(a.tenant_id)) for a in agents])

    schemas = db.query(DocumentSchema).limit(5).all()
    print('Document Schemas:', [(s.id, s.name, str(s.tenant_id)) for s in schemas])

    captures = db.query(CaptureSession).limit(5).all()
    print('Capture Sessions:', [(c.id, c.session_name, str(c.tenant_id)) for c in captures])
finally:
    db.close()
