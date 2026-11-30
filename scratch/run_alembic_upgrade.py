import sys, os
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from alembic.config import Config
from alembic import command

cfg = Config("apps/api/alembic.ini")
cfg.set_main_option("script_location", "apps/api/migrations")

print("Applying alembic upgrade head (m187)...")
command.upgrade(cfg, "head")
print("Successfully applied m187_universal_activity_registry!")
