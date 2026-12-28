#!/usr/bin/env bash
set -euo pipefail

SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SERVER_DIR"

if [ ! -x "./RustDedicated" ]; then
  echo "RustDedicated not found in $SERVER_DIR. Install app 258550 with SteamCMD first." >&2
  exit 1
fi

exec ./RustDedicated -batchmode \
  +server.identity "my_server" \
  +server.hostname "Rust Quickstart" \
  +server.level "Procedural Map" \
  +server.port 28015 \
  +server.queryport 28017 \
  +server.maxplayers 50 \
  +server.worldsize 4000 \
  +server.seed 12345 \
  +server.saveinterval 600 \
  +rcon.web 1 \
  +rcon.port 28016 \
  +rcon.password "change-me-rcon" \
  +app.port 28082
