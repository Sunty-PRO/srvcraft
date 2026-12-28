#!/usr/bin/env bash
set -u

SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SERVER_DIR" || exit 1

if [ ! -x "./7DaysToDieServer.x86_64" ]; then
  echo "7DaysToDieServer.x86_64 was not found in $SERVER_DIR." >&2
  echo "Install the dedicated server first with SteamCMD app 294420." >&2
  exit 1
fi

if [ ! -f "./serverconfig.xml" ]; then
  echo "serverconfig.xml was not found in $SERVER_DIR. Put it next to this script." >&2
  exit 1
fi

mkdir -p "$SERVER_DIR/logs"

echo "Starting 7 Days to Die dedicated server on port 26900 (config: serverconfig.xml)..."
echo "Wait for 'StartGame done' in logs/output_log.txt before joining."
echo "Open TCP/UDP 26900 and UDP 26901-26903 in the firewall."

exec ./7DaysToDieServer.x86_64 -logfile "$SERVER_DIR/logs/output_log.txt" -quit -batchmode -nographics -configfile="serverconfig.xml" -dedicated
