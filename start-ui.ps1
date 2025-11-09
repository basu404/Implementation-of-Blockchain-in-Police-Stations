$ErrorActionPreference = "Stop"
$env:PORT = 5180
Write-Host "Starting DigitalFIR UI server on http://localhost:$($env:PORT)/web/index.html" -ForegroundColor Cyan
Start-Process "http://localhost:$($env:PORT)/web/index.html"
npm --prefix "$PSScriptRoot\dapp" run start:web
