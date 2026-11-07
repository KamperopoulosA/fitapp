$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$backendDir = Join-Path $repoRoot "backend-coach"
$logDir = Join-Path $repoRoot ".codex-logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
$env:PORT = "8081"
if (-not $env:FRONTEND_ORIGIN) {
    $env:FRONTEND_ORIGIN = "http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:5273,capacitor://localhost,http://localhost,https://localhost"
}
$env:DB_URL = "jdbc:postgresql://localhost:15432/density_coach"
$env:DB_USERNAME = "density_coach"
$env:DB_PASSWORD = "density_coach"
$env:AI_ENABLED = "true"
$env:AI_PROVIDER = "ollama"
$env:AI_MODEL = "qwen3.5:9b"
$env:SPRING_AI_MODEL_CHAT = "ollama"
$env:SPRING_AI_OLLAMA_BASE_URL = "http://127.0.0.1:11434"
$env:SPRING_AI_OLLAMA_CHAT_OPTIONS_MODEL = "qwen3.5:9b"

Set-Location $backendDir
.\mvnw.cmd -Pai-ollama spring-boot:run *>&1 | Tee-Object -FilePath (Join-Path $logDir "backend.log")
