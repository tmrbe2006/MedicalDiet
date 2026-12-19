@echo off
chcp 65001 >nul
title Medical Diet Calculator Professional — Restore SQLite Database
setlocal enabledelayedexpansion
cd /d "%~dp0\.."

if exist "%~dp0.installed" (
  set "DATA_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\data"
  set "BACKUP_DIR=%LOCALAPPDATA%\MedicalDietCalculatorPro\backups"
) else (
  set "DATA_DIR=%CD%\data"
  set "BACKUP_DIR=%CD%\backups"
)

if "%~1"=="" (
  echo Usage: RESTORE.bat "%BACKUP_DIR%\mdcp_YYYYMMDD_HHMMSS.sqlite"
  echo.
  echo Available backups in %BACKUP_DIR%:
  dir /b "%BACKUP_DIR%\*.sqlite" 2>nul
  if not defined CI pause
  exit /b 1
)
if not exist "%~1" (
  echo [ERROR] Backup file not found: %~1
  if not defined CI pause
  exit /b 1
)

call "%~dp0STOP.bat"
timeout /t 1 /nobreak >nul
if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"

rem Keep a safety copy of the current database before replacing it
if exist "%DATA_DIR%\mdcp.sqlite" (
  if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
  for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set "STAMP=%%I"
  copy /y "%DATA_DIR%\mdcp.sqlite" "%BACKUP_DIR%\pre_restore_!STAMP!.sqlite" >nul 2>nul
)

rem Remove stale WAL/SHM files so old transactions cannot corrupt the restored database
if exist "%DATA_DIR%\mdcp.sqlite-wal" del /f /q "%DATA_DIR%\mdcp.sqlite-wal" >nul 2>nul
if exist "%DATA_DIR%\mdcp.sqlite-shm" del /f /q "%DATA_DIR%\mdcp.sqlite-shm" >nul 2>nul

copy /y "%~1" "%DATA_DIR%\mdcp.sqlite" >nul
if errorlevel 1 (
  echo [ERROR] Could not restore database file.
  if not defined CI pause
  exit /b 1
)
echo Database restored from:
echo   %~1
echo Run START.bat to launch the application.
if not defined CI pause
endlocal
