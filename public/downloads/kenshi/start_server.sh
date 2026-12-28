#!/usr/bin/env bash
set -u

SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SERVER_DIR" || exit 1

export KENSHI_PATH="${KENSHI_PATH:-/opt/kenshi}"
export MEITOU_DATA_DIR="${MEITOU_DATA_DIR:-$SERVER_DIR/data}"
LISTEN_PORT=27015
mkdir -p "$MEITOU_DATA_DIR"

if [ ! -x "./MeitouClient" ]; then
  echo "MeitouClient not found in $SERVER_DIR. Unpack the whole Linux x64 release archive into this folder next to data, then run: chmod +x MeitouClient" >&2
  exit 1
fi

while true; do
  WORLD_ARGS="--new-game"
  if [ -n "$(find "$MEITOU_DATA_DIR/save" -mindepth 1 -maxdepth 1 -type d -print -quit 2>/dev/null)" ]; then
    WORLD_ARGS="--continue"
  fi
  echo "Starting Kenshi server on port $LISTEN_PORT ($WORLD_ARGS)..."
  ./MeitouClient --server --no-gpu --listen "$LISTEN_PORT" $WORLD_ARGS
  EXIT_CODE=$?
  if [ "$EXIT_CODE" -eq 0 ]; then
    break
  fi
  echo "Server stopped with code $EXIT_CODE. Restarting in 5 seconds..."
  sleep 5
done
