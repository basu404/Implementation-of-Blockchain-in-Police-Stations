@echo off
setlocal
set PORT=5180
echo Starting DigitalFIR UI server on http://localhost:%PORT%/web/index.html
start "DigitalFIR UI" http://localhost:%PORT%/web/index.html
npm --prefix "%~dp0dapp" run start:web
endlocal
