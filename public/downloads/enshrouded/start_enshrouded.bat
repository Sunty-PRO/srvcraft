@echo off
setlocal
title Enshrouded Dedicated Server
cd /d "%~dp0"

if not exist "%~dp0enshrouded_server.exe" (
  echo enshrouded_server.exe not found in "%~dp0".
  echo Install Enshrouded Dedicated Server, Steam app 2278520, into this folder first.
  pause
  exit /b 1
)

if not exist "%~dp0enshrouded_server.json" (
  echo enshrouded_server.json not found in "%~dp0".
  echo Download enshrouded_server.json and put it next to enshrouded_server.exe.
  pause
  exit /b 1
)

echo Starting Enshrouded dedicated server from "%~dp0"...
echo Wait for: [Session] 'HostOnline' (up)!
enshrouded_server.exe
set "EXIT_CODE=%errorlevel%"
echo.
echo Server stopped. Exit code: %EXIT_CODE%
pause
endlocal