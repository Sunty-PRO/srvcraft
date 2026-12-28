#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -x "./valheim_server.x86_64" ]; then
  echo "valheim_server.x86_64 not found in $(pwd). Install the server (SteamCMD app 896660) into this folder first." >&2
  exit 1
fi

export SteamAppId=892970
if [ -n "${LD_LIBRARY_PATH:-}" ]; then
  export LD_LIBRARY_PATH="./linux64:${LD_LIBRARY_PATH}"
else
  export LD_LIBRARY_PATH="./linux64"
fi

# Edit these 3 values: server name, world name and password.
# Password: at least 5 characters and it must not be part of the server name.
# Add -crossplay at the end of the line only if console players or join codes are needed.
exec ./valheim_server.x86_64 -nographics -batchmode -name "SrvCraft Valheim" -port 2456 -world "Midgard" -password "change-me" -public 1
