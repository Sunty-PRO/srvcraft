@echo off
setlocal
title Rust Dedicated Server
cd /d "%~dp0"

if not exist "%~dp0RustDedicated.exe" (
  echo RustDedicated.exe not found in %~dp0
  echo Install app 258550 into this folder with SteamCMD first.
  pause
  exit /b 1
)

RustDedicated.exe -batchmode ^
  +server.identity "my_server" ^
  +server.hostname "Rust Quickstart" ^
  +server.level "Procedural Map" ^
  +server.port 28015 ^
  +server.queryport 28017 ^
  +server.maxplayers 50 ^
  +server.worldsize 4000 ^
  +server.seed 12345 ^
  +server.saveinterval 600 ^
  +rcon.web 1 ^
  +rcon.port 28016 ^
  +rcon.password "change-me-rcon" ^
  +app.port 28082

echo RustDedicated exited with code %ERRORLEVEL%.
pause
