@echo off
title Medical Diet Calculator Professional - Stop Server
setlocal enabledelayedexpansion
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"

set "APP_DATA_NAME=MedicalDietCalculatorPro"
if exist "%~dp0.trial" (
  set "APP_DATA_NAME=MedicalDietCalculatorPro_Trial"
  if not defined PORT set "PORT=3001"
) else (
  if not defined PORT set "PORT=3000"
)
if exist "%~dp0port.txt" (
  set /p PORT=<"%~dp0port.txt"
  set "PORT=!PORT: =!"
  set "PORT=!PORT:	=!"
)

if exist "%~dp0.installed" (
  set "DATA_DIR=%LOCALAPPDATA%\%APP_DATA_NAME%\data"
) else (
  set "DATA_DIR=%APP_ROOT%\data"
)
set "PID_FILE=%DATA_DIR%\server.pid"

echo Stopping Medical Diet Calculator Professional server on port %PORT%...

if exist "%PID_FILE%" (
  set /p SAVED_PID=<"%PID_FILE%"
  if defined SAVED_PID (
    set "SAVED_PID=!SAVED_PID: =!"
    taskkill /pid !SAVED_PID! /t /f >nul 2>nul
  )
  del /f /q "%PID_FILE%" >nul 2>nul
)

taskkill /fi "WINDOWTITLE eq MDCP_SERVER*" /t /f >nul 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
  taskkill /pid %%a /t /f >nul 2>nul
)

echo Server stopped cleanly.
endlocal
exit /b 0
