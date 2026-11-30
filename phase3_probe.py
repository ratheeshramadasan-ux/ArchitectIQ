import os, sys, json
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

EXPECTED={'DATABASE_URL':'architectiq','APP_DATABASE_URL':'architectiq_app','IAM_DATABASE_URL':'architectiq_iam_login','AUDIT_DATABASE_URL':'architectiq_audit_writer'}
TARGET='architectiq_api_test'
results=[]
def emit(status,name,detail):
    results.append({'status':status,'check':name,'detail':detail})
    print(f'{status} | {name} | {detail}',flush=True)
def fail(name,detail):
    emit('BLOCKED',name,detail)
    print('RESULT_JSON='+json.dumps(results),flush=True)
    sys.exit(2)
if os.environ.get('ARCHITECTIQ_PHASE3_PROBE')!='1': fail('marker','Missing explicit phase3 marker')
urls={}
for key,user in EXPECTED.items():
    raw=os.environ.get(key)
    if not raw: fail(key,'Missing URL')
    try: url=make_url(raw)
    except Exception: fail(key,'Invalid URL')
    if url.database!='architectiq_test' or url.username!=user: fail(key,'Unexpected source database or role')
    urls[key]=url.set(host='architectiq-postgres',port=5432,database=TARGET)
for key,url in urls.items():
    os.environ[key]=url.render_as_string(hide_password=False)
    emit('PASS',key,f'Redirected to {TARGET} as {url.username}')
# No application imports, no migrations, no HTTP, no subprocesses.
for key,url in urls.items():
    try:
        engine=create_engine(url,connect_args={'connect_timeout':5})
        with engine.connect() as connection:
            connection.exec_driver_sql('BEGIN READ ONLY')
            db,role=connection.execute(text('SELECT current_database(), current_user')).one()
            if db!=TARGET or role!=EXPECTED[key]: fail(key,'SQL connection identity mismatch')
            emit('PASS','identity_'+key,f'{db} / {role}')
            connection.rollback()
        engine.dispose()
    except Exception as e: fail('identity_'+key,f'{type(e).__name__}: {str(e)[:160]}')
try:
    engine=create_engine(urls['DATABASE_URL'],connect_args={'connect_timeout':5})
    with engine.connect() as c:
        c.exec_driver_sql('BEGIN READ ONLY')
        revision=c.execute(text('SELECT version_num FROM alembic_version')).scalar_one()
        rows=c.execute(text('''SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity,COUNT(p.policyname) AS policies
            FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
            LEFT JOIN pg_policies p ON p.schemaname=n.nspname AND p.tablename=c.relname
            WHERE n.nspname='public' AND c.relkind IN ('r','p') AND c.relname LIKE 'capture_%'
            GROUP BY c.relname,c.relrowsecurity,c.relforcerowsecurity ORDER BY c.relname''')).all()
        c.rollback()
    engine.dispose()
    if revision!='m180_capture_studio_foundation' or len(rows)!=12 or sum(r.policies for r in rows)!=83 or not all(r.relrowsecurity for r in rows):
        fail('capture_security_inventory',f'Revision={revision}; tables={len(rows)}; policies={sum(r.policies for r in rows)}')
    emit('PASS','capture_security_inventory','12 capture tables, RLS enabled, 83 policies, M180 revision')
except Exception as e: fail('capture_security_inventory',f'{type(e).__name__}: {str(e)[:160]}')
try:
    engine=create_engine(urls['APP_DATABASE_URL'],connect_args={'connect_timeout':5})
    with engine.connect() as c:
        c.exec_driver_sql('BEGIN READ ONLY')
        bypass,superuser=c.execute(text('SELECT rolbypassrls,rolsuper FROM pg_roles WHERE rolname=current_user')).one()
        if bypass or superuser: fail('restricted_app_role','App role can bypass RLS')
        emit('PASS','restricted_app_role','Non-superuser, non-BYPASSRLS')
        # Read-only, no tenant context. Do not assume all tables are selectable.
        # Check table privilege and observe access only on tables with SELECT grants.
        table_names=[r.relname for r in rows]
        accessible=[]
        for name in table_names:
            if c.execute(text('SELECT has_table_privilege(current_user, :table_name, \'SELECT\')'),{'table_name':'public.'+name}).scalar_one():
                accessible.append(name)
        emit('INFO','capture_select_grants',f'{len(accessible)} of 12 capture tables grant SELECT to runtime role')
        for name in accessible:
            # Identifiers are from pg_catalog and constrained to capture_ names.
            if not name.startswith('capture_') or not name.replace('_','').isalnum(): fail('identifier_guard','Invalid table identifier')
            count=c.execute(text(f'SELECT COUNT(*) FROM public."{name}"')).scalar_one()
            if count!=0: fail('no_tenant_context_'+name,f'{count} rows visible without tenant context; review policies and fixture state')
            emit('PASS','no_tenant_context_'+name,'0 visible rows without tenant context')
        c.rollback()
    engine.dispose()
except Exception as e: fail('restricted_app_role',f'{type(e).__name__}: {str(e)[:160]}')
emit('BLOCKED','two_tenant_behavior','No seeded cross-tenant fixtures: negative read/write behavior unverified')
emit('BLOCKED','functional_api_tests','No pytest or HTTP test bodies executed')
emit('BLOCKED','external_integration_tests','No external service calls attempted')
print('RESULT_JSON='+json.dumps(results),flush=True)
print('RESULT: READ-ONLY SECURITY PROBE COMPLETED; FUNCTIONAL TESTS STILL GATED',flush=True)
