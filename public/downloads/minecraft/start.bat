@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Minecraft Paper Server

where java >nul 2>nul
if errorlevel 1 (
  echo Java was not found in PATH.
  echo Install Eclipse Temurin 25 JRE x64 from https://adoptium.net/temurin/releases/?version=25
  echo Then close and reopen this window.
  pause
  exit /b 1
)

set "JAVA_MAJOR="
for /f "tokens=3" %%V in ('java -version 2^>^&1 ^| findstr /i "version"') do (
  if not defined JAVA_MAJOR set "JAVA_MAJOR=%%~V"
)
for /f "tokens=1 delims=." %%A in ("%JAVA_MAJOR%") do set "JAVA_MAJOR=%%A"
if not defined JAVA_MAJOR (
  echo Could not detect the Java version. Run "java -version" in this window.
  pause
  exit /b 1
)
if %JAVA_MAJOR% LSS 25 (
  echo Paper 26.1+ requires Java 25, but this window is using Java %JAVA_MAJOR%.
  echo Install Eclipse Temurin 25 JRE x64 from https://adoptium.net/temurin/releases/?version=25
  echo Legacy Paper 1.20-1.21.11 needs Java 21: see the guide for the two legacy edits.
  pause
  exit /b 1
)

set "PAPER_JAR="
for %%F in ("paper-*.jar") do if not defined PAPER_JAR set "PAPER_JAR=%%~fF"
if not defined PAPER_JAR (
  echo paper-*.jar not found in %cd%
  echo Download Paper from https://papermc.io/downloads/paper and put the JAR next to this file.
  pause
  exit /b 1
)

echo Starting %PAPER_JAR% ...
echo The server is ready when you see: Done (...)! For help, type "help"
java -Xms6G -Xmx6G -XX:+AlwaysPreTouch -XX:+DisableExplicitGC -XX:+PerfDisableSharedMem -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1HeapRegionSize=8M -XX:G1MaxNewSizePercent=40 -XX:G1MixedGCCountTarget=4 -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1NewSizePercent=30 -XX:G1RSetUpdatingPauseTimePercent=5 -XX:G1ReservePercent=20 -XX:InitiatingHeapOccupancyPercent=15 -XX:MaxTenuringThreshold=1 -XX:SurvivorRatio=32 -XX:+UseCompactObjectHeaders -Dusing.aikars.flags=https://mcflags.emc.gs -Daikars.new.flags=true -jar "%PAPER_JAR%" --nogui
echo.
echo Server stopped. Press any key to close this window.
pause >nul
