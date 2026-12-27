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
  ': "${RCON_PASSWORD:?Set RCON_PASSWORD in the environment or /etc/kenshi-backup.env}"',
  'STAMP="$(date -u +%Y%m%d-%H%M%S)"',
  '',
  'mkdir -p "$BACKUP_DIR"',
  '',
  'rcon() {',
  '  mcrcon -H "$RCON_HOST" -P "$RCON_PORT" -p "$RCON_PASSWORD" "$1"',
  '}',
  '',
  'echo "Saving the world through RCON..."',
  'rcon "save"',
  '',
  'echo "Stopping the server gracefully through RCON..."',
  'rcon "stop"',
  '',
  '# Audit: stop any container restarted by the restart policy before archiving.',
  'docker compose -f "$COMPOSE_FILE" stop',
  '',
  'echo "Archiving $DATA_DIR..."',
  'tar -czf "$BACKUP_DIR/data-$STAMP.tar.gz" -C "$(dirname "$DATA_DIR")" "$(basename "$DATA_DIR")"',
  '',
  'docker compose -f "$COMPOSE_FILE" up -d',
  '',
  'find "$BACKUP_DIR" -name "data-*.tar.gz" -mtime +7 -delete',
].join('\n');

const crontabCode = [
  '# /etc/kenshi-backup.env (chmod 600):',
  '# RCON_PASSWORD=change-me',
  'chmod +x /usr/local/bin/backup-kenshi.sh',
  'crontab -e',
  '# Daily at 04:00 server time',
  '0 4 * * * /usr/local/bin/backup-kenshi.sh >> /var/log/kenshi-backup.log 2>&1',
].join('\n');

const restoreCode = [
  'docker compose -f /opt/kenshi/docker-compose.yml stop',
  'tar -xzf /backups/kenshi/data-20261228-040000.tar.gz -C /opt/kenshi',
  'sudo chown -R 1000:1000 /opt/kenshi/data',
  'docker compose -f /opt/kenshi/docker-compose.yml up -d',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Kenshi multiplayer servers live and die by how much of the world is being simulated at once. MeitouClient runs the full faction, AI, pathing and economy simulation for every loaded zone on the server, scaled for multiple players. RAM, fast CPU cores, NVMe saves and identical mods on every client are what keep a server stable. This guide is checked against `v0.53.0`, sizes the host, explains queue and performance flags, covers mod parity and server-only plugins, and sets up safe backups that save through RCON before stopping the container.',
    },
    {
      type: 'heading',
      id: 'ram-planning',
      text: 'RAM planning by players, zones and modpack',
    },
    {
      type: 'paragraph',
      text: 'As a practical formula, start at 4 GB, add 0.5 GB per player, add 0 GB for compact bases, 3 GB for spread-out zones or 8 GB for wide-spread squads across many loaded zones, add 0 GB for Vanilla, 2 GB for light mods or 6 GB for a heavy modpack, then add 1 GB on Linux or 2 GB on Windows. Round up to a hosting tier (6, 8, 12, 16, 24, 32, 48, 64 GB):',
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
      text: 'Use the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/) with your own player count, zone spread, modpack size and OS to get a plan with vCPU and NVMe disk estimates. Keep 15–20% RAM headroom for save writes, logs and container overhead. Native `--server` launches enable tiered compilation, dynamic PGO and a 32 MB Gen0 budget per heap, restarting once automatically if `DOTNET_TieredCompilation`, `DOTNET_TieredPGO` and `DOTNET_GCgen0MaxBudget` are unset; the Docker image already sets its .NET tuning variables before startup.',
    },
    {
      type: 'heading',
      id: 'cpu-zones',
      text: 'Why loaded zones and squad spread drive CPU and RAM',
    },
    {
      type: 'paragraph',
      text: 'Kenshi streams the world in zones. The server simulates characters, AI, pathfinding, combat, towns and economy in every active loaded zone. When player squads and outposts are scattered across the map, more zones stay loaded at the same time than when everyone plays together in one area. That raises memory use and CPU work, and the dedicated server clock can drop from 30 to 15 ticks per game second under load (Slowshift) to keep players connected.',
    },
    {
      type: 'list',
      items: [
        '**CPU clock matters:** tick time, AI and replication still depend on single-thread speed. Prefer 3.5 GHz+ cores over many slow ones.',
        '**vCPU tiers:** 2 vCPU for up to 4 players on a compact Vanilla world, 4 vCPU for 5–12 players, 6 vCPU for 13–32 players or heavier zone load, 8 vCPU for 33–64 players or heavy modpacks.',
        '**NVMe storage:** measure about 35 GB for the server and saves, plus 5–15 GB for zones and 5–15 GB for a modpack. Keep live saves on local NVMe, never on a network share.',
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
      text: 'All of these options can be passed on the command line or written as camelCase keys in `meitou.server.json` (`joinRate`, `maxQueue`, `slowshift`, `sendRate`, `adaptiveSendRate`, `simThreads`, `pinCores`, `hugePages`, `navPrebake`, `navPrebakeRadius`, `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`). Defaults below are for dedicated servers in `v0.53.0`.',
    },
    {
      type: 'table',
      headers: ['Option', 'Default', 'What it does'],
      rows: [
        [
          '`--join-rate <0-50>`',
          '`2`',
          'Maximum players admitted from the login queue per second; dropped to at most `0.5/s` while the server is overloaded, `0` disables pacing. Host and admin connections bypass the queue.',
        ],
        [
          '`--max-queue <0-500>`',
          '`64`',
          'Maximum proven clients allowed to wait in the login queue while full or pacing; `0` rejects immediately once `--max-players` is reached.',
        ],
        [
          '`--pause-when-empty`',
          'off',
          'Stops the world clock while no player is connected and resumes when someone joins.',
        ],
        [
          '`--slowshift on|off`',
          '`on`',
          'Drops from 30 to 15 simulation ticks per game second under sustained load after three seconds above 33.3 ms of smoothed work per tick, and retries 30 after three seconds below 26.7 ms.',
        ],
        [
          '`--send-rate <n>`',
          '`15`',
          'Target state updates sent to clients per real second, also a ceiling when adaptive send rate is active.',
        ],
        [
          '`--adaptive-send-rate on|off`',
          '`on`',
          'Below 15 actual ticks per second the server sends two updates every three ticks; independent of Slowshift.',
        ],
        [
          '`--sim-threads <n>`',
          'auto',
          'Fixed simulation worker count (`>= 1`); auto uses physical P-cores when pinning is active, otherwise cores minus 2 up to 16.',
        ],
        [
          '`--pin-cores on|off`',
          '`on`',
          'On Linux hybrid CPUs, pins tick, simulation and send threads to P-cores and background work to E-cores.',
        ],
        [
          '`--huge-pages on|off`',
          '`on`',
          'On Linux, runs a paced background `MADV_COLLAPSE` thread that promotes anonymous heap mappings to 2 MiB pages.',
        ],
        [
          '`--nav-prebake none|towns|all`',
          '`towns`',
          'Background navmesh prebake from boot; `all` covers every land zone and uses about 7.5 GB, capped at one third of the process memory budget.',
        ],
        [
          '`--nav-prebake-radius <n>`',
          '`0`',
          'With `nav-prebake towns`, adds a ring of that many land zones around each town zone (`1` is about 1,900 zones instead of about 390).',
        ],
        [
          '`--nav-background-rebuild on|off`',
          '`on`',
          'Keeps compatible cached navmeshes usable while a newer mesh is built after a builder revision; `off` requires a current mesh on first load.',
        ],
        [
          '`--ragdoll-proxy on|off`',
          '`on`',
          'Simulates whole-body ragdolls as a lightweight root body on the server while clients run full articulated ragdolls.',
        ],
        [
          '`--animation-proxy on|off`',
          '`on`',
          'Runs only gameplay-coupled animation steps on the server and publishes compact animation intent; clients blend locally.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Leave `ragdoll-proxy`, `animation-proxy` and `nav-background-rebuild` enabled on normal servers: they cut server CPU and memory while clients do the visual work. Raise `--join-rate` or `--max-queue` only if a large community frequently joins at once; lower them or keep them near defaults when the server is already CPU-bound during login waves.',
    },
    {
      type: 'heading',
      id: 'mod-sync',
      text: 'Mod parity with Meitou Launcher and server-only plugins',
    },
    {
      type: 'paragraph',
      text: 'The server reads its load order from `/kenshi/data/mods.cfg` (`KENSHI_PATH/data/mods.cfg` outside Docker). Mod parity is enforced from the server manifest: a client whose MeitouClient build or mod manifest differs from the server is refused, and the difference is logged on the client. On clients, install and update the game build and mods through **Meitou Launcher** (available from the MeitouClient releases page), keep exactly the same mod versions and load order as the server, and update both sides on the same day. After a MeitouClient update, read the release notes — multiplayer protocol changes usually require both client and server to update; pin the server image to a release tag such as `:0.53.0` until every client matches. `--mods-cfg <file>` can point a client at another load-order file, but it is a CLI-only flag and does not belong in `meitou.server.json`.',
    },
    {
      type: 'paragraph',
      text: 'If a feature only needs to run on the server (economy helpers, moderation tools, bots), ship it as a **server-only code plugin** under `<MEITOU_DATA_DIR>/plugins/<PluginName>/` (in Docker `/data/plugins/`; change the folder with `pluginsDir` or disable scanning with `off`). Each plugin needs a `meitou.json` manifest with `id`, `apiVersion: 11`, `assemblies`, `entry` and `serverOnly: true`, plus its DLLs. No `.mod` file, `mods.cfg` edit, write access to `/kenshi` or client download is required, and server-only plugins are exempt from client mod parity — installing or updating one only needs a server restart.',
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
      text: 'The server autosaves every 10 minutes of unpaused play as `autosave0`–`autosave2` under `/data/save/`. A plain `docker stop` or `docker compose stop` sends SIGTERM and the process exits at once with code 143 without saving, so anything since the last autosave is lost. Before maintenance, run `save` and then `stop` through Source RCON or the web dashboard Server tab; `stop` saves the world as `shutdown` and exits cleanly (optionally `stop --in <minutes> [reason]` for a countdown). Back up the whole `/data` folder (`save/`, `meitou.server.json`, `plugins/`, caches and settings) so restores keep config and mods.',
    },
    {
      type: 'paragraph',
      text: 'The script below uses RCON to save and gracefully stop the server, then stops the container and archives `/data`, and finally starts the server again. It expects the RCON port to be reachable from the host (publish it on `127.0.0.1` if the server binds `rconBind: "0.0.0.0"` in Docker, or use an SSH tunnel) and `mcrcon` to be installed.',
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
      text: 'Size the host in the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/), tune rules and limits in the [meitou.server.json Generator](/en/kenshi/config-generator/), add restart and memory limits with the [Start Script & Docker Generator](/en/kenshi/start-script-generator/) and open only UDP 27015 using the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi). For first-time installation see the [Kenshi dedicated server setup guide](/en/kenshi/guides/kenshi-dedicated-server-setup/).',
    },
    {
      type: 'paragraph',
      text: 'Primary source: the official MeitouClient wiki page “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), cross-checked with `docs/simulation.md`, `docs/replication.md`, `docs/launch-options.md` and `docs/dedicated-server.md` in the `v0.53.0` tag.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Стабильность мультиплеерного сервера Kenshi зависит от того, какая часть мира симулируется одновременно. MeitouClient запускает полную симуляцию фракций, ИИ, путей и экономики для каждой загруженной зоны на сервере с масштабированием под несколько игроков. Сервер держат стабильными RAM, быстрые ядра CPU, NVMe для сохранений и одинаковые моды у всех клиентов. Гайд проверен на `v0.53.0`: поможет рассчитать хост, разобраться с очередью входа и флагами производительности, настроить mod parity и серверные плагины, а также безопасные бэкапы, которые сохраняют мир через RCON до остановки контейнера.',
    },
    {
      type: 'heading',
      id: 'ram-planning',
      text: 'Расчёт RAM по игрокам, зонам и модпаку',
    },
    {
      type: 'paragraph',
      text: 'Практическая формула: начните с 4 ГБ, добавьте 0,5 ГБ на игрока, 0 ГБ для компактных баз, 3 ГБ для растянутых зон или 8 ГБ для отрядов, разбросанных по многим загруженным зонам, добавьте 0 ГБ для Vanilla, 2 ГБ для лёгких модов или 6 ГБ для тяжёлого модпака, затем 1 ГБ на Linux или 2 ГБ на Windows. Округлите вверх до тарифа хостинга (6, 8, 12, 16, 24, 32, 48, 64 ГБ):',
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
      text: 'Откройте [калькулятор RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/) со своими числом игроков, разбросом зон, размером модпака и ОС, чтобы получить план с оценкой vCPU и NVMe. Оставляйте 15–20% запаса RAM на запись сохранений, логи и накладные расходы контейнера. Прямой запуск с `--server` включает tiered compilation, dynamic PGO и бюджет Gen0 32 МБ на кучу, перезапускаясь один раз, если переменные `DOTNET_TieredCompilation`, `DOTNET_TieredPGO` и `DOTNET_GCgen0MaxBudget` не заданы; Docker-образ сам выставляет свои переменные настройки .NET до старта.',
    },
    {
      type: 'heading',
      id: 'cpu-zones',
      text: 'Почему загруженные зоны и разброс отрядов нагружают CPU и RAM',
    },
    {
      type: 'paragraph',
      text: 'Kenshi подгружает мир зонами. Сервер симулирует персонажей, ИИ, поиск путей, бои, города и экономику в каждой активной загруженной зоне. Когда отряды игроков и аванпосты разбросаны по карте, одновременно остаётся загружено больше зон, чем когда все играют в одном районе. Это повышает расход памяти и нагрузку на CPU, а игровые часы выделенного сервера под нагрузкой могут снижаться с 30 до 15 тиков в игровую секунду (Slowshift), чтобы игроки не отключались.',
    },
    {
      type: 'list',
      items: [
        '**Важна частота CPU:** время тика, ИИ и репликация по-прежнему зависят от скорости одного потока. Берите ядра от 3,5 ГГц, а не много медленных.',
        '**Тарифы vCPU:** 2 vCPU до 4 игроков на компактном Vanilla-мире, 4 vCPU на 5–12 игроков, 6 vCPU на 13–32 игроков или большую нагрузку зон, 8 vCPU на 33–64 игроков или тяжёлые модпаки.',
        '**NVMe-диск:** закладывайте около 35 ГБ под сервер и сохранения, плюс 5–15 ГБ под зоны и 5–15 ГБ под модпак. Живые сохранения держите на локальном NVMe, не на сетевой папке.',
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
      text: 'Все эти опции можно передать в командной строке или записать camelCase-ключами в `meitou.server.json` (`joinRate`, `maxQueue`, `slowshift`, `sendRate`, `adaptiveSendRate`, `simThreads`, `pinCores`, `hugePages`, `navPrebake`, `navPrebakeRadius`, `navBackgroundRebuild`, `ragdollProxy`, `animationProxy`). Значения по умолчанию ниже — для выделенных серверов в `v0.53.0`.',
    },
    {
      type: 'table',
      headers: ['Опция', 'По умолчанию', 'Что делает'],
      rows: [
        [
          '`--join-rate <0-50>`',
          '`2`',
          'Сколько игроков в секунду максимум допускается из очереди входа; при перегрузке темп снижается до `0,5/с`, `0` отключает ограничение. Хост и админы проходят очередь вне её.',
        ],
        [
          '`--max-queue <0-500>`',
          '`64`',
          'Сколько подтверждённых клиентов может ждать в очереди входа при заполнении или ограничении темпа; `0` сразу отклоняет при достижении `--max-players`.',
        ],
        [
          '`--pause-when-empty`',
          'выкл.',
          'Останавливает игровые часы, пока нет подключённых игроков, и возобновляет при входе.',
        ],
        [
          '`--slowshift on|off`',
          '`on`',
          'Снижает частоту с 30 до 15 тиков симуляции в игровую секунду при устойчивой нагрузке после трёх секунд выше 33,3 мс сглаженной работы на тик и пробует вернуть 30 после трёх секунд ниже 26,7 мс.',
        ],
        [
          '`--send-rate <n>`',
          '`15`',
          'Целевое число обновлений состояния клиентам в реальную секунду; также верхний предел при включённом адаптивном темпе.',
        ],
        [
          '`--adaptive-send-rate on|off`',
          '`on`',
          'Ниже 15 фактических тиков в секунду сервер отправляет два обновления каждые три тика; не зависит от Slowshift.',
        ],
        [
          '`--sim-threads <n>`',
          'авто',
          'Фиксированное число рабочих потоков симуляции (`>= 1`); авто берёт физические P-ядра при привязке, иначе ядра минус 2 до 16.',
        ],
        [
          '`--pin-cores on|off`',
          '`on`',
          'На Linux с гибридными CPU привязывает тик, симуляцию и отправку к P-ядрам, а фоновые задачи — к E-ядрам.',
        ],
        [
          '`--huge-pages on|off`',
          '`on`',
          'На Linux запускает фоновый поток `MADV_COLLAPSE`, продвигающий анонимные отображения кучи на страницы 2 МиБ.',
        ],
        [
          '`--nav-prebake none|towns|all`',
          '`towns`',
          'Фоновый предрасчёт навмешей со старта; `all` охватывает все наземные зоны и занимает около 7,5 ГБ, но ограничен третью бюджета памяти процесса.',
        ],
        [
          '`--nav-prebake-radius <n>`',
          '`0`',
          'С `nav-prebake towns` добавляет кольцо из стольких наземных зон вокруг городских зон (`1` — около 1 900 зон вместо примерно 390).',
        ],
        [
          '`--nav-background-rebuild on|off`',
          '`on`',
          'Оставляет совместимые закэшированные навмеши рабочими, пока строится новый после смены ревизии сборщика; `off` требует актуальный навмеш при первой загрузке.',
        ],
        [
          '`--ragdoll-proxy on|off`',
          '`on`',
          'Симулирует тряпичные тела как лёгкое корневое тело на сервере, а клиенты считают полные сочленённые рэгдоллы.',
        ],
        [
          '`--animation-proxy on|off`',
          '`on`',
          'Считает на сервере только шаги анимации, связанные с геймплеем, и отправляет компактный animation intent; клиенты смешивают локально.',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Оставляйте `ragdoll-proxy`, `animation-proxy` и `nav-background-rebuild` включёнными на обычных серверах: они снижают нагрузку CPU и память сервера, а визуальную работу переносят на клиентов. Повышайте `--join-rate` или `--max-queue` только если большое сообщество часто заходит одновременно; снижайте их или держите около дефолтов, если сервер уже упирается в CPU при волнах входа.',
    },
    {
      type: 'heading',
      id: 'mod-sync',
      text: 'Синхронизация модов через Meitou Launcher и серверные плагины',
    },
    {
      type: 'paragraph',
      text: 'Сервер читает порядок загрузки из `/kenshi/data/mods.cfg` (`KENSHI_PATH/data/mods.cfg` вне Docker). Проверка mod parity опирается на манифест сервера: клиент с другой сборкой MeitouClient или другим манифестом модов отклоняется, а различия пишутся в лог клиента. На клиентах устанавливайте и обновляйте сборку игры и моды через **Meitou Launcher** (доступен на странице релизов MeitouClient), держите те же версии модов и порядок загрузки, что и на сервере, и обновляйте обе стороны в один день. После обновления MeitouClient читайте примечания к релизу — изменения сетевого протокола обычно требуют обновить и клиент, и сервер; фиксируйте образ сервера на релизном теге вроде `:0.53.0`, пока все клиенты не обновятся. `--mods-cfg <file>` позволяет клиенту указать другой файл порядка загрузки, но это CLI-only флаг, и ему не место в `meitou.server.json`.',
    },
    {
      type: 'paragraph',
      text: 'Если функция нужна только серверу (экономические помощники, инструменты модерации, боты), оформите её как **серверный код-плагин** в `<MEITOU_DATA_DIR>/plugins/<PluginName>/` (в Docker `/data/plugins/`; папку меняет `pluginsDir`, а `off` отключает сканирование). Каждому плагину нужен манифест `meitou.json` с `id`, `apiVersion: 11`, `assemblies`, `entry` и `serverOnly: true`, плюс его DLL. Не требуются ни файл `.mod`, ни правка `mods.cfg`, ни запись в `/kenshi`, ни скачивание клиентами; серверные плагины исключены из client mod parity — установка или обновление требуют только перезапуска сервера.',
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
      text: 'Сервер автосохраняется каждые 10 минут непаузной игры в `autosave0`–`autosave2` в `/data/save/`. Обычный `docker stop` или `docker compose stop` посылает SIGTERM, и процесс завершается сразу с кодом 143 без сохранения, так что прогресс с последнего автосохранения теряется. Перед обслуживанием выполните `save`, затем `stop` через Source RCON или вкладку Server веб-дашборда; `stop` сохраняет мир как `shutdown` и корректно завершает работу (при желании `stop --in <minutes> [reason]` добавляет обратный отсчёт). Копируйте всю папку `/data` (`save/`, `meitou.server.json`, `plugins/`, кэши и настройки), чтобы при восстановлении сохранились конфиг и моды.',
    },
    {
      type: 'paragraph',
      text: 'Скрипт ниже через RCON сохраняет мир и корректно останавливает сервер, затем останавливает контейнер, архивирует `/data` и снова запускает сервер. Предполагается, что порт RCON доступен с хоста (публикуйте его на `127.0.0.1`, если в Docker задан `rconBind: "0.0.0.0"`, или используйте SSH-туннель) и установлен `mcrcon`.',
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
      text: 'Рассчитайте хост в [калькуляторе RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/), настройте правила и лимиты в [генераторе meitou.server.json](/ru/kenshi/config-generator/), добавьте перезапуск и лимиты памяти в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/) и откройте только UDP 27015 через [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi). Для первой установки см. [гайд по запуску сервера Kenshi](/ru/kenshi/guides/kenshi-dedicated-server-setup/).',
    },
    {
      type: 'paragraph',
      text: 'Первоисточник: официальная страница вики MeitouClient “Hosting a dedicated server” (github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server), сверенная с `docs/simulation.md`, `docs/replication.md`, `docs/launch-options.md` и `docs/dedicated-server.md` в теге `v0.53.0`.',
    },
  ],
};

export default content;
