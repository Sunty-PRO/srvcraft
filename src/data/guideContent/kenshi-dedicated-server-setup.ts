import type { GuideContent } from '../guides';

const dockerComposeCode = [
  'services:',
  '  kenshi:',
  '    image: ghcr.io/vlcekm/meitou-server:0.53.0',
  '    container_name: kenshi',
  '    restart: unless-stopped',
  '    ports:',
  '      - "27015:27015/udp"',
  '    environment:',
  '      TZ: "UTC"',
  '      # Optional secrets — safer to keep them in ./data/meitou.server.json',
  '      # MEITOU_ADMIN_PASSWORD: "change-me"',
  '      # MEITOU_RCON_PASSWORD: "change-me"',
  '      # MEITOU_SERVER_PASSWORD: "change-me"',
  '    volumes:',
  '      - ./kenshi:/kenshi:ro',
  '      - ./data:/data',
].join('\n');

const dockerRunCode = [
  'mkdir -p kenshi data',
  '# Put your own Kenshi install (with its data folder) in ./kenshi',
  'sudo chown -R 1000:1000 ./data',
  'docker compose up -d',
  'docker compose logs -f kenshi',
].join('\n');

const windowsCode = [
  '@echo off',
  'cd /d "%~dp0"',
  'set "KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi"',
  'set "MEITOU_DATA_DIR=%~dp0data"',
  'if not exist "%MEITOU_DATA_DIR%" mkdir "%MEITOU_DATA_DIR%"',
  'REM Optional secrets — better set them in %MEITOU_DATA_DIR%\\meitou.server.json:',
  'REM set "MEITOU_ADMIN_PASSWORD=change-me"',
  'REM set "MEITOU_RCON_PASSWORD=change-me"',
  'REM set "MEITOU_SERVER_PASSWORD=change-me"',
  'REM World selection: --new-game, --continue or --load <folder>.',
  'REM Auto mode: continue when the save folder has a save, otherwise start a new game.',
  'set "WORLD_ARGS=--new-game"',
  'for /f "delims=" %%A in (\'dir /b /a "%MEITOU_DATA_DIR%\\save" 2^>nul\') do set "WORLD_ARGS=--continue"',
  'MeitouClient.exe --server --no-gpu --listen 27015 %WORLD_ARGS%',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Kenshi MeitouClient UDP 27015" -Direction Inbound -Protocol UDP -LocalPort 27015 -Action Allow',
].join('\n');

const linuxCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'export KENSHI_PATH="${KENSHI_PATH:-/opt/kenshi}"',
  'export MEITOU_DATA_DIR="${MEITOU_DATA_DIR:-/opt/kenshi-server/data}"',
  'mkdir -p "$MEITOU_DATA_DIR"',
  '# Optional secrets — better set them in "$MEITOU_DATA_DIR/meitou.server.json":',
  '# export MEITOU_ADMIN_PASSWORD="change-me"',
  '# export MEITOU_RCON_PASSWORD="change-me"',
  '# export MEITOU_SERVER_PASSWORD="change-me"',
  '# World selection: --new-game, --continue or --load <folder>.',
  '# Auto mode: continue when the save folder has a save, otherwise start a new game.',
  'if [ -d "$MEITOU_DATA_DIR/save" ] && [ -n "$(ls -A "$MEITOU_DATA_DIR/save" 2>/dev/null)" ]; then',
  '  WORLD_ARGS=(--continue)',
  'else',
  '  WORLD_ARGS=(--new-game)',
  'fi',
  './MeitouClient --server --no-gpu --listen 27015 "${WORLD_ARGS[@]}"',
].join('\n');

const ufwCode = [
  "sudo ufw allow 27015/udp comment 'Kenshi MeitouClient game'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkCode = [
  'sudo ss -lunp | grep 27015',
  'docker compose logs -f kenshi | grep -E "listening on|cannot listen|listing"',
].join('\n');

const sshTunnelCode = [
  'ssh -L 8080:127.0.0.1:8080 -L 27020:127.0.0.1:27020 user@your-server',
  '# Then open http://127.0.0.1:8080/ and sign in as admin',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Kenshi has no official multiplayer, so community servers run on `MeitouClient` — an open-source reimplementation of the Kenshi engine in C#/.NET. The dedicated server starts as `MeitouClient --server --no-gpu --listen 27015` and listens on UDP `27015` by default. MeitouClient ships without game assets, so you must supply your own legal Kenshi install on the server. This guide follows the official Hosting a dedicated server wiki and is verified against release `v0.53.0`; pin the same build on the server and on every client.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'A legal copy of **Kenshi** installed on the server (mounted read-only at `/kenshi` in Docker).',
        'The **same MeitouClient release** on the server and on every player client. Multiplayer protocol updates are frequent, and clients must match the server build and mod load order.',
        'A host with 2–4 vCPU and 8–12 GB RAM for 4–8 players; 16–32 GB RAM and 4–8 fast cores for larger servers or heavy modpacks.',
        'UDP `27015` open on the host firewall and provider firewall; optional TCP RCON and web admin ports kept on loopback or behind an SSH tunnel/VPN.',
        'For Docker: `./kenshi` with your Kenshi install and a `./data` folder writable by uid `1000` (the container runs as user `ubuntu`).',
        'A self-contained MeitouClient release already bundles ASP.NET Core 11, so the web dashboard works without installing .NET. Only framework-dependent builds need the .NET 11 / ASP.NET Core 11 runtime.',
      ],
    },
    {
      type: 'heading',
      id: 'paths',
      text: 'Install detection, paths and config files',
    },
    {
      type: 'paragraph',
      text: 'Meitou looks for your Kenshi install in this order: the `KENSHI_PATH` environment variable, `meitou.local.json` in the working directory or the executable folder (or a parent), the platform config, then automatic Steam detection. If nothing is found, the game prompts you and saves the choice to `meitou.local.json`. On a dedicated server, set `KENSHI_PATH` and `MEITOU_DATA_DIR` explicitly. The server reads `meitou.server.json` from `MEITOU_DATA_DIR`, then the working directory, then the executable folder.',
    },
    {
      type: 'table',
      headers: ['Linux / Docker', 'Windows'],
      rows: [
        [
          'Kenshi files: `KENSHI_PATH=/opt/kenshi` (Docker: `/kenshi`, read-only)',
          'Kenshi files: `KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`',
        ],
        [
          'Server data: `MEITOU_DATA_DIR=/opt/kenshi-server/data` (Docker: `/data`)',
          'Server data: `MEITOU_DATA_DIR=C:\\Servers\\Kenshi\\data`',
        ],
        [
          'Config: `<MEITOU_DATA_DIR>/meitou.server.json` (Docker: `/data/meitou.server.json`)',
          'Config: `<MEITOU_DATA_DIR>\\meitou.server.json`',
        ],
        [
          'Saves, logs, plugins: `<data>/save/`, `<data>/logs/`, `<data>/plugins/`',
          'Saves, logs, plugins: `<data>\\save\\`, `<data>\\logs\\`, `<data>\\plugins\\`',
        ],
        [
          'Install hint file: `meitou.local.json` (fallback when `KENSHI_PATH` is unset)',
          'Install hint file: `meitou.local.json` (fallback when `KENSHI_PATH` is unset)',
        ],
        [
          'Mods load order: `/kenshi/data/mods.cfg`',
          'Mods load order: `%KENSHI_PATH%\\data\\mods.cfg`',
        ],
      ],
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Option A — Docker Compose (Linux, recommended)',
    },
    {
      type: 'paragraph',
      text: 'Every release publishes a headless Linux image to GHCR as `ghcr.io/vlcekm/meitou-server:<version>`, plus moving `:latest` and `:nightly` tags. Pin a release tag such as `:0.53.0` so server and clients match. `entrypoint.sh` always starts the server with `--server --no-gpu --listen 27015` and automatically adds `--continue` when `/data/save` contains a save, otherwise `--new-game`; extra arguments after the image name are appended to those flags. Saves, `meitou.server.json`, caches, plugins and logs live in the `/data` volume, and Kenshi is read from `/kenshi` read-only. Each log trims to 160 MiB past 200 MiB (`MEITOU_LOG_CAP_MB` changes the cap), and logs also go to `docker logs`.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: dockerRunCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Data folder permissions',
      text: 'The container runs as `ubuntu` (uid 1000). If a host folder mounted on `/data` is not writable by that uid, saves, logs and plugins fail to write. Run `sudo chown -R 1000:1000 ./data` before the first start.',
    },
    {
      type: 'paragraph',
      text: 'Generate the JSON config in the [meitou.server.json Generator](/en/kenshi/config-generator/) and place it at `./data/meitou.server.json`; generate the Compose file in the [Start Script & Docker Generator](/en/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option B — Windows (.bat, PowerShell and firewall)',
    },
    {
      type: 'paragraph',
      text: 'Download the Windows build from the MeitouClient releases page, unzip it into a folder such as `C:\\Servers\\Kenshi` and keep `MeitouClient.exe` there with a writable `data` subfolder. Set `KENSHI_PATH` to your installed Kenshi folder and `MEITOU_DATA_DIR` to the data folder; the server then reads `%MEITOU_DATA_DIR%\\meitou.server.json` and stores saves in `%MEITOU_DATA_DIR%\\save\\`. Direct `--server` launches enable tiered compilation, dynamic PGO and a 32 MB Gen0 budget per heap, restarting once automatically if the matching `DOTNET_*` variables are missing; you can set `DOTNET_TieredCompilation=1`, `DOTNET_TieredPGO=1` and `DOTNET_GCgen0MaxBudget=0x2000000` yourself to skip that restart (or set them to `0` to opt out).',
    },
    {
      type: 'paragraph',
      text: 'A dedicated server also needs a world selection: `--new-game` (optionally followed by a start name), `--continue` or `--load <folder>`. Without one, it listens on the port but stays in the title menu with 0 ticks. The `.bat` below mirrors the Docker entrypoint: it picks `--continue` when `data\\save` already has a save and `--new-game` otherwise. Server name, player mode, slots, rules, passwords and RCON/admin ports belong in `meitou.server.json`, not in the launcher.',
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsCode,
    },
    {
      type: 'paragraph',
      text: 'Open UDP 27015 in Windows Defender Firewall with PowerShell (run as Administrator). Keep optional RCON and web admin ports closed on the public interface; build router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'linux',
      text: 'Option C — Linux launcher without Docker',
    },
    {
      type: 'paragraph',
      text: 'Unpack the Linux x64 release on the host, set `KENSHI_PATH` to the Kenshi install folder and `MEITOU_DATA_DIR` to a persistent data folder, then run the binary with `--server --no-gpu --listen 27015` plus a world choice (`--new-game`, `--continue` or `--load <folder>`). As on Windows, no world choice leaves the server parked in the title menu with 0 ticks. The script below auto-selects `--continue` when `$MEITOU_DATA_DIR/save` has a save and `--new-game` otherwise; use the generated `.sh` from the [Start Script & Docker Generator](/en/kenshi/start-script-generator/) if you want a crash-restart loop.',
    },
    {
      type: 'code',
      filename: 'start_server.sh',
      lang: 'bash',
      code: linuxCode,
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Open UDP 27015 and keep admin ports private',
    },
    {
      type: 'paragraph',
      text: 'The replication hub uses UDP `27015` by default; it uses TCP only when you set `transport` (or `--transport tcp`) and then clients join via `tcp://host:port` and the firewall must allow `27015/tcp`. Public server listing (`public` / `--public`) requires UDP; when the public external port differs from the listen port (for example a Docker host mapping or router forward), set `publicPort` / `--public-port`. Source RCON (`rconPort`) and the web admin dashboard (`adminPort`) are optional TCP services that bind `127.0.0.1` by default — leave them closed on the public firewall and use an SSH tunnel or VPN.',
    },
    {
      type: 'code',
      filename: 'ufw-kenshi.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Open ports on both firewalls',
      text: 'A local `ufw allow` does not help if your hosting provider firewall blocks UDP 27015. Open the port there as well, and build matching Windows, ufw, firewalld, iptables and router-forwarding rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure meitou.server.json and join rules',
    },
    {
      type: 'paragraph',
      text: 'Go to the [meitou.server.json Generator](/en/kenshi/config-generator/) to build the config with valid camelCase keys: server name, transport, player mode, player limits, offline protection, ports, bind addresses, plugins directory and file-only secrets. Command-line flags override matching JSON keys, and non-empty `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD`, `MEITOU_SERVER_PASSWORD`, `MEITOU_HOST_TOKEN` and `MEITOU_CHAT_TRANSLATION_KEY` environment variables override the file secrets. Never put CLI-only flags such as `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` or `--stop-with-host` into the JSON: unknown keys stop startup with exit code 2. The in-Docker entrypoint always passes `--listen 27015`, so the `listen` key is skipped inside the container.',
    },
    {
      type: 'paragraph',
      text: 'In `v0.53.0` the join password is set by `serverPassword` in `meitou.server.json` or by the non-empty `MEITOU_SERVER_PASSWORD` environment variable; it replaced the old allowlist. Leave it empty for an open server, otherwise share the password with your players.',
    },
    {
      type: 'paragraph',
      text: 'Join rules live in `<MEITOU_DATA_DIR>/multiplayer/rules.txt` — in Docker `/data/multiplayer/rules.txt` (`./data/multiplayer/rules.txt` on the host). The file accepts up to 50 rules of up to 400 characters each; lines starting with `#` are comments. MeitouClient re-reads the file on the fly without a restart, shows the rules on join and lets players list them with `/rules` in chat.',
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'paragraph',
      text: 'For a RAM and vCPU estimate by player count and squad spread, use the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/); for Docker Compose, `.bat` or `.sh` wrappers use the [Start Script & Docker Generator](/en/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'access',
      text: 'Web dashboard, RCON and safe shutdown',
    },
    {
      type: 'paragraph',
      text: 'Set `adminPort` (for example `8080`) together with `adminPassword` or `MEITOU_ADMIN_PASSWORD` to enable the web dashboard on `http://127.0.0.1:8080/` with username `admin`. It has seven tabs — Overview, Economy, Map, Chat, Players, History and Server — including save download/upload and a web console that runs the same commands as Source RCON. HTTP Basic sends credentials in clear text, so keep the default loopback bind and use an SSH tunnel. In Docker, set `"adminBind": "0.0.0.0"` in `meitou.server.json` only when publishing the port to host loopback (`-p 127.0.0.1:8080:8080/tcp`).',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: sshTunnelCode,
    },
    {
      type: 'paragraph',
      text: 'Source RCON starts only when the server is listening and both a port (`rconPort`) and a password (`rconPassword` or `MEITOU_RCON_PASSWORD`) are configured. It binds `127.0.0.1` by default, accepts `mcrcon`, `rcon-cli` and panel clients, and supports up to 8 connections with a 5-minute idle timeout and a 5-minute IP lockout after five wrong passwords. Use the same SSH tunnel pattern for port `27020` (or your custom port) and keep the RCON bind on loopback unless you publish it only to host loopback in Docker.',
    },
    {
      type: 'paragraph',
      text: 'The server autosaves every 10 minutes of unpaused play as `autosave0`–`autosave2` in `<MEITOU_DATA_DIR>/save/`. Before maintenance, stop it gracefully: run `save` and then `stop` through Source RCON or the web dashboard Server tab (`stop` saves the world as `shutdown` and exits cleanly; `stop --in <minutes> [reason]` adds a countdown). Do not rely on `docker stop` or `docker compose stop` — they send SIGTERM, and the process exits with code 143 without a final save, losing progress since the last autosave.',
    },
    {
      type: 'heading',
      id: 'versions',
      text: 'Match versions and mods between server and clients',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient changes its multiplayer protocol frequently, so the server and every player must run the same release; this guide is verified on `v0.53.0`. The upstream `master` branch already widens `bossAttackSlots` to `0–5` (default `0` in Co-op) and changes several Co-op-mode defaults, so pin your image tag (for example `:0.53.0`) until all clients update. Mod parity is enforced too: the server loads its load order from `/kenshi/data/mods.cfg` and refuses clients whose mod list differs, while plugins marked `"serverOnly": true` are excluded from parity. Install and update both game builds and mods with **Meitou Launcher** on clients and keep the server files identical.',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Verify the first boot',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Check the logs for `listening on` (there are alignment spaces after `hub`, so search for `listening on`) and make sure no `cannot listen` error appears. A port conflict exits with code 8.',
        'Confirm the UDP listener is open on the host and reachable from outside on UDP `27015`.',
        'Join with a matching MeitouClient build and confirm the server name and world load; bots can be tested with `--connect <host:27015> --bots 3`.',
        'Save once, restart the container or process and confirm the world in `/data/save/` loads again. If the server is public, check for `listing   listed as` in the log.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkCode,
    },
    {
      type: 'paragraph',
      text: 'Primary source: the official MeitouClient wiki page “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), cross-checked with `docs/dedicated-server.md`, `server/Dockerfile`, `server/entrypoint.sh` and `ServerConfigFile.cs` in the `v0.53.0` tag. Related official docs are linked in the sidebar.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'У Kenshi нет официального мультиплеера, поэтому серверы сообщества работают на `MeitouClient` — открытой реализации движка Kenshi на C#/.NET. Выделенный сервер запускается как `MeitouClient --server --no-gpu --listen 27015` и по умолчанию слушает UDP `27015`. MeitouClient не поставляет игровые файлы, поэтому на сервере нужна ваша легальная установленная копия Kenshi. Этот гайд основан на официальной вики Hosting a dedicated server и проверен на релизе `v0.53.0`; зафиксируйте ту же сборку на сервере и у всех клиентов.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Легальная копия **Kenshi**, установленная на сервере (в Docker монтируется только для чтения в `/kenshi`).',
        '**Одинаковая версия MeitouClient** на сервере и у всех игроков: обновления сетевого протокола выходят часто, и клиент должен совпадать со сборкой сервера и порядком загрузки модов.',
        'Хост с 2–4 vCPU и 8–12 ГБ RAM на 4–8 игроков; 16–32 ГБ RAM и 4–8 быстрых ядер для больших серверов или тяжёлых модпаков.',
        'Открытый UDP `27015` в файрволе хоста и провайдера; опциональные TCP-порты RCON и веб-админки держите на loopback или за SSH-туннелем/VPN.',
        'Для Docker: папка `./kenshi` с установленной Kenshi и папка `./data`, доступная на запись uid `1000` (контейнер работает от пользователя `ubuntu`).',
        'Self-contained релиз MeitouClient уже включает ASP.NET Core 11, поэтому веб-админка работает без установки .NET. Внешний runtime .NET 11 / ASP.NET Core 11 нужен только framework-dependent сборкам.',
      ],
    },
    {
      type: 'heading',
      id: 'paths',
      text: 'Поиск установки, пути и конфиги',
    },
    {
      type: 'paragraph',
      text: 'Meitou ищет установку Kenshi в таком порядке: переменная окружения `KENSHI_PATH`, файл `meitou.local.json` в рабочей папке или рядом с исполняемым файлом (или в родительской), конфиг платформы, автоматическое определение Steam. Если ничего не найдено, игра спрашивает путь и сохраняет выбор в `meitou.local.json`. На выделенном сервере задавайте `KENSHI_PATH` и `MEITOU_DATA_DIR` явно. Сервер читает `meitou.server.json` из `MEITOU_DATA_DIR`, затем из рабочей папки, затем рядом с исполняемым файлом.',
    },
    {
      type: 'table',
      headers: ['Linux / Docker', 'Windows'],
      rows: [
        [
          'Файлы Kenshi: `KENSHI_PATH=/opt/kenshi` (Docker: `/kenshi`, только для чтения)',
          'Файлы Kenshi: `KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`',
        ],
        [
          'Данные сервера: `MEITOU_DATA_DIR=/opt/kenshi-server/data` (Docker: `/data`)',
          'Данные сервера: `MEITOU_DATA_DIR=C:\\Servers\\Kenshi\\data`',
        ],
        [
          'Конфиг: `<MEITOU_DATA_DIR>/meitou.server.json` (Docker: `/data/meitou.server.json`)',
          'Конфиг: `<MEITOU_DATA_DIR>\\meitou.server.json`',
        ],
        [
          'Сохранения, логи, плагины: `<data>/save/`, `<data>/logs/`, `<data>/plugins/`',
          'Сохранения, логи, плагины: `<data>\\save\\`, `<data>\\logs\\`, `<data>\\plugins\\`',
        ],
        [
          'Файл подсказки установки: `meitou.local.json` (если `KENSHI_PATH` не задан)',
          'Файл подсказки установки: `meitou.local.json` (если `KENSHI_PATH` не задан)',
        ],
        [
          'Порядок загрузки модов: `/kenshi/data/mods.cfg`',
          'Порядок загрузки модов: `%KENSHI_PATH%\\data\\mods.cfg`',
        ],
      ],
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Вариант A — Docker Compose (Linux, рекомендуется)',
    },
    {
      type: 'paragraph',
      text: 'Каждый релиз публикует headless Linux-образ в GHCR как `ghcr.io/vlcekm/meitou-server:<версия>` с плавающими тегами `:latest` и `:nightly`. Зафиксируйте релизный тег, например `:0.53.0`, чтобы сервер и клиенты совпадали. `entrypoint.sh` образа всегда стартует с `--server --no-gpu --listen 27015` и сам добавляет `--continue`, если в `/data/save` есть сохранение, иначе `--new-game`; дополнительные аргументы после имени образа добавляются к этим флагам. Сохранения, `meitou.server.json`, кэши, плагины и логи хранятся в томе `/data`, а Kenshi читается из `/kenshi` только для чтения. Каждый лог обрезается до 160 МиБ после 200 МиБ (`MEITOU_LOG_CAP_MB` меняет лимит), логи также идут в `docker logs`.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: dockerRunCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Права на папку данных',
      text: 'Контейнер работает от пользователя `ubuntu` (uid 1000). Если папка хоста, смонтированная в `/data`, недоступна этому uid на запись, сохранения, логи и плагины не запишутся. Перед первым запуском выполните `sudo chown -R 1000:1000 ./data`.',
    },
    {
      type: 'paragraph',
      text: 'Соберите JSON-конфиг в [генераторе meitou.server.json](/ru/kenshi/config-generator/) и положите его в `./data/meitou.server.json`; Compose-файл сгенерируйте в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант B — Windows (.bat, PowerShell и файрвол)',
    },
    {
      type: 'paragraph',
      text: 'Скачайте сборку Windows со страницы релизов MeitouClient, распакуйте её, например, в `C:\\Servers\\Kenshi` и положите туда `MeitouClient.exe` с доступной на запись подпапкой `data`. Укажите `KENSHI_PATH` на установленную папку Kenshi и `MEITOU_DATA_DIR` на папку данных; сервер прочитает `%MEITOU_DATA_DIR%\\meitou.server.json` и сложит сохранения в `%MEITOU_DATA_DIR%\\save\\`. Прямой запуск с `--server` включает tiered compilation, dynamic PGO и бюджет Gen0 32 МБ на кучу, автоматически перезапускаясь один раз, если нужные переменные `DOTNET_*` не заданы; задайте `DOTNET_TieredCompilation=1`, `DOTNET_TieredPGO=1` и `DOTNET_GCgen0MaxBudget=0x2000000` сами, чтобы пропустить перезапуск (или `0`, чтобы отключить).',
    },
    {
      type: 'paragraph',
      text: 'Выделенному серверу также нужен выбор мира: `--new-game` (необязательно с названием старта), `--continue` или `--load <folder>`. Без него сервер слушает порт, но остаётся в титульном меню с 0 тиков. Пример `.bat` ниже повторяет поведение Docker entrypoint: выбирает `--continue`, если в `data\\save` уже есть сохранение, иначе `--new-game`. Название сервера, режим игроков, слоты, правила, пароли и порты RCON/админки задаются в `meitou.server.json`, а не в скрипте запуска.',
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsCode,
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 27015 в брандмауэре Windows Defender через PowerShell (от имени администратора). Опциональные RCON и веб-админку держите закрытыми на публичном интерфейсе; правила для роутера или провайдера соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'linux',
      text: 'Вариант C — запуск в Linux без Docker',
    },
    {
      type: 'paragraph',
      text: 'Распакуйте сборку Linux x64 на хост, задайте `KENSHI_PATH` на папку Kenshi и `MEITOU_DATA_DIR` на постоянную папку данных, затем запустите бинарник с `--server --no-gpu --listen 27015` и выбором мира (`--new-game`, `--continue` или `--load <folder>`). Как и в Windows, без выбора мира сервер остаётся в титульном меню с 0 тиков. Скрипт ниже автоматически выбирает `--continue`, если в `$MEITOU_DATA_DIR/save` есть сохранение, иначе `--new-game`; готовый `.sh` с циклом перезапуска после сбоя можно получить в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/).',
    },
    {
      type: 'code',
      filename: 'start_server.sh',
      lang: 'bash',
      code: linuxCode,
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Откройте UDP 27015, а админ-порты держите закрытыми',
    },
    {
      type: 'paragraph',
      text: 'Хаб репликации по умолчанию использует UDP `27015`; TCP включается только при `transport` (или `--transport tcp`), тогда клиенты подключаются через `tcp://host:port`, а файрвол должен разрешать `27015/tcp`. Публичный список серверов (`public` / `--public`) требует UDP; если внешний публичный порт отличается от порта прослушивания (например, проброс Docker или роутера), задайте `publicPort` / `--public-port`. Source RCON (`rconPort`) и веб-админка (`adminPort`) — опциональные TCP-сервисы, которые по умолчанию слушают `127.0.0.1`; не открывайте их в публичный файрвол, используйте SSH-туннель или VPN.',
    },
    {
      type: 'code',
      filename: 'ufw-kenshi.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Откройте порты в обоих файрволах',
      text: 'Локальный `ufw allow` не поможет, если файрвол хостинг-провайдера блокирует UDP 27015. Откройте игровой порт и там, а готовые правила для Windows, ufw, firewalld, iptables и проброса портов на роутере соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Настройте meitou.server.json и правила входа',
    },
    {
      type: 'paragraph',
      text: 'Откройте [генератор meitou.server.json](/ru/kenshi/config-generator/), чтобы собрать конфиг с валидными camelCase-ключами: название сервера, транспорт, режим игроков, лимиты, оффлайн-защита, порты, адреса привязки, папка плагинов и секреты только из файла. Флаги командной строки перекрывают одноимённые ключи JSON, а непустые переменные окружения `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD`, `MEITOU_SERVER_PASSWORD`, `MEITOU_HOST_TOKEN` и `MEITOU_CHAT_TRANSLATION_KEY` перекрывают секреты из файла. Не записывайте в JSON CLI-only флаги `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` или `--stop-with-host`: неизвестные ключи останавливают запуск с кодом 2. Entrypoint внутри Docker всегда передаёт `--listen 27015`, поэтому ключ `listen` в контейнере пропускается.',
    },
    {
      type: 'paragraph',
      text: 'В `v0.53.0` пароль для входа задаётся ключом `serverPassword` в `meitou.server.json` или непустой переменной окружения `MEITOU_SERVER_PASSWORD`; он заменил старый allowlist. Оставьте его пустым для открытого сервера, иначе сообщите пароль игрокам.',
    },
    {
      type: 'paragraph',
      text: 'Правила входа лежат в `<MEITOU_DATA_DIR>/multiplayer/rules.txt` — в Docker `/data/multiplayer/rules.txt` (`./data/multiplayer/rules.txt` на хосте). Файл принимает до 50 правил по 400 символов; строки, начинающиеся с `#`, — комментарии. MeitouClient перечитывает файл на лету без перезапуска, показывает правила при входе и позволяет игрокам вывести их командой `/rules` в чате.',
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'paragraph',
      text: 'Для оценки RAM и vCPU по числу игроков и разбросу отрядов откройте [калькулятор RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/); для Docker Compose, `.bat` и `.sh` используйте [генератор скриптов запуска и Docker](/ru/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'access',
      text: 'Веб-админка, RCON и безопасная остановка',
    },
    {
      type: 'paragraph',
      text: 'Задайте `adminPort` (например, `8080`) вместе с `adminPassword` или `MEITOU_ADMIN_PASSWORD`, чтобы включить веб-дашборд на `http://127.0.0.1:8080/` с логином `admin`. В нём семь вкладок — Overview, Economy, Map, Chat, Players, History и Server — включая скачивание и загрузку сохранений и веб-консоль с теми же командами, что и у Source RCON. HTTP Basic передаёт пароль открытым текстом, поэтому оставьте привязку к loopback и используйте SSH-туннель. В Docker задавайте `"adminBind": "0.0.0.0"` в `meitou.server.json` только если публикуете порт на loopback хоста (`-p 127.0.0.1:8080:8080/tcp`).',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: sshTunnelCode,
    },
    {
      type: 'paragraph',
      text: 'Source RCON запускается только когда сервер слушает порт и заданы и порт (`rconPort`), и пароль (`rconPassword` или `MEITOU_RCON_PASSWORD`). По умолчанию он слушает `127.0.0.1`, принимает клиенты `mcrcon`, `rcon-cli` и панели, поддерживает до 8 одновременных подключений, 5-минутный тайм-аут простоя и блокировку IP на 5 минут после пяти неверных паролей. Используйте тот же SSH-туннель для порта `27020` (или вашего порта) и держите привязку RCON на loopback, если только не публикуете его на loopback хоста в Docker.',
    },
    {
      type: 'paragraph',
      text: 'Сервер автосохраняется каждые 10 минут непаузной игры в `autosave0`–`autosave2` в `<MEITOU_DATA_DIR>/save/`. Перед обслуживанием корректно остановите его: выполните `save`, затем `stop` через Source RCON или вкладку Server веб-дашборда (`stop` сохраняет мир как `shutdown` и корректно завершает работу; `stop --in <minutes> [reason]` добавляет обратный отсчёт). Не полагайтесь на `docker stop` или `docker compose stop` — они посылают SIGTERM, и процесс завершается с кодом 143 без финального сохранения, теряя прогресс с последнего автосохранения.',
    },
    {
      type: 'heading',
      id: 'versions',
      text: 'Совпадение версий и модов сервера и клиентов',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient часто меняет сетевой протокол, поэтому сервер и каждый игрок должны работать на одной версии; этот гайд проверен на `v0.53.0`. В ветке upstream `master` уже расширен диапазон `bossAttackSlots` до `0–5` (по умолчанию `0` в Co-op) и изменены несколько дефолтов режима Co-op, поэтому фиксируйте тег образа (например, `:0.53.0`), пока все клиенты не обновятся. Также проверяется совпадение модов: сервер загружает порядок из `/kenshi/data/mods.cfg` и отклоняет клиентов с другим списком модов, а плагины с `"serverOnly": true` исключены из parity. Устанавливайте и обновляйте сборки игры и моды через **Meitou Launcher** на клиентах и держите файлы сервера идентичными.',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Проверьте первый запуск',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Проверьте логи: должна появиться строка `listening on` (после `hub` идут пробелы выравнивания, поэтому ищите `listening on`), и не должно быть ошибки `cannot listen`. Конфликт порта завершает запуск с кодом 8.',
        'Убедитесь, что UDP-слушатель открыт на хосте и доступен извне по UDP `27015`.',
        'Подключитесь клиентом той же версии MeitouClient и проверьте имя сервера и загрузку мира; ботов можно проверить через `--connect <host:27015> --bots 3`.',
        'Сделайте сохранение, перезапустите контейнер или процесс и убедитесь, что мир из `/data/save/` снова загружается. Если сервер публичный, найдите в логе строку `listing   listed as`.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkCode,
    },
    {
      type: 'paragraph',
      text: 'Первоисточник: официальная страница вики MeitouClient “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), сверенная с `docs/dedicated-server.md`, `server/Dockerfile`, `server/entrypoint.sh` и `ServerConfigFile.cs` в теге `v0.53.0`. Ссылки на связанную официальную документацию — в боковой панели.',
    },
  ],
};

export default content;
