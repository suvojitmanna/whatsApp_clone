param(
    [switch]$WithLocalClient
)

$ErrorActionPreference = "Stop"

$repoRoot = $PSScriptRoot
$clientDir = Join-Path $repoRoot "client"
$serverDir = Join-Path $repoRoot "server"
$port = 5000
$localUrl = "http://localhost:$port"

$cloudflaredCmd = Get-Command cloudflared -ErrorAction SilentlyContinue
$cloudflaredPath = if ($cloudflaredCmd) {
    $cloudflaredCmd.Source
} else {
    @(
        "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe",
        "$env:ProgramFiles\cloudflared\cloudflared.exe",
        "$env:LOCALAPPDATA\Microsoft\WinGet\Links\cloudflared.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
}

if (-not $cloudflaredPath) {
    Write-Host "cloudflared is not installed. Install it first with:" -ForegroundColor Red
    Write-Host "  winget install Cloudflare.cloudflared" -ForegroundColor Yellow
    exit 1
}

$npmCmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
$npmPath = if ($npmCmd) { $npmCmd.Source } else { "npm.cmd" }

$logFile = Join-Path $env:TEMP "cloudflared-whatsapp-$PID.err.log"
$outFile = Join-Path $env:TEMP "cloudflared-whatsapp-$PID.out.log"

$tunnelProcess = $null
$serverProcess = $null
$localClientProcess = $null

function Test-PortListening {
    param([int]$Port)
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $async = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        if ($async.AsyncWaitHandle.WaitOne(250, $false)) {
            $client.EndConnect($async)
            return $true
        }
        return $false
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

function Read-SharedText {
    param([string]$Path)
    if (-not (Test-Path $Path)) { return "" }
    $fs = [System.IO.File]::Open(
        $Path,
        [System.IO.FileMode]::Open,
        [System.IO.FileAccess]::Read,
        [System.IO.FileShare]::ReadWrite
    )
    try {
        $reader = New-Object System.IO.StreamReader($fs)
        try { return $reader.ReadToEnd() } finally { $reader.Dispose() }
    } finally {
        $fs.Dispose()
    }
}

function Stop-ProcessTree {
    param($Process)
    if ($null -eq $Process) { return }
    try {
        if (-not $Process.HasExited) {
            & taskkill.exe /PID $Process.Id /T /F 2>$null | Out-Null
        }
    } catch {
        # Process already exited
    }
}

try {
    if (Test-PortListening -Port $port) {
        Write-Host "1/4 Backend already running on port $port (reusing it)." -ForegroundColor Green
    } else {
        Write-Host "1/4 Starting backend server on port $port ..." -ForegroundColor Cyan
        $serverProcess = Start-Process -FilePath $npmPath `
            -ArgumentList @("run", "dev") `
            -WorkingDirectory $serverDir `
            -NoNewWindow `
            -PassThru

        $serverReady = $false
        for ($i = 0; $i -lt 60; $i++) {
            Start-Sleep -Milliseconds 500
            if ($serverProcess.HasExited) {
                throw "Backend server exited unexpectedly (exit code $($serverProcess.ExitCode))."
            }
            if (Test-PortListening -Port $port) {
                $serverReady = $true
                break
            }
        }

        if (-not $serverReady) {
            throw "Backend server did not start listening on port $port within 30 seconds."
        }
        Write-Host "Backend ready on $localUrl" -ForegroundColor Green
    }

    if ($WithLocalClient) {
        if (Test-PortListening -Port 5173) {
            Write-Host "Local frontend already running on http://localhost:5173 (reusing it)." -ForegroundColor Green
        } else {
            Write-Host "Starting local frontend (http://localhost:5173) ..." -ForegroundColor Cyan
            $localClientProcess = Start-Process -FilePath $npmPath `
                -ArgumentList @("run", "dev") `
                -WorkingDirectory $clientDir `
                -NoNewWindow `
                -PassThru
        }
    }

    Write-Host "2/4 Starting Cloudflare Tunnel for $localUrl ..." -ForegroundColor Cyan
    $tunnelProcess = Start-Process -FilePath $cloudflaredPath `
        -ArgumentList @("tunnel", "--url", $localUrl) `
        -RedirectStandardError $logFile `
        -RedirectStandardOutput $outFile `
        -NoNewWindow `
        -PassThru

    $tunnelUrl = $null
    for ($i = 0; $i -lt 60; $i++) {
        Start-Sleep -Milliseconds 500
        if ($tunnelProcess.HasExited) {
            $errText = (Read-SharedText $logFile) + (Read-SharedText $outFile)
            throw "cloudflared exited unexpectedly.`n$errText"
        }

        $combined = (Read-SharedText $logFile) + "`n" + (Read-SharedText $outFile)
        if ($combined -match "https://[a-z0-9-]+\.trycloudflare\.com") {
            $tunnelUrl = $Matches[0]
            break
        }
    }

    if (-not $tunnelUrl) {
        throw "Could not find the trycloudflare.com URL within 30 seconds."
    }

    Write-Host "Tunnel URL ready: $tunnelUrl" -ForegroundColor Green

    Write-Host "3/4 Building client/dist for Cloudflare (keeping client/.env for local dev) ..." -ForegroundColor Cyan
    $previousApiUrl = $env:VITE_API_URL
    try {
        $env:VITE_API_URL = $tunnelUrl
        Push-Location $clientDir
        try {
            & $npmPath run build
            if ($LASTEXITCODE -ne 0) {
                throw "npm run build failed (exit code $LASTEXITCODE)."
            }

            $distDir = Join-Path $clientDir "dist"
            $apiConfigPath = Join-Path $distDir "api-config.json"
            $headersPath = Join-Path $distDir "_headers"
            $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
            $apiConfigJson = @{
                apiUrl     = $tunnelUrl
                deployedAt = (Get-Date).ToUniversalTime().ToString("o")
            } | ConvertTo-Json
            [System.IO.File]::WriteAllText($apiConfigPath, $apiConfigJson, $utf8NoBom)

            $headersContent = "/api-config.json`n  Cache-Control: no-store, no-cache, must-revalidate`n`n/index.html`n  Cache-Control: no-store, no-cache, must-revalidate`n"
            [System.IO.File]::WriteAllText($headersPath, $headersContent, $utf8NoBom)

            Write-Host "4/4 Deploying client/dist to Cloudflare Workers ..." -ForegroundColor Cyan
            npx wrangler deploy
            if ($LASTEXITCODE -ne 0) {
                throw "npx wrangler deploy failed (exit code $LASTEXITCODE)."
            }
        } finally {
            Pop-Location
        }
    } finally {
        if ($null -eq $previousApiUrl) {
            Remove-Item Env:VITE_API_URL -ErrorAction SilentlyContinue
        } else {
            $env:VITE_API_URL = $previousApiUrl
        }
    }

    Write-Host ""
    Write-Host "ALL DONE!" -ForegroundColor Green
    Write-Host "  Cloudflare site : https://whatsapp-clone.suvojitmanna.workers.dev" -ForegroundColor White
    Write-Host "  Backend tunnel  : $tunnelUrl" -ForegroundColor White
    Write-Host "  Local backend   : $localUrl" -ForegroundColor White
    if ($WithLocalClient) {
        Write-Host "  Local frontend  : http://localhost:5173" -ForegroundColor White
    }
    Write-Host ""
    Write-Host "KEEP THIS WINDOW OPEN. Press Ctrl + C to stop everything started by this script." -ForegroundColor Yellow

    while (-not $tunnelProcess.HasExited -and ($null -eq $serverProcess -or -not $serverProcess.HasExited)) {
        Start-Sleep -Seconds 1
    }

    if ($tunnelProcess.HasExited) {
        Write-Host "cloudflared stopped." -ForegroundColor Yellow
    } elseif ($null -ne $serverProcess -and $serverProcess.HasExited) {
        Write-Host "Backend server stopped." -ForegroundColor Yellow
    }
} finally {
    Stop-ProcessTree -Process $tunnelProcess
    Stop-ProcessTree -Process $localClientProcess
    Stop-ProcessTree -Process $serverProcess
    Remove-Item $logFile -Force -ErrorAction SilentlyContinue
    Remove-Item $outFile -Force -ErrorAction SilentlyContinue
}

