import os, sys, json, socket, ipaddress, traceback
from sqlalchemy.engine import make_url
from sqlalchemy import create_engine, text

EXPECTED = {"DATABASE_URL":"architectiq","APP_DATABASE_URL":"architectiq_app","IAM_DATABASE_URL":"architectiq_iam_login","AUDIT_DATABASE_URL":"architectiq_audit_writer"}
TARGET="architectiq_api_test"
HOST="architectiq-postgres"
PORT=5432
results=[]
def record(name, status, detail=""):
    results.append({"check":name,"status":status,"detail":detail})
    print(f"{status} | {name} | {detail}", flush=True)
def stop(msg):
    record("safety_gate","BLOCKED",msg)
    print("JSON_REPORT="+json.dumps(results),flush=True)
    sys.exit(2)
if os.environ.get("ARCHITECTIQ_TEST_RUNNER") != "1": stop("Runner marker missing")
urls={}
for key, user in EXPECTED.items():
    raw=os.environ.get(key)
    if not raw: stop(f"{key} absent")
    try: u=make_url(raw)
    except Exception: stop(f"{key} invalid")
    if u.database != "architectiq_test" or u.username != user:
        stop(f"{key} unexpected source or role")
    urls[key]=u.set(host=HOST,port=PORT,database=TARGET)
for key,u in urls.items():
    os.environ[key]=u.render_as_string(hide_password=False)
    record(key,"PASS",f"redirected to {TARGET} as {u.username}")
os.environ["ARCHITECTIQ_MIGRATION_ALLOWED_DATABASE"]=TARGET
# Network guard applies before app import: permit only database IP:port for TCP.
try:
    db_ip=socket.gethostbyname(HOST)
except Exception as e: stop(f"Cannot resolve database host: {type(e).__name__}")
original_connect=socket.socket.connect
original_connect_ex=socket.socket.connect_ex
original_create_connection=socket.create_connection
def permitted(address):
    if not isinstance(address,tuple) or len(address)<2: return False
    host,port=address[0],address[1]
    if port != PORT: return False
    try: return socket.gethostbyname(host)==db_ip
    except Exception: return False
def guarded_connect(self,address):
    if self.family == socket.AF_UNIX: return original_connect(self,address)
    if not permitted(address): raise PermissionError("Network connection blocked by ArchitectIQ test guard")
    return original_connect(self,address)
def guarded_connect_ex(self,address):
    if self.family == socket.AF_UNIX: return original_connect_ex(self,address)
    if not permitted(address): raise PermissionError("Network connection blocked by ArchitectIQ test guard")
    return original_connect_ex(self,address)
def guarded_create_connection(address,*args,**kwargs):
    if not permitted(address): raise PermissionError("Network connection blocked by ArchitectIQ test guard")
    return original_create_connection(address,*args,**kwargs)
socket.socket.connect=guarded_connect
socket.socket.connect_ex=guarded_connect_ex
socket.create_connection=guarded_create_connection
record("outbound_tcp_guard","PASS","Only Docker Postgres IP and port 5432 permitted for Python socket connections; subprocesses not covered")
for key,u in urls.items():
    try:
        engine=create_engine(u,pool_pre_ping=True,connect_args={"connect_timeout":5})
        with engine.connect() as conn:
            db, role=conn.execute(text("select current_database(), current_user")).one()
            if db != TARGET or role != EXPECTED[key]: stop(f"SQL identity mismatch for {key}")
        engine.dispose()
        record(f"sql_identity_{key}","PASS",f"{db} / {role}")
    except Exception as e: stop(f"Connection validation failed for {key}: {type(e).__name__}: {str(e)[:160]}")
# Check security metadata, no data changes.
try:
    engine=create_engine(urls["DATABASE_URL"])
    with engine.connect() as c:
        revision=c.execute(text("select version_num from alembic_version")).scalar_one()
        total,rls=c.execute(text("select count(*), count(*) filter (where relrowsecurity) from pg_class where relkind in ('r','p') and relnamespace='public'::regnamespace")).one()
        policies=c.execute(text("select count(*) from pg_policies where schemaname='public' and tablename like 'capture_%'")).scalar_one()
        capture=c.execute(text("select count(*) from information_schema.tables where table_schema='public' and table_name like 'capture_%'")).scalar_one()
    engine.dispose()
    if (revision,total,rls,capture,policies)!=("m180_capture_studio_foundation",76,59,12,83):
        stop(f"Schema mismatch: revision={revision} tables={total} rls={rls} capture={capture} policies={policies}")
    record("schema","PASS","M180 / 76 tables / 59 RLS / 12 capture tables / 83 policies")
except Exception as e: stop(f"Schema verification failed: {type(e).__name__}: {str(e)[:160]}")
# Verify runtime role cannot bypass RLS. Actual tenant isolation still needs fixtures.
try:
    engine=create_engine(urls["APP_DATABASE_URL"])
    with engine.connect() as c:
        bypass=c.execute(text("select rolbypassrls from pg_roles where rolname=current_user")).scalar_one()
    engine.dispose()
    if bypass: stop("Runtime application role bypasses RLS")
    record("app_role_rls","PASS","Application role does not bypass RLS; tenant negative tests still pending")
except Exception as e: stop(f"RLS role validation failed: {type(e).__name__}")
# Import API and validate route registration without starting server or executing test bodies.
try:
    import importlib
    # Common layouts: /app/main.py, /app/app/main.py, or /app/apps/api/main.py.
    # Import only known entrypoint candidates; do not execute a server or tests.
    candidates=("main", "app.main", "apps.api.main", "api.main")
    app=None
    errors=[]
    for name in candidates:
        try:
            module=importlib.import_module(name)
            candidate=getattr(module,"app",None)
            if candidate is not None and callable(getattr(candidate,"openapi",None)):
                app=candidate
                record("api_entrypoint","PASS",name)
                break
            errors.append(name+": no FastAPI app object")
        except ModuleNotFoundError as e:
            # Only ignore a missing candidate path; errors importing its dependencies must surface.
            if e.name == name or name.startswith(e.name + "."):
                errors.append(name+": module not found")
            else:
                raise
    if app is None:
        stop("No supported FastAPI entrypoint found; checked: "+", ".join(errors))
    spec=app.openapi()
    methods={"get","post","put","patch","delete","options","head","trace"}
    ops=[(p,m) for p,v in spec["paths"].items() for m in v if m in methods]
    if len(ops)!=223 or len(spec["paths"])!=175: stop(f"OpenAPI count drift: paths={len(spec['paths'])} ops={len(ops)}")
    record("openapi","PASS",f"{len(spec['paths'])} paths, {len(ops)} operations")
except Exception as e:
    record("openapi","BLOCKED",f"Import error: {type(e).__name__}: {str(e)[:180]}")
# No pytest, TestClient, or HTTP calls: they may trigger startup or write effects.
record("pytest_execution","BLOCKED","No tests executed: destructive fixtures and subprocess/external side effects not yet audited")
record("cross_tenant_behavior","BLOCKED","Requires dedicated two-tenant fixtures and negative read/write assertions")
record("http_functional_coverage","BLOCKED","Requires vetted TestClient fixture and endpoint-specific assertions")
print("JSON_REPORT="+json.dumps(results),flush=True)
sys.exit(0 if all(r["status"]=="PASS" for r in results if r["check"] not in ("pytest_execution","cross_tenant_behavior","http_functional_coverage")) else 1)
