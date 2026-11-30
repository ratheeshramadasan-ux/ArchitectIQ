import sys, os
url = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['DATABASE_URL'] = url
os.environ['APP_DATABASE_URL'] = url
os.environ['IAM_DATABASE_URL'] = url
os.environ['AUDIT_DATABASE_URL'] = url
sys.path.insert(0, os.path.abspath('apps/api'))

from alembic.config import Config
from alembic import command

alembic_cfg = Config('apps/api/alembic.ini')
alembic_cfg.set_main_option('script_location', 'apps/api/migrations')
command.upgrade(alembic_cfg, 'head')
print('Alembic upgraded to head successfully!')
