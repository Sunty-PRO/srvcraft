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
  '  ghcr.io/vlcekm/meitou-server:0.61.0 \\',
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
      text: 'A dedicated MeitouClient server reads its options from `meitou.server.json`. Keys are camelCase versions of server launch options (`--no-offline-break-ins` becomes `noOfflineBreakIns`), and unknown keys, wrong types or invalid JSON stop startup with exit code 2. Put the file in `MEITOU_DATA_DIR`, the working directory or next to the executable. Verified on MeitouClient `v0.61.0` (multiplayer protocol `166`); the server and every client must run matching MeitouClient releases.',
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
          '`"udp"`, `"tcp"` or `"steam"`. `"steam"` uses Steam Datagram Relay and needs a running Steam client plus Kenshi’s Steam App ID; a headless server without an App ID logs `Steam online: not used (...)` and UDP/TCP still work.',
        ],
        [
          '`public`',
          '`false`',
          'Publishes the server in the public server list. UDP only.',
        ],
        [
          '`publicHost`',
          'empty (server IPv4)',
          'Optional DNS name without a port advertised with the public listing. A DNS-only A record must resolve to the announcing IPv4, otherwise the listing falls back to the IP; browsers show/search the name and keep favorites across IP changes.',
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
          'Seated player limit: `0`–`500` on dedicated UDP/TCP servers, clamped to `0`–`200` on Steam and menu-hosted games. Extra players wait in the login queue.',
        ],
        [
          '`joinRate`',
          '`2` on dedicated servers',
          'Players admitted from the queue per second, `0`–`50`; `0` disables pacing, and overload slows admission to `0.5`/s. Host and admins bypass the queue.',
        ],
        [
          '`maxQueue`',
          '`64` on dedicated servers',
          'Queue size, `0`–`500`; `0` rejects immediately when full. A separate `the login queue is full` error means only the queue is full; clients see a join queue UI with position and retry countdown. Host and admins bypass the queue and player limit.',
        ],
        [
          '`pauseWhenEmpty`',
          '`false`',
          'Plain JSON boolean `true`/`false` (not `on`/`off`): stops the world clock while no remote player is connected and resumes on join; the server keeps listening. Different from `freezeOffline`.',
        ],
        [
          '`releaseNormalSeconds`',
          '`30`',
          "Number (`1`–`3600`, `--release-normal-seconds`): unpaused seconds out of combat before a non-forced 1x speed vote is withdrawn. Takes effect only when `releaseNormalSpeed` is set to `\"on\"` and requires `--listen` (argument error without `--listen`).",
        ],
        [
          '`hideSpeedVoters`',
          '`false`',
          'Plain JSON boolean (`--hide-speed-voters`), Clans only: only admins see who votes for which speed; others see the vote counts and their own vote. Requires `--listen`, otherwise startup fails with an argument error.',
        ],
        [
          '`motd`',
          '—',
          'Message shown to players when they join.',
        ],
        [
          '`discordUrl`',
          'empty (off)',
          'Discord invite button in the MOTD window (`--discord-url`, protocol `165`). Strictly `https://discord.gg/...` or `https://discord.com/invite/...` (also `discordapp.com` and `www.` hosts), HTTPS on the default port, no credentials, at most 256 characters, non-empty invite path. Invalid values stop startup.',
        ],
        [
          '`kofiUrl`',
          'empty (off)',
          'Ko-fi page button in the MOTD window (`--kofi-url`). Strictly `https://ko-fi.com/...` (or `www.ko-fi.com`), HTTPS on the default port, no credentials, at most 256 characters, non-empty page path. Invalid values stop startup.',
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
          '`startStats`',
          'empty (start default)',
          'Starting stat level for new players’ characters: `"15"` or a range like `"10-20"` (levels 1–100). Race, look, animals, recruits and existing characters are unchanged.',
        ],
        [
          '`combatData`',
          '`false`',
          'Writes anonymous player combat CSV files under `combat-data/` (fights, knockouts, deaths, goods taken).',
        ],
        [
          '`freezeOffline`',
          '`false`',
          'Plain boolean `true`/`false` (not `on`/`off`): suspends offline factions’ characters (knockout timers still run), pauses their construction, machine work, farm growth, door damage and power use, and keeps frozen doors shut to outsiders (tenants and people inside may leave). Forced lock orders respect the freeze.',
        ],
        [
          '`noOfflineRaids`',
          '`true` (on)',
          'Blocks hostile campaigns against offline factions and recalls active raids; on/off value (`true`/`false` or `"on"`/`"off"`). Set `false` to allow attacks on offline factions.',
        ],
        [
          '`noOfflineWar`',
          '`false`',
          'Blocks war declarations and unprovoked attacks on offline human factions.',
        ],
        [
          '`noOfflineBreakIns`',
          '`true` (on)',
          'Stops NPCs from breaking into offline bases; players are not blocked (`--no-offline-break-ins on|off`).',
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
          '`localPatrols`',
          '`true` (on)',
          'On/off value (`true`/`false` or `"on"`/`"off"`, `--local-patrols on|off`), on by default in both Clans and Co-op: wild squads favour patrol destinations within two sectors of their spawn. Set `false` to restore original destination rules (trader routes and raids unchanged).',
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
          'Characters each human member adds to the faction character cap in Clans, `1`–`2048` (Clans only).',
        ],
        [
          '`coopFactionSize`',
          '`30`',
          'Total character limit of the shared faction in Co-op, `1`–`2048` (Co-op only).',
        ],
        [
          '`coopSquadSize`',
          '`20`',
          'Maximum members in one squad, `1`–`2048`; applies in both Clans and Co-op (the key keeps its older Co-op name).',
        ],
        [
          '`coopMaxSquads`',
          '`10`',
          'Maximum squads a human faction may create, `1`–`2048`; applies in both Clans and Co-op.',
        ],
        [
          '`maxHousesPerTown`',
          '`1` (Clans only)',
          'Houses one faction may own or rent in one town, `0`–`1000`; `0` = no cap.',
        ],
        [
          '`bossAttackSlots`',
          '`1` in Clans, `0` in Co-op',
          'Maximum simultaneous melee attackers per NPC boss, `0`–`5`; `0` uses the normal game and race attack slots.',
        ],
        [
          '`townPropertyUpkeep`',
          '`2` in Clans, `0` in Co-op',
          'Daily property upkeep in NPC towns, `0`–`100`%; `0` disables it.',
        ],
        [
          '`outpostUpkeep`',
          '`"250,500,1000,2000"` in Clans, `0` otherwise',
          'Four daily cats prices in tier order `0`–`3` (string of four non-negative whole numbers) or `0` to disable.',
        ],
        [
          '`offlineUpkeep`',
          '`false`',
          'Plain boolean: charges property and outpost upkeep at midnight even when the faction has no online member.',
        ],
        [
          '`noOfflineRent`',
          '`false`',
          'Plain boolean: skips recurring house lease and inn rental charges while the tenant has no online member.',
        ],
        [
          '`rentGraceHours`',
          '`24`',
          'Game hours an overdue house lease or inn rental is retried before ending, `0`–`2400`; `0` ends immediately.',
        ],
        [
          '`realDayBilling`',
          '`false`',
          'Plain boolean: bills property upkeep, outpost upkeep, house leases and inn rentals once per real UTC day (24 h) instead of per in-game day.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Other recent server-rule keys: `adaptivePatrolSpawns` (on by default; `on`/`off`), `raidBudget` (default `20`, `0` queues new raids), `logoutNearEnemies` (`0`–`3600` game seconds, default `0`), `vendorLeash` (`0`–`500` m, default `30` in Clans / `0` in Co-op) and `vendorRespawn` (`0`–`2400` game hours; bare `true` means `12`, default `0`).',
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
          'Join password; `MEITOU_SERVER_PASSWORD` overrides it.',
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
          '`ticketWebhook`',
          'off',
          'Discord incoming webhook URL (`https://discord.com/api/webhooks/...`) for staff-only ticket embeds with ticket number, player name, sanitized request, server name, timestamp and reply instructions. Resolving a ticket in game or in web admin PATCHes the original Discord message green with the answering admin name and reply (`?wait=true` is appended automatically; message IDs persist in `server.sqlite3`). Mentions are disabled. No `MEITOU_*` variable; keep it in the JSON file.',
        ],
        [
          '`moderationWebhook`',
          'off',
          'Discord incoming webhook URL or `"outbox"` for bans and warnings (player, actor, reason, ban length); `"outbox"` writes notices to `multiplayer/moderation-outbox/` for the Tinfist relay. No `MEITOU_*` variable.',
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
          '`public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineWar`, `offlineUpkeep`, `noOfflineRent`, `realDayBilling`, `combatData`, `mutualWar`, `playerQuicksaves`, `noVoice`, `hideSpeedVoters`',
          'Strictly `true` or `false`; `"on"`/`"off"` is rejected.',
        ],
        [
          'Switches with on/off alias',
          '`adminPauseKey`, `slowshift` (also `"always"`), `adaptiveSendRate`, `noOfflineRaids`, `noOfflineBreakIns`, `localRaidSpawns`, `localPatrols`, `adaptivePatrolSpawns`, `freeOrphanedSlaves`, `npcDoorRepair`, `removeEmptyOutposts`, `navBackgroundRebuild`, `clanProgression`, `hubRestoration`, `adminHubTier`, `chatTitles`',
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
      text: 'Ports and limits are numbers; names, messages, paths, modes and passwords are strings. Use `true`/`false` for switches when in doubt. In particular, `pauseWhenEmpty` and `freezeOffline` accept only JSON booleans `true`/`false`, not `"on"`/`"off"`; `noOfflineRaids` is now an on/off option and defaults to `true`.',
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
        '**On/off options:** `slowshift`, `adaptiveSendRate`, `noOfflineRaids` and `noOfflineBreakIns` can be overridden from the command line with `--slowshift off`, `--no-offline-raids off` or `--no-offline-break-ins off` even when the JSON value is true (`slowshift` also accepts `always` for a fixed 15 Hz clock).',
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
      text: 'Other environment variables such as `KENSHI_PATH`, `MEITOU_DATA_DIR`, `MEITOU_NO_GPU` and `MEITOU_LOG_CAP_MB` configure paths, headless mode and log trimming rather than `meitou.server.json` secrets. `ticketWebhook` and `moderationWebhook` have no `MEITOU_*` environment variable: use the JSON keys (or the `--ticket-webhook` / `--moderation-webhook` flags, though command-line URLs appear in process lists; the log redacts their values).',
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
      text: 'The web dashboard needs `adminPort` plus `adminPassword` (or `MEITOU_ADMIN_PASSWORD`). Open `http://127.0.0.1:8080/` and sign in as `admin`: it has eight base tabs — Overview, Economy, Map, Chat, Players, Tickets, History and Server — plus a ninth **Hub** tab (`GET /api/hub`) when `clanProgression` and `hubRestoration` are enabled, with live statistics, player GDP, map and property filters, chat moderation, admin tickets, character history, save download/upload and a web console that runs the same commands as RCON. Players open private tickets with **Esc → Admin help** and admins browse them in game with **Esc → Tickets** or in the web Tickets tab. Successful F10 admin logins are remembered across reconnects and restarts (`multiplayer/player.key`); log out with **F10 → Tools → Log out of admin**, and note that changing or removing the admin password and restarting revokes all remembered logins. The **Blue admin name in chat** toggle defaults on and persists independently. Tickets, bans, mutes, warnings, rule acceptances, custom channels and Global opt-outs live in `multiplayer/server.sqlite3`; legacy `tickets.json`, `moderation.json` and `channels.json` are imported on first start. HTTP Basic sends credentials in clear text, so keep the loopback bind and use an SSH tunnel:',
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
      text: 'Useful RCON commands with `mcrcon`:',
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
        ['`mute <player|identity> [duration|0]`', 'Mute in text and proximity voice chat (minutes or `Nm`/`Nh`/`Nd`; `0` or omitted = permanent).'],
        ['`unstuck <player|identity> [character|--all] [--release]`', 'Move stuck characters to the nearest safe spot.'],
        ['`economy [--days <1-30>] [--json]`', 'Show economy statistics, wealth and trade volumes.'],
        ['`grantadmin <player|identity>` / `revokeadmin <player|identity>`', 'Grant or remove remembered admin access without the password (the host and asking admin are protected).'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Compact reference for the rest: **Server, economy and saves:** `help [command]`, `economy gdp [--days <1-30>] [--faction <name|id>] [--json]`, `saves [--json]`, `load [name]`, `import [name] [--reset-positions] [--no-buildings] [--no-research] [--no-dead-npcs] [--no-relations]`, `stop cancel`. **Moderation and chat:** `tell`/`whisper`, `channels`, `unban`, `bans`, `warn`, `warnings`, `unmute`. **Clans, characters and world tools:** `clans`, `givefaction`, `recoverowner`, `rebind`, `clan rename`, `clan add`, `clan kick`, `restartclan`, `coalitions`, `coalition`, `characters`, `npcs`, `heal`, `resuscitate`, `kill`, `ko`, `wake`, `give`, `recruit`, `spawn`, `money`, `research`, `cheat`, `relation`, `time`, `speed`, `weather-sim`, `damagemult`, `towns`, `buildings`, `property`, `reclaim`, `ruin`, `respawnvendor`, `build`, `dismantle`, `unbuild`.',
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns and offline protection in practice',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` adds towns to the start selection: `"Heft,Shark"` offers The Hub, Heft and Shark for the standard Wanderer start (names or TOWN record IDs; missing, ambiguous and duplicate placements are skipped). Omit the key to keep the scenario default. `noOfflineBreakIns` defaults to `true` and stops NPCs from bashing doors, gates and walls or picking locks to enter an offline faction’s base without blocking players, while `freezeOffline` suspends offline factions’ characters and pauses their construction, machines, farms and doors even with another player nearby (forced lock orders respect the freeze; frozen doors stay shut to outsiders, though tenants and characters inside may leave). `freezeOffline` is a plain JSON `true`/`false` switch, unlike `pauseWhenEmpty`, which only stops the world clock while nobody is connected while the server keeps listening. `noOfflineRaids` now defaults to `true` and recalls hostile raids against offline factions; `noOfflineWar` blocks war declarations and unprovoked attacks on offline human factions. Only clan leadership may list or unlist rentals, and the shared clan treasury stays intact while offline members remain. Property and outpost upkeep are charged at midnight only to factions with an online member unless `offlineUpkeep` is on; `noOfflineRent` skips house lease and inn rental charges while the tenant is offline, `rentGraceHours` defaults to 24 game hours, and `realDayBilling` switches all of these bills to real UTC days.',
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
      text: 'Primary source: the official MeitouClient wiki page “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), verified against `docs/dedicated-server.md`, `docs/launch-options.md`, `ServerConfigFile.cs` and `GameOptions.cs` in the `v0.61.0` tag.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер MeitouClient читает параметры из `meitou.server.json`. Ключи совпадают с опциями запуска в camelCase (флаг `--no-offline-break-ins` превращается в `noOfflineBreakIns`), а неизвестный ключ, неверный тип значения или невалидный JSON останавливают запуск с кодом 2. Положите файл в `MEITOU_DATA_DIR`, рабочую папку или рядом с исполняемым файлом. Гайд проверен на MeitouClient `v0.61.0` (протокол `166`); сервер и все клиенты должны работать на совпадающих версиях MeitouClient.',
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
          '`"udp"`, `"tcp"` или `"steam"`. `"steam"` использует Steam Datagram Relay и требует запущенного клиента Steam и Steam App ID Kenshi; headless-сервер без App ID пишет `Steam online: not used (...)` и не мешает UDP/TCP.',
        ],
        [
          '`public`',
          '`false`',
          'Публикует сервер в публичном списке серверов. Только для UDP.',
        ],
        [
          '`publicHost`',
          'пусто (IPv4 сервера)',
          'Необязательное DNS-имя без порта для публичного списка. DNS-only A-запись должна указывать на публичный IPv4 объявляющего сервера, иначе список откатывается на IP; браузеры показывают и ищут имя, а избранное сохраняют при смене IP.',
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
          'Лимит одновременно сидящих игроков: `0`–`500` на выделенных UDP/TCP-серверах и `0`–`200` в Steam и серверах из меню Host. Лишние ждут в очереди входа.',
        ],
        [
          '`joinRate`',
          '`2` на выделенном сервере',
          'Сколько игроков в секунду допускается из очереди, `0`–`50`; `0` отключает ограничение, а под нагрузкой темп падает до `0,5`/с. Хост и админы обходят очередь.',
        ],
        [
          '`maxQueue`',
          '`64` на выделенном сервере',
          'Размер очереди, `0`–`500`; `0` сразу отклоняет при заполнении. Отдельная ошибка `the login queue is full` значит, что заполнена только очередь; клиенты видят окно очереди с позицией и таймером повтора. Хост и админы обходят очередь и лимит игроков.',
        ],
        [
          '`pauseWhenEmpty`',
          '`false`',
          'Обычный JSON-булевой флаг `true`/`false` (не `on`/`off`): останавливает игровые часы, пока нет удалённых игроков, и возобновляет при входе; сервер продолжает слушать порт. Это не `freezeOffline`.',
        ],
        [
          '`releaseNormalSeconds`',
          '`30`',
          'Число (`1`–`3600`, `--release-normal-seconds`): секунды без паузы вне боя до отзыва непринудительного 1x-голоса за скорость. Действует только при `releaseNormalSpeed` равном `"on"` и требует `--listen` (без него ошибка аргументов).',
        ],
        [
          '`hideSpeedVoters`',
          '`false`',
          'Обычный JSON-булевой флаг (`--hide-speed-voters`), только Clans: лишь админы видят, кто за какую скорость голосует; остальные видят число голосов и свой голос. Требует `--listen`, иначе ошибка аргументов при запуске.',
        ],
        [
          '`motd`',
          '—',
          'Сообщение, которое видят игроки при входе.',
        ],
        [
          '`discordUrl`',
          'пусто (выкл.)',
          'Кнопка Discord-инвайта в окне MOTD (`--discord-url`, протокол `165`). Строго `https://discord.gg/...` или `https://discord.com/invite/...` (также хосты `discordapp.com` и `www.`), только HTTPS на стандартном порту, без логина/пароля, до 256 символов, непустой путь инвайта. Неверный URL останавливает запуск.',
        ],
        [
          '`kofiUrl`',
          'пусто (выкл.)',
          'Кнопка Ko-fi в окне MOTD (`--kofi-url`). Строго `https://ko-fi.com/...` (или `www.ko-fi.com`), только HTTPS на стандартном порту, без логина/пароля, до 256 символов, непустой путь страницы. Неверный URL останавливает запуск.',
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
          '`startStats`',
          'пусто (как в старте)',
          'Стартовый уровень характеристик новых персонажей игрока: `"15"` или диапазон вроде `"10-20"` (уровни 1–100). Раса, внешность, животные, рекруты и уже созданные персонажи не меняются.',
        ],
        [
          '`combatData`',
          '`false`',
          'Пишет анонимные CSV боевых событий игроков в `combat-data/` (бои, нокауты, смерти, взятые предметы).',
        ],
        [
          '`freezeOffline`',
          '`false`',
          'Обычный булевой флаг `true`/`false` (не `on`/`off`): приостанавливает персонажей оффлайн-фракций (таймеры нокаута идут), останавливает стройку, станки, рост ферм, урон дверям и энергопотребление, а замороженные двери не открываются чужим (арендаторы и люди внутри могут выйти). Принудительные приказы на замки учитывают заморозку.',
        ],
        [
          '`noOfflineRaids`',
          '`true` (вкл.)',
          'Блокирует враждебные рейды против оффлайн-фракций и отзывает активные; значение on/off (`true`/`false` или `"on"`/`"off"`). Поставьте `false`, чтобы разрешить атаки на оффлайн-фракции.',
        ],
        [
          '`noOfflineWar`',
          '`false`',
          'Запрещает объявления войны и неспровоцированные атаки на оффлайн-фракции игроков.',
        ],
        [
          '`noOfflineBreakIns`',
          '`true` (вкл.)',
          'Не даёт NPC взламывать оффлайн-базы; игроков не блокирует (`--no-offline-break-ins on|off`).',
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
          '`localPatrols`',
          '`true` (вкл.)',
          'Значение on/off (`true`/`false` или `"on"`/`"off"`, `--local-patrols on|off`), по умолчанию включено и в Clans, и в Co-op: дикие отряды предпочитают цели патрулирования в пределах двух секторов от спавна. Поставьте `false` для прежних правил (маршруты торговцев и рейды не меняются).',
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
          'Сколько персонажей каждый участник добавляет к лимиту фракции в Clans, `1`–`2048` (только Clans).',
        ],
        [
          '`coopFactionSize`',
          '`30`',
          'Общий лимит персонажей фракции в Co-op, `1`–`2048` (только Co-op).',
        ],
        [
          '`coopSquadSize`',
          '`20`',
          'Максимум участников одного отряда, `1`–`2048`; работает и в Clans, и в Co-op (имя ключа осталось от Co-op).',
        ],
        [
          '`coopMaxSquads`',
          '`10`',
          'Максимум отрядов, которые может создать фракция игроков, `1`–`2048`; работает и в Clans, и в Co-op.',
        ],
        [
          '`maxHousesPerTown`',
          '`1` (только Clans)',
          'Сколько домов фракция может иметь или арендовать в одном городе, `0`–`1000`; `0` = без лимита.',
        ],
        [
          '`bossAttackSlots`',
          '`1` в Clans, `0` в Co-op',
          'Максимум одновременных бойцов ближнего боя на NPC-босса, `0`–`5`; `0` — обычные слоты атаки игры и расы.',
        ],
        [
          '`townPropertyUpkeep`',
          '`2` в Clans, `0` в Co-op',
          'Ежедневное содержание недвижимости в городах NPC, `0`–`100`%; `0` отключает.',
        ],
        [
          '`outpostUpkeep`',
          '`"250,500,1000,2000"` в Clans, иначе `0`',
          'Четыре ежедневные цены в котах по уровням `0`–`3` (строка из четырёх неотрицательных целых) или `0`, чтобы отключить.',
        ],
        [
          '`offlineUpkeep`',
          '`false`',
          'Обычный булевой флаг: брать содержание недвижимости и аванпостов в полночь, даже если у фракции нет онлайн-участников.',
        ],
        [
          '`noOfflineRent`',
          '`false`',
          'Обычный булевой флаг: пропускать регулярную аренду домов и комнат, пока у арендатора нет онлайн-участников.',
        ],
        [
          '`rentGraceHours`',
          '`24`',
          'Сколько игровых часов просроченная аренда дома или комнаты повторяется до прекращения, `0`–`2400`; `0` завершает сразу.',
        ],
        [
          '`realDayBilling`',
          '`false`',
          'Обычный булевой флаг: списывать содержание недвижимости и аванпостов, аренду домов и комнат раз в реальные сутки UTC (24 ч), а не за игровой день.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Другие новые ключи правил сервера: `adaptivePatrolSpawns` (вкл. по умолчанию; `on`/`off`), `raidBudget` (по умолчанию `20`, `0` ставит новые рейды в очередь), `logoutNearEnemies` (`0`–`3600` игровых секунд, по умолчанию `0`), `vendorLeash` (`0`–`500` м, по умолчанию `30` в Clans / `0` в Co-op) и `vendorRespawn` (`0`–`2400` игровых часов; голый `true` означает `12`, по умолчанию `0`).',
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
          'Пароль входа; `MEITOU_SERVER_PASSWORD` его перекрывает.',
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
          '`ticketWebhook`',
          'выкл.',
          'Входящий Discord-вебхук (`https://discord.com/api/webhooks/...`) для закрытых уведомлений о тикетах: номер, имя игрока, очищенный текст, имя сервера, время и инструкция по ответу. Закрытие тикета в игре или веб-админке редактирует (PATCH) исходное сообщение в зелёный цвет с именем ответившего админа и текстом ответа (`?wait=true` добавляется автоматически, ID сообщений хранятся в `server.sqlite3`). Упоминания отключены. Переменной `MEITOU_*` нет; храните в JSON.',
        ],
        [
          '`moderationWebhook`',
          'выкл.',
          'Входящий Discord-вебхук или `"outbox"` для банов и предупреждений (игрок, автор, причина, срок бана); `"outbox"` пишет уведомления в `multiplayer/moderation-outbox/` для релея Tinfist. Переменной `MEITOU_*` нет.',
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
          '`public`, `pauseWhenEmpty`, `freezeOffline`, `noOfflineWar`, `offlineUpkeep`, `noOfflineRent`, `realDayBilling`, `combatData`, `mutualWar`, `playerQuicksaves`, `noVoice`, `hideSpeedVoters`',
          'Строго `true` или `false`; `"on"`/`"off"` отклоняется.',
        ],
        [
          'Переключатели с `on`/`off`',
          '`adminPauseKey`, `slowshift` (ещё `"always"`), `adaptiveSendRate`, `noOfflineRaids`, `noOfflineBreakIns`, `localRaidSpawns`, `localPatrols`, `adaptivePatrolSpawns`, `freeOrphanedSlaves`, `npcDoorRepair`, `removeEmptyOutposts`, `navBackgroundRebuild`, `clanProgression`, `hubRestoration`, `adminHubTier`, `chatTitles`',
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
      text: 'Порты и лимиты — числа; названия, сообщения, пути, режимы и пароли — строки. Если сомневаетесь, для переключателей используйте `true`/`false`. В частности, `pauseWhenEmpty` и `freezeOffline` принимают только JSON-булевы `true`/`false`, но не `"on"`/`"off"`; `noOfflineRaids` теперь on/off-опция и по умолчанию равна `true`.',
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
        '**Опции с `on`/`off`:** `slowshift`, `adaptiveSendRate`, `noOfflineRaids` и `noOfflineBreakIns` можно перекрыть из командной строки через `--slowshift off`, `--no-offline-raids off` или `--no-offline-break-ins off`, даже если в JSON стоит true (`slowshift` также принимает `always` для фиксированных 15 Гц).',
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
      text: 'Другие переменные окружения — `KENSHI_PATH`, `MEITOU_DATA_DIR`, `MEITOU_NO_GPU`, `MEITOU_LOG_CAP_MB` — настраивают пути, headless-режим и обрезку логов, а не секреты `meitou.server.json`. Для `ticketWebhook` и `moderationWebhook` переменных `MEITOU_*` нет: используйте ключи JSON (или флаги `--ticket-webhook` / `--moderation-webhook`, но URL в командной строке видны в списке процессов; в логе их значения скрываются).',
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
      text: 'Веб-админке нужны `adminPort` и `adminPassword` (или `MEITOU_ADMIN_PASSWORD`). Откройте `http://127.0.0.1:8080/` и войдите как `admin`: в ней восемь базовых вкладок — Overview, Economy, Map, Chat, Players, Tickets, History и Server — плюс девятая вкладка **Hub** (`GET /api/hub`) при включённых `clanProgression` и `hubRestoration`, с живой статистикой, Player GDP, картой и фильтрами имущества, модерацией чата, тикетами админов, историей персонажей, скачиванием и загрузкой сохранений и веб-консолью с теми же командами, что у RCON. Игроки открывают приватные тикеты через **Esc → Admin help**, а админы смотрят их в игре через **Esc → Tickets** или во вкладке Tickets веб-админки. Успешные входы админа по F10 запоминаются между переподключениями и перезапусками (`multiplayer/player.key`); выходите через **F10 → Tools → Log out of admin**, а смена или удаление пароля админа с перезапуском отзывает все запомненные входы. Переключатель **Blue admin name in chat** включён по умолчанию и сохраняется независимо. Тикеты, баны, муты, предупреждения, принятие правил, кастомные каналы и отписки от Global лежат в `multiplayer/server.sqlite3`; старые `tickets.json`, `moderation.json` и `channels.json` импортируются при первом запуске. HTTP Basic передаёт пароль открытым текстом, поэтому оставьте привязку к loopback и используйте SSH-туннель:',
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
      text: 'Полезные RCON-команды с примером `mcrcon`:',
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
        ['`mute <player|identity> [duration|0]`', 'Мут в текстовом и голосовом чате рядом (минуты или `Nm`/`Nh`/`Nd`; `0` или пусто = навсегда).'],
        ['`unstuck <player|identity> [character|--all] [--release]`', 'Переместить застрявших персонажей в ближайшее безопасное место.'],
        ['`economy [--days <1-30>] [--json]`', 'Показать экономику, распределение богатства и объёмы торговли.'],
        ['`grantadmin <player|identity>` / `revokeadmin <player|identity>`', 'Выдать или отобрать запомненный доступ админа без пароля (хост и сам админ защищены).'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Кратко об остальных: **сервер, экономика и сохранения:** `help [command]`, `economy gdp [--days <1-30>] [--faction <name|id>] [--json]`, `saves [--json]`, `load [name]`, `import [name] [--reset-positions] [--no-buildings] [--no-research] [--no-dead-npcs] [--no-relations]`, `stop cancel`. **Модерация и чат:** `tell`/`whisper`, `channels`, `unban`, `bans`, `warn`, `warnings`, `unmute`. **Кланы, персонажи и инструменты мира:** `clans`, `givefaction`, `recoverowner`, `rebind`, `clan rename`, `clan add`, `clan kick`, `restartclan`, `coalitions`, `coalition`, `characters`, `npcs`, `heal`, `resuscitate`, `kill`, `ko`, `wake`, `give`, `recruit`, `spawn`, `money`, `research`, `cheat`, `relation`, `time`, `speed`, `weather-sim`, `damagemult`, `towns`, `buildings`, `property`, `reclaim`, `ruin`, `respawnvendor`, `build`, `dismantle`, `unbuild`.',
    },
    {
      type: 'heading',
      id: 'offline',
      text: 'spawnTowns и оффлайн-защита на практике',
    },
    {
      type: 'paragraph',
      text: '`spawnTowns` добавляет города к выбору при старте: `"Heft,Shark"` предлагает The Hub, Heft и Shark для стандартного старта Wanderer (названия или ID записей TOWN; отсутствующие, неоднозначные и дублирующиеся позиции пропускаются). Опустите ключ, чтобы оставить список сценария. `noOfflineBreakIns` по умолчанию включён и не даёт NPC ломать двери, ворота и стены или взламывать замки оффлайн-баз, но не блокирует игроков; `freezeOffline` приостанавливает персонажей оффлайн-фракций и останавливает стройку, станки, фермы и двери даже при других игроках рядом (принудительные приказы на замки учитывают заморозку; замороженные двери закрыты для чужих, но арендаторы и люди внутри могут выйти). `freezeOffline` — обычный JSON-флаг `true`/`false`, в отличие от `pauseWhenEmpty`, который лишь останавливает игровые часы без игроков, пока сервер продолжает слушать. `noOfflineRaids` теперь по умолчанию `true` и отзывает враждебные рейды против оффлайн-фракций; `noOfflineWar` запрещает объявления войны и неспровоцированные атаки на оффлайн-фракции игроков. Выставлять и снимать аренду может только руководство клана, а общая казна клана сохраняется, пока остаются оффлайн-участники. Содержание недвижимости и аванпостов списывается в полночь только с фракций с онлайн-участником, если не включён `offlineUpkeep`; `noOfflineRent` пропускает аренду дома и комнаты, пока арендатор оффлайн, `rentGraceHours` по умолчанию равен 24 игровым часам, а `realDayBilling` переводит все эти счета на реальные сутки UTC.',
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
      text: 'Первоисточник: официальная страница вики MeitouClient “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), сверенная с `docs/dedicated-server.md`, `docs/launch-options.md`, `ServerConfigFile.cs` и `GameOptions.cs` в теге `v0.61.0`.',
    },
  ],
};

export default content;
