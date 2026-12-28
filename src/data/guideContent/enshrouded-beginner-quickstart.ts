import type { GuideContent } from '../guides';

const configJson = [
  '{',
  '  "name": "SrvCraft Enshrouded",',
  '  "saveDirectory": "./savegame",',
  '  "logDirectory": "./logs",',
  '  "ip": "0.0.0.0",',
  '  "queryPort": 15637,',
  '  "slotCount": 16,',
  '  "tags": [],',
  '  "voiceChatMode": "Proximity",',
  '  "enableVoiceChat": false,',
  '  "enableTextChat": false,',
  '  "gameSettingsPreset": "Default",',
  '  "gameSettings": {',
  '    "playerHealthFactor": 1,',
  '    "playerManaFactor": 1,',
  '    "playerStaminaFactor": 1,',
  '    "playerBodyHeatFactor": 1,',
  '    "playerDivingTimeFactor": 1,',
  '    "enableDurability": true,',
  '    "enableStarvingDebuff": false,',
  '    "foodBuffDurationFactor": 1,',
  '    "fromHungerToStarving": 600000000000,',
  '    "shroudTimeFactor": 1,',
  '    "tombstoneMode": "AddBackpackMaterials",',
  '    "enableGliderTurbulences": true,',
  '    "weatherFrequency": "Normal",',
  '    "miningDamageFactor": 1,',
  '    "plantGrowthSpeedFactor": 1,',
  '    "resourceDropStackAmountFactor": 1,',
  '    "factoryProductionSpeedFactor": 1,',
  '    "perkUpgradeRecyclingFactor": 0.5,',
  '    "perkCostFactor": 1,',
  '    "experienceCombatFactor": 1,',
  '    "experienceMiningFactor": 1,',
  '    "experienceExplorationQuestsFactor": 1,',
  '    "randomSpawnerAmount": "Automatic",',
  '    "aggroPoolAmount": "Normal",',
  '    "enemyDamageFactor": 1,',
  '    "enemyHealthFactor": 1,',
  '    "enemyStaminaFactor": 1,',
  '    "enemyPerceptionRangeFactor": 1,',
  '    "bossDamageFactor": 1,',
  '    "bossHealthFactor": 1,',
  '    "threatBonus": 1,',
  '    "pacifyAllEnemies": false,',
  '    "tamingStartleRepercussion": "LoseSomeProgress",',
  '    "dayTimeDuration": 1800000000000,',
  '    "nightTimeDuration": 720000000000,',
  '    "curseModifier": "Normal",',
  '    "flameLevelFogRemoval": 11',
  '  },',
  '  "userGroups": [',
  '    {',
  '      "name": "Admin",',
  '      "password": "change-me-admin",',
  '      "canKickBan": true,',
  '      "canAccessInventories": true,',
  '      "canEditWorld": true,',
  '      "canEditBase": true,',
  '      "canExtendBase": true,',
  '      "reservedSlots": 0',
  '    },',
  '    {',
  '      "name": "Friend",',
  '      "password": "change-me-friend",',
  '      "canKickBan": false,',
  '      "canAccessInventories": true,',
  '      "canEditWorld": true,',
  '      "canEditBase": true,',
  '      "canExtendBase": false,',
  '      "reservedSlots": 0',
  '    },',
  '    {',
  '      "name": "Guest",',
  '      "password": "change-me-guest",',
  '      "canKickBan": false,',
  '      "canAccessInventories": false,',
  '      "canEditWorld": true,',
  '      "canEditBase": false,',
  '      "canExtendBase": false,',
  '      "reservedSlots": 0',
  '    },',
  '    {',
  '      "name": "Visitor",',
  '      "password": "change-me-visitor",',
  '      "canKickBan": false,',
  '      "canAccessInventories": false,',
  '      "canEditWorld": false,',
  '      "canEditBase": false,',
  '      "canExtendBase": false,',
  '      "reservedSlots": 0',
  '    }',
  '  ],',
  '  "bannedAccounts": []',
  '}',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title Enshrouded Dedicated Server',
  'cd /d "%~dp0"',
  '',
  'if not exist "%~dp0enshrouded_server.exe" (',
  '  echo enshrouded_server.exe not found in "%~dp0".',
  '  echo Install Enshrouded Dedicated Server, Steam app 2278520, into this folder first.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'if not exist "%~dp0enshrouded_server.json" (',
  '  echo enshrouded_server.json not found in "%~dp0".',
  '  echo Download enshrouded_server.json and put it next to enshrouded_server.exe.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'echo Starting Enshrouded dedicated server from "%~dp0"...',
  'echo Wait for: [Session] \'HostOnline\' (up)!',
  'enshrouded_server.exe',
  'set "EXIT_CODE=%errorlevel%"',
  'echo.',
  'echo Server stopped. Exit code: %EXIT_CODE%',
  'pause',
  'endlocal',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  enshrouded:',
  '    image: mornedhels/enshrouded-server:latest',
  '    container_name: enshrouded',
  '    hostname: enshrouded',
  '    restart: unless-stopped',
  '    stop_grace_period: 90s',
  '    ports:',
  '      - "15637:15637/udp"',
  '    environment:',
  '      - "SERVER_QUERYPORT=15637"',
  '      - "PUID=4711"',
  '      - "PGID=4711"',
  '      - "UPDATE_CRON=*/30 * * * *"',
  '      - "UPDATE_CHECK_PLAYERS=true"',
  '      - "BACKUP_CRON=0 4 * * *"',
  '    volumes:',
  '      - ./game:/opt/enshrouded',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Enshrouded UDP 15637" -Direction Inbound -Protocol UDP -LocalPort 15637 -Action Allow',
].join('\n');

const windowsVerifyCode = [
  'Get-NetUDPEndpoint -LocalPort 15637',
  'Select-String -Path "C:\\Servers\\Enshrouded\\logs\\enshrouded_server.log" -Pattern "HostOnline|Host_Online" -ErrorAction SilentlyContinue',
].join('\n');

const steamcmdWindowsCode = [
  'mkdir C:\\Servers\\Enshrouded',
  'steamcmd +force_install_dir C:\\Servers\\Enshrouded +login anonymous +app_update 2278520 validate +quit',
].join('\n');

const steamcmdLinuxCode = [
  'steamcmd +@sSteamCmdForcePlatformType windows +force_install_dir /opt/enshrouded/game/server +login anonymous +app_update 2278520 validate +quit',
].join('\n');

const dockerCommandsCode = [
  'sudo chown -R 4711:4711 /opt/enshrouded/game',
  'sudo ufw allow 15637/udp',
  'cd /opt/enshrouded',
  'docker compose up -d',
  'docker compose logs -f enshrouded',
  'sudo ss -lunp | grep 15637',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play Enshrouded with friends without reading a long manual? Pick Windows or Docker below, download the ready files and follow the short steps. The dedicated server is free (Steam app `2278520`), officially runs only on Windows — on Linux it runs through Wine/Proton inside Docker — and the server and every player must have the same game version.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        'A **Windows PC or Windows VPS** for the Windows tab, or a **Linux server with Docker** for the Docker tab. Keen Games ships only a Windows server binary (`enshrouded_server.exe`) and says Linux support is planned for later; on Linux the server runs through Wine/Proton (the Docker image handles this for you).',
        '**Enshrouded Dedicated Server** from Steam (Library → Tools) or SteamCMD app `2278520` with `anonymous` login — the server is free and separate from the game (app `1203620`).',
        'Official recommended hardware: for 4–6 players **6 CPU cores (12 threads)**, **16 GB RAM**, **30 GB SSD** and about **2 Mbit/s upload per player**; for 16 players **8 cores (16 threads)**, **16 GB RAM**, **30 GB SSD**.',
        'The **same latest Enshrouded version** on the server and on every player’s PC.',
        'UDP port `15637` open on the server and on the router or hosting firewall. It is the only game port in current builds; the old `15636` game port is no longer used. Steam uses its own ports from [Required Ports for Steam](https://help.steampowered.com/en/faqs/view/2EA8-4D75-DA21-31EB).',
      ],
    },
    {
      type: 'details',
      summary: 'How to download the Enshrouded Dedicated Server with SteamCMD (App ID 2278520)',
      blocks: [
        {
          type: 'paragraph',
          text: 'The dedicated server is a free Steam tool: App ID `2278520` (the game itself is `1203620`). SteamCMD downloads it with `+login anonymous`, so no Steam account is needed. See the official [SteamCMD guide](https://developer.valvesoftware.com/wiki/SteamCMD) if SteamCMD is not installed yet.',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux (Windows build)',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'On Linux, `+@sSteamCmdForcePlatformType windows` is required because app `2278520` only has a Windows depot. The Docker image runs SteamCMD by itself, so you only need this command for a manual install (for example under Wine/Proton). The same command with `validate` updates the server after a patch.',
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
      text: 'Choose your setup tab. Both panels stay on the page, so you can switch tabs or use Ctrl+F. Ready files are attached to the steps and shown in full in the code blocks below.',
    },
    {
      type: 'tabs',
      id: 'os-setup',
      label: 'Server setup',
      tabs: [
        {
          id: 'windows',
          label: 'Windows',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Install the server files into `C:\\Servers\\Enshrouded\\`** with SteamCMD (command in the spoiler above) or from Steam: Library → **Tools** → Enshrouded Dedicated Server. When `enshrouded_server.exe` and its DLLs are directly in that folder, continue.',
                '**Download `enshrouded_server.json`** and put it in `C:\\Servers\\Enshrouded\\` next to `enshrouded_server.exe` (not in a subfolder). Open it in a text editor and change: `name` to your server name; the four `userGroups` passwords (`change-me-admin`, `change-me-friend`, `change-me-guest`, `change-me-visitor` — replace every one, never leave `Admin` on the placeholder); `slotCount` (1–16); and `queryPort` only if you really need another port. Keep strict JSON: no comments, no trailing commas, and when you delete the last line of a block, remove the comma at the end of the previous line. An empty password lets anyone join with that role’s permissions. Chat is off by default — set `enableTextChat` and `enableVoiceChat` to `true` if you want it. If an old config still has `fishingDifficulty`, delete it: since Patch #2 (1.0.2.0) fishing difficulty is a player accessibility setting, not a server setting.',
                '**Download `start_enshrouded.bat`** and put it in `C:\\Servers\\Enshrouded\\`. It starts `enshrouded_server.exe` from its own folder and reads `enshrouded_server.json` from there. Create a shortcut to `start_enshrouded.bat` for convenient launching; do not move the `.bat` file itself.',
                '**Allow UDP 15637**: open PowerShell as Administrator once and run the command below. Also forward UDP `15637` on your router (or open it in your hosting panel) to the local IPv4 address of this PC.',
                '**Run `start_enshrouded.bat` and wait for the ready line.** The server is up when the console (and `logs\\enshrouded_server.log`) shows `[Session] \'HostOnline\' (up)!` and `[Session] finished transition from \'Lobby\' to \'Host_Online\' (current=\'Host_Online\')!`. Do not trust only the top of the window. If the window closes at once or the server stops, read the error line above it and check the JSON syntax. Fallback check in PowerShell: `Get-NetUDPEndpoint -LocalPort 15637` should list port `15637`.',
                '**Check UDP 15637 from the internet** while the server is running. Build the exact firewall and router rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=enshrouded). Online port checkers are often wrong for UDP, and the port stays silent while the server is stopped. If your ISP gives you a gray IP or CGNAT, router port forwarding will not help — use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
                '**Join the game.** On the same PC: Enshrouded → **Join** → turn on **Show dedicated server** in the filter, or add `127.0.0.1:15637` in Steam → **View** → **Game Servers** → **Favorites** → **+**. Friends connect by your external `IP:15637` and enter the `Friend` group password; you use the `Admin` password.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/enshrouded/enshrouded_server.json',
                  label: 'enshrouded_server.json',
                  note: 'C:\\Servers\\Enshrouded\\',
                },
                {
                  href: '/downloads/enshrouded/start_enshrouded.bat',
                  label: 'start_enshrouded.bat',
                  note: 'C:\\Servers\\Enshrouded\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'enshrouded_server.json',
              lang: 'json',
              code: configJson,
            },
            {
              type: 'code',
              filename: 'start_enshrouded.bat',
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
              text: 'On Windows the server keeps its world in `savegame\\`, its config in `enshrouded_server.json` and logs in `logs\\enshrouded_server.log` (older logs move to `logs\\backup\\`), all next to `enshrouded_server.exe`. Stop the server before editing the config.',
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
                '**Prepare a Linux server with Docker Engine and the Docker Compose plugin.** There is no native Linux server binary: the official server is a Windows executable, and the `mornedhels/enshrouded-server` image runs it through Proton, runs SteamCMD updates for you and restarts the server automatically.',
                '**Create the folder `/opt/enshrouded/game/server`** (for example `sudo mkdir -p /opt/enshrouded/game/server`). The image expects the volume at `/opt/enshrouded`, the server files in `/opt/enshrouded/server` and the config at `/opt/enshrouded/server/enshrouded_server.json`, which is `./game/server/enshrouded_server.json` on the host.',
                '**Download `enshrouded_server.json`** into `/opt/enshrouded/game/server/` and edit the same lines as on Windows: `name`, the four `userGroups` passwords, `slotCount` and, only if needed, `queryPort`. Keep strict JSON. The image’s `SERVER_QUERYPORT=15637` in the Compose file overrides `queryPort`; if you change the port, change it in all three places: `queryPort`, `SERVER_QUERYPORT` and both numbers in `"15637:15637/udp"`.',
                '**Download `docker-compose.yml`** into `/opt/enshrouded/`. It runs `mornedhels/enshrouded-server:latest` with `stop_grace_period: 90s`, the single volume `./game:/opt/enshrouded`, UDP `15637`, `PUID`/`PGID` `4711`, `UPDATE_CRON` with `UPDATE_CHECK_PLAYERS=true` and a nightly `BACKUP_CRON`.',
                '**Fix ownership of the game folder:** run `sudo chown -R 4711:4711 /opt/enshrouded/game` — the server inside the container runs as UID/GID `4711`, and wrong ownership is the usual cause of a failed start or update. The first start downloads about 13 GB of server files.',
                '**Open UDP 15637** with `sudo ufw allow 15637/udp` and in your hosting provider’s firewall or security group.',
                '**Start the container:** `cd /opt/enshrouded && docker compose up -d`.',
                '**Verify the server:** watch `docker compose logs -f enshrouded` until the log shows `[Session] \'HostOnline\' (up)!` and `[Session] finished transition from \'Lobby\' to \'Host_Online\' (current=\'Host_Online\')!`. The first boot can take several minutes. Check the UDP socket with `sudo ss -lunp | grep 15637`.',
                '**Join the game:** Enshrouded → **Join** → turn on **Show dedicated server**, or search by IPv4/domain for `IP:15637` (Steam → **View** → **Game Servers** → **Favorites** → **+** also works). Use the `Admin` password on the server owner’s PC and give friends the `Friend` password.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/enshrouded/enshrouded_server.json',
                  label: 'enshrouded_server.json',
                  note: 'game/server/',
                },
                {
                  href: '/downloads/enshrouded/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/enshrouded/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'enshrouded_server.json',
              lang: 'json',
              code: configJson,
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
        '**Version Mismatch or “The build version of this server is older than yours”?** Enshrouded refuses joins when the server and the player run different builds. Update the server after every patch: stop it, run the SteamCMD command again (or let Docker’s `UPDATE_CRON` do it while nobody is online), and wait for `[Session] \'HostOnline\' (up)!` again. Every player must also finish the Steam update.',
        '**Where do I change the server name, password, slots and difficulty?** Only in `enshrouded_server.json`: `name`, `slotCount`, `userGroups` passwords and permissions, `gameSettingsPreset` and `gameSettings` (custom multipliers work only with `"Custom"`). Stop the server before editing; in Docker the file is `./game/server/enshrouded_server.json`. More keys: [enshrouded_server.json and difficulty settings](/en/enshrouded/guides/enshrouded-server-json-difficulty-settings/).',
        '**How to update without losing the world?** Stop the server cleanly, optionally copy `savegame` as a backup, run the same SteamCMD command with `app_update 2278520 validate`, then start again. Updates replace server binaries, not `savegame/` or `enshrouded_server.json`.',
        '**How to save and shut down safely?** Keen’s FAQ says the server writes save files every 5 minutes, and it also saves when it shuts down cleanly. On Windows stop it the normal way (close the console window or press Ctrl+C and let the process exit) — do not kill it in Task Manager; in Docker run `docker compose stop` (not `kill`), which gives it up to 90 seconds (`stop_grace_period: 90s`). Back up the whole `savegame/` folder together with `enshrouded_server.json`: on Windows `C:\\Servers\\Enshrouded\\savegame\\`, in Docker `./game/server/savegame/`.',
        '**Common beginner mistakes:** opening TCP or the old UDP `15636` instead of UDP `15637`; leaving placeholder passwords or reusing one password for every group; a typo, comment or trailing comma in `enshrouded_server.json`; a wrong `saveDirectory`; forgetting `sudo chown -R 4711:4711 /opt/enshrouded/game` in Docker; joining before `[Session] \'HostOnline\' (up)!` appears or on a different game version.',
        '**Server not showing up for friends?** Make sure they tick **Show dedicated server**, the server is running and ready, UDP `15637` is open and forwarded, and `ip` is `"0.0.0.0"`. If needed, add `IP:15637` to Steam favorites. Steam’s own connections use the ports from [Required Ports for Steam](https://help.steampowered.com/en/faqs/view/2EA8-4D75-DA21-31EB); no other game port is needed.',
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
        'Full Windows, Linux via Proton/Wine and Docker setup with updates: [Enshrouded dedicated server setup](/en/enshrouded/guides/enshrouded-dedicated-server-setup/).',
        'Every `enshrouded_server.json` key, difficulty multipliers and user groups: [enshrouded_server.json settings explained](/en/enshrouded/guides/enshrouded-server-json-difficulty-settings/).',
        'RAM, CPU, disk sizing and `savegame` backups: [Enshrouded hardware and backup guide](/en/enshrouded/guides/enshrouded-ram-requirements-backup-guide/).',
        'Tools: [enshrouded_server.json generator](/en/enshrouded/config-generator/), [start script and Docker generator](/en/enshrouded/start-script-generator/), [RAM and CPU calculator](/en/enshrouded/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=enshrouded).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в Enshrouded с друзьями без чтения длинных инструкций? Выберите Windows или Docker ниже, скачайте готовые файлы и пройдите короткие шаги. Выделенный сервер бесплатный (Steam app `2278520`), официально работает только на Windows — на Linux его запускают через Wine/Proton в Docker, — а версия игры у сервера и всех игроков должна совпадать.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        '**ПК или VPS на Windows** для вкладки Windows либо **Linux-сервер с Docker** для вкладки Docker. Keen Games выпускает только Windows-бинарник сервера (`enshrouded_server.exe`) и пишет, что поддержка Linux запланирована на будущее; на Linux сервер работает через Wine/Proton (Docker-образ делает это за вас).',
        '**Enshrouded Dedicated Server** из Steam (Библиотека → Инструменты) или через SteamCMD app `2278520` со входом `anonymous` — сервер бесплатный и отдельный от игры (app `1203620`).',
        'Официальные рекомендации по железу: для 4–6 игроков **6 ядер CPU (12 потоков)**, **16 ГБ RAM**, **30 ГБ SSD** и около **2 Мбит/с отдачи на игрока**; для 16 игроков **8 ядер (16 потоков)**, **16 ГБ RAM**, **30 ГБ SSD**.',
        '**Одна и та же актуальная версия Enshrouded** на сервере и у каждого игрока.',
        'Открытый UDP-порт `15637` на сервере и на роутере или в файрволе хостинга. В текущих сборках это единственный игровой порт; старый игровой порт `15636` больше не используется. Steam дополнительно использует свои порты из статьи [Required Ports for Steam](https://help.steampowered.com/en/faqs/view/2EA8-4D75-DA21-31EB).',
      ],
    },
    {
      type: 'details',
      summary: 'Как скачать Enshrouded Dedicated Server через SteamCMD (App ID 2278520)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Выделенный сервер — бесплатный инструмент Steam с App ID `2278520` (сама игра — `1203620`). SteamCMD скачивает его со входом `+login anonymous`, поэтому Steam-аккаунт не нужен. Если SteamCMD ещё не установлен, смотрите официальную [инструкцию SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD).',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux (Windows-сборка)',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'На Linux параметр `+@sSteamCmdForcePlatformType windows` обязателен: у app `2278520` есть только Windows-депо. Docker-образ запускает SteamCMD сам, поэтому эта команда нужна только при ручной установке (например, через Wine/Proton). Та же команда с `validate` обновляет сервер после патча.',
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
      text: 'Выберите свою вкладку. Обе панели остаются на странице, поэтому можно переключаться или искать по тексту через Ctrl+F. Готовые файлы прикреплены к шагам и полностью показаны в блоках кода ниже.',
    },
    {
      type: 'tabs',
      id: 'os-setup',
      label: 'Способ установки сервера',
      tabs: [
        {
          id: 'windows',
          label: 'Windows',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Установите файлы сервера в `C:\\Servers\\Enshrouded\\`** через SteamCMD (команда в спойлере выше) или из Steam: Библиотека → **Инструменты** → Enshrouded Dedicated Server. Когда `enshrouded_server.exe` и его DLL лежат прямо в этой папке, переходите дальше.',
                '**Скачайте `enshrouded_server.json`** и положите в `C:\\Servers\\Enshrouded\\` рядом с `enshrouded_server.exe` (не в подпапку). Откройте файл текстовым редактором и поменяйте: `name` на название сервера; пароли четырёх групп в `userGroups` (`change-me-admin`, `change-me-friend`, `change-me-guest`, `change-me-visitor` — замените все, нельзя оставлять `Admin` на заглушке); `slotCount` (от 1 до 16); а `queryPort` — только если вам действительно нужен другой порт. Файл должен оставаться строгим JSON: без комментариев и висячих запятых; если удаляете последнюю строку блока, уберите и запятую в конце предыдущей строки. Пустой пароль открывает вход в группу всем желающим. Чат по умолчанию выключен — включите `enableTextChat` и `enableVoiceChat`, если он нужен. Если в старом конфиге остался `fishingDifficulty`, удалите его: с патча #2 (1.0.2.0) сложность рыбалки — настройка доступности у каждого игрока, а не сервера.',
                '**Скачайте `start_enshrouded.bat`** и положите в `C:\\Servers\\Enshrouded\\`. Он запускает `enshrouded_server.exe` из своей папки и читает `enshrouded_server.json` оттуда же. Для удобства создайте ярлык на `start_enshrouded.bat`, но сам `.bat` из папки не переносите.',
                '**Откройте UDP 15637**: один раз запустите PowerShell от имени администратора и выполните команду ниже. Также пробросьте UDP `15637` на роутере (или откройте его в панели хостинга) на локальный IPv4-адрес этого ПК.',
                '**Запустите `start_enshrouded.bat` и дождитесь строки готовности.** Сервер готов, когда в консоли (и в `logs\\enshrouded_server.log`) появятся `[Session] \'HostOnline\' (up)!` и `[Session] finished transition from \'Lobby\' to \'Host_Online\' (current=\'Host_Online\')!`. Не ориентируйтесь только на верх окна. Если окно сразу закрылось или сервер остановился, прочитайте строку ошибки выше и проверьте синтаксис JSON. Запасная проверка в PowerShell: `Get-NetUDPEndpoint -LocalPort 15637` должен показать порт `15637`.',
                '**Проверьте UDP 15637 из интернета**, пока сервер запущен. Соберите точные правила файрвола и роутера в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=enshrouded). Онлайн-чекеры часто ошибаются на UDP, а при остановленном сервере порт молчит. Если у провайдера серый IP или CGNAT, проброс на роутере не поможет — нужен VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
                '**Зайдите в игру.** На том же ПК: Enshrouded → **Join** → включите **Show dedicated server** в фильтре или добавьте `127.0.0.1:15637` в Steam → **View** → **Game Servers** → **Favorites** → **+**. Друзьям дайте внешний `IP:15637` и пароль группы `Friend`; вы сами вводите пароль `Admin`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/enshrouded/enshrouded_server.json',
                  label: 'enshrouded_server.json',
                  note: 'C:\\Servers\\Enshrouded\\',
                },
                {
                  href: '/downloads/enshrouded/start_enshrouded.bat',
                  label: 'start_enshrouded.bat',
                  note: 'C:\\Servers\\Enshrouded\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'enshrouded_server.json',
              lang: 'json',
              code: configJson,
            },
            {
              type: 'code',
              filename: 'start_enshrouded.bat',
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
              text: 'В Windows сервер хранит мир в `savegame\\`, конфиг — в `enshrouded_server.json`, а логи — в `logs\\enshrouded_server.log` (старые логи переносятся в `logs\\backup\\`) рядом с `enshrouded_server.exe`. Перед правкой конфига остановите сервер.',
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
                '**Подготовьте Linux-сервер с Docker Engine и плагином Docker Compose.** Нативного Linux-бинарника нет: официальный сервер — Windows-приложение, а образ `mornedhels/enshrouded-server` запускает его через Proton, сам обновляет через SteamCMD и перезапускает сервер.',
                '**Создайте папку `/opt/enshrouded/game/server`** (например, `sudo mkdir -p /opt/enshrouded/game/server`). Образ ждёт том в `/opt/enshrouded`, файлы сервера — в `/opt/enshrouded/server`, а конфиг — в `/opt/enshrouded/server/enshrouded_server.json`, то есть на хосте в `./game/server/enshrouded_server.json`.',
                '**Скачайте `enshrouded_server.json`** в `/opt/enshrouded/game/server/` и поправьте те же строки, что и в Windows: `name`, пароли четырёх групп в `userGroups`, `slotCount` и при необходимости `queryPort`. Файл должен оставаться строгим JSON. Переменная `SERVER_QUERYPORT=15637` в Compose-файле перезаписывает `queryPort`; если меняете порт, поменяйте его в трёх местах: `queryPort`, `SERVER_QUERYPORT` и оба числа в `"15637:15637/udp"`.',
                '**Скачайте `docker-compose.yml`** в `/opt/enshrouded/`. В нём указаны `mornedhels/enshrouded-server:latest`, `stop_grace_period: 90s`, единственный том `./game:/opt/enshrouded`, UDP `15637`, `PUID`/`PGID` `4711`, `UPDATE_CRON` с `UPDATE_CHECK_PLAYERS=true` и ночной `BACKUP_CRON`.',
                '**Исправьте владельца папки с игрой:** выполните `sudo chown -R 4711:4711 /opt/enshrouded/game` — внутри контейнера сервер работает от UID/GID `4711`, и неверный владелец чаще всего ломает запуск или обновление. При первом запуске скачается около 13 ГБ файлов сервера.',
                '**Откройте UDP 15637** командой `sudo ufw allow 15637/udp` и в файрволе или security group хостинг-провайдера.',
                '**Запустите контейнер:** `cd /opt/enshrouded && docker compose up -d`.',
                '**Проверьте сервер:** смотрите `docker compose logs -f enshrouded`, пока в логе не появятся `[Session] \'HostOnline\' (up)!` и `[Session] finished transition from \'Lobby\' to \'Host_Online\' (current=\'Host_Online\')!`. Первый запуск может занять несколько минут. Сокет проверьте через `sudo ss -lunp | grep 15637`.',
                '**Зайдите в игру:** Enshrouded → **Join** → включите фильтр **Show dedicated server** или найдите сервер по IPv4/домену `IP:15637` (также работает Steam → **View** → **Game Servers** → **Favorites** → **+**). На самом сервере вводите пароль `Admin`, друзьям дайте пароль `Friend`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/enshrouded/enshrouded_server.json',
                  label: 'enshrouded_server.json',
                  note: 'game/server/',
                },
                {
                  href: '/downloads/enshrouded/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/enshrouded/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'enshrouded_server.json',
              lang: 'json',
              code: configJson,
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
        '**Ошибка Version Mismatch или «The build version of this server is older than yours»?** Enshrouded не пускает игрока на сервер с другой сборкой. После каждого патча обновляйте сервер: остановите его, снова выполните команду SteamCMD (или доверьте это `UPDATE_CRON` в Docker, пока никого нет онлайн) и дождитесь `[Session] \'HostOnline\' (up)!`. Игроки тоже должны докачать обновление в Steam.',
        '**Где поменять название, пароль, слоты и сложность?** Только в `enshrouded_server.json`: `name`, `slotCount`, пароли и права в `userGroups`, `gameSettingsPreset` и `gameSettings` (свои множители работают только с `"Custom"`). Перед правкой остановите сервер; в Docker файл лежит в `./game/server/enshrouded_server.json`. Подробнее о ключах: [enshrouded_server.json и настройки сложности](/ru/enshrouded/guides/enshrouded-server-json-difficulty-settings/).',
        '**Как обновить сервер без потери мира?** Остановите сервер, при желании скопируйте `savegame` как бэкап, снова выполните ту же команду SteamCMD с `app_update 2278520 validate` и запустите сервер. Обновление заменяет файлы сервера, а не `savegame/` и `enshrouded_server.json`.',
        '**Как безопасно сохранить мир и выключить сервер?** По FAQ Keen сервер записывает сохранения каждые 5 минут и сохраняется при штатной остановке. В Windows закрывайте сервер штатно (закройте окно консоли или нажмите Ctrl+C и дождитесь выхода процесса), не убивайте его через Диспетчер задач; в Docker выполните `docker compose stop` (не `kill`): на остановку даётся до 90 секунд (`stop_grace_period: 90s`). Копируйте целиком папку `savegame/` вместе с `enshrouded_server.json`: в Windows это `C:\\Servers\\Enshrouded\\savegame\\`, в Docker — `./game/server/savegame/`.',
        '**Частые ошибки новичков:** открыть TCP или старый UDP `15636` вместо UDP `15637`; оставить пароли-заглушки или поставить одинаковый пароль всем группам; опечатка, комментарий или висячая запятая в `enshrouded_server.json`; неверный `saveDirectory`; забыть `sudo chown -R 4711:4711 /opt/enshrouded/game` в Docker; зайти до появления `[Session] \'HostOnline\' (up)!` или на другой версии игры.',
        '**Сервер не виден друзьям?** Проверьте, что у них включён фильтр **Show dedicated server**, сервер запущен и готов, UDP `15637` открыт и проброшен, а `ip` равен `"0.0.0.0"`. При необходимости добавьте `IP:15637` в избранное Steam. Собственные соединения Steam используют порты из [Required Ports for Steam](https://help.steampowered.com/en/faqs/view/2EA8-4D75-DA21-31EB); другие игровые порты не нужны.',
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
        'Подробно про Windows, Linux через Proton/Wine и Docker с обновлениями: [гайд по запуску сервера Enshrouded](/ru/enshrouded/guides/enshrouded-dedicated-server-setup/).',
        'Все ключи `enshrouded_server.json`, множители сложности и группы пользователей: [разбор enshrouded_server.json](/ru/enshrouded/guides/enshrouded-server-json-difficulty-settings/).',
        'RAM, CPU, диск и бэкапы `savegame`: [гайд по железу и бэкапам Enshrouded](/ru/enshrouded/guides/enshrouded-ram-requirements-backup-guide/).',
        'Инструменты: [генератор enshrouded_server.json](/ru/enshrouded/config-generator/), [генератор скриптов запуска и Docker](/ru/enshrouded/start-script-generator/), [калькулятор RAM и CPU](/ru/enshrouded/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=enshrouded).',
      ],
    },
  ],
};

export default content;
