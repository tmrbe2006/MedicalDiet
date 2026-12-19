@echo off
chcp 65001 >nul
title Medical Diet Calculator Professional — Backup SQLite Database
setlocal
cd /d "%~dp0\.."

if exist "%~dp0.installed" (
  set "DATA_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\data"
  set "BACKUP_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\backups"
) else (
  set "DATA_DIR=%CD%\data"
  set "BACKUP_DIR=%CD%\backups"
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

rem Prefer bundled Node.js SQLite VACUUM INTO for a consistent live backup (WAL-safe)
if exist "%~dp0runtime\node.exe" (
  set "NODE_BIN=%~dp0runtime\node.exe"
) else (
  set "NODE_BIN=node"
)

set "SRC_DB=%SRC%"
set "DST_DB=%DST%"
"%NODE_BIN%" --no-warnings --input-type=module -e "import { DatabaseSync } from 'node:sqlite'; const db = new DatabaseSync(process.env.SRC_DB); const target = process.env.DST_DB.replace(/'/g, \"''\"); db.exec(\"VACUUM INTO '\" + target + \"'\"); db.close();" 2>nul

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
