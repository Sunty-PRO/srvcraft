@echo off
setlocal
title 7 Days to Die Dedicated Server
cd /d "%~dp0"

rem ServerName, ServerPort and TelnetPort are configured in serverconfig.xml.
rem SteamCMD validate can overwrite serverconfig.xml with the stock file.
rem Back up your edited config or copy it to a custom name and pass it via -configfile.

if not exist "%~dp07DaysToDieServer.exe" (
  echo 7DaysToDieServer.exe was not found in "%~dp0".
  echo Install the dedicated server first with SteamCMD app 294420:
  echo steamcmd +force_install_dir "%~dp0." +login anonymous +app_update 294420 validate +quit
  pause
  exit /b 1
)

if not exist "%~dp0serverconfig.xml" (
  echo serverconfig.xml was not found in "%~dp0".
  echo Put serverconfig.xml next to this .bat file.
  pause
  exit /b 1
)

if not exist "%~dp0logs" mkdir "%~dp0logs"

echo Starting 7 Days to Die dedicated server...
echo Settings are read from serverconfig.xml next to this file.
echo Wait for "StartGame done" in logs\output_log.txt before joining.
echo Open TCP/UDP 26900 and UDP 26901-26903 in Windows Firewall.

"%~dp07DaysToDieServer.exe" -logfile "%~dp0logs\output_log.txt" -quit -batchmode -nographics -configfile="serverconfig.xml" -dedicated
set "EXIT_CODE=%ERRORLEVEL%"

echo.
echo Server stopped with exit code %EXIT_CODE%.
pause
endlocal
