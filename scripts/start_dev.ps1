# AI Shorts Studio — Windows Dev Startup Script
# Starts both FastAPI Backend and Next.js Frontend servers concurrently

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "         AI SHORTS STUDIO — Starting Development          " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$WorkspaceRoot = (Get-Item $PSScriptRoot).Parent.FullName
Set-Location $WorkspaceRoot

$venvPython = Join-Path $WorkspaceRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPython)) {
    Write-Host "[ERROR] Virtual environment not found. Please run .\scripts\setup_windows.ps1 first." -ForegroundColor Red
    exit 1
}

Write-Host "`n[1/2] Launching FastAPI Backend on http://127.0.0.1:8000..." -ForegroundColor Yellow
$backendProcess = Start-Process -FilePath $venvPython -ArgumentList "-m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload" -WorkingDirectory $WorkspaceRoot -PassThru

Start-Sleep -Seconds 2

Write-Host "[2/2] Launching Next.js Frontend on http://localhost:3000..." -ForegroundColor Yellow
$frontendDir = Join-Path $WorkspaceRoot "frontend"
$frontendProcess = Start-Process -FilePath "npm.cmd" -ArgumentList "run dev" -WorkingDirectory $frontendDir -PassThru

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "        ALL SERVICES ARE NOW RUNNING LOCALLY              " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "`n  Studio Frontend:   http://localhost:3000" -ForegroundColor Cyan
Write-Host "  FastAPI Backend:   http://localhost:8000" -ForegroundColor Cyan
Write-Host "  Interactive Docs:  http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "`nPress Ctrl+C or close the terminal windows to stop services." -ForegroundColor DarkGray
