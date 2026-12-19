@echo off
title Medical Diet Calculator Professional - Launcher
setlocal enabledelayedexpansion
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"

set "NODE_ENV=production"
if not defined PORT set "PORT=3000"

rem Optional user override file: windows\port.txt
if exist "%~dp0port.txt" (
  set /p PORT=<"%~dp0port.txt"
  set "PORT=!PORT: =!"
)

rem Use persistent AppData folder when installed, or local data folder in Portable mode
if exist "%~dp0.installed" (
  set "DATA_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\data"
  set "BACKUP_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\backups"
) else (
  set "DATA_DIR=%APP_ROOT%\data"
  set "BACKUP_DIR=%APP_ROOT%\backups"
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

rem If launched from source folder before building dist, build automatically if Node and npm exist
if not exist "dist\index.html" goto :CHECK_SOURCE_BUILD
if not exist "dist\server.mjs" (
  if exist "package.json" if exist "server.ts" goto :CHECK_SOURCE_BUILD
)
goto :RESOLVE_NODE

:CHECK_SOURCE_BUILD
if not exist "package.json" goto :MISSING_DIST
if not exist "server.ts" goto :MISSING_DIST

if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"

where node >nul 2>nul
if errorlevel 1 goto :MISSING_NODE_FOR_BUILD
where npm >nul 2>nul
if errorlevel 1 goto :MISSING_NODE_FOR_BUILD

echo First run from source folder detected. Building application files...
if not exist "node_modules\vite" (
  echo Installing dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto :BUILD_FAILED
)
echo Building frontend and server bundle...
call npm run build:all
if errorlevel 1 goto :BUILD_FAILED
if exist "dist\index.html" goto :RESOLVE_NODE

:BUILD_FAILED
echo.
echo [ERROR] Automatic build failed. Please run windows\BUILD_EXE.bat to see full details.
if not defined CI pause
exit /b 1

:MISSING_NODE_FOR_BUILD
echo.
echo [ERROR] dist\index.html is missing because the app has not been built yet.
echo Install Node.js 22 LTS from https://nodejs.org/ and run windows\BUILD_EXE.bat first.
echo Or install using the packaged Setup EXE / Portable ZIP.
if not defined CI pause
exit /b 1

:MISSING_DIST
echo.
echo [ERROR] Missing dist\index.html. The application package is incomplete.
echo Please reinstall using the Setup EXE or extract the full Portable ZIP archive.
if not defined CI pause
exit /b 1

:RESOLVE_NODE
if exist "%~dp0runtime\node.exe" (
  set "NODE_BIN=%~dp0runtime\node.exe"
  goto :NODE_READY
)
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Bundled runtime\node.exe was not found and Node.js is not installed on this PC.
  echo Please reinstall using the Setup EXE or install Node.js 22 LTS from https://nodejs.org/.
  if not defined CI pause
  exit /b 1
)
set "NODE_BIN=node"

:NODE_READY
if exist "dist\server.mjs" (
  set "SERVER_ENTRY=dist\server.mjs"
) else (
  set "SERVER_ENTRY=server.ts"
)

echo [%DATE% %TIME%] Starting server on port %PORT%... > "%LOG_FILE%"
echo Starting Medical Diet Calculator Professional on http://localhost:%PORT% ...
start "MDCP_SERVER" /min cmd /c ""%NODE_BIN%" --no-warnings "%SERVER_ENTRY%" >> "%LOG_FILE%" 2>&1"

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
  echo Log file: %LOG_FILE%
  echo ------------------------------------------------------------
  type "%LOG_FILE%"
  echo ------------------------------------------------------------
  if not defined CI pause
  exit /b 1
)

:OPEN_APP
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
