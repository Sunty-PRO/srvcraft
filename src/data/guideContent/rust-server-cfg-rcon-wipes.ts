import type { GuideContent } from '../guides';

const layoutCode = [
  'RustDedicated              # server binary (RustDedicated.exe on Windows)',
  'RustDedicated_Data/        # game data shipped by SteamCMD',
  'start.sh                   # your launch script (Linux)',
  'server/',
  '  my-rust/                 # +server.identity "my-rust"',
  '    cfg/',
  '      server.cfg           # runtime convars, reload with server.readcfg',
  '    proceduralmap.*.map    # current map save files',
  '    proceduralmap.*.sav',
  '    player.blueprints.*.db # researched blueprints per player',
].join('\n');

const ufwCode = [
  '# Public ports: 28015/udp (game), 28017/udp (query). Keep 28016/tcp (RCON) and 28082/tcp (Rust+) closed to the internet.',
  "sudo ufw allow 28015/udp comment 'Rust game port'",
  "sudo ufw allow 28017/udp comment 'Rust query port'",
  'sudo ufw allow OpenSSH',
  '# RCON via SSH tunnel: ssh -N -L 28016:127.0.0.1:28016 user@YOUR_SERVER_IP',
  "# Optional admin-IP rule instead of a tunnel: sudo ufw allow from 203.0.113.10 to any port 28016 proto tcp comment 'Rust RCON admin IP'",
  "# sudo ufw allow 28082/tcp comment 'Rust+ mobile app (optional)'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const startShCode = String.raw`#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

./RustDedicated -batchmode +server.identity "my-rust" \
  +server.hostname "SrvCraft Rust" \
  +server.maxplayers 100 \
  +server.port 28015 \
  +server.queryport 28017 \
  +rcon.web 1 \
  +rcon.port 28016 \
  +rcon.password "CHANGE_ME_LONG_RANDOM_PASSWORD" \
  +app.port 28082 \
  +server.worldsize 4000 \
  +server.seed 12345`;

const serverCfgCode = [
  'server.hostname "SrvCraft Rust"',
  'server.description "Community server | Map wipe monthly"',
  'server.maxplayers 100',
  'server.saveinterval 600',
  'server.pve false',
  'server.stability true',
  'server.radiation true',
  '',
  'decay.upkeep true',
  'decay.scale 1.0',
].join('\n');

const wipeScriptCode = String.raw`# Stop the Rust server first, then inspect the identity folder
ls -lh server/my-rust/

# Back up the whole identity before any wipe
cp -a server/my-rust "backups/rust-my-rust-$(date +%F-%H%M)"

# Map wipe: remove this identity's map save files only
rm -f server/my-rust/proceduralmap.*.map server/my-rust/proceduralmap.*.sav

# Blueprint wipe: reset researched blueprints
rm -f server/my-rust/player.blueprints.*.db`;

const checkPortsCode = "sudo ss -tulpn | grep -E '28015|28017|28016|28082'";

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Rust gives you a lot of rope: server.cfg lives inside a per-identity folder, RCON can take over the whole server if exposed, and wipes touch different files depending on whether you want a new map, fresh blueprints or both. This guide wires up the layout, ports, WebRCON and a wipe routine you can repeat every cycle.',
    },
    {
      type: 'heading',
      id: 'directory-layout',
      text: 'Server directory layout: server/<identity>/cfg/server.cfg',
    },
    {
      type: 'paragraph',
      text: 'A Rust dedicated server stores per-server configuration under `server/<identity>/`, where `<identity>` is the value passed with `+server.identity` on the command line (for example `server/my-rust/cfg/server.cfg`). Start-up settings such as `server.hostname`, `server.maxplayers`, `server.worldsize`, `server.seed`, ports and RCON options normally live in the launch script, while `server.cfg` holds runtime convars executed at boot — and can be re-read later with the `server.readcfg` command. Important: `server.cfg` is read at startup and takes priority over command-line arguments for most convars, so avoid duplicating ports or RCON settings there with different values; keep them in the start script.',
    },
    {
      type: 'code',
      filename: 'directory layout',
      lang: 'text',
      code: layoutCode,
    },
    {
      type: 'paragraph',
      text: 'If you start the server with `+server.identity my-rust`, create `server/my-rust/cfg/` manually before the first boot and place `server.cfg` inside it. Many admins upload `server.cfg` to the server root by mistake — Rust will not read it there unless the identity path matches.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Identity mismatch',
      text: 'Changing `+server.identity` points the server at a different `server/<identity>/` folder, which means a different `server.cfg`, different saves and different `player.blueprints.*.db`. Pick one identity and keep it in every start script and service unit.',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Ports: 28015/udp and 28017/udp public; 28016/tcp RCON private; 28082/tcp optional',
    },
    {
      type: 'paragraph',
      text: 'Rust uses UDP `28015` for game traffic (`+server.port`), UDP `28017` for server-browser queries (`+server.queryport`), TCP `28016` for WebRCON (`+rcon.port`) and TCP `28082` for Rust+ mobile app pairing (`+app.port`). `server.queryport` must not equal `server.port`; if omitted, Rust defaults it to `1 + max(server.port, rcon.port)`. Open only the game and query UDP ports to players; keep RCON closed to the internet by default and reach it through localhost or an SSH tunnel (optionally allow a single admin IP), and open Rust+ only if players use the mobile app. In Docker with `didstopia/rust-server`, set `RUST_SERVER_QUERYPORT=28017` explicitly: the README lists `28016` as its query-port example/default, which conflicts with RCON TCP `28016`.',
    },
    {
      type: 'code',
      filename: 'ufw-rust.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'The RCON rule is commented out by default: keep TCP `28016` closed and use an SSH tunnel, or uncomment the optional rule and replace `203.0.113.10` with the admin IP that runs your RCON tool if you use a hosted panel or RCON client on another machine. Rust+ on TCP 28082 can be opened to players if you use the companion app, but close it if you do not.',
    },
    {
      type: 'heading',
      id: 'webrcon',
      text: 'WebRCON security: +rcon.web 1',
    },
    {
      type: 'paragraph',
      text: 'Modern Rust servers should run WebRCON (`+rcon.web 1`), which uses the WebSocket RCON protocol on `+rcon.port` (default 28016). Legacy RCON is `+rcon.web 0`. Set a long random `+rcon.password` in the start command, restrict the port by firewall, and never reuse the server’s admin or Steam password.',
    },
    {
      type: 'code',
      filename: 'start.sh',
      lang: 'bash',
      code: startShCode,
    },
    {
      type: 'list',
      items: [
        'Use a 32+ character random password and rotate it whenever a staff member leaves.',
        'Restrict TCP 28016 with an SSH tunnel, VPN or firewall rules instead of exposing it to `0.0.0.0/0`.',
        'Keep separate RCON credentials per tool where possible, and remove unused plugins on Oxide servers.',
        'Open TCP 28082 for Rust+ only if you actually use the companion app; it is another internet-facing service to monitor.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'RCON password leaks are server takeovers',
      text: 'A leaked `+rcon.password` gives full console access, including item spawns, `ban`, `kick` and `server.writecfg`. Keep `server.cfg` and start scripts out of public repositories and never paste logs or screenshots containing the RCON password.',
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
      id: 'server-cfg',
      text: 'Tuning server.cfg: upkeep, decay and gameplay',
    },
    {
      type: 'paragraph',
      text: '`server.cfg` is a plain-text list of console commands, one per line, executed on boot for that server identity. It takes priority over command-line arguments for most convars, so use it for gameplay convars you want to tune without editing the launch command, and keep ports/RCON in the launch script instead of duplicating them here with different values. After editing, run `server.readcfg` from WebRCON to apply commands that support runtime reload, or restart the server.',
    },
    {
      type: 'code',
      filename: 'server/<identity>/cfg/server.cfg',
      lang: 'text',
      code: serverCfgCode,
    },
    {
      type: 'paragraph',
      text: '`decay.upkeep true` is vanilla: players must keep the tool cupboard stocked with upkeep resources or their base begins to decay. `decay.scale 1.0` is vanilla decay speed; lower it (for example `0.5`) for slower decay on casual servers, raise it for hardcore rules, or set `0` to stop decay damage entirely.',
    },
    {
      type: 'list',
      items: [
        '`decay.upkeep true` — upkeep resources are consumed from the tool cupboard; when they run out, the base decays.',
        '`decay.upkeep false` — disables the upkeep mechanic entirely. Test this on a staging server first because it changes the whole economy.',
        '`decay.scale 1.0` — standard decay speed. `0.5` halves decay, `2.0` doubles it, `0` disables decay damage.',
        '`server.saveinterval 600` — save the world every 600 seconds (default). Lower values reduce progress loss on crashes; very low values add disk I/O.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Reloading server.cfg',
      text: 'Run `server.readcfg` from WebRCON after uploading `server.cfg`. Values that only apply during world initialization — map seed, world size — still need a restart or a new wipe.',
    },
    {
      type: 'heading',
      id: 'wipe-schedule',
      text: 'Map wipe vs blueprint wipe',
    },
    {
      type: 'paragraph',
      text: 'Rust servers have two separate wipe concepts. A map wipe resets the world (terrain, monuments, bases and player positions) and generates a new map. A blueprint wipe resets researched blueprints and tech-tree progress. Many monthly servers do a map wipe on force-wipe day — the first Thursday of the month when Facepunch ships the monthly update — and a blueprint wipe only every second or third map wipe. Some wipe both every cycle. Decide the schedule before launch and advertise it so players can plan.',
    },
    {
      type: 'list',
      items: [
        'Map wipe: stop the server, delete the `proceduralmap.*.map` and `proceduralmap.*.sav` files in `server/<identity>/`, and optionally change `+server.seed` / `+server.worldsize` in the start command for a brand-new map.',
        'Blueprint wipe: stop the server and delete all `player.blueprints.*.db` files in `server/<identity>/`. Delete `player.deaths.*.db` and `player.states.*.db` too only if you want a fully fresh player state.',
        'Changing `+server.seed` or `+server.worldsize` generates a new map on start, but old save files remain until cleaned up. Delete old map files after confirming the new world booted cleanly.',
        'Common schedules: weekly map wipe + monthly blueprint wipe for PvP; bi-weekly map wipe with blueprint wipes only on force-wipe day; monthly full wipe for casual servers.',
      ],
    },
    {
      type: 'code',
      filename: 'wipe-and-backup.sh',
      lang: 'bash',
      code: wipeScriptCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Back up before deleting',
      text: 'Copy the whole `server/<identity>/` folder to a dated backup location before a wipe. If players report a missing blueprint or an exploited base, you can inspect or restore the old files instead of guessing.',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Verify the server after changes',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Check the startup console for `server.cfg` errors and confirm the ports are listening with `sudo ss -tulpn | grep -E \'28015|28017|28016|28082\'`.',
        'Connect with a WebRCON client using `rcon.web 1` and run `server.readcfg` after editing `server.cfg`.',
        'Confirm `decay.upkeep` and `decay.scale` in game with a test tool cupboard, and join via Rust+ only if TCP 28082 is intentionally open for the mobile app.',
        'Announce the wipe schedule in your server description and Discord so map and blueprint wipes are never a surprise.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkPortsCode,
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Rust даёт много свободы, но и требует аккуратности: `server.cfg` лежит внутри папки конкретного identity, открытый RCON может полностью захватить сервер, а вайпы затрагивают разные файлы в зависимости от того, нужна ли новая карта, сброс чертежей или и то и другое. Этот гайд настраивает структуру каталогов, порты, WebRCON и повторяемую процедуру вайпа.',
    },
    {
      type: 'heading',
      id: 'directory-layout',
      text: 'Структура каталогов: server/<identity>/cfg/server.cfg',
    },
    {
      type: 'paragraph',
      text: 'Выделенный сервер Rust хранит конфигурацию каждого сервера в `server/<identity>/`, где `<identity>` — значение, переданное через `+server.identity` в командной строке (например, `server/my-rust/cfg/server.cfg`). Параметры запуска вроде `server.hostname`, `server.maxplayers`, `server.worldsize`, `server.seed`, портов и опций RCON обычно живут в скрипте запуска, а `server.cfg` содержит конвары, выполняемые при старте, — и его можно перечитать командой `server.readcfg`. Важно: `server.cfg` читается при запуске и имеет приоритет над аргументами командной строки для большинства конваров, поэтому не дублируйте в нём порты и RCON с другими значениями — задавайте их в скрипте запуска.',
    },
    {
      type: 'code',
      filename: 'directory layout',
      lang: 'text',
      code: layoutCode,
    },
    {
      type: 'paragraph',
      text: 'Если вы запускаете сервер с `+server.identity my-rust`, создайте `server/my-rust/cfg/` вручную до первого запуска и положите туда `server.cfg`. Многие админы по ошибке загружают `server.cfg` в корень сервера — Rust не прочитает его оттуда, если путь не совпадает с identity.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Несовпадение identity',
      text: 'Изменение `+server.identity` переключает сервер на другую папку `server/<identity>/`, а значит, другой `server.cfg`, другие сохранения и другой `player.blueprints.*.db`. Выберите один identity и держите его во всех скриптах запуска и service-юнитах.',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Порты: 28015/udp и 28017/udp публичные; 28016/tcp RCON приватный; 28082/tcp по желанию',
    },
    {
      type: 'paragraph',
      text: 'Rust использует UDP `28015` для игрового трафика (`+server.port`), UDP `28017` для запросов из браузера серверов (`+server.queryport`), TCP `28016` для WebRCON (`+rcon.port`) и TCP `28082` для сопряжения с мобильным приложением Rust+ (`+app.port`). `server.queryport` не должен совпадать с `server.port`; если его не задать, Rust берёт `1 + max(server.port, rcon.port)`. Открывайте игрокам только игровой и query-порты UDP; RCON по умолчанию держите закрытым из интернета и подключайтесь через localhost или SSH-туннель (при необходимости разрешите один админский IP), а Rust+ открывайте только если игроки пользуются приложением. В Docker с `didstopia/rust-server` задавайте `RUST_SERVER_QUERYPORT=28017` явно: в README указан `28016` как пример/значение query-порта по умолчанию, что конфликтует с RCON TCP `28016`.',
    },
    {
      type: 'code',
      filename: 'ufw-rust.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Правило RCON по умолчанию закомментировано: держите TCP `28016` закрытым и используйте SSH-туннель или раскомментируйте необязательное правило и замените `203.0.113.10` на IP администратора, с которого работает ваш RCON-инструмент, если вы используете панель или RCON-клиент на другой машине. TCP 28082 для Rust+ можно открыть игрокам, если вы пользуетесь приложением, но закройте его, если не используете.',
    },
    {
      type: 'heading',
      id: 'webrcon',
      text: 'Безопасность WebRCON: +rcon.web 1',
    },
    {
      type: 'paragraph',
      text: 'Современные серверы Rust должны работать на WebRCON (`+rcon.web 1`) — WebSocket-протоколе RCON на `+rcon.port` (по умолчанию 28016). Устаревший RCON — `+rcon.web 0`. Задайте длинный случайный `+rcon.password` в команде запуска, ограничьте порт файрволом и никогда не используйте пароль администратора или Steam.',
    },
    {
      type: 'code',
      filename: 'start.sh',
      lang: 'bash',
      code: startShCode,
    },
    {
      type: 'list',
      items: [
        'Используйте случайный пароль от 32 символов и меняйте его при уходе любого сотрудника.',
        'Ограничьте TCP 28016 SSH-туннелем, VPN или правилами файрвола вместо открытия в `0.0.0.0/0`.',
        'По возможности держите отдельные RCON-учётные данные для каждого инструмента и удаляйте неиспользуемые плагины на серверах Oxide.',
        'Открывайте TCP 28082 для Rust+ только если реально пользуетесь приложением; это ещё один сервис, доступный из интернета, за которым нужно следить.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Утечка пароля RCON — это захват сервера',
      text: 'Утёкший `+rcon.password` даёт полный доступ к консоли, включая спавн предметов, `ban`, `kick` и `server.writecfg`. Не храните `server.cfg` и скрипты запуска в публичных репозиториях и не публикуйте логи и скриншоты с паролем RCON.',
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
      id: 'server-cfg',
      text: 'Настройка server.cfg: upkeep, decay и геймплей',
    },
    {
      type: 'paragraph',
      text: '`server.cfg` — простой текстовый список консольных команд, по одной на строку, выполняемых при запуске для данного identity. Он имеет приоритет над аргументами командной строки для большинства конваров, поэтому используйте его для игровых параметров, которые хотите менять без правки команды запуска, а порты и RCON держите в скрипте запуска и не дублируйте здесь с другими значениями. После правки выполните `server.readcfg` через WebRCON, чтобы применить команды с поддержкой перезагрузки на лету, или перезапустите сервер.',
    },
    {
      type: 'code',
      filename: 'server/<identity>/cfg/server.cfg',
      lang: 'text',
      code: serverCfgCode,
    },
    {
      type: 'paragraph',
      text: '`decay.upkeep true` — ванильное значение: игроки должны держать шкаф с ресурсами для содержания базы, иначе постройка начинает разрушаться. `decay.scale 1.0` — стандартная скорость разрушения; снизьте её (например, до `0.5`) для более спокойных серверов, повысьте для хардкора или установите `0`, чтобы полностью отключить урон от разрушения.',
    },
    {
      type: 'list',
      items: [
        '`decay.upkeep true` — ресурсы содержания списываются из шкафа; когда они заканчиваются, база разрушается.',
        '`decay.upkeep false` — полностью отключает механику содержания. Сначала проверьте это на тестовом сервере, так как меняется вся экономика.',
        '`decay.scale 1.0` — стандартная скорость разрушения. `0.5` замедляет вдвое, `2.0` ускоряет вдвое, `0` отключает урон от разрушения.',
        '`server.saveinterval 600` — сохранять мир каждые 600 секунд (по умолчанию). Меньшие значения уменьшают потерю прогресса при падении, но слишком частые сохранения увеличивают нагрузку на диск.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Перезагрузка server.cfg',
      text: 'Выполните `server.readcfg` через WebRCON после загрузки `server.cfg`. Параметры, которые применяются только при инициализации мира — сид и размер карты, — всё равно требуют перезапуска или нового вайпа.',
    },
    {
      type: 'heading',
      id: 'wipe-schedule',
      text: 'Вайп карты против вайпа чертежей',
    },
    {
      type: 'paragraph',
      text: 'В Rust есть два разных понятия вайпа. Вайп карты сбрасывает мир (рельеф, монументы, постройки и позиции игроков) и генерирует новую карту. Вайп чертежей сбрасывает изученные чертежи и прогресс древа технологий. Многие месячные серверы делают вайп карты в день принудительного вайпа — в первый четверг месяца, когда Facepunch выпускает обновление, — а чертежи сбрасывают только каждый второй или третий раз. Некоторые сбрасывают всё каждый цикл. Определите расписание до запуска и опубликуйте его, чтобы игроки могли планировать.',
    },
    {
      type: 'list',
      items: [
        'Вайп карты: остановите сервер, удалите файлы `proceduralmap.*.map` и `proceduralmap.*.sav` в `server/<identity>/` и при желании смените `+server.seed` / `+server.worldsize` в команде запуска для совершенно новой карты.',
        'Вайп чертежей: остановите сервер и удалите все файлы `player.blueprints.*.db` в `server/<identity>/`. Удаляйте `player.deaths.*.db` и `player.states.*.db` только если хотите полностью чистые данные игроков.',
        'Смена `+server.seed` или `+server.worldsize` генерирует новую карту при старте, но старые файлы сохранений остаются, пока их не удалят. Удаляйте старые файлы карты после того, как убедитесь, что новый мир успешно загрузился.',
        'Популярные схемы: еженедельный вайп карты + ежемесячный вайп чертежей для PvP; вайп карты раз в две недели с вайпом чертежей только в день force wipe; полный вайп раз в месяц для спокойных серверов.',
      ],
    },
    {
      type: 'code',
      filename: 'wipe-and-backup.sh',
      lang: 'bash',
      code: wipeScriptCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Сначала бэкап, потом удаление',
      text: 'Скопируйте всю папку `server/<identity>/` в архив с датой перед вайпом. Если игроки сообщат о пропавшем чертеже или базе, построенной с использованием бага, вы сможете изучить или восстановить старые файлы, а не гадать.',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Проверка сервера после изменений',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Проверьте консоль запуска на ошибки `server.cfg` и убедитесь, что порты слушаются: `sudo ss -tulpn | grep -E \'28015|28017|28016|28082\'`.',
        'Подключитесь WebRCON-клиентом с `rcon.web 1` и выполните `server.readcfg` после правки `server.cfg`.',
        'Проверьте `decay.upkeep` и `decay.scale` в игре на тестовом шкафу, а к Rust+ подключайтесь только если TCP 28082 открыт намеренно для мобильного приложения.',
        'Опубликуйте расписание вайпов в описании сервера и Discord, чтобы вайпы карты и чертежей никогда не были сюрпризом.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkPortsCode,
    },
  ],
};

export default content;
