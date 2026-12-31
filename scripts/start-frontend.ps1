# Starts the SIGNALKAVACH Vite React frontend in local development mode (Windows PowerShell).
$ErrorActionPreference = "Stop"

$FrontendDir = Join-Path $PSScriptRoot "..\frontend"
Set-Location $FrontendDir

if (-not (Test-Path (Join-Path $FrontendDir "node_modules"))) {
    Write-Error "Dependencies not found in frontend\node_modules. Run: cd frontend; npm install"
}

npm run dev
