@echo off
title Medical Diet Calculator Professional - Backup SQLite Database
setlocal
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"

if exist "%~dp0.installed" (
  set "DATA_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\data"
  set "BACKUP_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\backups"
) else (
  set "DATA_DIR=%APP_ROOT%\data"
  set "BACKUP_DIR=%APP_ROOT%\backups"
)

if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set "STAMP=%%I"
set "SRC=%DATA_DIR%\mdcp.sqlite"
set "DST=%BACKUP_DIR%\mdcp_%STAMP%.sqlite"

if not exist "%SRC%" (
  echo Database file not found at %SRC%
  if not defined CI pause
  exit /b 1
)

if exist "%~dp0runtime\node.exe" (
  set "NODE_BIN=%~dp0runtime\node.exe"
) else (
  set "NODE_BIN=node"
)

if exist "%~dp0backup.mjs" (
  "%NODE_BIN%" --no-warnings "%~dp0backup.mjs" "%SRC%" "%DST%"
)

if not exist "%DST%" (
  copy /y "%SRC%" "%DST%" >nul
  if errorlevel 1 (
    echo [ERROR] Failed to back up database.
    if not defined CI pause
    exit /b 1
  )
)

echo Backup saved successfully to:
echo   %DST%
if not defined CI pause
endlocal
