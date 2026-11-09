@echo off
setlocal
cd /d "%~dp0"
if exist ".tools\node-v22.16.0-win-x64\node.exe" set "PATH=%CD%\.tools\node-v22.16.0-win-x64;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js LTS from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm.cmd ci --no-fund --no-audit
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Open http://127.0.0.1:5173 in your browser. Press Ctrl+C to stop.
call npm.cmd run dev -- --port 5173 --strictPort
pause
