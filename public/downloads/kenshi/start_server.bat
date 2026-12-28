@echo off
setlocal
title Kenshi Server (MeitouClient)
cd /d "%~dp0"

if not exist "%~dp0MeitouClient.exe" (
  echo MeitouClient.exe not found in %~dp0
  echo Unpack the whole release archive into this folder next to data: MeitouClient.exe, DLLs, assets and locale.
  pause
  exit /b 1
)

set "KENSHI_PATH=C:\Program Files (x86)\Steam\steamapps\common\Kenshi"
set "MEITOU_DATA_DIR=%~dp0data"
set "LISTEN_PORT=27015"
if not exist "%MEITOU_DATA_DIR%" mkdir "%MEITOU_DATA_DIR%"

:loop
set "WORLD_ARGS=--new-game"
for /f "delims=" %%A in ('dir /b /ad "%MEITOU_DATA_DIR%\save" 2^>nul') do set "WORLD_ARGS=--continue"
echo Starting Kenshi server on port %LISTEN_PORT% (%WORLD_ARGS%)...
"MeitouClient.exe" --server --no-gpu --listen %LISTEN_PORT% %WORLD_ARGS%
if "%errorlevel%"=="0" goto :eof
echo Server stopped with code %errorlevel%. Restarting in 5 seconds...
timeout /t 5 /nobreak >nul
goto loop
