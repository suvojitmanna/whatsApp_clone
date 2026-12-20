param(
    [switch]$WithWhisper,
    [string]$ModelId = "stabilityai/sd-turbo"
)

$ErrorActionPreference = "Stop"
$scriptDir = $PSScriptRoot
$venvPython = Join-Path $scriptDir ".venv\Scripts\python.exe"
$pythonExe = if (Test-Path $venvPython) { $venvPython } else { "python" }

Write-Host "Using Python: $pythonExe" -ForegroundColor Cyan

if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
    Write-Host "Warning: Ollama was not found on PATH. Start Ollama separately." -ForegroundColor Yellow
}

$env:IMAGE_MODEL_ID = $ModelId
$imageProc = Start-Process -FilePath $pythonExe `
    -ArgumentList @("image_service.py") `
    -WorkingDirectory $scriptDir `
    -NoNewWindow `
    -PassThru

$whisperProc = $null
if ($WithWhisper) {
    $whisperProc = Start-Process -FilePath $pythonExe `
        -ArgumentList @("whisper_service.py") `
        -WorkingDirectory $scriptDir `
        -NoNewWindow `
        -PassThru
}

Write-Host ""
Write-Host "Local AI services started:" -ForegroundColor Green
Write-Host "  Image Service  : http://127.0.0.1:8000  (model: $ModelId)" -ForegroundColor White
if ($WithWhisper) {
    Write-Host "  Whisper Service: http://127.0.0.1:8001  (CPU int8)" -ForegroundColor White
} else {
    Write-Host "  Whisper Service: skipped (pass -WithWhisper to enable)" -ForegroundColor DarkGray
}
Write-Host "  Ollama (LLM)   : http://localhost:11434" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl + C to stop the Python services." -ForegroundColor Yellow

try {
    while (-not $imageProc.HasExited) {
        Start-Sleep -Seconds 1
    }
} finally {
    if ($null -ne $imageProc -and -not $imageProc.HasExited) {
        Stop-Process -Id $imageProc.Id -Force -ErrorAction SilentlyContinue
    }
    if ($null -ne $whisperProc -and -not $whisperProc.HasExited) {
        Stop-Process -Id $whisperProc.Id -Force -ErrorAction SilentlyContinue
    }
}
