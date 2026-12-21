@echo off
title Medical Diet Calculator Professional - Launcher
setlocal disabledelayedexpansion

set "SCRIPT_DIR=%~dp0"
if "%SCRIPT_DIR:~-1%"=="\" set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

rem Locate APP_ROOT robustly:
rem 1) Standard layout: <APP_ROOT>\windows\START.bat
rem 2) Root layout:     <APP_ROOT>\START.bat
rem 3) Copied to Desktop: fall back to default installed folder in %LOCALAPPDATA%
set "APP_ROOT="
for %%I in ("%~dp0..") do set "CANDIDATE_PARENT=%%~fI"
if "%CANDIDATE_PARENT:~-1%"=="\" set "CANDIDATE_PARENT=%CANDIDATE_PARENT:~0,-1%"

if exist "%CANDIDATE_PARENT%\dist\index.html" set "APP_ROOT=%CANDIDATE_PARENT%"
if not defined APP_ROOT if exist "%CANDIDATE_PARENT%\package.json" if exist "%CANDIDATE_PARENT%\server.ts" set "APP_ROOT=%CANDIDATE_PARENT%"
if not defined APP_ROOT if exist "%SCRIPT_DIR%\dist\index.html" set "APP_ROOT=%SCRIPT_DIR%"
if not defined APP_ROOT if exist "%SCRIPT_DIR%\package.json" if exist "%SCRIPT_DIR%\server.ts" set "APP_ROOT=%SCRIPT_DIR%"
if not defined APP_ROOT if exist "%LOCALAPPDATA%\Programs\MedicalDietCalculatorPro\dist\index.html" set "APP_ROOT=%LOCALAPPDATA%\Programs\MedicalDietCalculatorPro"
if not defined APP_ROOT set "APP_ROOT=%CANDIDATE_PARENT%"

cd /d "%APP_ROOT%" 2>nul

rem Check if user launched START.bat directly from inside a ZIP archive (Windows Temp extraction)
echo "%SCRIPT_DIR%" | findstr /i "\Temp\Temp" >nul 2>nul
if not errorlevel 1 (
  if not exist "%APP_ROOT%\dist\index.html" (
    echo.
    echo [ERROR] You opened START.bat directly from inside a ZIP archive!
    echo Please RIGHT-CLICK the ZIP file, choose "Extract All...",
    echo then open the extracted folder and run windows\START.bat.
    if not defined CI pause
    exit /b 1
  )
)

set "WIN_DIR=%APP_ROOT%\windows"
if not exist "%WIN_DIR%\START.bat" set "WIN_DIR=%SCRIPT_DIR%"

set "NODE_ENV=production"
set "IS_TRIAL=0"
if exist "%WIN_DIR%\.trial" (
  set "IS_TRIAL=1"
  set "APP_EDITION=trial"
  if not defined PORT set "PORT=3001"
) else (
  if not defined PORT set "PORT=3000"
)

rem Optional user override file: windows\port.txt
if exist "%WIN_DIR%\port.txt" (
  for /f "usebackq tokens=1" %%P in ("%WIN_DIR%\port.txt") do set "PORT=%%P"
)

rem Resolve Node.js binary FIRST (bundled portable runtime preferred)
set "NODE_BIN="
if exist "%WIN_DIR%\runtime\node.exe" (
  set "NODE_BIN=%WIN_DIR%\runtime\node.exe"
) else if exist "%SCRIPT_DIR%\runtime\node.exe" (
  set "NODE_BIN=%SCRIPT_DIR%\runtime\node.exe"
) else (
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
  if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
  if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
  for /f "delims=" %%N in ('where node 2^>nul') do (
    if not defined NODE_BIN set "NODE_BIN=%%N"
  )
)

rem Ensure built frontend and server exist (NO node_modules or package.json needed for self-contained dist\server.mjs!)
if not exist "%APP_ROOT%\dist\index.html" goto :CHECK_SOURCE_BUILD
if not exist "%APP_ROOT%\dist\server.mjs" goto :CHECK_SOURCE_BUILD

rem Detect legacy externalized dist\server.mjs that still requires node_modules\express
set "NEEDS_EXTERNAL_EXPRESS=0"
findstr /r /c:"from [\"']express[\"']" "%APP_ROOT%\dist\server.mjs" >nul 2>nul
if not errorlevel 1 (
  if not exist "%APP_ROOT%\node_modules\express\package.json" (
    set "NEEDS_EXTERNAL_EXPRESS=1"
  )
)
if "%NEEDS_EXTERNAL_EXPRESS%"=="1" goto :CHECK_SOURCE_BUILD
goto :PREPARE_DATA

:CHECK_SOURCE_BUILD
if not exist "%APP_ROOT%\package.json" goto :MISSING_DIST
if not exist "%APP_ROOT%\server.ts" goto :MISSING_DIST
if not defined NODE_BIN goto :MISSING_NODE_FOR_BUILD
where npm >nul 2>nul
if errorlevel 1 goto :MISSING_NODE_FOR_BUILD

echo First run from source folder detected. Building self-contained application files...
if not exist "%APP_ROOT%\node_modules\vite\package.json" (
  echo Installing dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto :BUILD_FAILED
)
echo Building frontend and self-contained server bundle...
call npm run build:all
if errorlevel 1 goto :BUILD_FAILED
if not exist "%APP_ROOT%\dist\index.html" goto :BUILD_FAILED
if not exist "%APP_ROOT%\dist\server.mjs" goto :BUILD_FAILED
goto :PREPARE_DATA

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
echo [ERROR] Missing required runtime files!
echo ------------------------------------------------------------
echo Script folder : %SCRIPT_DIR%
echo App root      : %APP_ROOT%
echo ------------------------------------------------------------
if exist "%APP_ROOT%\dist\index.html" (echo   [OK]      dist\index.html) else (echo   [MISSING] dist\index.html)
if exist "%APP_ROOT%\dist\server.mjs" (echo   [OK]      dist\server.mjs) else (echo   [MISSING] dist\server.mjs)
if "%NEEDS_EXTERNAL_EXPRESS%"=="1" (
  echo   [LEGACY]  dist\server.mjs is an OLD build that still requires node_modules\express!
  echo             Please rebuild using the updated windows\BUILD_EXE.bat or reinstall the new package.
)
if exist "%APP_ROOT%\node_modules\express\package.json" (echo   [OK]      node_modules\express\package.json ^(optional^)) else (echo   [INFO]    node_modules\express ^(not needed with new self-contained dist\server.mjs^))
if exist "%APP_ROOT%\package.json" (echo   [OK]      package.json ^(source only^)) else (echo   [INFO]    package.json ^(not needed for packaged release^))
if exist "%APP_ROOT%\server.ts" (echo   [OK]      server.ts ^(source only^)) else (echo   [INFO]    server.ts ^(not needed for packaged release^))
echo ------------------------------------------------------------
echo Possible causes:
echo   1. If you ran START.bat from inside a ZIP file: Extract All first.
echo   2. If you copied START.bat to Desktop: delete it and run windows\CREATE_SHORTCUT.bat.
echo   3. If dist\server.mjs is an old build without node_modules: rebuild with the new
echo      windows\BUILD_EXE.bat (produces a 100%% self-contained single-file server).
echo.
if not defined CI pause
exit /b 1

:PREPARE_DATA
if not defined NODE_BIN (
  echo [ERROR] Bundled windows\runtime\node.exe was not found and Node.js is not installed on this PC.
  echo Please reinstall using the Setup EXE or install Node.js 22 LTS from https://nodejs.org/.
  if not defined CI pause
  exit /b 1
)

rem Store SQLite database directly inside the program folder at \DB (Main & Trial stay isolated in their own folders)
set "DATA_DIR=%APP_ROOT%\DB"
set "BACKUP_DIR=%APP_ROOT%\DB\backups"

if not exist "%DATA_DIR%" mkdir "%DATA_DIR%" 2>nul
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%" 2>nul

rem Verify write permission inside \DB without parenthesized blocks
if exist "%DATA_DIR%\.write_test" del /f /q "%DATA_DIR%\.write_test" >nul 2>nul
> "%DATA_DIR%\.write_test" echo ok 2>nul
if exist "%DATA_DIR%\.write_test" goto :WRITE_OK
echo.
echo [ERROR] Cannot write to database folder: %DATA_DIR%
echo Please install or extract the program in a writable folder, not protected Program Files.
if not defined CI pause
exit /b 1

:WRITE_OK
del /f /q "%DATA_DIR%\.write_test" >nul 2>nul

rem One-time seamless migration for Main Edition users upgrading from old AppData\data path
if "%IS_TRIAL%"=="0" if not exist "%DATA_DIR%\mdcp.sqlite" if exist "%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite" call :MIGRATE_LEGACY_DB

set "SQLITE_DB_PATH=%DATA_DIR%\mdcp.sqlite"
set "LOG_FILE=%DATA_DIR%\server.log"
set "ERR_LOG_FILE=%DATA_DIR%\server.err.log"
set "PID_FILE=%DATA_DIR%\server.pid"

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
if not errorlevel 1 goto :START_WAIT
echo [WARN] PowerShell launcher failed; trying fallback launch mode...
start "MDCP_SERVER" /min "%NODE_BIN%" --no-warnings "%SERVER_ENTRY%"

:START_WAIT
set "READY=0"
set /a WAIT_TRIES=0

:WAIT_LOOP
call :CHECK_HEALTH
if "%HEALTH_OK%"=="1" (
  set "READY=1"
  goto :AFTER_WAIT
)
set /a WAIT_TRIES+=1
if %WAIT_TRIES% GEQ 30 goto :AFTER_WAIT
ping -n 2 127.0.0.1 >nul
goto :WAIT_LOOP

:AFTER_WAIT
if "%READY%"=="1" goto :OPEN_APP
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

:MIGRATE_LEGACY_DB
echo Migrating existing database from AppData to %DATA_DIR%\mdcp.sqlite ...
copy /y "%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite" "%DATA_DIR%\mdcp.sqlite" >nul 2>nul
if exist "%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite-wal" copy /y "%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite-wal" "%DATA_DIR%\mdcp.sqlite-wal" >nul 2>nul
if exist "%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite-shm" copy /y "%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite-shm" "%DATA_DIR%\mdcp.sqlite-shm" >nul 2>nul
exit /b 0
