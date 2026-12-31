# Starts the SIGNALKAVACH FastAPI backend in local development mode (Windows PowerShell).
$ErrorActionPreference = "Stop"

$BackendDir = Join-Path $PSScriptRoot "..\backend"
Set-Location $BackendDir

$PythonExe = Join-Path $BackendDir ".venv\Scripts\python.exe"
if (-not (Test-Path $PythonExe)) {
    Write-Error "Virtual environment not found at backend\.venv. Run: cd backend; python -m venv .venv; .venv\Scripts\activate; pip install -r requirements.txt"
}

& $PythonExe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
