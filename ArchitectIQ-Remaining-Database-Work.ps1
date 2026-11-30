# ArchitectIQ remaining database work — isolated validation orchestrator
# PowerShell 7 / Windows PowerShell 5.1 compatible
# This script does not implement missing M190 application code or migrations.
# It never modifies live/staging databases and never performs cutover.
[CmdletBinding()]
param(
    [string]$ProjectRoot = 'C:\Users\rathe\Documents\Projects\ArchitectIQ',
    [string]$Container = 'architectiq-postgres',
    [string]$TargetDatabase = 'architectiq_rebuild_test',
    [switch]$ApplyExistingMigrations
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$Protected = @('architectiq_test','architectiq_v4_staging','postgres','template0','template1')
if ($TargetDatabase -ne 'architectiq_rebuild_test' -or $Protected -contains $TargetDatabase) {
    throw 'STOP: Only architectiq_rebuild_test is permitted.'
}
if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) { throw 'STOP: Project root not found.' }
Set-Location -LiteralPath $ProjectRoot
$LogDir = Join-Path $ProjectRoot 'database\reports'
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$Stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$Report = Join-Path $LogDir "remaining_database_validation_$Stamp.txt"
$script:Failed = $false
function Write-Report([string]$Message) {
    $Message | Tee-Object -FilePath $Report -Append
}
function Invoke-DbQuery([string]$Sql) {
    $result = & docker exec $Container psql -X -v ON_ERROR_STOP=1 -U architectiq -d $TargetDatabase -t -A -c $Sql 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Database query failed: $result" }
    return ($result | Out-String).Trim()
}
function Check([string]$Name, [bool]$Pass, [string]$Details) {
    $Status = if ($Pass) { 'PASS' } else { 'FAIL' }
    Write-Report "$Status | $Name | $Details"
    if (-not $Pass) { $script:Failed = $true }
}
Write-Report 'ArchitectIQ isolated database completion assessment'
Write-Report "Timestamp: $(Get-Date -Format o)"
Write-Report "Target: $TargetDatabase"
Write-Report 'No live or staging database writes. No cutover.'
& docker version --format '{{.Server.Version}}' *> $null
if ($LASTEXITCODE -ne 0) { throw 'STOP: Docker daemon unavailable.' }
$running = & docker inspect --format '{{.State.Running}}' $Container 2>$null
if ($LASTEXITCODE -ne 0 -or ($running | Out-String).Trim() -ne 'true') { throw 'STOP: PostgreSQL container not running.' }
$db = Invoke-DbQuery 'SELECT current_database();'
if ($db -ne $TargetDatabase) { throw "STOP: Database identity mismatch: $db" }
$revision = Invoke-DbQuery 'SELECT version_num FROM alembic_version;'
Write-Report "Current Alembic revision: $revision"
$count = [int](Invoke-DbQuery "SELECT count(*) FROM pg_tables WHERE schemaname = 'public';")
Check 'M180 base table count' ($count -ge 76) "Actual: $count (expected at least 76)"
$capture = [int](Invoke-DbQuery "SELECT count(*) FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'capture_%';")
Check 'Capture Studio table count' ($capture -eq 12) "Actual: $capture / 12"
$rls = [int](Invoke-DbQuery "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relname LIKE 'capture_%' AND c.relrowsecurity AND NOT c.relforcerowsecurity;")
Check 'Capture Studio RLS flags' ($rls -eq 12) "Actual: $rls / 12"
$policies = [int](Invoke-DbQuery "SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename LIKE 'capture_%';")
Check 'Capture Studio RLS policy count' ($policies -eq 83) "Actual: $policies / 83"
$m190 = Get-ChildItem 'apps/api/migrations/versions' -Filter '*.py' -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^m190[_-]' }
Check 'M190 migration source present' (@($m190).Count -gt 0) "Files: $(@($m190).Count)"
$analytics = [int](Invoke-DbQuery "SELECT count(*) FROM pg_tables WHERE schemaname='public' AND (tablename ~* '^(analytics_|insights_|dashboard_|telemetry_|metric_definitions|dataset_)');")
Check 'M190 analytical tables discovered' ($analytics -gt 0) "Matching tables: $analytics (naming-based check; manual review required)"
if ($ApplyExistingMigrations) {
    if (@($m190).Count -eq 0) {
        Write-Report 'STOP | Migration application requested, but no M190 migration source exists.'
        $script:Failed = $true
    } else {
        Write-Report 'STOP | M190 migration execution intentionally requires a separately reviewed, database-target-verified runner.'
        $script:Failed = $true
    }
}
Write-Report 'PENDING | Runtime tenant isolation tests (must execute as non-BYPASSRLS app role)'
Write-Report 'PENDING | Outbox and idempotent event delivery integration tests'
Write-Report 'PENDING | Temporal transaction-status consistency tests'
Write-Report 'PENDING | Third-party connector delivery and replay tests'
Write-Report 'PENDING | Analytics freshness, throughput and failure-injection benchmarks'
Write-Report 'PENDING | Application and frontend end-to-end validation'
Write-Report 'BLOCKED | Live cutover always requires explicit separate approval'
Write-Report "Report: $Report"
if ($script:Failed) { Write-Report 'RESULT: INCOMPLETE — do not cut over.'; exit 2 }
Write-Report 'RESULT: PRELIMINARY CHECKS PASSED — full readiness not established.'
exit 0
