import type { GuideContent } from '../guides';

const manualInstallCode = [
  '# Stop the server first',
  'sudo systemctl stop valheim',
  '',
  '# Upload the BepInExPack_Valheim archive from Thunderstore, then:',
  'mkdir -p ~/mods && cd ~/mods',
  'unzip BepInExPack_Valheim.zip',
  'cp -a BepInExPack_Valheim/. ~/valheim-server/',
  '',
  'cd ~/valheim-server',
  'chmod +x start_server_bepinex.sh valheim_server.x86_64',
  '',
  '# Edit the last line of start_server_bepinex.sh with your name/world/password/port,',
  '# then start the server through the BepInEx launcher script:',
  './start_server_bepinex.sh',
].join('\n');

const folderCheckCode = [
  'ls ~/valheim-server/BepInEx/plugins/',
  'ls ~/valheim-server/BepInEx/config/',
  'tail -n 80 ~/valheim-server/BepInEx/LogOutput.log',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  valheim:',
  '    image: ghcr.io/community-valheim-tools/valheim-server:latest',
  '    container_name: valheim',
  '    ports:',
  '      - "2456-2457:2456-2457/udp"',
  '      # - "2458:2458/udp"  # only for mods with RPC (game port + 2)',
  '    environment:',
  '      SERVER_NAME: "SrvCraft Valheim"',
  '      WORLD_NAME: "Midgard"',
  '      SERVER_PASS: "viking123"',
  '      SERVER_PUBLIC: "true"',
  '      BEPINEX: "true"',
  '      VALHEIM_PLUS: "false"',
  '      UPDATE_IF_IDLE: "true"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./config:/config',
  '      - ./data:/opt/valheim',
  '    restart: unless-stopped',
  '    stop_grace_period: 2m',
].join('\n');

const dockerPluginCode = [
  '# Host paths (container paths in comments)',
  './config/bepinex/plugins/      # -> BepInEx/plugins',
  './config/bepinex/patchers/     # -> BepInEx/patchers',
  './config/bepinex/config/       # generated mod .cfg files',
  './config/worlds_local/         # world saves and backups',
  '',
  'docker compose restart valheim',
  'docker compose logs -f valheim',
].join('\n');

const syncCheckCode = [
  'ls ~/valheim-server/BepInEx/config/',
  'grep -RniE "serversync|lock config" ~/valheim-server/BepInEx/config/',
  '',
  '# Reopen the mod .cfg on the server, change the value,',
  '# restart the server and reconnect with a test client.',
].join('\n');

const updateCode = [
  '# 1. Announce maintenance and stop cleanly so the world saves',
  'sudo systemctl stop valheim',
  '',
  '# 2. Back up world saves, plugins and configs together',
  'tar -czf ~/valheim-backup-$(date +%F-%H%M).tar.gz \\',
  '  ~/.config/unity3d/IronGate/Valheim/worlds_local \\',
  '  ~/valheim-server/BepInEx/plugins \\',
  '  ~/valheim-server/BepInEx/config',
  '',
  '# 3. Update the dedicated server and mods to compatible versions',
  '~/steamcmd/steamcmd.sh +force_install_dir ~/valheim-server \\',
  '  +login anonymous +app_update 896660 validate +quit',
  '',
  '# 4. Start and check BepInEx log for dependency/version errors',
  'sudo systemctl start valheim',
  'tail -n 80 ~/valheim-server/BepInEx/LogOutput.log',
].join('\n');

const dockerUpdateCode = [
  'docker compose stop valheim',
  'tar -czf ~/valheim-backup-$(date +%F-%H%M).tar.gz ./config',
  'docker compose pull && docker compose up -d',
  'docker compose logs -f valheim',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Modding a Valheim dedicated server is mostly about matching versions: BepInEx injects the mod loader, Thunderstore supplies mods and dependencies, and every client usually needs the same gameplay mods as the server. This guide installs BepInExPack_Valheim on Linux or with `BEPINEX=true` in Docker, separates server-side from client-side mods, enforces configs with ServerSync and shows a safe update routine after Valheim patches.',
    },
    {
      type: 'heading',
      id: 'bepinex-pack',
      text: '1. What BepInExPack_Valheim installs',
    },
    {
      type: 'paragraph',
      text: 'BepInEx is the Unity plugin framework; `BepInExPack_Valheim` from Thunderstore packages the correct BepInEx build, Doorstop loader files and a Linux-compatible `start_server_bepinex.sh` launcher for Valheim. Install the pack first, then place individual mod DLLs in `BepInEx/plugins/` and their dependency libraries alongside them. Mods written for the wrong Valheim or BepInEx version will usually fail silently or throw errors in the BepInEx log.',
    },
    {
      type: 'list',
      items: [
        'Start with a clean vanilla server boot once to confirm the world works before adding mods.',
        'Download the latest stable `BepInExPack_Valheim` from Thunderstore manually (not a random mirror) or via the Thunderstore Mod Manager/r2modman export.',
        'Keep a text file with your exact mod list and versions so you can rebuild or roll back later.',
      ],
    },
    {
      type: 'heading',
      id: 'linux-install',
      text: '2. Install BepInEx on a Linux/SteamCMD server',
    },
    {
      type: 'paragraph',
      text: 'Stop the server, extract the archive outside the game folder and copy the *contents* of the inner `BepInExPack_Valheim/` folder into the directory that contains `valheim_server.x86_64`. Do not copy the outer folder itself. Then launch the server through `start_server_bepinex.sh` instead of your own `start_my_server.sh` (or the original `start_server.sh`) — starting `valheim_server.x86_64` directly skips the Doorstop environment variables and no mods load.',
    },
    {
      type: 'code',
      filename: 'install-bepinex-linux.sh',
      lang: 'bash',
      code: manualInstallCode,
    },
    {
      type: 'paragraph',
      text: 'After the first start, confirm that `BepInEx/plugins`, `BepInEx/config` and `BepInEx/LogOutput.log` exist. Copy mod DLLs into `BepInEx/plugins`, restart, and read the log tail for lines such as plugin load messages or missing dependency errors.',
    },
    {
      type: 'code',
      filename: 'check-bepinex.sh',
      lang: 'bash',
      code: folderCheckCode,
    },
    {
      type: 'heading',
      id: 'docker-bepinex',
      text: '3. Enable BepInEx in Docker with BEPINEX=true',
    },
    {
      type: 'paragraph',
      text: 'The `ghcr.io/community-valheim-tools/valheim-server` image manages BepInEx for you. Set `BEPINEX: "true"` (do not enable `VALHEIM_PLUS` at the same time), mount `/config` and `/opt/valheim`, and place plugins on the host under `./config/bepinex/plugins/`. The container installs/updates BepInExPack on start and syncs plugins and patchers from `/config` into the server directory. The sync is one-way, so remove a plugin from `./config/bepinex/plugins/` and restart to uninstall it.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'docker-bepinex-paths.txt',
      lang: 'text',
      code: dockerPluginCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Some mods need an extra UDP port',
      text: 'Mods that use RPC or custom networking sometimes need game port + 2 (UDP 2458 when the server runs on 2456). Open it in the container ports and host firewall only if the mod documentation asks for it.',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-generator',
    },
    {
      type: 'heading',
      id: 'mod-types',
      text: '4. Server-side vs client-side mods',
    },
    {
      type: 'paragraph',
      text: 'Classify every mod before installing it. A mod that only changes server-side spawn logic or adds admin console commands can sometimes run on the server alone. A mod that adds items, prefabs, UI, recipes, networking or patches gameplay code usually must be installed on both the server and every client, in the same version. Libraries such as Jötunn are required on both sides when another mod depends on them.',
    },
    {
      type: 'list',
      items: [
        'Server-only candidates: dedicated server utilities, admin/dev command helpers, some spawn or save-management plugins. Confirm in the mod description — many “server-side” mods still expect clients to have the library or accept the network hash.',
        'Both sides (most common): content mods, new items/buildings, gameplay overhauls, UI or QoL mods, and any mod using custom RPC or assets.',
        'Client-only: purely visual or input mods (FPS unlockers, camera tweaks, local UI helpers). Do not install client-only mods on the server unless their description says they are harmless there.',
        'Config sync helpers: ServerSync is compiled into many mods; a separate plugin such as ServerConfigSync can enforce configs for mods that lack built-in sync, but it must also be installed on clients.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Mismatched mod versions cause join failures',
      text: 'Keep the server and clients on the same BepInExPack build and the same mod versions. After updating one side, update the other before opening the server. Crossplay with Xbox/Microsoft Store clients is usually incompatible with BepInEx mods, so plan a Steam-only modded server if mods are required.',
    },
    {
      type: 'heading',
      id: 'serversync',
      text: '5. Enforce mod configs with ServerSync',
    },
    {
      type: 'paragraph',
      text: 'Many Valheim mods integrate ServerSync: the server sends its config values to clients when they connect, overriding the client’s local `.cfg` for the session when locking is enabled. Edit the mod’s `.cfg` on the server while it is stopped (or edit and restart), make sure the ServerSync lock option for that mod is enabled if it exposes one, then join with a test client and verify the in-game value matches the server.',
    },
    {
      type: 'code',
      filename: 'find-mod-configs.sh',
      lang: 'bash',
      code: syncCheckCode,
    },
    {
      type: 'list',
      items: [
        'Inspect generated config files under `BepInEx/config/` on Linux or `/config/bepinex/config/` in Docker after the first boot.',
        'ServerSync-enabled mods usually expose a lock or “sync from server” option in their config; enable it so clients cannot keep a different value.',
        'For mods without built-in sync, install `ServerConfigSync` on the server and clients — it pushes server BepInEx config values while connected without editing the player’s files permanently.',
        'Always test config sync with a clean client profile that has default config values before announcing changes.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Configs are part of your backup',
      text: 'Back up `BepInEx/config/` (and the Docker `/config/bepinex/config/` folder) together with the world. Restoring a world with different config values can change drop rates, combat balance or save behavior unexpectedly.',
    },
    {
      type: 'heading',
      id: 'safe-updates',
      text: '6. Update mods safely after a Valheim patch',
    },
    {
      type: 'paragraph',
      text: 'A Valheim update can break BepInEx or mod DLLs until authors release compatible builds. Never update the server while players are online and never update mods without a fresh world backup. Stop the server cleanly so it saves and exits, archive the world folder plus plugins and configs, update the game server and mods, then start and read the BepInEx log before inviting players back.',
    },
    {
      type: 'code',
      filename: 'safe-update-linux.sh',
      lang: 'bash',
      code: updateCode,
    },
    {
      type: 'code',
      filename: 'safe-update-docker.sh',
      lang: 'bash',
      code: dockerUpdateCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Announce a maintenance window and stop the server cleanly so Valheim finishes its final save.',
        'Back up the entire `worlds_local` directory (or `./config/worlds_local` in Docker; not `worlds/`, which is the Steam client cloud-saves folder), `BepInEx/plugins` and `BepInEx/config` with a timestamp.',
        'Update the Valheim dedicated server first, then update BepInExPack and each mod to versions the authors mark compatible with the new patch.',
        'Start the server once without players, watch the BepInEx log and join with a clean client to check for missing dependencies or world conversion errors.',
        'If the server crashes or the world fails to load, stop it, restore the backup archive and the previous plugin set — do not keep starting a broken modded world over and over.',
        'For Valheim 1.0 world-folder saves, never delete or replace individual chunk files while testing; restore or copy the whole world folder.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Do not mix world saves and mod versions across rollbacks',
      text: 'After a failed mod update, restore both the world backup and the exact plugin/config backup from before the update. A new mod version may have already changed the world or player data, so rolling back only the DLLs can leave the save inconsistent.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '7. Modded server checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Install `BepInExPack_Valheim` manually on Linux and launch with `start_server_bepinex.sh`, or set `BEPINEX=true` in Docker and use `./config/bepinex/plugins/`.',
        'Classify every mod as server-only, both-sides or client-only; install libraries such as Jötunn on both sides.',
        'Enable ServerSync lock options where available and test with a clean client profile.',
        'Keep an exact mod/version list and back up world saves plus BepInEx configs before every update.',
        'After each Valheim patch, update only to compatible mod builds and inspect `BepInEx/LogOutput.log` before opening the server.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Моддинг выделенного сервера Valheim — это в первую очередь про совпадение версий: BepInEx внедряет загрузчик модов, Thunderstore поставляет моды и зависимости, а клиентам обычно нужны те же игровые моды, что и серверу. В этом руководстве установим BepInExPack_Valheim на Linux или через `BEPINEX=true` в Docker, разделим серверные и клиентские моды, закрепим конфиги через ServerSync и покажем безопасное обновление после патчей Valheim.',
    },
    {
      type: 'heading',
      id: 'bepinex-pack',
      text: '1. Что устанавливает BepInExPack_Valheim',
    },
    {
      type: 'paragraph',
      text: 'BepInEx — это фреймворк плагинов Unity; `BepInExPack_Valheim` из Thunderstore упаковывает нужную сборку BepInEx, файлы загрузчика Doorstop и Linux-совместимый скрипт `start_server_bepinex.sh` для Valheim. Сначала установите пакет, затем кладите DLL модов в `BepInEx/plugins/`, а библиотеки-зависимости рядом с ними. Моды под неверную версию Valheim или BepInEx обычно тихо не работают или сыпят ошибки в логе BepInEx.',
    },
    {
      type: 'list',
      items: [
        'Сначала один раз чисто запустите ванильный сервер и убедитесь, что мир работает, и только потом добавляйте моды.',
        'Скачайте свежий стабильный `BepInExPack_Valheim` с Thunderstore вручную (не с случайного зеркала) или через экспорт Thunderstore Mod Manager/r2modman.',
        'Храните текстовый список точных модов и версий, чтобы позже можно было собрать сервер заново или откатиться.',
      ],
    },
    {
      type: 'heading',
      id: 'linux-install',
      text: '2. Установка BepInEx на Linux/SteamCMD-сервер',
    },
    {
      type: 'paragraph',
      text: 'Остановите сервер, распакуйте архив вне папки игры и скопируйте *содержимое* внутренней папки `BepInExPack_Valheim/` в каталог, где лежит `valheim_server.x86_64`. Не копируйте саму внешнюю папку. Затем запускайте сервер через `start_server_bepinex.sh`, а не свой `start_my_server.sh` (или оригинальный `start_server.sh`) — прямой запуск `valheim_server.x86_64` пропускает переменные окружения Doorstop, и моды не загрузятся.',
    },
    {
      type: 'code',
      filename: 'install-bepinex-linux.sh',
      lang: 'bash',
      code: manualInstallCode,
    },
    {
      type: 'paragraph',
      text: 'После первого запуска убедитесь, что появились `BepInEx/plugins`, `BepInEx/config` и `BepInEx/LogOutput.log`. Скопируйте DLL модов в `BepInEx/plugins`, перезапустите сервер и посмотрите хвост лога на сообщения о загрузке плагинов или ошибках отсутствующих зависимостей.',
    },
    {
      type: 'code',
      filename: 'check-bepinex.sh',
      lang: 'bash',
      code: folderCheckCode,
    },
    {
      type: 'heading',
      id: 'docker-bepinex',
      text: '3. Включаем BepInEx в Docker через BEPINEX=true',
    },
    {
      type: 'paragraph',
      text: 'Образ `ghcr.io/community-valheim-tools/valheim-server` сам управляет BepInEx. Задайте `BEPINEX: "true"` (не включайте одновременно `VALHEIM_PLUS`), смонтируйте `/config` и `/opt/valheim` и кладите плагины на хосте в `./config/bepinex/plugins/`. Контейнер устанавливает и обновляет BepInExPack при старте и синхронизирует плагины и патчеры из `/config` в каталог сервера. Синхронизация односторонняя: чтобы удалить плагин, уберите его из `./config/bepinex/plugins/` и перезапустите контейнер.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'docker-bepinex-paths.txt',
      lang: 'text',
      code: dockerPluginCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Некоторым модам нужен дополнительный UDP-порт',
      text: 'Моды с RPC или собственным сетевым обменом иногда требуют игровой порт + 2 (UDP 2458, если сервер работает на 2456). Открывайте его в портах контейнера и файрволе хоста, только если документация мода об этом просит.',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-generator',
    },
    {
      type: 'heading',
      id: 'mod-types',
      text: '4. Серверные и клиентские моды',
    },
    {
      type: 'paragraph',
      text: 'Определите тип каждого мода до установки. Мод, меняющий только серверный спавн или добавляющий админ-команды консоли, иногда может работать только на сервере. Мод, добавляющий предметы, префабы, интерфейс, рецепты, сетевой обмен или патчащий игровой код, обычно нужно ставить и на сервер, и на каждый клиент одной и той же версии. Библиотеки вроде Jötunn нужны с обеих сторон, если от них зависит другой мод.',
    },
    {
      type: 'list',
      items: [
        'Кандидаты только на сервер: утилиты выделенного сервера, помощники админ-/dev-команд, некоторые плагины спавна или управления сохранениями. Проверяйте описание — многие «серверные» моды всё равно ждут библиотеку у клиентов или проверяют сетевой хэш.',
        'Обе стороны (чаще всего): контентные моды, новые предметы и постройки, геймплейные переработки, UI/QoL-моды и всё, что использует собственные RPC или ресурсы.',
        'Только клиент: чисто визуальные моды или моды управления (разблокировка FPS, камера, локальный UI). Не ставьте клиентские моды на сервер, если в описании не сказано, что там они безвредны.',
        'Помощники синхронизации конфигов: ServerSync встроен во многие моды; отдельный плагин вроде ServerConfigSync может закрепить конфиги модов без встроенной синхронизации, но его тоже нужно ставить клиентам.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Разные версии модов ломают подключение',
      text: 'Держите сервер и клиентов на одной сборке BepInExPack и одних версиях модов. После обновления одной стороны обновите другую до открытия сервера. Кроссплей с Xbox/Microsoft Store обычно несовместим с модами BepInEx, поэтому для модового сервера планируйте Steam-only аудиторию.',
    },
    {
      type: 'heading',
      id: 'serversync',
      text: '5. Закрепление конфигов модов через ServerSync',
    },
    {
      type: 'paragraph',
      text: 'Многие моды Valheim интегрируют ServerSync: сервер отправляет клиентам свои значения конфига при подключении и при включённой блокировке перекрывает локальный `.cfg` клиента на время сессии. Редактируйте `.cfg` мода на сервере при остановленном сервере (или правьте и перезапускайте), включите опцию блокировки ServerSync, если мод её предоставляет, затем зайдите тестовым клиентом и убедитесь, что значение в игре совпадает с серверным.',
    },
    {
      type: 'code',
      filename: 'find-mod-configs.sh',
      lang: 'bash',
      code: syncCheckCode,
    },
    {
      type: 'list',
      items: [
        'Смотрите сгенерированные конфиги в `BepInEx/config/` на Linux или `/config/bepinex/config/` в Docker после первого запуска.',
        'Моды с ServerSync обычно предлагают опцию блокировки или «синхронизировать с сервера»; включите её, чтобы клиенты не могли оставить другое значение.',
        'Для модов без встроенной синхронизации установите `ServerConfigSync` на сервер и клиентов — он передаёт серверные значения BepInEx-конфигов на время подключения, не меняя файлы игрока навсегда.',
        'Всегда проверяйте синхронизацию конфигов на чистом профиле клиента со значениями по умолчанию до объявления изменений.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Конфиги — часть вашего бэкапа',
      text: 'Копируйте `BepInEx/config/` (и папку `/config/bepinex/config/` в Docker) вместе с миром. Восстановление мира с другими значениями конфигов может неожиданно изменить дроп, баланс боя или поведение сохранений.',
    },
    {
      type: 'heading',
      id: 'safe-updates',
      text: '6. Безопасное обновление модов после патча Valheim',
    },
    {
      type: 'paragraph',
      text: 'Обновление Valheim может сломать BepInEx или DLL модов, пока авторы не выпустят совместимые сборки. Никогда не обновляйте сервер при онлайн-игроках и не обновляйте моды без свежего бэкапа мира. Остановите сервер корректно, чтобы он сохранился и завершился, заархивируйте папку мира вместе с плагинами и конфигами, обновите игровой сервер и моды, затем запустите и прочитайте лог BepInEx до возвращения игроков.',
    },
    {
      type: 'code',
      filename: 'safe-update-linux.sh',
      lang: 'bash',
      code: updateCode,
    },
    {
      type: 'code',
      filename: 'safe-update-docker.sh',
      lang: 'bash',
      code: dockerUpdateCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Объявите окно обслуживания и остановите сервер корректно, чтобы Valheim успел сделать финальное сохранение.',
        'Сделайте архив с меткой времени из всей папки `worlds_local` (или `./config/worlds_local` в Docker; не `worlds/` — это папка облачных сохранений клиента Steam), `BepInEx/plugins` и `BepInEx/config`.',
        'Сначала обновите выделенный сервер Valheim, затем BepInExPack и каждый мод до версий, которые авторы отметили совместимыми с новым патчем.',
        'Запустите сервер без игроков, следите за логом BepInEx и зайдите чистым клиентом, чтобы проверить отсутствие ошибок зависимостей и конвертации мира.',
        'Если сервер падает или мир не загружается, остановите его, восстановите архив бэкапа и прежний набор плагинов — не запускайте сломанный модовый мир по кругу.',
        'Для папок мира Valheim 1.0 не удаляйте и не заменяйте отдельные chunk-файлы при тестах; восстанавливайте или копируйте папку мира целиком.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Не смешивайте сохранения и версии модов при откате',
      text: 'После неудачного обновления модов восстанавливайте одновременно бэкап мира и точный бэкап плагинов/конфигов до обновления. Новая версия мода могла уже изменить мир или данные игроков, поэтому откат только DLL может оставить сохранение в несогласованном состоянии.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '7. Чек-лист модового сервера',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Установите `BepInExPack_Valheim` вручную на Linux и запускайте через `start_server_bepinex.sh` или задайте `BEPINEX=true` в Docker и используйте `./config/bepinex/plugins/`.',
        'Классифицируйте каждый мод как серверный, двусторонний или клиентский; библиотеки вроде Jötunn ставьте на обе стороны.',
        'Включайте опции блокировки ServerSync, где они есть, и проверяйте на чистом профиле клиента.',
        'Храните точный список модов/версий и делайте бэкап мира и конфигов BepInEx перед каждым обновлением.',
        'После каждого патча Valheim обновляйтесь только до совместимых сборок модов и проверяйте `BepInEx/LogOutput.log` до открытия сервера.',
      ],
    },
  ],
};

export default content;
