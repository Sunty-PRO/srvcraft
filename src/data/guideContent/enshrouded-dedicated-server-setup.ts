import type { GuideContent } from '../guides';

const steamCmdWindowsCode = [
  'mkdir C:\\Servers\\Enshrouded',
  'steamcmd.exe +force_install_dir C:\\Servers\\Enshrouded +login anonymous +app_update 2278520 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'cd /d C:\\Servers\\Enshrouded',
  'enshrouded_server.exe',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Enshrouded UDP 15637" -Direction Inbound -Protocol UDP -LocalPort 15637 -Action Allow',
].join('\n');

const steamCmdLinuxCode = [
  'sudo useradd -r -m -d /opt/enshrouded -s /bin/bash enshrouded',
  'sudo -u enshrouded -i',
  'mkdir -p ~/steamcmd ~/enshrouded-server',
  'cd ~/steamcmd',
  'curl -fsSL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz',
  './steamcmd.sh +@sSteamCmdForcePlatformType windows +force_install_dir ~/enshrouded-server +login anonymous +app_update 2278520 validate +quit',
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
  '      # SERVER_NAME, SERVER_SLOT_COUNT and SERVER_QUERYPORT override enshrouded_server.json',
  '      SERVER_NAME: "SrvCraft Enshrouded"',
  '      SERVER_QUERYPORT: "15637"',
  '      SERVER_SLOT_COUNT: "16"',
  '      SERVER_SAVE_DIR: "./savegame"',
  '      SERVER_LOG_DIR: "./logs"',
  '      PUID: "4711"',
  '      PGID: "4711"',
  '      BACKUP_CRON: "0 4 * * *"',
  '      UPDATE_CRON: "*/30 * * * *"',
  '      UPDATE_CHECK_PLAYERS: "true"',
  '    volumes:',
  '      - ./game:/opt/enshrouded',
  '    # Official recommended RAM is 16 GB (8-12 GB is below the recommendation).',
  '    deploy:',
  '      resources:',
  '        limits:',
  '          memory: "16g"',
].join('\n');

const composeRunCode = [
  'mkdir -p game',
  'docker compose up -d',
  'docker compose logs -f enshrouded',
].join('\n');

const ufwCode = [
  "sudo ufw allow 15637/udp comment 'Enshrouded UDP query port'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkPortsCode = [
  "sudo ss -lunp | grep -E '15637'",
  'docker compose logs -f enshrouded',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Enshrouded 1.0 runs as a standalone dedicated server installed through SteamCMD app `2278520`. The server needs only UDP `15637` (`queryPort`) for Steam queries and game traffic; the legacy UDP `15636` port is obsolete and no longer used. It reads its settings from `enshrouded_server.json` in the server root. This guide gets a clean server running on Windows, Linux via Proton/Wine or Docker and verifies that players can join.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'Official recommended specs: at least 6 CPU cores, 16 GB RAM, 30 GB SSD storage and about 2 Mbit/s upload per player. Smaller private tests can run on less, but 8–12 GB RAM is below the official recommendation.',
        'SteamCMD installed and able to reach Steam content servers.',
        'UDP `15637` open on the VPS firewall and on your hosting provider firewall or security group. Legacy UDP `15636` is obsolete and not required.',
        'A public IPv4 address; players find the server by name in the server browser, or connect using the configured `queryPort` (`15637` by default).',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option A — Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `2278520` into `C:\\Servers\\Enshrouded`. You can also install Enshrouded Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. Install the Visual C++ Redistributable 2015–2022 x64 if `enshrouded_server.exe` exits with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`. Generate `start_server.bat` in the [Enshrouded Startup Script Generator](/en/enshrouded/start-script-generator/) (choose the Windows `.bat` tab) and keep `enshrouded_server.json` next to the executable — the .bat does not set environment variables, so name, port and slots come from the JSON.',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Compare the Linux and Windows paths for server files, config, savegame and logs:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Server files: `/home/enshrouded/enshrouded-server/`', 'Server files: `C:\\Servers\\Enshrouded\\`'],
        [
          'Config: `~/enshrouded-server/enshrouded_server.json` (Docker: `/opt/enshrouded/server/enshrouded_server.json`, host `./game/server/enshrouded_server.json`)',
          'Config: `C:\\Servers\\Enshrouded\\enshrouded_server.json`',
        ],
        [
          'Savegame: `~/enshrouded-server/savegame/` (Docker: `/opt/enshrouded/server/savegame`)',
          'Savegame: `C:\\Servers\\Enshrouded\\savegame\\`',
        ],
        [
          'Logs: `~/enshrouded-server/logs/` (Docker: `/opt/enshrouded/server/logs`)',
          'Logs: `C:\\Servers\\Enshrouded\\logs\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open UDP 15637 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=enshrouded).',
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
      text: 'Option B — Linux: Proton/Wine or Docker',
    },
    {
      type: 'paragraph',
      text: 'The Enshrouded dedicated server ships as a Windows executable (`enshrouded_server.exe`) and has no native Linux binary — you cannot launch `./enshrouded_server.exe` directly on Linux. Run it through Proton/Wine, or use the Docker image below, which wraps Proton/Wine and the server process. You can still use SteamCMD on Linux to download app `2278520` into a Proton/Wine prefix as an unprivileged user. Add `+@sSteamCmdForcePlatformType windows` because app `2278520` only has a Windows depot:',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.sh',
      lang: 'bash',
      code: steamCmdLinuxCode,
    },
    {
      type: 'paragraph',
      text: 'Create `~/enshrouded-server/enshrouded_server.json` (the generator below produces a valid file), then launch `enshrouded_server.exe` under Proton/Wine (for example with the Docker image, which handles the prefix) — not as a native Linux binary. Use the same SteamCMD command with the server stopped to update after a game patch.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Option C — Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'The community `mornedhels/enshrouded-server` image wraps SteamCMD, Proton/Wine, the server process and restart handling. Write a Compose file that publishes UDP 15637 and mounts the single `/opt/enshrouded` volume so worlds, logs and config survive container updates:',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Inside the container the game files live in `/opt/enshrouded/server`, so with `./game:/opt/enshrouded` the config is at `./game/server/enshrouded_server.json`, saves in `./game/server/savegame` and logs in `./game/server/logs`. `SERVER_NAME`, `SERVER_SLOT_COUNT` and `SERVER_QUERYPORT` in the environment override the values in `enshrouded_server.json`; `PUID` and `PGID` (default `4711/4711`) set file ownership, and `BACKUP_CRON` enables the image built-in save backups. The image README does not define a `TZ` variable, so none is set here. `stop_grace_period: 90s` gives the server time to save on shutdown, and the `16g` limit matches the official 16 GB RAM recommendation (8 GB is below it).',
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: composeRunCode,
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Open UDP 15637',
    },
    {
      type: 'paragraph',
      text: 'Enshrouded uses UDP only. Open `15637` — the default `queryPort` — for Steam queries and game traffic. The old `15636` port is legacy and obsolete in 1.0, so do not open it. On Ubuntu with ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-enshrouded.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Open ports on both firewalls',
      text: 'A local `ufw allow` does not help if your hosting provider firewall or cloud security group blocks UDP 15637. Open UDP 15637 there as well, and do not forward TCP or the obsolete legacy port 15636. Generate the UDP rule and router forwarding rows in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=enshrouded).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure enshrouded_server.json',
    },
    {
      type: 'paragraph',
      text: 'On first boot the server creates `enshrouded_server.json` (in Docker: `./game/server/enshrouded_server.json`). Set the server name, query port, slot count, difficulty preset and user groups there. The file must be strict JSON — no comments, no trailing commas and double quotes around keys — and the server must be stopped when you replace it. Use the two SrvCraft tools to build both files without syntax mistakes:',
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
      type: 'heading',
      id: 'verify',
      text: 'Verify the first boot',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Check logs (`docker compose logs -f enshrouded` or the server console) for startup errors and confirm the world loaded.',
        'Confirm the UDP listener on the host: the configured `queryPort` (`15637` by default). The legacy `15636` port is obsolete.',
        'Join from the game client by finding the server by name in the server browser (open UDP `15637`), or with the configured query port.',
        'Stop the server once, copy the `savegame` folder somewhere safe, and restart to confirm persistence.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkPortsCode,
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Enshrouded 1.0 работает как отдельный выделенный сервер, устанавливаемый через SteamCMD (app `2278520`). Серверу нужен только UDP `15637` (`queryPort`) для запросов Steam и игрового трафика; устаревший UDP `15636` больше не используется. Настройки сервер читает из `enshrouded_server.json` в корне сервера. Этот гайд поможет чисто запустить сервер на Windows, на Linux через Proton/Wine или в Docker и проверить подключение игроков.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Официальные рекомендации: минимум 6 ядер CPU, 16 ГБ RAM, 30 ГБ SSD и около 2 Мбит/с отдачи на игрока. Небольшой приватный тест может обойтись меньшим, но 8–12 ГБ RAM ниже официальной рекомендации.',
        'Установленный SteamCMD с доступом к серверам загрузки Steam.',
        'Открытый UDP `15637` в файрволе VPS и в файрволе или security group хостинг-провайдера. Устаревший UDP `15636` не нужен.',
        'Публичный IPv4-адрес; игроки находят сервер по названию в списке серверов или подключаются по настроенному `queryPort` (`15637` по умолчанию).',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант A — настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `2278520` в `C:\\Servers\\Enshrouded`. Также можно установить Enshrouded Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Установите Visual C++ Redistributable 2015–2022 x64, если `enshrouded_server.exe` завершается с ошибкой об отсутствии `VCRUNTIME140.dll` или `MSVCP140.dll`. Сгенерируйте `start_server.bat` в [генераторе скрипта запуска Enshrouded](/ru/enshrouded/start-script-generator/) (вкладка Windows `.bat`) и храните `enshrouded_server.json` рядом с исполняемым файлом — .bat не задаёт переменные окружения, поэтому название, порт и слоты берутся из JSON.',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Сравните пути Linux и Windows для файлов сервера, конфига, сохранений и логов:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Файлы сервера: `/home/enshrouded/enshrouded-server/`', 'Файлы сервера: `C:\\Servers\\Enshrouded\\`'],
        [
          'Конфиг: `~/enshrouded-server/enshrouded_server.json` (Docker: `/opt/enshrouded/server/enshrouded_server.json`, на хосте `./game/server/enshrouded_server.json`)',
          'Конфиг: `C:\\Servers\\Enshrouded\\enshrouded_server.json`',
        ],
        [
          'Сохранения: `~/enshrouded-server/savegame/` (Docker: `/opt/enshrouded/server/savegame`)',
          'Сохранения: `C:\\Servers\\Enshrouded\\savegame\\`',
        ],
        [
          'Логи: `~/enshrouded-server/logs/` (Docker: `/opt/enshrouded/server/logs`)',
          'Логи: `C:\\Servers\\Enshrouded\\logs\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 15637 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=enshrouded).',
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
      text: 'Вариант B — Linux: Proton/Wine или Docker',
    },
    {
      type: 'paragraph',
      text: 'Выделенный сервер Enshrouded поставляется как Windows-исполняемый файл (`enshrouded_server.exe`) и не имеет нативного Linux-бинарника — запустить `./enshrouded_server.exe` напрямую в Linux нельзя. Запускайте его через Proton/Wine или используйте Docker-образ ниже, который оборачивает Proton/Wine и процесс сервера. SteamCMD в Linux по-прежнему можно использовать, чтобы скачать app `2278520` в префикс Proton/Wine от непривилегированного пользователя. Добавьте `+@sSteamCmdForcePlatformType windows`, потому что у app `2278520` есть только Windows-депо:',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.sh',
      lang: 'bash',
      code: steamCmdLinuxCode,
    },
    {
      type: 'paragraph',
      text: 'Создайте `~/enshrouded-server/enshrouded_server.json` (генератор ниже выдаёт валидный файл) и запустите `enshrouded_server.exe` через Proton/Wine (например, в Docker-образе, который сам готовит префикс), а не как нативный Linux-бинарник. Для обновления после патча остановите сервер и повторите ту же команду SteamCMD.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Вариант C — Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'Комьюнити-образ `mornedhels/enshrouded-server` объединяет SteamCMD, Proton/Wine, процесс сервера и перезапуск. Создайте Compose-файл, публикующий UDP 15637 и монтирующий единый том `/opt/enshrouded`, чтобы миры, логи и конфиг переживали обновления контейнера:',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Внутри контейнера файлы игры лежат в `/opt/enshrouded/server`, поэтому при `./game:/opt/enshrouded` конфиг находится в `./game/server/enshrouded_server.json`, сохранения — в `./game/server/savegame`, логи — в `./game/server/logs`. Переменные окружения `SERVER_NAME`, `SERVER_SLOT_COUNT` и `SERVER_QUERYPORT` перезаписывают значения из `enshrouded_server.json`; `PUID` и `PGID` (по умолчанию `4711/4711`) задают владельца файлов, а `BACKUP_CRON` включает встроенные бэкапы сохранений образа. В README образа переменная `TZ` не описана, поэтому здесь она не задаётся. `stop_grace_period: 90s` даёт серверу время сохраниться при остановке, а лимит `16g` соответствует официальной рекомендации 16 ГБ RAM (8 ГБ ниже неё).',
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: composeRunCode,
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Открываем UDP 15637',
    },
    {
      type: 'paragraph',
      text: 'Enshrouded использует только UDP. Откройте `15637` — `queryPort` по умолчанию — для запросов Steam и игрового трафика. Старый порт `15636` в 1.0 устарел и не используется, открывать его не нужно. На Ubuntu с ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-enshrouded.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Откройте порты в обоих файрволах',
      text: 'Локальный `ufw allow` не поможет, если файрвол или security group хостинг-провайдера блокирует UDP 15637. Откройте UDP 15637 и там, не пробрасывайте TCP и устаревший порт 15636. Сгенерируйте UDP-правило и строки проброса на роутере в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=enshrouded).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Настройка enshrouded_server.json',
    },
    {
      type: 'paragraph',
      text: 'При первом запуске сервер создаёт `enshrouded_server.json` (в Docker: `./game/server/enshrouded_server.json`). Укажите там название сервера, query-порт, число слотов, пресет сложности и группы пользователей. Файл должен быть строгим JSON — без комментариев, висячих запятых и с двойными кавычками вокруг ключей — а сервер должен быть остановлен на время замены. Соберите оба файла без синтаксических ошибок в инструментах SrvCraft:',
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
      type: 'heading',
      id: 'verify',
      text: 'Проверяем первый запуск',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Проверьте логи (`docker compose logs -f enshrouded` или консоль сервера) на ошибки запуска и убедитесь, что мир загрузился.',
        'Убедитесь, что на хосте слушается UDP-порт: настроенный `queryPort` (`15637` по умолчанию). Устаревший порт `15636` не используется.',
        'Подключитесь из игрового клиента, найдя сервер по названию в списке серверов (открыт UDP `15637`), или по настроенному query-порту.',
        'Остановите сервер, скопируйте папку `savegame` в надёжное место и запустите снова, чтобы убедиться в сохранении прогресса.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkPortsCode,
    },
  ],
};

export default content;
