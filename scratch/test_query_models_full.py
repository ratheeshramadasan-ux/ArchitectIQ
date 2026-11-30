import sys
from dotenv import load_dotenv

load_dotenv('apps/api/.env')
sys.path.append('apps/api')
from database import SessionLocal
import models

db = SessionLocal()
try:
    tenants = db.query(models.Tenant).all()
    print("Tenants in DB:", len(tenants), [t.name for t in tenants])
    folders = db.query(models.Folder).all()
    print("Folders in DB:", len(folders), [(f.id, f.name, f.parent_folder_id) for f in folders])
    projects = db.query(models.Project).all()
    print("Projects in DB:", len(projects), [(p.id, p.name) for p in projects])
    wfs = db.query(models.WorkflowDefinition).all()
    print("Workflows in DB:", len(wfs), [(w.id, w.name, w.status) for w in wfs])
    agents = db.query(models.AIAgent).all()
    print("Agents in DB:", len(agents), [(a.id, a.name) for a in agents])
    doc_schemas = db.query(models.DocumentSchema).all()
    print("Document Schemas in DB:", len(doc_schemas), [(d.id, d.name) for d in doc_schemas])
    creds = db.query(models.CredentialReference).all()
    print("Credentials in DB:", len(creds), [(c.id, c.name, c.vault_path) for c in creds])
    conns = db.query(models.Connector).all()
    print("Connectors in DB:", len(conns), [(c.id, c.name, c.connector_type) for c in conns])
finally:
    db.close()
