import type { GuideContent } from '../guides';

const dockerComposeCode = [
  '# entrypoint.sh already starts --server --no-gpu --listen 27015 and adds',
  '# --continue (existing save in /data/save) or --new-game automatically.',
  'services:',
  '  kenshi:',
  '    image: ghcr.io/vlcekm/meitou-server:0.53.0',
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

const dockerRunCode = [
  'mkdir -p kenshi data',
  '# Put your own Kenshi install files in ./kenshi and make ./data writable by uid 1000',
  'docker compose up -d',
  'docker compose logs -f kenshi',
].join('\n');

const windowsCode = [
  '@echo off',
  'cd /d "%~dp0"',
  'set "KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi"',
  'set "MEITOU_DATA_DIR=%~dp0data"',
  'set "MEITOU_ADMIN_PASSWORD=change-me"',
  'REM World selection: --new-game, --continue or --load <folder>. Auto: continue if a save exists.',
  'set "WORLD_ARGS=--new-game"',
  'for /f "delims=" %%A in (\'dir /b /a "%MEITOU_DATA_DIR%\\save" 2^>nul\') do set "WORLD_ARGS=--continue"',
  'MeitouClient.exe --server --no-gpu --listen 27015 %WORLD_ARGS% --server-name "SrvCraft Kenshi" --player-mode clans --max-players 8',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Kenshi MeitouClient UDP 27015" -Direction Inbound -Protocol UDP -LocalPort 27015 -Action Allow',
].join('\n');

const linuxCode = [
  'export KENSHI_PATH=/opt/kenshi',
  'export MEITOU_DATA_DIR=/opt/kenshi-server/data',
  'export MEITOU_ADMIN_PASSWORD=change-me',
  '# World selection: --new-game, --continue or --load <folder>. Auto: continue if a save exists.',
  'WORLD_ARGS=(--new-game)',
  'if [ -d "$MEITOU_DATA_DIR/save" ] && [ -n "$(ls -A "$MEITOU_DATA_DIR/save" 2>/dev/null)" ]; then',
  '  WORLD_ARGS=(--continue)',
  'fi',
  './MeitouClient --server --no-gpu --listen 27015 \\',
  '  --server-name "SrvCraft Kenshi" --player-mode clans --max-players 8 \\',
  '  "${WORLD_ARGS[@]}"',
].join('\n');

const ufwCode = [
  "sudo ufw allow 27015/udp comment 'Kenshi MeitouClient game'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkCode = [
  "sudo ss -lunp | grep 27015",
  'docker compose logs -f kenshi | grep -E "listening on|rcon|admin"',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Kenshi has no official multiplayer, so community servers run on `MeitouClient` — an open-source reimplementation of the Kenshi engine in C#/.NET. Its dedicated server starts as `MeitouClient --server --no-gpu --listen 27015` and listens on UDP `27015` by default. MeitouClient ships no game assets: you need your own installed copy of Kenshi on the server. This guide gets a clean first boot on Docker, Windows or Linux and is verified on release `v0.53.0`; pin the same build on server and clients.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'A legal copy of **Kenshi** installed on the server (mounted at `/kenshi` in Docker).',
        'The **same MeitouClient release** on the server and on every player client. Multiplayer protocol updates are frequent and clients must match the server build.',
        'A host with 2–4 vCPU and 8–12 GB RAM for 4–8 players; 16–32 GB and 4–8 fast vCPU for larger servers or heavy modpacks.',
        'UDP `27015` open on the host firewall and provider firewall; optional TCP RCON and web admin ports kept on loopback or behind SSH/VPN.',
        'For Docker: `./kenshi` with your Kenshi install and a `./data` folder writable by uid `1000` (the container runs as user `ubuntu`).',
      ],
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Option A — Docker Compose (Linux, recommended)',
    },
    {
      type: 'paragraph',
      text: 'Every release publishes a headless Linux image to GHCR as `ghcr.io/vlcekm/meitou-server:<version>`, with moving tags `:latest` and `:nightly`. Pin a release tag such as `:0.53.0` so server and clients match. The image `entrypoint.sh` always starts with `--server --no-gpu --listen 27015` and automatically adds `--continue` when `/data/save` contains a save, otherwise `--new-game`; extra flags go after the image name. Saves, logs, plugins and `meitou.server.json` live in the `/data` volume and Kenshi is read from `/kenshi` read-only; configure server name, slots, world rules and admin ports in `meitou.server.json`.',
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
      text: 'The container runs as `ubuntu` (uid 1000). If a host folder mounted on `/data` is not writable by that uid, saves and logs fail to write. Run `sudo chown -R 1000:1000 ./data` before the first start.',
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option B — Windows setup: MeitouClient, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, download the Windows build from the MeitouClient releases page, unzip it into `C:\\Servers\\Kenshi` and keep `MeitouClient.exe` there with a writable `data` subfolder. `KENSHI_PATH` points at your installed Kenshi folder (for example `C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`); if it is unset, MeitouClient also detects Steam installs. The server reads `meitou.server.json` from the data folder (`C:\\Servers\\Kenshi\\data\\meitou.server.json`) and stores saves in `C:\\Servers\\Kenshi\\data\\save\\`. MeitouClient is a C#/.NET 11 application: release zips are self-contained and already include ASP.NET Core 11 (the web admin dashboard works without installing a runtime); only framework-dependent builds need the .NET 11 / ASP.NET Core 11 runtime. A dedicated server also needs a world selection: `--new-game` (optionally with a start name), `--continue` or `--load <folder>`; without it the server listens on the port but stays in the title menu with 0 ticks. The example below picks `--continue` when `data\\save` already has a save and `--new-game` otherwise, matching the Docker entrypoint. Generate a ready `.bat` with `--listen`, paths, world selection and restart loop from the [Kenshi Start Script & Docker Generator](/en/kenshi/start-script-generator/) (choose the Windows `.bat` tab); server options live in the [meitou.server.json Generator](/en/kenshi/config-generator/).',
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsCode,
    },
    {
      type: 'paragraph',
      text: 'Compare the Linux and Windows paths for game files, `meitou.server.json`, saves and mods:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        [
          'Kenshi game files: `/opt/kenshi` (Docker `/kenshi` read-only)',
          'Kenshi game files: `C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`',
        ],
        [
          'Server files: `/opt/kenshi-server/MeitouClient`',
          'Server files: `C:\\Servers\\Kenshi\\MeitouClient.exe`',
        ],
        [
          'Config: `/opt/kenshi-server/data/meitou.server.json` (Docker `/data/meitou.server.json`)',
          'Config: `C:\\Servers\\Kenshi\\data\\meitou.server.json`',
        ],
        [
          'Saves, logs and plugins: `/opt/kenshi-server/data/save/`, `logs/`, `plugins/`',
          'Saves, logs and plugins: `C:\\Servers\\Kenshi\\data\\save\\`, `logs\\`, `plugins\\`',
        ],
        [
          'Mods load order: `/kenshi/data/mods.cfg`',
          'Mods load order: `%KENSHI_PATH%\\data\\mods.cfg`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open UDP 27015 in Windows Defender Firewall with PowerShell (run as Administrator), keep optional RCON and web admin ports closed, then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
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
      text: 'Option C — Linux launcher',
    },
    {
      type: 'paragraph',
      text: 'On a Linux host without Docker, unpack the Linux x64 release, set `KENSHI_PATH` to the Kenshi install folder and `MEITOU_DATA_DIR` to a persistent data folder, then run the server binary with `--server --no-gpu --listen 27015` plus `--new-game`, `--continue` or `--load <folder>`. Without a world selection the server listens on the port but stays in the title menu with 0 ticks. The example below auto-selects `--continue` when `$MEITOU_DATA_DIR/save` has a save and `--new-game` otherwise, like the Docker entrypoint. Use the generated `.sh` script if you want a crash-restart loop and consistent paths.',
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
      text: 'The replication hub uses UDP `27015` by default (TCP only if you pass `--transport tcp`). Public server listing (`--public`) also requires UDP. Source RCON (`--rcon-port`) and the web admin dashboard (`--admin-port`) are optional TCP services that bind `127.0.0.1` by default — leave them closed on the public firewall and use an SSH tunnel or VPN.',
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
      text: 'A local `ufw allow` does not help if your hosting provider firewall blocks UDP 27015. Open the game port there as well, and build matching Windows, ufw, firewalld, iptables and router-forwarding rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure meitou.server.json and size the host',
    },
    {
      type: 'paragraph',
      text: 'The dedicated server reads `meitou.server.json` from the data folder (`MEITOU_DATA_DIR`), then the working directory, then the executable folder. In Docker that is `/data/meitou.server.json` (`./data/meitou.server.json` on the host). Any flag passed on the command line overrides the matching JSON key (except world-selection flags, which are CLI-only), and non-empty `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD`, `MEITOU_SERVER_PASSWORD`, `MEITOU_HOST_TOKEN` or `MEITOU_CHAT_TRANSLATION_KEY` environment variables override the file secrets. Do not put CLI-only flags such as `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` or `--stop-with-host` in the JSON: unknown keys stop startup with exit code 2. Generate both files without typos:',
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
      text: 'Need a RAM and vCPU estimate for your player count and spread-out squads? Use the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/). To build the JSON file, use the [meitou.server.json Generator](/en/kenshi/config-generator/); for Docker Compose, `.bat` or `.sh` files use the [Start Script & Docker Generator](/en/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'rules',
      text: 'Server password, join rules and safe shutdown',
    },
    {
      type: 'paragraph',
      text: 'In `v0.53.0` the join password is set by `serverPassword` in `meitou.server.json` or by the non-empty `MEITOU_SERVER_PASSWORD` environment variable; it replaced the old allowlist. Leave it empty for an open server, otherwise share the password with your players.',
    },
    {
      type: 'paragraph',
      text: 'Join rules live in `<data>/multiplayer/rules.txt` — in Docker `/data/multiplayer/rules.txt` (`./data/multiplayer/rules.txt` on the host). The file accepts up to 50 rules of up to 400 characters each; lines starting with `#` are comments. MeitouClient re-reads the file on the fly without a restart, shows the rules on join and lets players list them with `/rules` in chat.',
    },
    {
      type: 'paragraph',
      text: 'The server autosaves every 10 minutes of unpaused play as `autosave0`–`autosave2` in `<data>/save/`. Before maintenance, stop it gracefully with `save` and then `stop` through Source RCON or the web dashboard Server tab; do not rely on `docker stop` or `docker compose stop`. Those send SIGTERM and the process exits with code 143 without a final save, losing progress since the last autosave.',
    },
    {
      type: 'paragraph',
      text: 'RCON and the web admin dashboard bind `127.0.0.1` by default. Reach the dashboard without exposing it with an SSH tunnel: run `ssh -L 8080:127.0.0.1:8080 user@server` on your PC, then open `http://127.0.0.1:8080/` and sign in as `admin`. Use the same forwarding pattern for RCON port `27020` (and your own ports if you changed them).',
    },
    {
      type: 'heading',
      id: 'versions',
      text: 'Match versions and mods between server and clients',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient changes its multiplayer protocol frequently, so the server and its players must run the same release — this guide is verified on `v0.53.0`, while the upstream `master` branch already changes Co-op defaults and the `--boss-attack-slots` range. Pin the image tag (for example `:0.53.0`) until every client updates. Mod parity is enforced too: the server loads mods from `/kenshi/data/mods.cfg` and refuses clients whose mod list differs, while plugins marked `"serverOnly": true` are excluded from parity. Install and update both game builds and mods with **Meitou Launcher** on clients and keep the server files identical.',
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
        'Check the logs for `listening on` (there are alignment spaces after `hub`, so search for `listening on`) and make sure no `cannot listen` error appears.',
        'Confirm the UDP listener is open on the host and reachable from outside on UDP `27015`.',
        'Join with a matching MeitouClient build and confirm the server name and world load; bots can be tested with `--connect <host:27015> --bots 3`.',
        'Save once, restart the container or process and confirm the world in `/data/save/` loads again.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkCode,
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'У Kenshi нет официального мультиплеера, поэтому серверы сообщества работают на `MeitouClient` — открытой реализации движка Kenshi на C#/.NET. Выделенный сервер запускается как `MeitouClient --server --no-gpu --listen 27015` и по умолчанию слушает UDP `27015`. MeitouClient не поставляет игровые файлы: на сервере нужна ваша установленная копия Kenshi. Этот гайд поможет чисто запустить сервер в Docker, Windows или Linux и проверен на релизе `v0.53.0`; зафиксируйте ту же сборку на сервере и клиентах.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Легальная копия **Kenshi**, установленная на сервере (в Docker монтируется в `/kenshi`).',
        '**Одинаковая версия MeitouClient** на сервере и у всех игроков: обновления сетевого протокола выходят часто, и клиент должен совпадать со сборкой сервера.',
        'Хост с 2–4 vCPU и 8–12 ГБ RAM на 4–8 игроков; 16–32 ГБ и 4–8 быстрых vCPU для больших серверов или тяжёлых модпаков.',
        'Открытый UDP `27015` в файрволе хоста и провайдера; опциональные TCP-порты RCON и веб-админки держите на loopback или за SSH/VPN.',
        'Для Docker: папка `./kenshi` с установленной Kenshi и папка `./data`, доступная на запись uid `1000` (контейнер работает от пользователя `ubuntu`).',
      ],
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Вариант A — Docker Compose (Linux, рекомендуется)',
    },
    {
      type: 'paragraph',
      text: 'Каждый релиз публикует headless Linux-образ в GHCR как `ghcr.io/vlcekm/meitou-server:<версия>` с плавающими тегами `:latest` и `:nightly`. Зафиксируйте релизный тег, например `:0.53.0`, чтобы сервер и клиенты совпадали. `entrypoint.sh` образа всегда стартует с `--server --no-gpu --listen 27015` и сам добавляет `--continue`, если в `/data/save` есть сохранение, иначе `--new-game`; дополнительные флаги указываются после имени образа. Сохранения, логи, плагины и `meitou.server.json` хранятся в томе `/data`, а Kenshi читается из `/kenshi` только для чтения; название сервера, слоты, правила мира и админ-порты задавайте в `meitou.server.json`.',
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
      text: 'Контейнер работает от пользователя `ubuntu` (uid 1000). Если папка хоста, смонтированная в `/data`, недоступна этому uid на запись, сохранения и логи не запишутся. Перед первым запуском выполните `sudo chown -R 1000:1000 ./data`.',
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант B — настройка на Windows: MeitouClient, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows скачайте сборку для Windows со страницы релизов MeitouClient, распакуйте в `C:\\Servers\\Kenshi` и положите туда `MeitouClient.exe` с доступной на запись подпапкой `data`. `KENSHI_PATH` указывает на установленную папку Kenshi (например, `C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`); если переменная не задана, MeitouClient также находит установки Steam. Сервер читает `meitou.server.json` из папки данных (`C:\\Servers\\Kenshi\\data\\meitou.server.json`) и хранит сохранения в `C:\\Servers\\Kenshi\\data\\save\\`. MeitouClient — приложение на C#/.NET 11: релизные архивы самодостаточны и уже включают ASP.NET Core 11 (веб-админка работает без установки runtime); внешний runtime .NET 11 / ASP.NET Core 11 нужен только framework-dependent сборкам. Выделенному серверу также нужен выбор мира: `--new-game` (необязательно с названием старта), `--continue` или `--load <folder>`; без него сервер слушает порт, но остаётся в титульном меню с 0 тиков. Пример ниже выбирает `--continue`, если в `data\\save` уже есть сохранение, иначе `--new-game` — как Docker entrypoint. Готовый `.bat` с `--listen`, путями, выбором мира и перезапуском сгенерируйте в [генераторе скриптов запуска и Docker для Kenshi](/ru/kenshi/start-script-generator/) (вкладка Windows `.bat`); параметры сервера задаются в [генераторе meitou.server.json](/ru/kenshi/config-generator/).',
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsCode,
    },
    {
      type: 'paragraph',
      text: 'Сравните пути Linux и Windows для файлов игры, `meitou.server.json`, сохранений и модов:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        [
          'Файлы игры Kenshi: `/opt/kenshi` (Docker `/kenshi` только для чтения)',
          'Файлы игры Kenshi: `C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`',
        ],
        [
          'Файлы сервера: `/opt/kenshi-server/MeitouClient`',
          'Файлы сервера: `C:\\Servers\\Kenshi\\MeitouClient.exe`',
        ],
        [
          'Конфиг: `/opt/kenshi-server/data/meitou.server.json` (Docker `/data/meitou.server.json`)',
          'Конфиг: `C:\\Servers\\Kenshi\\data\\meitou.server.json`',
        ],
        [
          'Сохранения, логи и плагины: `/opt/kenshi-server/data/save/`, `logs/`, `plugins/`',
          'Сохранения, логи и плагины: `C:\\Servers\\Kenshi\\data\\save\\`, `logs\\`, `plugins\\`',
        ],
        [
          'Порядок загрузки модов: `/kenshi/data/mods.cfg`',
          'Порядок загрузки модов: `%KENSHI_PATH%\\data\\mods.cfg`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 27015 в брандмауэре Windows Defender через PowerShell (от имени администратора), держите опциональные RCON и веб-админку закрытыми, а правила для роутера или провайдера соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi).',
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
      text: 'Вариант C — запуск в Linux',
    },
    {
      type: 'paragraph',
      text: 'На Linux-хосте без Docker распакуйте сборку Linux x64, задайте `KENSHI_PATH` на папку Kenshi и `MEITOU_DATA_DIR` на постоянную папку данных, затем запустите бинарник с `--server --no-gpu --listen 27015` и `--new-game`, `--continue` или `--load <folder>`. Без выбора мира сервер слушает порт, но остаётся в титульном меню с 0 тиков. Пример ниже автоматически выбирает `--continue`, если в `$MEITOU_DATA_DIR/save` есть сохранение, иначе `--new-game`, как Docker entrypoint. Используйте сгенерированный `.sh`-скрипт, если нужен цикл перезапуска после сбоя и единые пути.',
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
      text: 'Хаб репликации по умолчанию использует UDP `27015` (TCP — только если указать `--transport tcp`). Публичный список серверов (`--public`) тоже требует UDP. Source RCON (`--rcon-port`) и веб-админка (`--admin-port`) — опциональные TCP-сервисы, которые по умолчанию слушают `127.0.0.1`; не открывайте их в публичный файрвол, используйте SSH-туннель или VPN.',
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
      text: 'Настройте meitou.server.json и рассчитайте хост',
    },
    {
      type: 'paragraph',
      text: 'Выделенный сервер ищет `meitou.server.json` в папке данных (`MEITOU_DATA_DIR`), затем в рабочей папке, затем рядом с исполняемым файлом. В Docker это `/data/meitou.server.json` (`./data/meitou.server.json` на хосте). Флаг командной строки перекрывает одноимённый ключ JSON (кроме флагов выбора мира — они только CLI), а непустые переменные окружения `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD`, `MEITOU_SERVER_PASSWORD`, `MEITOU_HOST_TOKEN` или `MEITOU_CHAT_TRANSLATION_KEY` перекрывают секреты из файла. Не записывайте в JSON CLI-only флаги `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` или `--stop-with-host`: неизвестные ключи останавливают запуск с кодом 2. Сгенерируйте оба файла без опечаток:',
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
      text: 'Нужна оценка RAM и vCPU под число игроков и разбросанные отряды? Откройте [калькулятор RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/). Для JSON-конфига используйте [генератор meitou.server.json](/ru/kenshi/config-generator/), а для Docker Compose, `.bat` и `.sh` — [генератор скриптов запуска и Docker](/ru/kenshi/start-script-generator/).',
    },
    {
      type: 'heading',
      id: 'rules',
      text: 'Пароль сервера, правила входа и безопасная остановка',
    },
    {
      type: 'paragraph',
      text: 'В `v0.53.0` пароль для входа задаётся ключом `serverPassword` в `meitou.server.json` или непустой переменной окружения `MEITOU_SERVER_PASSWORD`; он заменил старый allowlist. Оставьте его пустым для открытого сервера, иначе сообщите пароль игрокам.',
    },
    {
      type: 'paragraph',
      text: 'Правила входа лежат в `<data>/multiplayer/rules.txt` — в Docker `/data/multiplayer/rules.txt` (`./data/multiplayer/rules.txt` на хосте). Файл принимает до 50 правил по 400 символов; строки, начинающиеся с `#`, — комментарии. MeitouClient перечитывает файл на лету без перезапуска, показывает правила при входе и позволяет игрокам вывести их командой `/rules` в чате.',
    },
    {
      type: 'paragraph',
      text: 'Сервер автосохраняется каждые 10 минут непаузной игры в `autosave0`–`autosave2` в `<data>/save/`. Перед обслуживанием корректно остановите его: выполните `save`, затем `stop` через Source RCON или вкладку Server веб-дашборда; не полагайтесь на `docker stop` или `docker compose stop`. Они посылают SIGTERM, и процесс завершается с кодом 143 без финального сохранения, теряя прогресс с последнего автосохранения.',
    },
    {
      type: 'paragraph',
      text: 'RCON и веб-админка по умолчанию слушают `127.0.0.1`. Откройте дашборд без публикации порта через SSH-туннель: выполните на своём ПК `ssh -L 8080:127.0.0.1:8080 user@server`, затем откройте `http://127.0.0.1:8080/` и войдите как `admin`. Для RCON на порту `27020` (и ваших изменённых портов) используйте тот же приём проброса.',
    },
    {
      type: 'heading',
      id: 'versions',
      text: 'Совпадение версий и модов сервера и клиентов',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient часто меняет сетевой протокол, поэтому сервер и игроки должны работать на одной версии — этот гайд проверен на `v0.53.0`, а в ветке upstream `master` уже меняются дефолты Co-op и диапазон `--boss-attack-slots`. Фиксируйте тег образа (например, `:0.53.0`), пока все клиенты не обновятся. Также проверяется совпадение модов: сервер загружает моды из `/kenshi/data/mods.cfg` и отклоняет клиентов с другим списком модов, а плагины с `"serverOnly": true` исключены из parity. Устанавливайте и обновляйте сборки игры и моды через **Meitou Launcher** на клиентах и держите файлы сервера идентичными.',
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
        'Проверьте логи: должна появиться строка `listening on` (после `hub` идут пробелы выравнивания, поэтому ищите `listening on`), и не должно быть ошибки `cannot listen`.',
        'Убедитесь, что UDP-слушатель открыт на хосте и доступен извне по UDP `27015`.',
        'Подключитесь клиентом той же версии MeitouClient и проверьте имя сервера и загрузку мира; ботов можно проверить через `--connect <host:27015> --bots 3`.',
        'Сделайте сохранение, перезапустите контейнер или процесс и убедитесь, что мир из `/data/save/` снова загружается.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkCode,
    },
  ],
};

export default content;
