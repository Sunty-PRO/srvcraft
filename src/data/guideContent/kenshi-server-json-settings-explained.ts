import type { GuideContent } from '../guides';

const minimalConfigCode = [
  '{',
  '  "serverName": "SrvCraft Kenshi",',
  '  "playerMode": "clans",',
  '  "maxPlayers": 8,',
  '  "pauseWhenEmpty": false,',
  '  "motd": "Welcome to SrvCraft Kenshi!",',
  '  "serverPassword": ""',
  '}',
].join('\n');

const adminConfigCode = [
  '{',
  '  "serverName": "SrvCraft Kenshi",',
  '  "listen": 27015,',
  '  "transport": "udp",',
  '  "playerMode": "clans",',
  '  "maxPlayers": 8,',
  '  "charactersPerPlayer": 10,',
  '  "maxHousesPerTown": 1,',
  '  "adminPassword": "replace-with-a-strong-admin-password",',
  '  "adminPort": 8080,',
  '  "adminBind": "127.0.0.1",',
  '  "rconPassword": "replace-with-a-strong-rcon-password",',
  '  "rconPort": 27020,',
  '  "rconBind": "127.0.0.1",',
  '  "pluginsDir": "",',
  '  "serverPassword": ""',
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
  '  -e MEITOU_ADMIN_PASSWORD="use-a-long-random-secret" \\',
  '  ghcr.io/vlcekm/meitou-server:0.53.0 \\',
  '  --admin-port 8080 --admin-bind 0.0.0.0',
].join('\n');

const rconExampleCode = [
  "export RCON_PASSWORD='use-a-long-random-secret'",
  'mcrcon -H 127.0.0.1 -P 27020 -p "$RCON_PASSWORD" status',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'A dedicated MeitouClient server reads its options from `meitou.server.json`. Keys are camelCase versions of server launch options (`--no-offline-break-ins` becomes `noOfflineBreakIns`), and unknown keys, wrong types or invalid JSON stop startup with exit code 2. Put the file in `MEITOU_DATA_DIR`, the working directory or next to the executable.',
    },
    {
      type: 'heading',
      id: 'keys',
      text: 'Key reference',
    },
    {
      type: 'paragraph',
      text: 'Network, player mode and login queue:',
    },
    {
      type: 'table',
      headers: ['Key', 'Default', 'What it is for'],
      rows: [
        [
          '`serverName`',
          '`"Meitou server"`',
          'Server name in the server browser, up to 48 characters.',
        ],
        [
          '`listen`',
          '`27015`',
          'Game port. Inside Docker it is skipped because the entrypoint always passes `--listen 27015`.',
        ],
        [
          '`listenBind`',
          'empty = all interfaces',
          'Bind address: an IPv4 address for UDP, any IP for TCP. Not used with `"steam"`.',
        ],
        [
          '`transport`',
          '`"udp"`',
          '`"udp"` or `"tcp"`; `"steam"` exists in the `0.53.0` source for Steam Datagram Relay.',
        ],
        [
          '`public`',
          '`false`',
          'Publishes the server IP in the public server list. UDP only.',
        ],
        [
          '`publicPort`',
          '`listen` port',
          'External UDP port when `public` is on and the mapped port differs from `listen`.',
        ],
        [
          '`playerMode`',
          '`"coop"` for new worlds',
          '`"coop"` or `"clans"`; an existing `clans` world stays `clans`.',
        ],
        [
          '`maxPlayers`',
          '`0` (unlimited)',
          'Seated player limit, `0`–`200`. Extra players wait in the login queue.',
        ],
        [
          '`joinRate`',
          '`2` on dedicated servers',
          'Players admitted from the queue per second, `0`–`50`; `0` disables pacing.',
        ],
        [
          '`maxQueue`',
          '`64` on dedicated servers',
          'Queue size, `0`–`500`; `0` rejects immediately when the server is full.',
        ],
        [
          '`pauseWhenEmpty`',
          '`false`',
          'Stops the world clock while no player is connected.',
        ],
        [
          '`motd`',
          '—',
          'Message shown to players when they join.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'The same group also includes `adminPauseKey` (off), `releaseNormalSpeed` (off) and `playerQuicksaves` (off).',
    },
    {
      type: 'paragraph',
      text: 'World rules, offline protection and Clans/Co-op limits:',
    },
    {
      type: 'table',
      headers: ['Key', 'Default', 'What it is for'],
      rows: [
        [
          '`spawnTowns`',
          'empty (Hub for Wanderer)',
          'Extra starting towns, comma-separated names or TOWN IDs, for example `"Heft,Shark"`.',
        ],
        [
          '`freezeOffline`',
          '`false`',
          'Pauses offline factions completely, including characters and bases in loaded zones.',
        ],
        [
          '`noOfflineRaids`',
          '`false`',
          'Blocks hostile campaigns against offline factions and recalls active raids.',
        ],
        [
          '`noOfflineWar`',
          '`false`',
          'Blocks war declarations and unprovoked attacks on offline human factions.',
        ],
        [
          '`noOfflineBreakIns`',
          '`true`',
          'Stops NPCs from breaking into offline bases; players are not blocked.',
        ],
        [
          '`offlineCagesOpen`',
          '`false`',
          'Offline clans’ locked cages, poles and peelers do not hold other players’ characters.',
        ],
        [
          '`localRaidSpawns`',
          'on in Clans, off in Co-op',
          'Spawns hostile raids outside player outposts after the countdown.',
        ],
        [
          '`raidScaling`',
          '`"outposts"` in Clans',
          'Raid size scaling: `"outposts"`, `"tier"` or `"off"`; Clans only.',
        ],
        [
          '`mutualWar`',
          '`false`',
          'A war needs both sides to declare it; factions not at war cannot attack each other.',
        ],
        [
          '`pvpZone`',
          '`"Bast"` in Clans',
          'Biome groups where human factions can fight without a war; `"off"` disables the zone.',
        ],
        [
          '`charactersPerPlayer`',
          '`10`',
          'Characters each player adds to the faction cap in Clans, `1`–`2048`.',
        ],
        [
          '`coopFactionSize`',
          '`30`',
          'Total character limit of the shared faction in Co-op, `1`–`2048`.',
        ],
        [
          '`coopSquadSize`',
          '`20`',
          'Maximum squad size in Co-op, `1`–`2048`.',
        ],
        [
          '`coopMaxSquads`',
          '`10`',
          'Maximum squads in the shared Co-op faction, `1`–`2048`.',
        ],
        [
          '`maxHousesPerTown`',
          '`1` (Clans only)',
          'Houses one faction may own or rent in one town, `0`–`1000`; `0` = no cap.',
        ],
        [
          '`bossAttackSlots`',
          '`1`',
          'Melee attackers per NPC boss in `v0.53.0`, `1`–`5`.',
        ],
        [
          '`townPropertyUpkeep`',
          '`2`',
          'Daily property upkeep in NPC towns, `0`–`100`%; `0` disables it.',
        ],
        [
          '`outpostUpkeep`',
          '`"250,500,1000,2000"` in Clans',
          'Four daily prices by outpost tier, or `0` to disable; `0` in Co-op.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Admin, RCON, plugins, chat and voice:',
    },
    {
      type: 'table',
      headers: ['Key', 'Default', 'What it is for'],
      rows: [
        [
          '`adminPassword`',
          'empty (file-only)',
          'F10 admin login and web dashboard password; non-empty `MEITOU_ADMIN_PASSWORD` overrides it.',
        ],
        [
          '`adminPort`',
          'off',
          'Web dashboard TCP port, for example `8080`; the dashboard starts only with a password.',
        ],
        [
          '`adminBind`',
          '`127.0.0.1`',
          'Dashboard bind address. Empty also means `127.0.0.1`; in Docker use `0.0.0.0` only with a loopback-only publish.',
        ],
        [
          '`rconPassword`',
          'empty (file-only)',
          'Source RCON password; non-empty `MEITOU_RCON_PASSWORD` overrides it.',
        ],
        [
          '`rconPort`',
          'off',
          'Source RCON TCP port, for example `27020` (Meitou has no default); starts only with a password.',
        ],
        [
          '`rconBind`',
          '`127.0.0.1`',
          'RCON bind address; empty also means `127.0.0.1`.',
        ],
        [
          '`serverPassword`',
          'empty',
          'Join password; in `0.53.0` it replaced the old allowlist. `MEITOU_SERVER_PASSWORD` overrides it.',
        ],
        [
          '`hostToken`',
          'empty (file-only)',
          'Host menu connection token; non-empty `MEITOU_HOST_TOKEN` overrides it.',
        ],
        [
          '`pluginsDir`',
          '`<data>/plugins`',
          'Server-only plugins folder; `"off"` disables scanning.',
        ],
        [
          '`chatTranslation`',
          '`"off"`',
          'Chat translation service: `"off"`, `"libretranslate"`, `"google"` or `"azure"`.',
        ],
        [
          '`chatTranslationUrl`',
          '`http://localhost:5000`',
          'LibreTranslate URL or the Azure endpoint.',
        ],
        [
          '`chatTranslationRegion`',
          '—',
          'Azure region when `chatTranslation` is `"azure"`.',
        ],
        [
          '`chatTranslationDailyChars`',
          '`16000`',
          'Daily character limit for translation; `0` = no limit.',
        ],
        [
          '`chatTranslationChannels`',
          '`global,local`',
          'Channels translated by the service.',
        ],
        [
          '`chatTranslationKey`',
          'empty (file-only)',
          'Translation API key; non-empty `MEITOU_CHAT_TRANSLATION_KEY` overrides it.',
        ],
        [
          '`chatLocalRadius`',
          '`2250`',
          'How far Local chat carries from the speaker, in X/Z world units.',
        ],
        [
          '`noVoice`',
          '`false`',
          'Disables proximity voice chat on the server.',
        ],
        [
          '`voiceRadius`',
          '`2250`',
          'How far proximity voice carries, in world units.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Performance and navigation keys (`slowshift`, `sendRate`, `adaptiveSendRate`, `simThreads`, `pinCores`, `hugePages`, `navPrebake`, `navPrebakeRadius`, `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`) are covered in the [performance flags table](/en/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/#performance).',
    },
    {
      type: 'heading',
      id: 'types',
      text: 'Switch and value types',
    },
    {
      type: 'table',
      headers: ['Type', 'Keys', 'Allowed values'],
      rows: [
        [
          'Plain switches',
          '`public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineRaids`, `noOfflineWar`, `mutualWar`, `playerQuicksaves`, `noVoice`',
          'Strictly `true` or `false`.',
        ],
        [
          'Switches with on/off alias',
          '`adminPauseKey`, `slowshift`, `adaptiveSendRate`, `noOfflineBreakIns`, `localRaidSpawns`, `freeOrphanedSlaves`, `npcDoorRepair`, `removeEmptyOutposts`, `navBackgroundRebuild`',
          '`true`/`false` or `"on"`/`"off"`.',
        ],
        [
          'String on/off options',
          '`releaseNormalSpeed`, `ragdollProxy`, `animationProxy`, `pinCores`, `hugePages`',
          'Strictly `"on"` or `"off"`.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Ports and limits are numbers; names, messages, paths, modes and passwords are strings. Use `true`/`false` for switches when in doubt.',
    },
    {
      type: 'heading',
      id: 'examples',
      text: 'Example configs',
    },
    {
      type: 'paragraph',
      text: 'Minimal config for a small friends-only server. You can omit every other key: MeitouClient uses defaults for missing keys.',
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: minimalConfigCode,
    },
    {
      type: 'paragraph',
      text: 'Example with the web dashboard and Source RCON. Replace both passwords before use; in Docker set `adminBind` and `rconBind` to `"0.0.0.0"` only when the ports are published to host loopback.',
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: adminConfigCode,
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
      text: 'CLI-only flags and precedence',
    },
    {
      type: 'list',
      items: [
        '**CLI-only flags:** `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` and `--stop-with-host` have no JSON key. Do not add them to the file — unknown keys stop startup with exit code 2. `--world-setting` is the exception: it maps to the JSON object `worldSetting` (alias `worldSettings`).',
        '**Command line wins:** MeitouClient turns every JSON key into its launch option and prepends those options ahead of your command-line flags, then skips any key whose option is already on the command line. For example, `--listen 27016` beats `"listen": 27015`.',
        '**Plain switches:** a `true`/`false` key set to `true` in the file (for example `public`, `freezeOffline` or `noOfflineRaids`) cannot be turned off from the command line by omitting a flag. Set it to `false` or remove the key in the file.',
        '**On/off options:** `slowshift`, `adaptiveSendRate` and `noOfflineBreakIns` can be overridden from the command line with `--slowshift off` or `--no-offline-break-ins off` even when the JSON value is true.',
        '**Docker listen override:** the image entrypoint always passes `--listen 27015`, so the `listen` key is skipped. Publish a different host port in Compose and add `--public-port` (or `publicPort` in JSON) when the server is listed publicly on a non-standard external UDP port.',
        '**Host menu servers:** a server started from the Host window with `--stop-with-host` does not read `meitou.server.json`; the file is used only by servers started separately with `--server`.',
      ],
    },
    {
      type: 'heading',
      id: 'secrets',
      text: 'File-only secrets and MEITOU_* environment overrides',
    },
    {
      type: 'paragraph',
      text: '`adminPassword`, `rconPassword`, `hostToken`, `serverPassword` and `chatTranslationKey` are file-only secrets: there are no command-line flags for them, so they never appear in process arguments or logs. A non-empty environment variable takes precedence over the matching JSON key, which is ideal for Docker secrets or systemd credentials; empty variables are ignored.',
    },
    {
      type: 'list',
      items: [
        '`MEITOU_ADMIN_PASSWORD` → `adminPassword` (F10 admin login and web dashboard)',
        '`MEITOU_RCON_PASSWORD` → `rconPassword` (Source RCON password)',
        '`MEITOU_HOST_TOKEN` → `hostToken` (Host menu connection token)',
        '`MEITOU_SERVER_PASSWORD` → `serverPassword` (join password)',
        '`MEITOU_CHAT_TRANSLATION_KEY` → `chatTranslationKey` (chat translation service key)',
      ],
    },
    {
      type: 'paragraph',
      text: 'Other environment variables such as `KENSHI_PATH`, `MEITOU_DATA_DIR`, `MEITOU_NO_GPU` and `MEITOU_LOG_CAP_MB` configure paths, headless mode and log trimming rather than `meitou.server.json` secrets.',
    },
    {
      type: 'heading',
      id: 'rcon',
      text: 'Source RCON, the web dashboard and commands',
    },
    {
      type: 'paragraph',
      text: 'Source RCON starts only when the server is listening and both a port (`rconPort`) and a password (`rconPassword` or `MEITOU_RCON_PASSWORD`) are set. It binds `127.0.0.1` by default (`rconBind` changes the address), accepts standard Source RCON clients (`mcrcon`, `rcon-cli`, panels), allows up to 8 connections with a 5-minute idle timeout and locks an IP for 5 minutes after five wrong passwords. Passwords travel in plaintext — keep RCON on loopback, in an SSH tunnel or in a VPN; in Docker set `"rconBind": "0.0.0.0"` and publish only to host loopback (`-p 127.0.0.1:27020:27020/tcp`).',
    },
    {
      type: 'paragraph',
      text: 'The web dashboard needs `adminPort` plus `adminPassword` (or `MEITOU_ADMIN_PASSWORD`). Open `http://127.0.0.1:8080/` and sign in as `admin`: it has seven tabs — Overview, Economy, Map, Chat, Players, History and Server — with live statistics, player GDP, map and property filters, chat moderation, character history, save download/upload and a web console that runs the same commands as RCON. HTTP Basic sends credentials in clear text, so keep the loopback bind and use an SSH tunnel:',
    },
    {
      type: 'code',
      filename: 'docker-admin.sh',
      lang: 'bash',
      code: dockerAdminCode,
    },
    {
      type: 'paragraph',
      text: 'The command sets the dashboard password with `MEITOU_ADMIN_PASSWORD`; replace the example secret. If you prefer to keep secrets in the file, remove the `-e` line and place `meitou.server.json` with `adminPassword` in the data folder (`/data/meitou.server.json` in the container).',
    },
    {
      type: 'paragraph',
      text: 'Ten most useful RCON commands with `mcrcon`:',
    },
    {
      type: 'code',
      filename: 'rcon.sh',
      lang: 'bash',
      code: rconExampleCode,
    },
    {
      type: 'table',
      headers: ['Command', 'What it is for'],
      rows: [
        ['`status [--json]`', 'Server state, tick rate, players and countdown.'],
        ['`players [--json]`', 'List connected players.'],
        ['`say <text...>`', 'Announce a message to all players on screen and in chat.'],
        ['`save [name]`', 'Save the world and wait until the save is written (default `quicksave`).'],
        ['`stop --in 5`', 'Announce a 5-minute countdown, save as `shutdown` and exit cleanly.'],
        ['`kick <player|identity>`', 'Remove a connected player.'],
        ['`ban <player|identity> <minutes|0> [reason]`', 'Ban a player by identity and IP (`0` = permanent).'],
        ['`mute <player|identity>`', 'Mute a player in chat.'],
        ['`unstuck <player|identity> [character|--all] [--release]`', 'Move stuck characters to the nearest safe spot.'],
        ['`economy [--days <1-30>] [--json]`', 'Show economy statistics, wealth and trade volumes.'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Compact reference for the rest: **Server, economy and saves:** `help [command]`, `economy gdp [--days <1-30>] [--faction <name|id>] [--json]`, `saves [--json]`, `load [name]`, `import [name] [--reset-positions] [--no-buildings] [--no-research] [--no-dead-npcs] [--no-relations]`, `stop cancel`. **Moderation and chat:** `tell`/`whisper`, `channels`, `unban`, `bans`, `warn`, `warnings`, `unmute`. **Clans, characters and world tools:** `clans`, `givefaction`, `recoverowner`, `clan rename`, `clan kick`, `restartclan`, `coalitions`, `coalition`, `characters`, `npcs`, `heal`, `resuscitate`, `kill`, `ko`, `wake`, `give`, `recruit`, `spawn`, `money`, `research`, `cheat`, `relation`, `time`, `speed`, `weather-sim`, `damagemult`, `towns`, `buildings`, `property`, `reclaim`, `ruin`, `respawnvendor`, `build`, `dismantle`, `unbuild`.',
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns and offline protection in practice',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` adds towns to the start selection: `"Heft,Shark"` offers The Hub, Heft and Shark for the standard Wanderer start (names or TOWN record IDs; missing, ambiguous and duplicate placements are skipped). Omit the key to keep the scenario default. `noOfflineBreakIns` defaults to `true` and stops NPCs from bashing doors, gates and walls or picking locks to enter an offline faction’s base without blocking players, while `freezeOffline` blocks both players and NPCs. `noOfflineRaids` recalls hostile raids against offline clans, and `noOfflineWar` blocks war declarations and unprovoked attacks on offline human factions.',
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
      text: 'Build the JSON in the [meitou.server.json Generator](/en/kenshi/config-generator/), create matching Docker and native launchers in the [Start Script & Docker Generator](/en/kenshi/start-script-generator/), size the host with the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/) and open extra ports with the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi). For setup steps across Docker, Windows and Linux see the [Kenshi dedicated server setup guide](/en/kenshi/guides/kenshi-dedicated-server-setup/); for performance flags, mods and backups see the [Kenshi RAM, CPU & mod sync guide](/en/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
    },
    {
      type: 'paragraph',
      text: 'Primary source: the official MeitouClient wiki page “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), verified against `docs/dedicated-server.md`, `docs/launch-options.md`, `ServerConfigFile.cs` and `GameOptions.cs` in the `v0.53.0` tag.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер MeitouClient читает параметры из `meitou.server.json`. Ключи совпадают с опциями запуска в camelCase (флаг `--no-offline-break-ins` превращается в `noOfflineBreakIns`), а неизвестный ключ, неверный тип значения или невалидный JSON останавливают запуск с кодом 2. Положите файл в `MEITOU_DATA_DIR`, рабочую папку или рядом с исполняемым файлом.',
    },
    {
      type: 'heading',
      id: 'keys',
      text: 'Справочник ключей',
    },
    {
      type: 'paragraph',
      text: 'Сеть, режим игроков и очередь входа:',
    },
    {
      type: 'table',
      headers: ['Ключ', 'По умолчанию', 'Зачем нужен'],
      rows: [
        [
          '`serverName`',
          '`"Meitou server"`',
          'Название сервера в списке серверов, до 48 символов.',
        ],
        [
          '`listen`',
          '`27015`',
          'Игровой порт. В Docker пропускается, потому что entrypoint всегда передаёт `--listen 27015`.',
        ],
        [
          '`listenBind`',
          'пусто = все интерфейсы',
          'Адрес привязки: IPv4 для UDP, любой IP для TCP. Не используется с `"steam"`.',
        ],
        [
          '`transport`',
          '`"udp"`',
          '`"udp"` или `"tcp"`; `"steam"` есть в исходниках `0.53.0` для Steam Datagram Relay.',
        ],
        [
          '`public`',
          '`false`',
          'Публикует IP сервера в публичном списке серверов. Только для UDP.',
        ],
        [
          '`publicPort`',
          'порт `listen`',
          'Внешний UDP-порт, если `public` включён и проброшенный порт отличается от `listen`.',
        ],
        [
          '`playerMode`',
          '`"coop"` для новых миров',
          '`"coop"` или `"clans"`; существующий мир `clans` остаётся `clans`.',
        ],
        [
          '`maxPlayers`',
          '`0` (без лимита)',
          'Лимит одновременно сидящих игроков, `0`–`200`. Лишние ждут в очереди входа.',
        ],
        [
          '`joinRate`',
          '`2` на выделенном сервере',
          'Сколько игроков в секунду допускается из очереди, `0`–`50`; `0` отключает ограничение.',
        ],
        [
          '`maxQueue`',
          '`64` на выделенном сервере',
          'Размер очереди, `0`–`500`; `0` сразу отклоняет, когда сервер заполнен.',
        ],
        [
          '`pauseWhenEmpty`',
          '`false`',
          'Останавливает игровые часы, пока нет подключённых игроков.',
        ],
        [
          '`motd`',
          '—',
          'Сообщение, которое видят игроки при входе.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'В эту же группу входят `adminPauseKey` (выкл.), `releaseNormalSpeed` (выкл.) и `playerQuicksaves` (выкл.).',
    },
    {
      type: 'paragraph',
      text: 'Правила мира, оффлайн-защита и лимиты Clans/Co-op:',
    },
    {
      type: 'table',
      headers: ['Ключ', 'По умолчанию', 'Зачем нужен'],
      rows: [
        [
          '`spawnTowns`',
          'пусто (The Hub для Wanderer)',
          'Дополнительные стартовые города через запятую: названия или ID TOWN, например `"Heft,Shark"`.',
        ],
        [
          '`freezeOffline`',
          '`false`',
          'Полностью замораживает оффлайн-фракции, включая персонажей и базы в загруженных зонах.',
        ],
        [
          '`noOfflineRaids`',
          '`false`',
          'Блокирует враждебные рейды против оффлайн-фракций и отзывает активные.',
        ],
        [
          '`noOfflineWar`',
          '`false`',
          'Запрещает объявления войны и неспровоцированные атаки на оффлайн-фракции игроков.',
        ],
        [
          '`noOfflineBreakIns`',
          '`true`',
          'Не даёт NPC взламывать оффлайн-базы; игроков не блокирует.',
        ],
        [
          '`offlineCagesOpen`',
          '`false`',
          'Закрытые клетки, столбы и казни оффлайн-кланов не удерживают персонажей других игроков.',
        ],
        [
          '`localRaidSpawns`',
          'вкл. в Clans, выкл. в Co-op',
          'Спавнит враждебные рейды вне аванпостов игроков после обратного отсчёта.',
        ],
        [
          '`raidScaling`',
          '`"outposts"` в Clans',
          'Масштаб рейдов: `"outposts"`, `"tier"` или `"off"`; только в Clans.',
        ],
        [
          '`mutualWar`',
          '`false`',
          'Война требует объявления с обеих сторон; фракции вне войны не могут атаковать друг друга.',
        ],
        [
          '`pvpZone`',
          '`"Bast"` в Clans',
          'Группы биомов, где фракции игроков могут драться без войны; `"off"` отключает зону.',
        ],
        [
          '`charactersPerPlayer`',
          '`10`',
          'Сколько персонажей игрок добавляет к лимиту фракции в Clans, `1`–`2048`.',
        ],
        [
          '`coopFactionSize`',
          '`30`',
          'Общий лимит персонажей фракции в Co-op, `1`–`2048`.',
        ],
        [
          '`coopSquadSize`',
          '`20`',
          'Максимум участников одного отряда в Co-op, `1`–`2048`.',
        ],
        [
          '`coopMaxSquads`',
          '`10`',
          'Максимум отрядов общей фракции в Co-op, `1`–`2048`.',
        ],
        [
          '`maxHousesPerTown`',
          '`1` (только Clans)',
          'Сколько домов фракция может иметь или арендовать в одном городе, `0`–`1000`; `0` = без лимита.',
        ],
        [
          '`bossAttackSlots`',
          '`1`',
          'Сколько бойцов могут атаковать NPC-босса в `v0.53.0`, `1`–`5`.',
        ],
        [
          '`townPropertyUpkeep`',
          '`2`',
          'Ежедневное содержание недвижимости в городах NPC, `0`–`100`%; `0` отключает.',
        ],
        [
          '`outpostUpkeep`',
          '`"250,500,1000,2000"` в Clans',
          'Четыре ежедневные цены по уровню аванпоста или `0`, чтобы отключить; в Co-op — `0`.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Админка, RCON, плагины, чат и голос:',
    },
    {
      type: 'table',
      headers: ['Ключ', 'По умолчанию', 'Зачем нужен'],
      rows: [
        [
          '`adminPassword`',
          'пусто (только из файла)',
          'Пароль админа F10 и веб-админки; непустой `MEITOU_ADMIN_PASSWORD` его перекрывает.',
        ],
        [
          '`adminPort`',
          'выкл.',
          'TCP-порт веб-админки, например `8080`; она запускается только с паролем.',
        ],
        [
          '`adminBind`',
          '`127.0.0.1`',
          'Адрес привязки админки. Пусто тоже означает `127.0.0.1`; в Docker ставьте `0.0.0.0` только с публикацией на loopback хоста.',
        ],
        [
          '`rconPassword`',
          'пусто (только из файла)',
          'Пароль Source RCON; непустой `MEITOU_RCON_PASSWORD` его перекрывает.',
        ],
        [
          '`rconPort`',
          'выкл.',
          'TCP-порт Source RCON, например `27020` (по умолчанию у Meitou его нет); запускается только с паролем.',
        ],
        [
          '`rconBind`',
          '`127.0.0.1`',
          'Адрес привязки RCON; пусто тоже означает `127.0.0.1`.',
        ],
        [
          '`serverPassword`',
          'пусто',
          'Пароль входа; в `0.53.0` заменил старый allowlist. `MEITOU_SERVER_PASSWORD` его перекрывает.',
        ],
        [
          '`hostToken`',
          'пусто (только из файла)',
          'Токен подключения из меню Host; непустой `MEITOU_HOST_TOKEN` его перекрывает.',
        ],
        [
          '`pluginsDir`',
          '`<data>/plugins`',
          'Папка серверных плагинов; `"off"` отключает сканирование.',
        ],
        [
          '`chatTranslation`',
          '`"off"`',
          'Сервис перевода чата: `"off"`, `"libretranslate"`, `"google"` или `"azure"`.',
        ],
        [
          '`chatTranslationUrl`',
          '`http://localhost:5000`',
          'Адрес LibreTranslate или endpoint Azure.',
        ],
        [
          '`chatTranslationRegion`',
          '—',
          'Регион Azure, если `chatTranslation` равен `"azure"`.',
        ],
        [
          '`chatTranslationDailyChars`',
          '`16000`',
          'Дневной лимит символов перевода; `0` = без лимита.',
        ],
        [
          '`chatTranslationChannels`',
          '`global,local`',
          'Каналы, которые переводит сервис.',
        ],
        [
          '`chatTranslationKey`',
          'пусто (только из файла)',
          'API-ключ перевода; непустой `MEITOU_CHAT_TRANSLATION_KEY` его перекрывает.',
        ],
        [
          '`chatLocalRadius`',
          '`2250`',
          'Как далеко слышен локальный чат от говорящего, в единицах X/Z.',
        ],
        [
          '`noVoice`',
          '`false`',
          'Отключает голосовой чат рядом на сервере.',
        ],
        [
          '`voiceRadius`',
          '`2250`',
          'Как далеко слышен голосовой чат, в мировых единицах.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Ключи производительности и навигации (`slowshift`, `sendRate`, `adaptiveSendRate`, `simThreads`, `pinCores`, `hugePages`, `navPrebake`, `navPrebakeRadius`, `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`) разобраны в [таблице флагов производительности](/ru/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/#performance).',
    },
    {
      type: 'heading',
      id: 'types',
      text: 'Типы переключателей и значений',
    },
    {
      type: 'table',
      headers: ['Тип', 'Ключи', 'Допустимые значения'],
      rows: [
        [
          'Обычные переключатели',
          '`public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineRaids`, `noOfflineWar`, `mutualWar`, `playerQuicksaves`, `noVoice`',
          'Строго `true` или `false`.',
        ],
        [
          'Переключатели с `on`/`off`',
          '`adminPauseKey`, `slowshift`, `adaptiveSendRate`, `noOfflineBreakIns`, `localRaidSpawns`, `freeOrphanedSlaves`, `npcDoorRepair`, `removeEmptyOutposts`, `navBackgroundRebuild`',
          '`true`/`false` или `"on"`/`"off"`.',
        ],
        [
          'Строковые `on`/`off`-опции',
          '`releaseNormalSpeed`, `ragdollProxy`, `animationProxy`, `pinCores`, `hugePages`',
          'Строго `"on"` или `"off"`.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Порты и лимиты — числа; названия, сообщения, пути, режимы и пароли — строки. Если сомневаетесь, для переключателей используйте `true`/`false`.',
    },
    {
      type: 'heading',
      id: 'examples',
      text: 'Примеры конфига',
    },
    {
      type: 'paragraph',
      text: 'Минимальный конфиг для небольшого сервера друзей. Остальные ключи можно не писать: MeitouClient возьмёт значения по умолчанию.',
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: minimalConfigCode,
    },
    {
      type: 'paragraph',
      text: 'Пример с веб-админкой и Source RCON. Замените оба пароля перед запуском; в Docker ставьте `adminBind` и `rconBind` в `"0.0.0.0"` только если порты опубликованы на loopback хоста.',
    },
    {
      type: 'code',
      filename: 'meitou.server.json',
      lang: 'json',
      code: adminConfigCode,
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
      text: 'CLI-only флаги и приоритет',
    },
    {
      type: 'list',
      items: [
        '**CLI-only флаги:** `--server`, `--no-gpu`, `--new-game`, `--load`, `--continue`, `--mods-cfg` и `--stop-with-host` не имеют ключа JSON. Не добавляйте их в файл — неизвестные ключи останавливают запуск с кодом 2. Исключение — `--world-setting`: он соответствует объекту `worldSetting` (алиас `worldSettings`).',
        '**Побеждает командная строка:** MeitouClient превращает каждый ключ JSON в опцию запуска и ставит эти опции перед вашими флагами, затем пропускает ключ, чья опция уже указана в командной строке. Например, `--listen 27016` важнее `"listen": 27015`.',
        '**Обычные `true`/`false`-ключи:** переключатель со значением `true` в файле (например, `public`, `freezeOffline` или `noOfflineRaids`) нельзя выключить из командной строки отсутствием флага. Задайте `false` или удалите ключ в файле.',
        '**Опции с `on`/`off`:** `slowshift`, `adaptiveSendRate` и `noOfflineBreakIns` можно перекрыть из командной строки через `--slowshift off` или `--no-offline-break-ins off`, даже если в JSON стоит true.',
        '**Перекрытие `listen` в Docker:** entrypoint образа всегда передаёт `--listen 27015`, поэтому ключ `listen` пропускается. Пробрасывайте другой порт хоста в Compose и добавьте `--public-port` (или `publicPort` в JSON), если сервер публично указан на нестандартном внешнем UDP-порту.',
        '**Серверы из меню Host:** сервер, запущенный из окна Host с `--stop-with-host`, вообще не читает `meitou.server.json`; файл используют только серверы, запущенные отдельно с `--server`.',
      ],
    },
    {
      type: 'heading',
      id: 'secrets',
      text: 'Секреты только из файла и переменные MEITOU_*',
    },
    {
      type: 'paragraph',
      text: '`adminPassword`, `rconPassword`, `hostToken`, `serverPassword` и `chatTranslationKey` — секреты только из файла: для них нет флагов командной строки, поэтому они не попадают в аргументы процесса и логи. Непустая переменная окружения имеет приоритет над одноимённым ключом JSON, что удобно для Docker secrets или systemd credentials; пустые переменные игнорируются.',
    },
    {
      type: 'list',
      items: [
        '`MEITOU_ADMIN_PASSWORD` → `adminPassword` (вход админа F10 и веб-админка)',
        '`MEITOU_RCON_PASSWORD` → `rconPassword` (пароль Source RCON)',
        '`MEITOU_HOST_TOKEN` → `hostToken` (токен подключения из меню Host)',
        '`MEITOU_SERVER_PASSWORD` → `serverPassword` (пароль входа)',
        '`MEITOU_CHAT_TRANSLATION_KEY` → `chatTranslationKey` (ключ сервиса перевода чата)',
      ],
    },
    {
      type: 'paragraph',
      text: 'Другие переменные окружения — `KENSHI_PATH`, `MEITOU_DATA_DIR`, `MEITOU_NO_GPU`, `MEITOU_LOG_CAP_MB` — настраивают пути, headless-режим и обрезку логов, а не секреты `meitou.server.json`.',
    },
    {
      type: 'heading',
      id: 'rcon',
      text: 'Source RCON, веб-админка и команды',
    },
    {
      type: 'paragraph',
      text: 'Source RCON запускается только когда сервер слушает порт и заданы и порт (`rconPort`), и пароль (`rconPassword` или `MEITOU_RCON_PASSWORD`). По умолчанию он слушает `127.0.0.1` (`rconBind` меняет адрес), принимает стандартные клиенты Source RCON (`mcrcon`, `rcon-cli`, панели), допускает до 8 подключений с 5-минутным тайм-аутом простоя и блокирует IP на 5 минут после пяти неверных паролей. Пароли передаются открытым текстом — держите RCON на loopback, в SSH-туннеле или VPN; в Docker задайте `"rconBind": "0.0.0.0"` и публикуйте порт только на loopback хоста (`-p 127.0.0.1:27020:27020/tcp`).',
    },
    {
      type: 'paragraph',
      text: 'Веб-админке нужны `adminPort` и `adminPassword` (или `MEITOU_ADMIN_PASSWORD`). Откройте `http://127.0.0.1:8080/` и войдите как `admin`: в ней семь вкладок — Overview, Economy, Map, Chat, Players, History и Server — с живой статистикой, Player GDP, картой и фильтрами имущества, модерацией чата, историей персонажей, скачиванием и загрузкой сохранений и веб-консолью с теми же командами, что у RCON. HTTP Basic передаёт пароль открытым текстом, поэтому оставьте привязку к loopback и используйте SSH-туннель:',
    },
    {
      type: 'code',
      filename: 'docker-admin.sh',
      lang: 'bash',
      code: dockerAdminCode,
    },
    {
      type: 'paragraph',
      text: 'Команда задаёт пароль админки через `MEITOU_ADMIN_PASSWORD`; замените пример секрета. Если удобнее хранить секреты в файле, уберите строку `-e` и положите `meitou.server.json` с `adminPassword` в папку данных (`/data/meitou.server.json` в контейнере).',
    },
    {
      type: 'paragraph',
      text: 'Десять самых нужных RCON-команд с примером `mcrcon`:',
    },
    {
      type: 'code',
      filename: 'rcon.sh',
      lang: 'bash',
      code: rconExampleCode,
    },
    {
      type: 'table',
      headers: ['Команда', 'Зачем нужна'],
      rows: [
        ['`status [--json]`', 'Состояние сервера, частота тиков, игроки и обратный отсчёт.'],
        ['`players [--json]`', 'Список подключённых игроков.'],
        ['`say <text...>`', 'Объявление всем игрокам на экран и в чат.'],
        ['`save [name]`', 'Сохранить мир и дождаться записи на диск (по умолчанию `quicksave`).'],
        ['`stop --in 5`', 'Объявить обратный отсчёт на 5 минут, сохранить мир как `shutdown` и выйти.'],
        ['`kick <player|identity>`', 'Отключить игрока от сервера.'],
        ['`ban <player|identity> <minutes|0> [reason]`', 'Забанить игрока по identity и IP (`0` = навсегда).'],
        ['`mute <player|identity>`', 'Заглушить игрока в чате.'],
        ['`unstuck <player|identity> [character|--all] [--release]`', 'Переместить застрявших персонажей в ближайшее безопасное место.'],
        ['`economy [--days <1-30>] [--json]`', 'Показать экономику, распределение богатства и объёмы торговли.'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Кратко об остальных: **сервер, экономика и сохранения:** `help [command]`, `economy gdp [--days <1-30>] [--faction <name|id>] [--json]`, `saves [--json]`, `load [name]`, `import [name] [--reset-positions] [--no-buildings] [--no-research] [--no-dead-npcs] [--no-relations]`, `stop cancel`. **Модерация и чат:** `tell`/`whisper`, `channels`, `unban`, `bans`, `warn`, `warnings`, `unmute`. **Кланы, персонажи и инструменты мира:** `clans`, `givefaction`, `recoverowner`, `clan rename`, `clan kick`, `restartclan`, `coalitions`, `coalition`, `characters`, `npcs`, `heal`, `resuscitate`, `kill`, `ko`, `wake`, `give`, `recruit`, `spawn`, `money`, `research`, `cheat`, `relation`, `time`, `speed`, `weather-sim`, `damagemult`, `towns`, `buildings`, `property`, `reclaim`, `ruin`, `respawnvendor`, `build`, `dismantle`, `unbuild`.',
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns и оффлайн-защита на практике',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` добавляет города к выбору при старте: `"Heft,Shark"` предлагает The Hub, Heft и Shark для стандартного старта Wanderer (названия или ID записей TOWN; отсутствующие, неоднозначные и дублирующиеся позиции пропускаются). Опустите ключ, чтобы оставить список сценария. `noOfflineBreakIns` по умолчанию включён и не даёт NPC ломать двери, ворота и стены или взламывать замки оффлайн-баз, но не блокирует игроков; `freezeOffline` блокирует и игроков, и NPC. `noOfflineRaids` отзывает враждебные рейды против оффлайн-кланов, а `noOfflineWar` запрещает объявления войны и неспровоцированные атаки на оффлайн-фракции игроков.',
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
      text: 'Соберите JSON в [генераторе meitou.server.json](/ru/kenshi/config-generator/), создайте совместимые Docker- и нативные лаунчеры в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/), рассчитайте хост в [калькуляторе RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/) и откройте дополнительные порты в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi). Пошаговая установка для Docker, Windows и Linux описана в [гайде по запуску сервера Kenshi](/ru/kenshi/guides/kenshi-dedicated-server-setup/), а флаги производительности, моды и бэкапы — в [гайде по RAM, CPU и синхронизации модов](/ru/kenshi/guides/kenshi-ram-cpu-mod-sync-backup/).',
    },
    {
      type: 'paragraph',
      text: 'Первоисточник: официальная страница вики MeitouClient “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), сверенная с `docs/dedicated-server.md`, `docs/launch-options.md`, `ServerConfigFile.cs` и `GameOptions.cs` в теге `v0.53.0`.',
    },
  ],
};

export default content;
