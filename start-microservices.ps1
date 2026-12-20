param(
    [switch]$WithClient,
    [switch]$WithLocalAi,
    [switch]$WithWhisper
)

$ErrorActionPreference = "Stop"

$repoRoot = $PSScriptRoot
$serverDir = Join-Path $repoRoot "server"
$clientDir = Join-Path $repoRoot "client"
$localAiScript = Join-Path $repoRoot "local-ai\start-local-ai.ps1"

$npmCmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
$npmPath = if ($npmCmd) { $npmCmd.Source } else { "npm.cmd" }

$childProcesses = @()

function Stop-ProcessTree {
    param($Process)
    if ($null -eq $Process) { return }
    try {
        if (-not $Process.HasExited) {
            & taskkill.exe /PID $Process.Id /T /F 2>$null | Out-Null
        }
    } catch {
        # Already exited
    }
}

try {
    if ($WithLocalAi -and (Test-Path $localAiScript)) {
        $aiArgs = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", $localAiScript)
        if ($WithWhisper) { $aiArgs += "-WithWhisper" }
        Write-Host "Starting local AI Python services..." -ForegroundColor Cyan
        $aiProc = Start-Process -FilePath "powershell.exe" -ArgumentList $aiArgs -NoNewWindow -PassThru
        $childProcesses += $aiProc
    }

    Write-Host "Starting WhatsApp microservices cluster (ports 5000-5005)..." -ForegroundColor Cyan
    $clusterProc = Start-Process -FilePath $npmPath -ArgumentList @("run", "start:microservices") -WorkingDirectory $serverDir -NoNewWindow -PassThru
    $childProcesses += $clusterProc

    if ($WithClient) {
        Write-Host "Starting React client (http://localhost:5173)..." -ForegroundColor Cyan
        $clientProc = Start-Process -FilePath $npmPath -ArgumentList @("run", "dev") -WorkingDirectory $clientDir -NoNewWindow -PassThru
        $childProcesses += $clientProc
    }

    Write-Host ""
    Write-Host "Microservices running:" -ForegroundColor Green
    Write-Host "  API Gateway      : http://localhost:5000  (health: /api/health)" -ForegroundColor White
    Write-Host "  Auth Service     : http://127.0.0.1:5001" -ForegroundColor White
    Write-Host "  Chat Service     : http://127.0.0.1:5002" -ForegroundColor White
    Write-Host "  Status Service   : http://127.0.0.1:5003" -ForegroundColor White
    Write-Host "  AI Service       : http://127.0.0.1:5004" -ForegroundColor White
    Write-Host "  Realtime Service : http://127.0.0.1:5005" -ForegroundColor White
    if ($WithClient) {
        Write-Host "  Frontend UI      : http://localhost:5173" -ForegroundColor White
    }
    Write-Host ""
    Write-Host "Press Ctrl + C to stop all services." -ForegroundColor Yellow

    while (-not $clusterProc.HasExited) {
        Start-Sleep -Seconds 1
    }
} finally {
    foreach ($proc in $childProcesses) {
        Stop-ProcessTree -Process $proc
    }
}
