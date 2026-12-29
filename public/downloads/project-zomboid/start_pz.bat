@echo off
setlocal
title Project Zomboid Server (servertest)
cd /d "%~dp0"

rem Java heap: PZwiki sizing is 3 GB base + 500 MB per player.
rem 5 GB fits 4 players. Raise both values for more players or mods.
rem The stock StartServer64.bat asks for 16 GB (-Xms16g -Xmx16g) and fails on smaller PCs.
set "PZ_XMS=5g"
set "PZ_XMX=5g"

if not exist "jre64\bin\java.exe" (
  echo jre64\bin\java.exe not found in %~dp0
  echo Install the Project Zomboid Dedicated Server files into this folder first ^(Steam app 380870^).
  pause
  exit /b 1
)

".\jre64\bin\java.exe" -Djava.awt.headless=true -Dzomboid.steam=1 -Dzomboid.znetlog=1 -XX:+UseZGC -XX:-CreateCoredumpOnCrash -XX:-OmitStackTraceInFastThrow -Xms%PZ_XMS% -Xmx%PZ_XMX% -Djava.library.path=natives/;natives/win64/;. -cp "java/;java/projectzomboid.jar" zombie.network.GameServer -servername servertest -statistic 0 %*

echo.
echo Server stopped.
pause
