import type { GuideContent } from '../guides';

const iniCode = [
  '[/Script/Pal.PalGameWorldSettings]',
  'OptionSettings=(AdminPassword="CHANGE_ME_LONG_ADMIN_PASSWORD",ServerName="SrvCraft Palworld",ServerPlayerMaxNum=16,PublicPort=8211,RESTAPIEnabled=True,RESTAPIPort=8212,RCONEnabled=False)',
].join('\n');

const lineCheckCode = [
  "grep -c '^OptionSettings=' ~/palworld-server/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini",
  '# must print 1 — if it prints 0, the line is wrapped or malformed',
].join('\n');

const firewallCode = [
  'sudo ufw allow OpenSSH',
  'sudo ufw deny 8212/tcp',
  'sudo ufw deny 25575/tcp # legacy RCON, deprecated in 1.1',
  '# Or allow only your admin IP instead of denying everything:',
  '# sudo ufw allow from 203.0.113.10 to any port 8212 proto tcp comment "Palworld REST API admin IP"',
  '# sudo ufw allow from 203.0.113.10 to any port 25575 proto tcp comment "Palworld legacy RCON admin IP"',
  'sudo ufw status numbered',
].join('\n');

const tunnelCode = [
  '# From your admin workstation: forward the REST API (and legacy RCON port if enabled)',
  'ssh -N -L 8212:127.0.0.1:8212 -L 25575:127.0.0.1:25575 palworld@SERVER_IP',
  '',
  '# Keep the tunnel open, then use localhost on your workstation',
].join('\n');

const dockerPortsCode = [
  'services:',
  '  palworld:',
  '    ports:',
  '      - "8211:8211/udp"',
  '      # Only for the community servers tab (COMMUNITY: "true"):',
  '      # - "27015:27015/udp"',
  '      - "127.0.0.1:8212:8212/tcp"',
  '      # legacy RCON, deprecated in 1.1 — remove unless an old tool needs it',
  '      # - "127.0.0.1:25575:25575/tcp"',
].join('\n');

const rconCode = [
  '# Legacy only: RCON is deprecated in Palworld 1.1 and scheduled to stop functioning.',
  'export RCON_PASSWORD="CHANGE_ME_LONG_ADMIN_PASSWORD"',
  '',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "ShowPlayers"',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "Save"',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "Broadcast Server restart in 10 minutes"',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "Shutdown 30 Server restarting in 30 seconds"',
].join('\n');

const apiCode = [
  'export PAL_ADMIN_PASSWORD="CHANGE_ME_LONG_ADMIN_PASSWORD"',
  'API="http://127.0.0.1:8212/v1/api"',
  '',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" "$API/info"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" "$API/players"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" "$API/settings"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" "$API/metrics"',
  '# /game-data requires the -enable-gamedata-api launch argument:',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" "$API/game-data"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -X POST "$API/save"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -H "Content-Type: application/json" \\',
  '  -X POST -d \'{"message":"Server restart in 10 minutes"}\' "$API/announce"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -H "Content-Type: application/json" \\',
  '  -X POST -d \'{"waittime":60,"message":"Scheduled maintenance restart"}\' "$API/shutdown"',
  '# Force stop immediately (no countdown, no request body; prefer /shutdown while players are online):',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -X POST "$API/stop"',
].join('\n');

const restartScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  '# /etc/palworld-admin.env should contain PAL_ADMIN_PASSWORD and be chmod 600 root:root',
  'set -a',
  '. /etc/palworld-admin.env',
  'set +a',
  '',
  'API="http://127.0.0.1:8212/v1/api"',
  'AUTH="admin:${PAL_ADMIN_PASSWORD:?set PAL_ADMIN_PASSWORD}"',
  '',
  'curl -fsS -u "$AUTH" -H "Content-Type: application/json" -X POST \\',
  '  -d \'{"message":"Scheduled restart in 60 seconds — find a safe spot"}\' "$API/announce" >/dev/null',
  'curl -fsS -u "$AUTH" -X POST "$API/save" >/dev/null',
  'curl -fsS -u "$AUTH" -H "Content-Type: application/json" -X POST \\',
  '  -d \'{"waittime":60,"message":"Server restarting for scheduled maintenance"}\' "$API/shutdown" >/dev/null',
  '',
  '# systemd Restart=always (or Docker restart: unless-stopped) starts the server again after exit.',
].join('\n');

const serverdExcerptCode = [
  '[Service]',
  'Restart=always',
  'RestartSec=15',
].join('\n');

const cronCode = [
  '# Run daily at 05:00 server time',
  '0 5 * * * /opt/palworld/restart-palworld.sh >> /var/log/palworld-restart.log 2>&1',
].join('\n');

const ramCheckCode = [
  "ps -eo pid,rss,etime,cmd | grep -E '[P]alServer' | awk '{printf \"pid=%s rss=%d MB uptime=%s\\n\", $1, $2/1024, $3}'",
  'free -h',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Once Palworld is running (current game release v1.1.1; official server docs describe 1.1), daily administration happens through the HTTP REST API — the primary interface for scripts, dashboards and admin actions. The older RCON console is officially deprecated in 1.1: Pocketpair’s docs say RCON is scheduled to stop functioning in an upcoming update, so enable it only for legacy tools. Both interfaces use the server’s admin password and listen on TCP ports that should never be exposed to the public internet. This guide enables the REST API safely, covers the core REST endpoints (plus legacy RCON commands) and builds a graceful restart routine for Palworld’s long-uptime memory creep.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'RCON is deprecated in Palworld 1.1',
      text: 'Official 1.1 docs mark RCON as **Deprecated** and state it is scheduled to stop functioning in an upcoming update. Use the REST API (`RESTAPIEnabled=True`, `RESTAPIPort=8212`) instead and keep `RCONEnabled=False` unless an old tool has no REST support.',
    },
    {
      type: 'heading',
      id: 'enable-admin-interfaces',
      text: '1. Enable RESTAPIEnabled (and legacy RCONEnabled) in PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'Stop the server, open `Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` inside the server directory and add the REST API keys to the existing `OptionSettings=(...)` line. For the thijsvanloef Docker image, set `REST_API_ENABLED: "true"`, `REST_API_PORT: "8212"` and `ADMIN_PASSWORD` in the Compose environment block instead, because the image regenerates `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` from environment variables on every start (manual INI mode requires `DISABLE_GENERATE_SETTINGS: "true"`). For the official Pocketpair image, edit `./Saved/Config/LinuxServer/PalWorldSettings.ini` and make sure `helper.sh` is mounted as required by its sample Compose file. The REST API listens on TCP `8212` (`RESTAPIPort`) by default; legacy RCON uses TCP `25575`. Keep `OptionSettings` on one physical line and choose a long random `AdminPassword` that is not reused anywhere else.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini (compact example)',
      lang: 'ini',
      code: iniCode,
    },
    {
      type: 'code',
      filename: 'check-single-line.sh',
      lang: 'bash',
      code: lineCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Changing admin ports requires a restart',
      text: 'Both interfaces read their settings at startup. Restart the server after editing the INI, and verify the line count before starting so a wrapped `OptionSettings` line does not silently disable your changes. If you run thijsvanloef/palworld-server-docker, remember that the image regenerates `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` from Docker env vars at each start — configure admin access with `REST_API_ENABLED`, `REST_API_PORT` and `ADMIN_PASSWORD`, or add `DISABLE_GENERATE_SETTINGS: "true"` to edit the INI by hand (env vars then do not apply). With the official `ghcr.io/pocketpairjp/palserver` image, mount `helper.sh` at `/pal/helper.sh` as in its sample Compose file and edit `./Saved/Config/LinuxServer/PalWorldSettings.ini`.',
    },
    {
      type: 'heading',
      id: 'network-isolation',
      text: '2. Keep RESTAPIPort (and legacy RCONPort) behind firewall or SSH tunnel',
    },
    {
      type: 'paragraph',
      text: 'The REST API can save, shut down, announce, kick and ban; legacy RCON can do most of the same. Treat both as full admin access. On a native install leave TCP `8212` (and `25575` if legacy RCON is enabled) closed in ufw for the world and reach them through an SSH tunnel, or at minimum allow only your fixed admin IP. Never write a broad `ufw allow 8212/tcp` or `ufw allow 25575/tcp` rule.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld-admin.sh',
      lang: 'bash',
      code: firewallCode,
    },
    {
      type: 'paragraph',
      text: 'An SSH tunnel is the safest remote workflow: the admin ports stay closed publicly, and tools on your own computer connect to `127.0.0.1` while SSH forwards traffic to the server’s loopback interface.',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: tunnelCode,
    },
    {
      type: 'paragraph',
      text: 'For Docker, never publish admin ports as `8212:8212` or `25575:25575` on `0.0.0.0`. Bind them to host loopback only if you need local scripts, or keep them unpublished and run admin commands from inside the container network. Then use the SSH tunnel or firewall rules above for remote access.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml (ports excerpt)',
      lang: 'yaml',
      code: dockerPortsCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Same password as the admin account',
      text: 'The REST API uses Basic Auth with username `admin` and your `AdminPassword`; legacy RCON uses the same `AdminPassword`. A leaked password gives full control of the server. Rotate it if it ever appears in a log, screenshot or Discord message.',
    },
    {
      type: 'heading',
      id: 'rcon-commands',
      text: '3. Legacy RCON commands (deprecated — prefer REST API)',
    },
    {
      type: 'paragraph',
      text: 'RCON is deprecated in 1.1, but if you still have a legacy tool that requires it, any Source RCON client works; `rcon-cli` from the gorcon project is a small cross-platform option. Keep the password in an environment variable or local secret store instead of your shell history, connect to `127.0.0.1` through the SSH tunnel, and plan migration to the REST API endpoints in section 4 because RCON is scheduled to stop functioning.',
    },
    {
      type: 'code',
      filename: 'palworld-rcon.sh',
      lang: 'bash',
      code: rconCode,
    },
    {
      type: 'list',
      items: [
        '`ShowPlayers`: lists connected players with their player UID, Steam ID and name. Use the UID for kick/ban commands.',
        '`Save`: forces a world save immediately. Run it before maintenance, risky settings changes or manual backups.',
        '`Broadcast <message>`: sends a chat announcement to every online player. Quoted text with spaces works as one argument.',
        '`Shutdown <seconds> <message>`: announces a countdown and shuts the server down after the delay. This is the clean way to stop for maintenance.',
        '`Info`: prints server name, version and current player count. Useful for a quick health check from scripts.',
        '`DoExit`: exits immediately without a countdown. Avoid it while players are online because recent unsaved progress may be lost.',
      ],
    },
    {
      type: 'heading',
      id: 'rest-api',
      text: '4. Palworld REST API with curl',
    },
    {
      type: 'paragraph',
      text: 'The official REST API runs on HTTP port `8212` by default and uses Basic Authentication with username `admin` and your `AdminPassword`. It is the recommended admin interface because responses are structured JSON. The examples below assume you are on the server host or forwarding `8212` through the SSH tunnel; use `-k` only if you deliberately configured HTTPS with a self-signed certificate. In the 1.1 docs, `POST /v1/api/save` and `POST /v1/api/stop` require no request body, `GET /v1/api/settings` returns the current server settings, `POST /v1/api/stop` force-stops the server and `GET /v1/api/game-data` returns a world actor snapshot (enable it with the `-enable-gamedata-api` launch argument).',
    },
    {
      type: 'code',
      filename: 'palworld-rest-api.sh',
      lang: 'bash',
      code: apiCode,
    },
    {
      type: 'list',
      items: [
        '`GET /v1/api/info`: server name, description, version and player counts.',
        '`GET /v1/api/players`: connected player list with names and IDs.',
        '`GET /v1/api/settings`: current server settings as JSON.',
        '`GET /v1/api/metrics`: server FPS, player counts, uptime and base camp count.',
        '`GET /v1/api/game-data`: world actor snapshot (requires `-enable-gamedata-api`).',
        '`POST /v1/api/announce`: announces a chat message using a JSON body with a `message` field.',
        '`POST /v1/api/save`: saves the world; no request body is required.',
        '`POST /v1/api/shutdown`: shuts down after `waittime` seconds and shows `message` to players.',
        '`POST /v1/api/stop`: force-stops the server immediately without a countdown or request body — avoid while players are online.',
        'Additional documented endpoints cover kicking, banning and unbanning players; check the official REST API reference before scripting them.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Test locally before opening a tunnel',
      text: 'Run one `curl` against `127.0.0.1:8212` on the server first. If it fails, check that `RESTAPIEnabled=True` is inside the single `OptionSettings` line, the server was restarted, and the port matches `RESTAPIPort`. Use `/v1/api/announce` — not `/v1/api/broadcast` — for chat messages.',
    },
    {
      type: 'heading',
      id: 'automated-restarts',
      text: '5. Automated restart script to prevent RAM creep',
    },
    {
      type: 'paragraph',
      text: 'Palworld servers commonly show gradual RSS growth over long uptimes as bases, Pals and explored regions accumulate. A scheduled graceful restart during a low-population window resets memory without losing progress. Store the admin password in a root-only environment file, announce a warning with `POST /v1/api/announce`, save with `POST /v1/api/save`, then ask the server to shut down after a countdown with `POST /v1/api/shutdown`. With systemd `Restart=always` or Docker `restart: unless-stopped`, the service comes back automatically.',
    },
    {
      type: 'code',
      filename: '/opt/palworld/restart-palworld.sh',
      lang: 'bash',
      code: restartScriptCode,
    },
    {
      type: 'code',
      filename: 'systemd unit excerpt',
      lang: 'ini',
      code: serverdExcerptCode,
    },
    {
      type: 'code',
      filename: 'crontab (root)',
      lang: 'bash',
      code: cronCode,
    },
    {
      type: 'paragraph',
      text: 'Create `/etc/palworld-admin.env` with `PAL_ADMIN_PASSWORD=...` and `chmod 600` it before scheduling the script. Monitor memory between restarts with `ps` and `free` so you notice an abnormal leak before the OOM killer does. If the server is idle and you want to skip a restart, add a check against `GET /v1/api/info` and exit early when the player count is zero.',
    },
    {
      type: 'code',
      filename: 'check-palworld-ram.sh',
      lang: 'bash',
      code: ramCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Never use kill -9 or docker kill for routine restarts',
      text: 'A hard kill can interrupt a world save and corrupt the save. Always announce, save and use `/v1/api/shutdown` (or legacy RCON `Shutdown`) first. Give the process enough time to exit and let systemd or Docker bring it back cleanly.',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'toolCard',
      toolSlug: 'rcon-rest-builder',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '6. Administration checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Add `RESTAPIEnabled=True` and `RESTAPIPort=8212` to the single-line `OptionSettings` and restart. Keep legacy `RCONEnabled=False` — RCON is deprecated in 1.1.',
        'Keep TCP `8212` (and legacy `25575` if enabled) closed to the internet or restricted to your admin IP/SSH tunnel.',
        'Use REST endpoints for daily admin work: `/v1/api/players`, `/v1/api/settings`, `/v1/api/save`, `/v1/api/announce` and `/v1/api/shutdown`.',
        'Test `/v1/api/info`, `/v1/api/players` and `/v1/api/save` with curl and Basic Auth `admin:<AdminPassword>`.',
        'Schedule a graceful restart during low population and monitor RSS so memory creep is caught early.',
        'Back up `Pal/Saved/SaveGames` and `Pal/Saved/Config` before major updates or settings changes.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'После запуска Palworld (актуальный релиз игры v1.1.1; официальная документация сервера описывает версию 1.1) повседневное администрирование идёт через HTTP REST API — основной интерфейс для скриптов, панелей и админ-действий. Старая консоль RCON официально помечена как deprecated в 1.1: документация Pocketpair сообщает, что RCON перестанет работать в одном из будущих обновлений, поэтому включайте её только для устаревших инструментов. Оба интерфейса используют пароль администратора сервера и слушают TCP-порты, которые нельзя открывать всему интернету. В этом руководстве безопасно включим REST API, разберём основные REST-эндпоинты (и legacy-команды RCON) и соберём корректный скрипт перезапуска против постепенного роста памяти Palworld.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'RCON устарел в Palworld 1.1',
      text: 'Официальная документация 1.1 помечает RCON как **Deprecated** и сообщает, что он перестанет работать в одном из будущих обновлений. Используйте REST API (`RESTAPIEnabled=True`, `RESTAPIPort=8212`) и оставляйте `RCONEnabled=False`, если только старый инструмент не умеет работать с REST.',
    },
    {
      type: 'heading',
      id: 'enable-admin-interfaces',
      text: '1. Включаем RESTAPIEnabled (и legacy RCONEnabled) в PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'Остановите сервер, откройте `Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` в каталоге сервера и добавьте ключи REST API в существующую строку `OptionSettings=(...)`. Для Docker-образа thijsvanloef задайте `REST_API_ENABLED: "true"`, `REST_API_PORT: "8212"` и `ADMIN_PASSWORD` в блоке `environment` в Compose: образ заново собирает `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` из переменных окружения при каждом старте (ручной режим INI требует `DISABLE_GENERATE_SETTINGS: "true"`). Для официального образа Pocketpair редактируйте `./Saved/Config/LinuxServer/PalWorldSettings.ini` и убедитесь, что `helper.sh` смонтирован, как требует пример Compose. REST API по умолчанию слушает TCP `8212` (`RESTAPIPort`); устаревший RCON использует TCP `25575`. Держите `OptionSettings` на одной физической строке и выберите длинный случайный `AdminPassword`, который нигде больше не используется.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini (компактный пример)',
      lang: 'ini',
      code: iniCode,
    },
    {
      type: 'code',
      filename: 'check-single-line.sh',
      lang: 'bash',
      code: lineCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Смена админ-портов требует перезапуска',
      text: 'Оба интерфейса читают настройки при старте. Перезапустите сервер после правки INI и проверьте число строк до запуска, чтобы перенесённая строка `OptionSettings` не отключила изменения молча. В thijsvanloef/palworld-server-docker образ заново собирает `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` из env-переменных Docker при каждом старте — настраивайте админ-доступ через `REST_API_ENABLED`, `REST_API_PORT` и `ADMIN_PASSWORD` либо добавьте `DISABLE_GENERATE_SETTINGS: "true"`, чтобы править INI вручную (тогда env-переменные не применяются). В официальном образе `ghcr.io/pocketpairjp/palserver` смонтируйте `helper.sh` в `/pal/helper.sh`, как в примере Compose, и редактируйте `./Saved/Config/LinuxServer/PalWorldSettings.ini`.',
    },
    {
      type: 'heading',
      id: 'network-isolation',
      text: '2. Прячем RESTAPIPort (и legacy RCONPort) за файрвол или SSH-туннель',
    },
    {
      type: 'paragraph',
      text: 'REST API умеет сохранять, выключать сервер, объявлять сообщения, кикать и банить; устаревший RCON умеет почти то же самое. Относитесь к обоим как к полному админскому доступу. При нативной установке держите TCP `8212` (и `25575`, если включён legacy RCON) закрытыми в ufw для интернета и подключайтесь через SSH-туннель, либо как минимум разрешите только свой постоянный админский IP. Никогда не пишите широкие правила `ufw allow 8212/tcp` или `ufw allow 25575/tcp`.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld-admin.sh',
      lang: 'bash',
      code: firewallCode,
    },
    {
      type: 'paragraph',
      text: 'SSH-туннель — самый безопасный удалённый вариант: админ-порты остаются закрытыми снаружи, а инструменты на вашем компьютере подключаются к `127.0.0.1`, пока SSH пересылает трафик на loopback сервера.',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: tunnelCode,
    },
    {
      type: 'paragraph',
      text: 'Для Docker никогда не публикуйте админ-порты как `8212:8212` или `25575:25575` на `0.0.0.0`. Привязывайте их только к loopback хоста, если нужны локальные скрипты, либо вообще не публикуйте и запускайте админ-команды из сети контейнера. Для удалённого доступа используйте SSH-туннель или правила файрвола выше.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml (фрагмент ports)',
      lang: 'yaml',
      code: dockerPortsCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Тот же пароль, что у админ-аккаунта',
      text: 'REST API использует Basic Auth с логином `admin` и вашим `AdminPassword`; устаревший RCON использует тот же `AdminPassword`. Утечка пароля даёт полный контроль над сервером. Меняйте его, если он когда-либо попал в лог, скриншот или сообщение Discord.',
    },
    {
      type: 'heading',
      id: 'rcon-commands',
      text: '3. Устаревшие команды RCON (deprecated — используйте REST API)',
    },
    {
      type: 'paragraph',
      text: 'RCON устарел в 1.1, но если у вас всё ещё есть старый инструмент, требующий его, подойдёт любой Source RCON-клиент; `rcon-cli` из проекта gorcon — небольшой кроссплатформенный вариант. Храните пароль в переменной окружения или локальном секрете, а не в истории команд, подключайтесь к `127.0.0.1` через SSH-туннель и планируйте миграцию на эндпоинты REST API из раздела 4, потому что RCON запланирован к отключению.',
    },
    {
      type: 'code',
      filename: 'palworld-rcon.sh',
      lang: 'bash',
      code: rconCode,
    },
    {
      type: 'list',
      items: [
        '`ShowPlayers`: показывает подключённых игроков с UID, Steam ID и именем. UID нужен для kick/ban.',
        '`Save`: немедленно сохраняет мир. Выполняйте перед обслуживанием, рискованными изменениями настроек или ручным бэкапом.',
        '`Broadcast <message>`: отправляет чат-объявление всем игрокам онлайн. Текст с пробелами передаётся одной строкой в кавычках.',
        '`Shutdown <seconds> <message>`: объявляет обратный отсчёт и выключает сервер через указанную задержку. Это корректный способ остановки на обслуживание.',
        '`Info`: выводит имя сервера, версию и текущее число игроков. Удобно для быстрой проверки из скриптов.',
        '`DoExit`: выходит немедленно без обратного отсчёта. Избегайте при игроках онлайн, иначе свежий прогресс может не сохраниться.',
      ],
    },
    {
      type: 'heading',
      id: 'rest-api',
      text: '4. REST API Palworld через curl',
    },
    {
      type: 'paragraph',
      text: 'Официальный REST API по умолчанию работает на HTTP-порту `8212` и использует Basic Authentication с логином `admin` и вашим `AdminPassword`. Это рекомендуемый интерфейс администрирования, потому что он возвращает структурированный JSON. Примеры ниже предполагают запуск на хосте сервера или проброс `8212` через SSH-туннель; используйте `-k` только если намеренно настроили HTTPS с самоподписанным сертификатом. В документации 1.1 `POST /v1/api/save` и `POST /v1/api/stop` не требуют тела запроса, `GET /v1/api/settings` возвращает текущие настройки сервера, `POST /v1/api/stop` принудительно останавливает сервер, а `GET /v1/api/game-data` отдаёт снимок акторов мира (включается аргументом запуска `-enable-gamedata-api`).',
    },
    {
      type: 'code',
      filename: 'palworld-rest-api.sh',
      lang: 'bash',
      code: apiCode,
    },
    {
      type: 'list',
      items: [
        '`GET /v1/api/info`: имя сервера, описание, версия и число игроков.',
        '`GET /v1/api/players`: список подключённых игроков с именами и ID.',
        '`GET /v1/api/settings`: текущие настройки сервера в JSON.',
        '`GET /v1/api/metrics`: FPS сервера, число игроков, аптайм и число баз.',
        '`GET /v1/api/game-data`: снимок акторов мира (нужен `-enable-gamedata-api`).',
        '`POST /v1/api/announce`: объявляет сообщение в чате; тело JSON с полем `message`.',
        '`POST /v1/api/save`: сохраняет мир; тело запроса не требуется.',
        '`POST /v1/api/shutdown`: выключает сервер через `waittime` секунд и показывает игрокам `message`.',
        '`POST /v1/api/stop`: принудительно останавливает сервер сразу без отсчёта и без тела запроса — избегайте при игроках онлайн.',
        'Другие документированные методы позволяют кикать, банить и разбанивать игроков; сверяйтесь с официальной справкой REST API перед автоматизацией.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Проверьте локально до открытия туннеля',
      text: 'Сначала выполните один `curl` на `127.0.0.1:8212` прямо на сервере. Если не работает, проверьте, что `RESTAPIEnabled=True` находится внутри единственной строки `OptionSettings`, сервер перезапущен, а порт совпадает с `RESTAPIPort`. Для сообщений используйте `/v1/api/announce`, а не `/v1/api/broadcast`.',
    },
    {
      type: 'heading',
      id: 'automated-restarts',
      text: '5. Скрипт авторестарта против роста памяти',
    },
    {
      type: 'paragraph',
      text: 'Серверы Palworld часто показывают постепенный рост RSS при долгом аптайме по мере накопления баз, палов и исследованных регионов. Плановый корректный перезапуск в часы низкого онлайна сбрасывает память без потери прогресса. Храните пароль администратора в env-файле, доступном только root, отправьте предупреждение через `POST /v1/api/announce`, сохраните мир через `POST /v1/api/save` и попросите сервер выключиться после обратного отсчёта через `POST /v1/api/shutdown`. С systemd `Restart=always` или Docker `restart: unless-stopped` сервис поднимется автоматически.',
    },
    {
      type: 'code',
      filename: '/opt/palworld/restart-palworld.sh',
      lang: 'bash',
      code: restartScriptCode,
    },
    {
      type: 'code',
      filename: 'фрагмент systemd-юнита',
      lang: 'ini',
      code: serverdExcerptCode,
    },
    {
      type: 'code',
      filename: 'crontab (root)',
      lang: 'bash',
      code: cronCode,
    },
    {
      type: 'paragraph',
      text: 'Создайте `/etc/palworld-admin.env` с `PAL_ADMIN_PASSWORD=...` и выставьте `chmod 600` перед планированием скрипта. Следите за памятью между перезапусками через `ps` и `free`, чтобы заметить аномальную утечку раньше OOM-killer. Если сервер пуст и перезапуск не нужен, добавьте проверку `GET /v1/api/info` и завершайте скрипт без действий при нулевом числе игроков.',
    },
    {
      type: 'code',
      filename: 'check-palworld-ram.sh',
      lang: 'bash',
      code: ramCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Никогда не используйте kill -9 или docker kill для плановых перезапусков',
      text: 'Жёсткое убийство процесса может прервать сохранение мира и повредить сохранение. Всегда сначала объявляйте, сохраняйте и используйте `/v1/api/shutdown` (или legacy RCON `Shutdown`). Дайте процессу достаточно времени на выход и позвольте systemd или Docker поднять его корректно.',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'toolCard',
      toolSlug: 'rcon-rest-builder',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '6. Чек-лист администрирования',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Добавьте `RESTAPIEnabled=True` и `RESTAPIPort=8212` в однострочный `OptionSettings` и перезапустите сервер. Оставляйте `RCONEnabled=False` — RCON устарел в 1.1.',
        'Держите TCP `8212` (и legacy `25575`, если включён) закрытыми для интернета или ограничьте админским IP/SSH-туннелем.',
        'Используйте REST-эндпоинты для повседневного администрирования: `/v1/api/players`, `/v1/api/settings`, `/v1/api/save`, `/v1/api/announce` и `/v1/api/shutdown`.',
        'Проверьте `/v1/api/info`, `/v1/api/players` и `/v1/api/save` через curl с Basic Auth `admin:<AdminPassword>`.',
        'Запланируйте корректный перезапуск в часы низкого онлайна и следите за RSS, чтобы вовремя замечать рост памяти.',
        'Делайте бэкап `Pal/Saved/SaveGames` и `Pal/Saved/Config` перед крупными обновлениями или сменой настроек.',
      ],
    },
  ],
};

export default content;
