@echo off
title Medical Diet Calculator Pro - OWNER License Key Generator
setlocal
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"

if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"

set "NODE_BIN="
if exist "%~dp0runtime\node.exe" (
  set "NODE_BIN=%~dp0runtime\node.exe"
) else (
  for /f "delims=" %%N in ('where node 2^>nul') do (
    if not defined NODE_BIN set "NODE_BIN=%%N"
  )
)

if not defined NODE_BIN (
  echo [ERROR] Node.js 22+ is required to run the License Key Generator.
  pause
  exit /b 1
)

if not exist "tools\keygen.mjs" (
  echo [ERROR] Missing tools\keygen.mjs. Run this only from the OWNER source folder.
  pause
  exit /b 1
)

"%NODE_BIN%" --no-warnings "tools\keygen.mjs" %*
echo.
pause
endlocal
exit /b 0
