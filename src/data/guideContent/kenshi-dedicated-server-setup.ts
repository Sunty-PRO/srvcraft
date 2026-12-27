import type { GuideContent } from '../guides';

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
  '    command:',
  '      - "--server-name"',
  '      - "SrvCraft Kenshi"',
  '      - "--player-mode"',
  '      - "clans"',
  '      - "--max-players"',
  '      - "8"',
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
  'MeitouClient.exe --server --no-gpu --listen 27015 --server-name "SrvCraft Kenshi" --player-mode clans --max-players 8',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Kenshi MeitouClient UDP 27015" -Direction Inbound -Protocol UDP -LocalPort 27015 -Action Allow',
].join('\n');

const linuxCode = [
  'export KENSHI_PATH=/opt/kenshi',
  'export MEITOU_DATA_DIR=/opt/kenshi-server/data',
  'export MEITOU_ADMIN_PASSWORD=change-me',
  './MeitouClient --server --no-gpu --listen 27015 \\',
  '  --server-name "SrvCraft Kenshi" --player-mode clans --max-players 8',
].join('\n');

const ufwCode = [
  "sudo ufw allow 27015/udp comment 'Kenshi MeitouClient game'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkCode = [
  "sudo ss -lunp | grep 27015",
  'docker compose logs -f kenshi | grep -E "hub|listening|rcon|admin"',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Kenshi has no official multiplayer, so community servers run on `MeitouClient` — an open-source reimplementation of the Kenshi engine in C#/.NET. Its dedicated server starts as `MeitouClient --server --no-gpu --listen 27015` and listens on UDP `27015` by default. MeitouClient ships no game assets: you need your own installed copy of Kenshi on the server. This guide gets a clean first boot on Docker, Windows or Linux.',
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
      text: 'Every release publishes a headless Linux image to GHCR as `ghcr.io/vlcekm/meitou-server:<version>`, with moving tags `:latest` and `:nightly`. The image always starts with `--server --no-gpu --listen 27015`; extra flags go after the image name. It keeps saves, logs, plugins and `meitou.server.json` in the `/data` volume and reads Kenshi from `/kenshi` read-only.',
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
      text: 'On Windows, download the Windows build from the MeitouClient releases page, unzip it into `C:\\Servers\\Kenshi` and keep `MeitouClient.exe` there with a writable `data` subfolder. `KENSHI_PATH` points at your installed Kenshi folder (for example `C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`); if it is unset, MeitouClient also detects Steam installs. The server reads `meitou.server.json` from the data folder (`C:\\Servers\\Kenshi\\data\\meitou.server.json`) and stores saves in `C:\\Servers\\Kenshi\\data\\save\\`. MeitouClient is a C#/.NET 11 application: release zips are self-contained, but framework-dependent builds and the web admin dashboard require the .NET 11 / ASP.NET Core 11 runtime. Generate a ready `.bat` with `--listen`, `--server-name`, `--player-mode` and restart loop from the [Kenshi Start Script & Docker Generator](/en/kenshi/start-script-generator/) (choose the Windows `.bat` tab).',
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
      text: 'On a Linux host without Docker, unpack the Linux x64 release, set `KENSHI_PATH` to the Kenshi install folder and `MEITOU_DATA_DIR` to a persistent data folder, then run the server binary with `--server --no-gpu --listen 27015`. Use the generated `.sh` script if you want a crash-restart loop and consistent paths.',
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
      text: 'The dedicated server reads `meitou.server.json` from the data folder (`MEITOU_DATA_DIR`), then the working directory, then the executable folder. In Docker that is `/data/meitou.server.json` (`./data/meitou.server.json` on the host). Any flag passed on the command line overrides the matching JSON key, and non-empty `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD` or `MEITOU_HOST_TOKEN` environment variables override the file secrets. Generate both files without typos:',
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
      id: 'versions',
      text: 'Match versions and mods between server and clients',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient changes its multiplayer protocol frequently, so a server and its players must run the same release — check the release notes before updating. Mod parity is enforced too: the server loads mods from `/kenshi/data/mods.cfg` and refuses clients whose mod list differs. Install and update both game builds and mods with **Meitou Launcher** on clients and keep the server files identical.',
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
        'Check the logs for the hub listening line (`hub listening on udp:...:27015`) and make sure no `cannot listen` error appears.',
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
      text: 'У Kenshi нет официального мультиплеера, поэтому серверы сообщества работают на `MeitouClient` — открытой реализации движка Kenshi на C#/.NET. Выделенный сервер запускается как `MeitouClient --server --no-gpu --listen 27015` и по умолчанию слушает UDP `27015`. MeitouClient не поставляет игровые файлы: на сервере нужна ваша установленная копия Kenshi. Этот гайд поможет чисто запустить сервер в Docker, Windows или Linux.',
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
      text: 'Каждый релиз публикует headless Linux-образ в GHCR как `ghcr.io/vlcekm/meitou-server:<версия>` с плавающими тегами `:latest` и `:nightly`. Образ всегда стартует с `--server --no-gpu --listen 27015`; дополнительные флаги указываются после имени образа. Сохранения, логи, плагины и `meitou.server.json` хранятся в томе `/data`, а Kenshi читается из `/kenshi` только для чтения.',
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
      text: 'В Windows скачайте сборку для Windows со страницы релизов MeitouClient, распакуйте в `C:\\Servers\\Kenshi` и положите туда `MeitouClient.exe` с доступной на запись подпапкой `data`. `KENSHI_PATH` указывает на установленную папку Kenshi (например, `C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi`); если переменная не задана, MeitouClient также находит установки Steam. Сервер читает `meitou.server.json` из папки данных (`C:\\Servers\\Kenshi\\data\\meitou.server.json`) и хранит сохранения в `C:\\Servers\\Kenshi\\data\\save\\`. MeitouClient — приложение на C#/.NET 11: релизные архивы самодостаточны, но framework-dependent сборкам и веб-админке требуется runtime .NET 11 / ASP.NET Core 11. Готовый `.bat` с `--listen`, `--server-name`, `--player-mode` и перезапуском сгенерируйте в [генераторе скриптов запуска и Docker для Kenshi](/ru/kenshi/start-script-generator/) (вкладка Windows `.bat`).',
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
      text: 'На Linux-хосте без Docker распакуйте сборку Linux x64, задайте `KENSHI_PATH` на папку Kenshi и `MEITOU_DATA_DIR` на постоянную папку данных, затем запустите бинарник с `--server --no-gpu --listen 27015`. Используйте сгенерированный `.sh`-скрипт, если нужен цикл перезапуска после сбоя и единые пути.',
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
      text: 'Выделенный сервер ищет `meitou.server.json` в папке данных (`MEITOU_DATA_DIR`), затем в рабочей папке, затем рядом с исполняемым файлом. В Docker это `/data/meitou.server.json` (`./data/meitou.server.json` на хосте). Флаг командной строки перекрывает одноимённый ключ JSON, а непустые переменные окружения `MEITOU_ADMIN_PASSWORD`, `MEITOU_RCON_PASSWORD` или `MEITOU_HOST_TOKEN` перекрывают секреты из файла. Сгенерируйте оба файла без опечаток:',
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
      id: 'versions',
      text: 'Совпадение версий и модов сервера и клиентов',
    },
    {
      type: 'paragraph',
      text: 'MeitouClient часто меняет сетевой протокол, поэтому сервер и игроки должны работать на одной версии — проверяйте примечания к релизу перед обновлением. Также проверяется совпадение модов: сервер загружает моды из `/kenshi/data/mods.cfg` и отклоняет клиентов с другим списком модов. Устанавливайте и обновляйте сборки игры и моды через **Meitou Launcher** на клиентах и держите файлы сервера идентичными.',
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
        'Проверьте логи: должна появиться строка `hub listening on udp:...:27015`, и не должно быть ошибки `cannot listen`.',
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
