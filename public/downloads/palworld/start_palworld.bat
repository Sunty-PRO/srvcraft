@echo off
setlocal
title Palworld Dedicated Server
cd /d "%~dp0"

if not exist "%~dp0PalServer.exe" (
  echo PalServer.exe not found in "%~dp0"
  echo Install the server into this folder with SteamCMD first: app_update 2394010 validate
  pause
  exit /b 1
)

echo Starting Palworld on UDP port 8211.
echo Wait for the line: Running Palworld dedicated server on :8211
PalServer.exe -port=8211

echo.
echo Server stopped.
pause
