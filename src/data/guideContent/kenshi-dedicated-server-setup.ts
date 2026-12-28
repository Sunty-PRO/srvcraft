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
  '      # Optional secrets - replace values; real secrets are safer in ./data/meitou.server.json:',
  '      # MEITOU_ADMIN_PASSWORD: "use-a-long-random-secret"',
  '      # MEITOU_RCON_PASSWORD: "use-a-long-random-secret"',
  '      # MEITOU_SERVER_PASSWORD: "use-a-long-random-secret"',
  '      # MEITOU_HOST_TOKEN: "use-a-long-random-secret"',
  '      # MEITOU_CHAT_TRANSLATION_KEY: "use-a-long-random-secret"',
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
  'REM Optional secrets - better set them in %MEITOU_DATA_DIR%\\meitou.server.json:',
  'REM set "MEITOU_ADMIN_PASSWORD=use-a-long-random-secret"',
  'REM set "MEITOU_RCON_PASSWORD=use-a-long-random-secret"',
  'REM set "MEITOU_SERVER_PASSWORD=use-a-long-random-secret"',
  'REM World selection: --new-game, --continue or --load <folder>.',
  'REM Auto mode: continue when the save folder has a save directory, otherwise start a new game.',
  'set "WORLD_ARGS=--new-game"',
  'for /f "delims=" %%A in (\'dir /b /ad "%MEITOU_DATA_DIR%\\save" 2^>nul\') do set "WORLD_ARGS=--continue"',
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
  '# Optional secrets - better set them in "$MEITOU_DATA_DIR/meitou.server.json":',
  '# export MEITOU_ADMIN_PASSWORD="use-a-long-random-secret"',
  '# export MEITOU_RCON_PASSWORD="use-a-long-random-secret"',
  '# export MEITOU_SERVER_PASSWORD="use-a-long-random-secret"',
  '# World selection: --new-game, --continue or --load <folder>.',
  '# Auto mode: continue when the save folder has a save directory, otherwise start a new game.',
  'if [ -d "$MEITOU_DATA_DIR/save" ] && [ -n "$(find "$MEITOU_DATA_DIR/save" -mindepth 1 -maxdepth 1 -type d -print -quit 2>/dev/null)" ]; then',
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

const sshTunnelCode = [
  'ssh -L 8080:127.0.0.1:8080 -L 27020:127.0.0.1:27020 user@your-server',
  '# Then open http://127.0.0.1:8080/ and sign in as admin',
].join('\n');

const updateDockerCode = ['docker compose pull', 'docker compose up -d'].join('\n');

const updateBatCode = [
  ':loop',
  'if exist "%SERVER_DIR%update_server.ps1" powershell -NoProfile -ExecutionPolicy Bypass -File "%SERVER_DIR%update_server.ps1"',
  'set "WORLD_ARGS=--new-game"',
  'for /f "delims=" %%A in (\'dir /b /ad "%MEITOU_DATA_DIR%\\save" 2^>nul\') do set "WORLD_ARGS=--continue"',
  '"MeitouClient.exe" --server --no-gpu --listen %LISTEN_PORT% %WORLD_ARGS%',
  'echo Server stopped. Restarting in 5 seconds...',
  'timeout /t 5 /nobreak >nul',
  'goto loop',
].join('\n');

const updateLinuxCode = ['chmod +x MeitouClient', './start_server.sh'].join('\n');

const checkCode = [
  'sudo ss -lunp | grep 27015',
  'docker compose logs -f kenshi | grep -E "listening on|cannot listen|listing"',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Kenshi has no official multiplayer, so community servers run on `MeitouClient`, a community reimplementation of the Kenshi engine. You need your own legal Kenshi install plus the same MeitouClient release on the server and on every player PC. This guide is verified against release `v0.53.0`.',
    },
    {
      type: 'heading',
      id: 'overview',
      text: 'How it works',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Install Kenshi on the server and put the same MeitouClient release on the server and on every client.',
        'Start the server with Docker, the Windows `.bat` or the Linux script; it runs `--server --no-gpu --listen 27015`.',
        'Open UDP `27015` in the host and provider firewall; keep RCON and web admin ports on loopback.',
        'Join from MeitouClient by `IP:27015` or the server list, accept the rules and enter the join password if one is set.',
      ],
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        'A legal copy of **Kenshi** on the server (mounted read-only at `/kenshi` in Docker).',
        'The **same MeitouClient release** on the server and on every player client, plus the same mods and load order.',
        'A host with 2–4 vCPU and 8–12 GB RAM for 4–8 players; 16–32 GB RAM and 4–8 fast cores for larger servers or heavy modpacks.',
        'UDP `27015` open on the host firewall and provider firewall; optional TCP RCON and web admin ports kept on loopback or behind an SSH tunnel or VPN.',
        'For Docker: `./kenshi` with your Kenshi install and a `./data` folder writable by uid `1000` (the container runs as user `ubuntu`).',
      ],
    },
    {
      type: 'heading',
      id: 'paths',
      text: 'Paths and config files',
    },
    {
      type: 'paragraph',
      text: 'Meitou looks for Kenshi in `KENSHI_PATH`, `meitou.local.json` in the working or executable folder, the platform config and automatic Steam detection. On a dedicated server, set `KENSHI_PATH` and `MEITOU_DATA_DIR` explicitly. The server reads `meitou.server.json` from `MEITOU_DATA_DIR`, then the working directory, then the executable folder.',
    },
    {
      type: 'table',
      headers: ['What it is', 'Linux / Docker', 'Windows'],
      rows: [
        [
          'Kenshi game folder',
          '`KENSHI_PATH=/opt/kenshi` (Docker: `/kenshi`, read-only)',
          '`KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`',
        ],
        [
          'Server data folder',
          '`MEITOU_DATA_DIR=/opt/kenshi-server/data` (Docker: `/data`)',
          '`MEITOU_DATA_DIR=C:\\Servers\\Kenshi\\data`',
        ],
        [
          'Server config',
          '`<MEITOU_DATA_DIR>/meitou.server.json` (Docker: `/data/meitou.server.json`)',
          '`<MEITOU_DATA_DIR>\\meitou.server.json`',
        ],
        [
          'Saves, logs and plugins',
          '`<data>/save/`, `<data>/logs/`, `<data>/plugins/`',
          '`<data>\\save\\`, `<data>\\logs\\`, `<data>\\plugins\\`',
        ],
        [
          'Game path hint file',
          '`meitou.local.json` (when `KENSHI_PATH` is unset)',
          '`meitou.local.json` (when `KENSHI_PATH` is unset)',
        ],
        [
          'Mod load order',
          '`/kenshi/data/mods.cfg`',
          '`%KENSHI_PATH%\\data\\mods.cfg`',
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
      text: 'To use your own settings, put `meitou.server.json` in `./data` before the first start (build it in the [meitou.server.json Generator](/en/kenshi/config-generator/)); without the file the server starts with defaults.',
    },
    {
      type: 'paragraph',
      text: 'Every release publishes a headless Linux image as `ghcr.io/vlcekm/meitou-server:<version>`, plus `:latest` and `:nightly`. Pin a release tag such as `:0.53.0` so the server and clients match.',
    },
    {
      type: 'paragraph',
      text: '`entrypoint.sh` always starts with `--server --no-gpu --listen 27015` and adds `--continue` when `/data/save` has a save, otherwise `--new-game`. Saves, config, caches, plugins and logs live in `/data`, while Kenshi is mounted read-only at `/kenshi`.',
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
      text: 'The container runs as `ubuntu` (uid 1000). If the host folder mounted on `/data` is not writable by that uid, saves, logs and plugins fail to write. Run `sudo chown -R 1000:1000 ./data` before the first start.',
    },
    {
      type: 'paragraph',
      text: 'Build the config in the [meitou.server.json Generator](/en/kenshi/config-generator/) and the Compose file in the [Start Script & Docker Generator](/en/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option B — Windows (.bat, PowerShell and firewall)',
    },
    {
      type: 'paragraph',
      text: 'To use your own settings, put `meitou.server.json` in `%MEITOU_DATA_DIR%` first (build it in the [meitou.server.json Generator](/en/kenshi/config-generator/)); without the file the server starts with defaults.',
    },
    {
      type: 'paragraph',
      text: 'Download the Windows x64 build from MeitouClient releases and unpack it into `C:\\Servers\\Kenshi` next to a writable `data` folder. Set `KENSHI_PATH` to your Kenshi folder and `MEITOU_DATA_DIR` to the data folder; the server reads `%MEITOU_DATA_DIR%\\meitou.server.json` and stores saves in `%MEITOU_DATA_DIR%\\save\\`. Server name, mode, slots, rules, passwords and admin ports belong in `meitou.server.json`, not in the launcher.',
    },
    {
      type: 'paragraph',
      text: 'A server also needs a world choice: `--new-game` (optionally with a start name), `--continue` or `--load <folder>`. Without it the process listens on the port but stays in the main game menu with 0 ticks. The `.bat` below mirrors the Docker entrypoint: it picks `--continue` when `data\\save` has a save directory and `--new-game` otherwise.',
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
      text: 'To use your own settings, put `meitou.server.json` in `$MEITOU_DATA_DIR` first (build it in the [meitou.server.json Generator](/en/kenshi/config-generator/)); without the file the server starts with defaults.',
    },
    {
      type: 'paragraph',
      text: 'Unpack the Linux x64 release on the host, set `KENSHI_PATH` to the Kenshi folder and `MEITOU_DATA_DIR` to a persistent data folder, then run the script. It checks `$MEITOU_DATA_DIR/save` with `find` to pick `--continue` or `--new-game`; without a world choice the server stays in the main game menu with 0 ticks. For a crash-restart loop use the generated `.sh` from the [Start Script & Docker Generator](/en/kenshi/start-script-generator/).',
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
      text: 'The replication hub uses UDP `27015` by default; it switches to TCP only when you set `transport` to `"tcp"` (or pass `--transport tcp`), and then clients join via `tcp://host:port`. Public listing (`public` / `--public`) works only over UDP; when the external port differs from the listen port, set `publicPort` / `--public-port`.',
    },
    {
      type: 'paragraph',
      text: 'Source RCON (`rconPort`) and the web admin dashboard (`adminPort`) are optional TCP services that bind `127.0.0.1` by default. Leave them closed on the public firewall and use an SSH tunnel or VPN.',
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
      text: 'Open the [meitou.server.json Generator](/en/kenshi/config-generator/) to build the config with valid camelCase keys: server name, transport, player mode, player limits, offline protection, ports, binds, plugins folder and file-only secrets. Command-line flags override matching JSON keys, and non-empty `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD`, `MEITOU_SERVER_PASSWORD`, `MEITOU_HOST_TOKEN` and `MEITOU_CHAT_TRANSLATION_KEY` override file secrets. Never put CLI-only flags such as `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` or `--stop-with-host` into the JSON: unknown keys stop startup with exit code 2.',
    },
    {
      type: 'paragraph',
      text: 'Inside Docker the entrypoint always passes `--listen 27015`, so the `listen` key is skipped in the container. The join password is set with `serverPassword` in `meitou.server.json` or a non-empty `MEITOU_SERVER_PASSWORD` environment variable; leave it empty for an open server, otherwise share the password with your players.',
    },
    {
      type: 'paragraph',
      text: 'Join rules live in `<MEITOU_DATA_DIR>/multiplayer/rules.txt` (`./data/multiplayer/rules.txt` in Docker). The file accepts up to 50 rules of up to 400 characters each, and lines starting with `#` are comments. MeitouClient re-reads it on the fly, shows the rules on join and lets players list them with `/rules`.',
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
      text: 'For a RAM and vCPU estimate by player count and squad spread, use the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/).',
    },
    {
      type: 'heading',
      id: 'access',
      text: 'Web dashboard, RCON and safe shutdown',
    },
    {
      type: 'paragraph',
      text: 'Set `adminPort` (for example `8080`) together with `adminPassword` or `MEITOU_ADMIN_PASSWORD` to enable the web dashboard at `http://127.0.0.1:8080/` with username `admin`. It has seven tabs — Overview, Economy, Map, Chat, Players, History and Server — including save download/upload and a web console that runs the same commands as RCON. HTTP Basic sends credentials in clear text, so keep the default loopback bind and use an SSH tunnel; in Docker set `"adminBind": "0.0.0.0"` only when publishing to host loopback (`-p 127.0.0.1:8080:8080/tcp`).',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: sshTunnelCode,
    },
    {
      type: 'paragraph',
      text: 'Source RCON starts only when the server is listening and both a port (`rconPort`) and a password (`rconPassword` or `MEITOU_RCON_PASSWORD`) are set. It binds `127.0.0.1` by default, works with `mcrcon`, `rcon-cli` and panel clients, allows up to 8 connections with a 5-minute idle timeout and locks an IP for 5 minutes after five wrong passwords. Tunnel port `27020` (or your custom port) the same way and keep the bind on loopback unless you publish it only to host loopback in Docker.',
    },
    {
      type: 'paragraph',
      text: 'The server autosaves every 10 minutes of active play (not paused) as `autosave0`–`autosave2` in `<MEITOU_DATA_DIR>/save/`. Before maintenance, run `save` and then `stop` through Source RCON or the Server tab in the web dashboard: `stop` saves the world as `shutdown` and exits cleanly, and `stop --in <minutes> [reason]` adds a countdown. Do not use `docker stop` or `docker compose stop` for maintenance: they send SIGTERM, the process exits with code 143 without a final save, and progress since the last autosave is lost.',
    },
    {
      type: 'heading',
      id: 'versions',
      text: 'Match versions and mods between server and clients',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient changes its multiplayer protocol often, so the server and every player must run the same release; pin the server image to a tag such as `:0.53.0`. Mod parity is enforced as well: the server reads its load order from `/kenshi/data/mods.cfg` and refuses clients with a different mod list, while plugins marked `"serverOnly": true` are not checked against clients. Install and update game builds and mods through **Meitou Launcher** on clients and keep the server files identical.',
    },
    {
      type: 'heading',
      id: 'update',
      text: 'Updating the server',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Warn players and stop the server safely: run `save` and then `stop` through RCON or the web dashboard.',
        'Back up the whole data folder: `./data` in Docker or `%MEITOU_DATA_DIR%` on Windows and Linux.',
        'Update player clients through Meitou Launcher on the same day so the versions match.',
      ],
    },
    {
      type: 'paragraph',
      text: '**Docker (Linux).** Change the image tag in `docker-compose.yml` to the new release tag (for example from `:0.53.0` to the next release) and pull it. Do not stay on `:latest` if you need version control.',
    },
    {
      type: 'code',
      filename: 'update-docker.sh',
      lang: 'bash',
      code: updateDockerCode,
    },
    {
      type: 'paragraph',
      text: '**Windows (manual, recommended).** Download the new Windows x64 build from the MeitouClient releases page and unpack it over the server folder without deleting `data` (`meitou.server.json` and `save\\`), then run `start_server.bat` again.',
    },
    {
      type: 'paragraph',
      text: '**Windows (optional auto-update with your own script).** `update_server.ps1` is your own script and is not included in MeitouClient releases. The hook below runs it only when the file exists and re-checks `WORLD_ARGS` on every loop; keep in mind that the server may update before your players do.',
    },
    {
      type: 'code',
      filename: 'update-loop.bat',
      lang: 'bat',
      code: updateBatCode,
    },
    {
      type: 'paragraph',
      text: '**Linux without Docker.** Unpack the new Linux x64 release over the binaries without touching `MEITOU_DATA_DIR`, make sure `MeitouClient` is executable and start `start_server.sh` again.',
    },
    {
      type: 'code',
      filename: 'update-linux.sh',
      lang: 'bash',
      code: updateLinuxCode,
    },
    {
      type: 'paragraph',
      text: '**Check after updating:** search the logs for `listening on`, join with a client of the same version and load the latest save.',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Check the launch and connect',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Search the logs for `listening on` (there are alignment spaces after `hub`) and make sure no `cannot listen` error appears. A port conflict exits with code 8.',
        'Confirm the UDP listener is open on the host and reachable from outside on UDP `27015`.',
        'Join in MeitouClient: use direct connect to `IP:27015`, or pick the server in the server list when `public` is enabled. Enter the join password if set and accept the rules from `rules.txt`; bots can be tested with `--connect <host:27015> --bots 3`.',
        'Save once, restart the container or process and confirm the latest world loads from `/data/save/`. If the server is public, check for `listing   listed as` in the log.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkCode,
    },
    {
      type: 'heading',
      id: 'details',
      text: 'Useful details',
    },
    {
      type: 'list',
      items: [
        'Direct `--server` launches enable tiered compilation, dynamic PGO and a 32 MB Gen0 budget per heap, and restart once automatically if `DOTNET_TieredCompilation`, `DOTNET_TieredPGO` and `DOTNET_GCgen0MaxBudget` are unset. Set them yourself to skip that restart, or set them to `0` to opt out.',
        'Each log is trimmed to its last 160 MiB after it passes 200 MiB; set `MEITOU_LOG_CAP_MB` to change the cap. Logs also go to `docker logs`.',
        'Self-contained releases bundle ASP.NET Core 11, so the web dashboard works without installing .NET; only framework-dependent builds need the .NET 11 / ASP.NET Core 11 runtime.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Primary source: the official MeitouClient wiki page “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), cross-checked with `docs/dedicated-server.md`, `server/Dockerfile`, `server/entrypoint.sh` and `ServerConfigFile.cs` in the `v0.53.0` tag. Related official docs are linked in the sidebar.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'У Kenshi нет официального мультиплеера, поэтому серверы сообщества работают на `MeitouClient` — открытой реализации движка Kenshi. Нужна своя легальная копия Kenshi и одинаковая версия MeitouClient на сервере и у всех игроков. Гайд проверен на релизе `v0.53.0`.',
    },
    {
      type: 'heading',
      id: 'overview',
      text: 'Как это работает',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Установите Kenshi на сервер и поставьте одинаковую версию MeitouClient на сервер и всем клиентам.',
        'Запустите сервер через Docker, `.bat` для Windows или скрипт для Linux: он работает с `--server --no-gpu --listen 27015`.',
        'Откройте UDP `27015` в файрволе хоста и провайдера; порты RCON и веб-админки держите на loopback.',
        'Подключитесь из MeitouClient по `IP:27015` или через список серверов, примите правила и введите пароль входа, если он задан.',
      ],
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Легальная копия **Kenshi** на сервере (в Docker монтируется только для чтения в `/kenshi`).',
        '**Одинаковая версия MeitouClient** на сервере и у всех игроков, а также одинаковые моды и порядок загрузки.',
        'Хост с 2–4 vCPU и 8–12 ГБ RAM на 4–8 игроков; 16–32 ГБ RAM и 4–8 быстрых ядер для больших серверов или тяжёлых модпаков.',
        'Открытый UDP `27015` в файрволе хоста и провайдера; опциональные TCP-порты RCON и веб-админки держите на loopback или за SSH-туннелем/VPN.',
        'Для Docker: папка `./kenshi` с установленной Kenshi и папка `./data`, доступная на запись uid `1000` (контейнер работает от пользователя `ubuntu`).',
      ],
    },
    {
      type: 'heading',
      id: 'paths',
      text: 'Пути и конфиги',
    },
    {
      type: 'paragraph',
      text: 'Meitou ищет Kenshi в `KENSHI_PATH`, в `meitou.local.json` в рабочей папке или рядом с исполняемым файлом, в конфиге платформы, а затем автоматически через Steam. На выделенном сервере задайте `KENSHI_PATH` и `MEITOU_DATA_DIR` явно. Сервер читает `meitou.server.json` из `MEITOU_DATA_DIR`, затем из рабочей папки, затем рядом с исполняемым файлом.',
    },
    {
      type: 'table',
      headers: ['Что это', 'Linux / Docker', 'Windows'],
      rows: [
        [
          'Папка с игрой Kenshi',
          '`KENSHI_PATH=/opt/kenshi` (Docker: `/kenshi`, только для чтения)',
          '`KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`',
        ],
        [
          'Папка данных сервера',
          '`MEITOU_DATA_DIR=/opt/kenshi-server/data` (Docker: `/data`)',
          '`MEITOU_DATA_DIR=C:\\Servers\\Kenshi\\data`',
        ],
        [
          'Конфиг сервера',
          '`<MEITOU_DATA_DIR>/meitou.server.json` (Docker: `/data/meitou.server.json`)',
          '`<MEITOU_DATA_DIR>\\meitou.server.json`',
        ],
        [
          'Сохранения, логи и плагины',
          '`<data>/save/`, `<data>/logs/`, `<data>/plugins/`',
          '`<data>\\save\\`, `<data>\\logs\\`, `<data>\\plugins\\`',
        ],
        [
          'Файл с путём к игре',
          '`meitou.local.json` (если `KENSHI_PATH` не задан)',
          '`meitou.local.json` (если `KENSHI_PATH` не задан)',
        ],
        [
          'Порядок загрузки модов',
          '`/kenshi/data/mods.cfg`',
          '`%KENSHI_PATH%\\data\\mods.cfg`',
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
      text: 'Чтобы использовать свои настройки, заранее положите `meitou.server.json` в `./data` (соберите его в [генераторе meitou.server.json](/ru/kenshi/config-generator/)); без файла сервер запустится с настройками по умолчанию.',
    },
    {
      type: 'paragraph',
      text: 'Каждый релиз публикует headless Linux-образ `ghcr.io/vlcekm/meitou-server:<версия>`, а также теги `:latest` и `:nightly`. Зафиксируйте релизный тег, например `:0.53.0`, чтобы сервер и клиенты совпадали.',
    },
    {
      type: 'paragraph',
      text: '`entrypoint.sh` всегда запускает сервер с `--server --no-gpu --listen 27015` и добавляет `--continue`, если в `/data/save` есть сохранение, иначе `--new-game`. Сохранения, конфиг, кэши, плагины и логи лежат в `/data`, а Kenshi монтируется только для чтения в `/kenshi`.',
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
      text: 'Соберите конфиг в [генераторе meitou.server.json](/ru/kenshi/config-generator/), а Compose-файл — в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант B — Windows (.bat, PowerShell и файрвол)',
    },
    {
      type: 'paragraph',
      text: 'Чтобы использовать свои настройки, заранее положите `meitou.server.json` в `%MEITOU_DATA_DIR%` (соберите его в [генераторе meitou.server.json](/ru/kenshi/config-generator/)); без файла сервер запустится с настройками по умолчанию.',
    },
    {
      type: 'paragraph',
      text: 'Скачайте сборку Windows x64 со страницы релизов MeitouClient и распакуйте её в `C:\\Servers\\Kenshi` рядом с доступной на запись папкой `data`. Укажите в `KENSHI_PATH` путь к папке Kenshi, а в `MEITOU_DATA_DIR` — путь к папке данных; сервер прочитает `%MEITOU_DATA_DIR%\\meitou.server.json` и сложит сохранения в `%MEITOU_DATA_DIR%\\save\\`. Название сервера, режим, лимит игроков, правила, пароли и порты админки задаются в `meitou.server.json`, а не в скрипте запуска.',
    },
    {
      type: 'paragraph',
      text: 'Серверу нужен выбор мира: `--new-game` (необязательно с названием старта), `--continue` или `--load <folder>`. Без него процесс слушает порт, но остаётся в главном меню игры с 0 тиков. Пример `.bat` ниже повторяет поведение Docker entrypoint: выбирает `--continue`, если в `data\\save` есть папка сохранения, иначе `--new-game`.',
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
      text: 'Чтобы использовать свои настройки, заранее положите `meitou.server.json` в `$MEITOU_DATA_DIR` (соберите его в [генераторе meitou.server.json](/ru/kenshi/config-generator/)); без файла сервер запустится с настройками по умолчанию.',
    },
    {
      type: 'paragraph',
      text: 'Распакуйте сборку Linux x64 на хост, укажите в `KENSHI_PATH` путь к папке Kenshi, а в `MEITOU_DATA_DIR` — путь к постоянной папке данных, затем запустите скрипт. Он проверяет `$MEITOU_DATA_DIR/save` через `find` и выбирает `--continue` или `--new-game`; без выбора мира сервер остаётся в главном меню игры с 0 тиков. Готовый `.sh` с циклом перезапуска после сбоя можно получить в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/).',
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
      text: 'Хаб репликации по умолчанию использует UDP `27015`; TCP включается только при `transport: "tcp"` (или `--transport tcp`), тогда клиенты подключаются через `tcp://host:port`. Публичный список (`public` / `--public`) работает только по UDP; если внешний порт отличается от порта прослушивания, задайте `publicPort` / `--public-port`.',
    },
    {
      type: 'paragraph',
      text: 'Source RCON (`rconPort`) и веб-админка (`adminPort`) — опциональные TCP-сервисы, которые по умолчанию слушают `127.0.0.1`. Не открывайте их в публичный файрвол, используйте SSH-туннель или VPN.',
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
      text: 'Откройте [генератор meitou.server.json](/ru/kenshi/config-generator/), чтобы собрать конфиг с валидными camelCase-ключами: название сервера, транспорт, режим игроков, лимиты, оффлайн-защита, порты, адреса привязки, папка плагинов и секреты только из файла. Флаги командной строки перекрывают одноимённые ключи JSON, а непустые переменные `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD`, `MEITOU_SERVER_PASSWORD`, `MEITOU_HOST_TOKEN` и `MEITOU_CHAT_TRANSLATION_KEY` перекрывают секреты из файла. Не записывайте в JSON CLI-only флаги `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` или `--stop-with-host`: неизвестные ключи останавливают запуск с кодом 2.',
    },
    {
      type: 'paragraph',
      text: 'Внутри Docker entrypoint всегда передаёт `--listen 27015`, поэтому ключ `listen` в контейнере пропускается. Пароль входа задаётся ключом `serverPassword` в `meitou.server.json` или непустой переменной `MEITOU_SERVER_PASSWORD`; оставьте его пустым для открытого сервера, иначе сообщите пароль игрокам.',
    },
    {
      type: 'paragraph',
      text: 'Правила входа лежат в `<MEITOU_DATA_DIR>/multiplayer/rules.txt` (в Docker — `./data/multiplayer/rules.txt`). Файл принимает до 50 правил по 400 символов, строки с `#` — комментарии. MeitouClient перечитывает его на лету, показывает правила при входе и позволяет игрокам вывести их командой `/rules`.',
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
      text: 'Для оценки RAM и vCPU по числу игроков и разбросу отрядов откройте [калькулятор RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/).',
    },
    {
      type: 'heading',
      id: 'access',
      text: 'Веб-админка, RCON и безопасная остановка',
    },
    {
      type: 'paragraph',
      text: 'Задайте `adminPort` (например, `8080`) вместе с `adminPassword` или `MEITOU_ADMIN_PASSWORD`, чтобы включить веб-дашборд на `http://127.0.0.1:8080/` с логином `admin`. В нём семь вкладок — Overview, Economy, Map, Chat, Players, History и Server — включая скачивание и загрузку сохранений и веб-консоль с теми же командами, что у RCON. HTTP Basic передаёт пароль открытым текстом, поэтому оставьте привязку к loopback и используйте SSH-туннель; в Docker задавайте `"adminBind": "0.0.0.0"` только при публикации на loopback хоста (`-p 127.0.0.1:8080:8080/tcp`).',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: sshTunnelCode,
    },
    {
      type: 'paragraph',
      text: 'Source RCON запускается только когда сервер слушает порт и заданы и порт (`rconPort`), и пароль (`rconPassword` или `MEITOU_RCON_PASSWORD`). По умолчанию он слушает `127.0.0.1`, работает с `mcrcon`, `rcon-cli` и панелями, допускает до 8 подключений с 5-минутным тайм-аутом простоя и блокирует IP на 5 минут после пяти неверных паролей. Пробросьте порт `27020` (или ваш порт) тем же SSH-туннелем и держите привязку на loopback, если только не публикуете его на loopback хоста в Docker.',
    },
    {
      type: 'paragraph',
      text: 'Сервер автосохраняется каждые 10 минут активной игры (не на паузе) в `autosave0`–`autosave2` в `<MEITOU_DATA_DIR>/save/`. Перед обслуживанием выполните `save`, затем `stop` через Source RCON или вкладку Server веб-дашборда: `stop` сохраняет мир как `shutdown` и корректно завершает работу, а `stop --in <minutes> [reason]` добавляет обратный отсчёт. Не используйте для обслуживания `docker stop` или `docker compose stop`: они посылают SIGTERM, процесс завершается с кодом 143 без финального сохранения, и прогресс с последнего автосохранения теряется.',
    },
    {
      type: 'heading',
      id: 'versions',
      text: 'Совпадение версий и модов сервера и клиентов',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient часто меняет сетевой протокол, поэтому сервер и каждый игрок должны работать на одной версии; фиксируйте тег образа, например `:0.53.0`. Также проверяется совпадение модов: сервер берёт порядок загрузки из `/kenshi/data/mods.cfg` и отклоняет клиентов с другим списком модов, а плагины с `"serverOnly": true` не проверяются на совпадение у клиентов. Устанавливайте и обновляйте сборки игры и моды через **Meitou Launcher** на клиентах и держите файлы сервера идентичными.',
    },
    {
      type: 'heading',
      id: 'update',
      text: 'Как обновлять сервер',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Предупредите игроков и корректно остановите сервер: выполните `save`, затем `stop` через RCON или веб-админку.',
        'Сделайте бэкап всей папки данных: `./data` в Docker или `%MEITOU_DATA_DIR%` в Windows и Linux.',
        'Обновите клиенты игроков через Meitou Launcher в тот же день, чтобы версии совпадали.',
      ],
    },
    {
      type: 'paragraph',
      text: '**Docker (Linux).** Смените тег образа в `docker-compose.yml` на новый релизный тег (например, с `:0.53.0` на следующий релиз) и скачайте образ. Не оставляйте `:latest`, если нужен контроль версии.',
    },
    {
      type: 'code',
      filename: 'update-docker.sh',
      lang: 'bash',
      code: updateDockerCode,
    },
    {
      type: 'paragraph',
      text: '**Windows (вручную, рекомендуется).** Скачайте свежую сборку Windows x64 со страницы релизов MeitouClient и распакуйте её поверх папки сервера, не удаляя `data` (`meitou.server.json` и `save\\`), затем снова запустите `start_server.bat`.',
    },
    {
      type: 'paragraph',
      text: '**Windows (необязательно — автообновление через свой скрипт).** `update_server.ps1` — ваш собственный скрипт, в релиз MeitouClient он не входит. Хук ниже вызывает его, только если файл существует, и заново проверяет `WORLD_ARGS` на каждом круге цикла; помните, что сервер может обновиться раньше игроков.',
    },
    {
      type: 'code',
      filename: 'update-loop.bat',
      lang: 'bat',
      code: updateBatCode,
    },
    {
      type: 'paragraph',
      text: '**Linux без Docker.** Распакуйте свежий релиз Linux x64 поверх бинарников, не трогая `MEITOU_DATA_DIR`, проверьте `chmod +x MeitouClient` и снова запустите `start_server.sh`.',
    },
    {
      type: 'code',
      filename: 'update-linux.sh',
      lang: 'bash',
      code: updateLinuxCode,
    },
    {
      type: 'paragraph',
      text: '**Проверка после обновления:** найдите в логах `listening on`, войдите клиентом той же версии и загрузите последнее сохранение.',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Проверьте запуск и подключение',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Найдите в логах строку `listening on` (после `hub` идут пробелы выравнивания) и убедитесь, что нет ошибки `cannot listen`. Конфликт порта завершает запуск с кодом 8.',
        'Убедитесь, что UDP-слушатель открыт на хосте и доступен извне по UDP `27015`.',
        'Подключитесь в MeitouClient: напрямую по `IP:27015` или выберите сервер в списке серверов, если включён `public`. Введите пароль входа, если он задан, и примите правила из `rules.txt`; ботов можно проверить через `--connect <host:27015> --bots 3`.',
        'Сделайте сохранение, перезапустите контейнер или процесс и убедитесь, что последний мир загружается из `/data/save/`. Если сервер публичный, найдите в логе строку `listing   listed as`.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkCode,
    },
    {
      type: 'heading',
      id: 'details',
      text: 'Полезные нюансы',
    },
    {
      type: 'list',
      items: [
        'Прямой запуск с `--server` включает tiered compilation, dynamic PGO и бюджет Gen0 32 МБ на кучу и один раз перезапускается, если переменные `DOTNET_TieredCompilation`, `DOTNET_TieredPGO` и `DOTNET_GCgen0MaxBudget` не заданы. Задайте их сами, чтобы пропустить перезапуск, или установите `0`, чтобы отключить.',
        'Каждый лог обрезается до последних 160 МиБ после превышения 200 МиБ; лимит меняет `MEITOU_LOG_CAP_MB`. Логи также идут в `docker logs`.',
        'Self-contained релизы включают ASP.NET Core 11, поэтому веб-админка работает без установки .NET; внешний runtime .NET 11 / ASP.NET Core 11 нужен только framework-dependent сборкам.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Первоисточник: официальная страница вики MeitouClient “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), сверенная с `docs/dedicated-server.md`, `server/Dockerfile`, `server/entrypoint.sh` и `ServerConfigFile.cs` в теге `v0.53.0`. Ссылки на связанную официальную документацию — в боковой панели.',
    },
  ],
};

export default content;
