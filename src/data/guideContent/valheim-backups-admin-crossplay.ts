import type { GuideContent } from '../guides';

const pathsCode = [
  'Linux (SteamCMD, user valheim):',
  '  ~/.config/unity3d/IronGate/Valheim/',
  '    adminlist.txt',
  '    bannedlist.txt',
  '    permittedlist.txt',
  '    worlds_local/<WorldName>/        # Valheim 1.0 world folder',
  '    worlds_local/<WorldName>.db/.fwl # older pre-1.0 save pair',
  '',
  'Docker (ghcr.io/community-valheim-tools/valheim-server):',
  '  ./config/adminlist.txt',
  '  ./config/bannedlist.txt',
  '  ./config/permittedlist.txt',
  '  ./config/worlds_local/<WorldName>/',
  '',
  'Client cloud saves (not used by the dedicated server):',
  '  <save base>/worlds/  — server worlds live in worlds_local/',
].join('\n');

const listsCode = [
  '// adminlist.txt / bannedlist.txt / permittedlist.txt',
  '// One player ID per line. Lines starting with // are comments.',
  '',
  '// Steam-only server: bare SteamID64 (17 digits)',
  '76561198012345678',
  '',
  '// Crossplay server: copy the exact prefixed ID from the server log',
  'Steam_76561198012345678',
  'Xbox_2535412345678901',
].join('\n');

const startArgsCode = [
  './valheim_server.x86_64 -nographics -batchmode \\',
  '  -name "SrvCraft Valheim" \\',
  '  -port 2456 \\',
  '  -world "Midgard" \\',
  '  -password "viking123" \\',
  '  -public 1 \\',
  '  -crossplay \\',
  '  -saveinterval 1200 \\',
  '  -backups 6 \\',
  '  -backupshort 3600 \\',
  '  -backuplong 43200',
].join('\n');

const dockerEnvCode = [
  'services:',
  '  valheim:',
  '    image: ghcr.io/community-valheim-tools/valheim-server:latest',
  '    container_name: valheim',
  '    ports:',
  '      - "2456-2457:2456-2457/udp"',
  '    environment:',
  '      SERVER_NAME: "SrvCraft Valheim"',
  '      WORLD_NAME: "Midgard"',
  '      SERVER_PASS: "viking123"',
  '      SERVER_PUBLIC: "true"',
  '      CROSSPLAY: "true"',
  '      SERVER_ARGS: "-saveinterval 1200 -backups 6 -backupshort 3600 -backuplong 43200"',
  '      BACKUPS: "true"',
  '      BACKUPS_CRON: "5 * * * *"',
  '      BACKUPS_MAX_AGE: "7"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./config:/config',
  '      - ./data:/opt/valheim',
  '    restart: unless-stopped',
  '    stop_grace_period: 2m',
].join('\n');

const backupInspectCode = [
  '# Stop the server before copying or restoring world files',
  'sudo systemctl stop valheim',
  '',
  '# Back up the whole saves directory with a timestamp',
  'cp -a ~/.config/unity3d/IronGate/Valheim/worlds_local \\',
  '  ~/valheim-worlds-$(date +%F-%H%M)',
  '',
  '# Inspect world files, .old copies and automatic backups',
  'ls -lh ~/.config/unity3d/IronGate/Valheim/worlds_local/Midgard*',
].join('\n');

const restoreCode = [
  '# 1. Stop the server and keep a copy of the current broken files',
  'sudo systemctl stop valheim',
  'cd ~/.config/unity3d/IronGate/Valheim/worlds_local',
  '',
  '# 2. Move the broken legacy pair aside',
  'mv Midgard.db Midgard.db.broken',
  'mv Midgard.fwl Midgard.fwl.broken',
  '',
  '# 3. Restore .db and .fwl from the SAME backup timestamp',
  'cp Midgard.db.old Midgard.db',
  'cp Midgard.fwl.old Midgard.fwl',
  'chown -R valheim:valheim ~/.config/unity3d/IronGate/Valheim',
  '',
  '# 4. Start and watch the log for load or save errors',
  'sudo systemctl start valheim',
  'journalctl -u valheim -f',
].join('\n');

const crossplayLogCode = [
  '# Linux service / SteamCMD',
  "journalctl -u valheim -f | grep -i -E 'join code|crossplay|session'",
  '',
  '# Docker',
  "docker compose logs -f valheim | grep -i -E 'join code|crossplay|session'",
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Valheim has no permission config file: moderation is driven by three plain text lists in the save directory, world safety depends on understanding Valheim’s rolling backups and save format, and crossplay changes how players identify themselves. This guide covers the admin lists, the `-saveinterval` and `-backups` flags, a safe world restore procedure and the usual crossplay join-code problems.',
    },
    {
      type: 'heading',
      id: 'admin-files',
      text: '1. adminlist.txt, bannedlist.txt and permittedlist.txt',
    },
    {
      type: 'paragraph',
      text: 'The three files are created on first start next to the `worlds_local` folder in the server’s save directory — not next to `valheim_server.x86_64`. On Linux that is `~/.config/unity3d/IronGate/Valheim/` for the user that runs the server, or the directory passed with `-savedir`. In the `ghcr.io/community-valheim-tools/valheim-server` Docker image the save directory is mounted at `/config`, so the lists live in `./config/` on the host. Dedicated-server worlds always live in `worlds_local/`; the sibling `worlds/` folder belongs to the Steam client’s cloud saves and is not where the dedicated server stores worlds.',
    },
    {
      type: 'code',
      filename: 'Valheim save paths',
      lang: 'text',
      code: pathsCode,
    },
    {
      type: 'paragraph',
      text: 'Each file holds one player ID per line, plus optional `//` comment lines. Never write player names, emails or Steam profile URLs in these files — only IDs work.',
    },
    {
      type: 'code',
      filename: 'adminlist.txt / permittedlist.txt (example)',
      lang: 'text',
      code: listsCode,
    },
    {
      type: 'list',
      items: [
        '`adminlist.txt`: players who can use admin console commands such as `kick`, `ban`, `unban` and `save`. An empty admin list means nobody is admin.',
        '`bannedlist.txt`: players refused at connection time. The `ban` and `unban` console commands update this file automatically, but you can edit it while the server is stopped.',
        '`permittedlist.txt`: an allowlist. When it contains at least one ID, only those players may connect. An empty or missing permittedlist.txt means anyone with the password can join.',
        'Admins are not exempt from the permitted list: if you enable it, add your own ID and every staff member’s ID too.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'A single permitted ID switches the server to allowlist-only',
      text: 'Adding one friend to `permittedlist.txt` immediately blocks everyone else, including admins. Build the complete list before saving the file, keep a copy outside the server, and remember that the password is still required and still useful.',
    },
    {
      type: 'heading',
      id: 'player-ids',
      text: '2. SteamID64 vs Xbox/PlayFab ID on crossplay servers',
    },
    {
      type: 'paragraph',
      text: 'Which ID format to use depends on whether the server was started with `-crossplay`. A Steam-only server uses the bare 17-digit SteamID64. A crossplay server uses platform-prefixed IDs from PlayFab/Xbox and Steam: Steam players become `Steam_<SteamID64>`, and Xbox / Microsoft Store players are identified by their Xbox/PlayFab account ID written as `Xbox_<id>`. Always copy the exact ID the server prints in its connection log rather than guessing.',
    },
    {
      type: 'list',
      items: [
        'Steam-only server: bare SteamID64 such as `76561198012345678` — not the profile name, not the short SteamID3 `[U:1:...]` form.',
        'Crossplay server: prefixed forms such as `Steam_76561198012345678` and `Xbox_2535412345678901`.',
        'When in doubt on a server that may switch crossplay on or off, add both the bare SteamID64 and the `Steam_` form for each Steam player; non-matching lines are ignored.',
        'Find IDs in the server log when a player connects, or from the player list/console. Never guess an Xbox ID and do not use a PlayFab ID that the log does not show for that player.',
        'The lists are watched while the server runs, so normal edits apply without a restart; if a newly added admin is still not recognized, have them reconnect or restart the server.',
      ],
    },
    {
      type: 'heading',
      id: 'backup-tuning',
      text: '3. Tune -saveinterval, -backups, -backupshort and -backuplong',
    },
    {
      type: 'paragraph',
      text: 'Valheim’s dedicated server writes a save on an interval and keeps automatic rotations. The command-line flags below control how often it saves and how many copies it keeps. Defaults are `-saveinterval 1800` (30 minutes), `-backups 4`, `-backupshort 7200` (2 hours between short-interval backups) and `-backuplong 43200` (12 hours between long-interval backups).',
    },
    {
      type: 'list',
      items: [
        '`-saveinterval <seconds>`: time between automatic saves. `1200` (20 min) is a good balance for active servers; very low values cause frequent disk writes and brief save pauses.',
        '`-backups <count>`: number of automatic backup rotations kept per world. Increase it to `6–10` for a public server so a bad update or late-reported griefing does not push out the last good copy.',
        '`-backupshort <seconds>`: how long the server keeps creating short-interval backups. Short-interval copies are frequent; do not set it smaller than your save interval.',
        '`-backuplong <seconds>`: spacing of long-term backups kept in the rotation. `43200` gives two long-term copies per day.',
        'If you use Docker, keep the image’s own `BACKUPS_CRON` archives in `/config/backups` enabled as a second layer in addition to Valheim’s built-in rotations.',
      ],
    },
    {
      type: 'code',
      filename: 'start_my_server.sh (excerpt)',
      lang: 'bash',
      code: startArgsCode,
    },
    {
      type: 'code',
      filename: 'docker-compose.yml (excerpt)',
      lang: 'yaml',
      code: dockerEnvCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Edit a copy of the start script',
      text: 'Steam updates overwrite the original `start_headless_server.bat` and `start_server.sh` shipped with the dedicated server. Keep your own `start_my_server.sh` / `start_my_server.bat` copy and point systemd or your launch shortcut at that copy, so launch flags and backups settings survive updates.',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Back up the whole save directory, not only the .db',
      text: 'Also copy `adminlist.txt`, `bannedlist.txt`, `permittedlist.txt` and your start configuration. A world restore without the admin and ban lists can silently remove your staff or unban players.',
    },
    {
      type: 'heading',
      id: 'restore-world',
      text: '4. Restore .db/.fwl world files safely',
    },
    {
      type: 'paragraph',
      text: 'Older Valheim saves are a pair: `<WorldName>.db` stores world data and `<WorldName>.fwl` stores world metadata. Valheim 1.0+ writes a world folder instead (with files such as `_main.1.db2`, `_main.1.fwl2`, `.chunk` files and an `.ok` marker). In both formats the server also leaves `.old` copies and automatic backup snapshots. The rule is always the same: stop the server first, restore files that belong to the same timestamp or same snapshot, and keep the current broken files aside in case you need to try another copy.',
    },
    {
      type: 'code',
      filename: 'backup-and-inspect.sh',
      lang: 'bash',
      code: backupInspectCode,
    },
    {
      type: 'code',
      filename: 'restore-world.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'list',
      items: [
        'For legacy .db/.fwl saves, copy a matching pair from the same `.old` set or automatic backup folder. A `.db` from one time and a `.fwl` from another can corrupt or reset the world.',
        'For Valheim 1.0 world folders, replace the entire world folder rather than individual `.chunk` files, and ensure the folder name still matches the `-world` value.',
        'A pre-1.0 `.db` + `.fwl` pair placed in `worlds_local` can be converted by the server on startup; test this on a copy before overwriting your live world.',
        'Check ownership after copying (`chown -R valheim:valheim ...` or the UID/GID used by Docker) and confirm disk space is not full — a save interrupted by a full disk is one of the most common corruption causes.',
        'Restore the correct world name back into `worlds_local`, start the server, and watch the log until the world loads and the first save succeeds.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Never edit or swap saves while the server is running',
      text: 'Valheim keeps the world files open and writes on its save interval. Copying, deleting or restoring `.db`/`.fwl` files under a live server can overwrite your restored files on the next save. Stop the process (or container) and wait for it to exit before touching `worlds_local`.',
    },
    {
      type: 'heading',
      id: 'crossplay-join-codes',
      text: '5. Troubleshoot crossplay join codes',
    },
    {
      type: 'paragraph',
      text: 'With crossplay enabled (`-crossplay` in the start command, or `CROSSPLAY: "true"` in `ghcr.io/community-valheim-tools/valheim-server` — do not also add `-crossplay` to Docker `SERVER_ARGS`), Valheim uses PlayFab to connect Steam, Xbox and Microsoft Store clients, and the server prints a join code in its log. Players can join through Join Game → Join Code, by public IP and port, or through the server browser, but local/LAN and loopback IP addresses do not work in crossplay mode. Steam-only servers use the server browser or direct public IP:port instead.',
    },
    {
      type: 'code',
      filename: 'find the join code in logs',
      lang: 'bash',
      code: crossplayLogCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Confirm crossplay is actually enabled: the start script must contain `-crossplay` or the container must have `CROSSPLAY: "true"`. Restart after changing it.',
        'Open the log and copy the current join code exactly. The code changes when the server restarts, so old codes from Discord or screenshots stop working.',
        'You can connect to a crossplay server by join code, public IP and port, or the in-game server browser — but not via a local/LAN or loopback IP (such as 127.0.0.1 or 192.168.x.x).',
        'Check password spelling and server version: everyone must be on the same Valheim patch. If the server is modded, all crossplay players need matching mods/version (many BepInEx mods are not usable on Xbox).',
        'Verify the server has outbound internet access to PlayFab and that the host firewall allows outbound traffic; with crossplay, traffic is relayed through PlayFab so port forwarding is not required. Keep UDP 2456–2457 open only for direct IP / Steam query connections. UDP 2458 (game port + 2) is optional — the Docker image README mentions it for the crossplay backend and mods with RPC; open it only if your mod documentation asks for it.',
        'If the join code still fails, restart the server once, copy the fresh code from the log, and test from a clean client with no mods before changing firewall or ports.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Join code changes after every restart',
      text: 'Do not pin a join code in your Discord channel without a plan to update it. Post the current code after each restart, or pin the server name and instruct players to ask staff for the fresh code when the old one rejects.',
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
        'Put admin and permitted IDs in the save directory using the same ID format the server logs (bare SteamID64 or `Steam_`/`Xbox_` prefixed IDs).',
        'Keep `permittedlist.txt` empty for password-only servers or complete for allowlist-only servers — and include admins in it.',
        'Tune `-saveinterval`, `-backups`, `-backupshort` and `-backuplong` in the start script or Docker `SERVER_ARGS`.',
        'Copy the entire `worlds_local` folder and list files to external storage on a schedule.',
        'When restoring, stop the server and restore a matching `.db`/`.fwl` pair or complete world folder, then check the log for load errors.',
        'For crossplay, copy the fresh join code from the log after each restart and verify with a clean client.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'В Valheim нет файла настроек прав: модерация держится на трёх простых текстовых списках в папке сохранений, сохранность мира зависит от понимания ротации бэкапов и формата сохранений, а кроссплей меняет способ идентификации игроков. В этом руководстве разберём списки администраторов, флаги `-saveinterval` и `-backups`, безопасное восстановление мира и типичные проблемы с кодами подключения кроссплея.',
    },
    {
      type: 'heading',
      id: 'admin-files',
      text: '1. adminlist.txt, bannedlist.txt и permittedlist.txt',
    },
    {
      type: 'paragraph',
      text: 'Три файла создаются при первом запуске рядом с папкой `worlds_local` в каталоге сохранений сервера — не рядом с `valheim_server.x86_64`. На Linux это `~/.config/unity3d/IronGate/Valheim/` для пользователя, запускающего сервер, или путь, заданный через `-savedir`. В Docker-образе `ghcr.io/community-valheim-tools/valheim-server` каталог сохранений смонтирован в `/config`, поэтому списки лежат в `./config/` на хосте. Миры выделенного сервера всегда лежат в `worlds_local/`; соседняя папка `worlds/` относится к облачным сохранениям клиента Steam и не используется выделенным сервером для хранения миров.',
    },
    {
      type: 'code',
      filename: 'Valheim save paths',
      lang: 'text',
      code: pathsCode,
    },
    {
      type: 'paragraph',
      text: 'В каждом файле по одному ID игрока на строку плюс необязательные строки-комментарии `//`. Никогда не пишите туда имена игроков, email или ссылки на профиль Steam — работают только ID.',
    },
    {
      type: 'code',
      filename: 'adminlist.txt / permittedlist.txt (example)',
      lang: 'text',
      code: listsCode,
    },
    {
      type: 'list',
      items: [
        '`adminlist.txt`: игроки, которым доступны админ-команды консоли вроде `kick`, `ban`, `unban` и `save`. Пустой список администраторов означает, что админов нет.',
        '`bannedlist.txt`: игроки, которым сервер отказывает при подключении. Команды `ban` и `unban` сами обновляют файл, но редактировать его вручную можно при остановленном сервере.',
        '`permittedlist.txt`: белый список. Если в нём есть хотя бы один ID, подключаться могут только эти игроки. Пустой или отсутствующий permittedlist.txt означает, что может зайти любой, кто знает пароль.',
        'Администраторы не исключение из белого списка: включив его, добавьте туда свой ID и ID всех помощников.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Один ID в permittedlist.txt включает режим только по списку',
      text: 'Добавив одного друга в `permittedlist.txt`, вы сразу закроете вход всем остальным, включая админов. Соберите полный список до сохранения файла, храните копию вне сервера и помните, что пароль всё равно остаётся обязательным и полезным.',
    },
    {
      type: 'heading',
      id: 'player-ids',
      text: '2. SteamID64 и Xbox/PlayFab ID на кроссплей-сервере',
    },
    {
      type: 'paragraph',
      text: 'Формат ID зависит от того, запущен ли сервер с `-crossplay`. Обычный Steam-сервер использует чистый 17-значный SteamID64. Кроссплей-сервер использует платформенные префиксы PlayFab/Xbox и Steam: для Steam игроков это `Steam_<SteamID64>`, а игроки Xbox / Microsoft Store определяются по ID аккаунта Xbox/PlayFab в виде `Xbox_<id>`. Всегда копируйте точный ID из лога подключений сервера, а не угадывайте.',
    },
    {
      type: 'list',
      items: [
        'Steam-only сервер: чистый SteamID64 вроде `76561198012345678` — не имя профиля и не короткая форма SteamID3 `[U:1:...]`.',
        'Кроссплей-сервер: формы с префиксом вроде `Steam_76561198012345678` и `Xbox_2535412345678901`.',
        'Если сервер могут переключать между кроссплеем и Steam-only, добавляйте для Steam-игроков обе формы — чистый SteamID64 и `Steam_`; несовпадающие строки игнорируются.',
        'Находите ID в логе сервера при подключении игрока или в списке игроков/консоли. Никогда не угадывайте Xbox ID и не используйте PlayFab ID, которого лог не показывает для этого игрока.',
        'Сервер следит за файлами на лету, поэтому обычные правки применяются без перезапуска; если нового админа всё ещё не признают, попросите его переподключиться или перезапустите сервер.',
      ],
    },
    {
      type: 'heading',
      id: 'backup-tuning',
      text: '3. Настройка -saveinterval, -backups, -backupshort и -backuplong',
    },
    {
      type: 'paragraph',
      text: 'Выделенный сервер Valheim сохраняет мир по интервалу и хранит автоматические ротации. Флаги командной строки ниже управляют частотой сохранений и числом копий. Значения по умолчанию: `-saveinterval 1800` (30 минут), `-backups 4`, `-backupshort 7200` (2 часа между короткими бэкапами) и `-backuplong 43200` (12 часов между долгими бэкапами).',
    },
    {
      type: 'list',
      items: [
        '`-saveinterval <секунды>`: интервал автосохранений. `1200` (20 минут) — хороший баланс для активного сервера; слишком малые значения дают частые записи на диск и короткие паузы при сохранении.',
        '`-backups <количество>`: сколько автоматических ротаций хранить для мира. Для публичного сервера увеличьте до `6–10`, чтобы плохое обновление или поздно обнаруженный грифер не вытеснил последнюю хорошую копию.',
        '`-backupshort <секунды>`: сколько сервер создаёт коротких бэкапов. Не ставьте значение меньше интервала сохранения.',
        '`-backuplong <секунды>`: интервал долгосрочных бэкапов в ротации. `43200` даёт две долгосрочные копии в сутки.',
        'В Docker дополнительно оставляйте включёнными архивы `BACKUPS_CRON` в `/config/backups` как второй слой защиты помимо встроенной ротации Valheim.',
      ],
    },
    {
      type: 'code',
      filename: 'start_my_server.sh (excerpt)',
      lang: 'bash',
      code: startArgsCode,
    },
    {
      type: 'code',
      filename: 'docker-compose.yml (excerpt)',
      lang: 'yaml',
      code: dockerEnvCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Редактируйте копию скрипта запуска',
      text: 'Steam-обновления перезаписывают оригинальные `start_headless_server.bat` и `start_server.sh`, поставляемые с выделенным сервером. Держите собственную пару `start_my_server.sh` / `start_my_server.bat` и указывайте на неё в systemd или ярлыке запуска, чтобы флаги запуска и настройки бэкапов переживали обновления.',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Копируйте весь каталог сохранений, а не только .db',
      text: 'Копируйте также `adminlist.txt`, `bannedlist.txt`, `permittedlist.txt` и конфигурацию запуска. Восстановление мира без списков админов и банов может незаметно лишить прав персонал или разбанить игроков.',
    },
    {
      type: 'heading',
      id: 'restore-world',
      text: '4. Безопасное восстановление .db/.fwl',
    },
    {
      type: 'paragraph',
      text: 'Старые сохранения Valheim — это пара файлов: `<WorldName>.db` хранит данные мира, а `<WorldName>.fwl` — метаданные мира. Valheim 1.0+ пишет папку мира (файлы вроде `_main.1.db2`, `_main.1.fwl2`, `.chunk` и маркер `.ok`). В обоих форматах сервер оставляет копии `.old` и автоматические снимки. Правило одно: сначала остановите сервер, восстанавливайте файлы из одного времени или одного снимка и сохраните текущие сломанные файлы отдельно на случай, если понадобится другая копия.',
    },
    {
      type: 'code',
      filename: 'backup-and-inspect.sh',
      lang: 'bash',
      code: backupInspectCode,
    },
    {
      type: 'code',
      filename: 'restore-world.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'list',
      items: [
        'Для старых сохранений .db/.fwl копируйте пару из одного набора `.old` или папки авто-бэкапа. `.db` из одного времени и `.fwl` из другого могут повредить или сбросить мир.',
        'Для папок мира Valheim 1.0 заменяйте папку целиком, а не отдельные `.chunk`-файлы, и следите, чтобы имя папки совпадало со значением `-world`.',
        'Пару `.db` + `.fwl` из pre-1.0 можно положить в `worlds_local` и дать серверу сконвертировать её при старте; проверьте это на копии перед перезаписью живого мира.',
        'После копирования проверьте владельца (`chown -R valheim:valheim ...` или UID/GID из Docker) и свободное место — прерванное из-за полного диска сохранение частая причина повреждений.',
        'Верните мир в `worlds_local` под правильным именем, запустите сервер и следите за логом до успешной загрузки мира и первого сохранения.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Никогда не меняйте сохранения при работающем сервере',
      text: 'Valheim держит файлы мира открытыми и пишет их по интервалу сохранения. Копирование, удаление или восстановление `.db`/`.fwl` на живом сервере может перезаписать восстановленные файлы при следующем сохранении. Остановите процесс (или контейнер) и дождитесь завершения перед работой с `worlds_local`.',
    },
    {
      type: 'heading',
      id: 'crossplay-join-codes',
      text: '5. Решение проблем с кодами подключения кроссплея',
    },
    {
      type: 'paragraph',
      text: 'При включённом кроссплее (`-crossplay` в команде запуска или `CROSSPLAY: "true"` в `ghcr.io/community-valheim-tools/valheim-server` — не добавляйте также `-crossplay` в Docker `SERVER_ARGS`) Valheim использует PlayFab для соединения клиентов Steam, Xbox и Microsoft Store, а сервер печатает в логе код подключения. Игроки могут подключаться по коду Join Game → Join Code, по публичному IP и порту или через браузер серверов, но локальный/LAN-адрес и loopback IP в режиме кроссплея не работают. Steam-only сервер использует список серверов или прямой вход по публичному IP:порт.',
    },
    {
      type: 'code',
      filename: 'поиск кода подключения в логах',
      lang: 'bash',
      code: crossplayLogCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Убедитесь, что кроссплей действительно включён: в скрипте запуска должен быть `-crossplay`, а у контейнера — `CROSSPLAY: "true"`. После изменения перезапустите сервер.',
        'Откройте лог и скопируйте текущий код подключения точно. Код меняется после перезапуска сервера, поэтому старые коды из Discord или скриншотов перестают работать.',
        'К серверу с кроссплеем можно подключаться по коду подключения, по публичному IP и порту или через игровой браузер серверов — но нельзя по локальному/LAN-адресу или loopback IP (например, 127.0.0.1 или 192.168.x.x).',
        'Проверьте пароль и версию сервера: у всех должен быть один патч Valheim. Если сервер с модами, всем кроссплей-игрокам нужны совпадающие моды и версии (многие моды BepInEx недоступны на Xbox).',
        'Убедитесь, что у сервера есть исходящий доступ в интернет к PlayFab и что файрвол хоста пропускает исходящий трафик; при кроссплее трафик идёт через PlayFab relay, поэтому проброс портов не требуется. Держите UDP 2456–2457 открытыми только для прямых подключений по IP / Steam query. UDP 2458 (игровой порт + 2) необязателен — README Docker-образа упоминает его для crossplay-бэкенда и модов с RPC; открывайте его, только если документация мода об этом просит.',
        'Если код всё равно не работает, перезапустите сервер один раз, скопируйте свежий код из лога и проверьте с чистого клиента без модов до изменения файрвола и портов.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Код подключения меняется после каждого перезапуска',
      text: 'Не закрепляйте код подключения в Discord без плана обновления. Публикуйте актуальный код после каждого перезапуска или закрепите название сервера и просите игроков обращаться к админам за свежим кодом, если старый отклонён.',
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
        'Добавьте ID админов и разрешённых игроков в каталог сохранений в том же формате, что пишет сервер (чистый SteamID64 или префиксы `Steam_`/`Xbox_`).',
        'Оставляйте `permittedlist.txt` пустым для сервера только с паролем или полным для режима белого списка — и не забудьте включить туда админов.',
        'Настройте `-saveinterval`, `-backups`, `-backupshort` и `-backuplong` в скрипте запуска или Docker `SERVER_ARGS`.',
        'Копируйте весь каталог `worlds_local` и файлы списков во внешнее хранилище по расписанию.',
        'При восстановлении остановите сервер, верните согласованную пару `.db`/`.fwl` или целую папку мира и проверьте лог на ошибки загрузки.',
        'Для кроссплея копируйте свежий код подключения из лога после каждого перезапуска и проверяйте его с чистого клиента.',
      ],
    },
  ],
};

export default content;
