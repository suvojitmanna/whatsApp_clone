$ErrorActionPreference = "Stop"

$repoRoot = $PSScriptRoot
$clientDir = Join-Path $repoRoot "client"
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

$logFile = Join-Path $env:TEMP "cloudflared-whatsapp-$PID.err.log"
$outFile = Join-Path $env:TEMP "cloudflared-whatsapp-$PID.out.log"

$tunnelProcess = $null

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

try {
    Write-Host "1/3 Starting Cloudflare Tunnel for $localUrl ..." -ForegroundColor Cyan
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

    Write-Host "2/3 Building client/dist for Cloudflare (keeping client/.env for local dev) ..." -ForegroundColor Cyan
    $previousApiUrl = $env:VITE_API_URL
    try {
        $env:VITE_API_URL = $tunnelUrl
        Push-Location $clientDir
        try {
            npm run build
            if ($LASTEXITCODE -ne 0) {
                throw "npm run build failed (exit code $LASTEXITCODE)."
            }

            Write-Host "3/3 Deploying client/dist to Cloudflare Workers ..." -ForegroundColor Cyan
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
    Write-Host "  Cloudflare site : https://whatsapp-clon.suvojitmanna.workers.dev" -ForegroundColor White
    Write-Host "  Backend tunnel  : $tunnelUrl" -ForegroundColor White
    Write-Host "  Local dev site  : http://localhost:5173 (keep client dev running if needed)" -ForegroundColor White
    Write-Host ""
    Write-Host "KEEP THIS WINDOW OPEN while using the Cloudflare site. Press Ctrl + C to stop the tunnel." -ForegroundColor Yellow

    while (-not $tunnelProcess.HasExited) {
        Start-Sleep -Seconds 1
    }
    Write-Host "cloudflared stopped." -ForegroundColor Yellow
} finally {
    if ($null -ne $tunnelProcess -and -not $tunnelProcess.HasExited) {
        Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue
    }
    Remove-Item $logFile -Force -ErrorAction SilentlyContinue
    Remove-Item $outFile -Force -ErrorAction SilentlyContinue
}
