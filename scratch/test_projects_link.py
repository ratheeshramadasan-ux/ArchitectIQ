import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'apps' / 'api'))

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from models import Project, User, ReleasePackage, WorkflowDeployment

engine = create_engine('postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test')
with Session(engine) as session:
    projs = session.scalars(select(Project)).all()
    for p in projs:
        if 'Claims' in p.name or 'Provider' in p.name:
            print('Project:', p.name, 'type:', p.project_type, 'owner_id:', p.owner_id)
            rels = session.scalars(select(ReleasePackage).where(ReleasePackage.project_id == p.id)).all()
            print('  Releases:', [r.release_tag for r in rels])
            deps = session.scalars(select(WorkflowDeployment).where(WorkflowDeployment.project_id == p.id)).all()
            print('  Deployments:', [(str(d.environment_id), d.status, d.workflow_version) for d in deps])
    users = session.scalars(select(User)).all()
    print('Users in DB:', [(str(u.id), u.display_name) for u in users])
