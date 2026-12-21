@echo off
title Create Desktop Shortcut - Medical Diet Calculator Professional
setlocal
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"
set "TARGET_BAT=%~dp0START.bat"
set "ICON_FILE=%~dp0app-icon.ico"
set "SHORTCUT_NAME=Medical Diet Calculator Professional.lnk"

if not exist "%TARGET_BAT%" (
  echo [ERROR] Could not find %TARGET_BAT%
  if not defined CI pause
  exit /b 1
)
if not exist "%ICON_FILE%" (
  echo [ERROR] Could not find icon file %ICON_FILE%
  if not defined CI pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $desktop = [Environment]::GetFolderPath('Desktop'); $lnkPath = Join-Path $desktop $env:SHORTCUT_NAME; $ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut($lnkPath); $sc.TargetPath = $env:TARGET_BAT; $sc.WorkingDirectory = $env:APP_ROOT; $sc.IconLocation = ($env:ICON_FILE + ',0'); $sc.Description = 'Medical Diet Calculator Professional'; $sc.WindowStyle = 7; $sc.Save(); Write-Host ('Desktop shortcut created: ' + $lnkPath);"
if errorlevel 1 (
  echo [ERROR] Failed to create Desktop shortcut.
  if not defined CI pause
  exit /b 1
)

rem Prompt Windows shell to refresh Desktop icon cache immediately
if exist "%SystemRoot%\System32\ie4uinit.exe" "%SystemRoot%\System32\ie4uinit.exe" -show >nul 2>nul

echo Desktop shortcut created with the custom application icon!
if not defined CI pause
endlocal
exit /b 0
