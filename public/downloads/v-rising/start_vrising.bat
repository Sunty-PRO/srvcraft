@echo off
setlocal
title V Rising Dedicated Server
cd /d "%~dp0"

if not exist "%~dp0VRisingServer.exe" (
  echo VRisingServer.exe was not found in %~dp0
  echo Install V Rising Dedicated Server with SteamCMD app 1829350 into this folder first.
  pause
  exit /b 1
)

if not exist "%~dp0save-data\Settings" mkdir "%~dp0save-data\Settings"
if not exist "%~dp0save-data\Saves" mkdir "%~dp0save-data\Saves"

set SteamAppId=1604030
echo Starting V Rising Dedicated Server...
echo Wait for: [Server] Startup Completed - Disabling Scene Loading Systems
echo The server autosaves every 120 seconds. Wait for a save before closing this window.
"%~dp0VRisingServer.exe" -persistentDataPath "%~dp0save-data"
echo Server stopped with exit code %ERRORLEVEL%.
pause
