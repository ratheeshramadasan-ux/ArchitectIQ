import sys
import os

sys.path.insert(0, os.path.abspath("apps/api"))
from alembic.config import Config
from alembic import command

cfg = Config("apps/api/alembic.ini")
cfg.set_main_option("script_location", "apps/api/migrations")
command.upgrade(cfg, "head")
print("Alembic upgrade completed successfully!")
