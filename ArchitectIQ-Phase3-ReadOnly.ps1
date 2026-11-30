[CmdletBinding()]
param([string]$ProjectRoot='C:\Users\rathe\Documents\Projects\ArchitectIQ')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $ProjectRoot
$envFile=Join-Path $ProjectRoot 'apps\api\.env'
$probe=Join-Path $PSScriptRoot 'phase3_probe.py'
if (!(Test-Path $envFile) -or !(Test-Path $probe)) { throw 'Missing env file or phase3_probe.py' }
$reportDir=Join-Path $ProjectRoot 'database\reports'
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$stamp=Get-Date -Format 'yyyyMMdd_HHmmss'
$report=Join-Path $reportDir "api_phase3_readonly_$stamp.log"
# PowerShell 5.1 reliably captures native stderr by launching Docker via cmd.exe.
# The Python script is passed on stdin; no application volume is mounted.
$cmdFile=Join-Path $env:TEMP "aiq_phase3_$stamp.cmd"
try {
    # Python reads the script directly from standard input.
    $command='docker run --rm -i --network architectiq_default --env-file "'+$envFile+'" -e ARCHITECTIQ_PHASE3_PROBE=1 --entrypoint python architectiq-api:v4-rebuild-test - < "'+$probe+'" > "'+$report+'" 2>&1'
    Set-Content -LiteralPath $cmdFile -Value "@echo off`r`n$command" -Encoding ASCII
    & cmd.exe /d /c "`"$cmdFile`""
    $exitCode=$LASTEXITCODE
    if (Test-Path $report) { Get-Content -LiteralPath $report }
    Write-Host "Report: $report"
    if ($exitCode -ne 0) { throw "Phase 3 read-only security probe blocked (Docker exit $exitCode)." }
    Write-Host 'Read-only security probe completed. Two-tenant and functional tests remain gated.'
} finally { Remove-Item -LiteralPath $cmdFile -ErrorAction SilentlyContinue }
