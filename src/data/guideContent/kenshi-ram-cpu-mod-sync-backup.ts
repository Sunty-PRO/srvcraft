import type { GuideContent } from '../guides';

const pluginManifestCode = [
  '/data/plugins/MyServerPlugin/meitou.json',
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
  'STAMP=$(date -u +%Y%m%d-%H%M%S)',
  'mkdir -p /backups/kenshi',
  '# WARNING: plain `docker compose stop` sends SIGTERM (exit 143) without saving,',
  '# losing progress since the last autosave (autosave0-autosave2).',
  '# Save and shut down gracefully first via RCON or the web dashboard Server tab:',
  '#   mcrcon -H 127.0.0.1 -P 27020 -p "$RCON_PASSWORD" "save"',
  '#   mcrcon -H 127.0.0.1 -P 27020 -p "$RCON_PASSWORD" "stop"',
  '# (or keep the server running and run "save" before archiving.)',
  'docker compose -f /opt/kenshi/docker-compose.yml stop',
  'tar -czf "/backups/kenshi/data-${STAMP}.tar.gz" -C /opt/kenshi data',
  'docker compose -f /opt/kenshi/docker-compose.yml up -d',
  "find /backups/kenshi -name 'data-*.tar.gz' -mtime +7 -delete",
].join('\n');

const crontabCode = [
  'chmod +x /usr/local/bin/backup-kenshi.sh',
  'crontab -e',
  '# Daily at 04:00 server time',
  '0 4 * * * /usr/local/bin/backup-kenshi.sh >> /var/log/kenshi-backup.log 2>&1',
].join('\n');

const restoreCode = [
  'docker compose -f /opt/kenshi/docker-compose.yml stop',
  'tar -xzf /backups/kenshi/data-20261227-040000.tar.gz -C /opt/kenshi',
  'sudo chown -R 1000:1000 /opt/kenshi/data',
  'docker compose -f /opt/kenshi/docker-compose.yml up -d',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Kenshi multiplayer servers live and die by how much of the world is being simulated at once. MeitouClient runs the full faction, AI, pathing and economy simulation for every loaded zone on the server, scaled for multiple players. RAM, fast CPU cores, NVMe saves and identical mods on every client are what keep a server stable. This guide sizes the host, explains zone and squad load, covers mod sync through Meitou Launcher and sets up safe save backups.',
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
      text: 'Use the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/) with your own player count, zone spread, modpack size and OS to get a plan with vCPU and NVMe disk estimates. Keep 15–20% RAM headroom for save writes, logs and container overhead.',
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
      type: 'paragraph',
      text: '**Queue and performance flags:** `--join-rate`, `--max-queue`, `--pause-when-empty` and `--slowshift` control login pacing and simulation speed; `--adaptive-send-rate` and `--send-rate` tune replication bandwidth; `--sim-threads`, `--pin-cores`, `--huge-pages`, `--nav-prebake`, `--nav-prebake-radius`, `--nav-background-rebuild`, `--ragdoll-proxy` and `--animation-proxy` adjust CPU threading, navigation baking and replication proxies.',
    },
    {
      type: 'heading',
      id: 'mod-sync',
      text: 'Mod sync with Meitou Launcher and server-only plugins',
    },
    {
      type: 'paragraph',
      text: 'The server reads its load order from `/kenshi/data/mods.cfg`. On upstream `v0.53.0` mod parity is enforced against the same mod manifest on both sides: a client whose mod list differs from the server manifest is refused, while plugins marked `"serverOnly": true` are excluded from parity. On clients, install and update the game build and mods through **Meitou Launcher** (releases on the MeitouClient GitHub page), keep exactly the same mod versions and load order as the server, and update both sides on the same day. After a MeitouClient update, check the release notes — multiplayer protocol changes usually require both client and server to update; pin the server image to a release tag such as `:0.53.0` until every client matches.',
    },
    {
      type: 'paragraph',
      text: 'If a feature only needs to run on the server (economy helpers, moderation tools, bots), ship it as a **server-only code plugin** under `/data/plugins/<PluginName>/` with a `meitou.json` manifest declaring `id`, `apiVersion`, `assemblies`, `entry` and `serverOnly`:',
    },
    {
      type: 'code',
      filename: 'meitou.json',
      lang: 'json',
      code: pluginManifestCode,
    },
    {
      type: 'heading',
      id: 'backups',
      text: 'Save backups and shutdown safety',
    },
    {
      type: 'paragraph',
      text: 'The server autosaves every 10 minutes of unpaused play as `autosave0`–`autosave2` under `/data/save/`. A plain `docker stop` or `docker compose stop` sends SIGTERM and the server exits at once with code 143 without saving, so anything since the last autosave is lost. Before maintenance, run `save` and then `stop` through Source RCON or the web dashboard Server tab; `stop` saves the world as `shutdown` and exits cleanly. Back up the whole `/data` folder (`save/`, `meitou.server.json`, `plugins/`, settings) so restores keep config and mods.',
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
      text: 'The container entrypoint does not add a graceful save on SIGTERM. A plain `docker compose stop` exits with code 143 and loses progress since the last autosave (`autosave0`–`autosave2`). Always trigger `save` followed by `stop` via RCON or the web dashboard, wait for the process to exit, and only then archive or stop the container for updates.',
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
      text: 'Size the host in the [Kenshi RAM & CPU Calculator](/en/kenshi/ram-calculator/), tune memory-heavy rules in the [meitou.server.json Generator](/en/kenshi/config-generator/), add restart and memory limits with the [Start Script & Docker Generator](/en/kenshi/start-script-generator/) and open only UDP 27015 using the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=kenshi).',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Стабильность мультиплеерного сервера Kenshi зависит от того, какая часть мира симулируется одновременно. MeitouClient запускает полную симуляцию фракций, ИИ, путей и экономики для каждой загруженной зоны на сервере с масштабированием под несколько игроков. Сервер держат стабильными RAM, быстрые ядра CPU, NVMe для сохранений и одинаковые моды у всех клиентов. Этот гайд поможет рассчитать хост, понять нагрузку зон и отрядов, настроить синхронизацию модов через Meitou Launcher и безопасные бэкапы.',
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
      text: 'Откройте [калькулятор RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/) со своими числом игроков, разбросом зон, размером модпака и ОС, чтобы получить план с оценкой vCPU и NVMe. Оставляйте 15–20% запаса RAM на запись сохранений, логи и накладные расходы контейнера.',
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
      type: 'paragraph',
      text: '**Флаги очереди и производительности:** `--join-rate`, `--max-queue`, `--pause-when-empty` и `--slowshift` управляют темпом входа и скоростью симуляции; `--adaptive-send-rate` и `--send-rate` настраивают полосу репликации; `--sim-threads`, `--pin-cores`, `--huge-pages`, `--nav-prebake`, `--nav-prebake-radius`, `--nav-background-rebuild`, `--ragdoll-proxy` и `--animation-proxy` управляют потоками CPU, предрасчётом навигации и прокси репликации.',
    },
    {
      type: 'heading',
      id: 'mod-sync',
      text: 'Синхронизация модов через Meitou Launcher и серверные плагины',
    },
    {
      type: 'paragraph',
      text: 'Сервер читает порядок загрузки из `/kenshi/data/mods.cfg`. В upstream `v0.53.0` проверка модов (parity) сравнивает одинаковый манифест модов на обеих сторонах: клиент, чей список модов отличается от манифеста сервера, получает отказ, а плагины с `"serverOnly": true` исключены из parity. На клиентах устанавливайте и обновляйте сборку игры и моды через **Meitou Launcher** (релизы на GitHub-странице MeitouClient), держите те же версии модов и порядок загрузки, что и на сервере, и обновляйте обе стороны в один день. После обновления MeitouClient читайте примечания к релизу — изменения сетевого протокола обычно требуют обновить и клиент, и сервер; фиксируйте образ сервера на релизном теге вроде `:0.53.0`, пока все клиенты не обновятся.',
    },
    {
      type: 'paragraph',
      text: 'Если функция нужна только серверу (экономические помощники, инструменты модерации, боты), оформите её как **серверный код-плагин** в `/data/plugins/<PluginName>/` с манифестом `meitou.json`, где обязательны `id`, `apiVersion`, `assemblies`, `entry` и `serverOnly`:',
    },
    {
      type: 'code',
      filename: 'meitou.json',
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
      text: 'Сервер автосохраняется каждые 10 минут непаузной игры в `autosave0`–`autosave2` в `/data/save/`. Обычный `docker stop` или `docker compose stop` посылает SIGTERM, и сервер завершается сразу с кодом 143 без сохранения, так что прогресс с последнего автосохранения теряется. Перед обслуживанием выполните `save`, затем `stop` через Source RCON или вкладку Server веб-дашборда; `stop` сохраняет мир как `shutdown` и корректно завершает работу. Копируйте всю папку `/data` (`save/`, `meitou.server.json`, `plugins/`, настройки), чтобы при восстановлении сохранились конфиг и моды.',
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
      text: 'Entrypoint контейнера не делает корректное сохранение при SIGTERM. Обычный `docker compose stop` завершается с кодом 143 и теряет прогресс с последнего автосохранения (`autosave0`–`autosave2`). Всегда вызывайте `save`, затем `stop` через RCON или веб-дашборд, дожидайтесь завершения процесса и только потом архивируйте или останавливайте контейнер для обновления.',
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
      text: 'Рассчитайте хост в [калькуляторе RAM и CPU для Kenshi](/ru/kenshi/ram-calculator/), настройте ресурсоёмкие правила в [генераторе meitou.server.json](/ru/kenshi/config-generator/), добавьте перезапуск и лимиты памяти в [генераторе скриптов запуска и Docker](/ru/kenshi/start-script-generator/) и откройте только UDP 27015 через [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=kenshi).',
    },
  ],
};

export default content;
