import type { GuideContent } from '../guides';

const steamCmdCode = [
  'mkdir C:\\Servers\\7dtd',
  'steamcmd.exe +force_install_dir C:\\Servers\\7dtd +login anonymous +app_update 294420 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'rem ServerName, ServerPort and TelnetPort are configured in serverconfig.xml.',
  'rem SteamCMD validate can overwrite serverconfig.xml with the stock file.',
  'rem Back up your edited config or copy it to a custom name and pass it via -configfile.',
  'rem Variables below are informational only and are not read by 7DaysToDieServer.exe.',
  'set "SERVER_NAME=SrvCraft 7 Days to Die"',
  'set "CONFIG_FILE=serverconfig.xml"',
  'set "GAME_PORT=26900"',
  'set "QUERY_PORT_START=26901"',
  'set "QUERY_PORT_END=26903"',
  'set "TELNET_PORT=8081"',
  'cd /d C:\\Servers\\7dtd',
  '7DaysToDieServer.exe -logfile logs\\output_log.txt -quit -batchmode -nographics -configfile=serverconfig.xml -dedicated',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "7 Days to Die TCP 26900" -Direction Inbound -Protocol TCP -LocalPort 26900 -Action Allow',
  'New-NetFirewallRule -DisplayName "7 Days to Die UDP 26900-26903" -Direction Inbound -Protocol UDP -LocalPort 26900-26903 -Action Allow',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  sdtd:',
  '    image: vinanrra/7dtd-server:latest',
  '    container_name: sdtd',
  '    restart: unless-stopped',
  '    stop_grace_period: 120s',
  '    # The image README/EXPOSE lists query UDP 26901-26902, but 7 Days to Die uses three',
  '    # consecutive query ports derived from ServerPort (26901-26903 by default); publish all three.',
  '    # Telnet (TCP 8081) is not published by default; use an SSH tunnel or publish it only to trusted IPs.',
  '    # ServerName, ServerPort and TelnetPort are configured in ./serverfiles/sdtdserver.xml',
  '    ports:',
  '      - "26900:26900/tcp"',
  '      - "26900:26900/udp"',
  '      - "26901-26903:26901-26903/udp"',
  '    environment:',
  '      # Use "3" once to update the server, then return to "1".',
  '      START_MODE: "1"',
  '      VERSION: "stable"',
  '      PUID: "1000"',
  '      PGID: "1000"',
  '      TimeZone: "UTC"',
  '      MONITOR: "YES"',
  '    volumes:',
  '      - ./7DaysToDie:/home/sdtdserver/.local/share/7DaysToDie/',
  '      - ./serverfiles:/home/sdtdserver/serverfiles/',
  '      - ./logs:/home/sdtdserver/log/',
  '    # 16 GB matches the official recommended RAM for dedicated servers; 8 GB is minimum only.',
  '    deploy:',
  '      resources:',
  '        limits:',
  '          memory: "16g"',
].join('\n');

const composeRunCode = [
  'mkdir -p 7DaysToDie serverfiles logs',
  'docker compose up -d',
  'docker compose logs -f sdtd',
].join('\n');

const ufwCode = [
  "sudo ufw allow 26900/tcp comment '7DTD game TCP'",
  "sudo ufw allow 26900/udp comment '7DTD game UDP'",
  "sudo ufw allow 26901:26903/udp comment '7DTD query ports'",
  '# Optional Telnet: allow only from a trusted admin IP, or use an SSH tunnel instead.',
  "# sudo ufw allow from <ADMIN_IP> to any port 8081 proto tcp comment '7DTD telnet admin only'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkPortsCode = [
  "sudo ss -lunpt | grep -E '26900|26901|26902|26903'",
  'docker compose logs -f sdtd',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: '7 Days to Die V3.x Dedicated Server (current stable branch around V3.5.0) installs through SteamCMD app `294420` and runs as `7DaysToDieServer.exe` on Windows or the Linux server binary on Linux. Players connect on TCP and UDP `26900`; the next three UDP ports (`26901–26903`) handle server queries, and Telnet (`8081`) and the Web Dashboard (`8080`) are optional admin services. Gameplay rules live in Sandbox Options and the `SandboxCode` property of the config file. This guide gets a clean first boot on Windows, Linux or Docker.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'A host with 2–4 vCPU and 8–12 GB RAM for a small 4–8 player 6K server; 4 vCPU and 16 GB RAM for 8-player 8K maps and larger groups (see the RAM calculator for your exact map, horde and mods).',
        'SteamCMD installed and able to reach Steam content servers.',
        'TCP and UDP `26900` plus UDP `26901–26903` open on the VPS firewall and on your hosting provider firewall or security group.',
        'A valid `serverconfig.xml` (or `sdtdserver.xml` in Docker) with a `SandboxCode`. Generate one with the SrvCraft config tool if you do not have it yet.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option A — Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `294420` into `C:\\Servers\\7dtd`. You can also install 7 Days to Die Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. Install the Visual C++ Redistributable 2015–2022 x64 if `7DaysToDieServer.exe` exits with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`. Place `serverconfig.xml` next to `7DaysToDieServer.exe`, then generate `start_server.bat` in the [7 Days to Die Startup Script Generator](/en/7-days-to-die/start-script-generator/) (choose the Windows `.bat` tab). `ServerName`, `ServerPort` and `TelnetPort` come from `serverconfig.xml`; the matching variables in the `.bat` are informational only. The official Windows launch uses the Unity flags `-quit -batchmode -nographics -configfile=serverconfig.xml -dedicated`. SteamCMD `validate` can overwrite `serverconfig.xml` with the stock file, so back up your edited config before updating — or copy it to a custom name such as `myserver.xml` and pass that with `-configfile=`.',
    },
    {
      type: 'code',
      filename: 'install-7dtd.bat',
      lang: 'bat',
      code: steamCmdCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Compare the Linux and Windows paths for server files, config, saves, worlds and logs:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        [
          'Server files: `/home/sdtdserver/serverfiles/` (Docker) or `~/7dtd/`',
          'Server files: `C:\\Servers\\7dtd\\`',
        ],
        [
          'Config: `serverconfig.xml` in the server folder; Docker image reads `./serverfiles/sdtdserver.xml`',
          'Config: `C:\\Servers\\7dtd\\serverconfig.xml`',
        ],
        [
          'Saves: `~/.local/share/7DaysToDie/Saves/` (Docker `./7DaysToDie/Saves/`)',
          'Saves: `%APPDATA%\\7DaysToDie\\Saves\\`',
        ],
        [
          'Worlds: `~/.local/share/7DaysToDie/GeneratedWorlds/`',
          'Worlds: `%APPDATA%\\7DaysToDie\\GeneratedWorlds\\`',
        ],
        [
          'Logs: `logs/output_log.txt` or Docker `./logs/`',
          'Logs: `C:\\Servers\\7dtd\\logs\\output_log.txt`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open TCP/UDP 26900 and UDP 26901–26903 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=7-days-to-die).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Option B — Linux with Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'The community `vinanrra/7dtd-server` image wraps LinuxGSM, SteamCMD and backups, and works on Linux hosts where you prefer containers. It supports only a small set of environment variables: `START_MODE`, `VERSION`, `PUID`, `PGID`, `TimeZone` and `MONITOR` (plus optional backup and mod variables). It does not read `SERVER_NAME`, `CONFIG_FILE`, `GAME_PORT`, `QUERY_PORT_START`, `QUERY_PORT_END` or `TELNET_PORT`; `ServerName`, `ServerPort` and `TelnetPort` are configured in `./serverfiles/sdtdserver.xml`. Write a Compose file that publishes the game and all three query ports and mounts saves, server files and logs:',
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
      code: composeRunCode,
    },
    {
      type: 'paragraph',
      text: 'Put your server config inside `./serverfiles/sdtdserver.xml` before the first start (copy your `serverconfig.xml` there under the `sdtdserver.xml` name; the image mounts `./serverfiles` to `/home/sdtdserver/serverfiles/`), and keep `ServerPort` on `26900` unless you also update the published ports in `docker-compose.yml`. The game derives three consecutive query ports from `ServerPort` (`26901–26903`), but the image README and its `EXPOSE` line only list `26901–26902`; publish and allow all three UDP ports `26901–26903` anyway. Telnet `8081` is not published by default — reach it through an SSH tunnel or publish it only to trusted IPs if you enable Telnet. The Compose file includes `stop_grace_period: 120s` and a `16g` memory limit (the official recommended server RAM; `8g` is only the minimum). The generator matches this file: with Auto-update enabled it adds `pull_policy: always` and sets `START_MODE: "3"` with a warning comment, and after one update run you return `START_MODE` to `"1"`.',
    },
    {
      type: 'heading',
      id: 'migration',
      text: 'Migrating V2.6 → V3.x',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Stop the server and back up `Saves/`, `GeneratedWorlds/`, `serverconfig.xml` (or `./serverfiles/sdtdserver.xml` in Docker) and your mods folder.',
        'Write down the old V2.6 values for difficulty, day/night length, Blood Moon frequency/range/enemy count, zombie speeds, XP, loot and drop on death.',
        'Recreate those rules in Sandbox Options in game, copy the generated Sandbox Code and paste it into `SandboxCode` in the config file.',
        'Remove the old removed XML keys, start the server and verify the world, ports and one Blood Moon before inviting players.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Old keys are ignored and saves do not roll back',
      text: 'V3.0 removed 30 properties from `serverconfig.xml` and moved them into Sandbox Options / `SandboxCode`: difficulty, damage and progression (`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`); day/weather/death (`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`); zombies and AI (`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`); Blood Moon (`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`); loot and air drops (`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`). V3.x silently ignores them, and existing saves are migrated forward rather than rolled back to V2.6 — keep the full backup until the upgraded server is verified. If you upgrade from V3.0 to V3.1+, regenerate `SandboxCode` because its encoding changed.',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Open TCP/UDP 26900 and UDP 26901–26903',
    },
    {
      type: 'paragraph',
      text: 'The game port is both TCP and UDP; query traffic uses three consecutive UDP ports derived from `ServerPort`. Open `26900/tcp`, `26900/udp` and `26901–26903/udp`. Only open Telnet `8081/tcp` or Web Dashboard `8080/tcp` if you use them and can restrict them to trusted IPs. On Ubuntu with ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-7dtd.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Open ports on both firewalls',
      text: 'A local `ufw allow` does not help if your hosting provider firewall or cloud security group blocks the ports. Open TCP/UDP `26900` and UDP `26901–26903` there as well, and never expose Telnet or the Web Dashboard to the public internet without a strong password and IP allowlist. Build the exact TCP/UDP rules and router forwarding rows in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=7-days-to-die).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure serverconfig.xml and SandboxCode',
    },
    {
      type: 'paragraph',
      text: 'The Windows/Linux server reads `serverconfig.xml` from its root folder, while the Docker image reads `sdtdserver.xml` in its serverfiles folder. Generate a valid V3.x file with XML escaping and a `SandboxCode` (default `AAAJABJACJADJARFBNC` equals the old Adventurer preset), or build a matching Windows or Docker startup script:',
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
        'Check the console or logs (`logs\\output_log.txt`, `docker compose logs -f sdtd`) for startup errors and confirm the world loaded.',
        'Confirm listeners on the host: TCP/UDP `26900`, UDP `26901–26903` and TCP `8081` if Telnet is enabled.',
        'Join from the game client by IP and game port `26900`, create a character, check that Sandbox Options match your `SandboxCode` and confirm the world appears under the save name (`GameName`).',
        'Stop the server once, copy `Saves`, `GeneratedWorlds` and the config file, start it again and verify the world still loads before inviting players.',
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
      text: 'Выделенный сервер 7 Days to Die V3.x (актуальная стабильная ветка — примерно V3.5.0) устанавливается через SteamCMD (app `294420`) и запускается как `7DaysToDieServer.exe` на Windows или Linux-бинарником на Linux. Игроки подключаются по TCP и UDP `26900`; следующие три UDP-порта (`26901–26903`) обслуживают запросы списка серверов, а Telnet (`8081`) и веб-панель (`8080`) — необязательные админ-сервисы. Игровые правила хранятся в Sandbox Options и свойстве `SandboxCode` в файле конфига. Гайд поможет выполнить чистый первый запуск на Windows, Linux или в Docker.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Хост с 2–4 vCPU и 8–12 ГБ RAM для небольшого сервера 4–8 игроков на карте 6K; 4 vCPU и 16 ГБ RAM для карты 8K на 8 игроков и больших групп (точный расчёт по карте, орде и модам — в калькуляторе RAM).',
        'Установленный SteamCMD с доступом к серверам загрузки Steam.',
        'Открытые TCP и UDP `26900`, а также UDP `26901–26903` в файрволе VPS и в файрволе или security group хостинг-провайдера.',
        'Валидный `serverconfig.xml` (или `sdtdserver.xml` в Docker) с `SandboxCode`. Если файла ещё нет, создайте его в генераторе конфига SrvCraft.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант A — настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `294420` в `C:\\Servers\\7dtd`. Также можно установить 7 Days to Die Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Установите Visual C++ Redistributable 2015–2022 x64, если `7DaysToDieServer.exe` завершается с ошибкой об отсутствии `VCRUNTIME140.dll` или `MSVCP140.dll`. Положите `serverconfig.xml` рядом с `7DaysToDieServer.exe`, затем сгенерируйте `start_server.bat` в [генераторе скрипта запуска 7 Days to Die](/ru/7-days-to-die/start-script-generator/) (вкладка Windows `.bat`). `ServerName`, `ServerPort` и `TelnetPort` берутся из `serverconfig.xml`; одноимённые переменные в `.bat` носят только информационный характер. Официальный запуск в Windows использует Unity-флаги `-quit -batchmode -nographics -configfile=serverconfig.xml -dedicated`. `validate` в SteamCMD может перезаписать `serverconfig.xml` стандартным файлом, поэтому перед обновлением сохраните копию отредактированного конфига — или скопируйте его под своим именем, например `myserver.xml`, и передайте через `-configfile=`.',
    },
    {
      type: 'code',
      filename: 'install-7dtd.bat',
      lang: 'bat',
      code: steamCmdCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Сравните пути Linux и Windows для файлов сервера, конфига, сохранений, миров и логов:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        [
          'Файлы сервера: `/home/sdtdserver/serverfiles/` (Docker) или `~/7dtd/`',
          'Файлы сервера: `C:\\Servers\\7dtd\\`',
        ],
        [
          'Конфиг: `serverconfig.xml` в папке сервера; Docker-образ читает `./serverfiles/sdtdserver.xml`',
          'Конфиг: `C:\\Servers\\7dtd\\serverconfig.xml`',
        ],
        [
          'Сохранения: `~/.local/share/7DaysToDie/Saves/` (Docker `./7DaysToDie/Saves/`)',
          'Сохранения: `%APPDATA%\\7DaysToDie\\Saves\\`',
        ],
        [
          'Миры: `~/.local/share/7DaysToDie/GeneratedWorlds/`',
          'Миры: `%APPDATA%\\7DaysToDie\\GeneratedWorlds\\`',
        ],
        [
          'Логи: `logs/output_log.txt` или Docker `./logs/`',
          'Логи: `C:\\Servers\\7dtd\\logs\\output_log.txt`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте TCP/UDP 26900 и UDP 26901–26903 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=7-days-to-die).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Вариант B — Linux и Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'Комьюнити-образ `vinanrra/7dtd-server` объединяет LinuxGSM, SteamCMD и бэкапы и подходит для Linux-хостов, где удобнее контейнеры. Он поддерживает лишь небольшой набор переменных окружения: `START_MODE`, `VERSION`, `PUID`, `PGID`, `TimeZone` и `MONITOR` (плюс необязательные переменные бэкапов и модов). Он не читает `SERVER_NAME`, `CONFIG_FILE`, `GAME_PORT`, `QUERY_PORT_START`, `QUERY_PORT_END` и `TELNET_PORT`: `ServerName`, `ServerPort` и `TelnetPort` задаются в `./serverfiles/sdtdserver.xml`. Создайте Compose-файл, публикующий игровые порты и все три query-порта и монтирующий сохранения, файлы сервера и логи:',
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
      code: composeRunCode,
    },
    {
      type: 'paragraph',
      text: 'Положите конфиг в `./serverfiles/sdtdserver.xml` перед первым запуском (скопируйте туда свой `serverconfig.xml` под именем `sdtdserver.xml`; образ монтирует `./serverfiles` в `/home/sdtdserver/serverfiles/`) и оставьте `ServerPort` на `26900`, если только не меняете опубликованные порты в `docker-compose.yml` одновременно. Игра выводит три последовательных query-порта из `ServerPort` (`26901–26903`), но README образа и строка `EXPOSE` перечисляют только `26901–26902`; всё равно публикуйте и открывайте все три UDP-порта `26901–26903`. Telnet `8081` по умолчанию не публикуется — подключайтесь через SSH-туннель или публикуйте его только доверенным IP, если включаете Telnet. В Compose-файле есть `stop_grace_period: 120s` и лимит памяти `16g` (официальная рекомендуемая RAM для сервера; `8g` — только минимум). Генератор выдаёт такой же файл: при включённом автообновлении он добавляет `pull_policy: always` и ставит `START_MODE: "3"` с предупреждающим комментарием, а после одного обновления `START_MODE` возвращают на `"1"`.',
    },
    {
      type: 'heading',
      id: 'migration',
      text: 'Миграция V2.6 → V3.x',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Остановите сервер и сделайте бэкап `Saves/`, `GeneratedWorlds/`, `serverconfig.xml` (или `./serverfiles/sdtdserver.xml` в Docker) и папки модов.',
        'Зафиксируйте старые значения V2.6 для сложности, длины дня и ночи, частоты, разброса и числа врагов Blood Moon, скорости зомби, опыта, лута и выпадения при смерти.',
        'Воссоздайте эти правила в Sandbox Options в игре, скопируйте сгенерированный Sandbox Code и вставьте в `SandboxCode` в файле конфига.',
        'Удалите старые удалённые ключи XML, запустите сервер и проверьте мир, порты и одну Blood Moon, прежде чем звать игроков.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Старые ключи игнорируются, а сейвы не откатываются',
      text: 'В V3.0 из `serverconfig.xml` удалили 30 свойств и перенесли их в Sandbox Options / `SandboxCode`: сложность, урон и прогресс (`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`); день, погода и смерть (`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`); зомби и ИИ (`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`); Blood Moon (`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`); лут и аирдропы (`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`). V3.x молча их игнорирует, а существующие сохранения мигрируют вперёд и не откатываются к V2.6 — держите полный бэкап, пока обновлённый сервер не проверен. При обновлении с V3.0 до V3.1+ перегенерируйте `SandboxCode`: его кодировка изменилась.',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Открываем TCP/UDP 26900 и UDP 26901–26903',
    },
    {
      type: 'paragraph',
      text: 'Игровой порт используется и по TCP, и по UDP; query-трафик идёт по трём последовательным UDP-портам после `ServerPort`. Откройте `26900/tcp`, `26900/udp` и `26901–26903/udp`. Telnet `8081/tcp` и веб-панель `8080/tcp` открывайте только при использовании и ограничивайте доверенными IP. На Ubuntu с ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-7dtd.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Откройте порты в обоих файрволах',
      text: 'Локальный `ufw allow` не поможет, если файрвол или security group хостинг-провайдера блокирует порты. Откройте TCP/UDP `26900` и UDP `26901–26903` и там, и не выставляйте Telnet или веб-панель в интернет без надёжного пароля и списка разрешённых IP. Соберите точные правила TCP/UDP и строки проброса на роутере в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=7-days-to-die).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Настройка serverconfig.xml и SandboxCode',
    },
    {
      type: 'paragraph',
      text: 'Сервер Windows/Linux читает `serverconfig.xml` из корневой папки, а Docker-образ — `sdtdserver.xml` в папке serverfiles. Сгенерируйте валидный файл V3.x с экранированием XML и `SandboxCode` (значение по умолчанию `AAAJABJACJADJARFBNC` соответствует старому пресету Adventurer) или соберите подходящий скрипт запуска для Windows или Docker:',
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
        'Проверьте консоль или логи (`logs\\output_log.txt`, `docker compose logs -f sdtd`) на ошибки запуска и убедитесь, что мир загрузился.',
        'Убедитесь, что на хосте слушаются порты: TCP/UDP `26900`, UDP `26901–26903` и TCP `8081`, если включён Telnet.',
        'Подключитесь из игрового клиента по IP и игровому порту `26900`, создайте персонажа, проверьте, что Sandbox Options совпадают с вашим `SandboxCode`, и убедитесь, что мир появился под именем сохранения (`GameName`).',
        'Остановите сервер, скопируйте `Saves`, `GeneratedWorlds` и файл конфига, запустите снова и убедитесь, что мир загружается, прежде чем звать игроков.',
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
