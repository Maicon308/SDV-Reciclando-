$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$statePath = Join-Path $projectRoot '.local\processes.json'
if (Test-Path -LiteralPath $statePath) {
    $processState = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    foreach ($processId in @($processState.backend, $processState.frontend)) {
        $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue
        if ($processInfo -and $processInfo.CommandLine -like "*$projectRoot*") {
            Stop-Process -Id $processId
        }
    }
}
$pythonPath = Join-Path $projectRoot '.venv\Scripts\python.exe'
if (Test-Path -LiteralPath (Join-Path $projectRoot '.local\postgres-data\postmaster.pid')) {
    & $pythonPath (Join-Path $PSScriptRoot 'local_postgres.py') stop
}
Write-Output 'Processos locais identificados como pertencentes à SDV foram encerrados.'
