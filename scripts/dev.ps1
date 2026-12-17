$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$pythonPath = Join-Path $projectRoot '.venv\Scripts\python.exe'
$vitePath = Join-Path $projectRoot 'node_modules\vite\bin\vite.js'
$localDir = Join-Path $projectRoot '.local'
if (-not (Test-Path -LiteralPath $pythonPath) -or -not (Test-Path -LiteralPath $vitePath)) {
    throw 'Prepare as dependências conforme o README antes de iniciar.'
}
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot '.env'))) {
    throw 'Crie o arquivo .env com scripts/setup_local.py antes de iniciar.'
}
New-Item -ItemType Directory -Force -Path $localDir | Out-Null
foreach ($port in @(5186, 8765)) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $client.Connect('127.0.0.1', $port)
        throw "A porta $port já está em uso. Se a SDV já estiver aberta, use a prévia existente."
    } catch [System.Net.Sockets.SocketException] {
        # Free port; continue without touching any existing process.
    } finally {
        $client.Dispose()
    }
}
Push-Location $projectRoot
try {
    if (Test-Path -LiteralPath (Join-Path $localDir 'postgres-data\PG_VERSION')) {
        & $pythonPath scripts/local_postgres.py start
        if ($LASTEXITCODE -ne 0) { throw 'Não foi possível iniciar o PostgreSQL local.' }
    }
    $apiProcess = Start-Process -FilePath $pythonPath -ArgumentList @('backend/manage.py', 'runserver', '127.0.0.1:8765', '--noreload') -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $localDir 'backend.log') -RedirectStandardError (Join-Path $localDir 'backend-error.log')
    $webProcess = Start-Process -FilePath (Get-Command node).Source -ArgumentList @("`"$vitePath`"", '--host', '127.0.0.1') -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $localDir 'frontend.log') -RedirectStandardError (Join-Path $localDir 'frontend-error.log')
    @{ backend = $apiProcess.Id; frontend = $webProcess.Id } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $localDir 'processes.json') -Encoding UTF8
    Write-Output 'SDV iniciada em http://127.0.0.1:5186 — logs na pasta .local.'
} finally {
    Pop-Location
}
