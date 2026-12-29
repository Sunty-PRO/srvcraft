import type { GuideContent } from '../guides';

const adoptiumRepoSetup = [
  'sudo apt update',
  'sudo apt install -y wget apt-transport-https gpg',
  'wget -qO - https://packages.adoptium.net/artifactory/api/gpg/key/public | gpg --dearmor | sudo tee /etc/apt/trusted.gpg.d/adoptium.gpg > /dev/null',
  'echo "deb https://packages.adoptium.net/artifactory/deb $(awk -F= \'/^VERSION_CODENAME/{print$2}\' /etc/os-release) main" | sudo tee /etc/apt/sources.list.d/adoptium.list',
  'sudo apt update',
].join('\n');

const installJavaCode = [
  adoptiumRepoSetup,
  'sudo apt install -y temurin-25-jre',
  'java -version',
].join('\n');

const installJavaLegacyCode = [
  adoptiumRepoSetup,
  'sudo apt install -y temurin-21-jre',
  'java -version',
].join('\n');

const serverPropertiesCode = ['view-distance=8', 'simulation-distance=6'].join('\n');

const worldDefaultsCode = [
  'chunks:',
  '  autosave:',
  '    max-auto-save-chunks-per-tick: 8',
  '  delay-chunk-unloads-by: 10s',
  '  prevent-moving-into-unloaded-chunks: true',
  '',
  'entities:',
  '  spawning:',
  '    per-player-mob-spawns: true',
  '',
  'environment:',
  '  optimize-explosions: true',
  '',
  'hopper:',
  '  disable-hopper-move-event: false',
  '',
  'misc:',
  '  redstone-implementation: ALTERNATE_CURRENT',
].join('\n');

const startShCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'cd "$(dirname "$0")"',
  '',
  '# Paper 26.1+ on Java 25. For legacy Paper 1.20-1.21.11 on Java 21,',
  '# remove -XX:+UseCompactObjectHeaders and install temurin-21-jre instead.',
  '# PaperMC recommends 6-10 GB RAM even for small servers; lower the heap only for tests.',
  'exec java -Xms6G -Xmx6G \\',
  '  -XX:+AlwaysPreTouch -XX:+DisableExplicitGC -XX:+PerfDisableSharedMem \\',
  '  -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1HeapRegionSize=8M \\',
  '  -XX:G1MaxNewSizePercent=40 -XX:G1MixedGCCountTarget=4 \\',
  '  -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1NewSizePercent=30 \\',
  '  -XX:G1RSetUpdatingPauseTimePercent=5 -XX:G1ReservePercent=20 \\',
  '  -XX:InitiatingHeapOccupancyPercent=15 -XX:MaxTenuringThreshold=1 \\',
  '  -XX:SurvivorRatio=32 -XX:+UseCompactObjectHeaders \\',
  '  -Dusing.aikars.flags=https://mcflags.emc.gs -Daikars.new.flags=true \\',
  '  -jar paper.jar --nogui',
].join('\n');

const sparkCommandsCode = [
  'spark profiler start',
  '# wait 5-10 minutes while players are online',
  'spark profiler stop',
  'spark tps',
  'spark health',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Most lag on a Paper 26.1+ (or legacy 1.20–1.21.11) server is not solved by lowering one number. The tick loop handles chunk simulation, mob AI, block ticks, hoppers and redstone on the main thread, while chunk loading, networking and garbage collection run around it. Measure first with spark, then tune only the knobs that match the bottleneck — and keep the farms your players actually built.',
    },
    {
      type: 'heading',
      id: 'how-paper-lag-works',
      text: 'How Paper lag actually works',
    },
    {
      type: 'paragraph',
      text: 'Three different limits get mixed up constantly: `view-distance` (what clients receive), `simulation-distance` (what the server ticks) and heap / GC health (how smoothly Java runs the tick loop). A server with 10 players and a 200-tick GC pause will feel worse than a server with 40 players and a clean G1GC profile.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Measure before you cut',
      text: 'Run `spark profiler start` during a busy hour, wait 5–10 minutes, run `spark profiler stop` and open the report link. Lowering `simulation-distance` blindly is the fastest way to break farms while chasing a bottleneck that may actually be GC or entity count.',
    },
    {
      type: 'heading',
      id: 'java-25',
      text: '1. Run Paper 26.1+ on Java 25 (legacy 1.20–1.21.11 on Java 21)',
    },
    {
      type: 'paragraph',
      text: 'Paper 26.1+ requires Java 25. Legacy Paper 1.20–1.21.11 requires Java 21. Use Eclipse Temurin 25 (`temurin-25-jre`) for the current branch, or `temurin-21-jre` for legacy Paper; the JRE is enough to run the server and the JDK is handy if you want to profile it. Install it from Adoptium’s repository and confirm the runtime that actually launches the JAR with `java -version`.',
    },
    {
      type: 'code',
      filename: 'install-java25.sh',
      lang: 'bash',
      code: installJavaCode,
    },
    {
      type: 'paragraph',
      text: 'For legacy Paper 1.20–1.21.11 on Java 21, install `temurin-21-jre` from the same Adoptium repository:',
    },
    {
      type: 'code',
      filename: 'install-java21-legacy.sh',
      lang: 'bash',
      code: installJavaLegacyCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Never install -headless Java packages',
      text: 'Use `temurin-25-jre` (or `temurin-21-jre` for legacy Paper) — do not install a `-headless` package such as `openjdk-25-jre-headless`. Minecraft may fail at startup because desktop/AWT classes are missing even with `--nogui`.',
    },
    {
      type: 'paragraph',
      text: 'The last line should report `openjdk version "25..."` from Temurin (or `"21..."` for legacy Paper). If it still shows Java 17, the service is picking up another `JAVA_HOME` or an old default; point your start script or systemd unit at the Temurin 25 (or 21) binary explicitly.',
    },
    {
      type: 'heading',
      id: 'view-vs-simulation',
      text: '2. view-distance vs simulation-distance: cut the right one',
    },
    {
      type: 'paragraph',
      text: '`view-distance` controls how many chunks are sent to each client. It affects bandwidth, client FPS and chunk generation, but a high view distance does not automatically mean more mob AI or redstone work. `simulation-distance` controls how many chunks around each player are actually ticked by the server: mob spawning, random ticks (crops, ice, leaves), redstone, hoppers and farm logic. That is the number that costs CPU — and the one that can silently break farms if lowered too far.',
    },
    {
      type: 'code',
      filename: 'server.properties',
      lang: 'properties',
      code: serverPropertiesCode,
    },
    {
      type: 'paragraph',
      text: 'On a small VPS or a 10-player survival world, `view-distance=8` with `simulation-distance=6–8` is a common safe range. If players rely on mob farms, keep `simulation-distance` high enough that the farm chunks plus their spawn/despawn perimeter stay simulated — usually 8–10. Setting it to 4 while running an iron or raid farm will simply stop the farm from working. Raise `view-distance` only when players ask for more visibility, and remember every extra chunk also costs RAM and chunk-generation time.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Farms stop before TPS improves',
      text: 'Mob spawners, iron farms, raid farms and crop farms depend on simulated chunks. Test with your actual farms after changing `simulation-distance`; lowering it from 10 to 4 can save CPU and still destroy the reason players play on your server.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-properties',
    },
    {
      type: 'heading',
      id: 'world-defaults',
      text: '3. Safe config/paper-world-defaults.yml settings',
    },
    {
      type: 'paragraph',
      text: 'In Paper 1.20–1.21.11 and 26.1+, world defaults live in `config/paper-world-defaults.yml` inside the server directory, next to `config/paper-global.yml`. Global settings in `config/paper-global.yml` are configured separately, and the old root-level `paper.yml` is no longer read. Stop the server, back up the file, then merge only the keys you need. The settings below are Paper-only optimizations that preserve vanilla behavior for normal redstone and mob farms.',
    },
    {
      type: 'code',
      filename: 'config/paper-world-defaults.yml',
      lang: 'yaml',
      code: worldDefaultsCode,
    },
    {
      type: 'list',
      items: [
        '`misc.redstone-implementation: ALTERNATE_CURRENT` uses Paper’s faster wire and power update engine while preserving vanilla behavior for normal doors, pistons, clocks and farms. It is the safe upgrade over `VANILLA`; `EIGENCRAFT` is faster but can change update ordering and break very specific contraptions.',
        '`entities.spawning.per-player-mob-spawns: true` is the current Paper default and scales mob caps with online players instead of tying them to loaded chunks, which gives fairer spawning on small and medium servers without nerfing the vanilla mob cap.',
        '`environment.optimize-explosions: true` uses a cheaper explosion calculation with the same visible result — safe for TNT, creepers and blast chambers.',
        '`chunks.autosave.max-auto-save-chunks-per-tick: 8` spreads chunk saving across more ticks instead of writing a burst in one tick. `24` is the Paper default; `8` is a common low-latency value for busy worlds.',
        '`chunks.prevent-moving-into-unloaded-chunks: true` blocks entities from stepping into unloaded chunks and triggering synchronous chunk loads, which prevents a classic lag-spike source.',
        'Leave `hopper.disable-hopper-move-event: false` unless you know no plugin listens to hopper events. Turning it on can break sorting systems and plugins that hook hopper transfers.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Merge, don’t bulldoze',
      text: 'Paper regenerates missing defaults on start, but overwriting a mature file can wipe per-world overrides or plugin-tuned values. Back up `config/paper-world-defaults.yml`, merge these sections, and restart instead of using `/reload`.',
    },
    {
      type: 'toolCard',
      toolSlug: 'paper-optimizer',
    },
    {
      type: 'heading',
      id: 'aikar-flags',
      text: '4. Aikar’s flags in start.sh',
    },
    {
      type: 'paragraph',
      text: 'Aikar’s flags tune G1GC to keep pause times short on Minecraft’s allocation-heavy workload. PaperMC’s current profile is a single set of flags (no separate under-12 GB / 12+ GB switch): `G1HeapRegionSize=8M`, `G1NewSizePercent=30`, `G1MaxNewSizePercent=40`, `G1ReservePercent=20` and `InitiatingHeapOccupancyPercent=15`. On Paper 26.1+ with Java 25 it adds `-XX:+UseCompactObjectHeaders`; legacy Paper 1.20–1.21.11 on Java 21 omits that flag. Older flags such as `-XX:+ParallelRefProcEnabled` and `-XX:G1HeapWastePercent=5` are not part of the current profile. Keep `-Xms` and `-Xmx` equal, and leave 1–1.5 GB for the OS and JVM overhead — PaperMC recommends at least 6–10 GB RAM even for a small server.',
    },
    {
      type: 'code',
      filename: 'start.sh',
      lang: 'bash',
      code: startShCode,
    },
    {
      type: 'paragraph',
      text: 'The same flags work for 12 GB+ heaps: do not switch to old region-size or new-gen percentages. Small 1–2 GB servers are only suitable for tests; do not copy 8 GB flags onto a 2 GB VPS without lowering `-Xms`/`-Xmx` and leaving OS headroom.',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script',
    },
    {
      type: 'heading',
      id: 'spark-profiler',
      text: '5. Diagnose with /spark profiler',
    },
    {
      type: 'paragraph',
      text: 'spark is the standard profiler for Paper, Purpur and Spigot. Run it from the console or as an operator in-game, capture a representative busy period, then read the tick breakdown and GC section of the report.',
    },
    {
      type: 'code',
      filename: 'server console',
      lang: 'bash',
      code: sparkCommandsCode,
    },
    {
      type: 'list',
      items: [
        'Look at the top-level tick breakdown first: entity ticking, chunk work, hopper and redstone, and player movement.',
        'If the report shows long GC pauses or the old generation filling constantly, fix heap sizing and flags before nerfing world settings.',
        'When lag is spiky, use `spark profiler start --only-ticks-over 100` or `spark profiler start --timeout 300` so the report focuses on slow ticks.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      text: 'Change one group of settings at a time. After each edit, restart, run spark under the same player load and record MSPT (milliseconds per tick). Under 50 ms keeps you at 20 TPS; sustained time above 50 ms means the server is dropping ticks.',
    },
    {
      type: 'heading',
      id: 'safe-change-checklist',
      text: '6. Safe change checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Back up the world, plugins and configs offline after `save-all flush` / `stop` before touching `server.properties` or `paper-world-defaults.yml`.',
        'Fix Java first: Temurin 25 for Paper 26.1+ (Temurin 21 for legacy 1.20–1.21.11), never a `-headless` package, `-Xms = -Xmx`, and a heap sized from recommended RAM minus 1–1.5 GB.',
        'Set `view-distance` for client visibility and `simulation-distance` for tick load; keep farm chunks inside simulation range.',
        'Apply `ALTERNATE_CURRENT`, `optimize-explosions`, `per-player-mob-spawns: true` and `max-auto-save-chunks-per-tick` in `config/paper-world-defaults.yml`.',
        'Restart the server, check startup logs for config errors, then test farms and run spark under real load.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Purpur and other Paper forks keep the same `paper-world-defaults.yml` layout, so these settings carry over. If you later need more aggressive caps, tune `bukkit.yml` spawn-limits and `spigot.yml` activation ranges deliberately — those are the knobs that actually touch farm rates, while the Paper settings above are mostly free wins.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Большинство лагов на сервере Paper 26.1+ (или legacy 1.20–1.21.11) не лечится снижением одного числа. Основной цикл тиков обрабатывает симуляцию чанков, ИИ мобов, тики блоков, воронки и редстоун в главном потоке, а загрузка чанков, сеть и сборка мусора работают вокруг него. Сначала измерьте проблему через spark, затем крутите только те параметры, которые соответствуют узкому месту, — и сохраняйте фермы, которые построили игроки.',
    },
    {
      type: 'heading',
      id: 'how-paper-lag-works',
      text: 'Как на самом деле возникают лаги Paper',
    },
    {
      type: 'paragraph',
      text: 'Постоянно путают три разных ограничения: `view-distance` (что получают клиенты), `simulation-distance` (что тикает сервер) и состояние heap / GC (насколько плавно Java выполняет цикл тиков). Сервер с 10 игроками и паузой GC на 200 тиков будет ощущаться хуже, чем сервер с 40 игроками и чистым профилем G1GC.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Сначала измерьте, потом режьте',
      text: 'Запустите `spark profiler start` в час пик, подождите 5–10 минут, выполните `spark profiler stop` и откройте ссылку с отчётом. Слепое снижение `simulation-distance` — самый быстрый способ сломать фермы, гоняясь за узким местом, которым может оказаться GC или количество сущностей.',
    },
    {
      type: 'heading',
      id: 'java-25',
      text: '1. Запускайте Paper 26.1+ на Java 25 (legacy 1.20–1.21.11 на Java 21)',
    },
    {
      type: 'paragraph',
      text: 'Paper 26.1+ требует Java 25. Legacy Paper 1.20–1.21.11 требует Java 21. Используйте Eclipse Temurin 25 (`temurin-25-jre`) для текущей ветки или `temurin-21-jre` для legacy Paper; для запуска сервера достаточно JRE, а JDK пригодится, если хотите профилировать процесс. Установите его из репозитория Adoptium и проверьте, какая версия реально запускает JAR, командой `java -version`.',
    },
    {
      type: 'code',
      filename: 'install-java25.sh',
      lang: 'bash',
      code: installJavaCode,
    },
    {
      type: 'paragraph',
      text: 'Для legacy Paper 1.20–1.21.11 на Java 21 установите `temurin-21-jre` из того же репозитория Adoptium:',
    },
    {
      type: 'code',
      filename: 'install-java21-legacy.sh',
      lang: 'bash',
      code: installJavaLegacyCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Никогда не ставьте -headless-пакеты Java',
      text: 'Используйте `temurin-25-jre` (или `temurin-21-jre` для legacy Paper) — не ставьте `-headless`-пакет вроде `openjdk-25-jre-headless`. Minecraft может не запуститься из-за отсутствующих desktop/AWT-классов даже с `--nogui`.',
    },
    {
      type: 'paragraph',
      text: 'Последняя строка должна показать `openjdk version "25..."` от Temurin (или `"21..."` для legacy Paper). Если всё ещё отображается Java 17, сервис использует другой `JAVA_HOME` или старую версию по умолчанию — явно укажите путь к бинарнику Temurin 25 (или 21) в скрипте запуска или systemd-юните.',
    },
    {
      type: 'heading',
      id: 'view-vs-simulation',
      text: '2. view-distance и simulation-distance: что снижать',
    },
    {
      type: 'paragraph',
      text: '`view-distance` определяет, сколько чанков отправляется каждому клиенту. Он влияет на трафик, FPS клиента и генерацию чанков, но высокий радиус видимости сам по себе не означает больше работы ИИ мобов или редстоуна. `simulation-distance` определяет, сколько чанков вокруг каждого игрока реально тикает сервер: спавн мобов, случайные тики (урожай, лёд, листва), редстоун, воронки и логика ферм. Именно этот параметр нагружает CPU — и именно он может незаметно сломать фермы, если урезать его слишком сильно.',
    },
    {
      type: 'code',
      filename: 'server.properties',
      lang: 'properties',
      code: serverPropertiesCode,
    },
    {
      type: 'paragraph',
      text: 'На небольшом VPS или в мире на 10 игроков `view-distance=8` вместе с `simulation-distance=6–8` — распространённый безопасный диапазон. Если игроки пользуются моб-фермами, держите `simulation-distance` достаточным, чтобы чанки фермы вместе с периметром спавна и деспавна оставались в симуляции, — обычно 8–10. Значение 4 при работающей ферме железа или рейд-ферме просто остановит её. Поднимайте `view-distance` только по запросу игроков и помните, что каждый лишний чанк стоит RAM и времени генерации.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Фермы ломаются раньше, чем растёт TPS',
      text: 'Спавнеры, фермы железа, рейд-фермы и фермы урожая зависят от симулируемых чанков. Проверяйте реальные фермы после изменения `simulation-distance`; снижение с 10 до 4 может сэкономить CPU и при этом уничтожить главный смысл сервера для игроков.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-properties',
    },
    {
      type: 'heading',
      id: 'world-defaults',
      text: '3. Безопасные настройки config/paper-world-defaults.yml',
    },
    {
      type: 'paragraph',
      text: 'В Paper 1.20–1.21.11 и 26.1+ настройки мира по умолчанию лежат в `config/paper-world-defaults.yml` в папке сервера рядом с `config/paper-global.yml`. Глобальные настройки в `config/paper-global.yml` настраиваются отдельно, а старый `paper.yml` в корне больше не читается. Остановите сервер, сделайте резервную копию файла и добавьте только нужные ключи. Настройки ниже — оптимизации самого Paper, которые сохраняют ванильное поведение обычного редстоуна и моб-ферм.',
    },
    {
      type: 'code',
      filename: 'config/paper-world-defaults.yml',
      lang: 'yaml',
      code: worldDefaultsCode,
    },
    {
      type: 'list',
      items: [
        '`misc.redstone-implementation: ALTERNATE_CURRENT` использует более быстрый движок обновления проводов и питания Paper, сохраняя ванильное поведение обычных дверей, поршней, часов и ферм. Это безопасное улучшение вместо `VANILLA`; `EIGENCRAFT` быстрее, но может менять порядок обновлений и ломать отдельные сложные механизмы.',
        '`entities.spawning.per-player-mob-spawns: true` — значение Paper по умолчанию; масштабирует лимиты мобов по числу игроков онлайн вместо привязки к загруженным чанкам, поэтому спавн честнее на малых и средних серверах без урезания ванильного лимита.',
        '`environment.optimize-explosions: true` использует более дешёвый расчёт взрывов с тем же видимым результатом — безопасно для ТНТ, криперов и взрывных камер.',
        '`chunks.autosave.max-auto-save-chunks-per-tick: 8` распределяет сохранение чанков на большее число тиков вместо записи пачкой за один тик. `24` — значение Paper по умолчанию, `8` — распространённое значение для нагруженных миров.',
        '`chunks.prevent-moving-into-unloaded-chunks: true` не даёт сущностям входить в незагруженные чанки и вызывать синхронную загрузку — это убирает классический источник всплесков лагов.',
        'Оставьте `hopper.disable-hopper-move-event: false`, если не уверены, что ни один плагин не слушает события воронок. Включение может сломать сортировщики и плагины, подписанные на перемещение предметов.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Объединяйте, а не перезаписывайте',
      text: 'Paper восстанавливает отсутствующие значения по умолчанию при старте, но перезапись зрелого файла может стереть настройки отдельных миров и значения плагинов. Сделайте копию `config/paper-world-defaults.yml`, добавьте нужные секции и перезапустите сервер вместо `/reload`.',
    },
    {
      type: 'toolCard',
      toolSlug: 'paper-optimizer',
    },
    {
      type: 'heading',
      id: 'aikar-flags',
      text: '4. Флаги Aikar в start.sh',
    },
    {
      type: 'paragraph',
      text: 'Флаги Aikar настраивают G1GC так, чтобы паузы оставались короткими при интенсивном выделении памяти в Minecraft. Актуальный профиль PaperMC — единый набор флагов без отдельного переключения для heap до 12 ГБ и 12+ ГБ: `G1HeapRegionSize=8M`, `G1NewSizePercent=30`, `G1MaxNewSizePercent=40`, `G1ReservePercent=20` и `InitiatingHeapOccupancyPercent=15`. На Paper 26.1+ с Java 25 добавляется `-XX:+UseCompactObjectHeaders`; legacy Paper 1.20–1.21.11 на Java 21 обходится без него. Устаревшие флаги вроде `-XX:+ParallelRefProcEnabled` и `-XX:G1HeapWastePercent=5` в актуальный профиль не входят. Держите `-Xms` и `-Xmx` равными и оставляйте 1–1,5 ГБ на ОС и накладные расходы JVM — PaperMC рекомендует минимум 6–10 ГБ RAM даже для небольшого сервера.',
    },
    {
      type: 'code',
      filename: 'start.sh',
      lang: 'bash',
      code: startShCode,
    },
    {
      type: 'paragraph',
      text: 'Те же флаги подходят и для heap от 12 ГБ: не возвращайте старые проценты new-gen и размер регионов. Серверы на 1–2 ГБ годятся только для тестов; не копируйте флаги для 8 ГБ на VPS с 2 ГБ без уменьшения `-Xms`/`-Xmx` и запаса для ОС.',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script',
    },
    {
      type: 'heading',
      id: 'spark-profiler',
      text: '5. Диагностика через /spark profiler',
    },
    {
      type: 'paragraph',
      text: 'spark — стандартный профилировщик для Paper, Purpur и Spigot. Запустите его из консоли или от имени оператора в игре, снимите профиль в типичный загруженный период, а затем изучите разбивку тиков и раздел GC в отчёте.',
    },
    {
      type: 'code',
      filename: 'server console',
      lang: 'bash',
      code: sparkCommandsCode,
    },
    {
      type: 'list',
      items: [
        'Сначала смотрите верхнеуровневую разбивку тиков: тики сущностей, работа с чанками, воронки и редстоун, перемещение игроков.',
        'Если в отчёте видны длинные паузы GC или постоянно заполняется old generation, исправьте размер heap и флаги, прежде чем урезать настройки мира.',
        'Если лаги идут всплесками, используйте `spark profiler start --only-ticks-over 100` или `spark profiler start --timeout 300`, чтобы отчёт фокусировался на медленных тиках.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      text: 'Меняйте одну группу настроек за раз. После каждой правки перезапускайте сервер, запускайте spark при той же нагрузке и записывайте MSPT (миллисекунды на тик). До 50 мс сервер держит 20 TPS; стабильно выше 50 мс — значит, сервер пропускает тики.',
    },
    {
      type: 'heading',
      id: 'safe-change-checklist',
      text: '6. Чек-лист безопасных изменений',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Сделайте офлайн-бэкап мира, плагинов и конфигов после `save-all flush` / `stop` перед изменением `server.properties` или `paper-world-defaults.yml`.',
        'Сначала наведите порядок с Java: Temurin 25 для Paper 26.1+ (Temurin 21 для legacy 1.20–1.21.11), не `-headless`-пакет, `-Xms = -Xmx` и heap от рекомендуемой RAM минус 1–1,5 ГБ.',
        'Задайте `view-distance` для видимости у клиентов и `simulation-distance` для нагрузки тиков; чанки ферм должны оставаться в радиусе симуляции.',
        'Примените `ALTERNATE_CURRENT`, `optimize-explosions`, `per-player-mob-spawns: true` и `max-auto-save-chunks-per-tick` в `config/paper-world-defaults.yml`.',
        'Перезапустите сервер, проверьте логи на ошибки конфигурации, затем протестируйте фермы и снимите spark под реальной нагрузкой.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Purpur и другие форки Paper используют ту же структуру `paper-world-defaults.yml`, поэтому эти настройки переносятся без изменений. Если позже понадобятся более жёсткие лимиты, осознанно настройте spawn-limits в `bukkit.yml` и activation ranges в `spigot.yml` — именно они реально влияют на скорость ферм, тогда как настройки Paper выше — в основном бесплатный выигрыш.',
    },
  ],
};

export default content;
