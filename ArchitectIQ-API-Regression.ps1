# ArchitectIQ API regression preflight and test inventory
# Safe by default: NO pytest test bodies executed, NO migrations, NO database writes.
# Uses isolated Docker image and verifies all four connection URLs before app import.
[CmdletBinding()]
param(
    [string]$ProjectRoot = 'C:\Users\rathe\Documents\Projects\ArchitectIQ',
    [string]$Image = 'architectiq-api:v4-rebuild-test',
    [string]$Network = 'architectiq_default',
    [string]$TargetDatabase = 'architectiq_api_test',
    [string]$ReportDirectory = 'database\reports'
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
Set-Location -LiteralPath $ProjectRoot
$envFile = Join-Path $ProjectRoot 'apps\api\.env'
if (-not (Test-Path -LiteralPath $envFile)) { throw 'Missing apps/api/.env' }
if ($TargetDatabase -ne 'architectiq_api_test') { throw 'Safety stop: only architectiq_api_test is allowed' }
$reportDir = Join-Path $ProjectRoot $ReportDirectory
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$report = Join-Path $reportDir "api_regression_preflight_$stamp.txt"

$bootstrap = @'
import os, sys, json, re, pathlib, subprocess
from sqlalchemy.engine import make_url

EXPECTED = {
    'DATABASE_URL': 'architectiq',
    'APP_DATABASE_URL': 'architectiq_app',
    'IAM_DATABASE_URL': 'architectiq_iam_login',
    'AUDIT_DATABASE_URL': 'architectiq_audit_writer',
}
TARGET = 'architectiq_api_test'
HOST = 'architectiq-postgres'
PORT = 5432

def stop(message):
    print('BLOCKED | ' + message, flush=True)
    sys.exit(2)

for key, role in EXPECTED.items():
    raw = os.environ.get(key)
    if not raw:
        stop(f'{key} missing')
    try:
        url = make_url(raw)
    except Exception:
        stop(f'{key} invalid URL')
    if url.database not in ('architectiq_test', TARGET) or url.username != role:
        stop(f'{key} source/role unexpected; no test execution')
    if url.database == 'architectiq_test' and (url.host not in ('127.0.0.1','localhost','architectiq-postgres') or url.port not in (5432,5433)):
        stop(f'{key} source host unexpected')
    os.environ[key] = url.set(host=HOST, port=PORT, database=TARGET).render_as_string(hide_password=False)

# The settings layer may use cached configuration. Set before any application import.
for key in EXPECTED:
    url = make_url(os.environ[key])
    if (url.database, url.host, url.port, url.username) != (TARGET, HOST, PORT, EXPECTED[key]):
        stop(f'{key} failed isolation check')
    print(f'PASS | {key} | database={url.database} role={url.username} host={url.host} port={url.port}')

# Database identity/permissions: read-only SQL, and verify the roles truly connect.
from sqlalchemy import create_engine, text
for key, role in EXPECTED.items():
    engine = create_engine(os.environ[key], connect_args={'connect_timeout': 5})
    try:
        with engine.connect() as conn:
            db, actual_role = conn.execute(text('SELECT current_database(), current_user')).one()
            if (db, actual_role) != (TARGET, role):
                stop(f'{key} connected to unexpected database/role')
            print(f'PASS | verified SQL identity for {key}')
    except Exception as exc:
        stop(f'{key} cannot connect as expected role: {type(exc).__name__}')
    finally:
        engine.dispose()

# Admin-only read-only structural checks.
engine = create_engine(os.environ['DATABASE_URL'])
with engine.connect() as conn:
    revision = conn.execute(text('SELECT version_num FROM alembic_version')).scalar_one()
    table_count = conn.execute(text("SELECT count(*) FROM pg_class WHERE relkind IN ('r','p') AND relnamespace='public'::regnamespace")).scalar_one()
    rls_count = conn.execute(text("SELECT count(*) FROM pg_class WHERE relkind IN ('r','p') AND relnamespace='public'::regnamespace AND relrowsecurity")).scalar_one()
    capture_tables = conn.execute(text("SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE 'capture_%'")).scalar_one()
    capture_policies = conn.execute(text("SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename LIKE 'capture_%'")).scalar_one()
    if revision != 'm180_capture_studio_foundation' or table_count != 76 or rls_count != 59 or capture_tables != 12 or capture_policies != 83:
        stop(f'schema mismatch: revision={revision}, tables={table_count}, rls={rls_count}, capture={capture_tables}, policies={capture_policies}')
    print(f'PASS | schema revision={revision} tables={table_count} rls={rls_count} capture_tables={capture_tables} capture_policies={capture_policies}')
engine.dispose()

# Inventory the actual registered operations; this is NOT HTTP execution coverage.
from main import app
schema = app.openapi()
verbs = {'get','post','put','patch','delete'}
operations = [(method.upper(), path) for path, defs in schema.get('paths', {}).items() for method in defs if method.lower() in verbs]
ids = [defs[method].get('operationId') for path, defs in schema.get('paths', {}).items() for method in defs if method.lower() in verbs]
if len(operations) != 223 or len(ids) != len(set(ids)):
    stop(f'OpenAPI drift: operations={len(operations)}, duplicate IDs={len(ids)-len(set(ids))}')
print(f'PASS | OpenAPI paths={len(schema.get("paths", {}))} operations={len(operations)} duplicate_ids=0')

# Test file inventory and risk markers; deliberately do NOT invoke pytest.
root = pathlib.Path('/app')
if not root.exists():
    root = pathlib.Path.cwd()
files = sorted(p for p in root.glob('test_*.py') if p.is_file())
print(f'INFO | project test modules in image={len(files)}')
patterns = re.compile(r'\b(?:DELETE\s+FROM|TRUNCATE|DROP\s+TABLE|DROP\s+DATABASE|drop_all|create_all|requests\.|httpx\.|subprocess\.|os\.system|shutil\.rmtree)\b', re.I)
for file in files:
    data = file.read_text(encoding='utf-8', errors='replace')
    flags = sorted(set(m.group(0).upper() for m in patterns.finditer(data)))
    print(f'INVENTORY | {file.name} | ' + (', '.join(flags) if flags else 'no flagged pattern (not proof of safety)'))

print('BLOCKED | pytest execution not authorized by this preflight runner')
print('BLOCKED | external integrations and side effects not proven isolated')
print('BLOCKED | cross-tenant RLS behavior not yet verified')
print('BLOCKED | HTTP endpoint functional coverage not yet measured')
print('RESULT | PREFLIGHT ONLY; NO API TEST BODIES EXECUTED; NO CUTOVER')
'@

Write-Host "ArchitectIQ isolated API regression preflight" -ForegroundColor Cyan
Write-Host "Target: $TargetDatabase | No migrations, no test bodies, no cutover"
$lines = $bootstrap | docker run --rm -i `
    --network $Network `
    --env-file $envFile `
    --entrypoint python `
    $Image `
    -c 'exec(__import__("sys").stdin.read())' 2>&1
$exitCode = $LASTEXITCODE
$lines | Tee-Object -FilePath $report
Write-Host "Report: $report"
if ($exitCode -ne 0) { throw "Preflight failed with exit code $exitCode. See report." }
Write-Host 'Preflight completed. Destructive functional tests remain blocked pending safe test-harness review.' -ForegroundColor Yellow
