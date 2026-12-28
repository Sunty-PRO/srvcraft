#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# Paper 26.1+ needs Java 25. Legacy Paper 1.20-1.21.11 needs Java 21:
# lower the check below to 21 and remove -XX:+UseCompactObjectHeaders.
if ! command -v java >/dev/null 2>&1; then
  echo "Java was not found in PATH. Install Eclipse Temurin 25 JRE: https://adoptium.net/temurin/releases/?version=25" >&2
  exit 1
fi

JAVA_MAJOR="$(java -version 2>&1 | awk -F'"' '/version/ {split($2, v, "."); print v[1]; exit}')"
if [ "${JAVA_MAJOR:-0}" -lt 25 ]; then
  echo "Paper 26.1+ requires Java 25, but java is version ${JAVA_MAJOR:-unknown}." >&2
  echo "Install Eclipse Temurin 25 JRE and make sure it is first in PATH." >&2
  exit 1
fi

shopt -s nullglob
JARS=(paper-*.jar)
if [ "${#JARS[@]}" -eq 0 ]; then
  echo "paper-*.jar not found in $(pwd). Download Paper from https://papermc.io/downloads/paper" >&2
  exit 1
fi
if [ "${#JARS[@]}" -gt 1 ]; then
  echo "Multiple paper-*.jar files found in $(pwd). Keep only one." >&2
  exit 1
fi

exec java -Xms6G -Xmx6G \
  -XX:+AlwaysPreTouch -XX:+DisableExplicitGC -XX:+PerfDisableSharedMem \
  -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1HeapRegionSize=8M \
  -XX:G1MaxNewSizePercent=40 -XX:G1MixedGCCountTarget=4 \
  -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1NewSizePercent=30 \
  -XX:G1RSetUpdatingPauseTimePercent=5 -XX:G1ReservePercent=20 \
  -XX:InitiatingHeapOccupancyPercent=15 -XX:MaxTenuringThreshold=1 \
  -XX:SurvivorRatio=32 -XX:+UseCompactObjectHeaders \
  -Dusing.aikars.flags=https://mcflags.emc.gs -Daikars.new.flags=true \
  -jar "${JARS[0]}" --nogui
