param([switch]$OpenBrowser)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$pythonPath = Join-Path $projectRoot '.venv\Scripts\python.exe'
$vitePath = Join-Path $projectRoot 'node_modules\vite\bin\vite.js'
$localDir = Join-Path $projectRoot '.local'
$siteUrl = 'http://127.0.0.1:5186'

function Test-SdvReady {
    try {
        $page = Invoke-WebRequest -Uri "$siteUrl/" -UseBasicParsing -TimeoutSec 10
        $health = Invoke-RestMethod -Uri "$siteUrl/api/health/" -TimeoutSec 10
        return ($page.StatusCode -eq 200 -and $health.status -eq 'ok')
    } catch {
        return $false
    }
}

if (Test-SdvReady) {
    Write-Output "SDV ja esta funcionando em $siteUrl."
    if ($OpenBrowser) { Start-Process $siteUrl }
    return
}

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
    $deadline = (Get-Date).AddSeconds(60)
    while (-not (Test-SdvReady)) {
        if ($apiProcess.HasExited -or $webProcess.HasExited) {
            throw 'Um dos servidores encerrou. Confira .local/backend-error.log e .local/frontend-error.log.'
        }
        if ((Get-Date) -ge $deadline) {
            throw 'O sistema nao ficou pronto em 60 segundos. Confira os logs na pasta .local.'
        }
        Start-Sleep -Milliseconds 500
    }
    Write-Output "SDV iniciada em $siteUrl - logs na pasta .local."
    if ($OpenBrowser) { Start-Process $siteUrl }
} finally {
    Pop-Location
}
