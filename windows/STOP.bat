@echo off
title Medical Diet Calculator Professional - Stop Server
setlocal enabledelayedexpansion

if not defined PORT set "PORT=3000"
if exist "%~dp0port.txt" (
  set /p PORT=<"%~dp0port.txt"
  set "PORT=!PORT: =!"
)

echo Stopping Medical Diet Calculator Professional server on port %PORT%...
taskkill /fi "WINDOWTITLE eq MDCP_SERVER*" /t /f >nul 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
  taskkill /pid %%a /t /f >nul 2>nul
)
echo Server stopped cleanly.
endlocal
