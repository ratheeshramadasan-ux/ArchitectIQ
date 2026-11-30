import sys, os
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from alembic.config import Config
from alembic import command
from database import SessionLocal
from sqlalchemy import text

cfg = Config("apps/api/alembic.ini")
cfg.set_main_option("script_location", "apps/api/migrations")

db = SessionLocal()

print("1. Downgrading to m186_canonical_environments...")
command.downgrade(cfg, "m186_canonical_environments")
v = db.execute(text("SELECT version_num FROM alembic_version")).scalar()
print("Alembic version after downgrade:", v)
assert v == "m186_canonical_environments"

# Verify tables were dropped safely
exists = db.execute(text("SELECT count(*) FROM information_schema.tables WHERE table_name = 'registry_packages'")).scalar()
print("registry_packages exists after downgrade?", exists > 0)
assert exists == 0, "registry_packages should not exist after downgrade"

print("2. Upgrading back to m187 (head)...")
command.upgrade(cfg, "head")
v2 = db.execute(text("SELECT version_num FROM alembic_version")).scalar()
print("Alembic version after upgrade:", v2)
assert v2 == "m187_universal_activity_registry"

exists2 = db.execute(text("SELECT count(*) FROM information_schema.tables WHERE table_name = 'registry_packages'")).scalar()
print("registry_packages exists after upgrade?", exists2 > 0)
assert exists2 > 0, "registry_packages should exist after upgrade"

print("Rollback and Re-upgrade VERIFIED 100% CLEAN!")
