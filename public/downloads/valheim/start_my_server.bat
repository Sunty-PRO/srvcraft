@echo off
setlocal
title Valheim Dedicated Server
cd /d "%~dp0"

if not exist "%~dp0valheim_server.exe" (
  echo valheim_server.exe not found in %~dp0
  echo Install Valheim Dedicated Server ^(Steam tool or SteamCMD app 896660^) into this folder.
  pause
  exit /b 1
)

set "SteamAppId=892970"

rem Edit these 3 values: server name, world name and password.
rem Password: at least 5 characters and it must not be part of the server name.
rem Add -crossplay at the end of the launch line only if console players or join codes are needed.
"%~dp0valheim_server.exe" -nographics -batchmode -name "SrvCraft Valheim" -port 2456 -world "Midgard" -password "change-me" -public 1

echo Server stopped.
pause
