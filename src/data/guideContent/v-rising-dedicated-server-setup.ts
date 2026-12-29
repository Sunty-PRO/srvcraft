import type { GuideContent } from '../guides';

const steamCmdWindowsCode = [
  'mkdir C:\\Servers\\VRising',
  'steamcmd.exe +force_install_dir C:\\Servers\\VRising +login anonymous +app_update 1829350 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'setlocal',
  'rem ServerHostSettings.json and ServerGameSettings.json in save-data\\Settings are authoritative.',
  'rem Do not add CLI port or player-cap overrides unless you intend them to take priority over JSON.',
  'cd /d C:\\Servers\\VRising',
  'if not exist "save-data\\Settings" mkdir "save-data\\Settings"',
  'if not exist "save-data\\Saves" mkdir "save-data\\Saves"',
  'set SteamAppId=1604030',
  'VRisingServer.exe -persistentDataPath "C:\\Servers\\VRising\\save-data"',
  'pause',
  'endlocal',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "V Rising UDP 9876-9877" -Direction Inbound -Protocol UDP -LocalPort 9876-9877 -Action Allow',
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
  '      # SERVERNAME is required by the image and overrides Name in ServerHostSettings.json.',
  '      # All other settings come from ./persistentdata/Settings JSON files.',
  '      # Avoid optional port, world-name or per-setting env overrides: they take priority over JSON.',
  '      SERVERNAME: "SrvCraft V Rising"',
  '      TZ: "UTC"',
  '      WINEDEBUG: "fixme-all"',
  '    volumes:',
  '      - ./server:/mnt/vrising/server',
  '      - ./persistentdata:/mnt/vrising/persistentdata',
].join('\n');

const composeRunCode = [
  'mkdir -p server persistentdata',
  'docker compose up -d',
  'docker compose logs -f vrising',
].join('\n');

const ufwCode = [
  "sudo ufw allow 9876:9877/udp comment 'V Rising game + query'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkPortsCode = [
  "sudo ss -lunp | grep -E '9876|9877'",
  'docker compose logs -f vrising',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'V Rising runs as a standalone dedicated server installed through SteamCMD app `1829350`. The official server is Windows-only; on Linux it runs through the community `trueosiris/vrising` Docker image with Wine. The server listens on UDP `9876` for game traffic and UDP `9877` for server-browser queries. Do not edit the default templates in `VRisingServer_Data/StreamingAssets/Settings/` because Steam updates overwrite them: put `ServerHostSettings.json` and `ServerGameSettings.json` in `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings` on Windows or in `<persistentDataPath>/Settings` when you launch with `-persistentDataPath`. This guide gets a clean server running on Windows, Linux or Docker and verifies that players can join.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'A host with 2 vCPU and 4–6 GB RAM for a small 4-player server; plan 8–12 GB for 10 players and 16–32 GB for a full 40-slot public server (the official 1.1 cap is 128 players, with 40 as a practical planning tier).',
        'SteamCMD installed and able to reach Steam content servers.',
        'UDP `9876` and UDP `9877` open on the VPS firewall and on your hosting provider firewall or security group. Both `Port` and `QueryPort` are needed for the server list; direct connect only needs `Port`.',
        'A public IPv4 address; players connect through the server browser or directly by IP and port.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option A — Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `1829350` into `C:\\Servers\\VRising`. You can also install V Rising Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. Install the Visual C++ Redistributable 2015–2022 x64 if `VRisingServer.exe` exits with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`. Place `ServerHostSettings.json` and `ServerGameSettings.json` in the persistent `Settings` folder — `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings` by default, or `C:\\Servers\\VRising\\save-data\\Settings` when using the generated `-persistentDataPath` launcher. Leave `VRisingServer_Data\\StreamingAssets\\Settings` as the untouched default templates, then generate `start_server.bat` in the [V Rising Startup Script Generator](/en/v-rising/start-script-generator/) (choose the Windows `.bat` tab). Saves go to `<persistentDataPath>\\Saves`.',
    },
    {
      type: 'code',
      filename: 'install-vrising.bat',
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
      text: 'Compare the Linux and Windows paths for server files, settings, save data and logs:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        [
          'Server files: `./server` mounted to `/mnt/vrising/server` (overwritten by updates, plus `./persistentdata` mounted to `/mnt/vrising/persistentdata`)',
          'Server files: `C:\\Servers\\VRising\\`',
        ],
        [
          'Settings: `./persistentdata/Settings` (container `/mnt/vrising/persistentdata/Settings`)',
          'Settings: `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings\\` or `<persistentDataPath>\\Settings\\` (launcher: `C:\\Servers\\VRising\\save-data\\Settings\\`)',
        ],
        [
          'Save data: `./persistentdata/Saves` (container `/mnt/vrising/persistentdata/Saves`)',
          'Save data: `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Saves\\` or `<persistentDataPath>\\Saves\\`',
        ],
        [
          'Logs: `docker compose logs -f vrising` (or the log file inside `./server`)',
          'Logs: `C:\\Servers\\VRising\\logs\\VRisingServer.log`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Settings priority is: CLI flags / environment overrides > `<persistentDataPath>/Settings` > `VRisingServer_Data/StreamingAssets/Settings` defaults. This guide uses the JSON mode: the `.bat` passes only `-persistentDataPath`, and the Compose file only sets `SERVERNAME` (required by the Docker image and overriding `Name`), `TZ` and `WINEDEBUG`. Do not add `-gamePort`, `-queryPort`, `-maxUsers`, `GAMEPORT`, `WORLDNAME` or `HOST_SETTINGS_*` unless you deliberately want them to override the JSON files.',
    },
    {
      type: 'paragraph',
      text: 'Open UDP 9876–9877 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=v-rising).',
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
      text: 'The official V Rising dedicated server is released only for Windows. On Linux the community `trueosiris/vrising` image wraps Wine and SteamCMD, and the current image needs an `entrypoint` that strips CRLF from `/start.sh`. The image mounts `/mnt/vrising/server` for Steam files (replaced on updates) and `/mnt/vrising/persistentdata` for `Settings/` and `Saves/`; the image copies default settings into `persistentdata/Settings` on first start and updates the server through SteamCMD on every container start. The Compose file keeps JSON authoritative: apart from `SERVERNAME` (required by the image and overriding `Name`), it does not set `GAMEPORT`, `QUERYPORT`, `WORLDNAME` or `HOST_SETTINGS_*`, because those env variables would override the JSON files. If you deliberately use `HOST_SETTINGS_*`/`GAME_SETTINGS_*`, nested keys use `__` (for example `HOST_SETTINGS_Rcon__Enabled=true`). Publish both UDP ports, and if you enable RCON, publish TCP 25575 manually. `stop_grace_period: 120s` gives the server time for a clean shutdown, and `pull_policy: always` is intentionally omitted by default. Docker README note: when the server is passworded, joining via Steam may not work — use the in-game server browser instead.',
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
      type: 'heading',
      id: 'ports',
      text: 'Open UDP 9876–9877',
    },
    {
      type: 'paragraph',
      text: 'V Rising uses UDP only. Open `9876` (Port) and `9877` (QueryPort) as a range to appear in the server list; for direct connect only the game port `9876` is required. On Ubuntu with ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-vrising.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Open ports on both firewalls',
      text: 'A local `ufw allow` does not help if your hosting provider firewall or cloud security group blocks UDP 9876–9877. Open both UDP ports there as well, and do not forward TCP for game traffic. Add TCP 25575 only when `Rcon.Enabled` is true. Generate the matching rules and router forwarding rows in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=v-rising).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure server settings',
    },
    {
      type: 'paragraph',
      text: 'V Rising splits configuration into two strict JSON files placed in `<persistentDataPath>/Settings` (Docker: `./persistentdata/Settings`, Windows default: `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings`): `ServerHostSettings.json` for name, ports, player cap, presets, auto-save and RCON, and `ServerGameSettings.json` for PvP or PvE, numeric difficulty/mode/damage enums, clan size and multipliers. Keep `GameSettingsPreset` empty when using a custom `ServerGameSettings.json`. Stop the server before replacing them and avoid comments, trailing commas and single quotes. Build both files without syntax mistakes in the SrvCraft generators:',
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
        'Check logs (`docker compose logs -f vrising`, `logs\\VRisingServer.log` or the server console) for startup errors and confirm the world loaded.',
        'Confirm UDP listeners on the host: `9876` game and `9877` query by default.',
        'Join from the game client via the server browser, or directly by IP and port; if the server is passworded and Docker Steam join fails, use the in-game server browser. Create a vampire and confirm the world save appears in `<persistentDataPath>\\Saves` (Docker: `./persistentdata/Saves`).',
        'Stop the server once, copy the whole persistent folder (`save-data` or `./persistentdata`, including `Settings/` and `Saves/`) somewhere safe, and restart to confirm persistence.',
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
      text: 'V Rising работает как отдельный выделенный сервер, устанавливаемый через SteamCMD (app `1829350`). Официальный сервер выпускается только под Windows; на Linux его запускают через community-образ `trueosiris/vrising` с Wine. Сервер слушает UDP `9876` для игрового трафика и UDP `9877` для запросов списка серверов. Не редактируйте шаблоны по умолчанию в `VRisingServer_Data/StreamingAssets/Settings/` — обновления Steam их перезаписывают: кладите `ServerHostSettings.json` и `ServerGameSettings.json` в `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings` в Windows или в `<persistentDataPath>/Settings` при запуске с `-persistentDataPath`. Этот гайд поможет чисто запустить сервер на Windows, Linux или в Docker и проверить подключение игроков.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Хост с 2 vCPU и 4–6 ГБ RAM для небольшого сервера на 4 игроков; планируйте 8–12 ГБ на 10 игроков и 16–32 ГБ для публичного сервера на 40 слотов (официальный лимит 1.1 — 128 игроков, а 40 — практический ориентир).',
        'Установленный SteamCMD с доступом к серверам загрузки Steam.',
        'Открытые UDP `9876` и UDP `9877` в файрволе VPS и в файрволе или security group хостинг-провайдера. Для списка серверов нужны оба порта, `Port` и `QueryPort`; для прямого подключения достаточно `Port`.',
        'Публичный IPv4-адрес; игроки подключаются через список серверов или напрямую по IP и порту.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант A — настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `1829350` в `C:\\Servers\\VRising`. Также можно установить V Rising Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Установите Visual C++ Redistributable 2015–2022 x64, если `VRisingServer.exe` завершается с ошибкой об отсутствии `VCRUNTIME140.dll` или `MSVCP140.dll`. Положите `ServerHostSettings.json` и `ServerGameSettings.json` в persistent-папку `Settings` — по умолчанию `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings` или `C:\\Servers\\VRising\\save-data\\Settings` при использовании сгенерированного лаунчера с `-persistentDataPath`. Не трогайте `VRisingServer_Data\\StreamingAssets\\Settings` — там дефолтные шаблоны, затем сгенерируйте `start_server.bat` в [генераторе скрипта запуска V Rising](/ru/v-rising/start-script-generator/) (вкладка Windows `.bat`). Сохранения лежат в `<persistentDataPath>\\Saves`.',
    },
    {
      type: 'code',
      filename: 'install-vrising.bat',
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
      text: 'Сравните пути Linux и Windows для файлов сервера, настроек, сохранений и логов:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        [
          'Файлы сервера: `./server` смонтирован в `/mnt/vrising/server` (перезаписывается обновлениями; плюс `./persistentdata` в `/mnt/vrising/persistentdata`)',
          'Файлы сервера: `C:\\Servers\\VRising\\`',
        ],
        [
          'Настройки: `./persistentdata/Settings` (в контейнере `/mnt/vrising/persistentdata/Settings`)',
          'Настройки: `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings\\` или `<persistentDataPath>\\Settings\\` (лаунчер: `C:\\Servers\\VRising\\save-data\\Settings\\`)',
        ],
        [
          'Сохранения: `./persistentdata/Saves` (в контейнере `/mnt/vrising/persistentdata/Saves`)',
          'Сохранения: `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Saves\\` или `<persistentDataPath>\\Saves\\`',
        ],
        [
          'Логи: `docker compose logs -f vrising` (или файл лога в `./server`)',
          'Логи: `C:\\Servers\\VRising\\logs\\VRisingServer.log`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Приоритет настроек: флаги CLI / переменные окружения > `<persistentDataPath>/Settings` > дефолты `VRisingServer_Data/StreamingAssets/Settings`. Этот гайд использует режим через JSON: `.bat` передаёт только `-persistentDataPath`, а Compose задаёт только `SERVERNAME` (обязателен для Docker-образа и перекрывает `Name`), `TZ` и `WINEDEBUG`. Не добавляйте `-gamePort`, `-queryPort`, `-maxUsers`, `GAMEPORT`, `WORLDNAME` или `HOST_SETTINGS_*`, если только не хотите осознанно перекрыть JSON-файлы.',
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 9876–9877 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=v-rising).',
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
      text: 'Официальный выделенный сервер V Rising выпускается только под Windows. На Linux community-образ `trueosiris/vrising` оборачивает Wine и SteamCMD, и актуальному образу нужен `entrypoint`, убирающий CRLF из `/start.sh`. Образ монтирует `/mnt/vrising/server` для файлов Steam (заменяются обновлениями) и `/mnt/vrising/persistentdata` для `Settings/` и `Saves/`; при первом старте образ копирует настройки по умолчанию в `persistentdata/Settings` и обновляет сервер через SteamCMD при каждом старте контейнера. Compose-файл оставляет JSON главным источником: кроме `SERVERNAME` (обязателен для образа и перекрывает `Name`), он не задаёт `GAMEPORT`, `QUERYPORT`, `WORLDNAME` и `HOST_SETTINGS_*`, потому что эти переменные перекрыли бы JSON-файлы. Если вы осознанно используете `HOST_SETTINGS_*`/`GAME_SETTINGS_*`, вложенные ключи пишутся через `__` (например, `HOST_SETTINGS_Rcon__Enabled=true`). Публикуйте оба UDP-порта, а при включённом RCON вручную пробросьте TCP 25575. `stop_grace_period: 120s` даёт серверу время корректно завершиться, а `pull_policy: always` по умолчанию намеренно не задаётся. Примечание README Docker: если на сервере стоит пароль, подключение через Steam может не работать — используйте список серверов в игре.',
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
      type: 'heading',
      id: 'ports',
      text: 'Открываем UDP 9876–9877',
    },
    {
      type: 'paragraph',
      text: 'V Rising использует только UDP. Откройте `9876` (Port) и `9877` (QueryPort) диапазоном, чтобы сервер был в списке; для прямого подключения достаточно игрового порта `9876`. На Ubuntu с ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-vrising.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Откройте порты в обоих файрволах',
      text: 'Локальный `ufw allow` не поможет, если файрвол или security group хостинг-провайдера блокирует UDP 9876–9877. Откройте оба UDP-порта и там и не пробрасывайте TCP для игрового трафика. TCP 25575 добавляйте только при `Rcon.Enabled=true`. Сгенерируйте подходящие правила и строки проброса на роутере в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=v-rising).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Настройка сервера',
    },
    {
      type: 'paragraph',
      text: 'V Rising разделяет конфигурацию на два строгих JSON-файла в `<persistentDataPath>/Settings` (Docker: `./persistentdata/Settings`, Windows по умолчанию: `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings`): `ServerHostSettings.json` для названия, портов, лимита игроков, пресетов, автосохранения и RCON и `ServerGameSettings.json` для PvP или PvE, числовых enum сложности/режима/урона, размера клана и множителей. Оставляйте `GameSettingsPreset` пустым при использовании собственного `ServerGameSettings.json`. Остановите сервер перед заменой и избегайте комментариев, висячих запятых и одинарных кавычек. Соберите оба файла без ошибок в генераторах SrvCraft:',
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
        'Проверьте логи (`docker compose logs -f vrising`, `logs\\VRisingServer.log` или консоль сервера) на ошибки запуска и убедитесь, что мир загрузился.',
        'Убедитесь, что на хосте слушаются UDP-порты: `9876` игровой и `9877` query по умолчанию.',
        'Подключитесь из игрового клиента через список серверов или напрямую по IP и порту; если сервер с паролем и Steam join в Docker не работает, используйте список серверов в игре. Создайте персонажа и проверьте, что сохранение появилось в `<persistentDataPath>\\Saves` (Docker: `./persistentdata/Saves`).',
        'Остановите сервер, скопируйте всю persistent-папку (`save-data` или `./persistentdata` вместе с `Settings/` и `Saves/`) в надёжное место и запустите снова, чтобы убедиться в сохранении прогресса.',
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
