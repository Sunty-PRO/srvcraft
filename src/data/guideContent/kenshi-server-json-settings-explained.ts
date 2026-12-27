import type { GuideContent } from '../guides';

const exampleConfigCode = [
  '{',
  '  "serverName": "SrvCraft Kenshi",',
  '  "listen": 27015,',
  '  "transport": "udp",',
  '  "playerMode": "clans",',
  '  "maxPlayers": 8,',
  '  "public": false,',
  '  "pauseWhenEmpty": false,',
  '  "motd": "Welcome to SrvCraft Kenshi!",',
  '  "spawnTowns": "Heft,Shark",',
  '  "noOfflineBreakIns": true,',
  '  "freezeOffline": false,',
  '  "noOfflineRaids": false,',
  '  "noOfflineWar": false,',
  '  "charactersPerPlayer": 10,',
  '  "maxHousesPerTown": 1,',
  '  "adminPassword": "change-me",',
  '  "adminPort": 8080,',
  '  "rconPassword": "change-me-too",',
  '  "rconPort": 27020',
  '}',
].join('\n');

const validateCode = [
  'jq . meitou.server.json',
  'python3 -m json.tool meitou.server.json > /dev/null && echo "JSON OK"',
].join('\n');

const dockerAdminCode = [
  'docker run -d --name meitou --restart unless-stopped \\',
  '  -p 27015:27015/udp -p 127.0.0.1:8080:8080/tcp \\',
  '  -v /srv/kenshi:/kenshi:ro -v meitou-data:/data \\',
  '  ghcr.io/vlcekm/meitou-server:0.53.0 \\',
  '  --admin-port 8080 --admin-bind 0.0.0.0',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'A dedicated MeitouClient server reads its server options from `meitou.server.json` — a JSON object whose keys are server options in camelCase (`--no-offline-break-ins` becomes `noOfflineBreakIns`). It is not a dump of every launch flag: CLI-only flags such as `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` and `--stop-with-host` are rejected as unknown keys with exit code 2 if placed in the file. MeitouClient looks for the file in the data folder (`MEITOU_DATA_DIR`), then the working directory, then next to the executable. Invalid JSON, an unknown key or a wrong value type stops startup with exit code 2, so generate the file and validate it before deploying.',
    },
    {
      type: 'heading',
      id: 'keys',
      text: 'Key groups you will actually change',
    },
    {
      type: 'list',
      items: [
        '**Server & network:** `serverName`, `listen` (game port, default `27015`), `listenBind` (empty = automatic binding on all interfaces), `transport` (`"udp"` default or `"tcp"`), `playerMode` (`"coop"` or `"clans"`), `maxPlayers` (`0`–`200`, `0` = no limit), `public`, `publicPort`, `pauseWhenEmpty`.',
        '**Gameplay & world:** `spawnTowns` (extra towns for the chosen scenario start, e.g. `"Heft,Shark"`; omit it for the scenario default, with The Hub guaranteed for the standard `Wanderer` start), `motd`, `freezeOffline`, `noOfflineRaids`, `noOfflineBreakIns`, `noOfflineWar`, `charactersPerPlayer` (1–2048, default `10`), `maxHousesPerTown` (0–1000, default `1` in Clans).',
        '**Admin, RCON & dashboard:** `adminPassword` + `adminPort` (web dashboard, docs example `8080`), `adminBind` (empty = `127.0.0.1`; set `0.0.0.0` in Docker when publishing only to host loopback), `rconPassword` + `rconPort` (Source RCON, no default port), `rconBind` (same loopback default), `hostToken`, `serverPassword` (join password; replaced the old allowlist in `0.53.0`), `pluginsDir` (empty = `<data>/plugins`, or `off` to disable server-only plugins).',
        '**Switches vs values:** pure switches such as `public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineRaids` and `noOfflineWar` are booleans. On/off options such as `noOfflineBreakIns` and `slowshift` accept a JSON boolean (`true` → `on`, `false` → `off`) and can also be overridden from the command line with `--... off`. Ports and limits are numbers; names, messages, paths and passwords are strings.',
        '**Chat translation:** `chatTranslation` accepts `off`, `libretranslate`, `google` or `azure`; `chatTranslationUrl`, `chatTranslationRegion`, `chatTranslationDailyChars` and `chatTranslationChannels` tune it (`chatTranslationChannels` defaults to `global,local` in `0.53.0`). Its API key is the file-only secret `chatTranslationKey` (or `MEITOU_CHAT_TRANSLATION_KEY`).',
        '**Boss attack slots:** `bossAttackSlots` accepts `1–5` in `0.53.0`; upstream `master` widens the range to `0–5`, so pin `v0.53.0` if you rely on the validation.',
      ],
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: exampleConfigCode,
    },
    {
      type: 'heading',
      id: 'cli',
      text: 'Command-line flags and precedence',
    },
    {
      type: 'list',
      items: [
        'The file options are placed on the command line **ahead of** the flags you pass, so a flag given explicitly overrides the matching JSON key (for example `--listen 27016` beats `"listen": 27015`).',
        'A pure switch set to `true` in the file (for example `public`, `freezeOffline` or `noOfflineRaids`) cannot be turned off from the command line by omitting a flag — set it to `false` or remove the key in the file.',
        'On/off options such as `noOfflineBreakIns` and `slowshift` can be overridden from the command line with `--no-offline-break-ins off` / `--slowshift off` even when the JSON key is true.',
        'In the Docker image `--listen 27015` is always passed by the entrypoint, so the file key `listen` is skipped. Publish a different host port in Docker and pass `--public-port` for the server list (UDP only).',
        '`--stop-with-host` servers started from the Host window do not read the file at all; only standalone `--server` runs do.',
        'The parser tolerates comments and trailing commas, but strict JSON is safer for automation and panels. Validate with:',
      ],
    },
    {
      type: 'code',
      filename: 'validate-json.sh',
      lang: 'bash',
      code: validateCode,
    },
    {
      type: 'heading',
      id: 'secrets',
      text: 'File-only secrets and environment overrides',
    },
    {
      type: 'paragraph',
      text: '`adminPassword`, `rconPassword`, `hostToken`, `serverPassword` and `chatTranslationKey` are file-only secrets: there are no command-line flags for them, so they never appear in process arguments or logs. Non-empty environment variables take precedence over the matching JSON key, which makes them ideal for Docker secrets or systemd credentials. `serverPassword` replaced the old allowlist in `0.53.0`.',
    },
    {
      type: 'list',
      items: [
        '`MEITOU_ADMIN_PASSWORD` → `adminPassword` (F10 admin login and web dashboard)',
        '`MEITOU_RCON_PASSWORD` → `rconPassword` (Source RCON password)',
        '`MEITOU_HOST_TOKEN` → `hostToken` (host connection token)',
        '`MEITOU_SERVER_PASSWORD` → `serverPassword` (join password)',
        '`MEITOU_CHAT_TRANSLATION_KEY` → `chatTranslationKey` (translation service key)',
        'Unset or empty environment variables are ignored, so the JSON value stays active.',
      ],
    },
    {
      type: 'heading',
      id: 'rcon',
      text: 'Source RCON and the built-in admin dashboard',
    },
    {
      type: 'paragraph',
      text: 'Source RCON starts only when the server listens and both a port (`--rcon-port` or `rconPort`) and a password (`MEITOU_RCON_PASSWORD` or `rconPassword`) are set. It binds `127.0.0.1` by default (`rconBind`, or `--rcon-bind 0.0.0.0` in Docker with a loopback-only publish), accepts standard Source RCON clients (`mcrcon`, `rcon-cli`, panels) and supports `status`, `players`, `say`, `tell`/`whisper`, `save`, `load`/`import`, `stop --in <minutes> [reason]`, `economy [--days] [--json]`, `economy gdp`, `warnings`, `channels`, moderation `kick`/`ban`/`unban`/`mute`/`unmute`/`warn`, and server tools `unstuck`, `clans`, `coalition`, `givefaction`, `recoverowner`. Passwords travel in plain text — keep RCON on loopback, an SSH tunnel or a VPN, or in Docker set `"rconBind": "0.0.0.0"` in `meitou.server.json` (or pass `--rcon-bind 0.0.0.0`) and publish only to `127.0.0.1`.',
    },
    {
      type: 'paragraph',
      text: 'The web dashboard requires `adminPort` plus `adminPassword` (or `MEITOU_ADMIN_PASSWORD`). Open `http://127.0.0.1:8080/` and sign in as `admin`. The dashboard has Overview, Economy, Map, Chat, Players, History and Server tabs, including save download/upload and a web console that runs the same RCON commands without opening a TCP RCON port. HTTP Basic sends credentials in clear text, so keep the default loopback bind (or set `adminBind` to `0.0.0.0` in Docker with a loopback-only publish) and tunnel it:',
    },
    {
      type: 'code',
      filename: 'docker-admin.sh',
      lang: 'bash',
      code: dockerAdminCode,
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns, noOfflineBreakIns and offline protection',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` adds towns to the start selection: `"Heft,Shark"` adds Heft and Shark to the start of the chosen scenario. The Hub is guaranteed for the default `Wanderer` start; omit the key to keep the default selection. `noOfflineBreakIns` defaults to `true` and stops NPCs from bashing doors, gates and walls or picking locks to enter an offline faction base; it does not block players, and `freezeOffline` blocks both. `noOfflineRaids` recalls hostile raids against offline clans, while `noOfflineWar` blocks war declarations and unprovoked attacks on offline human factions.',
    },
    {
      type: 'heading',
      id: 'tools',
      text: 'Generate and pair it with startup scripts',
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
      text: 'Build the JSON in the [meitou.server.json Generator](/en/kenshi/config-generator/), create matching Docker and native launchers in the [Start Script & Docker Generator](/en/kenshi/start-script-generator/), size the host with the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/) and open extra ports with the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер MeitouClient читает параметры сервера из `meitou.server.json` — JSON-объекта, где ключи совпадают с опциями сервера в camelCase (флаги вида `--no-offline-break-ins` превращаются в `noOfflineBreakIns`). Это не свалка всех флагов запуска: CLI-only флаги `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` и `--stop-with-host` отклоняются как неизвестные ключи с кодом 2, если поместить их в файл. MeitouClient ищет файл в папке данных (`MEITOU_DATA_DIR`), затем в рабочей папке, затем рядом с исполняемым файлом. Невалидный JSON, неизвестный ключ или неверный тип значения останавливают запуск с кодом 2, поэтому генерируйте и проверяйте файл до деплоя.',
    },
    {
      type: 'heading',
      id: 'keys',
      text: 'Группы ключей, которые вы реально меняете',
    },
    {
      type: 'list',
      items: [
        '**Сервер и сеть:** `serverName`, `listen` (игровой порт, по умолчанию `27015`), `listenBind` (пусто = автоматическая привязка ко всем интерфейсам), `transport` (`"udp"` по умолчанию или `"tcp"`), `playerMode` (`"coop"` или `"clans"`), `maxPlayers` (`0`–`200`, `0` = без лимита), `public`, `publicPort`, `pauseWhenEmpty`.',
        '**Геймплей и мир:** `spawnTowns` (дополнительные города к старту выбранного сценария, например `"Heft,Shark"`; опустите ключ для стандартного списка сценария, где The Hub гарантирован для стандартного старта `Wanderer`), `motd`, `freezeOffline`, `noOfflineRaids`, `noOfflineBreakIns`, `noOfflineWar`, `charactersPerPlayer` (1–2048, по умолчанию `10`), `maxHousesPerTown` (0–1000, по умолчанию `1` в Clans).',
        '**Админка, RCON и дашборд:** `adminPassword` + `adminPort` (веб-дашборд, пример из документации — `8080`), `adminBind` (пусто = `127.0.0.1`; в Docker ставьте `0.0.0.0`, если публикуете порт только на loopback хоста), `rconPassword` + `rconPort` (Source RCON, порта по умолчанию нет), `rconBind` (тот же loopback по умолчанию), `hostToken`, `serverPassword` (пароль входа; в `0.53.0` заменил старый allowlist), `pluginsDir` (пусто = `<data>/plugins` или `off` для отключения серверных плагинов).',
        '**Переключатели и значения:** чистые switch-ключи `public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineRaids` и `noOfflineWar` — булевы. On/off-опции вроде `noOfflineBreakIns` и `slowshift` принимают JSON-булево (`true` → `on`, `false` → `off`) и могут перекрываться из командной строки флагом `--... off`. Порты и лимиты — числа, имена, сообщения, пути и пароли — строки.',
        '**Перевод чата:** `chatTranslation` принимает `off`, `libretranslate`, `google` или `azure`; `chatTranslationUrl`, `chatTranslationRegion`, `chatTranslationDailyChars` и `chatTranslationChannels` его настраивают (`chatTranslationChannels` по умолчанию `global,local` в `0.53.0`). Его API-ключ — секрет только из файла `chatTranslationKey` (или `MEITOU_CHAT_TRANSLATION_KEY`).',
        '**Слоты атаки боссов:** `bossAttackSlots` принимает `1–5` в `0.53.0`; upstream `master` расширяет диапазон до `0–5`, поэтому фиксируйте `v0.53.0`, если зависите от валидации.',
      ],
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: exampleConfigCode,
    },
    {
      type: 'heading',
      id: 'cli',
      text: 'Флаги командной строки и приоритет',
    },
    {
      type: 'list',
      items: [
        'Опции из файла ставятся в командную строку **перед** вашими флагами, поэтому явный флаг перекрывает одноимённый ключ JSON (например, `--listen 27016` важнее `"listen": 27015`).',
        'Чистый switch, включённый в файле (`true`) — например `public`, `freezeOffline` или `noOfflineRaids`, — нельзя выключить из командной строки отсутствием флага: задайте `false` или удалите ключ в файле.',
        'On/off-опции вроде `noOfflineBreakIns` и `slowshift` можно перекрыть из командной строки через `--no-offline-break-ins off` / `--slowshift off`, даже если ключ JSON включён.',
        'В Docker-образе entrypoint всегда передаёт `--listen 27015`, поэтому ключ `listen` из файла пропускается. Публикуйте другой порт хоста в Docker и передайте `--public-port` для списка серверов (только UDP).',
        'Серверы с `--stop-with-host`, запущенные из окна Host, вообще не читают файл; только самостоятельные запуски `--server`.',
        'Парсер допускает комментарии и висячие запятые, но строгий JSON надёжнее для автоматизации и панелей. Проверяйте файл командой:',
      ],
    },
    {
      type: 'code',
      filename: 'validate-json.sh',
      lang: 'bash',
      code: validateCode,
    },
    {
      type: 'heading',
      id: 'secrets',
      text: 'Секреты только из файла и переменные окружения',
    },
    {
      type: 'paragraph',
      text: '`adminPassword`, `rconPassword`, `hostToken`, `serverPassword` и `chatTranslationKey` — секреты только из файла: для них нет флагов командной строки, поэтому они не попадают в аргументы процесса и логи. Непустые переменные окружения имеют приоритет над одноимённым ключом JSON, что удобно для Docker secrets или systemd credentials. В `0.53.0` `serverPassword` заменил старый allowlist.',
    },
    {
      type: 'list',
      items: [
        '`MEITOU_ADMIN_PASSWORD` → `adminPassword` (вход админа F10 и веб-дашборд)',
        '`MEITOU_RCON_PASSWORD` → `rconPassword` (пароль Source RCON)',
        '`MEITOU_HOST_TOKEN` → `hostToken` (токен подключения хоста)',
        '`MEITOU_SERVER_PASSWORD` → `serverPassword` (пароль для входа на сервер)',
        '`MEITOU_CHAT_TRANSLATION_KEY` → `chatTranslationKey` (ключ сервиса перевода чата)',
        'Незаданные или пустые переменные окружения игнорируются, и значение из JSON остаётся активным.',
      ],
    },
    {
      type: 'heading',
      id: 'rcon',
      text: 'Source RCON и встроенная админ-панель',
    },
    {
      type: 'paragraph',
      text: 'Source RCON запускается только когда сервер слушает порт и заданы и порт (`--rcon-port` или `rconPort`), и пароль (`MEITOU_RCON_PASSWORD` или `rconPassword`). По умолчанию он слушает `127.0.0.1` (`rconBind`, или `--rcon-bind 0.0.0.0` в Docker с публикацией только на loopback), принимает стандартные клиенты Source RCON (`mcrcon`, `rcon-cli`, панели) и поддерживает команды `status`, `players`, `say`, `tell`/`whisper`, `save`, `load`/`import`, `stop --in <minutes> [reason]`, `economy [--days] [--json]`, `economy gdp`, `warnings`, `channels`, модерацию `kick`/`ban`/`unban`/`mute`/`unmute`/`warn`, а также серверные инструменты `unstuck`, `clans`, `coalition`, `givefaction`, `recoverowner`. Пароль передаётся открытым текстом — держите RCON на loopback, в SSH-туннеле или VPN, либо в Docker задайте `"rconBind": "0.0.0.0"` в `meitou.server.json` (или передайте `--rcon-bind 0.0.0.0`) и публикуйте порт только на `127.0.0.1`.',
    },
    {
      type: 'paragraph',
      text: 'Веб-дашборду нужны `adminPort` и `adminPassword` (или `MEITOU_ADMIN_PASSWORD`). Откройте `http://127.0.0.1:8080/` и войдите как `admin`. В дашборде есть вкладки Overview, Economy, Map, Chat, Players, History и Server, включая скачивание и загрузку сохранений и веб-консоль с теми же командами RCON без открытия TCP-порта RCON. HTTP Basic передаёт пароль открытым текстом, поэтому оставьте привязку к loopback (или задайте `adminBind` = `0.0.0.0` в Docker с публикацией только на loopback) и используйте туннель:',
    },
    {
      type: 'code',
      filename: 'docker-admin.sh',
      lang: 'bash',
      code: dockerAdminCode,
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns, noOfflineBreakIns и защита оффлайн-фракций',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` добавляет города к стартовым вариантам: `"Heft,Shark"` добавляет Heft и Shark к старту выбранного сценария. The Hub гарантирован для стандартного старта `Wanderer`; опустите ключ, чтобы оставить стандартный список сценария. `noOfflineBreakIns` по умолчанию включён (`true`) и не даёт NPC ломать двери, ворота и стены или взламывать замки offline-фракций; игроков это не блокирует, а `freezeOffline` блокирует и тех и других. `noOfflineRaids` отзывает рейды против offline-кланов, а `noOfflineWar` запрещает объявления войны и атаки на offline-фракции игроков.',
    },
    {
      type: 'heading',
      id: 'tools',
      text: 'Сгенерируйте файл и свяжите его со скриптами запуска',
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
      text: 'Соберите JSON в [генераторе meitou.server.json](/ru/kenshi/config-generator/), создайте совместимые Docker- и нативные лаунчеры в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/), рассчитайте хост в [калькуляторе RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/) и откройте дополнительные порты в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi).',
    },
  ],
};

export default content;
