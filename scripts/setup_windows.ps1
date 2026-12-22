# AI Shorts Studio — Windows Automated Setup Script
# Checks dependencies, configures virtual environments, and installs packages

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "     AI SHORTS STUDIO — Windows Setup (Windows 10/11)     " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$WorkspaceRoot = (Get-Item $PSScriptRoot).Parent.FullName
Set-Location $WorkspaceRoot

# 1. Check Python
Write-Host "`n[1/7] Checking Python..." -ForegroundColor Yellow
if (Get-Command python -ErrorAction SilentlyContinue) {
    $pyVersion = python --version
    Write-Host "  Found: $pyVersion" -ForegroundColor Green
} else {
    Write-Host "  [ERROR] Python is not installed or not in PATH." -ForegroundColor Red
    Write-Host "  Please install Python 3.11+ from https://www.python.org/downloads/ and check 'Add Python to PATH'." -ForegroundColor Yellow
    exit 1
}

# 2. Check Node.js and npm
Write-Host "`n[2/7] Checking Node.js and npm..." -ForegroundColor Yellow
if ((Get-Command node -ErrorAction SilentlyContinue) -and (Get-Command npm -ErrorAction SilentlyContinue)) {
    $nodeVer = node --version
    $npmVer = npm --version
    Write-Host "  Found Node.js: $nodeVer" -ForegroundColor Green
    Write-Host "  Found npm: $npmVer" -ForegroundColor Green
} else {
    Write-Host "  [ERROR] Node.js or npm not found." -ForegroundColor Red
    Write-Host "  Please install Node.js 18+ from https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

# 3. Check FFmpeg
Write-Host "`n[3/7] Checking FFmpeg & ffprobe..." -ForegroundColor Yellow
if ((Get-Command ffmpeg -ErrorAction SilentlyContinue) -and (Get-Command ffprobe -ErrorAction SilentlyContinue)) {
    $ffmpegVer = ffmpeg -version | Select-Object -First 1
    Write-Host "  Found FFmpeg: $ffmpegVer" -ForegroundColor Green
} else {
    Write-Host "  [WARNING] FFmpeg not found in PATH." -ForegroundColor Yellow
    Write-Host "  FFmpeg is required for CPU video rendering." -ForegroundColor Yellow
    Write-Host "  Install via: winget install Gyan.FFmpeg" -ForegroundColor Cyan
}

# 4. Create Required Project Directories
Write-Host "`n[4/7] Ensuring project folders exist..." -ForegroundColor Yellow
$folders = @("data", "data\uploads", "data\temp", "output", "assets\images", "assets\audio", "assets\fonts", "assets\templates")
foreach ($f in $folders) {
    $p = Join-Path $WorkspaceRoot $f
    if (-not (Test-Path $p)) {
        New-Item -ItemType Directory -Path $p -Force | Out-Null
        Write-Host "  Created directory: $f" -ForegroundColor DarkGray
    }
}
Write-Host "  All project directories ready." -ForegroundColor Green

# 5. Environment configuration (.env)
Write-Host "`n[5/7] Checking configuration (.env)..." -ForegroundColor Yellow
$envFile = Join-Path $WorkspaceRoot "backend\.env"
$envExample = Join-Path $WorkspaceRoot "backend\.env.example"
if (-not (Test-Path $envFile)) {
    if (Test-Path $envExample) {
        Copy-Item -Path $envExample -Destination $envFile
        Write-Host "  Created backend\.env from example template." -ForegroundColor Green
    }
} else {
    Write-Host "  backend\.env already exists (not overwritten)." -ForegroundColor DarkGray
}

# 6. Python Virtual Environment and Backend Dependencies
Write-Host "`n[6/7] Setting up Python virtual environment and dependencies..." -ForegroundColor Yellow
$venvPath = Join-Path $WorkspaceRoot ".venv"
$venvPython = Join-Path $venvPath "Scripts\python.exe"

if (-not (Test-Path $venvPython)) {
    Write-Host "  Creating virtual environment (.venv)..." -ForegroundColor DarkGray
    python -m venv .venv
}

Write-Host "  Installing backend requirements from backend\requirements.txt..." -ForegroundColor DarkGray
& $venvPython -m pip install -r (Join-Path $WorkspaceRoot "backend\requirements.txt")
Write-Host "  Backend dependencies installed successfully." -ForegroundColor Green

# 7. Frontend Dependencies
Write-Host "`n[7/7] Installing frontend dependencies (Next.js & Tailwind)..." -ForegroundColor Yellow
Set-Location (Join-Path $WorkspaceRoot "frontend")
npm install
Set-Location $WorkspaceRoot
Write-Host "  Frontend packages installed successfully." -ForegroundColor Green

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "   SETUP COMPLETE! Run .\scripts\start_dev.ps1 to start   " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
