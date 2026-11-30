[CmdletBinding()]
param(
 [string]$ProjectRoot='C:\Users\rathe\Documents\Projects\ArchitectIQ',
 [string]$Image='architectiq-api:v4-rebuild-test',
 [string]$Network='architectiq_default'
)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $ProjectRoot
$envFile=Join-Path $ProjectRoot 'apps\api\.env'
if (!(Test-Path -LiteralPath $envFile)) { throw 'Missing apps/api/.env' }
$dir=Join-Path $ProjectRoot 'database\reports'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$stamp=Get-Date -Format 'yyyyMMdd_HHmmss'
$report=Join-Path $dir "api_regression_phase2_$stamp.log"
$runner=Join-Path $PSScriptRoot 'architectiq_phase2.py'
if (!(Test-Path -LiteralPath $runner)) { throw "Missing $runner" }
# Pass Python through stdin, avoiding any writable mount or modifications to the application image.
# Use cmd.exe to capture Docker stderr and stdout without PowerShell 5.1 native stderr termination.
$cmdFile=Join-Path $env:TEMP "architectiq_phase2_$stamp.cmd"
$inputFile=Join-Path $env:TEMP "architectiq_phase2_$stamp.py"
try {
 Copy-Item -LiteralPath $runner -Destination $inputFile
 $command="docker run --rm -i --network $Network --env-file `"$envFile`" -e ARCHITECTIQ_TEST_RUNNER=1 --entrypoint python $Image -c `"exec(__import__('sys').stdin.read())`" < `"$inputFile`" > `"$report`" 2>&1"
 Set-Content -LiteralPath $cmdFile -Value "@echo off`r`n$command" -Encoding ASCII
 & cmd.exe /d /c "`"$cmdFile`""
 $code=$LASTEXITCODE
 Get-Content -LiteralPath $report
 Write-Host "Report: $report"
 if ($code -ne 0) { throw "Phase 2 verification blocked or failed (Docker exit $code). No test bodies executed." }
 Write-Host 'Phase 2 safety and metadata checks passed; functional tests remain gated.'
} finally {
 Remove-Item -LiteralPath $cmdFile,$inputFile -ErrorAction SilentlyContinue
}
