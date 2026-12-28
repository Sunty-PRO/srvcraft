import type { GuideContent } from '../guides';

const minimalConfigCode = [
  '{',
  '  "serverName": "Kenshi Friends",',
  '  "listen": 27015,',
  '  "playerMode": "clans",',
  '  "maxPlayers": 8,',
  '  "serverPassword": "change-me"',
  '}',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title Kenshi Server (MeitouClient)',
  'cd /d "%~dp0"',
  'set "KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi"',
  'set "MEITOU_DATA_DIR=%~dp0data"',
  'set "LISTEN_PORT=27015"',
  'if not exist "%MEITOU_DATA_DIR%" mkdir "%MEITOU_DATA_DIR%"',
  '',
  ':loop',
  'set "WORLD_ARGS=--new-game"',
  'for /f "delims=" %%A in (\'dir /b /ad "%MEITOU_DATA_DIR%\\save" 2^>nul\') do set "WORLD_ARGS=--continue"',
  '"MeitouClient.exe" --server --no-gpu --listen %LISTEN_PORT% %WORLD_ARGS%',
  'if "%errorlevel%"=="0" goto :eof',
  'echo Server stopped with code %errorlevel%. Restarting in 5 seconds...',
  'timeout /t 5 /nobreak >nul',
  'goto loop',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Kenshi MeitouClient UDP 27015" -Direction Inbound -Protocol UDP -LocalPort 27015 -Action Allow',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  kenshi:',
  '    image: ghcr.io/vlcekm/meitou-server:0.53.0',
  '    container_name: kenshi',
  '    restart: unless-stopped',
  '    ports:',
  '      - "27015:27015/udp"',
  '    volumes:',
  '      - ./kenshi:/kenshi:ro',
  '      - ./data:/data',
].join('\n');

const dockerRunCode = [
  'mkdir -p kenshi data',
  'sudo chown -R 1000:1000 ./data',
  'docker compose up -d',
].join('\n');

const windowsTreeEn = [
  'C:\\Servers\\Kenshi\\',
  '|-- MeitouClient.exe          <- put MeitouClient.exe here',
  '|-- start_server.bat          <- ready launch file',
  '|-- update_server.ps1         <- optional auto-update script',
  '`-- data\\',
  '    |-- meitou.server.json    <- your settings',
  '    `-- save\\                 <- saves will appear here',
].join('\n');

const dockerTreeEn = [
  '/opt/kenshi-server/',
  '|-- docker-compose.yml        <- ready launch file',
  '|-- kenshi/                   <- copy of the Kenshi game',
  '`-- data/',
  '    |-- meitou.server.json    <- your settings',
  '    `-- save/                 <- saves will appear here',
].join('\n');

const windowsTreeRu = [
  'C:\\Servers\\Kenshi\\',
  '|-- MeitouClient.exe          ← сюда положите MeitouClient.exe',
  '|-- start_server.bat          ← готовый файл запуска',
  '|-- update_server.ps1         ← необязательное автообновление',
  '`-- data\\',
  '    |-- meitou.server.json    ← ваши настройки',
  '    `-- save\\                 ← здесь появятся сейвы',
].join('\n');

const dockerTreeRu = [
  '/opt/kenshi-server/',
  '|-- docker-compose.yml        ← готовый файл запуска',
  '|-- kenshi/                   ← копия игры Kenshi',
  '`-- data/',
  '    |-- meitou.server.json    ← ваши настройки',
  '    `-- save/                 ← здесь появятся сейвы',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play Kenshi with friends without reading a long manual? This quick start gives you ready files and seven short steps: copy, change two lines, launch and invite friends. Everything is checked on MeitouClient `v0.53.0`.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need (a 30-second list)',
    },
    {
      type: 'list',
      items: [
        'A legal copy of **Kenshi** on the server.',
        'The same MeitouClient version `v0.53.0` on the server and on every friend PC.',
        'About 8–12 GB RAM for 4–8 players.',
        'UDP port `27015` open on the server.',
      ],
    },
    {
      type: 'heading',
      id: 'folders',
      text: 'Where everything goes (folder tree)',
    },
    {
      type: 'paragraph',
      text: 'Create one folder for the server. Keep the launch files in it and a `data` folder for settings and saves.',
    },
    {
      type: 'code',
      filename: 'Windows: C:\\Servers\\Kenshi\\',
      lang: 'text',
      code: windowsTreeEn,
    },
    {
      type: 'code',
      filename: 'Docker: /opt/kenshi-server/',
      lang: 'text',
      code: dockerTreeEn,
    },
    {
      type: 'heading',
      id: 'ready-files',
      text: 'Ready files (copy and change 2–3 lines)',
    },
    {
      type: 'paragraph',
      text: 'First, `meitou.server.json`. This is clean JSON with no comments: copy it and change only the values described right below.',
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: minimalConfigCode,
    },
    {
      type: 'paragraph',
      text: 'Change `serverName`, `maxPlayers` and `serverPassword` (or delete the `serverPassword` line if you want an open server). Leave `listen` at `27015` and `playerMode` at `"clans"` as is. Put the file in the `data` folder: `C:\\Servers\\Kenshi\\data\\meitou.server.json` on Windows or `/opt/kenshi-server/data/meitou.server.json` in Docker. Do not leave `//` comments in the file: JSON does not understand them and the server may not start — always copy the clean block above.',
    },
    {
      type: 'paragraph',
      text: '**Windows (option 1).** Change the path in `KENSHI_PATH` if Kenshi is not installed in the default Steam folder.',
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsBatCode,
    },
    {
      type: 'paragraph',
      text: 'Open UDP `27015` once in PowerShell as Administrator:',
    },
    {
      type: 'code',
      filename: 'firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'paragraph',
      text: '**Docker on Linux (option 2).** Put your copy of Kenshi in `./kenshi` and `meitou.server.json` in `./data`, then save `docker-compose.yml` in `/opt/kenshi-server`:',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Run these three commands in `/opt/kenshi-server`:',
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: dockerRunCode,
    },
    {
      type: 'paragraph',
      text: 'Linux without Docker: unpack the Linux build of MeitouClient and start it with your `KENSHI_PATH` and `MEITOU_DATA_DIR` — the ready launcher is in the [Kenshi dedicated server setup guide](/en/kenshi/guides/kenshi-dedicated-server-setup/). Optional auto-update scripts `update_server.ps1` (Windows) and `update_server.sh` (Linux) are there too; you can skip them for the first start.',
    },
    {
      type: 'heading',
      id: 'steps',
      text: 'From zero to playing (7 steps)',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        '**Create the folders.** Windows: `C:\\Servers\\Kenshi\\data`. Docker: `/opt/kenshi-server/kenshi` and `/opt/kenshi-server/data`. **How to check:** both folders exist.',
        '**Add the files.** Windows: put `MeitouClient.exe` and `start_server.bat` into `C:\\Servers\\Kenshi`. Docker: copy your Kenshi game folder into `./kenshi`. **How to check:** `MeitouClient.exe` sits next to `start_server.bat`; in Docker, `./kenshi` contains the game `data` folder.',
        '**Paste `meitou.server.json`.** Put the file into the `data` folder with your 2–3 changed lines saved. **How to check:** the file is valid JSON with no `//` comments and no trailing commas.',
        '**Open UDP `27015`.** On Windows run the PowerShell command above as Administrator. On Linux run `sudo ufw allow 27015/udp`, or build rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi). Also open UDP `27015` in the router or hosting provider panel. **How to check:** the rule is listed in the firewall and the port is open at the provider.',
        '**Start the server.** Windows: double-click `start_server.bat`. Docker: run `docker compose up -d` in `/opt/kenshi-server`. **How to check:** the Windows window stays open, or `docker compose ps` shows `kenshi` as `Up`.',
        '**Find `listening on`.** Look in the server window or logs (`docker compose logs -f kenshi`) for the line with `listening on`. **How to check:** `listening on` is there and there is no `cannot listen` error.',
        '**Join from the client.** Open the same MeitouClient `v0.53.0`, use direct connect and enter `IP:27015`. Enter the password from `meitou.server.json` if you set one, and accept the rules if `rules.txt` exists. **How to check:** you see the world and a friend can join with the same version.',
      ],
    },
    {
      type: 'heading',
      id: 'stop-save',
      text: 'How to stop the server and save the world',
    },
    {
      type: 'paragraph',
      text: 'Do not close the server window with the X button and do not run `docker stop`: the server autosaves only every 10 minutes, so progress since the last save is lost. Stop it properly: in the web dashboard (Server tab) or through RCON run `save`, wait for confirmation, then run `stop`. After the server exits, copy the whole `data` folder into your backup (`C:\\Servers\\Kenshi\\data` on Windows or `/opt/kenshi-server/data` in Docker) — it holds the settings and all saves. Enabling the web dashboard or RCON is described in the [meitou.server.json settings guide](/en/kenshi/guides/kenshi-server-json-settings-explained/).',
    },
    {
      type: 'heading',
      id: 'troubleshooting',
      text: 'If it does not start — 4 common errors',
    },
    {
      type: 'table',
      headers: ['What you see', 'Why', 'What to do'],
      rows: [
        [
          '`unknown key` (exit code `2`)',
          'A typo, an extra key or `//` comments in `meitou.server.json`.',
          'Copy the clean JSON block above again: only `serverName`, `listen`, `playerMode`, `maxPlayers` and `serverPassword`. Check quotes and commas.',
        ],
        [
          'The port is busy (exit code `8`)',
          'UDP `27015` is already used by another server or program.',
          'Stop the old server or change the port in `meitou.server.json`, in the firewall and in the Docker port mapping.',
        ],
        [
          'The server stays in the main menu with no ticks',
          'No world was chosen: the server was started without a save or a new game.',
          'Start it with `start_server.bat` or `docker compose up -d`. They choose the save or a new game for you. If you run `MeitouClient.exe` by hand, add `--continue` or `--new-game`.',
        ],
        [
          'A friend cannot join',
          'Different MeitouClient versions, different mods, or UDP `27015` is closed.',
          'Install `v0.53.0` on both sides, use the same mods in the same order and open UDP `27015` in the server firewall, router and provider.',
        ],
      ],
    },
    {
      type: 'heading',
      id: 'next',
      text: 'Where to go next',
    },
    {
      type: 'list',
      items: [
        'More detail on Windows, Docker and Linux: [Kenshi dedicated server setup](/en/kenshi/guides/kenshi-dedicated-server-setup/).',
        'Every setting explained: [meitou.server.json settings](/en/kenshi/guides/kenshi-server-json-settings-explained/).',
        'RAM, mods and backups: [Kenshi RAM, CPU and mod sync guide](/en/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
        'Tools: [meitou.server.json generator](/en/kenshi/config-generator/), [start script and Docker generator](/en/kenshi/start-script-generator/), [RAM and CPU calculator](/en/kenshi/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в Kenshi с друзьями без чтения длинных инструкций? Здесь всё готово: копируйте файлы, меняйте две строки, запускайте сервер и зовите друзей. Всё проверено на MeitouClient `v0.53.0`.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится (список на 30 секунд)',
    },
    {
      type: 'list',
      items: [
        'Легальная копия **Kenshi** на сервере.',
        'Одинаковая версия MeitouClient `v0.53.0` на сервере и у всех друзей.',
        'Примерно 8–12 ГБ RAM на 4–8 игроков.',
        'Открытый порт UDP `27015` на сервере.',
      ],
    },
    {
      type: 'heading',
      id: 'folders',
      text: 'Где что лежит (дерево папок)',
    },
    {
      type: 'paragraph',
      text: 'Создайте одну папку для сервера. Положите в неё файлы запуска, а внутри `data` будут настройки и сохранения.',
    },
    {
      type: 'code',
      filename: 'Windows: C:\\Servers\\Kenshi\\',
      lang: 'text',
      code: windowsTreeRu,
    },
    {
      type: 'code',
      filename: 'Docker: /opt/kenshi-server/',
      lang: 'text',
      code: dockerTreeRu,
    },
    {
      type: 'heading',
      id: 'ready-files',
      text: 'Готовые файлы (скопируйте и поменяйте 2–3 строки)',
    },
    {
      type: 'paragraph',
      text: 'Сначала `meitou.server.json`. Это чистый JSON без комментариев: скопируйте его и поменяйте только значения, описанные сразу под блоком.',
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: minimalConfigCode,
    },
    {
      type: 'paragraph',
      text: 'Поменяйте `serverName`, `maxPlayers` и `serverPassword` (или удалите строку `serverPassword`, если хотите сервер без пароля). `listen` оставьте `27015`, а `playerMode` — `"clans"`. Положите файл в папку `data`: `C:\\Servers\\Kenshi\\data\\meitou.server.json` на Windows или `/opt/kenshi-server/data/meitou.server.json` в Docker. Не оставляйте в файле комментарии `//`: JSON их не понимает, и сервер может не запуститься — копируйте чистый блок выше.',
    },
    {
      type: 'paragraph',
      text: '**Вариант 1 — Windows.** Измените путь в `KENSHI_PATH`, если Kenshi стоит не в стандартной папке Steam.',
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsBatCode,
    },
    {
      type: 'paragraph',
      text: 'Один раз откройте UDP `27015` в PowerShell от имени администратора:',
    },
    {
      type: 'code',
      filename: 'firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'paragraph',
      text: '**Вариант 2 — Docker (Linux).** Положите копию Kenshi в `./kenshi`, а `meitou.server.json` — в `./data`, затем сохраните `docker-compose.yml` в `/opt/kenshi-server`:',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Выполните три команды в папке `/opt/kenshi-server`:',
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: dockerRunCode,
    },
    {
      type: 'paragraph',
      text: 'Linux без Docker: распакуйте Linux-сборку MeitouClient и запустите её со своими `KENSHI_PATH` и `MEITOU_DATA_DIR` — готовый скрипт запуска описан в [гайде по запуску сервера Kenshi](/ru/kenshi/guides/kenshi-dedicated-server-setup/). Там же лежат необязательные скрипты автообновления `update_server.ps1` (Windows) и `update_server.sh` (Linux); для первого запуска они не нужны.',
    },
    {
      type: 'heading',
      id: 'steps',
      text: 'Порядок действий от нуля до игры',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        '**Создайте папки.** Windows: `C:\\Servers\\Kenshi\\data`. Docker: `/opt/kenshi-server/kenshi` и `/opt/kenshi-server/data`. **Как проверить:** обе папки существуют.',
        '**Положите файлы.** Windows: `MeitouClient.exe` и `start_server.bat` в `C:\\Servers\\Kenshi`. Docker: скопируйте папку с игрой Kenshi в `./kenshi`. **Как проверить:** `MeitouClient.exe` лежит рядом с `start_server.bat`; в Docker внутри `./kenshi` есть папка игры `data`.',
        '**Вставьте `meitou.server.json`.** Положите файл в папку `data` с уже изменёнными 2–3 строками. **Как проверить:** файл — корректный JSON без комментариев `//` и лишних запятых.',
        '**Откройте UDP `27015`.** В Windows выполните команду PowerShell выше от администратора. В Linux — `sudo ufw allow 27015/udp` или соберите правила в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi). Если сервер за роутером или у хостинга, откройте UDP `27015` и там. **Как проверить:** правило есть в файрволе, а порт открыт в панели провайдера.',
        '**Запустите сервер.** Windows: двойной клик по `start_server.bat`. Docker: `docker compose up -d` в `/opt/kenshi-server`. **Как проверить:** окно в Windows не закрывается, а в Docker команда `docker compose ps` показывает `kenshi` в статусе `Up`.',
        '**Найдите строку `listening on`.** Посмотрите окно сервера или логи (`docker compose logs -f kenshi`) и найдите строку с `listening on`. **Как проверить:** строка `listening on` есть, а ошибки `cannot listen` нет.',
        '**Зайдите с клиента.** Откройте тот же MeitouClient `v0.53.0`, выберите прямое подключение и введите `IP:27015`. Введите пароль из `meitou.server.json`, если вы его задали, и примите правила, если есть `rules.txt`. **Как проверить:** вы видите мир, и друг может зайти с той же версией.',
      ],
    },
    {
      type: 'heading',
      id: 'stop-save',
      text: 'Как выключить сервер и сохранить мир',
    },
    {
      type: 'paragraph',
      text: 'Не закрывайте окно сервера крестиком и не запускайте `docker stop`: сервер сам сохраняется только раз в 10 минут, поэтому прогресс после последнего сохранения пропадёт. Выключайте правильно: в веб-админке (вкладка Server) или через RCON выполните `save`, дождитесь подтверждения, затем `stop`. После остановки скопируйте в бэкап всю папку `data` (`C:\\Servers\\Kenshi\\data` в Windows или `/opt/kenshi-server/data` в Docker) — там настройки и все сохранения. Как включить веб-админку или RCON, описано в [гайде по настройке meitou.server.json](/ru/kenshi/guides/kenshi-server-json-settings-explained/).',
    },
    {
      type: 'heading',
      id: 'troubleshooting',
      text: 'Если не запускается — 4 частые ошибки',
    },
    {
      type: 'table',
      headers: ['Что видите', 'Почему', 'Что сделать'],
      rows: [
        [
          '`unknown key` (код `2`)',
          'Опечатка, лишний ключ или комментарии `//` в `meitou.server.json`.',
          'Скопируйте чистый JSON выше заново: только `serverName`, `listen`, `playerMode`, `maxPlayers` и `serverPassword`. Проверьте кавычки и запятые.',
        ],
        [
          'Порт занят (код `8`)',
          'UDP `27015` уже занят другим сервером или программой.',
          'Остановите старый сервер или смените порт в `meitou.server.json`, в файрволе и в пробросе портов Docker.',
        ],
        [
          'Сервер висит в главном меню, тиков нет',
          'Не выбран мир: сервер запущен без сохранения или новой игры.',
          'Запускайте через `start_server.bat` или `docker compose up -d` — они сами выберут сохранение или новую игру. Если запускаете `MeitouClient.exe` вручную, добавьте `--continue` или `--new-game`.',
        ],
        [
          'Друг не может зайти',
          'Разные версии MeitouClient, разные моды или закрыт UDP `27015`.',
          'Поставьте `v0.53.0` всем, включите одинаковые моды в одном порядке и откройте UDP `27015` в файрволе сервера, роутере и панели провайдера.',
        ],
      ],
    },
    {
      type: 'heading',
      id: 'next',
      text: 'Куда идти дальше',
    },
    {
      type: 'list',
      items: [
        'Подробно про Windows, Docker и Linux: [гайд по запуску сервера Kenshi](/ru/kenshi/guides/kenshi-dedicated-server-setup/).',
        'Все настройки: [разбор meitou.server.json](/ru/kenshi/guides/kenshi-server-json-settings-explained/).',
        'RAM, моды и бэкапы: [гайд по RAM, CPU и синхронизации модов](/ru/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
        'Инструменты: [генератор meitou.server.json](/ru/kenshi/config-generator/), [генератор скриптов запуска и Docker](/ru/kenshi/start-script-generator/), [калькулятор RAM и CPU](/ru/kenshi/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi).',
      ],
    },
  ],
};

export default content;
