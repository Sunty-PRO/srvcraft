#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -f "./PalServer.sh" ]; then
  echo "PalServer.sh not found in $(pwd). Install the server into this folder with SteamCMD first: app_update 2394010 validate" >&2
  exit 1
fi

exec ./PalServer.sh -port=8211
