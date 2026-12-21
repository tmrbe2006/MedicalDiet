@echo off
title Build Medical Diet Calculator Pro - TRIAL EDITION (5 Patients Max)
setlocal disabledelayedexpansion
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"

set "VERSION=1.0.0"
set "NODE_VER=v22.16.0"
set "STAGE=windows\stage_trial"
set "OUTDIR=windows\dist_installer"

echo ============================================================================
echo  Medical Diet Calculator Pro v%VERSION% - TRIAL EDITION Builder (5 Patients)
echo ============================================================================
echo.

if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js 22+ is required on this BUILD machine.
  goto :FAIL
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found on this BUILD machine.
  goto :FAIL
)

echo [1/6] Building self-contained production bundle...
call npm install --no-audit --no-fund
if errorlevel 1 goto :FAIL
call npm run test:science
if errorlevel 1 goto :FAIL
call npm run build:all
if errorlevel 1 goto :FAIL

echo.
echo [2/6] Ensuring portable Node.js %NODE_VER% Windows x64 is bundled...
set "NEED_NODE=1"
if exist "windows\runtime\node.exe" (
  for %%F in ("windows\runtime\node.exe") do (
    if %%~zF GTR 10000000 set "NEED_NODE=0"
  )
)
if "%NEED_NODE%"=="1" goto :DOWNLOAD_NODE
goto :STAGE_FILES

:DOWNLOAD_NODE
if not exist "windows\runtime" mkdir "windows\runtime"
echo Downloading https://nodejs.org/dist/%NODE_VER%/win-x64/node.exe ...
powershell -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing -Uri 'https://nodejs.org/dist/%NODE_VER%/win-x64/node.exe' -OutFile 'windows\runtime\node.exe'"
if errorlevel 1 goto :FAIL

:STAGE_FILES
echo.
echo [3/6] Staging ISOLATED Trial Edition bundle (NO private keys, NO keygen, NO node_modules)...
if exist "%STAGE%" rmdir /s /q "%STAGE%"
if not exist "%OUTDIR%" mkdir "%OUTDIR%"
mkdir "%STAGE%\windows\runtime"
mkdir "%STAGE%\dist"
mkdir "%STAGE%\docs"

xcopy /e /i /y "dist" "%STAGE%\dist" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\START.bat" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\STOP.bat" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\BACKUP.bat" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\RESTORE.bat" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\CREATE_SHORTCUT.bat" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\app-icon.ico" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\backup.mjs" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\README_WINDOWS.md" "%STAGE%\windows\" >nul
if errorlevel 1 goto :FAIL
copy /y "windows\runtime\node.exe" "%STAGE%\windows\runtime\node.exe" >nul
if errorlevel 1 goto :FAIL
if exist "docs" xcopy /e /i /y "docs" "%STAGE%\docs" >nul

rem Mark this package strictly as TRIAL EDITION (5 patients max, port 3001, separate data folder)
echo trial> "%STAGE%\windows\.trial"

echo.
echo [4/6] Verifying Trial package safety (zero private keys / zero keygen / zero node_modules)...
if exist "%STAGE%\license_keys" (
  echo [SECURITY ERROR] license_keys leaked into stage_trial!
  goto :FAIL
)
if exist "%STAGE%\tools\keygen.mjs" (
  echo [SECURITY ERROR] keygen.mjs leaked into stage_trial!
  goto :FAIL
)
if exist "%STAGE%\windows\KEY_GENERATOR.bat" (
  echo [SECURITY ERROR] KEY_GENERATOR.bat leaked into stage_trial!
  goto :FAIL
)
if exist "%STAGE%\DB" (
  echo [ERROR] Trial package must start with an EMPTY database! Found unexpected DB\ folder in stage_trial.
  goto :FAIL
)
if exist "%STAGE%\data" (
  echo [ERROR] Trial package must start with an EMPTY database! Found unexpected data\ folder in stage_trial.
  goto :FAIL
)
for %%P in (
  "%STAGE%\dist\index.html"
  "%STAGE%\dist\server.mjs"
  "%STAGE%\docs\USER_MANUAL_AR.html"
  "%STAGE%\windows\runtime\node.exe"
  "%STAGE%\windows\app-icon.ico"
  "%STAGE%\windows\START.bat"
  "%STAGE%\windows\.trial"
) do (
  if not exist %%P (
    echo [ERROR] Missing required Trial file: %%P
    goto :FAIL
  )
)

echo.
echo [5/6] Creating Trial Portable ZIP package...
if exist "%STAGE%\windows\.installed" del /f /q "%STAGE%\windows\.installed" >nul 2>nul
set "PORTABLE_ZIP=%OUTDIR%\MedicalDietCalculatorPro_Trial_Portable_%VERSION%.zip"
if exist "%PORTABLE_ZIP%" del /f /q "%PORTABLE_ZIP%"
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; Compress-Archive -Path '%STAGE%\*' -DestinationPath '%PORTABLE_ZIP%' -CompressionLevel Optimal"
if errorlevel 1 goto :FAIL
echo Created: %PORTABLE_ZIP%

echo.
echo [6/6] Compiling Trial Setup EXE with Inno Setup 6...
echo installed> "%STAGE%\windows\.installed"

set "ISCC="
if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if not defined ISCC if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe"
if not defined ISCC if exist "%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" set "ISCC=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"

if not defined ISCC goto :NO_INNO

"%ISCC%" "windows\installer_trial.iss"
if errorlevel 1 goto :FAIL

echo.
echo ============================================================================
echo  SUCCESS! Trial Edition releases are ready (5 patients max, upgradable via key):
for %%F in ("%PORTABLE_ZIP%") do echo   Trial Portable ZIP : %%~fF - %%~zF bytes
for %%F in ("%OUTDIR%\MedicalDietCalculatorPro_Trial_Setup_%VERSION%.exe") do echo   Trial Setup EXE    : %%~fF - %%~zF bytes
echo ============================================================================
echo Private signing key remains safely ONLY in license_keys\private.pem.
if not defined CI pause
exit /b 0

:NO_INNO
echo.
echo Trial Portable ZIP ready: %PORTABLE_ZIP%
echo Install Inno Setup 6 from https://jrsoftware.org/isdl.php to compile the Setup EXE.
if not defined CI pause
exit /b 0

:FAIL
if not defined CI pause
exit /b 1
