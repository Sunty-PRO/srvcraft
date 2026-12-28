import type { GuideContent } from '../guides';

const serverCfgCode = [
  'server.hostname "Rust Quickstart"',
  'server.description "Beginner server | Wipes monthly"',
  'server.maxplayers 50',
  'server.saveinterval 600',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title Rust Dedicated Server',
  'cd /d "%~dp0"',
  '',
  'if not exist "%~dp0RustDedicated.exe" (',
  '  echo RustDedicated.exe not found in %~dp0',
  '  echo Install app 258550 into this folder with SteamCMD first.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'RustDedicated.exe -batchmode ^',
  '  +server.identity "my_server" ^',
  '  +server.hostname "Rust Quickstart" ^',
  '  +server.level "Procedural Map" ^',
  '  +server.port 28015 ^',
  '  +server.queryport 28017 ^',
  '  +server.maxplayers 50 ^',
  '  +server.worldsize 4000 ^',
  '  +server.seed 12345 ^',
  '  +server.saveinterval 600 ^',
  '  +rcon.web 1 ^',
  '  +rcon.port 28016 ^',
  '  +rcon.password "change-me-rcon" ^',
  '  +app.port 28082',
  '',
  'echo RustDedicated exited with code %ERRORLEVEL%.',
  'pause',
].join('\n');

const linuxShCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"',
  'cd "$SERVER_DIR"',
  '',
  'if [ ! -x "./RustDedicated" ]; then',
  '  echo "RustDedicated not found in $SERVER_DIR. Install app 258550 with SteamCMD first." >&2',
  '  exit 1',
  'fi',
  '',
  'exec ./RustDedicated -batchmode \\',
  '  +server.identity "my_server" \\',
  '  +server.hostname "Rust Quickstart" \\',
  '  +server.level "Procedural Map" \\',
  '  +server.port 28015 \\',
  '  +server.queryport 28017 \\',
  '  +server.maxplayers 50 \\',
  '  +server.worldsize 4000 \\',
  '  +server.seed 12345 \\',
  '  +server.saveinterval 600 \\',
  '  +rcon.web 1 \\',
  '  +rcon.port 28016 \\',
  '  +rcon.password "change-me-rcon" \\',
  '  +app.port 28082',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  rust:',
  '    image: didstopia/rust-server:latest',
  '    container_name: rust-server',
  '    restart: unless-stopped',
  '    stop_grace_period: 120s',
  '    ports:',
  '      - "28015:28015/udp"',
  '      - "28017:28017/udp"',
  '      - "127.0.0.1:28016:28016/tcp"',
  '    environment:',
  '      RUST_SERVER_STARTUP_ARGUMENTS: "-batchmode -load -nographics +server.secure 1"',
  '      RUST_SERVER_IDENTITY: "my_server"',
  '      RUST_SERVER_NAME: "Rust Quickstart"',
  '      RUST_SERVER_DESCRIPTION: "Beginner server | Wipes monthly"',
  '      RUST_SERVER_SEED: "12345"',
  '      RUST_SERVER_WORLDSIZE: "4000"',
  '      RUST_SERVER_MAXPLAYERS: "50"',
  '      RUST_SERVER_SAVE_INTERVAL: "600"',
  '      RUST_SERVER_PORT: "28015"',
  '      RUST_SERVER_QUERYPORT: "28017"',
  '      RUST_RCON_WEB: "1"',
  '      RUST_RCON_PORT: "28016"',
  '      RUST_RCON_PASSWORD: "change-me-rcon"',
  '      RUST_APP_PORT: "28082"',
  '      RUST_UPDATE_CHECKING: "0"',
  '      RUST_START_MODE: "0"',
  '    volumes:',
  '      - ./rust:/steamcmd/rust',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Rust Game UDP 28015" -Direction Inbound -Protocol UDP -LocalPort 28015 -Action Allow',
  'New-NetFirewallRule -DisplayName "Rust Query UDP 28017" -Direction Inbound -Protocol UDP -LocalPort 28017 -Action Allow',
  '# Keep TCP 28016 (RCON) and TCP 28082 (Rust+) closed to the internet.',
].join('\n');

const windowsVerifyCode = [
  'Get-NetUDPEndpoint -LocalPort 28015,28017 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort',
  'Get-NetTCPConnection -LocalPort 28016 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State',
  'Get-Process RustDedicated -ErrorAction SilentlyContinue | Select-Object Id, ProcessName',
].join('\n');

const linuxCommandsCode = [
  'sudo ufw allow OpenSSH',
  "sudo ufw allow 28015/udp comment 'Rust game port'",
  "sudo ufw allow 28017/udp comment 'Rust query port'",
  '# Do NOT open 28016/tcp (RCON) or 28082/tcp (Rust+) publicly',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const linuxVerifyCode = [
  "sudo ss -lunp | grep -E '28015|28017'",
  'sudo ss -ltnp | grep 28016',
].join('\n');

const dockerCommandsCode = [
  'cd /opt/rust-server',
  'sudo chown -R 1000:1000 /opt/rust-server/rust',
  'sudo ufw allow OpenSSH',
  "sudo ufw allow 28015/udp comment 'Rust game port'",
  "sudo ufw allow 28017/udp comment 'Rust query port'",
  'sudo ufw enable',
  'docker compose up -d',
  'docker compose logs -f rust',
  "sudo ss -lunp | grep -E '28015|28017'",
].join('\n');

const tunnelCode = ['ssh -N -L 28016:127.0.0.1:28016 user@YOUR_SERVER_IP'].join('\n');

const steamcmdWindowsCode = [
  '# Download https://steamcdn-a.akamaihd.net/client/installer/steamcmd.zip and unzip it into C:\\steamcmd',
  'C:\\steamcmd\\steamcmd.exe +force_install_dir C:\\Servers\\Rust +login anonymous +app_update 258550 validate +quit',
].join('\n');

const steamcmdLinuxCode = [
  'sudo mkdir -p /opt/steamcmd /opt/rust-server',
  'sudo chown -R "$USER":"$USER" /opt/steamcmd /opt/rust-server',
  'cd /opt/steamcmd',
  'curl -fsSL https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz | tar -xz',
  './steamcmd.sh +force_install_dir /opt/rust-server +login anonymous +app_update 258550 validate +quit',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play Rust with friends without reading a long manual? Pick Windows, Docker or Linux below, download the ready files and follow the short steps. The server and every player must run the same updated Rust version: Facepunch ships a monthly update with a forced map wipe on the first Thursday of the month.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        '**Rust Dedicated Server** installed with SteamCMD (App ID `258550`, `+login anonymous` — no Steam account is needed to host; players still need a Steam account that owns Rust). The mini-guide is under the spoiler below.',
        '**12 GB free RAM** (6k maps use more), **15 GB free SSD/NVMe** and a modern multi-core CPU — single-core speed matters most. Facepunch does not publish an exact CPU minimum.',
        '**Ports:** `28015/udp` for the game and `28017/udp` for the server browser open to players. `28082/tcp` for the Rust+ mobile app is optional. `28016/tcp` is RCON: keep it **closed** to the internet and use localhost or an SSH tunnel.',
        'A router or hosting firewall where you can forward UDP `28015` and `28017` to the server’s local IP when friends connect from outside.',
      ],
    },
    {
      type: 'details',
      summary: 'How to install the Rust Dedicated Server with SteamCMD (App ID 258550)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Rust Dedicated Server is Steam app `258550` and installs anonymously with `+login anonymous`: the server machine does not need a Steam account or a purchased copy. Players still need Steam and Rust to join. SteamCMD may update itself on the first launch — let it finish. Official references: [Facepunch Wiki — Creating a server](https://wiki.facepunch.com/rust/Creating-a-server) and [Valve’s SteamCMD guide](https://developer.valvesoftware.com/wiki/SteamCMD).',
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
          type: 'paragraph',
          text: 'On Ubuntu/Debian, if SteamCMD fails with a missing 32-bit library, run `sudo dpkg --add-architecture i386 && sudo apt update && sudo apt install -y lib32gcc-s1` first. The `validate` flag checks every server file against Steam — and **overwrites Oxide/Carbon back to vanilla**. On a modded server, do not run automatic validate on start; reinstall your framework after each Rust update.',
        },
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'RCON is full server control',
      text: 'Anyone with the RCON password can run `quit`, `ban`, spawn items and change settings. Never open TCP `28016` on your router or in the cloud firewall, and replace `change-me-rcon` with a long random password. To manage a remote server, open a tunnel from your own PC: `ssh -N -L 28016:127.0.0.1:28016 user@YOUR_SERVER_IP`, then point your RCON client at `127.0.0.1:28016`.',
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Quick start: Windows, Docker or Linux',
    },
    {
      type: 'paragraph',
      text: 'Choose your setup tab. All three panels stay on the page, so you can switch tabs or use Ctrl+F. Ready files are attached to each step and shown in full in the code blocks below. Vanilla Rust has no player join password — the server is public unless you hide or whitelist it, and the RCON password only protects remote administration.',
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
                '**Download `server.cfg` and `start_rust.bat`** from the block below (the same files are shown in the code blocks under the list).',
                '**Create the config folder** `C:\\Servers\\Rust\\server\\my_server\\cfg\\` and put `server.cfg` inside it. The folder name `my_server` must match `+server.identity "my_server"` in the launcher.',
                '**Edit `server.cfg`** in Notepad (one `name value` per line, no `+` signs): change `server.hostname` and `server.description` (what players see in the server list). Keep `server.maxplayers 50` and `server.saveinterval 600` if 50 slots and a save every 10 minutes are fine, or change them here.',
                '**Put `start_rust.bat`** in `C:\\Servers\\Rust\\` next to `RustDedicated.exe` (not inside `server\\`). Open it in Notepad and change `+server.worldsize 4000`, `+server.seed 12345` and `+rcon.password "change-me-rcon"` if you want another map or RCON password.',
                '**Create a shortcut to `start_rust.bat`** and place the shortcut on your desktop. Do not move the `.bat` itself out of `C:\\Servers\\Rust\\`.',
                '**Allow only the public ports:** open PowerShell as Administrator once and run `firewall.ps1` below. It opens UDP `28015` and `28017`; TCP `28016` (RCON) and `28082` (Rust+) stay closed. Forward UDP `28015` and `28017` on your router to this PC’s local IP if friends connect from outside.',
                '**Run `start_rust.bat`** and wait. The first start generates the map and takes several minutes. Scroll the console to the very bottom and wait for the exact line `Server startup complete`. If the window looks frozen after a click, press `Esc` (QuickEdit). The fallback port check is `verify.ps1` below.',
                '**Join from the same PC:** launch Rust, press `F1`, type `client.connect 127.0.0.1:28015` and press Enter. Friends connect with `client.connect YOUR_EXTERNAL_IP:28015` once UDP `28015` reaches your PC from outside.',
                '**Test UDP from outside only while the server is running.** UDP has no handshake, so online UDP port checkers are often wrong and show a closed port even when everything works. If your ISP gives you a gray IP or CGNAT, router forwarding will not help — use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
                '**Make yourself admin:** in the server console type `users` to see online players and SteamID64 values, then `ownerid 7656119XXXXXXXXXX "YourName"` (replace with your ID and name), reconnect, and run `server.writecfg` if you want to force-write the config files now. Current Rust builds save admin changes automatically.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/rust/start_rust.bat',
                  label: 'start_rust.bat',
                  note: 'C:\\Servers\\Rust\\',
                },
                {
                  href: '/downloads/rust/server.cfg',
                  label: 'server.cfg',
                  note: 'server\\my_server\\cfg\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'server.cfg',
              lang: 'text',
              code: serverCfgCode,
            },
            {
              type: 'code',
              filename: 'start_rust.bat',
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
              text: 'Rust keeps saves, blueprints, admins and `server.cfg` in `C:\\Servers\\Rust\\server\\my_server\\`. Copy this whole folder to back up the world; the server also keeps previous saves next to the current `.sav`.',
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
                '**Prepare a Linux host** with Docker Engine and the Compose plugin from the [official Docker instructions](https://docs.docker.com/engine/install/), plus at least 12 GB free RAM and 15 GB free SSD.',
                '**Create the folders:** run `sudo mkdir -p /opt/rust-server/rust/server/my_server/cfg`, then `sudo chown -R 1000:1000 /opt/rust-server/rust` — the container runs as uid `1000`.',
                '**Download `server.cfg`** into `/opt/rust-server/rust/server/my_server/cfg/` and edit `server.hostname` and `server.description`. The `my_server` folder must match `RUST_SERVER_IDENTITY: "my_server"` in the Compose file.',
                '**Download `docker-compose.yml`** into `/opt/rust-server/`. Open it and change `RUST_SERVER_SEED`, `RUST_SERVER_WORLDSIZE` and `RUST_RCON_PASSWORD` (placeholder `change-me-rcon`). The server name stays in `server.cfg`: it is read at startup and overrides launch arguments.',
                '**Open only UDP `28015` and `28017`** with the commands in `docker.sh` below and in your hosting provider’s firewall. Do not publish TCP `28016`: the Compose file binds it to `127.0.0.1` on the host only, so reach it through an SSH tunnel.',
                '**Start the container** from `/opt/rust-server` with `docker compose up -d`. The image updates the Rust server files with SteamCMD on start, then launches it; the first boot generates the map and takes several minutes.',
                '**Watch the log** with `docker compose logs -f rust` and wait for the exact line `Server startup complete`. Fallback check: `sudo ss -lunp | grep -E \'28015|28017\'` shows both UDP ports listening.',
                '**Join from the host or your PC:** press `F1` in Rust and run `client.connect 127.0.0.1:28015` on the host or `client.connect YOUR_SERVER_IP:28015` from your PC. Friends use the server’s public IP and UDP `28015`.',
                '**Test UDP from outside only while the container is running.** UDP checkers are unreliable because UDP has no handshake. A gray IP or CGNAT blocks router forwarding — use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
                '**Run RCON commands without exposing the port:** open `ssh -N -L 28016:127.0.0.1:28016 user@YOUR_SERVER_IP`, then connect your RCON client to `127.0.0.1:28016`, or run `docker exec rust-server rcon server.save` and `docker exec rust-server rcon quit` through the image’s built-in `rcon` helper.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/rust/server.cfg',
                  label: 'server.cfg',
                  note: '/opt/rust-server/rust/server/my_server/cfg/',
                },
                {
                  href: '/downloads/rust/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/rust-server/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'server.cfg',
              lang: 'text',
              code: serverCfgCode,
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
              text: 'Saves live in `/opt/rust-server/rust/server/my_server/` on the host (the Compose volume `./rust:/steamcmd/rust`). Back up this folder. `docker compose stop` sends `save` and `quit` through RCON and waits up to `stop_grace_period: 120s`, so the world is not cut off mid-save.',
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
                '**Install SteamCMD and the server** with the commands from the spoiler at the top (`+force_install_dir /opt/rust-server`, app `258550`). Confirm that `/opt/rust-server/RustDedicated` exists.',
                '**Create the config folder:** `mkdir -p /opt/rust-server/server/my_server/cfg`. Download `server.cfg` into it and edit `server.hostname` and `server.description`.',
                '**Download `start_rust.sh`** into `/opt/rust-server/` next to `RustDedicated`, then run `chmod +x start_rust.sh`. Open it and change `+server.worldsize 4000`, `+server.seed 12345` and `+rcon.password "change-me-rcon"` if needed.',
                '**Open only UDP `28015` and `28017`** with the commands below and in your hosting provider’s firewall. Keep TCP `28016` (RCON) and `28082` (Rust+) closed; forward UDP `28015` and `28017` on your router if friends connect from outside.',
                '**Start the server inside `tmux`** so it keeps running after you disconnect SSH: `tmux new -s rust`, then `./start_rust.sh`. Detach with `Ctrl+A` then `D`; come back with `tmux attach -t rust`.',
                '**Wait for the exact line `Server startup complete`** — the first start generates the map and takes several minutes. Fallback check: `sudo ss -lunp | grep -E \'28015|28017\'` must show both UDP ports. The Linux console is not interactive like Windows, so use RCON or tmux for commands.',
                '**Join from the same PC:** press `F1` in Rust and run `client.connect 127.0.0.1:28015`. Friends use `client.connect YOUR_SERVER_IP:28015` once UDP `28015` reaches the server from outside.',
                '**Open an SSH tunnel for RCON** from your own PC with the command below, then connect a WebRCON client to `127.0.0.1:28016` with the RCON password. Use it to run `server.save`, `quit`, `ownerid` and `server.writecfg` — never open TCP `28016` in the firewall.',
                '**Test UDP from outside only while the server is running.** Online UDP checkers often show the wrong result. If your ISP gives you a gray IP or CGNAT, use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/rust/server.cfg',
                  label: 'server.cfg',
                  note: '/opt/rust-server/server/my_server/cfg/',
                },
                {
                  href: '/downloads/rust/start_rust.sh',
                  label: 'start_rust.sh',
                  note: '/opt/rust-server/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'server.cfg',
              lang: 'text',
              code: serverCfgCode,
            },
            {
              type: 'code',
              filename: 'start_rust.sh',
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
              type: 'code',
              filename: 'verify.sh',
              lang: 'bash',
              code: linuxVerifyCode,
            },
            {
              type: 'code',
              filename: 'tunnel.sh',
              lang: 'bash',
              code: tunnelCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              text: 'On Linux, type admin commands over RCON, not in the SSH window: the Rust console there does not accept input. Keep `tmux` for reading the log and RCON for `server.save`, `quit` and `ownerid`.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-answers',
      text: 'Quick answers',
    },
    {
      type: 'list',
      items: [
        '**Server and client versions do not match?** Rust updates on the first Thursday of each month (the default wipe timer is 19:00 London time), and the client updates automatically through Steam. Stop the server, run SteamCMD `+app_update 258550 validate`, and start it again. A forced wipe raises the save version number, so the server creates a new map; blueprints are wiped only if Facepunch says so.',
        '**Where to change the name, RCON password and mods?** Name, description, slots and save interval live in `server/my_server/cfg/server.cfg`; it is read at startup and overrides launch arguments. RCON settings live in `start_rust.bat`, `start_rust.sh` or `docker-compose.yml`. Plugins are a separate framework — see [Oxide vs Carbon](/en/rust/guides/rust-oxide-umod-carbon-plugins/).',
        '**How to update without losing the world?** Stop the server cleanly, back up `server/my_server/`, then run `+app_update 258550 validate` with SteamCMD and start again. Do not delete the `server/my_server/` folder. On a modded server this update removes Oxide/Carbon, so reinstall the matching framework before starting. Detailed steps: [Rust deployment guide](/en/rust/guides/rust-linux-steamcmd-deploy/).',
        '**How to save, shut down and back up?** In the server console (Windows) or over RCON run `server.save`, then `quit`; Docker can use `docker compose stop`, which sends the same RCON commands. Copy the whole `server/my_server/` folder — `.sav`, `.map`, `player.blueprints.*.db`, `cfg/`, `companion.id` — while the server is stopped.',
        '**Beginner mistakes to avoid:** (1) opening TCP `28016` RCON to the internet or leaving `change-me-rcon` — anyone can take over the server; (2) putting `server.cfg` in the server root instead of `server/my_server/cfg/`; (3) thinking `+rcon.web 0` disables RCON — it only switches to legacy RCON; (4) testing UDP while the server is stopped or opening TCP instead of UDP for `28015`/`28017`.',
        '**How do I become admin?** Run `users` in the server console or RCON to see SteamID64 values, then `ownerid <SteamID64> "YourName"`, reconnect, and optionally `server.writecfg` to write the cfg files. On current builds admin changes are saved automatically.',
      ],
    },
    {
      type: 'heading',
      id: 'next',
      text: 'More detailed setup in the guide series',
    },
    {
      type: 'list',
      items: [
        'Full Windows, Linux and systemd deployment, auto-update and firewall: [Rust dedicated server deployment](/en/rust/guides/rust-linux-steamcmd-deploy/).',
        'Every `server.cfg` option, WebRCON security and wipe schedule: [server.cfg, WebRCON and wipes](/en/rust/guides/rust-server-cfg-rcon-wipes/).',
        'Oxide (uMod) vs Carbon, plugins and permissions: [Rust mods and plugins guide](/en/rust/guides/rust-oxide-umod-carbon-plugins/).',
        'Tools: [server.cfg generator](/en/rust/server-cfg/), [start script and Docker generator](/en/rust/start-generator/), [RAM and entity calculator](/en/rust/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=rust).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в Rust с друзьями без чтения длинного руководства? Выберите Windows, Docker или Linux ниже, скачайте готовые файлы и пройдите короткие шаги. На сервере и у всех игроков должна стоять одна и та же обновлённая версия Rust: Facepunch выпускает обновление раз в месяц, и в первый четверг месяца проходит принудительный вайп карты.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        '**Rust Dedicated Server**, установленный через SteamCMD (App ID `258550`, вход `+login anonymous` — для хостинга Steam-аккаунт не нужен; игрокам Rust всё ещё нужно купить игру в Steam). Мини-инструкция — под спойлером ниже.',
        '**12 ГБ свободной RAM** (картам 6000 нужно больше), **15 ГБ свободного SSD/NVMe** и современный многоядерный процессор — важнее всего скорость одного ядра. Точных требований к CPU Facepunch не публикует.',
        '**Порты:** `28015/udp` для игры и `28017/udp` для браузера серверов открыты игрокам. `28082/tcp` для мобильного приложения Rust+ — по желанию. `28016/tcp` — это RCON: держите его **закрытым** из интернета и подключайтесь только через localhost или SSH-туннель.',
        'Роутер или файрвол хостинга, где можно пробросить UDP `28015` и `28017` на локальный IP сервера, если друзья подключаются снаружи.',
      ],
    },
    {
      type: 'details',
      summary: 'Как установить Rust Dedicated Server через SteamCMD (App ID 258550)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Rust Dedicated Server — приложение Steam `258550`, оно ставится анонимно командой `+login anonymous`: на сервере не нужны Steam-аккаунт и купленная игра. Игрокам для входа в Rust по-прежнему нужны Steam и купленная игра. При первом запуске SteamCMD может обновиться сам — дождитесь завершения. Официальные источники: [вики Facepunch — Creating a server](https://wiki.facepunch.com/rust/Creating-a-server) и [руководство Valve по SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD).',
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
          type: 'paragraph',
          text: 'В Ubuntu/Debian, если SteamCMD ругается на отсутствующую 32-битную библиотеку, сначала выполните `sudo dpkg --add-architecture i386 && sudo apt update && sudo apt install -y lib32gcc-s1`. Флаг `validate` сверяет все файлы сервера со Steam и **перезаписывает Oxide/Carbon обратно на ванилу**. На модовом сервере не запускайте автоматический `validate` при старте — переустанавливайте фреймворк после каждого обновления Rust.',
        },
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'RCON — это полный доступ к серверу',
      text: 'Любой, у кого есть пароль RCON, может выполнить `quit`, `ban`, заспавнить предметы и поменять настройки. Никогда не открывайте TCP `28016` на роутере или в облачном файрволе и замените `change-me-rcon` на длинный случайный пароль. Чтобы управлять удалённым сервером, откройте туннель со своего ПК: `ssh -N -L 28016:127.0.0.1:28016 user@YOUR_SERVER_IP`, а затем подключайте RCON-клиент к `127.0.0.1:28016`.',
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Быстрый старт: Windows, Docker или Linux',
    },
    {
      type: 'paragraph',
      text: 'Выберите свою вкладку. Все три панели остаются на странице, поэтому можно переключаться или искать по тексту через Ctrl+F. Готовые файлы прикреплены к шагам и полностью показаны в блоках кода ниже. В ванильном Rust нет пароля на вход для игроков — сервер публичный, если не скрыть его или не включить вайтлист; пароль RCON защищает только удалённое администрирование.',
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
                '**Скачайте `server.cfg` и `start_rust.bat`** из блока ниже (те же файлы показаны в блоках кода под списком).',
                '**Создайте папку конфига** `C:\\Servers\\Rust\\server\\my_server\\cfg\\` и положите туда `server.cfg`. Имя `my_server` должно совпадать с `+server.identity "my_server"` в скрипте запуска.',
                '**Откройте `server.cfg`** в Блокноте (одна пара `имя значение` на строку, без знаков `+`) и поменяйте `server.hostname` и `server.description` (их видят игроки в списке серверов). Оставьте `server.maxplayers 50` и `server.saveinterval 600`, если хватает 50 слотов и сохранения раз в 10 минут, или поменяйте их здесь.',
                '**Положите `start_rust.bat`** в `C:\\Servers\\Rust\\` рядом с `RustDedicated.exe` (не внутрь `server\\`). Откройте файл в Блокноте и при желании поменяйте `+server.worldsize 4000`, `+server.seed 12345` и `+rcon.password "change-me-rcon"`.',
                '**Создайте ярлык для `start_rust.bat`** и вынесите его на рабочий стол. Сам `.bat` из `C:\\Servers\\Rust\\` не переносите.',
                '**Откройте только публичные порты:** один раз запустите PowerShell от имени администратора и выполните `firewall.ps1` ниже. Он открывает UDP `28015` и `28017`; TCP `28016` (RCON) и `28082` (Rust+) остаются закрытыми. Пробросьте UDP `28015` и `28017` на роутере на локальный IP этого ПК, если друзья подключаются снаружи.',
                '**Запустите `start_rust.bat`** и подождите. Первый запуск генерирует карту и занимает несколько минут. Прокрутите консоль до самого низа и дождитесь точной строки `Server startup complete`. Если окно замерло после клика — нажмите `Esc` (QuickEdit). Запасная проверка портов — `verify.ps1` ниже.',
                '**Зайдите с того же ПК:** запустите Rust, нажмите `F1`, введите `client.connect 127.0.0.1:28015` и нажмите Enter. Друзьям отправьте `client.connect ВАШ_ВНЕШНИЙ_IP:28015` — они смогут зайти, когда UDP `28015` будет доступен снаружи.',
                '**Проверяйте UDP снаружи только при запущенном сервере.** У UDP нет рукопожатия, поэтому онлайн-чекеры часто ошибаются и показывают порт закрытым, даже когда всё работает. Если провайдер даёт серый IP или CGNAT, проброс на роутере не поможет — используйте VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
                '**Сделайте себя админом:** в консоли сервера введите `users`, чтобы увидеть игроков и их SteamID64, затем `ownerid 7656119XXXXXXXXXX "ВашеИмя"` (подставьте свой ID и имя), переподключитесь и при желании выполните `server.writecfg`, чтобы принудительно записать файлы конфига. В актуальных сборках Rust права админа сохраняются автоматически.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/rust/start_rust.bat',
                  label: 'start_rust.bat',
                  note: 'C:\\Servers\\Rust\\',
                },
                {
                  href: '/downloads/rust/server.cfg',
                  label: 'server.cfg',
                  note: 'server\\my_server\\cfg\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'server.cfg',
              lang: 'text',
              code: serverCfgCode,
            },
            {
              type: 'code',
              filename: 'start_rust.bat',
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
              text: 'Rust хранит сохранения, чертежи, админов и `server.cfg` в `C:\\Servers\\Rust\\server\\my_server\\`. Копируйте всю эту папку для бэкапа мира; прошлые сохранения сервер хранит рядом с текущим `.sav`.',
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
                '**Подготовьте Linux-хост** с Docker Engine и плагином Compose по [официальной инструкции Docker](https://docs.docker.com/engine/install/), а также минимум 12 ГБ свободной RAM и 15 ГБ свободного SSD.',
                '**Создайте папки:** выполните `sudo mkdir -p /opt/rust-server/rust/server/my_server/cfg`, затем `sudo chown -R 1000:1000 /opt/rust-server/rust` — контейнер работает от uid `1000`.',
                '**Скачайте `server.cfg`** в `/opt/rust-server/rust/server/my_server/cfg/` и поменяйте `server.hostname` и `server.description`. Папка `my_server` должна совпадать с `RUST_SERVER_IDENTITY: "my_server"` в Compose-файле.',
                '**Скачайте `docker-compose.yml`** в `/opt/rust-server/`. Откройте его и поменяйте `RUST_SERVER_SEED`, `RUST_SERVER_WORLDSIZE` и `RUST_RCON_PASSWORD` (заглушка `change-me-rcon`). Имя сервера остаётся в `server.cfg`: он читается при старте и переопределяет аргументы запуска.',
                '**Откройте только UDP `28015` и `28017`** командами из `docker.sh` ниже и в файрволе хостинг-провайдера. Не публикуйте TCP `28016`: Compose-файл привязывает его только к `127.0.0.1` на хосте, поэтому подключайтесь через SSH-туннель.',
                '**Запустите контейнер** из `/opt/rust-server` командой `docker compose up -d`. Образ при старте обновляет файлы сервера через SteamCMD, а затем запускает Rust; первый запуск генерирует карту и занимает несколько минут.',
                '**Смотрите лог** командой `docker compose logs -f rust` и ждите точной строки `Server startup complete`. Запасная проверка: `sudo ss -lunp | grep -E \'28015|28017\'` должен показать оба UDP-порта.',
                '**Зайдите с хоста или своего ПК:** нажмите `F1` в Rust и выполните `client.connect 127.0.0.1:28015` на хосте или `client.connect IP_СЕРВЕРА:28015` со своего ПК. Друзья используют публичный IP сервера и UDP `28015`.',
                '**Проверяйте UDP снаружи только при запущенном контейнере.** UDP-чекеры ненадёжны, потому что у UDP нет рукопожатия. Серый IP или CGNAT блокирует проброс на роутере — используйте VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
                '**Выполняйте RCON-команды, не открывая порт:** запустите `ssh -N -L 28016:127.0.0.1:28016 user@YOUR_SERVER_IP`, затем подключите RCON-клиент к `127.0.0.1:28016` или используйте встроенный помощник образа: `docker exec rust-server rcon server.save`, затем `docker exec rust-server rcon quit`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/rust/server.cfg',
                  label: 'server.cfg',
                  note: '/opt/rust-server/rust/server/my_server/cfg/',
                },
                {
                  href: '/downloads/rust/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/rust-server/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'server.cfg',
              lang: 'text',
              code: serverCfgCode,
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
              text: 'Сохранения лежат в `/opt/rust-server/rust/server/my_server/` на хосте (том Compose `./rust:/steamcmd/rust`). Копируйте эту папку для бэкапа. Команда `docker compose stop` отправляет `save` и `quit` через RCON и ждёт до `stop_grace_period: 120s`, поэтому сервер не обрывается посреди сохранения.',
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
                '**Установите SteamCMD и сервер** командами из спойлера в начале (`+force_install_dir /opt/rust-server`, приложение `258550`). Убедитесь, что появился файл `/opt/rust-server/RustDedicated`.',
                '**Создайте папку конфига:** `mkdir -p /opt/rust-server/server/my_server/cfg`. Скачайте туда `server.cfg` и поменяйте `server.hostname` и `server.description`.',
                '**Скачайте `start_rust.sh`** в `/opt/rust-server/` рядом с `RustDedicated` и выполните `chmod +x start_rust.sh`. Откройте файл и при необходимости поменяйте `+server.worldsize 4000`, `+server.seed 12345` и `+rcon.password "change-me-rcon"`.',
                '**Откройте только UDP `28015` и `28017`** командами ниже и в файрволе хостинг-провайдера. Держите TCP `28016` (RCON) и `28082` (Rust+) закрытыми; пробросьте UDP `28015` и `28017` на роутере, если друзья подключаются снаружи.',
                '**Запустите сервер внутри `tmux`**, чтобы он работал после отключения SSH: `tmux new -s rust`, затем `./start_rust.sh`. Отключиться от сессии — `Ctrl+A`, затем `D`; вернуться — `tmux attach -t rust`.',
                '**Дождитесь точной строки `Server startup complete`** — первый запуск генерирует карту и занимает несколько минут. Запасная проверка: `sudo ss -lunp | grep -E \'28015|28017\'` должен показать оба UDP-порта. Консоль Linux не интерактивная, как в Windows, поэтому команды отправляйте через RCON или управляйте через tmux.',
                '**Зайдите с того же ПК:** нажмите `F1` в Rust и выполните `client.connect 127.0.0.1:28015`. Друзья используют `client.connect IP_СЕРВЕРА:28015`, когда UDP `28015` доступен снаружи.',
                '**Откройте SSH-туннель для RCON** со своего ПК командой ниже и подключите WebRCON-клиент к `127.0.0.1:28016` с паролем RCON. Через него выполняйте `server.save`, `quit`, `ownerid` и `server.writecfg` — никогда не открывайте TCP `28016` в файрволе.',
                '**Проверяйте UDP снаружи только при запущенном сервере.** Онлайн-чекеры UDP часто показывают неверный результат. Если провайдер даёт серый IP или CGNAT, используйте VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/rust/server.cfg',
                  label: 'server.cfg',
                  note: '/opt/rust-server/server/my_server/cfg/',
                },
                {
                  href: '/downloads/rust/start_rust.sh',
                  label: 'start_rust.sh',
                  note: '/opt/rust-server/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'server.cfg',
              lang: 'text',
              code: serverCfgCode,
            },
            {
              type: 'code',
              filename: 'start_rust.sh',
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
              type: 'code',
              filename: 'verify.sh',
              lang: 'bash',
              code: linuxVerifyCode,
            },
            {
              type: 'code',
              filename: 'tunnel.sh',
              lang: 'bash',
              code: tunnelCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              text: 'На Linux админ-команды вводите через RCON, а не в окне SSH: консоль Rust там не принимает ввод. `tmux` нужен для просмотра лога, RCON — для `server.save`, `quit` и `ownerid`.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-answers',
      text: 'Быстрые ответы',
    },
    {
      type: 'list',
      items: [
        '**Не совпадают версии сервера и клиента?** Rust обновляется в первый четверг каждого месяца (таймер вайпа по умолчанию — 19:00 по Лондону), а клиент обновляется в Steam автоматически. Остановите сервер, выполните SteamCMD `+app_update 258550 validate` и запустите снова. Принудительный вайп повышает номер версии сохранения, поэтому сервер создаёт новую карту; чертежи сбрасываются, только если Facepunch объявит об этом.',
        '**Где менять название, пароль RCON и моды?** Название, описание, слоты и интервал сохранения — в `server/my_server/cfg/server.cfg`; он читается при старте и переопределяет аргументы запуска. Настройки RCON — в `start_rust.bat`, `start_rust.sh` или `docker-compose.yml`. Плагины ставятся отдельным фреймворком — см. [Oxide против Carbon](/ru/rust/guides/rust-oxide-umod-carbon-plugins/).',
        '**Как обновить сервер без потери мира?** Корректно остановите сервер, сделайте бэкап `server/my_server/`, затем выполните `+app_update 258550 validate` через SteamCMD и запустите сервер снова. Не удаляйте папку `server/my_server/`. На модовом сервере это обновление сносит Oxide/Carbon, поэтому перед запуском переустановите подходящий фреймворк. Подробные шаги: [гайд по запуску сервера Rust](/ru/rust/guides/rust-linux-steamcmd-deploy/).',
        '**Как сохранить, выключить и сделать бэкап?** В консоли сервера (Windows) или через RCON выполните `server.save`, затем `quit`; в Docker можно использовать `docker compose stop` — он отправляет те же RCON-команды. Копируйте всю папку `server/my_server/` — `.sav`, `.map`, `player.blueprints.*.db`, `cfg/`, `companion.id` — пока сервер остановлен.',
        '**Частые ошибки новичков:** (1) открыть TCP `28016` RCON в интернет или оставить `change-me-rcon` — сервер может захватить любой желающий; (2) положить `server.cfg` в корень сервера вместо `server/my_server/cfg/`; (3) думать, что `+rcon.web 0` отключает RCON — на самом деле он лишь переключает его на устаревший протокол; (4) проверять UDP при выключенном сервере или открывать TCP вместо UDP для `28015`/`28017`.',
        '**Как стать админом?** Введите `users` в консоли сервера или RCON, чтобы увидеть SteamID64, затем `ownerid <SteamID64> "ВашеИмя"`, переподключитесь и при желании выполните `server.writecfg`, чтобы записать файлы конфига. В актуальных сборках изменения прав сохраняются автоматически.',
      ],
    },
    {
      type: 'heading',
      id: 'next',
      text: 'Более детальная настройка в серии гайдов',
    },
    {
      type: 'list',
      items: [
        'Подробное развёртывание на Windows и Linux, systemd, автообновление и файрвол: [гайд по запуску сервера Rust](/ru/rust/guides/rust-linux-steamcmd-deploy/).',
        'Все параметры `server.cfg`, безопасность WebRCON и расписание вайпов: [server.cfg, WebRCON и вайпы](/ru/rust/guides/rust-server-cfg-rcon-wipes/).',
        'Oxide (uMod) против Carbon, плагины и права: [гайд по модам и плагинам Rust](/ru/rust/guides/rust-oxide-umod-carbon-plugins/).',
        'Инструменты: [генератор server.cfg](/ru/rust/server-cfg/), [генератор скриптов запуска и Docker](/ru/rust/start-generator/), [калькулятор RAM и сущностей](/ru/rust/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=rust).',
      ],
    },
  ],
};

export default content;
