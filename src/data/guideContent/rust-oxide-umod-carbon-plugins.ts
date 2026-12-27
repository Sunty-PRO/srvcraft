import type { GuideContent } from '../guides';

const compareCode = [
  'Oxide (uMod)',
  '  Install: Oxide.Rust-linux.zip extracted into the Rust server folder',
  '  Plugins: oxide/plugins/*.cs (C# compiled by the server)',
  '  Catalogue: umod.org/games/rust (largest Rust plugin library)',
  '  Commands: oxide.plugins, oxide.reload, oxide.grant, oxide.group',
  '',
  'Carbon',
  '  Install: Carbon release archive from GitHub extracted into the server folder',
  '  Plugins: Carbon native plugins plus a compatibility layer for many Oxide plugins',
  '  Catalogue: carbonmod.gg and GitHub releases; smaller ecosystem',
  '  Focus: performance and faster hook/update work; always test your plugin list',
].join('\n');

const installOxideCode = [
  '# Download Oxide.Rust-linux.zip from https://umod.org/games/rust and upload it to /home/rustserver',
  'sudo systemctl stop rust',
  '',
  'cd /home/rustserver/rust-server',
  'sudo -u rustserver unzip -o /home/rustserver/Oxide.Rust-linux.zip -d /home/rustserver/rust-server',
  'sudo chown -R rustserver:rustserver /home/rustserver/rust-server',
  '',
  'sudo systemctl start rust',
  'sudo journalctl -u rust -n 120 --no-pager',
].join('\n');

const verifyOxideCode = [
  'sudo -u rustserver ls -la /home/rustserver/rust-server/oxide',
  'sudo -u rustserver ls -la /home/rustserver/rust-server/oxide/plugins',
  'sudo journalctl -u rust -n 150 --no-pager | grep -iE "oxide|error|exception"',
].join('\n');

const layoutCode = [
  '/home/rustserver/rust-server/',
  '  RustDedicated',
  '  RustDedicated_Data/          # game binaries (Oxide patches managed DLLs here)',
  '  oxide/',
  '    plugins/                   # plugin .cs files; drop here to install',
  '    config/                    # auto-generated <PluginName>.json configs',
  '    data/                      # plugin runtime data (kits, permissions, stats)',
  '    lang/                      # localization messages',
  '    logs/                      # Oxide logs',
  '  server/',
  '    srvcraft-rust/',
  '      cfg/server.cfg',
  '      *.map / *.sav / player.blueprints.*.db',
].join('\n');

const pluginCommandsCode = [
  '# Upload MyPlugin.cs to oxide/plugins, then use console/RCON commands without a leading slash',
  'oxide.plugins',
  'oxide.reload MyPlugin',
  'oxide.unload OldPlugin',
  'oxide.load MyPlugin',
  'oxide.version',
].join('\n');

const permissionsCode = [
  '# Create a VIP group and assign permissions',
  'oxide.group add vip',
  'oxide.grant group default kits.use',
  'oxide.grant group vip kits.vip',
  'oxide.grant group vip kits.cooldown.60',
  'oxide.revoke group default kits.vip',
  '',
  '# Add players to groups and inspect effective permissions',
  'oxide.usergroup add Steve vip',
  'oxide.usergroup remove Steve vip',
  'oxide.grant user Steve blueprintshare.use',
  'oxide.revoke user Steve blueprintshare.use',
  'oxide.show group vip',
  'oxide.show user Steve',
].join('\n');

const backupCode = [
  '# Stop the server cleanly before a version update or wipe',
  'sudo systemctl stop rust',
  '',
  '# Archive plugins, configs, data and permissions together',
  'sudo -u rustserver mkdir -p /home/rustserver/backups',
  'sudo -u rustserver tar -czf \\',
  '  /home/rustserver/backups/oxide-$(date -u +%F-%H%M).tar.gz \\',
  '  -C /home/rustserver/rust-server oxide/plugins oxide/config oxide/data',
].join('\n');

const updateCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'exec >> /var/log/rust-modded-update.log 2>&1',
  '',
  'STEAMCMD="/home/rustserver/steamcmd/steamcmd.sh"',
  'SERVER_DIR="/home/rustserver/rust-server"',
  'OXIDE_ZIP="/home/rustserver/Oxide.Rust-linux.zip"',
  '',
  'echo "[$(date -u +%FT%TZ)] maintenance update start"',
  'systemctl stop rust',
  '',
  '# 1. Back up plugins/config/data before changing anything',
  'sudo -u rustserver mkdir -p /home/rustserver/backups',
  'sudo -u rustserver tar -czf \\',
  '  "/home/rustserver/backups/oxide-$(date -u +%F-%H%M).tar.gz" \\',
  '  -C "$SERVER_DIR" oxide/plugins oxide/config oxide/data',
  '',
  '# 2. Update the Rust dedicated server first',
  'sudo -u rustserver "$STEAMCMD" +force_install_dir "$SERVER_DIR" \\',
  '  +login anonymous +app_update 258550 validate +quit',
  '',
  '# 3. Re-apply the Oxide build matching the new Rust version',
  'sudo -u rustserver unzip -o "$OXIDE_ZIP" -d "$SERVER_DIR"',
  'sudo chown -R rustserver:rustserver "$SERVER_DIR"',
  '',
  'systemctl start rust',
  'echo "[$(date -u +%FT%TZ)] server started; inspect Oxide logs before opening"',
].join('\n');

const updateCronCode = [
  'chmod +x /home/rustserver/update-modded-rust.sh',
  '# Do NOT auto-run this blindly on force-wipe day; run manually after Oxide and plugins release updates',
  '# 30 5 * * 5 /home/rustserver/update-modded-rust.sh',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Rust has two established server modding frameworks: Oxide (uMod), the long-standing standard with the largest plugin catalogue, and Carbon, a newer community framework focused on performance and faster updates. This guide compares them, installs `Oxide.Rust-linux.zip`, explains the `oxide/plugins`, `oxide/config` and `oxide/data` layout, sets up groups and permissions with `oxide.grant`, and gives a safe update routine for monthly forced wipes.',
    },
    {
      type: 'heading',
      id: 'oxide-vs-carbon',
      text: '1. Oxide (uMod) vs Carbon',
    },
    {
      type: 'paragraph',
      text: 'Both frameworks load server-side C# plugins without requiring players to install anything, and both patch the dedicated server at startup. Oxide is the safest choice when you depend on specific plugins from uMod and want maximum compatibility with existing configs and commands. Carbon aims for lower overhead and supports many Oxide plugins through a compatibility layer, but native behavior, hooks and plugin support can differ; test your exact plugin list before migrating a live server.',
    },
    {
      type: 'code',
      filename: 'framework comparison',
      lang: 'text',
      code: compareCode,
    },
    {
      type: 'list',
      items: [
        'Choose Oxide if you need plugins that are only published on uMod, want the `oxide.*` command set and prefer the most documented setup.',
        'Choose Carbon if you are starting fresh, want to benchmark its performance benefits and have confirmed the plugins you need work on Carbon.',
        'Vanilla Rust is still the best choice for competitive PvP servers where plugins add unfair advantages or complicate wipe updates.',
        'Never install Oxide and Carbon into the same server directory. Keep one clean server copy per framework and separate identities for testing.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Framework updates follow Rust updates',
      text: 'A Rust game update changes the server assemblies; Oxide and Carbon must publish matching builds before modded servers can run the new version. After a force wipe, update Rust first, then apply the matching framework build, then update plugins. Starting a mismatched combination can crash on boot or produce plugin errors.',
    },
    {
      type: 'heading',
      id: 'install-oxide',
      text: '2. Install Oxide.Rust-linux.zip on Linux',
    },
    {
      type: 'paragraph',
      text: 'Stop the Rust server and download `Oxide.Rust-linux.zip` from the official uMod Rust page or its release links. Upload the archive to the server, for example `/home/rustserver/Oxide.Rust-linux.zip`, and extract it directly into the directory containing `RustDedicated`. The archive overwrites managed DLLs under `RustDedicated_Data/Managed`, so never extract it while the server is running and keep a backup of a working install.',
    },
    {
      type: 'code',
      filename: 'install-oxide.sh',
      lang: 'bash',
      code: installOxideCode,
    },
    {
      type: 'paragraph',
      text: 'On first start Oxide creates its folder structure and prints version information to the server console. Confirm `oxide/plugins` and `oxide/config` exist and check the log for missing dependency or patching errors before uploading plugins.',
    },
    {
      type: 'code',
      filename: 'check-oxide.sh',
      lang: 'bash',
      code: verifyOxideCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Carbon installation is a separate path',
      text: 'For Carbon, download the official Linux release from the CarbonCommunity GitHub repository, stop the server, extract the release into a clean Rust server directory according to its release notes, then start it and verify the Carbon plugin folder. Do not mix Carbon files with an Oxide install.',
    },
    {
      type: 'heading',
      id: 'layout-plugins',
      text: '3. Directory layout and installing plugins',
    },
    {
      type: 'paragraph',
      text: 'Oxide keeps mod files separate from the game binaries so updates are easier to manage. Plugins are plain `.cs` source files; the server compiles them on load and reports errors in the console and Oxide logs. On first run a plugin generates its JSON configuration in `oxide/config/` and stores runtime state in `oxide/data/`. Permissions and groups are persisted inside Oxide data, so back up the whole `oxide/` folder rather than only `plugins/`.',
    },
    {
      type: 'code',
      filename: 'Rust + Oxide directory layout',
      lang: 'text',
      code: layoutCode,
    },
    {
      type: 'paragraph',
      text: 'To install a plugin, upload its `.cs` file (and any required dependency plugins listed on its uMod page) into `oxide/plugins/`. Wait for compilation, then edit the generated config in `oxide/config/` and reload the plugin. Console and RCON commands are written without a leading slash.',
    },
    {
      type: 'code',
      filename: 'oxide plugin commands',
      lang: 'bash',
      code: pluginCommandsCode,
    },
    {
      type: 'list',
      items: [
        'Install dependencies first: many popular plugins require shared libraries such as permission, economics or UI helpers listed on their plugin page.',
        'Check the console after uploading for red compile errors; a plugin with a missing dependency will not load until it is added.',
        'Edit `oxide/config/<PluginName>.json` while the server is stopped or immediately reload with `oxide.reload <PluginName>`.',
        'To remove a plugin cleanly, delete its `.cs` from `oxide/plugins/`; also remove its config/data files only if you no longer need its settings or stored data.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'server-cfg',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'heading',
      id: 'permissions-groups',
      text: '4. Manage groups and permissions with oxide.grant',
    },
    {
      type: 'paragraph',
      text: 'Oxide ships a permission system built around users, groups and permission strings. The `default` group applies to every player, so grant baseline permissions there and create extra groups such as `vip`, `moderator` or `admin` for narrower access. Permission names are defined by each plugin and are case-insensitive in practice, but copy them exactly from the plugin documentation to avoid confusion.',
    },
    {
      type: 'code',
      filename: 'oxide-permissions.txt',
      lang: 'text',
      code: permissionsCode,
    },
    {
      type: 'list',
      items: [
        '`oxide.group add <group>` creates a group; `oxide.grant group <group> <permission>` gives it a permission.',
        '`oxide.grant group default kits.use` enables the permission for all players; `oxide.revoke group default <permission>` removes it.',
        '`oxide.usergroup add <player> <group>` adds a player to a group; `oxide.usergroup remove <player> <group>` removes them.',
        '`oxide.grant user <player> <permission>` and `oxide.revoke user <player> <permission>` handle per-player exceptions.',
        '`oxide.show group <group>` and `oxide.show user <player>` verify effective permissions after changes.',
        'Grant only the permissions a role needs. Avoid giving many players broad admin permissions when a plugin supports narrower permission nodes.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Back up permissions with plugin data',
      text: 'Groups, grants and plugin data live inside `oxide/data/`. Restoring only `oxide/plugins` after a failure loses your staff roles and VIP assignments. Include `oxide/plugins`, `oxide/config` and `oxide/data` in every backup.',
    },
    {
      type: 'heading',
      id: 'forced-wipe-updates',
      text: '5. Keep plugins updated after monthly forced wipes',
    },
    {
      type: 'paragraph',
      text: 'Rust’s monthly force wipe lands on the first Thursday of each month, when Facepunch publishes a new server build and many servers wipe the map. Modded servers have an extra dependency chain: the Rust server build, the Oxide or Carbon framework build and every plugin must match. Running `+app_update 258550 validate` from the startup script overwrites Oxide/Carbon back to vanilla, so disable startup auto-update on modded servers and plan a short maintenance window after the Rust update instead of letting an automatic SteamCMD update restart a modded server before the framework is ready.',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Back up `oxide/plugins`, `oxide/config` and `oxide/data` plus the server identity folder before touching files.',
        'Stop the Rust server cleanly and run SteamCMD `app_update 258550 validate` to install the new game build.',
        'Download the matching Oxide.Rust-linux.zip (or Carbon release) for the new Rust version and extract it over the server directory while stopped.',
        'Review each plugin on uMod/Carbon for a build compatible with the new Rust version, upload the updated `.cs` files and watch for compile errors.',
        'Start the server, inspect the console and `oxide/logs/`, run `oxide.plugins`, and test key commands with a staff account.',
        'Apply your planned map/blueprint wipe from the stage 2 wipe routine and confirm whether each plugin wipes its own data automatically.',
      ],
    },
    {
      type: 'code',
      filename: 'backup-oxide.sh',
      lang: 'bash',
      code: backupCode,
    },
    {
      type: 'code',
      filename: '/home/rustserver/update-modded-rust.sh',
      lang: 'bash',
      code: updateCode,
    },
    {
      type: 'code',
      filename: 'crontab caution',
      lang: 'bash',
      code: updateCronCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Do not auto-update modded Rust unattended on force-wipe day',
      text: 'The update script is a runbook helper for a planned window, not a blind cron job. If it runs before Oxide/Carbon and your plugins support the new Rust build, the server may start with broken compilation or fail to boot. Run it manually after confirming updates are available, or gate it behind a tested compatibility check.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Plugin data vs wipe data',
      text: 'Permissions, kits and player stats often live in `oxide/data/` and should survive a map wipe. Read each plugin’s wipe behavior: many plugins automatically reset map-specific data on wipe, while others need a config option or manual cleanup. Never delete the whole `oxide/data` folder unless you intend to reset all plugin state.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '6. Modded Rust checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Pick Oxide or Carbon deliberately and keep them in separate server directories; never mix framework files.',
        'Install `Oxide.Rust-linux.zip` while the server is stopped and verify `oxide/plugins`, `oxide/config` and `oxide/data` appear after boot.',
        'Install plugin dependencies first, read compile errors in console and `oxide/logs/`, and configure plugins in `oxide/config/`.',
        'Create staff/VIP groups and grant only the required permission nodes with `oxide.grant` and `oxide.usergroup`.',
        'Back up `oxide/plugins`, `oxide/config`, `oxide/data` and server saves before every update or wipe.',
        'After each monthly force wipe, update Rust, then Oxide/Carbon, then plugins, and test before opening the server.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'В Rust есть два устоявшихся фреймворка для серверных модов: Oxide (uMod) — давний стандарт с крупнейшим каталогом плагинов, и Carbon — более новый фреймворк сообщества с упором на производительность и быстрое обновление. В этом руководстве сравним их, установим `Oxide.Rust-linux.zip`, разберём структуру `oxide/plugins`, `oxide/config` и `oxide/data`, настроим группы и права через `oxide.grant` и покажем безопасное обновление после ежемесячных принудительных вайпов.',
    },
    {
      type: 'heading',
      id: 'oxide-vs-carbon',
      text: '1. Oxide (uMod) против Carbon',
    },
    {
      type: 'paragraph',
      text: 'Оба фреймворка загружают серверные C#-плагины, не требуя установки чего-либо у игроков, и оба патчат выделенный сервер при старте. Oxide — самый безопасный выбор, если вы зависите от конкретных плагинов с uMod и хотите максимальную совместимость со старыми конфигами и командами. Carbon стремится к меньшим накладным расходам и поддерживает многие плагины Oxide через слой совместимости, но нативное поведение, хуки и поддержка плагинов могут отличаться; проверяйте свой список плагинов до миграции живого сервера.',
    },
    {
      type: 'code',
      filename: 'сравнение фреймворков',
      lang: 'text',
      code: compareCode,
    },
    {
      type: 'list',
      items: [
        'Выбирайте Oxide, если нужны плагины, опубликованные только на uMod, нужен набор команд `oxide.*` и максимально документированная схема.',
        'Выбирайте Carbon, если начинаете с нуля, хотите проверить выигрыш в производительности и уже убедились, что ваши плагины работают на Carbon.',
        'Ванильный Rust всё ещё лучший выбор для соревновательных PvP-серверов, где плагины дают нечестные преимущества или усложняют вайпы.',
        'Никогда не устанавливайте Oxide и Carbon в один каталог сервера. Держите отдельную чистую копию сервера под каждый фреймворк и отдельные identity для тестов.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Обновления фреймворка следуют за обновлениями Rust',
      text: 'Обновление игры Rust меняет серверные сборки; Oxide и Carbon должны выпустить совместимые версии, прежде чем модовый сервер запустится на новой версии. После force wipe сначала обновите Rust, затем подходящую сборку фреймворка, затем плагины. Запуск несовместимой комбинации может уронить сервер при старте или вызвать ошибки плагинов.',
    },
    {
      type: 'heading',
      id: 'install-oxide',
      text: '2. Установка Oxide.Rust-linux.zip на Linux',
    },
    {
      type: 'paragraph',
      text: 'Остановите сервер Rust и скачайте `Oxide.Rust-linux.zip` с официальной страницы uMod Rust или по ссылкам релиза. Загрузите архив на сервер, например в `/home/rustserver/Oxide.Rust-linux.zip`, и распакуйте прямо в каталог с `RustDedicated`. Архив перезаписывает управляемые DLL в `RustDedicated_Data/Managed`, поэтому никогда не распаковывайте его на работающем сервере и храните бэкап рабочей установки.',
    },
    {
      type: 'code',
      filename: 'install-oxide.sh',
      lang: 'bash',
      code: installOxideCode,
    },
    {
      type: 'paragraph',
      text: 'При первом запуске Oxide создаёт структуру папок и пишет версию в консоль сервера. Убедитесь, что появились `oxide/plugins` и `oxide/config`, и проверьте лог на ошибки патчинга или отсутствующих зависимостей до загрузки плагинов.',
    },
    {
      type: 'code',
      filename: 'check-oxide.sh',
      lang: 'bash',
      code: verifyOxideCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'У Carbon отдельный путь установки',
      text: 'Для Carbon скачайте официальный Linux-релиз из GitHub-репозитория CarbonCommunity, остановите сервер, распакуйте релиз в чистый каталог сервера согласно инструкции релиза, затем запустите и проверьте папку плагинов Carbon. Не смешивайте файлы Carbon с установкой Oxide.',
    },
    {
      type: 'heading',
      id: 'layout-plugins',
      text: '3. Структура каталогов и установка плагинов',
    },
    {
      type: 'paragraph',
      text: 'Oxide хранит файлы модов отдельно от бинарников игры, чтобы обновления было проще обслуживать. Плагины — обычные `.cs`-файлы; сервер компилирует их при загрузке и пишет ошибки в консоль и логи Oxide. При первом запуске плагин создаёт JSON-конфиг в `oxide/config/` и хранит рабочее состояние в `oxide/data/`. Права и группы сохраняются в данных Oxide, поэтому копируйте всю папку `oxide/`, а не только `plugins/`.',
    },
    {
      type: 'code',
      filename: 'структура Rust + Oxide',
      lang: 'text',
      code: layoutCode,
    },
    {
      type: 'paragraph',
      text: 'Чтобы установить плагин, загрузите его `.cs` (и обязательные плагины-зависимости со страницы на uMod) в `oxide/plugins/`. Дождитесь компиляции, отредактируйте созданный конфиг в `oxide/config/` и перезагрузите плагин. В консоли и RCON команды пишутся без ведущего слэша.',
    },
    {
      type: 'code',
      filename: 'команды плагинов Oxide',
      lang: 'bash',
      code: pluginCommandsCode,
    },
    {
      type: 'list',
      items: [
        'Сначала ставьте зависимости: многим популярным плагинам нужны общие библиотеки вроде permission, economics или UI-помощников со страницы плагина.',
        'После загрузки смотрите консоль на красные ошибки компиляции; плагин без зависимости не загрузится, пока её не добавить.',
        'Редактируйте `oxide/config/<PluginName>.json` при остановленном сервере или сразу применяйте через `oxide.reload <PluginName>`.',
        'Для чистого удаления удалите `.cs` из `oxide/plugins/`; конфиг и данные удаляйте только если настройки или сохранённые данные больше не нужны.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'server-cfg',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'heading',
      id: 'permissions-groups',
      text: '4. Группы и права через oxide.grant',
    },
    {
      type: 'paragraph',
      text: 'В Oxide есть система прав из пользователей, групп и строк разрешений. Группа `default` применяется ко всем игрокам, поэтому базовые права выдавайте ей, а для узкого доступа создавайте группы вроде `vip`, `moderator` или `admin`. Имена прав определяются каждым плагином; на практике регистр не важен, но копируйте их точно из документации плагина, чтобы избежать путаницы.',
    },
    {
      type: 'code',
      filename: 'oxide-permissions.txt',
      lang: 'text',
      code: permissionsCode,
    },
    {
      type: 'list',
      items: [
        '`oxide.group add <group>` создаёт группу; `oxide.grant group <group> <permission>` выдаёт ей право.',
        '`oxide.grant group default kits.use` включает право всем игрокам; `oxide.revoke group default <permission>` отбирает его.',
        '`oxide.usergroup add <player> <group>` добавляет игрока в группу; `oxide.usergroup remove <player> <group>` убирает его.',
        '`oxide.grant user <player> <permission>` и `oxide.revoke user <player> <permission>` управляют персональными исключениями.',
        '`oxide.show group <group>` и `oxide.show user <player>` проверяют итоговые права после изменений.',
        'Выдавайте только нужные роли права. Не давайте многим игрокам широкие админ-права, если плагин поддерживает узкие узлы разрешений.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Бэкапьте права вместе с данными плагинов',
      text: 'Группы, разрешения и данные плагинов лежат в `oxide/data/`. Восстановление только `oxide/plugins` после сбоя потеряет роли персонала и назначения VIP. Включайте `oxide/plugins`, `oxide/config` и `oxide/data` в каждый бэкап.',
    },
    {
      type: 'heading',
      id: 'forced-wipe-updates',
      text: '5. Обновление плагинов после ежемесячных принудительных вайпов',
    },
    {
      type: 'paragraph',
      text: 'Ежемесячный принудительный вайп Rust происходит в первый четверг месяца, когда Facepunch выпускает новую серверную сборку и многие серверы сбрасывают карту. У модовых серверов появляется дополнительная цепочка зависимостей: сборка сервера Rust, сборка фреймворка Oxide или Carbon и каждый плагин должны совпадать. Запуск `+app_update 258550 validate` в стартовом скрипте перезаписывает Oxide/Carbon обратно на vanilla, поэтому отключите автообновление при старте на модовых серверах и планируйте короткое окно обслуживания после обновления Rust, а не позволяйте автоматическому SteamCMD перезапускать модовый сервер раньше готовности фреймворка.',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Сделайте бэкап `oxide/plugins`, `oxide/config` и `oxide/data`, а также папки identity сервера перед любыми изменениями файлов.',
        'Корректно остановите сервер Rust и выполните SteamCMD `app_update 258550 validate`, чтобы установить новую сборку игры.',
        'Скачайте подходящий новой версии Rust архив Oxide.Rust-linux.zip (или релиз Carbon) и распакуйте его поверх каталога сервера при остановленном сервере.',
        'Проверьте на uMod/Carbon наличие версий плагинов под новый Rust, загрузите обновлённые `.cs` и следите за ошибками компиляции.',
        'Запустите сервер, проверьте консоль и `oxide/logs/`, выполните `oxide.plugins` и протестируйте ключевые команды под учёткой персонала.',
        'Выполните запланированный вайп карты/чертежей из процедуры stage 2 и уточните, стирает ли каждый плагин свои данные автоматически.',
      ],
    },
    {
      type: 'code',
      filename: 'backup-oxide.sh',
      lang: 'bash',
      code: backupCode,
    },
    {
      type: 'code',
      filename: '/home/rustserver/update-modded-rust.sh',
      lang: 'bash',
      code: updateCode,
    },
    {
      type: 'code',
      filename: 'осторожность с crontab',
      lang: 'bash',
      code: updateCronCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Не запускайте автообновление модового Rust без присмотра в день force wipe',
      text: 'Скрипт обновления — помощник для планового окна, а не слепое задание cron. Если он сработает до того, как Oxide/Carbon и ваши плагины поддержат новую сборку Rust, сервер может запуститься со сломанной компиляцией или не стартовать вовсе. Запускайте его вручную после подтверждения выхода обновлений или добавьте проверку совместимости.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Данные плагинов и данные вайпа',
      text: 'Права, киты и статистика игроков часто хранятся в `oxide/data/` и должны переживать вайп карты. Изучайте поведение каждого плагина: многие сами сбрасывают данные, привязанные к карте, а другим нужна настройка или ручная очистка. Никогда не удаляйте всю папку `oxide/data`, если не хотите сбросить состояние всех плагинов.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '6. Чек-лист модового Rust',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Осознанно выберите Oxide или Carbon и держите их в разных каталогах сервера; никогда не смешивайте файлы фреймворков.',
        'Установите `Oxide.Rust-linux.zip` при остановленном сервере и убедитесь, что после запуска появились `oxide/plugins`, `oxide/config` и `oxide/data`.',
        'Сначала установите зависимости плагинов, читайте ошибки компиляции в консоли и `oxide/logs/`, настраивайте плагины в `oxide/config/`.',
        'Создайте группы персонала/VIP и выдавайте только нужные права через `oxide.grant` и `oxide.usergroup`.',
        'Делайте бэкап `oxide/plugins`, `oxide/config`, `oxide/data` и сохранений сервера перед каждым обновлением или вайпом.',
        'После каждого ежемесячного force wipe обновляйте Rust, затем Oxide/Carbon, затем плагины, и тестируйте перед открытием сервера.',
      ],
    },
  ],
};

export default content;
