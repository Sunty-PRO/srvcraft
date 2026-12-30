import type { GuideContent } from '../guides';

const configJson = [
  '{',
  '  "serverName": "srvcraft.pro",',
  '  "listen": 27015,',
  '  "playerMode": "clans",',
  '  "maxPlayers": 8,',
  '  "serverPassword": "1234"',
  '}',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title Kenshi Server (MeitouClient)',
  'cd /d "%~dp0"',
  '',
  'if not exist "%~dp0MeitouClient.exe" (',
  '  echo MeitouClient.exe not found in %~dp0',
  '  echo Unpack the whole release archive into this folder next to data: MeitouClient.exe, DLLs, assets and locale.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'set "KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi"',
  'set "MEITOU_DATA_DIR=%~dp0data"',
  'set "LISTEN_PORT=27015"',
  'if not exist "%MEITOU_DATA_DIR%" mkdir "%MEITOU_DATA_DIR%"',
  '',
  ':loop',
  'set "WORLD_ARGS=--new-game"',
  'for /f "delims=" %%A in (\'dir /b /ad "%MEITOU_DATA_DIR%\\save" 2^>nul\') do set "WORLD_ARGS=--continue"',
  'echo Starting Kenshi server on port %LISTEN_PORT% (%WORLD_ARGS%)...',
  '"MeitouClient.exe" --server --no-gpu --listen %LISTEN_PORT% %WORLD_ARGS%',
  'if "%errorlevel%"=="0" goto :eof',
  'echo Server stopped with code %errorlevel%. Restarting in 5 seconds...',
  'timeout /t 5 /nobreak >nul',
  'goto loop',
].join('\n');

const linuxShCode = [
  '#!/usr/bin/env bash',
  'set -u',
  '',
  'SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"',
  'cd "$SERVER_DIR" || exit 1',
  '',
  'export KENSHI_PATH="${KENSHI_PATH:-/opt/kenshi}"',
  'export MEITOU_DATA_DIR="${MEITOU_DATA_DIR:-$SERVER_DIR/data}"',
  'LISTEN_PORT=27015',
  'mkdir -p "$MEITOU_DATA_DIR"',
  '',
  'if [ ! -x "./MeitouClient" ]; then',
  '  echo "MeitouClient not found in $SERVER_DIR. Unpack the whole Linux x64 release archive into this folder next to data, then run: chmod +x MeitouClient" >&2',
  '  exit 1',
  'fi',
  '',
  'while true; do',
  '  WORLD_ARGS="--new-game"',
  '  if [ -n "$(find "$MEITOU_DATA_DIR/save" -mindepth 1 -maxdepth 1 -type d -print -quit 2>/dev/null)" ]; then',
  '    WORLD_ARGS="--continue"',
  '  fi',
  '  echo "Starting Kenshi server on port $LISTEN_PORT ($WORLD_ARGS)..."',
  '  ./MeitouClient --server --no-gpu --listen "$LISTEN_PORT" $WORLD_ARGS',
  '  EXIT_CODE=$?',
  '  if [ "$EXIT_CODE" -eq 0 ]; then',
  '    break',
  '  fi',
  '  echo "Server stopped with code $EXIT_CODE. Restarting in 5 seconds..."',
  '  sleep 5',
  'done',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  kenshi:',
  '    image: ghcr.io/vlcekm/meitou-server:latest',
  '    container_name: kenshi',
  '    restart: unless-stopped',
  '    ports:',
  '      - "27015:27015/udp"',
  '    environment:',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./kenshi:/kenshi:ro',
  '      - ./data:/data',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Kenshi MeitouClient UDP 27015" -Direction Inbound -Protocol UDP -LocalPort 27015 -Action Allow',
].join('\n');

const windowsVerifyCode = [
  'Get-NetUDPEndpoint -LocalPort 27015',
  'Select-String -Path "C:\\Servers\\Kenshi\\log.txt","C:\\Servers\\Kenshi\\data\\logs\\*" -Pattern "config    |listening on|Steam online|cannot listen" -ErrorAction SilentlyContinue',
].join('\n');

const steamcmdWindowsCode = [
  'steamcmd +force_install_dir "C:\\KenshiServer\\game" +login YOUR_STEAM_LOGIN +app_update 233860 validate +quit',
].join('\n');

const steamcmdLinuxCode = [
  'steamcmd +force_install_dir /opt/kenshi +@sSteamCmdForcePlatformType windows +login YOUR_STEAM_LOGIN +app_update 233860 validate +quit',
].join('\n');

const dockerCommandsCode = [
  'mkdir -p /opt/kenshi-server/kenshi /opt/kenshi-server/data',
  'sudo chown -R 1000:1000 /opt/kenshi-server/data',
  'sudo ufw allow 27015/udp',
  'docker compose up -d',
  'docker compose logs -f kenshi',
  'sudo ss -lunp | grep 27015',
].join('\n');

const linuxCommandsCode = [
  'sudo mkdir -p /opt/kenshi-server/data',
  'sudo chown -R "$USER":"$USER" /opt/kenshi-server',
  'cd /opt/kenshi-server',
  'chmod +x MeitouClient start_server.sh',
  'sudo ufw allow 27015/udp',
  'tmux new -s kenshi',
  './start_server.sh',
  'sudo ss -lunp | grep 27015',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play Kenshi with friends without reading a long manual? Pick Windows, Docker or Linux below, download the ready files and follow the short steps. The server and every player must run the same latest release of MeitouClient.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        'An official installed copy of **Kenshi** on the server (the SteamCMD mini-guide is under the spoiler below).',
        'The latest release of **MeitouClient** on the server and on every player PC — the same build everywhere. Different versions cannot join each other.',
        'About 8–12 GB RAM for 4–8 players.',
        'UDP port `27015` open on the server, router or hosting provider.',
      ],
    },
    {
      type: 'details',
      summary: 'How to download Kenshi with SteamCMD (Steam App ID 233860)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Kenshi’s Steam App ID is `233860`. SteamCMD downloads it only when you sign in with a Steam account that owns Kenshi — the `anonymous` login does not work for a paid game. SteamCMD asks for the password and Steam Guard code interactively, so never save your password inside a script. See the official [SteamCMD guide](https://developer.valvesoftware.com/wiki/SteamCMD) if SteamCMD is not installed yet.',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux (Windows game files)',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'On Linux, `+ @sSteamCmdForcePlatformType windows` is required: Kenshi ships Windows game files, and SteamCMD on Linux must download that build. Point `KENSHI_PATH` (and Docker’s `./kenshi` folder) at the folder with the downloaded game.',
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
                '**Download the latest release** from [MeitouClient Releases](https://github.com/VlcekM/MeitouClient/releases). Make sure you download the Windows x64 game archive named `Meitou-*-win-x64.zip` — not Meitou Launcher and not an archive for another OS.',
                '**Create the server folder** `C:\\Servers\\Kenshi\\` and a `data` folder inside it.',
                '**Unpack the release archive** so `MeitouClient.exe`, all DLLs, assets and locale folders are directly in `C:\\Servers\\Kenshi\\` next to `data`, not inside a nested subfolder.',
                '**Download `meitou.server.json`** and put it in `data\\`. The default name is `srvcraft.pro` and the password is `1234`. Open it in a text editor and change the name, player limit and password. `playerMode` is `clans` (everyone has their own clan) or `coop` (one shared faction). If you delete `serverPassword`, also remove the comma at the end of the previous line!',
                '**Download `start_server.bat`** and put it in `C:\\Servers\\Kenshi\\` next to `data`. If Kenshi is not installed in the default Steam folder (for example on drive `D:\\`), change `KENSHI_PATH` inside the file.',
                '**Create a shortcut to `start_server.bat`** and move the shortcut to a convenient place. Do not move the actual `.bat` file out of the server folder.',
                '**Allow UDP 27015**: open PowerShell as Administrator once and run the command below. Also forward UDP `27015` on your router or open it in your hosting panel.',
                '**Run `start_server.bat` and verify the port is really listening** — do not trust only the top of the console. Wait for a `loaded in ...` line and scroll the window to the very bottom. If you clicked inside the window and output froze because of QuickEdit, press `Esc`. Look for the `config    <file>: X server options, Y overridden` line and the confirmed listening line `hub       listening on ...` with no `cannot listen` error; `Steam online: not used (...)` is normal without a Steam App ID. The fallback exact check in PowerShell is below.',
                '**Check UDP 27015 from outside.** Build the exact firewall and router rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi). Online port checkers are often wrong for UDP (and the port stays silent while the server is stopped). If your ISP gives you a gray IP or CGNAT, router port forwarding will not help — use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
                '**Join the game.** On the same PC connect to `127.0.0.1:27015`; give friends your external `IP:27015` and the server password.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/kenshi/meitou.server.json',
                  label: 'meitou.server.json',
                  note: 'data\\',
                },
                {
                  href: '/downloads/kenshi/start_server.bat',
                  label: 'start_server.bat',
                  note: 'next to data',
                },
              ],
            },
            {
              type: 'code',
              filename: 'meitou.server.json',
              lang: 'json',
              code: configJson,
            },
            {
              type: 'code',
              filename: 'start_server.bat',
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
              text: 'On Windows, MeitouClient writes `log.txt` next to `MeitouClient.exe` (`C:\\Servers\\Kenshi\\log.txt`). Docker writes the same log to `/data/logs/log.txt` inside the container.',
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
                '**Create `/opt/kenshi-server/kenshi` and `/opt/kenshi-server/data`** and put your legal copy of the Kenshi game (its `data` folder) into `/opt/kenshi-server/kenshi`. On Linux, download the Windows game files with SteamCMD using `+ @sSteamCmdForcePlatformType windows` as shown in the spoiler above.',
                '**Download `meitou.server.json`** into `/opt/kenshi-server/data/`. In Docker the `listen` key is ignored: the container always listens on `27015` inside, so to use another host port change the left number in `"27016:27015/udp"` of the Compose file instead.',
                '**Download `docker-compose.yml`** into `/opt/kenshi-server/`. The file uses `ghcr.io/vlcekm/meitou-server:latest`, which moves with each full release (not nightly). If you need a fixed build matching your players, replace `:latest` with the exact release tag (for example, the same version as the client release); the server and every client must use the same build.',
                '**Fix data permissions:** run `sudo chown -R 1000:1000 /opt/kenshi-server/data` — the server inside the container runs as uid `1000`.',
                '**Open UDP 27015** with `sudo ufw allow 27015/udp` and in your hosting provider’s firewall panel.',
                '**Start the container** with `docker compose up -d` in `/opt/kenshi-server`.',
                '**Verify the server:** watch `docker compose logs -f kenshi` for the `config    ...` line and the confirmed `hub       listening on ...` line with no `cannot listen` error, and check the UDP socket with `sudo ss -lunp | grep 27015`. Logs are also saved in `/data/logs/log.txt` (`docker compose exec kenshi cat /data/logs/log.txt`); `Steam online: not used (...)` is normal without a Steam App ID.',
                '**Join the game:** connect the same MeitouClient version to your server’s `IP:27015` (or `127.0.0.1:27015` on the server host) with the password from `meitou.server.json`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/kenshi/meitou.server.json',
                  label: 'meitou.server.json',
                  note: 'data/',
                },
                {
                  href: '/downloads/kenshi/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/kenshi-server/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'meitou.server.json',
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
        {
          id: 'linux',
          label: 'Linux',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Download the latest Linux x64 release** from [MeitouClient Releases](https://github.com/VlcekM/MeitouClient/releases) — the archive named `Meitou-*-linux-x64.zip`, not the launcher.',
                '**Create `/opt/kenshi-server/data`** and unpack the contents of the release archive into `/opt/kenshi-server/` next to `data`, so `MeitouClient`, its libraries, assets and locale folders are directly in that folder. Put the Kenshi game files in `/opt/kenshi` (or your own folder for `KENSHI_PATH`).',
                '**Make it executable:** run `chmod +x MeitouClient`.',
                '**Download `meitou.server.json`** into `/opt/kenshi-server/data/` and edit the name, player limit and password. Keep valid JSON; comments and trailing commas are tolerated by the parser but strict JSON is safer for panels and automation.',
                '**Download `start_server.sh`** into `/opt/kenshi-server/` next to `data` and run `chmod +x start_server.sh`. The script uses `KENSHI_PATH=/opt/kenshi` and `MEITOU_DATA_DIR=/opt/kenshi-server/data` by default; export your own `KENSHI_PATH` before starting if the game is elsewhere.',
                '**Open UDP 27015** with `sudo ufw allow 27015/udp` and in your hosting provider’s firewall panel.',
                '**Start the server over SSH inside `tmux` or `screen`** so it keeps running after you disconnect: `tmux new -s kenshi`, then `./start_server.sh`.',
                '**Verify the server:** run `sudo ss -lunp | grep 27015` and check `/opt/kenshi-server/log.txt` for the `config    ...` line and `hub       listening on ...` with no `cannot listen` error; `Steam online: not used (...)` is normal without a Steam App ID.',
                '**Join the game:** connect the same MeitouClient release to `IP:27015` with the password from `meitou.server.json`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/kenshi/meitou.server.json',
                  label: 'meitou.server.json',
                  note: 'data/',
                },
                {
                  href: '/downloads/kenshi/start_server.sh',
                  label: 'start_server.sh',
                  note: 'next to data',
                },
              ],
            },
            {
              type: 'code',
              filename: 'meitou.server.json',
              lang: 'json',
              code: configJson,
            },
            {
              type: 'code',
              filename: 'start_server.sh',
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
        '**Server says a different version than the client?** Update MeitouClient on the server or on that player’s PC to the same build — the latest release for everyone.',
        '**How to install mods?** See the [Kenshi RAM, CPU and mod sync guide](/en/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
        '**The server is in another language?** Check `settings.cfg` in the Kenshi game folder (`KENSHI_PATH`) and set the language there. Players using different game languages can still join: code-mod data comparison ignores display names and translated texts, though mods and load order must match.',
        '**What does `Steam online: not used (...)` mean?** It is normal on a headless server without a Steam client or App ID and does not affect UDP/TCP play. Steam transport, lobbies and invites need a running Steam client with `SteamAppId=233860`; `--no-steam-online` turns the Steam connection off.',
        '**Server full or login queue full?** Players wait in the login queue (default 64, `maxQueue` 0–500) or receive `the login queue is full` when only the queue is full; raise `maxQueue` if many players join at once. Host and admins bypass the queue and player limit.',
        '**How to update the server?** Stop it cleanly, download the fresh release and unpack it over the old server files without touching `data`, then start again. Or set up auto-update — see the [updates section](/en/kenshi/guides/kenshi-dedicated-server-setup/#update).',
        '**How to shut down and save the world?** For a first test you can close the server after an autosave (it autosaves every 10 minutes); for regular play enable the web admin dashboard or RCON and run `save` then `stop` — see the [meitou.server.json guide](/en/kenshi/guides/kenshi-server-json-settings-explained/).',
        '**Exit code 2 or 8?** Code `2` means an unknown key, wrong value/type or invalid JSON in `meitou.server.json` (comments and trailing commas are parsed, but strict JSON is safer); code `8` means a port such as UDP `27015` cannot be opened and is already busy on the machine.',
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
        'Full Windows, Docker and Linux setup with auto-update: [Kenshi dedicated server setup](/en/kenshi/guides/kenshi-dedicated-server-setup/).',
        'Every `meitou.server.json` key, RCON and web admin: [meitou.server.json settings explained](/en/kenshi/guides/kenshi-server-json-settings-explained/).',
        'RAM and CPU sizing, mod sync and backups: [Kenshi RAM, CPU and mod sync guide](/en/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
        'Tools: [meitou.server.json generator](/en/kenshi/config-generator/), [start script and Docker generator](/en/kenshi/start-script-generator/), [RAM and CPU calculator](/en/kenshi/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в Kenshi с друзьями без чтения длинных инструкций? Выберите Windows, Docker или Linux ниже, скачайте готовые файлы и пройдите короткие шаги. На сервере и у всех игроков должен стоять один и тот же актуальный релиз MeitouClient.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Официальная установленная копия **Kenshi** на сервере (мини-гайд по SteamCMD — под спойлером ниже).',
        'Актуальная версия **MeitouClient** на сервере и на компьютере у каждого игрока — одинаковая сборка у всех. С разными версиями подключиться не получится.',
        'Примерно 8–12 ГБ RAM на 4–8 игроков.',
        'Открытый порт UDP `27015` на сервере, роутере или у хостинг-провайдера.',
      ],
    },
    {
      type: 'details',
      summary: 'Как скачать Kenshi через SteamCMD (Steam App ID 233860)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Steam App ID игры Kenshi — `233860`. SteamCMD скачает её только после входа под Steam-аккаунтом, на котором куплен Kenshi: вход `anonymous` для платной игры не работает. Пароль и код Steam Guard SteamCMD запросит в консоли, поэтому не сохраняйте пароль в скриптах. Если SteamCMD ещё не установлен, смотрите официальную [инструкцию SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD).',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux (файлы Windows-версии)',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'На Linux параметр `+ @sSteamCmdForcePlatformType windows` обязателен: Kenshi поставляется с файлами Windows-версии, и SteamCMD на Linux должен скачать именно её. Укажите на скачанную папку с игрой в `KENSHI_PATH` (и в папке `./kenshi` для Docker).',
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
                '**Скачайте актуальный релиз** со страницы [MeitouClient Releases](https://github.com/VlcekM/MeitouClient/releases). Убедитесь, что это архив игры для Windows x64 с именем `Meitou-*-win-x64.zip`, а не Meitou Launcher и не архив для другой ОС.',
                '**Создайте папку сервера** `C:\\Servers\\Kenshi\\` и внутри неё папку `data`.',
                '**Распакуйте содержимое архива релиза** так, чтобы `MeitouClient.exe`, все DLL, папки assets и locale лежали прямо в `C:\\Servers\\Kenshi\\` рядом с `data`, а не во вложенной подпапке.',
                '**Скачайте `meitou.server.json`** и положите в `data\\`. Имя по умолчанию — `srvcraft.pro`, пароль — `1234`. Откройте файл текстовым редактором и поменяйте имя, лимит игроков и пароль. `playerMode` — это `clans` (у каждого свой клан) или `coop` (общая фракция). Если удаляете `serverPassword`, уберите и запятую в конце предыдущей строки!',
                '**Скачайте `start_server.bat`** и положите в `C:\\Servers\\Kenshi\\` рядом с `data`. Если игра стоит не в стандартной папке Steam (например, на диске `D:\\`), измените `KENSHI_PATH` внутри файла.',
                '**Создайте ярлык для `start_server.bat`** и вынесите его в удобное место. Сам `.bat` из папки сервера не переносите!',
                '**Откройте UDP 27015**: один раз запустите PowerShell от имени администратора и выполните команду ниже. Также пробросьте UDP `27015` на роутере или откройте его в панели хостинга.',
                '**Запустите `start_server.bat` и проверьте, что сервер реально слушает порт** — не полагайтесь только на верх консоли. Дождитесь строки `loaded in ...` и прокрутите окно в самый низ. Если кликнули внутрь окна и вывод замер из-за QuickEdit — нажмите `Esc`. Ищите строку `config    <file>: X server options, Y overridden` и подтверждённую строку прослушивания `hub       listening on ...` без ошибки `cannot listen`; `Steam online: not used (...)` — норма без Steam App ID. Запасная точная проверка в PowerShell — ниже.',
                '**Проверьте UDP 27015 снаружи.** Соберите точные правила файрвола и роутера в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi). Онлайн-чекеры часто ошибаются на UDP (и при выключенном сервере порт молчит). Если у провайдера серый IP или CGNAT, проброс на роутере не поможет — нужен VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
                '**Как зайти:** с того же ПК — `127.0.0.1:27015`; друзьям дайте ваш внешний `IP:27015` и пароль.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/kenshi/meitou.server.json',
                  label: 'meitou.server.json',
                  note: 'data\\',
                },
                {
                  href: '/downloads/kenshi/start_server.bat',
                  label: 'start_server.bat',
                  note: 'рядом с data',
                },
              ],
            },
            {
              type: 'code',
              filename: 'meitou.server.json',
              lang: 'json',
              code: configJson,
            },
            {
              type: 'code',
              filename: 'start_server.bat',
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
              text: 'В Windows MeitouClient пишет `log.txt` рядом с `MeitouClient.exe` (`C:\\Servers\\Kenshi\\log.txt`). В Docker тот же лог лежит в `/data/logs/log.txt` внутри контейнера.',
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
                '**Создайте `/opt/kenshi-server/kenshi` и `/opt/kenshi-server/data`** и положите легальную копию игры Kenshi (её папку `data`) в `/opt/kenshi-server/kenshi`. На Linux скачайте файлы Windows-версии через SteamCMD с `+ @sSteamCmdForcePlatformType windows`, как показано в спойлере выше.',
                '**Скачайте `meitou.server.json`** в `/opt/kenshi-server/data/`. В Docker ключ `listen` игнорируется: контейнер всегда слушает `27015` внутри, поэтому для другого порта снаружи меняйте левое число в `"27016:27015/udp"` в Compose-файле.',
                '**Скачайте `docker-compose.yml`** в `/opt/kenshi-server/`. В файле указан `ghcr.io/vlcekm/meitou-server:latest` — образ движется за полными релизами (не за nightly). Если нужна фиксированная сборка под клиентов, замените `:latest` на точный тег релиза (тот же номер, что у клиентов); версия сервера и всех клиентов должна совпадать.',
                '**Настройте права на data:** выполните `sudo chown -R 1000:1000 /opt/kenshi-server/data` — внутри контейнера сервер работает от uid `1000`.',
                '**Откройте UDP 27015** командой `sudo ufw allow 27015/udp` и в панели файрвола хостинг-провайдера.',
                '**Запустите контейнер:** `docker compose up -d` в папке `/opt/kenshi-server`.',
                '**Проверьте сервер:** смотрите `docker compose logs -f kenshi` — должны быть строка `config    ...` и подтверждённая строка `hub       listening on ...` без ошибки `cannot listen`, а сокет проверьте через `sudo ss -lunp | grep 27015`. Логи также сохранены в `/data/logs/log.txt` (`docker compose exec kenshi cat /data/logs/log.txt`); `Steam online: not used (...)` — норма без Steam App ID.',
                '**Зайдите в игру:** подключите тот же MeitouClient к `IP:27015` сервера (или `127.0.0.1:27015` на самом сервере) с паролем из `meitou.server.json`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/kenshi/meitou.server.json',
                  label: 'meitou.server.json',
                  note: 'data/',
                },
                {
                  href: '/downloads/kenshi/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/kenshi-server/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'meitou.server.json',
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
        {
          id: 'linux',
          label: 'Linux',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Скачайте актуальный релиз для Linux x64** со страницы [MeitouClient Releases](https://github.com/VlcekM/MeitouClient/releases) — архив `Meitou-*-linux-x64.zip`, не лаунчер.',
                '**Создайте `/opt/kenshi-server/data`** и распакуйте содержимое архива релиза в `/opt/kenshi-server/` рядом с `data`, чтобы `MeitouClient`, библиотеки, assets и папки locale лежали прямо в этой папке. Файлы игры Kenshi положите в `/opt/kenshi` (или в свою папку для `KENSHI_PATH`).',
                '**Сделайте файл исполняемым:** выполните `chmod +x MeitouClient`.',
                '**Скачайте `meitou.server.json`** в `/opt/kenshi-server/data/` и измените имя, лимит игроков и пароль. Держите JSON валидным; комментарии и висячие запятые парсер допускает, но строгий JSON надёжнее для панелей и автоматизации.',
                '**Скачайте `start_server.sh`** в `/opt/kenshi-server/` рядом с `data` и выполните `chmod +x start_server.sh`. По умолчанию скрипт использует `KENSHI_PATH=/opt/kenshi` и `MEITOU_DATA_DIR=/opt/kenshi-server/data`; если игра лежит в другом месте, экспортируйте свой `KENSHI_PATH` перед запуском.',
                '**Откройте UDP 27015** командой `sudo ufw allow 27015/udp` и в панели файрвола хостинг-провайдера.',
                '**Запускайте сервер по SSH внутри `tmux` или `screen`**, чтобы он работал после отключения: `tmux new -s kenshi`, затем `./start_server.sh`.',
                '**Проверьте сервер:** выполните `sudo ss -lunp | grep 27015` и проверьте `/opt/kenshi-server/log.txt` — там должны быть строка `config    ...` и `hub       listening on ...` без `cannot listen`; `Steam online: not used (...)` — норма без Steam App ID.',
                '**Зайдите в игру:** подключите тот же релиз MeitouClient к `IP:27015` с паролем из `meitou.server.json`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/kenshi/meitou.server.json',
                  label: 'meitou.server.json',
                  note: 'data/',
                },
                {
                  href: '/downloads/kenshi/start_server.sh',
                  label: 'start_server.sh',
                  note: 'рядом с data',
                },
              ],
            },
            {
              type: 'code',
              filename: 'meitou.server.json',
              lang: 'json',
              code: configJson,
            },
            {
              type: 'code',
              filename: 'start_server.sh',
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
        '**Разные версии у сервера и клиента?** Обновите MeitouClient на сервере или у этого игрока до одной и той же сборки — актуального релиза у всех.',
        '**Как поставить моды?** Смотрите [гайд по RAM, CPU и синхронизации модов](/ru/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
        '**На сервере другой язык?** Проверьте `settings.cfg` в папке с самой игрой Kenshi (`KENSHI_PATH`) и задайте язык там. Игроки с разными языками игры всё равно могут играть вместе: сравнение данных код-модов игнорирует отображаемые имена и переводы, но моды и порядок загрузки должны совпадать.',
        '**Что значит `Steam online: not used (...)`?** Это норма для headless-сервера без клиента Steam или App ID и не мешает игре по UDP/TCP. Транспорту Steam, лобби и приглашениям нужен запущенный клиент Steam с `SteamAppId=233860`; `--no-steam-online` отключает подключение к Steam.',
        '**Сервер заполнен или очередь входа полна?** Игроки ждут в очереди входа (по умолчанию 64, `maxQueue` 0–500) или получают `the login queue is full`, когда заполнена только очередь; увеличьте `maxQueue`, если много игроков заходят одновременно. Хост и админы обходят очередь и лимит игроков.',
        '**Как обновлять сервер?** Остановите его, скачайте свежий релиз, распакуйте поверх старых файлов сервера, не трогая `data`, и запустите снова. Либо настройте автообновление — см. [раздел обновлений](/ru/kenshi/guides/kenshi-dedicated-server-setup/#update).',
        '**Как выключить и сохранить мир?** Для первого теста можно закрыть сервер после автосохранения (оно раз в 10 минут); для постоянной игры включите веб-админку или RCON и выполняйте `save`, затем `stop` — см. [гайд по meitou.server.json](/ru/kenshi/guides/kenshi-server-json-settings-explained/).',
        '**Ошибка кода 2 или 8?** Код `2` — неизвестный ключ, неверное значение/тип или невалидный JSON в `meitou.server.json` (комментарии и висячие запятые парсер допускает, но строгий JSON надёжнее); код `8` — порт вроде UDP `27015` не удалось открыть, он уже занят на машине.',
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
        'Подробно про Windows, Docker и Linux с автообновлением: [гайд по запуску сервера Kenshi](/ru/kenshi/guides/kenshi-dedicated-server-setup/).',
        'Все ключи `meitou.server.json`, RCON и веб-админка: [разбор meitou.server.json](/ru/kenshi/guides/kenshi-server-json-settings-explained/).',
        'RAM, CPU, моды и бэкапы: [гайд по RAM, CPU и синхронизации модов](/ru/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
        'Инструменты: [генератор meitou.server.json](/ru/kenshi/config-generator/), [генератор скриптов запуска и Docker](/ru/kenshi/start-script-generator/), [калькулятор RAM и CPU](/ru/kenshi/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi).',
      ],
    },
  ],
};

export default content;
