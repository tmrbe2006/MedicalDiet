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
  set "PORT=!PORT:	=!"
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
set "ERR_LOG_FILE=%DATA_DIR%\server.err.log"
set "PID_FILE=%DATA_DIR%\server.pid"

rem Resolve Node.js binary FIRST (bundled portable runtime preferred)
set "NODE_BIN="
if exist "%~dp0runtime\node.exe" (
  set "NODE_BIN=%~dp0runtime\node.exe"
) else (
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
  if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
  if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
  for /f "delims=" %%N in ('where node 2^>nul') do (
    if not defined NODE_BIN set "NODE_BIN=%%N"
  )
)

rem Ensure production build artifacts exist (or build from source if running from repo)
if not exist "%APP_ROOT%\dist\index.html" goto :CHECK_SOURCE_BUILD
if not exist "%APP_ROOT%\dist\server.mjs" goto :CHECK_SOURCE_BUILD
if not exist "%APP_ROOT%\node_modules\express\package.json" goto :CHECK_SOURCE_BUILD
goto :CHECK_NODE

:CHECK_SOURCE_BUILD
if not exist "%APP_ROOT%\package.json" goto :MISSING_DIST
if not exist "%APP_ROOT%\server.ts" goto :MISSING_DIST
if not defined NODE_BIN goto :MISSING_NODE_FOR_BUILD
where npm >nul 2>nul
if errorlevel 1 goto :MISSING_NODE_FOR_BUILD

echo First run from source folder detected. Building application files...
if not exist "%APP_ROOT%\node_modules\vite\package.json" (
  echo Installing dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto :BUILD_FAILED
)
echo Building frontend and server bundle...
call npm run build:all
if errorlevel 1 goto :BUILD_FAILED
if not exist "%APP_ROOT%\dist\index.html" goto :BUILD_FAILED
if not exist "%APP_ROOT%\dist\server.mjs" goto :BUILD_FAILED
goto :CHECK_NODE

:BUILD_FAILED
echo.
echo [ERROR] Automatic build failed. Please run windows\BUILD_EXE.bat to see full details.
if not defined CI pause
exit /b 1

:MISSING_NODE_FOR_BUILD
echo.
echo [ERROR] Application build files are missing and Node.js is not installed.
echo Install Node.js 22 LTS from https://nodejs.org/ and run windows\BUILD_EXE.bat first,
echo or use the packaged Setup EXE / Portable ZIP.
if not defined CI pause
exit /b 1

:MISSING_DIST
echo.
echo [ERROR] Missing required runtime files (dist\index.html, dist\server.mjs, or node_modules\express).
echo Please reinstall using the Setup EXE or extract the FULL Portable ZIP archive.
if not defined CI pause
exit /b 1

:CHECK_NODE
if not defined NODE_BIN (
  echo [ERROR] Bundled windows\runtime\node.exe was not found and Node.js is not installed on this PC.
  echo Please reinstall using the Setup EXE or install Node.js 22 LTS from https://nodejs.org/.
  if not defined CI pause
  exit /b 1
)

rem Check if server is already listening on http://127.0.0.1:%PORT%
call :CHECK_HEALTH
if "%HEALTH_OK%"=="1" (
  echo Medical Diet Calculator Professional is already running on http://127.0.0.1:%PORT%
  goto :OPEN_APP
)

rem Launch server cleanly via PowerShell Start-Process (handles spaces and Unicode paths safely, no flashing window)
echo [%DATE% %TIME%] Starting server on port %PORT%... > "%LOG_FILE%"
type nul > "%ERR_LOG_FILE%"
if exist "%PID_FILE%" del /f /q "%PID_FILE%" >nul 2>nul

echo Starting Medical Diet Calculator Professional on http://127.0.0.1:%PORT% ...
set "SERVER_ENTRY=%APP_ROOT%\dist\server.mjs"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $q=[char]34; $p = Start-Process -FilePath $env:NODE_BIN -ArgumentList @('--no-warnings', ($q + $env:SERVER_ENTRY + $q)) -WorkingDirectory $env:APP_ROOT -WindowStyle Hidden -RedirectStandardOutput $env:LOG_FILE -RedirectStandardError $env:ERR_LOG_FILE -PassThru; Set-Content -Path $env:PID_FILE -Value $p.Id -Encoding ASCII;"
if errorlevel 1 (
  echo [ERROR] Failed to launch background server process.
  echo Trying fallback launch mode...
  start "MDCP_SERVER" /min "%NODE_BIN%" --no-warnings "%SERVER_ENTRY%"
)

set "READY=0"
for /l %%I in (1,1,30) do (
  call :CHECK_HEALTH
  if "!HEALTH_OK!"=="1" (
    set "READY=1"
    goto :SERVER_READY
  )
  ping -n 2 127.0.0.1 >nul
)

:SERVER_READY
if "%READY%"=="0" (
  echo.
  echo [ERROR] Server did not start within 30 seconds on port %PORT%.
  echo Data dir : %DATA_DIR%
  echo Stdout   : %LOG_FILE%
  echo Stderr   : %ERR_LOG_FILE%
  echo ------------------------------------------------------------
  if exist "%LOG_FILE%" type "%LOG_FILE%"
  if exist "%ERR_LOG_FILE%" type "%ERR_LOG_FILE%"
  echo ------------------------------------------------------------
  echo Tip: If port %PORT% is busy, create windows\port.txt containing e.g. 3050.
  if not defined CI pause
  exit /b 1
)

:OPEN_APP
set "APP_URL=http://127.0.0.1:%PORT%"
set "BROWSER_EXE="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER_EXE if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER_EXE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER_EXE if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER_EXE if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"

if defined BROWSER_EXE (
  start "" "%BROWSER_EXE%" --app=%APP_URL% --window-size=1366,860
) else (
  start "" "%APP_URL%"
)
endlocal
exit /b 0

:CHECK_HEALTH
set "HEALTH_OK=0"
"%NODE_BIN%" --no-warnings -e "const p=process.env.PORT||'3000'; const c=new AbortController(); setTimeout(()=>c.abort(),1500); fetch('http://127.0.0.1:'+p+'/api/health',{signal:c.signal}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1));" >nul 2>nul
if not errorlevel 1 set "HEALTH_OK=1"
exit /b 0
