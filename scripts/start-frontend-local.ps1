$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$frontendDir = Join-Path $repoRoot "frontend-coach"
$logDir = Join-Path $repoRoot ".codex-logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

Set-Location $frontendDir
npm.cmd run dev -- --host 127.0.0.1 *>&1 | Tee-Object -FilePath (Join-Path $logDir "frontend.log")
