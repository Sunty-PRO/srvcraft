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

rem ServerHostSettings.json and ServerGameSettings.json in save-data\Settings are authoritative.
rem Do not add CLI port or player-cap overrides unless you intend them to take priority over JSON.

if not exist "%~dp0save-data\Settings" mkdir "%~dp0save-data\Settings"
if not exist "%~dp0save-data\Saves" mkdir "%~dp0save-data\Saves"

set SteamAppId=1604030
echo Starting V Rising Dedicated Server...
echo Server name, ports, player cap and gameplay are read from save-data\Settings JSON files.
if not exist "%~dp0save-data\Settings\ServerHostSettings.json" echo WARNING: save-data\Settings\ServerHostSettings.json is missing; copy both JSON files there first.
if not exist "%~dp0save-data\Settings\ServerGameSettings.json" echo WARNING: save-data\Settings\ServerGameSettings.json is missing; copy both JSON files there first.
echo Wait for: [Server] Startup Completed - Disabling Scene Loading Systems
echo The server autosaves every 120 seconds. Wait for a save before closing this window.
"%~dp0VRisingServer.exe" -persistentDataPath "%~dp0save-data"
echo Server stopped with exit code %ERRORLEVEL%.
pause
endlocal
