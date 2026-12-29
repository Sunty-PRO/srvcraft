import type { GuideContent } from '../guides';

const hostSettingsCode = [
  '{',
  '  "Name": "SrvCraft V Rising",',
  '  "Description": "Beginner friendly V Rising server",',
  '  "Port": 9876,',
  '  "QueryPort": 9877,',
  '  "Address": "",',
  '  "HideIPAddress": false,',
  '  "MaxConnectedUsers": 10,',
  '  "MaxConnectedAdmins": 4,',
  '  "ServerFps": 30,',
  '  "LowerFPSWhenEmpty": true,',
  '  "LowerFPSWhenEmptyValue": 10,',
  '  "Password": "change-me",',
  '  "Secure": true,',
  '  "ListOnSteam": true,',
  '  "ListOnEOS": true,',
  '  "GameSettingsPreset": "",',
  '  "GameDifficultyPreset": "",',
  '  "SaveName": "world1",',
  '  "AutoSaveCount": 20,',
  '  "AutoSaveInterval": 120,',
  '  "AutoSaveSmartKeep": "",',
  '  "LanMode": false,',
  '  "ResetDaysInterval": 0,',
  '  "DayOfReset": "Any",',
  '  "SafeReconnectTime": 300,',
  '  "SafeReconnectSlots": 10,',
  '  "Rcon": {',
  '    "Enabled": false,',
  '    "Port": 25575,',
  '    "Password": "change-me-rcon",',
  '    "BindAddress": "127.0.0.1"',
  '  }',
  '}',
].join('\n');

const gameSettingsCode = [
  '{',
  '  "GameDifficulty": 1,',
  '  "GameModeType": 0,',
  '  "CastleDamageMode": 0,',
  '  "SiegeWeaponHealth": 4,',
  '  "PlayerDamageMode": 0,',
  '  "CastleHeartDamageMode": 1,',
  '  "PvPProtectionMode": 3,',
  '  "ClanSize": 4,',
  '  "TeleportBoundItems": true,',
  '  "BatBoundItems": false,',
  '  "BloodBoundEquipment": true,',
  '  "InventoryStacksModifier": 1.0,',
  '  "DropTableModifier_General": 1.0,',
  '  "DropTableModifier_Missions": 1.0,',
  '  "MaterialYieldModifier_Global": 1.0,',
  '  "CraftRateModifier": 1.0,',
  '  "RefinementRateModifier": 1.0,',
  '  "BloodDrainModifier": 1.0,',
  '  "DurabilityDrainModifier": 1.0,',
  '  "CastleDecayRateModifier": 1.0,',
  '  "CastleBloodEssenceDrainModifier": 1.0,',
  '  "GameTimeModifiers": {',
  '    "DayDurationInSeconds": 1080',
  '  }',
  '}',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title V Rising Dedicated Server',
  'cd /d "%~dp0"',
  '',
  'if not exist "%~dp0VRisingServer.exe" (',
  '  echo VRisingServer.exe was not found in %~dp0',
  '  echo Install V Rising Dedicated Server with SteamCMD app 1829350 into this folder first.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'rem ServerHostSettings.json and ServerGameSettings.json in save-data\\Settings are authoritative.',
  'rem Do not add CLI port or player-cap overrides unless you intend them to take priority over JSON.',
  '',
  'if not exist "%~dp0save-data\\Settings" mkdir "%~dp0save-data\\Settings"',
  'if not exist "%~dp0save-data\\Saves" mkdir "%~dp0save-data\\Saves"',
  '',
  'set SteamAppId=1604030',
  'echo Starting V Rising Dedicated Server...',
  'echo Server name, ports, player cap and gameplay are read from save-data\\Settings JSON files.',
  'if not exist "%~dp0save-data\\Settings\\ServerHostSettings.json" echo WARNING: save-data\\Settings\\ServerHostSettings.json is missing; copy both JSON files there first.',
  'if not exist "%~dp0save-data\\Settings\\ServerGameSettings.json" echo WARNING: save-data\\Settings\\ServerGameSettings.json is missing; copy both JSON files there first.',
  'echo Wait for: [Server] Startup Completed - Disabling Scene Loading Systems',
  'echo The server autosaves every 120 seconds. Wait for a save before closing this window.',
  '"%~dp0VRisingServer.exe" -persistentDataPath "%~dp0save-data"',
  'echo Server stopped with exit code %ERRORLEVEL%.',
  'pause',
  'endlocal',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  vrising:',
  '    image: trueosiris/vrising:latest',
  '    container_name: vrising',
  '    restart: unless-stopped',
  '    stop_grace_period: 120s',
  '    entrypoint: ["/bin/bash", "-c", "sed -i \'s/\\\\r//g\' /start.sh && exec /bin/bash /start.sh"]',
  '    # The image runs SteamCMD update on every container start; the image pull policy stays at its default.',
  '    ports:',
  '      - "9876:9876/udp"',
  '      - "9877:9877/udp"',
  '    environment:',
  '      # The image always passes -serverName (default "trueosiris-V" if SERVERNAME is unset), so',
  '      # SERVERNAME overrides Name in ServerHostSettings.json; keep it in sync with the JSON.',
  '      # All other settings come from ./persistentdata/Settings JSON files.',
  '      # Do not set optional port, world-name or per-setting env overrides: they take priority over JSON.',
  '      TZ: "UTC"',
  '      SERVERNAME: "SrvCraft V Rising"',
  '      WINEDEBUG: "fixme-all"',
  '    volumes:',
  '      - ./server:/mnt/vrising/server',
  '      - ./persistentdata:/mnt/vrising/persistentdata',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "V Rising Game and Query UDP 9876-9877" -Direction Inbound -Protocol UDP -LocalPort 9876-9877 -Action Allow',
  '# Keep TCP 25575 (RCON) closed to the internet.',
].join('\n');

const windowsVerifyCode = [
  'Get-Process VRisingServer -ErrorAction SilentlyContinue | Select-Object Id, ProcessName',
  'Get-NetUDPEndpoint -LocalPort 9876,9877 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort',
].join('\n');

const dockerCommandsCode = [
  'mkdir -p /opt/vrising/server /opt/vrising/persistentdata/Settings',
  'cd /opt/vrising',
  "sudo ufw allow 9876:9877/udp comment 'V Rising game and query'",
  'sudo ufw status',
  'docker compose up -d',
  'docker compose logs -f vrising',
  "sudo ss -lunp | grep -E '9876|9877'",
].join('\n');

const steamcmdWindowsCode = [
  'C:\\steamcmd\\steamcmd.exe +force_install_dir C:\\Servers\\VRising +login anonymous +app_update 1829350 validate +quit',
].join('\n');

const steamcmdLinuxCode = [
  './steamcmd.sh +@sSteamCmdForcePlatformType windows +force_install_dir /opt/vrising/server +login anonymous +app_update 1829350 validate +quit',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play V Rising with friends without reading a long manual? Pick Windows or Docker below, download the ready files and follow the short steps. V Rising 1.1 has no native Linux server build: on Linux the Windows server runs through the community `trueosiris/vrising` Docker image with Wine. The server and every player must run the same updated game version — after each patch, update the server before friends join.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        '**V Rising Dedicated Server** from Steam Library → Tools or with SteamCMD (App ID `1829350`, `+login anonymous` — the server is free and needs no Steam account). Players still need their own PC copy of V Rising.',
        '**4–8 GB RAM** and about **10 GB free disk** for a small group of up to 10 players. Stunlock does not publish official server RAM or disk numbers; this is a practical baseline, and the world grows with every castle and explored region.',
        '**Ports:** UDP `9876` for the game and UDP `9877` for the server list open to players. TCP `25575` is RCON: keep it closed to the internet and reach it only locally or through an SSH tunnel.',
        'A router or hosting firewall where you can forward UDP `9876–9877` to the server when friends connect from outside.',
      ],
    },
    {
      type: 'details',
      summary: 'How to install the V Rising Dedicated Server with SteamCMD (App ID 1829350)',
      blocks: [
        {
          type: 'paragraph',
          text: 'The V Rising Dedicated Server is a free Steam tool: App ID `1829350`, installed with `+login anonymous` — the server machine does not need a Steam account. The server runs with the client App ID `1604030` from `steam_appid.txt`, and Stunlock currently ships only a Windows build, from the `default` branch. SteamCMD may update itself on the first launch — let it finish. Official references: [Stunlock Studios — 1.1.x PC instructions](https://github.com/StunlockStudios/vrising-dedicated-server-instructions/blob/master/1.1.x-pc/INSTRUCTIONS.md) and [Valve’s SteamCMD guide](https://developer.valvesoftware.com/wiki/SteamCMD).',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux (Windows server files for Docker)',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'On Linux the flag `+@sSteamCmdForcePlatformType windows` is required because only Windows server files exist — the official Docker image runs exactly this command on every start. You do not need to run SteamCMD manually for Docker: Compose does it for you.',
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Quick start: Windows or Docker',
    },
    {
      type: 'paragraph',
      text: 'Choose your setup tab. Both panels stay on the page, so you can switch tabs or use Ctrl+F. Ready files are attached to each step and shown in full in the code blocks below. Editing `VRisingServer_Data/StreamingAssets/Settings/` is a trap: those are default templates that Steam updates overwrite. Your real settings live in `save-data/Settings/` on Windows and in `persistentdata/Settings/` in Docker.',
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
                '**Install the server into `C:\\Servers\\VRising`** with SteamCMD (App ID `1829350`) or from Steam Library → Tools → V Rising Dedicated Server. The folder must contain `VRisingServer.exe`.',
                '**Create `C:\\Servers\\VRising\\save-data\\Settings`** — the `.bat` also creates it on first start.',
                '**Download `ServerHostSettings.json` and `ServerGameSettings.json`** into `C:\\Servers\\VRising\\save-data\\Settings\\`, not into `VRisingServer_Data\\StreamingAssets\\Settings\\`. Open `ServerHostSettings.json` and change the server name, `Password` (`change-me` is a placeholder — replace it!), `MaxConnectedUsers`, and `Port`/`QueryPort` only if you need other ports. Keep `GameSettingsPreset` empty so `ServerGameSettings.json` applies. Strict JSON only: no comments, no trailing commas, double quotes only; if you delete the last line of a block, remove the comma at the end of the previous line too.',
                '**Download `start_vrising.bat`** into `C:\\Servers\\VRising\\` next to `VRisingServer.exe`. It starts the server with `-persistentDataPath "%~dp0save-data"`, so settings and saves stay inside the server folder.',
                '**Create a shortcut to `start_vrising.bat`** and put it somewhere convenient. Do not move the `.bat` itself out of the server folder.',
                '**Open UDP 9876–9877** once in PowerShell as Administrator (command below). Keep TCP `25575` (RCON) closed to the internet: it is disabled in the sample config and bound to `127.0.0.1` when enabled.',
                '**Run `start_vrising.bat` and wait for the readiness line** `[Server] Startup Completed - Disabling Scene Loading Systems` in the console. The first start can take a few minutes. If you cannot see the line, run the fallback check below: it must show `VRisingServer` and UDP listeners on ports `9876` and `9877`.',
                '**Check UDP 9876–9877 from outside.** Forward UDP `9876` and `9877` on your router to the PC’s local IP and allow them in Windows Firewall. Start the server before testing: online UDP checkers often report false results while the server is stopped. If your ISP gives you a gray IP or CGNAT, router forwarding will not work — use a VPN mesh such as Radmin VPN or ZeroTier, or host on a VPS.',
                '**Join the game.** In V Rising open Play → Online Play → Show all Servers. On the same PC use Direct Connect to `127.0.0.1:9876` (the server and game can share one PC, but RAM is used twice); friends use Direct Connect to `YOUR_EXTERNAL_IP:9876` and the password, or search for your server name in the list.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/v-rising/ServerHostSettings.json',
                  label: 'ServerHostSettings.json',
                  note: 'save-data\\Settings\\',
                },
                {
                  href: '/downloads/v-rising/ServerGameSettings.json',
                  label: 'ServerGameSettings.json',
                  note: 'save-data\\Settings\\',
                },
                {
                  href: '/downloads/v-rising/start_vrising.bat',
                  label: 'start_vrising.bat',
                  note: 'next to VRisingServer.exe',
                },
              ],
            },
            {
              type: 'code',
              filename: 'ServerHostSettings.json',
              lang: 'json',
              code: hostSettingsCode,
            },
            {
              type: 'code',
              filename: 'ServerGameSettings.json',
              lang: 'json',
              code: gameSettingsCode,
            },
            {
              type: 'code',
              filename: 'start_vrising.bat',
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
              title: 'Settings priority',
              text: 'Command-line flags override `ServerHostSettings.json`, which overrides the templates in `VRisingServer_Data\\StreamingAssets\\Settings`. `start_vrising.bat` passes only `-persistentDataPath`, so everything you edit in `save-data\\Settings` takes effect. Stop the server before editing the files, and restart it after changes. Day length is `GameTimeModifiers.DayDurationInSeconds` inside `ServerGameSettings.json`.',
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
                '**Install Docker Engine with the Compose plugin** on a Linux VPS (Ubuntu 22.04/24.04). There is no native Linux server binary: the `trueosiris/vrising` image runs the official Windows server under Wine and updates it with SteamCMD.',
                '**Create the folders:** `mkdir -p /opt/vrising/server /opt/vrising/persistentdata/Settings`.',
                '**Download `ServerHostSettings.json` and `ServerGameSettings.json`** into `/opt/vrising/persistentdata/Settings/`. Never edit `/opt/vrising/server/` by hand: Steam updates overwrite it, and if `persistentdata/Settings` is empty the image copies the default files there on first start. Change the server name, `Password` (`change-me` is a placeholder — replace it!), `MaxConnectedUsers` and ports if needed. Strict JSON only: no comments, no trailing commas.',
                '**Download `docker-compose.yml`** into `/opt/vrising/`. The verified image `start.sh` starts with JSON from `persistentdata/Settings/` and does not modify those files unless `GAME_SETTINGS_*` or `HOST_SETTINGS_*` variables are set; it only copies default templates there if they are missing. Optional `GAMEPORT`, `QUERYPORT` and `WORLDNAME` are omitted so they cannot override JSON. One exception: `start.sh` always passes `-serverName` and falls back to `trueosiris-V` when `SERVERNAME` is unset, so the Compose file sets `SERVERNAME` (keep it equal to `Name` in `ServerHostSettings.json`). If you change `Port` or `QueryPort` in the JSON, change the left side of the published ports in Compose to the same numbers. `stop_grace_period: 120s` gives the server time for a clean shutdown, and `pull_policy: always` is not set.',
                '**Open UDP 9876–9877** with `ufw` and in your hosting provider’s firewall panel. Do not publish TCP `25575` (RCON) publicly; if you enable RCON, publish it only as `127.0.0.1:25575:25575/tcp` and connect through an SSH tunnel.',
                '**Start the container:** `cd /opt/vrising && docker compose up -d`. On first start the image pulls and downloads the server files — this can take up to 10 minutes.',
                '**Watch the logs and wait for the readiness line:** `docker compose logs -f vrising` must show `[Server] Startup Completed - Disabling Scene Loading Systems`. Wine warnings such as `fixme:winsock` at the top of the log are normal — the image README says to ignore them. Fallback check: `sudo ss -lunp | grep -E \'9876|9877\'`.',
                '**Check UDP 9876–9877 from outside** and open them in the provider firewall as well as in `ufw`. Online UDP checkers are unreliable for game servers. With a gray IP or CGNAT, use a VPN tunnel or a VPS with a public IPv4 address.',
                '**Join the game.** Friends use Direct Connect to `YOUR_SERVER_IP:9876` and the password, or find the server by name in the in-game list. The image README warns that with a password, joining through Steam may not work — use the in-game server list or Direct Connect instead.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/v-rising/ServerHostSettings.json',
                  label: 'ServerHostSettings.json',
                  note: 'persistentdata/Settings/',
                },
                {
                  href: '/downloads/v-rising/ServerGameSettings.json',
                  label: 'ServerGameSettings.json',
                  note: 'persistentdata/Settings/',
                },
                {
                  href: '/downloads/v-rising/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/vrising/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'ServerHostSettings.json',
              lang: 'json',
              code: hostSettingsCode,
            },
            {
              type: 'code',
              filename: 'ServerGameSettings.json',
              lang: 'json',
              code: gameSettingsCode,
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
              title: 'Stop with docker compose stop, not kill',
              text: 'The image handles SIGTERM and shuts `VRisingServer.exe` down; `stop_grace_period: 120s` gives it time. Avoid `docker compose kill`. The server autosaves every 120 seconds, so wait for a save before stopping. Back up the whole `/opt/vrising/persistentdata` folder — it contains `Settings`, `Saves`, logs and `adminlist.txt`.',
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
        '**Server or player sees a version mismatch?** The server and clients must run the same V Rising version. Update the server (SteamCMD `+app_update 1829350 validate +quit` while it is stopped, or `docker compose pull && docker compose up -d`) and let Steam update the game.',
        '**Where to change name, password and slots?** In `save-data\\Settings\\ServerHostSettings.json` on Windows or `persistentdata/Settings/ServerHostSettings.json` in Docker, then restart. In Docker also edit `SERVERNAME` in `docker-compose.yml`, because it overrides `Name`. Gameplay rules (PvP or PvE, raid windows, clan size, rates) live in `ServerGameSettings.json`.',
        '**How to update without losing the world?** Stop the server, update only the server files (`+app_update 1829350 validate +quit` or `docker compose pull && docker compose up -d`), never delete `save-data` or `persistentdata`, start again and wait for `[Server] Startup Completed`.',
        '**How to save and back up safely?** The server autosaves every 120 seconds (`AutoSaveInterval`). Wait for an autosave, then stop cleanly with Ctrl+C in the Windows console or `docker compose stop`. Back up the whole `C:\\Servers\\VRising\\save-data` folder or `/opt/vrising/persistentdata` while the server is stopped: it holds `Settings` and `Saves` (`Saves/v4/<SaveName>`).',
        '**Common beginner mistakes:** editing `VRisingServer_Data/StreamingAssets/Settings/` (updates overwrite it); putting files in the wrong folder or one level too deep; leaving `change-me` as the password; JSON comments, trailing commas or a leftover comma after deleting a line; adding `-gamePort`/`-maxUsers` or `HOST_SETTINGS_*` overrides and forgetting that CLI flags and Docker env beat JSON; opening RCON TCP `25575` to the internet.',
        '**Linux without Docker?** Do not expect a native binary from the Linux SteamCMD build of app `1829350` — only Windows server files exist. Use the Docker tab (Wine) or run the Windows server under Wine yourself.',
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
        'Full Windows, Linux and Docker setup: [V Rising dedicated server setup](/en/v-rising/guides/v-rising-dedicated-server-setup/).',
        'Every key in both JSON files: [ServerGameSettings.json and ServerHostSettings.json explained](/en/v-rising/guides/v-rising-server-settings-explained/).',
        'RAM, CPU and backups: [V Rising RAM, performance and backup guide](/en/v-rising/guides/v-rising-ram-performance-backup/).',
        'Tools: [config generator](/en/v-rising/config-generator/), [start script and Docker generator](/en/v-rising/start-script-generator/), [RAM calculator](/en/v-rising/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=v-rising).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в V Rising с друзьями без чтения длинного мануала? Выберите Windows или Docker ниже, скачайте готовые файлы и пройдите короткие шаги. Нативной сборки сервера для Linux у V Rising 1.1 нет: на Linux официальный сервер для Windows запускают через community-образ `trueosiris/vrising` с Wine. Версия сервера и клиентов должна совпадать — после каждого патча обновляйте сервер до входа друзей.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        '**V Rising Dedicated Server** из библиотеки Steam → «Инструменты» или через SteamCMD (App ID `1829350`, `+login anonymous` — сервер бесплатный, Steam-аккаунт на нём не нужен). Игрокам всё так же нужна своя копия V Rising на PC.',
        '**4–8 ГБ RAM** и около **10 ГБ свободного диска** для небольшой компании до 10 игроков. Официальных цифр по RAM и диску для сервера Stunlock не публикует; это практический запас, а мир растёт с каждым замком и исследованным регионом.',
        '**Порты:** UDP `9876` для игры и UDP `9877` для списка серверов открыты для игроков. TCP `25575` — это RCON: держите его закрытым снаружи и подключайтесь только локально или через SSH-туннель.',
        'Роутер или файрвол хостинга, где можно пробросить UDP `9876–9877` на сервер, если друзья подключаются снаружи.',
      ],
    },
    {
      type: 'details',
      summary: 'Как установить V Rising Dedicated Server через SteamCMD (App ID 1829350)',
      blocks: [
        {
          type: 'paragraph',
          text: 'V Rising Dedicated Server — бесплатный инструмент Steam: App ID `1829350`, установка через `+login anonymous`, Steam-аккаунт на сервере не нужен. Сервер запускается с App ID клиента `1604030` из файла `steam_appid.txt`; сейчас Stunlock выпускает только сборку для Windows из ветки `default`. При первом запуске SteamCMD может обновиться — дайте ему закончить. Официальные источники: [инструкция Stunlock Studios для 1.1.x PC](https://github.com/StunlockStudios/vrising-dedicated-server-instructions/blob/master/1.1.x-pc/INSTRUCTIONS.md) и [гайд Valve по SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD).',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux (файлы Windows-сервера для Docker)',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'На Linux флаг `+@sSteamCmdForcePlatformType windows` обязателен: серверных файлов для Linux не существует, и официальный Docker-образ при каждом старте выполняет именно эту команду. Для Docker вручную запускать SteamCMD не нужно — Compose сделает всё сам.',
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Быстрый старт: Windows или Docker',
    },
    {
      type: 'paragraph',
      text: 'Выберите вкладку. Обе панели остаются на странице, поэтому можно переключаться или искать по тексту через Ctrl+F. Готовые файлы прикреплены к шагам и полностью показаны в блоках кода ниже. Редактировать `VRisingServer_Data/StreamingAssets/Settings/` — ловушка: это шаблоны по умолчанию, которые перезаписывают обновления Steam. Ваши настоящие настройки лежат в `save-data/Settings/` в Windows и в `persistentdata/Settings/` в Docker.',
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
                '**Установите сервер в `C:\\Servers\\VRising`** через SteamCMD (App ID `1829350`) или из библиотеки Steam → «Инструменты» → V Rising Dedicated Server. В папке должен появиться `VRisingServer.exe`.',
                '**Создайте `C:\\Servers\\VRising\\save-data\\Settings`** — `.bat` тоже создаст её при первом запуске.',
                '**Скачайте `ServerHostSettings.json` и `ServerGameSettings.json`** в `C:\\Servers\\VRising\\save-data\\Settings\\`, а не в `VRisingServer_Data\\StreamingAssets\\Settings\\`. Откройте `ServerHostSettings.json` и поменяйте название сервера, `Password` (`change-me` — заглушка, замените её!), `MaxConnectedUsers` и `Port`/`QueryPort`, только если нужны другие порты. Оставьте `GameSettingsPreset` пустым, чтобы применялся `ServerGameSettings.json`. Только строгий JSON: без комментариев, висячих запятых и одинарных кавычек; если удаляете последнюю строку блока, уберите запятую в конце предыдущей строки.',
                '**Скачайте `start_vrising.bat`** в `C:\\Servers\\VRising\\` рядом с `VRisingServer.exe`. Он запускает сервер с `-persistentDataPath "%~dp0save-data"`, поэтому настройки и сохранения остаются внутри папки сервера.',
                '**Создайте ярлык для `start_vrising.bat`** и вынесите его в удобное место. Сам `.bat` из папки сервера не переносите.',
                '**Откройте UDP 9876–9877** один раз в PowerShell от имени администратора (команда ниже). Держите TCP `25575` (RCON) закрытым снаружи: в примере конфига он выключен, а при включении слушает только `127.0.0.1`.',
                '**Запустите `start_vrising.bat` и дождитесь строки готовности** `[Server] Startup Completed - Disabling Scene Loading Systems` в консоли. Первый запуск может занять несколько минут. Если строку не видно, запустите проверку ниже: она должна показать процесс `VRisingServer` и UDP-порты `9876` и `9877`.',
                '**Проверьте UDP 9876–9877 снаружи.** Пробросьте UDP `9876` и `9877` на роутере на локальный IP компьютера и разрешите их в брандмауэре Windows. Сначала запустите сервер: онлайн-чекеры UDP часто дают неверный результат, пока сервер выключен. Если у провайдера серый IP или CGNAT, проброс не поможет — используйте VPN-сеть вроде Radmin VPN или ZeroTier либо VPS.',
                '**Зайдите в игру.** В V Rising откройте «Играть» → «Сетевая игра» → «Показать все серверы». На том же ПК используйте прямое подключение к `127.0.0.1:9876` (сервер и игра могут работать на одном ПК, но RAM расходуется дважды); друзьям дайте прямое подключение к `ВАШ_ВНЕШНИЙ_IP:9876` и пароль либо название сервера для поиска в списке.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/v-rising/ServerHostSettings.json',
                  label: 'ServerHostSettings.json',
                  note: 'save-data\\Settings\\',
                },
                {
                  href: '/downloads/v-rising/ServerGameSettings.json',
                  label: 'ServerGameSettings.json',
                  note: 'save-data\\Settings\\',
                },
                {
                  href: '/downloads/v-rising/start_vrising.bat',
                  label: 'start_vrising.bat',
                  note: 'рядом с VRisingServer.exe',
                },
              ],
            },
            {
              type: 'code',
              filename: 'ServerHostSettings.json',
              lang: 'json',
              code: hostSettingsCode,
            },
            {
              type: 'code',
              filename: 'ServerGameSettings.json',
              lang: 'json',
              code: gameSettingsCode,
            },
            {
              type: 'code',
              filename: 'start_vrising.bat',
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
              title: 'Приоритет настроек',
              text: 'Параметры командной строки перекрывают `ServerHostSettings.json`, а он перекрывает шаблоны в `VRisingServer_Data\\StreamingAssets\\Settings`. `start_vrising.bat` передаёт только `-persistentDataPath`, поэтому всё, что вы меняете в `save-data\\Settings`, применяется. Останавливайте сервер перед правкой файлов и перезапускайте его после изменений. Длина дня задаётся в `GameTimeModifiers.DayDurationInSeconds` внутри `ServerGameSettings.json`.',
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
                '**Установите Docker Engine с плагином Compose** на Linux VPS (Ubuntu 22.04/24.04). Нативного бинарника для Linux нет: образ `trueosiris/vrising` запускает официальный Windows-сервер через Wine и обновляет его через SteamCMD.',
                '**Создайте папки:** `mkdir -p /opt/vrising/server /opt/vrising/persistentdata/Settings`.',
                '**Скачайте `ServerHostSettings.json` и `ServerGameSettings.json`** в `/opt/vrising/persistentdata/Settings/`. Не правьте вручную `/opt/vrising/server/`: обновления Steam его перезаписывают, а если `persistentdata/Settings` пуста, образ сам скопирует туда дефолтные файлы при первом старте. Поменяйте название сервера, `Password` (`change-me` — заглушка, замените её!), `MaxConnectedUsers` и при необходимости порты. Только строгий JSON: без комментариев и висячих запятых.',
                '**Скачайте `docker-compose.yml`** в `/opt/vrising/`. Проверенный `start.sh` образа стартует с JSON из `persistentdata/Settings/` и не меняет эти файлы, если не заданы переменные `GAME_SETTINGS_*` или `HOST_SETTINGS_*`; он лишь копирует туда шаблоны по умолчанию, если их нет. Необязательные `GAMEPORT`, `QUERYPORT` и `WORLDNAME` не заданы, чтобы не перекрывать JSON. Одно исключение: `start.sh` всегда передаёт `-serverName` и подставляет `trueosiris-V`, если `SERVERNAME` не задан, поэтому в Compose-файле `SERVERNAME` указан (держите его равным `Name` из `ServerHostSettings.json`). Если меняете `Port` или `QueryPort` в JSON, поменяйте и левую часть проброса портов в Compose на те же числа. `stop_grace_period: 120s` даёт серверу время корректно завершиться, а `pull_policy: always` не задаётся.',
                '**Откройте UDP 9876–9877** через `ufw` и в файрволе хостинг-провайдера. Не публикуйте TCP `25575` (RCON) наружу; если включите RCON, пробросьте его только как `127.0.0.1:25575:25575/tcp` и подключайтесь через SSH-туннель.',
                '**Запустите контейнер:** `cd /opt/vrising && docker compose up -d`. При первом старте образ скачивается и устанавливает файлы сервера — это может занять до 10 минут.',
                '**Смотрите логи и ждите строку готовности:** `docker compose logs -f vrising` должен показать `[Server] Startup Completed - Disabling Scene Loading Systems`. Предупреждения Wine вроде `fixme:winsock` в начале логов — норма: README образа просит их игнорировать. Запасная проверка: `sudo ss -lunp | grep -E \'9876|9877\'`.',
                '**Проверьте UDP 9876–9877 снаружи** и откройте их не только в `ufw`, но и в файрволе провайдера. Онлайн-чекеры UDP для игровых серверов ненадёжны. При сером IP или CGNAT нужен VPN-туннель или VPS с публичным IPv4.',
                '**Зайдите в игру.** Друзья используют прямое подключение к `IP_СЕРВЕРА:9876` и пароль или находят сервер по названию в игровом списке. README образа предупреждает: если на сервере стоит пароль, вход через Steam может не работать — используйте список серверов в игре или прямое подключение.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/v-rising/ServerHostSettings.json',
                  label: 'ServerHostSettings.json',
                  note: 'persistentdata/Settings/',
                },
                {
                  href: '/downloads/v-rising/ServerGameSettings.json',
                  label: 'ServerGameSettings.json',
                  note: 'persistentdata/Settings/',
                },
                {
                  href: '/downloads/v-rising/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/vrising/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'ServerHostSettings.json',
              lang: 'json',
              code: hostSettingsCode,
            },
            {
              type: 'code',
              filename: 'ServerGameSettings.json',
              lang: 'json',
              code: gameSettingsCode,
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
              title: 'Останавливайте через docker compose stop, а не kill',
              text: 'Образ обрабатывает SIGTERM и аккуратно завершает `VRisingServer.exe`, а `stop_grace_period: 120s` даёт на это время. Не используйте `docker compose kill`. Сервер автосохраняется каждые 120 секунд, поэтому дождитесь сохранения перед остановкой. Бэкапьте всю папку `/opt/vrising/persistentdata` — в ней `Settings`, `Saves`, логи и `adminlist.txt`.',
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
        '**Сервер и игрок на разных версиях?** Версии сервера и клиентов V Rising должны совпадать. Обновите сервер (SteamCMD `+app_update 1829350 validate +quit` на остановленном сервере или `docker compose pull && docker compose up -d`), а Steam пусть обновит игру.',
        '**Где поменять название, пароль и слоты?** В `save-data\\Settings\\ServerHostSettings.json` в Windows или `persistentdata/Settings/ServerHostSettings.json` в Docker, затем перезапустите сервер. В Docker поменяйте ещё `SERVERNAME` в `docker-compose.yml` — он перекрывает `Name`. Правила игры (PvP или PvE, окна рейдов, размер клана, множители) лежат в `ServerGameSettings.json`.',
        '**Как обновить сервер без потери мира?** Остановите сервер, обновите только файлы сервера (`+app_update 1829350 validate +quit` или `docker compose pull && docker compose up -d`), не удаляйте `save-data` или `persistentdata`, запустите снова и дождитесь `[Server] Startup Completed`.',
        '**Как безопасно сохраниться и сделать бэкап?** Сервер автосохраняется каждые 120 секунд (`AutoSaveInterval`). Дождитесь автосохранения и остановите сервер штатно: Ctrl+C в консоли Windows или `docker compose stop`. Бэкапьте всю папку `C:\\Servers\\VRising\\save-data` или `/opt/vrising/persistentdata` на остановленном сервере: там `Settings` и `Saves` (`Saves/v4/<SaveName>`).',
        '**Частые ошибки новичков:** правка `VRisingServer_Data/StreamingAssets/Settings/` (её перезаписывают обновления); файлы не в той папке или на уровень глубже; пароль остался `change-me`; комментарии, висячие запятые или лишняя запятая после удаления строки в JSON; забытые переопределения `-gamePort`/`-maxUsers` или `HOST_SETTINGS_*`, которые перекрывают JSON; открытый в интернет RCON TCP `25575`.',
        '**Linux без Docker?** Не ждите нативного бинарника из Linux-сборки SteamCMD для app `1829350` — серверных файлов для Linux не существует. Используйте вкладку Docker (Wine) или запустите Windows-сервер под Wine самостоятельно.',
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
        'Полная настройка на Windows, Linux и в Docker: [гайд по запуску сервера V Rising](/ru/v-rising/guides/v-rising-dedicated-server-setup/).',
        'Все ключи обоих JSON-файлов: [разбор ServerGameSettings.json и ServerHostSettings.json](/ru/v-rising/guides/v-rising-server-settings-explained/).',
        'RAM, CPU и бэкапы: [гайд по RAM, производительности и бэкапам V Rising](/ru/v-rising/guides/v-rising-ram-performance-backup/).',
        'Инструменты: [генератор конфигов](/ru/v-rising/config-generator/), [генератор скриптов запуска и Docker](/ru/v-rising/start-script-generator/), [калькулятор RAM](/ru/v-rising/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=v-rising).',
      ],
    },
  ],
};

export default content;
