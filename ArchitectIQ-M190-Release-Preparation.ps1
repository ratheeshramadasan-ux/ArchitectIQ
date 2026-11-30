# ArchitectIQ M190 — non-destructive release preparation
# Run from Windows PowerShell in the ArchitectIQ project root.
# No Git commit, push, DB access, Docker mutation or deployment occurs.
[CmdletBinding()]
param([string]$ProjectRoot = 'C:\Users\rathe\Documents\Projects\ArchitectIQ')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $ProjectRoot
if (-not (Test-Path '.git')) { throw 'Not a Git repository root.' }
$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$reportDir = Join-Path $ProjectRoot 'release-evidence'
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$report = Join-Path $reportDir "m190-preflight-$stamp.txt"
$lines = New-Object 'System.Collections.Generic.List[string]'
function Add-Line([string]$s) { $script:lines.Add($s); Write-Host $s }
function Run-Git([string[]]$argv) { (& git @argv 2>&1 | Out-String).TrimEnd() }
Add-Line 'ArchitectIQ M190 preflight — read-only checks'
Add-Line "Timestamp: $(Get-Date -Format o)"
Add-Line "Branch: $(Run-Git @('branch','--show-current'))"
Add-Line "HEAD: $(Run-Git @('rev-parse','HEAD'))"
Add-Line "Dirty tracked files: $((@(& git diff --name-only)).Count)"
Add-Line "Untracked paths: $((@(& git ls-files --others --exclude-standard)).Count)"
Add-Line "M170 present: $(Test-Path 'apps/api/migrations/versions/m170_flow_studio_v4.py')"
Add-Line "M180 present: $(Test-Path 'apps/api/migrations/versions/m180_capture_studio_foundation.py')"
Add-Line "M190 present: $(Test-Path 'apps/api/migrations/versions/m190_unified_telemetry.py')"
Add-Line "CI workflow present: $(Test-Path '.github/workflows/ci.yml')"
Add-Line "Working snapshot exists: $([bool]@(Get-ChildItem (Join-Path $env:USERPROFILE 'Documents') -Directory -Filter 'ArchitectIQ-WorkingFiles-*' -ErrorAction SilentlyContinue).Count)"
Add-Line "Git bundle exists: $([bool]@(Get-ChildItem (Join-Path $env:USERPROFILE 'Documents') -File -Filter 'ArchitectIQ-Source-Snapshot-*.bundle' -ErrorAction SilentlyContinue).Count)"
$dangerous = @(& git ls-files --cached --others --exclude-standard | Where-Object { $_ -match '(^|/)(\.env(\.|$)|agent-auth\.dat$|[^/]+\.(pem|key|p12|pfx)$)' })
Add-Line "Potential sensitive paths in working tree: $($dangerous.Count) (names intentionally omitted)"
if (Get-Command docker -ErrorAction SilentlyContinue) {
  $id = (& docker image inspect architectiq-api:v4-rebuild-test --format '{{.Id}}' 2>$null | Out-String).Trim()
  Add-Line "Docker image ID: $id"
} else { Add-Line 'Docker CLI unavailable' }
Add-Line 'No Git branch created. No files staged or committed. No databases contacted.'
$lines | Set-Content -LiteralPath $report -Encoding UTF8
Write-Host "Report: $report"
Write-Host 'NEXT: review report and sensitive files before release branch creation.'
