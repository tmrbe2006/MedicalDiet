@echo off
title Build Medical Diet Calculator Professional - EXE and Portable ZIP
setlocal enabledelayedexpansion
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"

set "VERSION=1.0.0"
set "NODE_VER=v22.16.0"
set "STAGE=windows\stage"
set "OUTDIR=windows\dist_installer"

echo ============================================================================
echo  Medical Diet Calculator Professional v%VERSION% - Self-Contained Builder
echo ============================================================================
echo.

rem Check standard Node.js install locations in case PATH has not refreshed yet
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is required on this BUILD machine.
  echo Install Node.js 22 LTS from https://nodejs.org/ and re-run BUILD_EXE.bat.
  goto :FAIL
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found on this BUILD machine.
  goto :FAIL
)

echo [1/7] Installing build dependencies, running tests, and building...
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo [ERROR] npm install failed.
  goto :FAIL
)
call npm run test:science
if errorlevel 1 (
  echo [ERROR] Scientific validation tests failed. Build aborted.
  goto :FAIL
)
call npm run build:all
if errorlevel 1 (
  echo [ERROR] Production build failed.
  goto :FAIL
)

echo.
echo [2/7] Ensuring portable Node.js %NODE_VER% Windows x64 is bundled...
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
if errorlevel 1 (
  echo [ERROR] Failed to download node.exe.
  echo Copy Node.js 22+ x64 node.exe manually into windows\runtime\node.exe and re-run.
  goto :FAIL
)
for %%F in ("windows\runtime\node.exe") do (
  if %%~zF LSS 10000000 (
    echo [ERROR] Downloaded node.exe is invalid or truncated.
    del /f /q "windows\runtime\node.exe" >nul 2>nul
    goto :FAIL
  )
)

:STAGE_FILES
echo.
echo [3/7] Staging clean self-contained Windows bundle...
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
if exist ".env.example" copy /y ".env.example" "%STAGE%\.env.example" >nul

rem Write minimal runtime-only package.json containing express and zod
node -e "const fs=require('fs'), path=require('path'); const pkg=JSON.parse(fs.readFileSync('package.json','utf8')); const deps={express:pkg.dependencies.express,zod:pkg.dependencies.zod}; if(!deps.express||!deps.zod){throw new Error('Missing express or zod in root package.json');} fs.writeFileSync(path.join(process.env.STAGE,'package.json'), JSON.stringify({name:'medical-diet-calculator-pro',version:process.env.VERSION,private:true,type:'module',dependencies:deps}, null, 2));"
if errorlevel 1 (
  echo [ERROR] Failed to generate minimal runtime package.json.
  goto :FAIL
)

echo.
echo [4/7] Installing minimal runtime dependencies - express and zod...
pushd "%STAGE%"
call npm install --omit=dev --ignore-scripts --no-audit --no-fund
set "NPM_ERR=%ERRORLEVEL%"
popd
if not "%NPM_ERR%"=="0" (
  echo [ERROR] Failed to install runtime dependencies inside stage.
  goto :FAIL
)

echo.
echo [5/7] Verifying staged self-contained package...
for %%P in (
  "%STAGE%\dist\index.html"
  "%STAGE%\dist\server.mjs"
  "%STAGE%\dist\favicon.ico"
  "%STAGE%\dist\app-icon.png"
  "%STAGE%\dist\app-icon.jpg"
  "%STAGE%\windows\runtime\node.exe"
  "%STAGE%\windows\app-icon.ico"
  "%STAGE%\windows\CREATE_SHORTCUT.bat"
  "%STAGE%\windows\START.bat"
  "%STAGE%\windows\STOP.bat"
  "%STAGE%\windows\BACKUP.bat"
  "%STAGE%\windows\RESTORE.bat"
  "%STAGE%\windows\backup.mjs"
  "%STAGE%\windows\README_WINDOWS.md"
  "%STAGE%\node_modules\express\package.json"
  "%STAGE%\node_modules\zod\package.json"
) do (
  if not exist %%P (
    echo [ERROR] Missing required release file: %%P
    goto :FAIL
  )
)

rem Verify bundled dist\server.mjs only imports packages present in stage\package.json
node -e "const fs=require('fs'); const src=fs.readFileSync(process.env.STAGE+'/dist/server.mjs','utf8'); const pkg=JSON.parse(fs.readFileSync(process.env.STAGE+'/package.json','utf8')); const allowed=new Set(Object.keys(pkg.dependencies)); const matches=[...src.matchAll(/from\s+[\x22']([^\x22']+)[\x22']/g)].map(m=>m[1]); const missing=[...new Set(matches.filter(s=>!s.startsWith('node:')&&!s.startsWith('.')&&!allowed.has(s)))]; if(missing.length){console.error('Missing staged runtime packages:',missing);process.exit(1);} console.log('Bundle imports verified:',matches.length,'statements OK');"
if errorlevel 1 (
  echo [ERROR] dist\server.mjs references packages missing from staged runtime.
  goto :FAIL
)

"%STAGE%\windows\runtime\node.exe" --no-warnings --check "%STAGE%\dist\server.mjs"
if errorlevel 1 (
  echo [ERROR] Bundled node.exe failed syntax check on dist\server.mjs.
  goto :FAIL
)
pushd "%STAGE%"
"windows\runtime\node.exe" --no-warnings -e "import('express').then(()=>import('zod')).then(()=>import('node:sqlite')).then(()=>console.log('Runtime imports OK: express, zod, node:sqlite'))"
set "IMP_ERR=%ERRORLEVEL%"
popd
if not "%IMP_ERR%"=="0" (
  echo [ERROR] Runtime import verification failed inside stage.
  goto :FAIL
)

echo.
echo [6/7] Creating Portable ZIP package without .installed marker...
if exist "%STAGE%\windows\.installed" del /f /q "%STAGE%\windows\.installed" >nul 2>nul
set "PORTABLE_ZIP=%OUTDIR%\MedicalDietCalculatorPro_Portable_%VERSION%.zip"
if exist "%PORTABLE_ZIP%" del /f /q "%PORTABLE_ZIP%"
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; Compress-Archive -Path '%STAGE%\*' -DestinationPath '%PORTABLE_ZIP%' -CompressionLevel Optimal; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead((Resolve-Path '%PORTABLE_ZIP%').Path); try { $entries=$z.Entries | ForEach-Object { $_.FullName.Replace('\','/') }; $req=@('dist/index.html','dist/server.mjs','dist/favicon.ico','windows/runtime/node.exe','windows/app-icon.ico','windows/START.bat','windows/CREATE_SHORTCUT.bat','node_modules/express/package.json','node_modules/zod/package.json'); foreach($r in $req){ if($entries -notcontains $r){ throw ('Missing inside ZIP: ' + $r) } } Write-Host ('ZIP verified: ' + $entries.Count + ' files OK') } finally { $z.Dispose() }"
if errorlevel 1 (
  echo [ERROR] Failed to create or verify Portable ZIP archive.
  goto :FAIL
)
echo Created: %PORTABLE_ZIP%

echo.
echo [7/7] Compiling Windows Setup EXE with Inno Setup 6...
echo installed> "%STAGE%\windows\.installed"

set "ISCC="
if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if not defined ISCC if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe"
if not defined ISCC if exist "%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" set "ISCC=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"

if not defined ISCC goto :NO_INNO

"%ISCC%" "windows\installer.iss"
if errorlevel 1 (
  echo [ERROR] Inno Setup compilation failed.
  goto :FAIL
)

echo.
echo ============================================================================
echo  SUCCESS! Both self-contained Windows releases are ready:
for %%F in ("%PORTABLE_ZIP%") do echo   Portable ZIP : %%~fF - %%~zF bytes
for %%F in ("%OUTDIR%\MedicalDietCalculatorPro_Setup_%VERSION%.exe") do echo   Setup EXE    : %%~fF - %%~zF bytes
echo ============================================================================
echo Both run on any clean Windows 10/11 64-bit PC with zero prerequisites.
if not defined CI pause
exit /b 0

:NO_INNO
echo.
echo ============================================================================
echo  Portable ZIP is ready:
for %%F in ("%PORTABLE_ZIP%") do echo   %%~fF - %%~zF bytes
echo.
echo  NOTE: Inno Setup 6 was not found on this machine.
echo  Install Inno Setup 6 from https://jrsoftware.org/isdl.php then re-run
echo  windows\BUILD_EXE.bat to compile the Setup .exe installer.
echo ============================================================================
if not defined CI pause
exit /b 0

:FAIL
if not defined CI pause
exit /b 1
