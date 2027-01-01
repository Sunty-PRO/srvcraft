import type { GuideContent } from '../guides';

const pluginManifestCode = [
  '{',
  '  "id": "myserverplugin",',
  '  "apiVersion": 11,',
  '  "assemblies": ["MyServerPlugin.dll"],',
  '  "entry": "MyServerPlugin.Plugin",',
  '  "serverOnly": true',
  '}',
].join('\n');

const backupScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'ENV_FILE="${ENV_FILE:-/etc/kenshi-backup.env}"',
  'if [ -f "$ENV_FILE" ]; then',
  '  set -a',
  '  . "$ENV_FILE"',
  '  set +a',
  'fi',
  '',
  'COMPOSE_FILE="${COMPOSE_FILE:-/opt/kenshi/docker-compose.yml}"',
  'DATA_DIR="${DATA_DIR:-/opt/kenshi/data}"',
  'BACKUP_DIR="${BACKUP_DIR:-/backups/kenshi}"',
  'RCON_HOST="${RCON_HOST:-127.0.0.1}"',
  'RCON_PORT="${RCON_PORT:-27020}"',
  'STOP_TIMEOUT="${STOP_TIMEOUT:-90}"',
  'SAVE_WAIT="${SAVE_WAIT:-3}"',
  ': "${RCON_PASSWORD:?Set RCON_PASSWORD in the environment or /etc/kenshi-backup.env}"',
  'STAMP="$(date -u +%Y%m%d-%H%M%S)"',
  '',
  'mkdir -p "$BACKUP_DIR"',
  '',
  'rcon() {',
  '  mcrcon -H "$RCON_HOST" -P "$RCON_PORT" -p "$RCON_PASSWORD" "$1"',
  '}',
  '',
  'CID="$(docker compose -f "$COMPOSE_FILE" ps -q)"',
  'RESTART_POLICY=""',
  '',
  'restore_server() {',
  '  if [ -n "$CID" ]; then',
  '    docker update --restart="$RESTART_POLICY" "$CID" >/dev/null 2>&1 || true',
  '    if [ "$(docker inspect -f \'{{.State.Running}}\' "$CID" 2>/dev/null || true)" != "true" ]; then',
  '      docker compose -f "$COMPOSE_FILE" up -d >/dev/null 2>&1 || true',
  '    fi',
  '  fi',
  '}',
  '',
  'if [ -n "$CID" ]; then',
  '  RESTART_POLICY="$(docker inspect -f \'{{.HostConfig.RestartPolicy.Name}}\' "$CID" 2>/dev/null || true)"',
  '  [ -n "$RESTART_POLICY" ] || RESTART_POLICY="unless-stopped"',
  '  # Disable auto-restart while we stop and archive the container.',
  '  docker update --restart=no "$CID" >/dev/null',
  '  trap restore_server EXIT',
  '',
  '  echo "Saving the world through RCON..."',
  '  rcon "save"',
  '  sleep "$SAVE_WAIT"',
  '',
  '  echo "Stopping the server gracefully through RCON..."',
  '  rcon "stop" || true',
  '',
  '  deadline=$(( $(date +%s) + STOP_TIMEOUT ))',
  '  while [ "$(docker inspect -f \'{{.State.Running}}\' "$CID" 2>/dev/null || true)" = "true" ]; do',
  '    if [ "$(date +%s)" -ge "$deadline" ]; then',
  '      echo "Container did not stop in time; running docker compose stop."',
  '      docker compose -f "$COMPOSE_FILE" stop',
  '      break',
  '    fi',
  '    sleep 2',
  '  done',
  'else',
  '  echo "Kenshi container is not running; archiving $DATA_DIR without RCON."',
  'fi',
  '',
  'echo "Archiving $DATA_DIR..."',
  'tar -czf "$BACKUP_DIR/data-$STAMP.tar.gz" -C "$(dirname "$DATA_DIR")" "$(basename "$DATA_DIR")"',
  '',
  'if [ -n "$CID" ]; then',
  '  echo "Restoring restart policy and starting the server..."',
  '  restore_server',
  '  trap - EXIT',
  '  docker compose -f "$COMPOSE_FILE" up -d',
  'fi',
  '',
  'find "$BACKUP_DIR" -name "data-*.tar.gz" -mtime +7 -delete',
].join('\n');

const crontabCode = [
  '# /etc/kenshi-backup.env (chmod 600):',
  '# RCON_PASSWORD=use-a-long-random-secret',
  'chmod +x /usr/local/bin/backup-kenshi.sh',
  'crontab -e',
  '# Daily at 04:00 server time',
  '0 4 * * * /usr/local/bin/backup-kenshi.sh >> /var/log/kenshi-backup.log 2>&1',
].join('\n');

const restoreCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'STAMP="$(date -u +%Y%m%d-%H%M%S)"',
  'ARCHIVE="${1:-/backups/kenshi/data-20261228-040000.tar.gz}"',
  'docker compose -f /opt/kenshi/docker-compose.yml stop',
  'if [ -d /opt/kenshi/data ]; then',
  '  mv /opt/kenshi/data "/opt/kenshi/data.bak-$STAMP"',
  'fi',
  'tar -xzf "$ARCHIVE" -C /opt/kenshi',
  'sudo chown -R 1000:1000 /opt/kenshi/data',
  'docker compose -f /opt/kenshi/docker-compose.yml up -d',
].join('\n');

const addModsCode = [
  '# Server mods live inside the Kenshi install folder:',
  '#   /opt/kenshi/mods/<ModName>/  (or ./kenshi/mods/<ModName>/ for Docker)',
  '# Load order file:',
  '#   /opt/kenshi/data/mods.cfg   (Docker: ./kenshi/data/mods.cfg on the host)',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Kenshi multiplayer servers live and die by how much of the world is simulated at once: MeitouClient runs factions, AI, pathing and economy for every loaded zone. Fast CPU cores, enough RAM, local NVMe saves and identical mods on every client keep the server stable. This guide is verified against `v0.61.0` (multiplayer protocol `166`; server and client versions must match) and covers host sizing, performance flags, mods, server-only plugins and safe backups.',
    },
    {
      type: 'heading',
      id: 'ram-planning',
      text: 'RAM planning by players, zones and modpack',
    },
    {
      type: 'paragraph',
      text: 'Start at 4 GB, add 0.5 GB per player, add 0 GB for compact bases, 3 GB for spread-out zones or 8 GB for wide-spread squads across many loaded zones, add 0 GB for Vanilla, 2 GB for light mods or 6 GB for a heavy modpack, then add 1 GB on Linux or 2 GB on Windows. Round up to a hosting tier (6, 8, 12, 16, 24, 32, 48, 64 GB):',
    },
    {
      type: 'list',
      items: [
        '**4 players, compact zones, Vanilla, Linux:** 4 + 2 + 0 + 0 + 1 = 7 GB → 8 GB RAM, 2 vCPU.',
        '**8 players, spread-out zones, Vanilla, Linux:** 4 + 4 + 3 + 0 + 1 = 12 GB → 12 GB RAM, 4 vCPU.',
        '**16 players, wide-spread zones, light mods, Linux:** 4 + 8 + 8 + 2 + 1 = 23 GB → 24 GB RAM, 6 vCPU.',
        '**32 players, wide-spread zones, heavy modpack, Linux:** 4 + 16 + 8 + 6 + 1 = 35 GB → 48 GB RAM, 8 vCPU.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Use the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/) with your own player count, zone spread, modpack size and OS to get RAM, vCPU and NVMe estimates. Keep 15–20% RAM headroom for save writes, logs and container overhead. The .NET optimization is enabled automatically on direct `--server` launches (and already set in the Docker image, which also sets 8 unpinned GC heaps with a high-memory threshold). Dedicated UDP/TCP servers accept up to 500 seats, though this sizing table targets up to 64 players. On Linux, dedicated servers pin a physical tick core on AMD and hybrid CPUs by default (`pinCores`).',
    },
    {
      type: 'heading',
      id: 'cpu-zones',
      text: 'Why loaded zones and squad spread drive CPU and RAM',
    },
    {
      type: 'paragraph',
      text: 'Kenshi streams the world in zones, and the server simulates characters, AI, pathfinding, combat, towns and economy in every active loaded zone. When player squads and outposts are scattered across the map, more zones stay loaded than when everyone plays in one area, which raises memory use and CPU work. Under load the server clock can drop from 30 to 15 ticks per game second (Slowshift) to keep players connected.',
    },
    {
      type: 'list',
      items: [
        '**CPU clock matters:** tick time, AI and replication still depend on single-thread speed. Prefer 3.5 GHz+ cores over many slow ones.',
        '**vCPU tiers:** 2 vCPU for up to 4 players on a compact Vanilla world, 4 vCPU for 5–12 players, 6 vCPU for 13–32 players or heavier zone load, 8 vCPU for 33–64 players or heavy modpacks.',
        '**NVMe storage:** about 35 GB for the server and saves, plus 5–15 GB for zones and 0–15 GB for mods depending on the modpack. Keep live saves on local NVMe, never on a network share.',
        '**Network:** UDP 27015 carries game traffic; a 1 Gbps port is plenty, but watch provider traffic limits and keep RCON/admin ports on loopback.',
      ],
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'Login queue and performance flags',
    },
    {
      type: 'paragraph',
      text: 'All of these options can be passed on the command line or written as camelCase keys in `meitou.server.json` (`joinRate`, `maxQueue`, `slowshift`, `sendRate`, `adaptiveSendRate`, `simThreads`, `pinCores`, `hugePages`, `navPrebake`, `navPrebakeRadius`, `navZoneBudget`, `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`). Defaults below are for dedicated servers in `v0.61.0`.',
    },
    {
      type: 'table',
      headers: ['Option', 'Default', 'What it does in practice'],
      rows: [
        [
          '`--join-rate <0-50>`',
          '`2`',
          'Limits how many players enter per second from the login queue (under load the pace drops to 0.5/s; host and admins bypass the queue and player limit; `0` disables pacing).',
        ],
        [
          '`--max-queue <0-500>`',
          '`64`',
          'How many players can wait while the server is full or pacing (`0` rejects immediately instead of queuing; `the login queue is full` appears when only the queue is full).',
        ],
        [
          '`--pause-when-empty`',
          'off',
          'Stops the world clock while nobody is connected and resumes when someone joins.',
        ],
        [
          '`--slowshift on|off|always`',
          '`on`',
          '`on` drops simulation from 30 to 15 ticks per game second under load and returns to 30 on recovery (3 s above 33.3 ms / below 26.7 ms of smoothed work per tick); `off` keeps 30 ticks; `always` keeps a fixed 15 ticks per game second.',
        ],
        [
          '`--send-rate <n>`',
          '`15`',
          'Target number of state updates sent to clients per second; also the ceiling when adaptive send rate is on.',
        ],
        [
          '`--adaptive-send-rate on|off`',
          '`on`',
          'Under pressure on the 15 TPS budget, sends two updates every three ticks (about 10/s near 15 TPS and 8/s at 12 TPS); independent of Slowshift.',
        ],
        [
          '`--sim-threads <n>`',
          'auto',
          'Number of simulation worker threads (auto uses the physical P-core count on pinned hybrid CPUs, otherwise cores minus 2, up to 16).',
        ],
        [
          '`--pin-cores on|off`',
          '`on`',
          'On Linux dedicated servers, reserves a physical tick core on AMD and hybrid CPUs; other server threads use the remaining cores and background work uses E-cores.',
        ],
        [
          '`--huge-pages on|off`',
          '`on`',
          'On Linux, lowers memory-management overhead by promoting the heap to 2 MiB pages in the background (`MADV_COLLAPSE`).',
        ],
        [
          '`--nav-prebake none|towns|all`',
          '`towns`',
          'Prebuilds navigation meshes in the background from boot so players wait less on first visits; `all` covers every land zone and takes about 7.5 GB (capped at one third of the process memory budget).',
        ],
        [
          '`--nav-prebake-radius <n>`',
          '`0`',
          'With `towns`, also prebuilds a ring of that many land zones around each town (`1` is about 1,900 zones instead of about 390).',
        ],
        [
          '`--nav-zone-budget <n>`',
          'auto',
          'Starts evicting unused navmesh zones above this many loaded zones (`1`–`2147483646`); default is a third of available RAM at 3 MiB per zone. Zones needed by players or routes stay loaded.',
        ],
        [
          '`--nav-background-rebuild on|off`',
          '`on`',
          'Keeps older compatible cached navmeshes usable while new ones are rebuilt in the background (`off` requires a current mesh on first load).',
        ],
        [
          '`--ragdoll-proxy on|off`',
          '`on`',
          'Simulates bodies as lightweight root objects on the server while clients render full ragdolls, saving CPU and memory.',
        ],
        [
          '`--animation-proxy on|off`',
          '`on`',
          'Runs only gameplay-relevant animation steps on the server and lets clients blend visuals locally.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Leave `ragdoll-proxy`, `animation-proxy` and `nav-background-rebuild` enabled on normal servers: they cut server CPU and memory while clients do the visual work. Raise `--join-rate` or `--max-queue` only if a large community joins at once; lower them or keep them near defaults when the server is already CPU-bound during login waves.',
    },
    {
      type: 'heading',
      id: 'add-mods',
      text: 'How to add mods to the server',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Copy each mod folder into the Kenshi `mods/` directory on the server (`/opt/kenshi/mods/` or `./kenshi/mods/` for Docker) and keep the same mod files on every player PC.',
        'Enable the mods in `/kenshi/data/mods.cfg` on the server (`%KENSHI_PATH%\\data\\mods.cfg` on Windows) in the order you want them to load, then restart the server and check the log for mod errors.',
        'Install the same mods and versions on clients through **Meitou Launcher** (from the MeitouClient releases page) and set the same load order.',
        'If a client is refused on join, open the client log and compare the MeitouClient build, mod list, versions and load order with the server; update both sides the same day.',
      ],
    },
    {
      type: 'code',
      filename: 'mods-layout.txt',
      lang: 'text',
      code: addModsCode,
    },
    {
      type: 'heading',
      id: 'mod-sync',
      text: 'Mod parity with Meitou Launcher and server-only plugins',
    },
    {
      type: 'paragraph',
      text: 'The server reads its load order from `/kenshi/data/mods.cfg` (`KENSHI_PATH/data/mods.cfg` outside Docker). A client whose MeitouClient build or mod manifest differs from the server is refused, and the difference is written to the client log. Code-mod data comparison ignores display names and translated texts, so players using different game languages can join together; mod versions and load order must still match. Keep exactly the same mod versions and load order on both sides and update them on the same day; `--mods-cfg <file>` can point a client at another load-order file, but it is a CLI-only flag and does not belong in `meitou.server.json`.',
    },
    {
      type: 'paragraph',
      text: 'If a feature only needs to run on the server (economy helpers, moderation tools, bots), ship it as a **server-only code plugin** under `<MEITOU_DATA_DIR>/plugins/<PluginName>/` (in Docker `/data/plugins/`; change the folder with `pluginsDir` or disable scanning with `off`). Each plugin needs a `meitou.json` manifest with `id`, `apiVersion: 11`, `assemblies`, `entry` and `serverOnly: true`, plus its DLLs. No `.mod` file, `mods.cfg` edit, write access to `/kenshi` or client download is required, and server-only plugins are not checked against clients — installing or updating one only needs a server restart.',
    },
    {
      type: 'code',
      filename: 'plugins/MyServerPlugin/meitou.json',
      lang: 'json',
      code: pluginManifestCode,
    },
    {
      type: 'heading',
      id: 'backups',
      text: 'Save backups and graceful shutdown',
    },
    {
      type: 'paragraph',
      text: 'The server autosaves every 10 minutes of active play (not paused) as `autosave0`–`autosave2` under `/data/save/`. A plain `docker stop` or `docker compose stop` sends SIGTERM and the process exits at once with code 143 without saving, so anything since the last autosave is lost. Before maintenance, run `save` and then `stop` through Source RCON or the web dashboard Server tab; `stop` saves the world as `shutdown` and exits cleanly (optionally `stop --in <minutes> [reason]` for a countdown). Back up the whole `/data` folder (`save/`, `meitou.server.json`, `plugins/`, caches and settings) so restores keep config and mods; on dedicated servers it also contains `multiplayer/server.sqlite3` (tickets, moderation, rules acceptances, custom channels, Global opt-outs) and `multiplayer/player.key` (remembered F10 admin logins), so stop the server before copying or restoring and keep backups private.',
    },
    {
      type: 'paragraph',
      text: 'The script below finds the container, temporarily disables its restart policy (and restores it through `trap` even on error), saves and stops the server through RCON, waits for the container to stop with a timeout and falls back to `docker compose stop`, then archives `/data` and starts the server again. It expects the RCON port to be reachable from the host (publish it on `127.0.0.1` if the server binds `rconBind: "0.0.0.0"` in Docker, or use an SSH tunnel) and `mcrcon` to be installed.',
    },
    {
      type: 'code',
      filename: 'backup-kenshi.sh',
      lang: 'bash',
      code: backupScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab',
      lang: 'bash',
      code: crontabCode,
    },
    {
      type: 'paragraph',
      text: 'For a restore, the old data folder is renamed to `data.bak-<timestamp>` before the archive is unpacked, so stale caches and files cannot mix with the restored save:',
    },
    {
      type: 'code',
      filename: 'restore-kenshi.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Save before stopping',
      text: 'The container entrypoint does not add a graceful save on SIGTERM. A plain `docker compose stop` exits with code 143 and loses progress since the last autosave (`autosave0`–`autosave2`). Always trigger `save` followed by `stop` via RCON or the web dashboard, wait for the process to exit, and only then stop the container for maintenance or archive `/data`.',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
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
      type: 'paragraph',
      text: 'Size the host in the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/), tune rules and limits in the [meitou.server.json Generator](/en/kenshi/config-generator/), add restart and memory limits with the [Start Script & Docker Generator](/en/kenshi/start-script-generator/) and open only UDP 27015 using the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi). For first-time installation see the [Kenshi dedicated server setup guide](/en/kenshi/guides/kenshi-dedicated-server-setup/) and for every config key see the [meitou.server.json settings guide](/en/kenshi/guides/kenshi-server-json-settings-explained/).',
    },
    {
      type: 'paragraph',
      text: 'Primary source: the official MeitouClient wiki page “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), cross-checked with `docs/simulation.md`, `docs/replication.md`, `docs/launch-options.md` and `docs/dedicated-server.md` in the `v0.61.0` tag.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Стабильность мультиплеерного сервера Kenshi зависит от того, какая часть мира симулируется одновременно: MeitouClient считает фракции, ИИ, пути и экономику для каждой загруженной зоны. Сервер держат стабильными быстрые ядра CPU, достаточный объём RAM, локальный NVMe для сохранений и одинаковые моды у всех клиентов. Гайд проверен на `v0.61.0` (сетевой протокол `166`, версии клиентов и сервера должны совпадать) и покрывает расчёт хоста, флаги производительности, моды, серверные плагины и безопасные бэкапы.',
    },
    {
      type: 'heading',
      id: 'ram-planning',
      text: 'Расчёт RAM по игрокам, зонам и модпаку',
    },
    {
      type: 'paragraph',
      text: 'Начните с 4 ГБ, добавьте 0,5 ГБ на игрока, 0 ГБ для компактных баз, 3 ГБ для растянутых зон или 8 ГБ для отрядов, разбросанных по многим загруженным зонам, добавьте 0 ГБ для Vanilla, 2 ГБ для лёгких модов или 6 ГБ для тяжёлого модпака, затем 1 ГБ на Linux или 2 ГБ на Windows. Округлите вверх до тарифа хостинга (6, 8, 12, 16, 24, 32, 48, 64 ГБ):',
    },
    {
      type: 'list',
      items: [
        '**4 игрока, компактные зоны, Vanilla, Linux:** 4 + 2 + 0 + 0 + 1 = 7 ГБ → 8 ГБ RAM, 2 vCPU.',
        '**8 игроков, растянутые зоны, Vanilla, Linux:** 4 + 4 + 3 + 0 + 1 = 12 ГБ → 12 ГБ RAM, 4 vCPU.',
        '**16 игроков, широкие зоны, лёгкие моды, Linux:** 4 + 8 + 8 + 2 + 1 = 23 ГБ → 24 ГБ RAM, 6 vCPU.',
        '**32 игрока, широкие зоны, тяжёлый модпак, Linux:** 4 + 16 + 8 + 6 + 1 = 35 ГБ → 48 ГБ RAM, 8 vCPU.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте [калькулятор RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/) со своими числом игроков, разбросом зон, размером модпака и ОС, чтобы получить оценку RAM, vCPU и NVMe. Оставляйте 15–20% запаса RAM на запись сохранений, логи и накладные расходы контейнера. Оптимизация .NET включается автоматически при прямом запуске с `--server` (и уже задана в Docker-образе, который также задаёт 8 непривязанных к ядрам куч GC с высоким порогом памяти). Выделенные UDP/TCP-серверы принимают до 500 мест, но эта таблица рассчитана на 64 игрока. На Linux выделенные серверы по умолчанию резервируют физическое ядро для тика на AMD и гибридных CPU (`pinCores`).',
    },
    {
      type: 'heading',
      id: 'cpu-zones',
      text: 'Почему загруженные зоны и разброс отрядов нагружают CPU и RAM',
    },
    {
      type: 'paragraph',
      text: 'Kenshi подгружает мир зонами, а сервер симулирует персонажей, ИИ, поиск путей, бои, города и экономику в каждой активной загруженной зоне. Когда отряды игроков и аванпосты разбросаны по карте, одновременно остаётся загружено больше зон, чем когда все играют в одном районе: это повышает расход памяти и нагрузку на CPU. Под нагрузкой игровые часы сервера могут снижаться с 30 до 15 тиков в игровую секунду (Slowshift), чтобы игроки не отключались.',
    },
    {
      type: 'list',
      items: [
        '**Важна частота CPU:** время тика, ИИ и репликация по-прежнему зависят от скорости одного потока. Берите ядра от 3,5 ГГц, а не много медленных.',
        '**Тарифы vCPU:** 2 vCPU до 4 игроков на компактном Vanilla-мире, 4 vCPU на 5–12 игроков, 6 vCPU на 13–32 игроков или большую нагрузку зон, 8 vCPU на 33–64 игроков или тяжёлые модпаки.',
        '**NVMe-диск:** около 35 ГБ под сервер и сохранения, плюс 5–15 ГБ под зоны и 0–15 ГБ под моды в зависимости от модпака. Живые сохранения держите на локальном NVMe, не на сетевой папке.',
        '**Сеть:** UDP 27015 несёт игровой трафик; порта 1 Гбит/с достаточно, но следите за лимитами трафика провайдера и держите RCON/админку на loopback.',
      ],
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'Очередь входа и флаги производительности',
    },
    {
      type: 'paragraph',
      text: 'Все эти опции можно передать в командной строке или записать camelCase-ключами в `meitou.server.json` (`joinRate`, `maxQueue`, `slowshift`, `sendRate`, `adaptiveSendRate`, `simThreads`, `pinCores`, `hugePages`, `navPrebake`, `navPrebakeRadius`, `navZoneBudget`, `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`). Значения по умолчанию ниже — для выделенных серверов в `v0.61.0`.',
    },
    {
      type: 'table',
      headers: ['Опция', 'По умолчанию', 'Что даёт на практике'],
      rows: [
        [
          '`--join-rate <0-50>`',
          '`2`',
          'Ограничивает, сколько игроков в секунду заходит из очереди входа (под нагрузкой темп снижается до 0,5/с; хост и админы обходят очередь и лимит игроков; `0` отключает ограничение).',
        ],
        [
          '`--max-queue <0-500>`',
          '`64`',
          'Сколько игроков может ждать, пока сервер заполнен или ограничивает темп (`0` сразу отклоняет вместо очереди; `the login queue is full` приходит, когда заполнена только очередь).',
        ],
        [
          '`--pause-when-empty`',
          'выкл.',
          'Останавливает игровые часы, пока нет подключённых игроков, и возобновляет при входе.',
        ],
        [
          '`--slowshift on|off|always`',
          '`on`',
          '`on` снижает симуляцию с 30 до 15 тиков в игровую секунду под нагрузкой и возвращает 30 после восстановления (3 с выше 33,3 мс / ниже 26,7 мс сглаженной работы на тик); `off` держит 30 тиков; `always` — фиксированные 15 тиков в игровую секунду.',
        ],
        [
          '`--send-rate <n>`',
          '`15`',
          'Целевое число обновлений состояния клиентам в секунду; также верхний предел при включённом адаптивном темпе.',
        ],
        [
          '`--adaptive-send-rate on|off`',
          '`on`',
          'Под давлением на бюджет 15 TPS отправляет два обновления каждые три тика (около 10/с у 15 TPS и 8/с у 12 TPS); не зависит от Slowshift.',
        ],
        [
          '`--sim-threads <n>`',
          'авто',
          'Число рабочих потоков симуляции (авто берёт число физических P-ядер на привязанных гибридных CPU, иначе ядра минус 2, до 16).',
        ],
        [
          '`--pin-cores on|off`',
          '`on`',
          'На Linux выделенные серверы резервируют физическое ядро для тика на AMD и гибридных CPU; остальные потоки сервера используют оставшиеся ядра, а фоновые задачи — E-ядра.',
        ],
        [
          '`--huge-pages on|off`',
          '`on`',
          'На Linux снижает накладные расходы управления памятью, переводя кучу на страницы 2 МиБ в фоне (`MADV_COLLAPSE`).',
        ],
        [
          '`--nav-prebake none|towns|all`',
          '`towns`',
          'Заранее строит навмеши в фоне со старта, чтобы игроки меньше ждали при первом визите; `all` охватывает все наземные зоны и занимает около 7,5 ГБ (не больше трети бюджета памяти процесса).',
        ],
        [
          '`--nav-prebake-radius <n>`',
          '`0`',
          'С `towns` дополнительно строит кольцо из стольких наземных зон вокруг каждого города (`1` — около 1 900 зон вместо примерно 390).',
        ],
        [
          '`--nav-zone-budget <n>`',
          'авто',
          'Начинает вытеснять неиспользуемые навмеши выше этого числа загруженных зон (`1`–`2147483646`); по умолчанию — треть доступной RAM из расчёта 3 МиБ на зону. Зоны, нужные игрокам или маршрутам, остаются загруженными.',
        ],
        [
          '`--nav-background-rebuild on|off`',
          '`on`',
          'Оставляет старые совместимые навмеши рабочими, пока новые пересобираются в фоне (`off` требует актуальный навмеш при первой загрузке).',
        ],
        [
          '`--ragdoll-proxy on|off`',
          '`on`',
          'Симулирует тела на сервере как лёгкие корневые объекты, а клиенты рисуют полные рэгдоллы — экономия CPU и памяти.',
        ],
        [
          '`--animation-proxy on|off`',
          '`on`',
          'Считает на сервере только шаги анимации, влияющие на геймплей, а визуальное смешивание оставляет клиентам.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Оставляйте `ragdoll-proxy`, `animation-proxy` и `nav-background-rebuild` включёнными на обычных серверах: они снижают нагрузку CPU и память сервера, а визуальную работу переносят на клиентов. Повышайте `--join-rate` или `--max-queue` только если большое сообщество часто заходит одновременно; снижайте их или держите около дефолтов, если сервер уже упирается в CPU при волнах входа.',
    },
    {
      type: 'heading',
      id: 'add-mods',
      text: 'Как добавить моды на сервер',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Скопируйте папки модов в каталог `mods/` установленной Kenshi на сервере (`/opt/kenshi/mods/` или `./kenshi/mods/` для Docker) и держите те же файлы модов у каждого игрока.',
        'Включите моды в `/kenshi/data/mods.cfg` на сервере (`%KENSHI_PATH%\\data\\mods.cfg` в Windows) в нужном порядке загрузки, перезапустите сервер и проверьте лог на ошибки модов.',
        'Установите те же моды и версии клиентам через **Meitou Launcher** (со страницы релизов MeitouClient) и задайте тот же порядок загрузки.',
        'Если клиенту отказывают во входе, откройте лог клиента и сверьте сборку MeitouClient, список модов, версии и порядок загрузки с сервером; обновляйте обе стороны в один день.',
      ],
    },
    {
      type: 'code',
      filename: 'mods-layout.txt',
      lang: 'text',
      code: addModsCode,
    },
    {
      type: 'heading',
      id: 'mod-sync',
      text: 'Совпадение модов с Meitou Launcher и серверные плагины',
    },
    {
      type: 'paragraph',
      text: 'Сервер читает порядок загрузки из `/kenshi/data/mods.cfg` (`KENSHI_PATH/data/mods.cfg` вне Docker). Клиент с другой сборкой MeitouClient или другим манифестом модов отклоняется, а различия пишутся в лог клиента. Сравнение данных код-модов игнорирует отображаемые имена и переводы, поэтому игроки с разными языками игры могут играть вместе; версии модов и порядок загрузки всё равно должны совпадать. Держите одинаковые версии модов и порядок загрузки на обеих сторонах и обновляйте их в один день; `--mods-cfg <file>` позволяет клиенту указать другой файл порядка загрузки, но это CLI-only флаг, и ему не место в `meitou.server.json`.',
    },
    {
      type: 'paragraph',
      text: 'Если функция нужна только серверу (экономические помощники, инструменты модерации, боты), оформите её как **серверный код-плагин** в `<MEITOU_DATA_DIR>/plugins/<PluginName>/` (в Docker `/data/plugins/`; папку меняет `pluginsDir`, а `off` отключает сканирование). Каждому плагину нужен манифест `meitou.json` с `id`, `apiVersion: 11`, `assemblies`, `entry` и `serverOnly: true`, плюс его DLL. Не нужны ни файл `.mod`, ни правка `mods.cfg`, ни запись в `/kenshi`, ни скачивание клиентами; серверные плагины не проверяются на совпадение у клиентов — установка или обновление требуют только перезапуска сервера.',
    },
    {
      type: 'code',
      filename: 'plugins/MyServerPlugin/meitou.json',
      lang: 'json',
      code: pluginManifestCode,
    },
    {
      type: 'heading',
      id: 'backups',
      text: 'Бэкапы сохранений и безопасная остановка',
    },
    {
      type: 'paragraph',
      text: 'Сервер автосохраняется каждые 10 минут активной игры (не на паузе) в `autosave0`–`autosave2` в `/data/save/`. Обычный `docker stop` или `docker compose stop` посылает SIGTERM, и процесс завершается сразу с кодом 143 без сохранения, так что прогресс с последнего автосохранения теряется. Перед обслуживанием выполните `save`, затем `stop` через Source RCON или вкладку Server веб-дашборда; `stop` сохраняет мир как `shutdown` и корректно завершает работу (при желании `stop --in <minutes> [reason]` добавляет обратный отсчёт). Копируйте всю папку `/data` (`save/`, `meitou.server.json`, `plugins/`, кэши и настройки), чтобы при восстановлении сохранились конфиг и моды; на выделенном сервере там также лежат `multiplayer/server.sqlite3` (тикеты, модерация, принятие правил, кастомные каналы, отписки от Global) и `multiplayer/player.key` (запомненные входы админов по F10), поэтому останавливайте сервер перед копированием или восстановлением и храните бэкапы приватно.',
    },
    {
      type: 'paragraph',
      text: 'Скрипт ниже находит контейнер, временно отключает политику перезапуска (и возвращает её через `trap` даже при ошибке), сохраняет и останавливает сервер через RCON, ждёт остановки контейнера с тайм-аутом и при необходимости вызывает `docker compose stop`, затем архивирует `/data` и снова запускает сервер. Предполагается, что порт RCON доступен с хоста (публикуйте его на `127.0.0.1`, если в Docker задан `rconBind: "0.0.0.0"`, или используйте SSH-туннель) и установлен `mcrcon`.',
    },
    {
      type: 'code',
      filename: 'backup-kenshi.sh',
      lang: 'bash',
      code: backupScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab',
      lang: 'bash',
      code: crontabCode,
    },
    {
      type: 'paragraph',
      text: 'При восстановлении старая папка данных переименовывается в `data.bak-<timestamp>` перед распаковкой архива, чтобы старые кэши и файлы не мешали восстановлению:',
    },
    {
      type: 'code',
      filename: 'restore-kenshi.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Сохраняйтесь перед остановкой',
      text: 'Entrypoint контейнера не делает корректное сохранение при SIGTERM. Обычный `docker compose stop` завершается с кодом 143 и теряет прогресс с последнего автосохранения (`autosave0`–`autosave2`). Всегда вызывайте `save`, затем `stop` через RCON или веб-дашборд, дожидайтесь завершения процесса и только потом останавливайте контейнер для обслуживания или архивируйте `/data`.',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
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
      type: 'paragraph',
      text: 'Рассчитайте хост в [калькуляторе RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/), настройте правила и лимиты в [генераторе meitou.server.json](/ru/kenshi/config-generator/), добавьте перезапуск и лимиты памяти в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/) и откройте только UDP 27015 через [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi). Для первой установки см. [гайд по запуску сервера Kenshi](/ru/kenshi/guides/kenshi-dedicated-server-setup/), а описание всех ключей конфига — в [гайде по meitou.server.json](/ru/kenshi/guides/kenshi-server-json-settings-explained/).',
    },
    {
      type: 'paragraph',
      text: 'Первоисточник: официальная страница вики MeitouClient “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), сверенная с `docs/simulation.md`, `docs/replication.md`, `docs/launch-options.md` и `docs/dedicated-server.md` в теге `v0.61.0`.',
    },
  ],
};

export default content;
