import type { GuideContent } from '../guides';

const palWorldSettingsCode = [
  '[/Script/Pal.PalGameWorldSettings]',
  'OptionSettings=(ServerName="SrvCraft Palworld",ServerDescription="Friends Palworld server",AdminPassword="change-me-admin",ServerPassword="change-me-join",ServerPlayerMaxNum=16,PublicPort=8211,RESTAPIEnabled=True,RESTAPIPort=8212,RCONEnabled=False)',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title Palworld Dedicated Server',
  'cd /d "%~dp0"',
  '',
  'if not exist "%~dp0PalServer.exe" (',
  '  echo PalServer.exe not found in "%~dp0"',
  '  echo Install the server into this folder with SteamCMD first: app_update 2394010 validate',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'echo Starting Palworld on UDP port 8211.',
  'echo Wait for the line: Running Palworld dedicated server on :8211',
  'PalServer.exe -port=8211',
  '',
  'echo.',
  'echo Server stopped.',
  'pause',
].join('\n');

const linuxShCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'cd "$(dirname "$0")"',
  '',
  'if [ ! -f "./PalServer.sh" ]; then',
  '  echo "PalServer.sh not found in $(pwd). Install the server into this folder with SteamCMD first: app_update 2394010 validate" >&2',
  '  exit 1',
  'fi',
  '',
  'exec ./PalServer.sh -port=8211',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  palworld:',
  '    image: thijsvanloef/palworld-server-docker:latest',
  '    container_name: palworld-server',
  '    restart: unless-stopped',
  '    stop_grace_period: 30s',
  '    ports:',
  '      - "8211:8211/udp"',
  '      - "127.0.0.1:8212:8212/tcp"',
  '    environment:',
  '      PUID: "1000"',
  '      PGID: "1000"',
  '      PORT: "8211"',
  '      PLAYERS: "16"',
  '      SERVER_NAME: "SrvCraft Palworld"',
  '      SERVER_DESCRIPTION: "Friends Palworld server"',
  '      SERVER_PASSWORD: "change-me-join"',
  '      ADMIN_PASSWORD: "change-me-admin"',
  '      COMMUNITY: "false"',
  '      REST_API_ENABLED: "true"',
  '      REST_API_PORT: "8212"',
  '      UPDATE_ON_BOOT: "true"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./palworld:/palworld/',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Palworld UDP 8211" -Direction Inbound -Protocol UDP -LocalPort 8211 -Action Allow',
  'New-NetFirewallRule -DisplayName "Palworld REST API TCP 8212 block" -Direction Inbound -Protocol TCP -LocalPort 8212 -Action Block',
].join('\n');

const windowsVerifyCode = [
  'Get-NetUDPEndpoint -LocalPort 8211 | Select-Object LocalAddress,LocalPort',
  'Get-NetTCPConnection -LocalPort 8212 -State Listen | Select-Object LocalAddress,LocalPort,State',
].join('\n');

const steamcmdWindowsCode = [
  'New-Item -ItemType Directory -Force C:\\Servers\\Palworld | Out-Null',
  'steamcmd.exe +force_install_dir C:\\Servers\\Palworld +login anonymous +app_update 2394010 validate +quit',
].join('\n');

const steamcmdLinuxCode = [
  'mkdir -p ~/palworld-server',
  'steamcmd +force_install_dir ~/palworld-server +login anonymous +app_update 2394010 validate +quit',
  '# If SteamCMD was downloaded manually, start it as ~/steamcmd/steamcmd.sh instead of steamcmd',
].join('\n');

const steamClientFixCode = [
  '# Run as the user that runs the server. Adjust the path if SteamCMD is not in ~/steamcmd',
  'mkdir -p ~/.steam/sdk64',
  'ln -sf ~/steamcmd/linux64/steamclient.so ~/.steam/sdk64/steamclient.so',
].join('\n');

const dockerCommandsCode = [
  'sudo mkdir -p /opt/palworld',
  'cd /opt/palworld',
  '# Save docker-compose.yml into /opt/palworld and change SERVER_NAME, SERVER_PASSWORD and ADMIN_PASSWORD first',
  'sudo ufw allow OpenSSH',
  'sudo ufw allow 8211/udp',
  'sudo ufw enable',
  'sudo ufw status',
  'docker compose up -d',
  'docker compose logs -f palworld',
  '# Fallback check in a second terminal:',
  'docker compose ps',
  "sudo ss -tulpn | grep -E '8211|8212'",
].join('\n');

const linuxCommandsCode = [
  'chmod +x ~/palworld-server/start_palworld.sh',
  'cd ~/palworld-server',
  '# First run only: wait for "Running Palworld dedicated server on :8211", then press Ctrl+C',
  './start_palworld.sh',
  '# Put PalWorldSettings.ini into Pal/Saved/Config/LinuxServer/ and edit it, then start in tmux:',
  'sudo ufw allow OpenSSH',
  'sudo ufw allow 8211/udp',
  'sudo ufw enable',
  'tmux new -s palworld',
  'cd ~/palworld-server && ./start_palworld.sh',
  '# Detach from tmux: Ctrl+B, then D. Reattach later: tmux attach -t palworld',
  "sudo ss -tulpn | grep -E '8211|8212'",
].join('\n');

const saveStopShCode = [
  'export PAL_ADMIN_PASSWORD="change-me-admin"',
  'API="http://127.0.0.1:8212/v1/api"',
  '',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -X POST "$API/save"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -H "Content-Type: application/json" \\',
  '  -X POST -d \'{"waittime":30,"message":"Server shutting down in 30 seconds"}\' "$API/shutdown"',
].join('\n');

const saveStopPsCode = [
  '$headers = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("admin:change-me-admin")) }',
  '$api = "http://127.0.0.1:8212/v1/api"',
  '',
  'Invoke-RestMethod -Method Post -Uri "$api/save" -Headers $headers',
  'Invoke-RestMethod -Method Post -Uri "$api/shutdown" -Headers $headers -ContentType "application/json" -Body \'{"waittime":30,"message":"Server shutting down in 30 seconds"}\'',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play Palworld with friends without reading a long manual? Pick Windows, Docker or Linux below, download the ready files and follow the short steps. The server and every player must run the same game version: the current release is Palworld v1.1.1 (20 December 2026), and the official server docs describe 1.1.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        '**Palworld Dedicated Server** from Steam: App ID `2394010`, free, installed with the SteamCMD login `anonymous` (commands under the spoiler below).',
        '**16 GB RAM recommended** by the official requirements. 8 GB can boot, but the server is much more likely to crash from out of memory. 4 CPU cores are recommended too.',
        '**About 20 GB of free space on an SSD** (the Docker image README lists 8 GB minimum and 20 GB recommended). Slow storage can corrupt saves.',
        '**UDP port `8211`** open publicly on the server, router or hosting provider. **TCP `8212`** is the REST API for admin only: keep it local (`127.0.0.1`) or behind an SSH tunnel and never open it to the internet. Legacy RCON (`25575`) is deprecated in 1.1 — keep it off.',
        'The same **game version** on the server and on every player’s PC (current: v1.1.1, 20 December 2026).',
      ],
    },
    {
      type: 'details',
      summary: 'How to download the server with SteamCMD (Steam App ID 2394010)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Palworld Dedicated Server is a separate free Steam app `2394010` and installs with the `anonymous` login. The official command is `steamcmd +login anonymous +app_update 2394010 validate +quit`. Run it again to update or repair the server files while the server is stopped. If SteamCMD is not installed yet, see the official [SteamCMD guide](https://developer.valvesoftware.com/wiki/SteamCMD).',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'code',
          filename: 'fix-steamclient.sh',
          lang: 'bash',
          code: steamClientFixCode,
        },
        {
          type: 'paragraph',
          text: 'On Linux, if `./PalServer.sh` exits immediately with a `steamclient.so` error, run the symlink commands above. When the download finishes, `PalServer.exe` or `PalServer.sh`, `DefaultPalWorldSettings.ini` and the `Pal` folder must be directly inside the server folder.',
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Quick start: Windows, Docker or Linux',
    },
    {
      type: 'paragraph',
      text: 'Choose your setup tab. All three panels stay on the page, so you can switch tabs or use Ctrl+F. Ready files are attached to each step and shown in full in the code blocks below.',
    },
    {
      type: 'tabs',
      id: 'os-setup',
      label: 'Server operating system',
      tabs: [
        {
          id: 'windows',
          label: 'Windows',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Install the server** into `C:\\Servers\\Palworld` with the SteamCMD command from the spoiler above. When it finishes, `PalServer.exe`, `DefaultPalWorldSettings.ini` and the `Pal` folder must be directly in `C:\\Servers\\Palworld`.',
                '**Download `start_palworld.bat`** into `C:\\Servers\\Palworld\\` next to `PalServer.exe` — no extra nested folder.',
                '**Run `start_palworld.bat` once** and wait for `Running Palworld dedicated server on :8211` (about a minute on first start). Then close the console window: this first run only creates `Pal\\Saved\\Config\\WindowsServer\\`. Closing the window is not a safe way to stop a live game — for real stops use the REST API command in Quick answers.',
                '**Download `PalWorldSettings.ini`** into `C:\\Servers\\Palworld\\Pal\\Saved\\Config\\WindowsServer\\` (create the folder in Explorer if it is missing).',
                '**Edit three values** in that file: `ServerName`, `ServerPassword` (`change-me-join`) and `AdminPassword` (`change-me-admin`). Replace both passwords with your own long values. Keep `OptionSettings=(...)` on one single line — no Enter inside the brackets. Keys you leave out use default values. `PublicPort=8211` only advertises the port; the real listening port is `-port=8211` in the `.bat`. `RESTAPIPort=8212` stays local and `RCONEnabled=False` keeps RCON off.',
                '**Create a shortcut to `start_palworld.bat`** on the desktop (right-click → Create shortcut, or Send to → Desktop). Run the shortcut from now on and do not move the `.bat`: it finds `PalServer.exe` by its own folder.',
                '**Open UDP 8211 and block 8212 from outside**: open PowerShell as Administrator once and run `firewall.ps1` below. It allows inbound UDP `8211` and blocks inbound TCP `8212`; the REST API still works on `127.0.0.1` on the server itself. Also forward UDP `8211` on your router or open it in your hosting panel.',
                '**Run the shortcut and verify the server.** Wait for `Running Palworld dedicated server on :8211` and `REST API started on port 8212`. If you are not sure, run `verify.ps1` below in a second PowerShell window: it must show UDP `8211` and TCP `8212` listening. If the console stops printing after a click, press `Esc` (QuickEdit).',
                '**Check UDP 8211 from outside.** Start the server first: a stopped server keeps the port silent. Build the exact router and firewall rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=palworld). Online UDP checkers are often wrong. If your ISP gives you a gray IP or CGNAT, port forwarding will not work — use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
                '**Join the game.** On the same PC open the server list, enter `127.0.0.1:8211` in the IP address and port field below the list and type the join password. Give friends `EXTERNAL_IP:8211` and the join password.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/palworld/start_palworld.bat',
                  label: 'start_palworld.bat',
                  note: 'next to PalServer.exe',
                },
                {
                  href: '/downloads/palworld/PalWorldSettings.ini',
                  label: 'PalWorldSettings.ini',
                  note: 'Pal\\Saved\\Config\\WindowsServer\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'PalWorldSettings.ini',
              lang: 'ini',
              code: palWorldSettingsCode,
            },
            {
              type: 'code',
              filename: 'start_palworld.bat',
              lang: 'bat',
              code: windowsBatCode,
            },
            {
              type: 'code',
              filename: 'firewall.ps1',
              lang: 'powershell',
              code: windowsFirewallCode,
            },
            {
              type: 'code',
              filename: 'verify.ps1',
              lang: 'powershell',
              code: windowsVerifyCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              text: 'Saves, config and native backups live in `C:\\Servers\\Palworld\\Pal\\Saved\\`. Copy this whole folder before updates or risky changes.',
            },
          ],
        },
        {
          id: 'docker',
          label: 'Docker',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Install Docker Engine on Linux** — it is the recommended host. Official Palworld docs do not recommend Docker Desktop on Windows or macOS for a server: disk I/O is slower and the risk of save corruption is higher.',
                '**Create the folder** `/opt/palworld` on the Linux host (with Docker Desktop, any empty folder works).',
                '**Download `docker-compose.yml`** into that folder. It uses `thijsvanloef/palworld-server-docker:latest`, an actively maintained image (release `2.8.4`, 28 December 2026) that downloads and updates the server files on boot (`UPDATE_ON_BOOT: "true"`).',
                '**Edit name, passwords and port** in `docker-compose.yml`: `SERVER_NAME`, `SERVER_PASSWORD: "change-me-join"`, `ADMIN_PASSWORD: "change-me-admin"`, `PLAYERS: "16"` and `PORT: "8211"`. Replace both `change-me-...` placeholders with your own values.',
                '**Do not look for these three values in the INI:** this image regenerates `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` from environment variables on every start. Change `ServerName`, `ServerPassword` and `AdminPassword` in `docker-compose.yml`; manual edits in the INI survive only if you add `DISABLE_GENERATE_SETTINGS: "true"` to `environment` (then env settings stop applying).',
                '**Open UDP 8211 on the host:** `sudo ufw allow OpenSSH`, `sudo ufw allow 8211/udp`, then `sudo ufw enable` (SSH is already allowed, so you will not lock yourself out). The Compose file publishes only UDP `8211` and localhost `127.0.0.1:8212`, so the REST API is not reachable from the network. Open UDP `8211` in your hosting provider’s firewall panel too.',
                '**Start the container** in `/opt/palworld`: `docker compose up -d`. The first start downloads and updates the server files (`UPDATE_ON_BOOT: "true"`) and takes a few minutes.',
                '**Verify the server:** `docker compose logs -f palworld` must show `Running Palworld dedicated server on :8211` and `REST API started on port 8212`. Fallback: `docker compose ps` shows the container as running, and `sudo ss -tulpn | grep -E \'8211|8212\'` shows the published sockets.',
                '**Join the game:** on the same machine use `127.0.0.1:8211`; give friends `EXTERNAL_IP:8211` and the join password. Start the server before any UDP check — online checkers often lie. If your ISP gives you a gray IP or CGNAT, use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/palworld/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/palworld/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'docker-compose.yml',
              lang: 'yaml',
              code: dockerComposeCode,
            },
            {
              type: 'code',
              filename: 'docker.sh',
              lang: 'bash',
              code: dockerCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Stopping the container',
              text: 'First run the save + shutdown REST command from Quick answers on the host (`127.0.0.1:8212` is reachable because Compose binds the API to loopback), then run `docker compose stop`. `stop_grace_period: 30s` gives the container 30 seconds to exit.',
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Why this image and not the official one?',
              text: 'Pocketpair also publishes the official image `ghcr.io/pocketpairjp/palserver` (current tag `v1.1.1.106792`). Its sample Compose file mounts a `helper.sh` script from the repository and edits `./Saved/Config/LinuxServer/PalWorldSettings.ini`, so it needs an extra file. The thijsvanloef image works with this single Compose file. Both options are covered in the [full deployment guide](/en/palworld/guides/palworld-linux-steamcmd-docker-deploy/#docker-compose).',
            },
          ],
        },
        {
          id: 'linux',
          label: 'Linux',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Install the server** into `~/palworld-server` with the SteamCMD command from the spoiler above. When it finishes, `PalServer.sh` must be directly in `~/palworld-server`. If the server exits at once with a `steamclient.so` error, run the symlink command from the spoiler.',
                '**Download `start_palworld.sh`** into `~/palworld-server/` next to `PalServer.sh` and make it executable: `chmod +x ~/palworld-server/start_palworld.sh`.',
                '**Run the first start once:** `cd ~/palworld-server && ./start_palworld.sh`. Wait for `Running Palworld dedicated server on :8211`, then press `Ctrl+C`. This first run only creates `Pal/Saved/Config/LinuxServer/`.',
                '**Download `PalWorldSettings.ini`** into `~/palworld-server/Pal/Saved/Config/LinuxServer/` (the folder exists after the first run).',
                '**Edit three values** in the file: `ServerName`, `ServerPassword` (`change-me-join`) and `AdminPassword` (`change-me-admin`). Replace both passwords with your own long values. Keep `OptionSettings=(...)` on one single line. Missing keys keep their defaults. `PublicPort=8211` only advertises the port; the real listening port is `-port=8211` in `start_palworld.sh`. `RESTAPIPort=8212` stays local and `RCONEnabled=False` keeps RCON off.',
                '**Open UDP 8211** with ufw: `sudo ufw allow OpenSSH`, `sudo ufw allow 8211/udp`, then `sudo ufw enable` (SSH is already allowed). Do not open TCP `8212` (REST API) or TCP `25575` (deprecated RCON). Open UDP `8211` in your hosting provider’s firewall panel too.',
                '**Start the server inside `tmux`** so it keeps running after you disconnect: `tmux new -s palworld`, then `cd ~/palworld-server && ./start_palworld.sh`. Detach with `Ctrl+B`, then `D`; come back with `tmux attach -t palworld`.',
                '**Verify the server:** the console must show `Running Palworld dedicated server on :8211` and `REST API started on port 8212`. Fallback: `sudo ss -tulpn | grep -E \'8211|8212\'` must list UDP `8211` and TCP `8212` on loopback.',
                '**Check UDP 8211 from outside.** Start the server first; online UDP checkers are often wrong. Build router and firewall rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=palworld). If your ISP gives you a gray IP or CGNAT, port forwarding will not work — use Radmin VPN, ZeroTier or a VPS.',
                '**Join the game:** on your gaming PC and for friends use `EXTERNAL_IP:8211` with the join password; on the server host itself you can use `127.0.0.1:8211`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/palworld/PalWorldSettings.ini',
                  label: 'PalWorldSettings.ini',
                  note: 'Pal/Saved/Config/LinuxServer/',
                },
                {
                  href: '/downloads/palworld/start_palworld.sh',
                  label: 'start_palworld.sh',
                  note: 'next to PalServer.sh',
                },
              ],
            },
            {
              type: 'code',
              filename: 'PalWorldSettings.ini',
              lang: 'ini',
              code: palWorldSettingsCode,
            },
            {
              type: 'code',
              filename: 'start_palworld.sh',
              lang: 'bash',
              code: linuxShCode,
            },
            {
              type: 'code',
              filename: 'linux.sh',
              lang: 'bash',
              code: linuxCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              text: 'Saves, config and native backups live in `~/palworld-server/Pal/Saved/`. Copy this whole folder before updates or risky changes.',
            },
          ],
        },
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Want to appear in the in-game server list?',
      text: 'Add `-publiclobby` to the launcher (`PalServer.exe -port=8211 -publiclobby` or `./PalServer.sh -port=8211 -publiclobby`), or set `COMMUNITY: "true"` in Docker, and keep a server password. Xbox and PS5 players can join only community servers (official docs). For Docker, add `- "27015:27015/udp"` to `ports:` — the image README says UDP `27015` is required for the community tab.',
    },
    {
      type: 'heading',
      id: 'quick-answers',
      text: 'Quick answers',
    },
    {
      type: 'list',
      items: [
        '**Server says a different version than the game?** Update both to the same release: current is v1.1.1 (20 December 2026), and the official docs describe 1.1. Stop the server and re-run `app_update 2394010 validate`; in Docker run `docker compose pull && docker compose up -d` (with `UPDATE_ON_BOOT: "true"` a restart also updates the server files).',
        '**Where to change name, passwords, rates and mods?** On Windows and Linux, name, passwords and ports live in `PalWorldSettings.ini` (the single `OptionSettings` line). In Docker they live in `docker-compose.yml` environment variables, because the image rebuilds the INI from them on every start. Rates, drops and base limits go into the same `OptionSettings` line: build it with the [PalWorldSettings.ini generator](/en/palworld/server-settings/) and read the [INI guide](/en/palworld/guides/palworld-settings-ini-performance/). Server mods are enabled in `Mods/PalModSettings.ini` next to `PalServer.exe` — see the [official mod page](https://docs.palworldgame.com/settings-and-operation/mod/) and the [mods section of the full guide](/en/palworld/guides/palworld-linux-steamcmd-docker-deploy/#server-mods).',
        '**How to update without losing the world?** Save and stop the server first (next item), then copy the whole `Pal/Saved/` folder somewhere safe. Re-run `app_update 2394010 validate` or pull the new Docker image (`docker compose pull && docker compose up -d`) and never delete `Pal/Saved/`. For the official Pocketpair image, back up, run `docker compose down`, change the image tag in `compose.yaml` and run `docker compose up -d` (official README).',
        '**How to save and shut down safely?** The official way is the REST API on `127.0.0.1:8212`: first `POST /v1/api/save`, then `POST /v1/api/shutdown` with `waittime` and `message` (example below, Basic Auth `admin:<AdminPassword>`). Run it on the server itself: port `8212` is local only and must never be exposed to the internet. In Docker, run `docker compose stop` after `/shutdown`. `Ctrl+C` or closing the console window is not documented as a safe save — use it only for the first test run. Legacy RCON is deprecated in 1.1 and scheduled to stop working, so keep `RCONEnabled=False`.',
        '**Which folder do I back up?** The whole `Pal/Saved/` folder: `C:\\Servers\\Palworld\\Pal\\Saved\\` on Windows, `~/palworld-server/Pal/Saved/` on Linux, `./palworld/Pal/Saved/` in Docker. It holds saves (`SaveGames`), configs (`Config`) and native backups (`backup`, created when `bIsUseBackupSaveData` is enabled). Keep a copy on another disk or in cloud storage.',
        '**Four common beginner mistakes:** editing `WindowsServer\\PalWorldSettings.ini` on Linux or `LinuxServer\\PalWorldSettings.ini` on Windows (the server silently ignores the other platform’s folder and keeps defaults); breaking `OptionSettings=(...)` into several lines (the whole line is ignored); opening TCP `8212` or legacy RCON `25575` to the internet (full admin access for anyone); updating only the game or only the server, so versions no longer match and players cannot join.',
      ],
    },
    {
      type: 'code',
      filename: 'save-stop.sh',
      lang: 'bash',
      code: saveStopShCode,
    },
    {
      type: 'code',
      filename: 'save-stop.ps1',
      lang: 'powershell',
      code: saveStopPsCode,
    },
    {
      type: 'heading',
      id: 'next',
      text: 'More detailed setup in the guide series',
    },
    {
      type: 'list',
      items: [
        'Full Windows, Docker and Linux setup with systemd and backups: [Palworld dedicated server deployment](/en/palworld/guides/palworld-linux-steamcmd-docker-deploy/).',
        'Every `PalWorldSettings.ini` key, rates, base limits and RAM stability: [PalWorldSettings.ini guide](/en/palworld/guides/palworld-settings-ini-performance/).',
        'REST API, deprecated RCON and auto-restarts: [Palworld server administration](/en/palworld/guides/palworld-rcon-rest-api-admin/).',
        'Tools: [PalWorldSettings.ini generator](/en/palworld/server-settings/), [Docker Compose generator](/en/palworld/docker-compose/), [REST API & RCON command builder](/en/palworld/rcon-rest-builder/), [RAM & CPU calculator](/en/palworld/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=palworld).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в Palworld с друзьями без долгих инструкций? Выберите Windows, Docker или Linux ниже, скачайте готовые файлы и выполните короткие шаги. На сервере и у всех игроков должна стоять одна и та же версия игры: актуальный релиз — Palworld v1.1.1 (20 декабря 2026), официальная документация сервера описывает версию 1.1.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        '**Palworld Dedicated Server** из Steam: App ID `2394010`, бесплатно, ставится через SteamCMD с логином `anonymous` (команды — под спойлером ниже).',
        '**Рекомендуется 16 ГБ RAM** по официальным требованиям. Сервер запустится и на 8 ГБ, но риск падения из-за нехватки памяти заметно выше. Также рекомендуется 4 ядра CPU.',
        '**Около 20 ГБ свободного места на SSD** (в README Docker-образа указано 8 ГБ минимум и 20 ГБ рекомендуемо). На медленном диске сохранения могут повредиться.',
        '**UDP-порт `8211`**, открытый наружу на сервере, роутере или у хостинг-провайдера. **TCP `8212`** — это REST API только для администрирования: держите его локально (`127.0.0.1`) или за SSH-туннелем и никогда не открывайте в интернет. RCON (`25575`) в 1.1 официально признан устаревшим — держите его выключенным.',
        'Одинаковая **версия игры** на сервере и на компьютере у каждого игрока (сейчас — v1.1.1 от 20 декабря 2026).',
      ],
    },
    {
      type: 'details',
      summary: 'Как скачать сервер через SteamCMD (Steam App ID 2394010)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Palworld Dedicated Server — отдельное бесплатное приложение Steam `2394010`; оно ставится с логином `anonymous`. Официальная команда: `steamcmd +login anonymous +app_update 2394010 validate +quit`. Повторяйте её, чтобы обновить или починить файлы сервера, пока сервер остановлен. Если SteamCMD ещё не установлен, смотрите официальную [инструкцию SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD).',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'code',
          filename: 'fix-steamclient.sh',
          lang: 'bash',
          code: steamClientFixCode,
        },
        {
          type: 'paragraph',
          text: 'На Linux, если `./PalServer.sh` сразу завершается с ошибкой `steamclient.so`, выполните команды с симлинком выше. После загрузки `PalServer.exe` или `PalServer.sh`, `DefaultPalWorldSettings.ini` и папка `Pal` должны лежать прямо в папке сервера.',
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Быстрый старт: Windows, Docker или Linux',
    },
    {
      type: 'paragraph',
      text: 'Выберите свою вкладку. Все три панели остаются на странице, поэтому можно переключаться или искать по тексту через Ctrl+F. Готовые файлы прикреплены к шагам и полностью показаны в блоках кода ниже.',
    },
    {
      type: 'tabs',
      id: 'os-setup',
      label: 'Операционная система сервера',
      tabs: [
        {
          id: 'windows',
          label: 'Windows',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Установите сервер** в `C:\\Servers\\Palworld` командой SteamCMD из спойлера выше. После загрузки `PalServer.exe`, `DefaultPalWorldSettings.ini` и папка `Pal` должны лежать прямо в `C:\\Servers\\Palworld`.',
                '**Скачайте `start_palworld.bat`** в `C:\\Servers\\Palworld\\` рядом с `PalServer.exe` — без лишней вложенной папки.',
                '**Запустите `start_palworld.bat` один раз** и дождитесь строки `Running Palworld dedicated server on :8211` (первый старт занимает около минуты). Затем закройте окно консоли: этот запуск только создаёт папку `Pal\\Saved\\Config\\WindowsServer\\`. Закрывать окно во время игры — не безопасный способ остановки; для обычной остановки используйте команду REST API в разделе «Быстрые ответы».',
                '**Скачайте `PalWorldSettings.ini`** в `C:\\Servers\\Palworld\\Pal\\Saved\\Config\\WindowsServer\\` (если папки нет, создайте её в Проводнике).',
                '**Измените три значения** в файле: `ServerName`, `ServerPassword` (`change-me-join`) и `AdminPassword` (`change-me-admin`). Замените оба пароля на свои длинные. Строка `OptionSettings=(...)` должна остаться на одной строке — никаких переносов внутри скобок. Пропущенные ключи берут значения по умолчанию. `PublicPort=8211` только объявляет порт; реальный порт прослушивания задаёт `-port=8211` в `.bat`. `RESTAPIPort=8212` остаётся локальным, а `RCONEnabled=False` держит RCON выключенным.',
                '**Создайте ярлык для `start_palworld.bat`** на рабочем столе (правой кнопкой → «Создать ярлык» или «Отправить → Рабочий стол»). Дальше запускайте сервер через ярлык и не переносите сам `.bat`: он находит `PalServer.exe` по своей папке.',
                '**Откройте UDP 8211 и закройте 8212 снаружи:** один раз запустите PowerShell от имени администратора и выполните `firewall.ps1` ниже. Скрипт разрешает входящий UDP `8211` и блокирует входящий TCP `8212`; REST API при этом продолжает работать на `127.0.0.1` самого сервера. Также пробросьте UDP `8211` на роутере или откройте его в панели хостинга.',
                '**Запустите ярлык и проверьте сервер.** Дождитесь строк `Running Palworld dedicated server on :8211` и `REST API started on port 8212`. Если сомневаетесь, выполните `verify.ps1` ниже во втором окне PowerShell: должны отображаться UDP `8211` и TCP `8212` в состоянии прослушивания. Если консоль перестала обновляться после клика мышью, нажмите `Esc` (режим QuickEdit).',
                '**Проверьте UDP 8211 снаружи.** Сначала запустите сервер: остановленный сервер порт не слушает. Соберите точные правила для роутера и файрвола в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=palworld). Онлайн-чекеры UDP часто ошибаются. Если у провайдера серый IP или CGNAT, проброс портов не поможет — используйте VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
                '**Зайдите в игру.** На том же ПК откройте список серверов, введите `127.0.0.1:8211` в поле адреса и порта под списком и укажите пароль подключения. Друзьям дайте внешний адрес `EXTERNAL_IP:8211` и пароль подключения.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/palworld/start_palworld.bat',
                  label: 'start_palworld.bat',
                  note: 'рядом с PalServer.exe',
                },
                {
                  href: '/downloads/palworld/PalWorldSettings.ini',
                  label: 'PalWorldSettings.ini',
                  note: 'Pal\\Saved\\Config\\WindowsServer\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'PalWorldSettings.ini',
              lang: 'ini',
              code: palWorldSettingsCode,
            },
            {
              type: 'code',
              filename: 'start_palworld.bat',
              lang: 'bat',
              code: windowsBatCode,
            },
            {
              type: 'code',
              filename: 'firewall.ps1',
              lang: 'powershell',
              code: windowsFirewallCode,
            },
            {
              type: 'code',
              filename: 'verify.ps1',
              lang: 'powershell',
              code: windowsVerifyCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              text: 'Сохранения, конфиги и штатные бэкапы лежат в `C:\\Servers\\Palworld\\Pal\\Saved\\`. Копируйте всю эту папку перед обновлениями и рискованными изменениями.',
            },
          ],
        },
        {
          id: 'docker',
          label: 'Docker',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Установите Docker Engine на Linux** — это рекомендуемый вариант. Официальная документация Palworld не рекомендует Docker Desktop на Windows и macOS для сервера: диск работает медленнее, а риск повреждения сохранений выше.',
                '**Создайте папку** `/opt/palworld` на Linux-хосте (с Docker Desktop подойдёт любая пустая папка).',
                '**Скачайте `docker-compose.yml`** в эту папку. В файле используется `thijsvanloef/palworld-server-docker:latest` — активно развиваемый образ (релиз `2.8.4` от 28 декабря 2026), который скачивает и обновляет файлы сервера при запуске (`UPDATE_ON_BOOT: "true"`).',
                '**Измените название, пароли и порт** в `docker-compose.yml`: `SERVER_NAME`, `SERVER_PASSWORD: "change-me-join"`, `ADMIN_PASSWORD: "change-me-admin"`, `PLAYERS: "16"` и `PORT: "8211"`. Замените обе заглушки `change-me-...` на свои значения.',
                '**Не ищите эти три значения в INI:** образ заново собирает `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` из переменных окружения при каждом старте. Меняйте `ServerName`, `ServerPassword` и `AdminPassword` в `docker-compose.yml`; ручные правки в INI сохранятся, только если добавить `DISABLE_GENERATE_SETTINGS: "true"` в `environment` (тогда переменные окружения перестанут применяться).',
                '**Откройте UDP 8211 на хосте:** `sudo ufw allow OpenSSH`, `sudo ufw allow 8211/udp`, затем `sudo ufw enable` (SSH уже разрешён, так что доступ не потеряете). В `docker-compose.yml` опубликованы только UDP `8211` и локальный `127.0.0.1:8212`, поэтому REST API недоступен из сети. Откройте UDP `8211` также в панели файрвола хостинг-провайдера.',
                '**Запустите контейнер** в `/opt/palworld`: `docker compose up -d`. При первом старте образ скачает и обновит файлы сервера (`UPDATE_ON_BOOT: "true"`), это занимает несколько минут.',
                '**Проверьте сервер:** `docker compose logs -f palworld` должен показать `Running Palworld dedicated server on :8211` и `REST API started on port 8212`. Запасной вариант проверки: `docker compose ps` показывает запущенный контейнер, а `sudo ss -tulpn | grep -E \'8211|8212\'` — опубликованные сокеты.',
                '**Зайдите в игру:** на той же машине используйте `127.0.0.1:8211`; друзьям дайте `EXTERNAL_IP:8211` и пароль подключения. Перед любой проверкой UDP запустите сервер — онлайн-чекеры часто ошибаются. Если у провайдера серый IP или CGNAT, используйте VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/palworld/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/palworld/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'docker-compose.yml',
              lang: 'yaml',
              code: dockerComposeCode,
            },
            {
              type: 'code',
              filename: 'docker.sh',
              lang: 'bash',
              code: dockerCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Остановка контейнера',
              text: 'Сначала выполните на хосте команду сохранения и остановки из REST API из раздела «Быстрые ответы» (`127.0.0.1:8212` доступен, потому что Compose привязал API к loopback), затем `docker compose stop`. `stop_grace_period: 30s` даёт контейнеру 30 секунд на завершение.',
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Почему этот образ, а не официальный?',
              text: 'Pocketpair также публикует официальный образ `ghcr.io/pocketpairjp/palserver` (актуальный тег `v1.1.1.106792`). В его примере Compose монтируется скрипт `helper.sh` из репозитория и правится `./Saved/Config/LinuxServer/PalWorldSettings.ini`, поэтому нужен дополнительный файл. Образ thijsvanloef работает с этим единственным Compose-файлом. Оба варианта разобраны в [полном руководстве по развёртыванию](/ru/palworld/guides/palworld-linux-steamcmd-docker-deploy/#docker-compose).',
            },
          ],
        },
        {
          id: 'linux',
          label: 'Linux',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Установите сервер** в `~/palworld-server` командой SteamCMD из спойлера выше. После загрузки `PalServer.sh` должен лежать прямо в `~/palworld-server`. Если сервер сразу завершается с ошибкой `steamclient.so`, выполните команду с симлинком из спойлера.',
                '**Скачайте `start_palworld.sh`** в `~/palworld-server/` рядом с `PalServer.sh` и сделайте файл исполняемым: `chmod +x ~/palworld-server/start_palworld.sh`.',
                '**Выполните первый запуск:** `cd ~/palworld-server && ./start_palworld.sh`. Дождитесь строки `Running Palworld dedicated server on :8211`, затем нажмите `Ctrl+C`. Этот запуск только создаёт папку `Pal/Saved/Config/LinuxServer/`.',
                '**Скачайте `PalWorldSettings.ini`** в `~/palworld-server/Pal/Saved/Config/LinuxServer/` (папка появится после первого запуска).',
                '**Измените три значения** в файле: `ServerName`, `ServerPassword` (`change-me-join`) и `AdminPassword` (`change-me-admin`). Замените оба пароля на свои длинные. Строка `OptionSettings=(...)` должна остаться на одной строке. Пропущенные ключи берут значения по умолчанию. `PublicPort=8211` только объявляет порт; реальный порт прослушивания задаёт `-port=8211` в `start_palworld.sh`. `RESTAPIPort=8212` остаётся локальным, а `RCONEnabled=False` держит RCON выключенным.',
                '**Откройте UDP 8211** через ufw: `sudo ufw allow OpenSSH`, `sudo ufw allow 8211/udp`, затем `sudo ufw enable` (SSH уже разрешён). Не открывайте TCP `8212` (REST API) и TCP `25575` (устаревший RCON). Откройте UDP `8211` также в панели файрвола хостинг-провайдера.',
                '**Запустите сервер внутри `tmux`**, чтобы он работал после отключения: `tmux new -s palworld`, затем `cd ~/palworld-server && ./start_palworld.sh`. Отсоединиться — `Ctrl+B`, затем `D`; вернуться — `tmux attach -t palworld`.',
                '**Проверьте сервер:** в консоли должны появиться строки `Running Palworld dedicated server on :8211` и `REST API started on port 8212`. Запасной вариант проверки: `sudo ss -tulpn | grep -E \'8211|8212\'` должен показать UDP `8211` и TCP `8212` на loopback.',
                '**Проверьте UDP 8211 снаружи.** Сначала запустите сервер; онлайн-чекеры UDP часто ошибаются. Соберите правила для роутера и файрвола в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=palworld). Если у провайдера серый IP или CGNAT, проброс портов не поможет — используйте Radmin VPN, ZeroTier или VPS.',
                '**Зайдите в игру:** на игровом ПК и для друзей используйте `EXTERNAL_IP:8211` с паролем подключения; на самом сервере (если у него есть рабочий стол) можно подключиться к `127.0.0.1:8211`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/palworld/PalWorldSettings.ini',
                  label: 'PalWorldSettings.ini',
                  note: 'Pal/Saved/Config/LinuxServer/',
                },
                {
                  href: '/downloads/palworld/start_palworld.sh',
                  label: 'start_palworld.sh',
                  note: 'рядом с PalServer.sh',
                },
              ],
            },
            {
              type: 'code',
              filename: 'PalWorldSettings.ini',
              lang: 'ini',
              code: palWorldSettingsCode,
            },
            {
              type: 'code',
              filename: 'start_palworld.sh',
              lang: 'bash',
              code: linuxShCode,
            },
            {
              type: 'code',
              filename: 'linux.sh',
              lang: 'bash',
              code: linuxCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              text: 'Сохранения, конфиги и штатные бэкапы лежат в `~/palworld-server/Pal/Saved/`. Копируйте всю эту папку перед обновлениями и рискованными изменениями.',
            },
          ],
        },
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Хотите, чтобы сервер был виден в списке игры?',
      text: 'Добавьте `-publiclobby` в лаунчер (`PalServer.exe -port=8211 -publiclobby` или `./PalServer.sh -port=8211 -publiclobby`) либо выставьте `COMMUNITY: "true"` в Docker и оставьте пароль подключения. Игроки с Xbox и PS5 могут заходить только на серверы сообщества (официальная документация). В Docker добавьте `- "27015:27015/udp"` в `ports:` — по README образа UDP `27015` нужен для вкладки сообщества.',
    },
    {
      type: 'heading',
      id: 'quick-answers',
      text: 'Быстрые ответы',
    },
    {
      type: 'list',
      items: [
        '**У сервера и игры разные версии?** Обновите и игру, и сервер до одного релиза: сейчас это v1.1.1 (20 декабря 2026), официальная документация описывает 1.1. Остановите сервер и повторите `app_update 2394010 validate`; в Docker выполните `docker compose pull && docker compose up -d` (при `UPDATE_ON_BOOT: "true"` сервер обновляется и при перезапуске).',
        '**Где менять название, пароли, рейты и моды?** На Windows и Linux название, пароли и порты задаются в `PalWorldSettings.ini` (одна строка `OptionSettings`). В Docker — переменными в `docker-compose.yml`, потому что образ заново собирает INI из них при каждом старте. Рейты, дроп и лимиты баз добавляются в ту же строку `OptionSettings`: соберите её в [генераторе PalWorldSettings.ini](/ru/palworld/server-settings/) и прочитайте [гайд по INI](/ru/palworld/guides/palworld-settings-ini-performance/). Серверные моды включаются в `Mods/PalModSettings.ini` рядом с `PalServer.exe` — см. [официальную страницу модов](https://docs.palworldgame.com/settings-and-operation/mod/) и [раздел о модах в полном руководстве](/ru/palworld/guides/palworld-linux-steamcmd-docker-deploy/#server-mods).',
        '**Как обновить сервер без потери мира?** Сначала сохраните мир и остановите сервер (следующий пункт), затем скопируйте всю папку `Pal/Saved/` в надёжное место. Повторите `app_update 2394010 validate` или скачайте новый Docker-образ (`docker compose pull && docker compose up -d`) и не удаляйте `Pal/Saved/`. Для официального образа Pocketpair: сделайте бэкап, выполните `docker compose down`, поменяйте тег образа в `compose.yaml` и снова запустите `docker compose up -d` (официальный README).',
        '**Как безопасно сохранить мир и выключить сервер?** Официальный способ — REST API на `127.0.0.1:8212`: сначала `POST /v1/api/save`, затем `POST /v1/api/shutdown` с `waittime` и `message` (пример ниже, Basic Auth `admin:<AdminPassword>`). Выполняйте команду на самом сервере: порт `8212` локальный и не должен быть открыт в интернет. В Docker после `/shutdown` выполните `docker compose stop`. `Ctrl+C` или закрытие окна консоли не описаны в документации как безопасное сохранение — используйте их только для первого тестового запуска. RCON в 1.1 официально признан устаревшим и будет отключён, поэтому держите `RCONEnabled=False`.',
        '**Какую папку бэкапить?** Всю папку `Pal/Saved/`: `C:\\Servers\\Palworld\\Pal\\Saved\\` на Windows, `~/palworld-server/Pal/Saved/` на Linux, `./palworld/Pal/Saved/` в Docker. Внутри лежат сохранения (`SaveGames`), конфиги (`Config`) и штатные резервные копии (`backup`, создаются при `bIsUseBackupSaveData=True`). Храните копию на другом диске или в облаке.',
        '**Четыре частые ошибки новичков:** править `WindowsServer\\PalWorldSettings.ini` на Linux или `LinuxServer\\PalWorldSettings.ini` на Windows (сервер молча игнорирует чужую папку и работает со значениями по умолчанию); переносить `OptionSettings=(...)` на несколько строк (вся строка игнорируется); открывать в интернет TCP `8212` или устаревший RCON `25575` (полный админ-доступ для любого); обновить только игру или только сервер, после чего версии расходятся и игроки не могут зайти.',
      ],
    },
    {
      type: 'code',
      filename: 'save-stop.sh',
      lang: 'bash',
      code: saveStopShCode,
    },
    {
      type: 'code',
      filename: 'save-stop.ps1',
      lang: 'powershell',
      code: saveStopPsCode,
    },
    {
      type: 'heading',
      id: 'next',
      text: 'Более детальная настройка в серии гайдов',
    },
    {
      type: 'list',
      items: [
        'Полная настройка Windows, Docker и Linux с systemd и бэкапами: [развёртывание выделенного сервера Palworld](/ru/palworld/guides/palworld-linux-steamcmd-docker-deploy/).',
        'Все ключи `PalWorldSettings.ini`, рейты, лимиты баз и стабильность RAM: [гайд по PalWorldSettings.ini](/ru/palworld/guides/palworld-settings-ini-performance/).',
        'REST API, устаревший RCON и авторестарты: [администрирование сервера Palworld](/ru/palworld/guides/palworld-rcon-rest-api-admin/).',
        'Инструменты: [генератор PalWorldSettings.ini](/ru/palworld/server-settings/), [генератор Docker Compose](/ru/palworld/docker-compose/), [конструктор команд REST API и RCON](/ru/palworld/rcon-rest-builder/), [калькулятор RAM и CPU](/ru/palworld/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=palworld).',
      ],
    },
  ],
};

export default content;
