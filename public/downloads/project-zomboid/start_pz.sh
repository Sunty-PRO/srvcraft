#!/usr/bin/env bash
set -euo pipefail

# Project Zomboid dedicated server launcher (Linux, Build 42).
# Starts the "servertest" profile. Configs and saves live in ~/Zomboid.

SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SERVER_DIR"

PZ_SERVER_NAME="${PZ_SERVER_NAME:-servertest}"
# PZwiki sizing: 3 GB base + 500 MB per player. 5 GB fits 4 players.
PZ_MAX_RAM="${PZ_MAX_RAM:-5g}"
PZ_MIN_RAM="${PZ_MIN_RAM:-$PZ_MAX_RAM}"

if [ ! -f "./start-server.sh" ] || [ ! -f "./ProjectZomboid64.json" ]; then
  echo "Server files not found in $SERVER_DIR. Install them with SteamCMD first: app_update 380870 validate" >&2
  exit 1
fi

# SteamCMD updates can reset the heap in ProjectZomboid64.json, so apply it on every start.
cp -n "./ProjectZomboid64.json" "./ProjectZomboid64.json.bak" 2>/dev/null || true
sed -i -E "s/(\"-Xms)[^\"]*(\")/\1${PZ_MIN_RAM}\2/; s/(\"-Xmx)[^\"]*(\")/\1${PZ_MAX_RAM}\2/" "./ProjectZomboid64.json"

if ! grep -q "\"-Xmx${PZ_MAX_RAM}\"" "./ProjectZomboid64.json"; then
  echo "Could not set -Xmx${PZ_MAX_RAM} in ProjectZomboid64.json. Check the file manually." >&2
  exit 1
fi

echo "Starting Project Zomboid: profile $PZ_SERVER_NAME, heap ${PZ_MIN_RAM}-${PZ_MAX_RAM}"
exec bash ./start-server.sh -servername "$PZ_SERVER_NAME"
