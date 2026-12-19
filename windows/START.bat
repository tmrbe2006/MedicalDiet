@echo off
chcp 65001 >nul
title Medical Diet Calculator Professional — Launcher
setlocal enabledelayedexpansion
cd /d "%~dp0\.."

set "NODE_ENV=production"
if not defined PORT set "PORT=3000"

rem Optional user override file: windows\port.txt (single line containing port number)
if exist "%~dp0port.txt" (
  set /p PORT=<"%~dp0port.txt"
  set "PORT=!PORT: =!"
)

rem Use persistent AppData folder when installed, or local .\data folder in Portable mode
if exist "%~dp0.installed" (
  set "DATA_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\data"
  set "BACKUP_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\backups"
) else (
  set "DATA_DIR=%CD%\data"
  set "BACKUP_DIR=%CD%\backups"
)

if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
set "SQLITE_DB_PATH=%DATA_DIR%\mdcp.sqlite"
set "LOG_FILE=%DATA_DIR%\server.log"

rem Check if server is already listening on this port
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:%PORT%/api/health' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if %errorlevel%==0 (
  echo Medical Diet Calculator Professional is already running on http://localhost:%PORT%
  goto :OPEN_APP
)

rem Prefer bundled portable Node.js runtime if present
if exist "%~dp0runtime\node.exe" (
  set "NODE_BIN=%~dp0runtime\node.exe"
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Bundled runtime\node.exe was not found and Node.js is not installed on this PC.
    echo Please reinstall using the Setup EXE or extract the complete Portable ZIP archive.
    pause
    exit /b 1
  )
  set "NODE_BIN=node"
)

rem Prefer compiled pure JS server bundle; fallback to server.ts
if exist "dist\server.mjs" (
  set "SERVER_ENTRY=dist\server.mjs"
) else (
  set "SERVER_ENTRY=server.ts"
)

if not exist "dist\index.html" (
  echo [ERROR] Missing dist\index.html. The application package is incomplete.
  pause
  exit /b 1
)

echo [%DATE% %TIME%] Starting server on port %PORT%... > "%LOG_FILE%"
echo Starting Medical Diet Calculator Professional on http://localhost:%PORT% ...
start "MDCP_SERVER" /min cmd /c ""%NODE_BIN%" --no-warnings "%SERVER_ENTRY%" >> "%LOG_FILE%" 2>&1"

rem Wait up to 20 seconds for /api/health to respond
set "READY=0"
for /l %%I in (1,1,20) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:%PORT%/api/health' -TimeoutSec 1; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
  if !errorlevel!==0 (
    set "READY=1"
    goto :SERVER_READY
  )
  timeout /t 1 /nobreak >nul
)

:SERVER_READY
if "%READY%"=="0" (
  echo.
  echo [ERROR] Server did not start within 20 seconds.
  echo Check log details below (%LOG_FILE%):
  echo ------------------------------------------------------------
  type "%LOG_FILE%"
  echo ------------------------------------------------------------
  pause
  exit /b 1
)

:OPEN_APP
rem Launch via Microsoft Edge App Mode (WebView2-based window, no Electron) or default browser
set "EDGE_EXE="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "EDGE_EXE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE_EXE if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "EDGE_EXE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE_EXE (
  for /f "delims=" %%E in ('where msedge 2^>nul') do (
    if not defined EDGE_EXE set "EDGE_EXE=%%E"
  )
)

if defined EDGE_EXE (
  start "" "%EDGE_EXE%" --app=http://localhost:%PORT% --window-size=1366,860
) else (
  start "" "http://localhost:%PORT%"
)
endlocal
