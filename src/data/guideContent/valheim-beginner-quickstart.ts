import type { GuideContent } from '../guides';

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title Valheim Dedicated Server',
  'cd /d "%~dp0"',
  '',
  'if not exist "%~dp0valheim_server.exe" (',
  '  echo valheim_server.exe not found in %~dp0',
  '  echo Install Valheim Dedicated Server ^(Steam tool or SteamCMD app 896660^) into this folder.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'set "SteamAppId=892970"',
  '',
  'rem Edit these 3 values: server name, world name and password.',
  'rem Password: at least 5 characters and it must not be part of the server name.',
  'rem Add -crossplay at the end of the launch line only if console players or join codes are needed.',
  '"%~dp0valheim_server.exe" -nographics -batchmode -name "SrvCraft Valheim" -port 2456 -world "Midgard" -password "change-me" -public 1',
  '',
  'echo Server stopped.',
  'pause',
].join('\n');

const linuxShCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'cd "$(dirname "$0")"',
  '',
  'if [ ! -x "./valheim_server.x86_64" ]; then',
  '  echo "valheim_server.x86_64 not found in $(pwd). Install the server (SteamCMD app 896660) into this folder first." >&2',
  '  exit 1',
  'fi',
  '',
  'export SteamAppId=892970',
  'if [ -n "${LD_LIBRARY_PATH:-}" ]; then',
  '  export LD_LIBRARY_PATH="./linux64:${LD_LIBRARY_PATH}"',
  'else',
  '  export LD_LIBRARY_PATH="./linux64"',
  'fi',
  '',
  '# Edit these 3 values: server name, world name and password.',
  '# Password: at least 5 characters and it must not be part of the server name.',
  '# Add -crossplay at the end of the line only if console players or join codes are needed.',
  'exec ./valheim_server.x86_64 -nographics -batchmode -name "SrvCraft Valheim" -port 2456 -world "Midgard" -password "change-me" -public 1',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  valheim:',
  '    image: ghcr.io/community-valheim-tools/valheim-server:latest',
  '    container_name: valheim',
  '    restart: unless-stopped',
  '    stop_grace_period: 2m',
  '    ports:',
  '      - "2456-2457:2456-2457/udp"',
  '    environment:',
  '      # Edit server name, world name and password (min. 5 chars, not part of the server name).',
  '      SERVER_NAME: "SrvCraft Valheim"',
  '      WORLD_NAME: "Midgard"',
  '      SERVER_PASS: "change-me"',
  '      # SERVER_PUBLIC sets -public for you; do not add -public 1 to SERVER_ARGS.',
  '      SERVER_PUBLIC: "true"',
  '      SERVER_PORT: "2456"',
  '      # Set to "true" for crossplay and join codes (no port forwarding needed).',
  '      CROSSPLAY: "false"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./config:/config',
  '      - ./data:/opt/valheim',
].join('\n');

const steamcmdWindowsCode = [
  'steamcmd.exe +force_install_dir "C:\\Servers\\Valheim" +login anonymous +app_update 896660 validate +quit',
].join('\n');

const steamcmdLinuxCode = [
  'steamcmd +@sSteamCmdForcePlatformType linux +force_install_dir /opt/valheim +login anonymous +app_update 896660 validate +quit',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Valheim UDP 2456-2457" -Direction Inbound -Protocol UDP -LocalPort 2456-2457 -Action Allow',
  'New-NetFirewallRule -DisplayName "Valheim UDP 2458 optional (mods / crossplay backend)" -Direction Inbound -Protocol UDP -LocalPort 2458 -Action Allow',
].join('\n');

const windowsVerifyCode = [
  'Get-NetUDPEndpoint -LocalPort 2456,2457 | Select-Object LocalAddress, LocalPort, OwningProcess',
  'Get-Process valheim_server -ErrorAction SilentlyContinue | Select-Object Id, ProcessName, StartTime',
].join('\n');

const dockerCommandsCode = [
  'sudo mkdir -p /opt/valheim-server',
  'cd /opt/valheim-server',
  '# put docker-compose.yml here, then edit SERVER_NAME, WORLD_NAME and SERVER_PASS',
  'sudo ufw allow 2456:2457/udp',
  'docker compose up -d',
  'docker compose logs -f valheim',
  "sudo ss -lunp | grep -E '2456|2457'",
  'docker compose stop',
].join('\n');

const linuxCommandsCode = [
  'sudo apt update && sudo apt install -y libatomic1 libpulse-dev libpulse0',
  'sudo mkdir -p /opt/valheim && sudo chown "$USER":"$USER" /opt/valheim',
  'cd /opt/valheim',
  '# put start_my_server.sh next to valheim_server.x86_64',
  'chmod +x start_my_server.sh',
  'sudo ufw allow 2456:2457/udp',
  'tmux new -s valheim',
  './start_my_server.sh',
  "sudo ss -lunp | grep -E '2456|2457'",
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play Valheim with friends without reading a long manual? Pick Windows, Docker or Linux below, download the ready files and follow the short steps. The server and every player must run the same latest Valheim patch.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        'The free **Valheim Dedicated Server** — install “Valheim Dedicated Server” from Steam Library → Tools, or download Steam App ID `896660` with SteamCMD and the `anonymous` login (commands under the spoiler below).',
        '**RAM:** at least 4 GB (the server uses about 2.8 GB while idle; 8 GB is recommended for larger groups). **Disk:** 4 GB+ free (the server download is about 1 GB; worlds and backups grow over time).',
        '**Ports:** UDP `2456–2457` open on the server, router or hosting panel for direct Steam connections (`2456` is game traffic, `2457` is the Steam query port). UDP `2458` is optional — the Docker image README mentions it for the crossplay backend and mod RPC; the official manual only requires `port` and `port+1`.',
        '**Crossplay:** add `-crossplay` only if Xbox / Microsoft Store / console players or a join code are needed. Crossplay uses the PlayFab relay and does not need port forwarding.',
      ],
    },
    {
      type: 'details',
      summary: 'How to download Valheim Dedicated Server with SteamCMD (Steam App ID 896660)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Valheim Dedicated Server is a free Steam tool, so SteamCMD can download it with the `anonymous` login. The first download is about 1 GB. If you already installed “Valheim Dedicated Server” from Steam Library → Tools, you can use that folder instead. See the official [SteamCMD guide](https://developer.valvesoftware.com/wiki/SteamCMD) if SteamCMD is not installed yet.',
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
          text: 'On Linux install the libraries required by the dedicated server: `sudo apt install -y libatomic1 libpulse-dev libpulse0`. Run the same SteamCMD line later to update the server.',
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
                '**Install the server files** into `C:\\Servers\\Valheim\\`: run the SteamCMD command above, or install “Valheim Dedicated Server” from Steam Library → Tools and remember its folder (right-click → Manage → Browse local files).',
                '**Download `start_my_server.bat`** and put it in the same folder as `valheim_server.exe` (for example `C:\\Servers\\Valheim\\`). Do not edit or overwrite the original `start_headless_server.bat`: Steam resets the original every time the server updates. Our file calls `valheim_server.exe` directly and is not overwritten by updates.',
                '**Edit three values in `start_my_server.bat`** (right-click → Edit): server name `SrvCraft Valheim`, world name `Midgard` and password `change-me`. Change the name and password to your own. The password must be at least **5 characters** and must not be part of the server name (do not repeat the world name either). Save the file.',
                '**Create a shortcut to `start_my_server.bat`** (right-click → Create shortcut or Send to → Desktop) and keep the `.bat` itself next to `valheim_server.exe`. Do not move the `.bat` file out of the server folder.',
                '**Allow the ports in Windows Firewall**: open PowerShell as Administrator once and run the `firewall.ps1` commands below. Also forward UDP `2456–2457` (`2458` optional) on your router or in your hosting panel — build the exact rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=valheim). If you only use crossplay, port forwarding is not required.',
                '**Run `start_my_server.bat` and wait for the readiness line** `Game server connected` at the bottom of the console. With `-crossplay`, the log also prints a join code in a line like `Session "..." with join code ... and IP ... is active`. If you clicked inside the console and output froze (QuickEdit), press `Esc`. The fallback local check in PowerShell is `verify.ps1` below.',
                '**Check UDP from outside** (only for the Steam backend): start the server first, then test `2456-2457/udp` from another network. Online UDP checkers often give wrong answers. If your ISP gives you a gray IP or CGNAT, router port forwarding will not work: use `-crossplay`, a VPN tunnel such as Radmin VPN or ZeroTier, or a VPS.',
                '**Join the game:** on the same PC (Steam backend) use `Join Game` → `Join IP` → `127.0.0.1:2456`. Friends join by your external `IP:2456` and the password — or with `-crossplay`, by the join code from the log, public `IP:2456` or the server list. With crossplay you cannot join via `127.0.0.1` or a LAN IP.',
                '**Stop the server safely** by clicking the console and pressing `Ctrl+C` (official manual). Do not close the window with the X button — the server may keep running in the background. Wait for the process to exit; the world also auto-saves every 30 minutes by default.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/valheim/start_my_server.bat',
                  label: 'start_my_server.bat',
                  note: 'next to valheim_server.exe',
                },
              ],
            },
            {
              type: 'code',
              filename: 'start_my_server.bat',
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
              text: 'Original files that Steam overwrites on update: `start_headless_server.bat` on Windows and `start_server.sh` on Linux (plus the shipped manual PDF). Keep your own `start_my_server.bat` / `start_my_server.sh` and edit only those.',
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
                '**Create the server folder** `/opt/valheim-server` and download `docker-compose.yml` there. Docker downloads the server itself on first start (about 1 GB, several minutes), so SteamCMD is not needed.',
                '**Edit three values in `docker-compose.yml`:** `SERVER_NAME` (`SrvCraft Valheim`), `WORLD_NAME` (`Midgard`) and `SERVER_PASS` (`change-me`). Change the name and password to your own. The password must be at least **5 characters** and must not be part of the server name. Keep the quotes.',
                '**Choose the network mode:** keep `CROSSPLAY: "false"` for Steam and direct IP (open and forward UDP `2456–2457`). Set `CROSSPLAY: "true"` if console players or a join code are needed — crossplay uses the PlayFab relay and needs no port forwarding. Leave `SERVER_PUBLIC: "true"` as is and do not add `-public 1` to `SERVER_ARGS` (that would duplicate the setting).',
                '**Open UDP 2456–2457** with `sudo ufw allow 2456:2457/udp` and in your hosting provider firewall (only needed for the Steam backend; `2458` optional).',
                '**Start the container** with `docker compose up -d` in `/opt/valheim-server`. The image checks for updates every 15 minutes and backs up the world hourly by default.',
                '**Verify:** run `docker compose logs -f valheim` and wait for `Game server connected`. With crossplay, copy the join code from the `Session "..." with join code ...` line. The fallback local check is `sudo ss -lunp | grep -E "2456|2457"`.',
                '**Backups and saves:** the image stores worlds and lists in `./config` (`./config/worlds_local`, `./config/backups`) and server files in `./data`; both volumes are mounted in the file so worlds survive image updates. `adminlist.txt`, `bannedlist.txt` and `permittedlist.txt` live in `./config`.',
                '**Join:** Steam backend — `IP:2456` (or `127.0.0.1:2456` if the game runs on the same Docker host) with the password. Crossplay — join code from the log, public `IP:2456` or the server list; `127.0.0.1` and LAN IP do not work in crossplay.',
                '**Stop safely:** run `docker compose stop` and wait — the file sets `stop_grace_period: 2m` so the server can save and exit. Avoid `docker kill`. Back up the whole `./config/worlds_local` folder (Valheim 1.0+ worlds are folders; older saves are `.db` + `.fwl` pairs).',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/valheim/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/valheim-server/',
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
              text: 'Docker environment names are case-sensitive. `SERVER_PUBLIC` accepts `"true"` / `"false"`; the image converts it to `-public 1` / `-public 0` for you.',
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
                '**Install the server files** into `/opt/valheim` using the Linux SteamCMD command from the spoiler above (App ID `896660`, `anonymous` login). Also install the required libraries: `sudo apt install -y libatomic1 libpulse-dev libpulse0`.',
                '**Download `start_my_server.sh`** into `/opt/valheim` next to `valheim_server.x86_64` and make it executable: `chmod +x start_my_server.sh`. Do not edit the original `start_server.sh`: Steam resets it on every update. Our script is a separate safe copy.',
                '**Edit three values in `start_my_server.sh`**: server name `SrvCraft Valheim`, world name `Midgard` and password `change-me`. Change the name and password to your own. The password must be at least **5 characters** and must not be part of the server name. Save the file.',
                '**Open UDP 2456–2457** with `sudo ufw allow 2456:2457/udp` (ufw uses a colon for ranges) and in your provider firewall — only needed for the Steam backend; `2458` optional. If you only use crossplay, port forwarding is not needed.',
                '**Run the server inside `tmux` or `screen`** so it keeps running after you close SSH: `tmux new -s valheim`, then `cd /opt/valheim` and `./start_my_server.sh`.',
                '**Verify:** wait for `Game server connected` in the console. With `-crossplay`, the log also prints a join code in a line like `Session "..." with join code ... and IP ... is active`. The fallback local check is `sudo ss -lunp | grep -E "2456|2457"`.',
                '**Join:** Steam backend — `IP:2456` (or `127.0.0.1:2456` on the same PC as the server) with the password. Crossplay — join code from the log, public `IP:2456` or the server list; `127.0.0.1` and LAN IP do not work in crossplay.',
                '**Stop safely:** press `Ctrl+C` in the tmux window (the script uses `exec`, so the signal goes straight to `valheim_server.x86_64`) and wait for exit. Do not use `kill -9`; an abrupt kill can revert recent progress. The world auto-saves every 30 minutes by default.',
                '**Back up the world:** copy the whole `~/.config/unity3d/IronGate/Valheim/worlds_local/` folder while the server is stopped (Valheim 1.0+ worlds are folders; older saves are `.db` + `.fwl` pairs). On Windows the same folder is `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\worlds_local\\`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/valheim/start_my_server.sh',
                  label: 'start_my_server.sh',
                  note: 'next to valheim_server.x86_64',
                },
              ],
            },
            {
              type: 'code',
              filename: 'start_my_server.sh',
              lang: 'bash',
              code: linuxShCode,
            },
            {
              type: 'code',
              filename: 'linux.sh',
              lang: 'bash',
              code: linuxCommandsCode,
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
        '**Server and players on different versions?** Update the server to the same patch as your players: stop the server, rerun the SteamCMD command with `validate` or run `docker compose pull && docker compose up -d`; players update Valheim in Steam. The versions must match.',
        '**Where to change name, password, world, mods or world modifiers?** On Windows and Linux edit the three values in `start_my_server.bat` / `start_my_server.sh`; add modifier flags (`-modifier`, `-preset`) or `-crossplay` to the same launch line. In Docker edit `SERVER_NAME`, `WORLD_NAME`, `SERVER_PASS`, `CROSSPLAY` and put extra flags into `SERVER_ARGS`. Do not add `-public 1` to `SERVER_ARGS`. Presets: `normal`, `casual`, `easy`, `hard`, `hardcore`, `immersive`, `hammer`; individual modifiers have no `normal` value (for example `-modifier portals casual`, and reset with `-preset normal`).',
        '**How to update without losing the world?** Stop the server and wait for exit first. Steam updates or SteamCMD with `validate` overwrite the original `start_headless_server.bat` and `start_server.sh` — that is why your settings live in `start_my_server.*`. The world sits separately in `worlds_local/` (or `./config` in Docker), so an update does not delete it. Copy `worlds_local/` before updating just in case.',
        '**How to save and shut down safely, and what to back up?** Press `Ctrl+C` (or `docker compose stop`) and wait for the process to exit; do not kill the process or close the window with the X button (the official manual says the server may keep running in the background, and an abrupt shutdown reverts progress). Auto-save runs every 30 minutes (`-saveinterval 1800`). Back up the whole `worlds_local/` folder (Windows: `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\worlds_local`, Linux: `~/.config/unity3d/IronGate/Valheim/worlds_local`, Docker: `./config/worlds_local` and `./config/backups`). Valheim 1.0+ worlds are folders; older saves are `.db` + `.fwl` pairs — copy the whole folder or pair. The `worlds/` folder is for Steam Cloud client saves, not the dedicated server.',
        '**Server not showing in the list?** Check that `-public 1` (or `SERVER_PUBLIC: "true"`) is set, the game versions match and UDP `2456–2457` are open; the Steam backend listing in Community can take a few minutes, while `Join IP` → `IP:2456` works even without the list.',
        '**Common beginner mistakes:** a password shorter than 5 characters or contained in the server name (the server refuses to start or rejects joins); forwarding TCP instead of UDP or the wrong port range (need UDP 2456–2457, `2458` optional); a gray IP / CGNAT (port forwarding cannot work — use `-crossplay` with a join code, a VPN such as Radmin VPN or ZeroTier, or a VPS); editing the original `start_headless_server.bat` / `start_server.sh` (reset on update); trying `127.0.0.1` or a LAN IP with `-crossplay` enabled (not possible — use the join code, public IP or server list).',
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
        'Full Windows, Docker and Linux setup with modifiers: [Valheim dedicated server setup](/en/valheim/guides/valheim-linux-docker-modifiers/).',
        'Admin lists, automated backups and crossplay troubleshooting: [Valheim server administration](/en/valheim/guides/valheim-backups-admin-crossplay/).',
        'BepInEx, Thunderstore and config sync: [Valheim server modding](/en/valheim/guides/valheim-bepinex-valheim-plus-modding/).',
        'Tools: [start script generator](/en/valheim/start-generator/), [Docker Compose generator](/en/valheim/docker-compose/), [world modifiers generator](/en/valheim/world-modifiers/), [RAM & network calculator](/en/valheim/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=valheim).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в Valheim с друзьями без чтения длинной инструкции? Выберите Windows, Docker или Linux ниже, скачайте готовые файлы и пройдите короткие шаги. На сервере и у всех игроков должна стоять одна и та же актуальная версия Valheim.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Бесплатный **Valheim Dedicated Server**: установите «Valheim Dedicated Server» через Steam → Библиотека → Инструменты или скачайте Steam App ID `896660` через SteamCMD со входом `anonymous` (команды под спойлером ниже).',
        '**RAM:** минимум 4 ГБ (без игроков сервер занимает около 2,8 ГБ; для больших компаний рекомендуют 8 ГБ). **Диск:** от 4 ГБ свободно (загрузка сервера около 1 ГБ; миры и бэкапы со временем растут).',
        '**Порты:** UDP `2456–2457` открыты на сервере, роутере или в панели хостинга для прямых подключений через Steam (`2456` — игровой трафик, `2457` — порт Steam query). UDP `2458` необязателен: README Docker-образа упоминает его для crossplay-бэкенда и mod RPC, а официальная инструкция требует только `port` и `port+1`.',
        '**Кроссплей:** добавляйте `-crossplay`, только если нужны игроки Xbox / Microsoft Store / консолей или подключение по коду. Кроссплей идёт через relay PlayFab и не требует проброса портов.',
      ],
    },
    {
      type: 'details',
      summary: 'Как скачать Valheim Dedicated Server через SteamCMD (Steam App ID 896660)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Valheim Dedicated Server — бесплатный инструмент Steam, поэтому SteamCMD скачивает его со входом `anonymous`. Первая загрузка занимает около 1 ГБ. Если вы уже установили «Valheim Dedicated Server» через Steam → Библиотека → Инструменты, можно использовать эту папку. Если SteamCMD ещё не установлен, смотрите официальную [инструкцию SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD).',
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
          text: 'На Linux установите библиотеки, нужные выделенному серверу: `sudo apt install -y libatomic1 libpulse-dev libpulse0`. Для обновления сервера позже повторите ту же строку SteamCMD.',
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
                '**Установите файлы сервера** в `C:\\Servers\\Valheim\\`: выполните команду SteamCMD выше или установите «Valheim Dedicated Server» через Steam → Библиотека → Инструменты и запомните папку (правый клик → Управление → Посмотреть локальные файлы).',
                '**Скачайте `start_my_server.bat`** и положите рядом с `valheim_server.exe` (например, в `C:\\Servers\\Valheim\\`). Не редактируйте и не перезаписывайте оригинальный `start_headless_server.bat`: Steam сбрасывает оригинал при каждом обновлении сервера. Наш файл запускает `valheim_server.exe` напрямую и обновлениями не затрагивается.',
                '**Измените три значения в `start_my_server.bat`** (правый клик → Изменить): имя сервера `SrvCraft Valheim`, имя мира `Midgard` и пароль `change-me`. Поменяйте имя и пароль на свои. Пароль должен быть не короче **5 символов** и не входить в имя сервера (имя мира тоже лучше не повторять). Сохраните файл.',
                '**Создайте ярлык для `start_my_server.bat`** (правый клик → Создать ярлык или Отправить → Рабочий стол), а сам `.bat` оставьте рядом с `valheim_server.exe`. Не переносите `.bat` из папки сервера.',
                '**Разрешите порты в брандмауэре Windows**: один раз откройте PowerShell от имени администратора и выполните команды `firewall.ps1` ниже. Также пробросьте UDP `2456–2457` (`2458` необязательно) на роутере или в панели хостинга — точные правила соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=valheim). Если используете только кроссплей, проброс портов не нужен.',
                '**Запустите `start_my_server.bat` и дождитесь строки готовности** `Game server connected` внизу консоли. С флагом `-crossplay` в логе также появится код подключения — строка вида `Session "..." with join code ... and IP ... is active`. Если кликнули внутрь консоли и вывод замер (QuickEdit), нажмите `Esc`. Запасная локальная проверка в PowerShell — `verify.ps1` ниже.',
                '**Проверьте UDP снаружи** (только для Steam-бэкенда): сначала запустите сервер, затем проверьте `2456-2457/udp` из другой сети. Онлайн-чекеры UDP часто ошибаются. Если у провайдера серый IP или CGNAT, проброс на роутере не поможет: используйте `-crossplay`, VPN-туннель вроде Radmin VPN или ZeroTier либо VPS.',
                '**Как зайти в игру:** на том же ПК (Steam-бэкенд) — `Join Game` → `Join IP` → `127.0.0.1:2456`. Друзья заходят по вашему внешнему `IP:2456` и паролю — либо с `-crossplay` по коду из лога, публичному `IP:2456` или через список серверов. При включённом кроссплее вход через `127.0.0.1` или LAN-IP не работает.',
                '**Останавливайте сервер правильно:** кликните в консоль и нажмите `Ctrl+C` (официальная инструкция). Не закрывайте окно крестиком — сервер может продолжить работать в фоне. Дождитесь завершения процесса; мир также автосохраняется каждые 30 минут по умолчанию.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/valheim/start_my_server.bat',
                  label: 'start_my_server.bat',
                  note: 'рядом с valheim_server.exe',
                },
              ],
            },
            {
              type: 'code',
              filename: 'start_my_server.bat',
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
              text: 'Оригинальные файлы, которые Steam перезаписывает при обновлении: `start_headless_server.bat` в Windows и `start_server.sh` в Linux (а также поставляемый PDF-мануал). Держите свою пару `start_my_server.bat` / `start_my_server.sh` и редактируйте только её.',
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
                '**Создайте папку сервера** `/opt/valheim-server` и скачайте туда `docker-compose.yml`. Сам сервер Docker скачает при первом запуске (около 1 ГБ, несколько минут), поэтому SteamCMD здесь не нужен.',
                '**Измените три значения в `docker-compose.yml`:** `SERVER_NAME` (`SrvCraft Valheim`), `WORLD_NAME` (`Midgard`) и `SERVER_PASS` (`change-me`). Поменяйте имя и пароль на свои. Пароль должен быть не короче **5 символов** и не входить в имя сервера. Кавычки оставляйте.',
                '**Выберите режим сети:** оставьте `CROSSPLAY: "false"` для Steam и прямого IP (откройте и пробросьте UDP `2456–2457`). Поставьте `CROSSPLAY: "true"`, если нужны консольные игроки или код подключения — кроссплей идёт через relay PlayFab и не требует проброса портов. `SERVER_PUBLIC: "true"` не трогайте и не добавляйте `-public 1` в `SERVER_ARGS` (настройка продублируется).',
                '**Откройте UDP 2456–2457** командой `sudo ufw allow 2456:2457/udp` и в файрволе хостинг-провайдера (нужно только для Steam-бэкенда; `2458` необязательно).',
                '**Запустите контейнер:** `docker compose up -d` в папке `/opt/valheim-server`. Образ по умолчанию проверяет обновления каждые 15 минут и делает бэкап мира каждый час.',
                '**Проверьте сервер:** выполните `docker compose logs -f valheim` и дождитесь `Game server connected`. При кроссплее скопируйте код подключения из строки `Session "..." with join code ...`. Запасная локальная проверка — `sudo ss -lunp | grep -E "2456|2457"`.',
                '**Бэкапы и сохранения:** образ хранит миры и списки в `./config` (`./config/worlds_local`, `./config/backups`), а файлы сервера — в `./data`; оба тома уже смонтированы в файле, чтобы миры переживали обновления образа. `adminlist.txt`, `bannedlist.txt` и `permittedlist.txt` лежат в `./config`.',
                '**Как зайти:** Steam-бэкенд — `IP:2456` (или `127.0.0.1:2456`, если игра запущена на том же хосте с Docker) и пароль. Кроссплей — код из лога, публичный `IP:2456` или список серверов; `127.0.0.1` и LAN-IP при кроссплее не работают.',
                '**Останавливайте сервер правильно:** выполните `docker compose stop` и подождите — в файле задан `stop_grace_period: 2m`, чтобы сервер успел сохраниться и выйти. Не используйте `docker kill`. Копируйте всю папку `./config/worlds_local` (в Valheim 1.0+ мир — это папка; старые сохранения — пара `.db` + `.fwl`).',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/valheim/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/valheim-server/',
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
              text: 'Имена переменных Docker чувствительны к регистру. `SERVER_PUBLIC` принимает `"true"` / `"false"`; образ сам превращает значение в `-public 1` / `-public 0`.',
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
                '**Установите файлы сервера** в `/opt/valheim` командой SteamCMD для Linux из спойлера выше (App ID `896660`, вход `anonymous`). Также поставьте нужные библиотеки: `sudo apt install -y libatomic1 libpulse-dev libpulse0`.',
                '**Скачайте `start_my_server.sh`** в `/opt/valheim` рядом с `valheim_server.x86_64` и сделайте исполняемым: `chmod +x start_my_server.sh`. Не редактируйте оригинальный `start_server.sh`: Steam сбрасывает его при каждом обновлении. Наш скрипт — отдельная безопасная копия.',
                '**Измените три значения в `start_my_server.sh`**: имя сервера `SrvCraft Valheim`, имя мира `Midgard` и пароль `change-me`. Поменяйте имя и пароль на свои. Пароль должен быть не короче **5 символов** и не входить в имя сервера. Сохраните файл.',
                '**Откройте UDP 2456–2457** командой `sudo ufw allow 2456:2457/udp` (в ufw диапазон пишется через двоеточие) и в файрволе провайдера — это нужно только для Steam-бэкенда; `2458` необязательно. Если используете только кроссплей, проброс портов не нужен.',
                '**Запускайте сервер внутри `tmux` или `screen`**, чтобы он работал после закрытия SSH: `tmux new -s valheim`, затем `cd /opt/valheim` и `./start_my_server.sh`.',
                '**Проверьте сервер:** дождитесь `Game server connected` в консоли. С флагом `-crossplay` в логе также появится код подключения — строка вида `Session "..." with join code ... and IP ... is active`. Запасная локальная проверка — `sudo ss -lunp | grep -E "2456|2457"`.',
                '**Как зайти:** Steam-бэкенд — `IP:2456` (или `127.0.0.1:2456` на том же ПК, где стоит сервер) и пароль. Кроссплей — код из лога, публичный `IP:2456` или список серверов; `127.0.0.1` и LAN-IP при кроссплее не работают.',
                '**Останавливайте сервер правильно:** нажмите `Ctrl+C` в окне tmux (скрипт использует `exec`, поэтому сигнал уходит прямо в `valheim_server.x86_64`) и дождитесь выхода. Не применяйте `kill -9`: резкое убийство процесса может откатить недавний прогресс. Мир автосохраняется каждые 30 минут по умолчанию.',
                '**Бэкапьте мир:** копируйте всю папку `~/.config/unity3d/IronGate/Valheim/worlds_local/`, пока сервер остановлен (в Valheim 1.0+ мир — это папка; старые сохранения — пара `.db` + `.fwl`). В Windows та же папка лежит в `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\worlds_local\\`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/valheim/start_my_server.sh',
                  label: 'start_my_server.sh',
                  note: 'рядом с valheim_server.x86_64',
                },
              ],
            },
            {
              type: 'code',
              filename: 'start_my_server.sh',
              lang: 'bash',
              code: linuxShCode,
            },
            {
              type: 'code',
              filename: 'linux.sh',
              lang: 'bash',
              code: linuxCommandsCode,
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
        '**У сервера и игроков разные версии?** Обновите сервер до того же патча, что у игроков: остановите сервер, повторите команду SteamCMD с `validate` или выполните `docker compose pull && docker compose up -d`; игроки обновляют Valheim в Steam. Версии должны совпадать.',
        '**Где менять имя, пароль, мир, моды и модификаторы?** В Windows и Linux правьте три значения в `start_my_server.bat` / `start_my_server.sh`; туда же в строку запуска добавляйте модификаторы (`-modifier`, `-preset`) или `-crossplay`. В Docker правьте `SERVER_NAME`, `WORLD_NAME`, `SERVER_PASS`, `CROSSPLAY`, а дополнительные флаги кладите в `SERVER_ARGS`. Не добавляйте `-public 1` в `SERVER_ARGS`. Пресеты: `normal`, `casual`, `easy`, `hard`, `hardcore`, `immersive`, `hammer`; у отдельных модификаторов значения `normal` нет (например, `-modifier portals casual`, а сброс — `-preset normal`).',
        '**Как обновить сервер без потери мира?** Сначала остановите сервер и дождитесь выхода. Обновление в Steam или SteamCMD с `validate` перезаписывает оригинальные `start_headless_server.bat` и `start_server.sh` — поэтому ваши настройки живут в `start_my_server.*`. Мир лежит отдельно в `worlds_local/` (в Docker — в `./config`), обновление его не удаляет. На всякий случай сделайте копию `worlds_local/` до обновления.',
        '**Как сохранить и выключить сервер и что бэкапить?** Нажмите `Ctrl+C` (или `docker compose stop`) и дождитесь завершения процесса; не убивайте процесс и не закрывайте окно крестиком (по официальной инструкции сервер может остаться в фоне, а резкое завершение откатывает прогресс). Автосохранение идёт каждые 30 минут (`-saveinterval 1800`). Бэкапьте всю папку `worlds_local/` (Windows: `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\worlds_local`, Linux: `~/.config/unity3d/IronGate/Valheim/worlds_local`, Docker: `./config/worlds_local` и `./config/backups`). В Valheim 1.0+ мир — это папка, в старых версиях — пара `.db` + `.fwl`; копируйте папку или пару целиком. Папка `worlds/` относится к облачным сохранениям клиента Steam, а не к выделенному серверу.',
        '**Сервер не виден в списке?** Проверьте, что стоит `-public 1` (или `SERVER_PUBLIC: "true"`), версии игры совпадают, а UDP `2456–2457` открыты; в списке Community сервер Steam-бэкенда может появиться не сразу, а прямой вход `Join IP` → `IP:2456` работает и без списка.',
        '**Частые ошибки новичков:** пароль короче 5 символов или входит в имя сервера (сервер не стартует или отклоняет вход); проброшен TCP вместо UDP или не тот диапазон (нужны UDP 2456–2457, `2458` необязательно); серый IP / CGNAT (проброс не работает — включите `-crossplay` с кодом подключения или используйте VPN вроде Radmin VPN / ZeroTier либо VPS); отредактирован оригинальный `start_headless_server.bat` / `start_server.sh` (сбрасывается при обновлении); при `-crossplay` пробуют зайти через `127.0.0.1` или LAN-IP (так нельзя — только код, публичный IP или список серверов).',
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
        'Подробная настройка Windows, Docker и Linux с модификаторами: [гайд по запуску сервера Valheim](/ru/valheim/guides/valheim-linux-docker-modifiers/).',
        'Админ-списки, автобэкапы и разбор кроссплея: [администрирование сервера Valheim](/ru/valheim/guides/valheim-backups-admin-crossplay/).',
        'BepInEx, Thunderstore и синхронизация конфигов: [моддинг сервера Valheim](/ru/valheim/guides/valheim-bepinex-valheim-plus-modding/).',
        'Инструменты: [генератор скрипта запуска](/ru/valheim/start-generator/), [генератор Docker Compose](/ru/valheim/docker-compose/), [генератор модификаторов мира](/ru/valheim/world-modifiers/), [калькулятор RAM и сети](/ru/valheim/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=valheim).',
      ],
    },
  ],
};

export default content;
