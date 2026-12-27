import type { GuideContent } from '../guides';

const exampleConfigCode = [
  '{',
  '  "serverName": "SrvCraft Kenshi",',
  '  "listen": 27015,',
  '  "listenBind": "",',
  '  "transport": "udp",',
  '  "playerMode": "clans",',
  '  "maxPlayers": 8,',
  '  "joinRate": 2,',
  '  "maxQueue": 64,',
  '  "public": false,',
  '  "pauseWhenEmpty": false,',
  '  "motd": "Welcome to SrvCraft Kenshi!",',
  '  "spawnTowns": "Heft,Shark",',
  '  "noOfflineBreakIns": true,',
  '  "freezeOffline": false,',
  '  "noOfflineRaids": false,',
  '  "noOfflineWar": false,',
  '  "charactersPerPlayer": 10,',
  '  "coopFactionSize": 30,',
  '  "coopSquadSize": 20,',
  '  "coopMaxSquads": 10,',
  '  "maxHousesPerTown": 1,',
  '  "adminPassword": "change-me",',
  '  "adminPort": 8080,',
  '  "rconPassword": "change-me-too",',
  '  "rconPort": 27020,',
  '  "serverPassword": "",',
  '  "pluginsDir": ""',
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
      text: 'A dedicated MeitouClient server reads its server options from `meitou.server.json` — a JSON object whose keys are server launch options in camelCase (`--no-offline-break-ins` becomes `noOfflineBreakIns`). It is not a dump of every launch flag: CLI-only flags such as `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` and `--stop-with-host` are rejected if placed in the file, and invalid JSON, an unknown key or a wrong value type stops startup with exit code 2. A port that cannot bind ends the run with exit code 8. MeitouClient looks for the file in the data folder (`MEITOU_DATA_DIR`), then the working directory, then next to the executable. This guide is verified against `v0.53.0`; where the upstream wiki mirrors newer `master` behaviour, the difference is called out explicitly.',
    },
    {
      type: 'heading',
      id: 'keys',
      text: 'Key groups and valid values',
    },
    {
      type: 'list',
      items: [
        '**Server, network and queue:** `serverName` (up to 48 characters), `listen` (game port, default `27015`; skipped inside Docker because the entrypoint always passes `--listen 27015`), `listenBind` (empty = all interfaces; for UDP an IPv4 address, for TCP any IP; not used with `steam`), `transport` (`"udp"` default, `"tcp"`, and `"steam"` in `0.53.0` source for Steam Datagram Relay), `public` (UDP only; exposes the server IP in the public list), `publicPort` (external UDP port when `public` and the mapped port differs from `listen`), `playerMode` (`"coop"` or `"clans"`; new worlds default to Co-op, a `clans` world stays `clans`), `maxPlayers` (`0`–`200`, default `0` = unlimited), `joinRate` (`0`–`50`, default `2` on dedicated servers; `0` disables pacing), `maxQueue` (`0`–`500`, default `64` on dedicated servers; `0` rejects immediately when full), `pauseWhenEmpty`, `adminPauseKey`, `releaseNormalSpeed`, `playerQuicksaves`, `motd`.',
        '**Gameplay, world rules and offline protection:** `spawnTowns` (comma-separated extra starting towns such as `"Heft,Shark"`; names or TOWN IDs, added to the scenario start; omit for the scenario default), `freezeOffline` (pause offline factions completely), `noOfflineRaids` (block and recall hostile campaigns against offline factions), `noOfflineWar` (block war declarations and unprovoked attacks on offline human factions), `noOfflineBreakIns` (default `true`; stops NPCs breaking into offline bases without blocking players), `offlineCagesOpen`, `localRaidSpawns` (default on in Clans, off in Co-op), `raidScaling` (`"outposts"`, `"tier"`, `"off"`), `mutualWar`, `pvpZone` (default `"Bast"` in Clans; `"off"` disables), `interactionTime`, `learnInPlace`, `noBossAssassination`, `noLandlords`, `noRoadBuilding`.',
        '**Clans and Co-op limits:** `charactersPerPlayer` (`1`–`2048`, default `10` in Clans), `coopFactionSize` (`1`–`2048`, default `30`), `coopSquadSize` (`1`–`2048`, default `20`), `coopMaxSquads` (`1`–`2048`, default `10`), `maxCoalitionFactions` (`0`–`64`, default `0` = unlimited), `maxHousesPerTown` (`0`–`1000`, default `1`; `0` = no cap), `townPropertyUpkeep`, `outpostUpkeep`, `noOfflineRent`, `realDayBilling`, `bossAttackSlots`.',
        '**Admin, RCON, dashboard and plugins:** `adminPassword` + `adminPort` (web dashboard; docs example `8080`), `adminBind` (empty = `127.0.0.1`; in Docker use `0.0.0.0` only with a loopback-only host publish), `rconPassword` + `rconPort` (Source RCON has no default port), `rconBind` (empty = `127.0.0.1`), `hostToken` (Host menu access), `serverPassword` (join password; in `0.53.0` it replaced the old allowlist), `pluginsDir` (empty = `<data>/plugins`, `"off"` disables server-only plugin scanning), `noFeedbackSaves`.',
        '**Chat translation and voice:** `chatTranslation` (`"off"`, `"libretranslate"`, `"google"`, `"azure"`), `chatTranslationUrl` (LibreTranslate default `http://localhost:5000`, or the Azure endpoint), `chatTranslationRegion`, `chatTranslationDailyChars` (default `16000`, `0` = no limit), `chatTranslationChannels` (default `global,local` in the `0.53.0` source), `chatTranslationKey` (file-only API key), `chatLocalRadius` (default `2250`), `noVoice`, `voiceRadius`.',
        '**Performance and navigation:** `slowshift`, `sendRate` (default `15`), `adaptiveSendRate`, `navPrebake` (`"none"`, `"towns"`, `"all"`; default `"towns"`), `navPrebakeRadius` (default `0`), `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`, `simThreads` (auto: P-cores when pinned, else cores minus 2 up to 16), `pinCores`, `hugePages`.',
        '**Switch and value types:** plain switches (`public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineRaids`, `noOfflineWar`, `mutualWar`, `playerQuicksaves`, `noVoice`, etc.) take `true` or `false`. `adminPauseKey`, `slowshift`, `adaptiveSendRate`, `noOfflineBreakIns`, `localRaidSpawns`, `freeOrphanedSlaves`, `npcDoorRepair`, `removeEmptyOutposts` and `navBackgroundRebuild` accept booleans or `"on"`/`"off"`. `releaseNormalSpeed`, `ragdollProxy`, `animationProxy`, `pinCores` and `hugePages` take the strings `"on"` or `"off"`. Ports and limits are numbers; names, messages, paths, modes and passwords are strings.',
        '**Version note:** in `v0.53.0`, `bossAttackSlots` accepts `1`–`5` (default `1`). Upstream `master` widens it to `0`–`5` (default `1` in Clans, `0` in Co-op) and also changes several Co-op-mode defaults (camera leash, gear dye, PvP zone, upkeep and recovery timers). Pin `v0.53.0` if you rely on that validation or those defaults.',
      ],
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: exampleConfigCode,
    },
    {
      type: 'paragraph',
      text: 'Validate the file before deployment; comments and trailing commas are tolerated by the parser, but strict JSON is safer for panels and automation:',
    },
    {
      type: 'code',
      filename: 'validate-json.sh',
      lang: 'bash',
      code: validateCode,
    },
    {
      type: 'heading',
      id: 'cli',
      text: 'CLI-only flags and how precedence works',
    },
    {
      type: 'list',
      items: [
        '**CLI-only flags:** `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` and `--stop-with-host` are launch-only and have no JSON key. Do not add them to the file — unknown keys stop startup with exit code 2. `--world-setting` is the exception: it maps to the JSON object `worldSetting` (alias `worldSettings`).',
        '**Command line wins:** MeitouClient turns every JSON key into its launch option and prepends those options ahead of your command-line flags, then skips any key whose option is already given on the command line. For example, `--listen 27016` beats `"listen": 27015`.',
        '**Pure switches:** a pure switch set to `true` in the file (for example `public`, `freezeOffline` or `noOfflineRaids`) cannot be turned off from the command line by omitting a flag. Set it to `false` or remove the key in the file.',
        '**On/off options:** options such as `slowshift`, `adaptiveSendRate` and `noOfflineBreakIns` can be overridden from the command line with `--slowshift off` or `--no-offline-break-ins off` even when the JSON value is true.',
        '**Docker listen override:** the image entrypoint always passes `--listen 27015`, so the `listen` key in `meitou.server.json` is skipped. Publish a different host port in Compose and add `--public-port` (or `publicPort` in JSON) when the server is listed publicly on a non-standard external UDP port.',
        '**Host menu servers:** a server launched from the Host game window with `--stop-with-host` does not read `meitou.server.json` at all; only standalone `--server` runs do.',
      ],
    },
    {
      type: 'heading',
      id: 'secrets',
      text: 'File-only secrets and MEITOU_* environment overrides',
    },
    {
      type: 'paragraph',
      text: '`adminPassword`, `rconPassword`, `hostToken`, `serverPassword` and `chatTranslationKey` are file-only secrets: there are no command-line flags for them, so they never appear in process arguments or logs. A non-empty environment variable takes precedence over the matching JSON key, which is ideal for Docker secrets or systemd credentials. Empty or unset variables are ignored, so the JSON value remains active.',
    },
    {
      type: 'list',
      items: [
        '`MEITOU_ADMIN_PASSWORD` → `adminPassword` (F10 admin login and web dashboard)',
        '`MEITOU_RCON_PASSWORD` → `rconPassword` (Source RCON password)',
        '`MEITOU_HOST_TOKEN` → `hostToken` (Host menu connection token)',
        '`MEITOU_SERVER_PASSWORD` → `serverPassword` (join password; replaced the allowlist in `0.53.0`)',
        '`MEITOU_CHAT_TRANSLATION_KEY` → `chatTranslationKey` (chat translation service key)',
      ],
    },
    {
      type: 'paragraph',
      text: 'Other environment variables such as `KENSHI_PATH`, `MEITOU_DATA_DIR`, `MEITOU_NO_GPU` and `MEITOU_LOG_CAP_MB` configure paths, headless mode and log trimming rather than `meitou.server.json` secrets. The official wiki’s Access section still mentions an allowlist; in `v0.53.0` that mechanism was replaced by `serverPassword` / `MEITOU_SERVER_PASSWORD`.',
    },
    {
      type: 'heading',
      id: 'rcon',
      text: 'Source RCON, the web dashboard and commands',
    },
    {
      type: 'paragraph',
      text: 'Source RCON starts only when the server is listening and both a port (`rconPort`) and a password (`rconPassword` or `MEITOU_RCON_PASSWORD`) are set. It binds `127.0.0.1` by default (`rconBind` changes the address), accepts standard Source RCON clients (`mcrcon`, `rcon-cli`, panels), allows up to 8 connections with a 5-minute idle timeout, and locks an IP for 5 minutes after five wrong passwords. Passwords travel in plaintext — keep RCON on loopback, in an SSH tunnel or in a VPN. In Docker, set `"rconBind": "0.0.0.0"` in `meitou.server.json` and publish only to host loopback (`-p 127.0.0.1:27020:27020/tcp`).',
    },
    {
      type: 'paragraph',
      text: 'The web dashboard requires `adminPort` plus `adminPassword` (or `MEITOU_ADMIN_PASSWORD`). Open `http://127.0.0.1:8080/` and sign in as `admin`. It provides seven tabs — Overview, Economy, Map, Chat, Players, History and Server — with live statistics, economy monitoring and Player GDP, map and property filters, chat and moderation, character history, save download/upload/import and a web console that runs the same commands as RCON without opening a TCP RCON port. HTTP Basic sends credentials in clear text, so keep the loopback bind and tunnel it:',
    },
    {
      type: 'code',
      filename: 'docker-admin.sh',
      lang: 'bash',
      code: dockerAdminCode,
    },
    {
      type: 'list',
      items: [
        '**Server, economy and saves:** `help [command]`, `status [--json]`, `players [--json]`, `economy [--days <1-30>] [--json]`, `economy gdp [--days <1-30>] [--faction <name|id>] [--json]`, `saves [--json]`, `save [name]`, `load [name]`, `import [name] [--reset-positions] [--no-buildings] [--no-research] [--no-dead-npcs] [--no-relations]`, `stop [--in <minutes> [reason...]]`, `stop cancel`.',
        '**Moderation, allowlist-era commands and chat:** `say <text...>`, `tell`/`whisper`, `channels`, `kick`, `ban <player> <minutes|0> [reason...] [--no-ip | --ip <addr>]`, `unban`, `bans`, `warn`, `warnings`, `mute`, `unmute`, `unstuck`, `players`.',
        '**Clans, characters and world tools:** `clans`, `givefaction`, `recoverowner`, `clan rename`, `clan kick`, `restartclan`, `coalitions`, `coalition`, `characters`, `npcs`, `heal`, `resuscitate`, `kill`, `ko`, `wake`, `give`, `recruit`, `spawn`, `money`, `research`, `cheat`, `relation`, `time`, `speed`, `weather-sim`, `damagemult`, `towns`, `buildings`, `property`, `reclaim`, `ruin`, `respawnvendor`, `build`, `dismantle`, `unbuild`.',
      ],
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns and offline protection in practice',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` adds towns to the start selection: `"Heft,Shark"` adds Heft and Shark to the start of the chosen scenario (names or TOWN record IDs; missing, ambiguous and duplicate placements are skipped). The Hub is guaranteed for the default `Wanderer` start; omit the key to keep the scenario default. `noOfflineBreakIns` defaults to `true` and stops NPCs from bashing doors, gates and walls or picking locks to enter an offline faction’s base; it does not block players, while `freezeOffline` blocks both players and NPCs. `noOfflineRaids` recalls hostile raids against offline clans, and `noOfflineWar` blocks war declarations and unprovoked attacks on offline human factions. On `v0.53.0`, `bossAttackSlots` is limited to `1`–`5`; upstream `master` allows `0`–`5` and defaults to `0` in Co-op.',
    },
    {
      type: 'heading',
      id: 'tools',
      text: 'Generate the file and pair it with startup scripts',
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
      text: 'Build the JSON in the [meitou.server.json Generator](/en/kenshi/config-generator/), create matching Docker and native launchers in the [Start Script & Docker Generator](/en/kenshi/start-script-generator/), size the host with the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/) and open extra ports with the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi). For setup steps across Docker, Windows and Linux see the [Kenshi dedicated server setup guide](/en/kenshi/guides/kenshi-dedicated-server-setup/).',
    },
    {
      type: 'paragraph',
      text: 'Primary source: the official MeitouClient wiki page “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), verified against `docs/dedicated-server.md`, `docs/launch-options.md`, `ServerConfigFile.cs` and `GameOptions.cs` in the `v0.53.0` tag.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер MeitouClient читает параметры сервера из `meitou.server.json` — JSON-объекта, где ключи совпадают с опциями запуска в camelCase (флаг `--no-offline-break-ins` превращается в `noOfflineBreakIns`). Это не свалка всех флагов запуска: CLI-only флаги `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` и `--stop-with-host` отклоняются, если поместить их в файл, а невалидный JSON, неизвестный ключ или неверный тип значения останавливают запуск с кодом 2. Порт, который не удалось открыть, завершает запуск с кодом 8. MeitouClient ищет файл в папке данных (`MEITOU_DATA_DIR`), затем в рабочей папке, затем рядом с исполняемым файлом. Гайд проверен на `v0.53.0`; если вики upstream отражает более новое поведение `master`, отличие указано отдельно.',
    },
    {
      type: 'heading',
      id: 'keys',
      text: 'Группы ключей и допустимые значения',
    },
    {
      type: 'list',
      items: [
        '**Сервер, сеть и очередь:** `serverName` (до 48 символов), `listen` (игровой порт, по умолчанию `27015`; в Docker пропускается, потому что entrypoint всегда передаёт `--listen 27015`), `listenBind` (пусто = все интерфейсы; для UDP IPv4-адрес, для TCP любой IP; не используется с `steam`), `transport` (`"udp"` по умолчанию, `"tcp"`, а в исходниках `0.53.0` также `"steam"` для Steam Datagram Relay), `public` (только UDP; раскрывает IP сервера в публичном списке), `publicPort` (внешний UDP-порт для `public`, если проброшенный порт отличается от `listen`), `playerMode` (`"coop"` или `"clans"`; новые миры по умолчанию Co-op, мир `clans` остаётся `clans`), `maxPlayers` (`0`–`200`, по умолчанию `0` = без лимита), `joinRate` (`0`–`50`, по умолчанию `2` на выделенном сервере; `0` отключает ограничение темпа), `maxQueue` (`0`–`500`, по умолчанию `64` на выделенном сервере; `0` сразу отклоняет при заполнении), `pauseWhenEmpty`, `adminPauseKey`, `releaseNormalSpeed`, `playerQuicksaves`, `motd`.',
        '**Геймплей, правила мира и оффлайн-защита:** `spawnTowns` (дополнительные стартовые города через запятую, например `"Heft,Shark"`; названия или ID TOWN, добавляются к старту сценария; опустите ключ для стандартного списка), `freezeOffline` (полностью замораживает оффлайн-фракции), `noOfflineRaids` (блокирует и отзывает враждебные кампании против оффлайн-фракций), `noOfflineWar` (запрещает объявления войны и неспровоцированные атаки на оффлайн-фракции игроков), `noOfflineBreakIns` (по умолчанию `true`; не даёт NPC взламывать оффлайн-базы, не блокируя игроков), `offlineCagesOpen`, `localRaidSpawns` (по умолчанию включено в Clans, выключено в Co-op), `raidScaling` (`"outposts"`, `"tier"`, `"off"`), `mutualWar`, `pvpZone` (по умолчанию `"Bast"` в Clans; `"off"` отключает), `interactionTime`, `learnInPlace`, `noBossAssassination`, `noLandlords`, `noRoadBuilding`.',
        '**Лимиты Clans и Co-op:** `charactersPerPlayer` (`1`–`2048`, по умолчанию `10` в Clans), `coopFactionSize` (`1`–`2048`, по умолчанию `30`), `coopSquadSize` (`1`–`2048`, по умолчанию `20`), `coopMaxSquads` (`1`–`2048`, по умолчанию `10`), `maxCoalitionFactions` (`0`–`64`, по умолчанию `0` = без лимита), `maxHousesPerTown` (`0`–`1000`, по умолчанию `1`; `0` = без лимита), `townPropertyUpkeep`, `outpostUpkeep`, `noOfflineRent`, `realDayBilling`, `bossAttackSlots`.',
        '**Админка, RCON, дашборд и плагины:** `adminPassword` + `adminPort` (веб-дашборд; пример из документации — `8080`), `adminBind` (пусто = `127.0.0.1`; в Docker ставьте `0.0.0.0` только при публикации на loopback хоста), `rconPassword` + `rconPort` (у Source RCON нет порта по умолчанию), `rconBind` (пусто = `127.0.0.1`), `hostToken` (доступ к меню Host), `serverPassword` (пароль входа; в `0.53.0` заменил старый allowlist), `pluginsDir` (пусто = `<data>/plugins`, `"off"` отключает сканирование серверных плагинов), `noFeedbackSaves`.',
        '**Перевод чата и голос:** `chatTranslation` (`"off"`, `"libretranslate"`, `"google"`, `"azure"`), `chatTranslationUrl` (по умолчанию LibreTranslate `http://localhost:5000` или endpoint Azure), `chatTranslationRegion`, `chatTranslationDailyChars` (по умолчанию `16000`, `0` = без лимита), `chatTranslationChannels` (по умолчанию `global,local` в исходниках `0.53.0`), `chatTranslationKey` (API-ключ только из файла), `chatLocalRadius` (по умолчанию `2250`), `noVoice`, `voiceRadius`.',
        '**Производительность и навигация:** `slowshift`, `sendRate` (по умолчанию `15`), `adaptiveSendRate`, `navPrebake` (`"none"`, `"towns"`, `"all"`; по умолчанию `"towns"`), `navPrebakeRadius` (по умолчанию `0`), `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`, `simThreads` (авто: P-ядра при привязке, иначе ядра минус 2 до 16), `pinCores`, `hugePages`.',
        '**Типы switch и значений:** чистые переключатели (`public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineRaids`, `noOfflineWar`, `mutualWar`, `playerQuicksaves`, `noVoice` и др.) принимают `true` или `false`. `adminPauseKey`, `slowshift`, `adaptiveSendRate`, `noOfflineBreakIns`, `localRaidSpawns`, `freeOrphanedSlaves`, `npcDoorRepair`, `removeEmptyOutposts` и `navBackgroundRebuild` принимают булево или `"on"`/`"off"`. `releaseNormalSpeed`, `ragdollProxy`, `animationProxy`, `pinCores` и `hugePages` принимают строки `"on"` или `"off"`. Порты и лимиты — числа; имена, сообщения, пути, режимы и пароли — строки.',
        '**Примечание о версии:** в `v0.53.0` ключ `bossAttackSlots` принимает `1`–`5` (по умолчанию `1`). В upstream `master` диапазон расширен до `0`–`5` (по умолчанию `1` в Clans, `0` в Co-op), а также изменены несколько дефолтов режима Co-op (камера, покраска снаряжения, PvP-зона, таймеры содержания и восстановления). Фиксируйте `v0.53.0`, если зависите от этой валидации или дефолтов.',
      ],
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: exampleConfigCode,
    },
    {
      type: 'paragraph',
      text: 'Проверьте файл до деплоя; комментарии и висячие запятые парсер допускает, но строгий JSON надёжнее для панелей и автоматизации:',
    },
    {
      type: 'code',
      filename: 'validate-json.sh',
      lang: 'bash',
      code: validateCode,
    },
    {
      type: 'heading',
      id: 'cli',
      text: 'CLI-only флаги и приоритет перекрытия',
    },
    {
      type: 'list',
      items: [
        '**CLI-only флаги:** `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` и `--stop-with-host` задаются только при запуске и не имеют ключа JSON. Не добавляйте их в файл — неизвестные ключи останавливают запуск с кодом 2. Исключение — `--world-setting`: он соответствует объекту `worldSetting` (алиас `worldSettings`).',
        '**Побеждает командная строка:** MeitouClient превращает каждый ключ JSON в опцию запуска и ставит эти опции перед вашими флагами, затем пропускает ключ, чья опция уже указана в командной строке. Например, `--listen 27016` важнее `"listen": 27015`.',
        '**Чистые switch-ключи:** переключатель со значением `true` в файле (например, `public`, `freezeOffline` или `noOfflineRaids`) нельзя выключить из командной строки отсутствием флага. Задайте `false` или удалите ключ в файле.',
        '**On/off-опции:** такие опции, как `slowshift`, `adaptiveSendRate` и `noOfflineBreakIns`, можно перекрыть из командной строки через `--slowshift off` или `--no-offline-break-ins off`, даже если значение в JSON равно true.',
        '**Перекрытие listen в Docker:** entrypoint образа всегда передаёт `--listen 27015`, поэтому ключ `listen` из `meitou.server.json` пропускается. Пробрасывайте другой порт хоста в Compose и добавьте `--public-port` (или `publicPort` в JSON), если сервер публично указан на нестандартном внешнем UDP-порту.',
        '**Серверы из меню Host:** сервер, запущенный из окна Host с `--stop-with-host`, вообще не читает `meitou.server.json`; только самостоятельные запуски `--server`.',
      ],
    },
    {
      type: 'heading',
      id: 'secrets',
      text: 'Секреты только из файла и переменные MEITOU_*',
    },
    {
      type: 'paragraph',
      text: '`adminPassword`, `rconPassword`, `hostToken`, `serverPassword` и `chatTranslationKey` — секреты только из файла: для них нет флагов командной строки, поэтому они не попадают в аргументы процесса и логи. Непустая переменная окружения имеет приоритет над одноимённым ключом JSON, что удобно для Docker secrets или systemd credentials. Пустые или незаданные переменные игнорируются, и значение из JSON остаётся активным.',
    },
    {
      type: 'list',
      items: [
        '`MEITOU_ADMIN_PASSWORD` → `adminPassword` (вход админа F10 и веб-дашборд)',
        '`MEITOU_RCON_PASSWORD` → `rconPassword` (пароль Source RCON)',
        '`MEITOU_HOST_TOKEN` → `hostToken` (токен подключения из меню Host)',
        '`MEITOU_SERVER_PASSWORD` → `serverPassword` (пароль входа; в `0.53.0` заменил allowlist)',
        '`MEITOU_CHAT_TRANSLATION_KEY` → `chatTranslationKey` (ключ сервиса перевода чата)',
      ],
    },
    {
      type: 'paragraph',
      text: 'Другие переменные окружения — `KENSHI_PATH`, `MEITOU_DATA_DIR`, `MEITOU_NO_GPU`, `MEITOU_LOG_CAP_MB` — настраивают пути, headless-режим и обрезку логов, а не секреты `meitou.server.json`. В разделе Access официальной вики ещё упоминается allowlist; в `v0.53.0` этот механизм заменён на `serverPassword` / `MEITOU_SERVER_PASSWORD`.',
    },
    {
      type: 'heading',
      id: 'rcon',
      text: 'Source RCON, веб-дашборд и команды',
    },
    {
      type: 'paragraph',
      text: 'Source RCON запускается только когда сервер слушает порт и заданы и порт (`rconPort`), и пароль (`rconPassword` или `MEITOU_RCON_PASSWORD`). По умолчанию он слушает `127.0.0.1` (`rconBind` меняет адрес), принимает стандартные клиенты Source RCON (`mcrcon`, `rcon-cli`, панели), допускает до 8 подключений с 5-минутным тайм-аутом простоя и блокирует IP на 5 минут после пяти неверных паролей. Пароли передаются открытым текстом — держите RCON на loopback, в SSH-туннеле или VPN. В Docker задайте `"rconBind": "0.0.0.0"` в `meitou.server.json` и публикуйте порт только на loopback хоста (`-p 127.0.0.1:27020:27020/tcp`).',
    },
    {
      type: 'paragraph',
      text: 'Веб-дашборду нужны `adminPort` и `adminPassword` (или `MEITOU_ADMIN_PASSWORD`). Откройте `http://127.0.0.1:8080/` и войдите как `admin`. В нём семь вкладок — Overview, Economy, Map, Chat, Players, History и Server — с живой статистикой, мониторингом экономики и Player GDP, картой и фильтрами имущества, чатом и модерацией, историей персонажей, скачиванием/загрузкой/импортом сохранений и веб-консолью с теми же командами, что у RCON, без открытия TCP-порта RCON. HTTP Basic передаёт пароль открытым текстом, поэтому оставьте привязку к loopback и используйте туннель:',
    },
    {
      type: 'code',
      filename: 'docker-admin.sh',
      lang: 'bash',
      code: dockerAdminCode,
    },
    {
      type: 'list',
      items: [
        '**Сервер, экономика и сохранения:** `help [command]`, `status [--json]`, `players [--json]`, `economy [--days <1-30>] [--json]`, `economy gdp [--days <1-30>] [--faction <name|id>] [--json]`, `saves [--json]`, `save [name]`, `load [name]`, `import [name] [--reset-positions] [--no-buildings] [--no-research] [--no-dead-npcs] [--no-relations]`, `stop [--in <minutes> [reason...]]`, `stop cancel`.',
        '**Модерация и чат:** `say <text...>`, `tell`/`whisper`, `channels`, `kick`, `ban <player> <minutes|0> [reason...] [--no-ip | --ip <addr>]`, `unban`, `bans`, `warn`, `warnings`, `mute`, `unmute`, `unstuck`, `players`.',
        '**Кланы, персонажи и инструменты мира:** `clans`, `givefaction`, `recoverowner`, `clan rename`, `clan kick`, `restartclan`, `coalitions`, `coalition`, `characters`, `npcs`, `heal`, `resuscitate`, `kill`, `ko`, `wake`, `give`, `recruit`, `spawn`, `money`, `research`, `cheat`, `relation`, `time`, `speed`, `weather-sim`, `damagemult`, `towns`, `buildings`, `property`, `reclaim`, `ruin`, `respawnvendor`, `build`, `dismantle`, `unbuild`.',
      ],
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns и оффлайн-защита на практике',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` добавляет города к выбору при создании персонажа: `"Heft,Shark"` добавляет Heft и Shark к старту выбранного сценария (названия или ID записей TOWN; отсутствующие, неоднозначные и дублирующиеся позиции пропускаются). The Hub гарантирован для стандартного старта `Wanderer`; опустите ключ, чтобы оставить список сценария. `noOfflineBreakIns` по умолчанию включён (`true`) и не даёт NPC ломать двери, ворота и стены или взламывать замки оффлайн-баз; игроков он не блокирует, а `freezeOffline` блокирует и игроков, и NPC. `noOfflineRaids` отзывает враждебные рейды против оффлайн-кланов, а `noOfflineWar` запрещает объявления войны и неспровоцированные атаки на оффлайн-фракции игроков. В `v0.53.0` `bossAttackSlots` ограничен диапазоном `1`–`5`; в upstream `master` разрешены `0`–`5` и значение по умолчанию `0` в Co-op.',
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
      text: 'Соберите JSON в [генераторе meitou.server.json](/ru/kenshi/config-generator/), создайте совместимые Docker- и нативные лаунчеры в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/), рассчитайте хост в [калькуляторе RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/) и откройте дополнительные порты в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi). Пошаговая установка для Docker, Windows и Linux описана в [гайде по запуску сервера Kenshi](/ru/kenshi/guides/kenshi-dedicated-server-setup/).',
    },
    {
      type: 'paragraph',
      text: 'Первоисточник: официальная страница вики MeitouClient “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), сверенная с `docs/dedicated-server.md`, `docs/launch-options.md`, `ServerConfigFile.cs` и `GameOptions.cs` в теге `v0.53.0`.',
    },
  ],
};

export default content;
