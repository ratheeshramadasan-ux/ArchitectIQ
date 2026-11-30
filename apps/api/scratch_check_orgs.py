import os
from sqlalchemy import create_engine, text

engine = create_engine(os.environ['DATABASE_URL'])
with engine.connect() as conn:
    folders = conn.execute(text("SELECT id, name, tenant_id, environment_name, parent_folder_id FROM folders")).mappings().all()
    print(f"Total folders: {len(folders)}")
    for f in folders:
        t = conn.execute(text("SELECT name FROM tenants WHERE id = :tid"), {"tid": f["tenant_id"]}).scalar()
        print(f"Folder: {f['name']} | Env: {f['environment_name']} | Tenant: {t}")
