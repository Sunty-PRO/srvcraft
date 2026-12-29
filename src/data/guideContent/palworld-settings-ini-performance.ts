import type { GuideContent } from '../guides';

const pathsCode = String.raw`Linux:   Pal/Saved/Config/LinuxServer/PalWorldSettings.ini
Windows: Pal\Saved\Config\WindowsServer\PalWorldSettings.ini`;

const singleLineIni = [
  '[/Script/Pal.PalGameWorldSettings]',
  'OptionSettings=(DayTimeSpeedRate=1.000000,NightTimeSpeedRate=1.000000,ExpRate=1.000000,PalCaptureRate=1.000000,PalSpawnNumRate=1.000000,PalEggDefaultHatchingTime=72.000000,BaseCampMaxNum=64,BaseCampMaxNumInGuild=4,BaseCampWorkerMaxNum=15,MaxBuildingLimitNum=0,ServerPlayerMaxNum=32,ServerName="SrvCraft Palworld",ServerDescription="Community server",AdminPassword="CHANGE_ME_ADMIN_PASSWORD",ServerPassword="",PublicPort=8211,RESTAPIEnabled=True,RESTAPIPort=8212,RCONEnabled=False,DeathPenalty=All,bEnableInvaderEnemy=True)',
].join('\n');

const lineCheckCode = [
  "grep -c '^OptionSettings=' Pal/Saved/Config/LinuxServer/PalWorldSettings.ini",
  '# must print 1 — if it prints 0, the line is wrapped or malformed',
].join('\n');

const ufwCode = [
  "sudo ufw allow OpenSSH",
  "sudo ufw allow 8211/udp comment 'Palworld game port'",
  "# Optional: only for COMMUNITY=true / -publiclobby (community server tab)",
  "# sudo ufw allow 27015/udp comment 'Palworld community server port'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const excerptCode =
  'OptionSettings=(...,BaseCampMaxNum=64,BaseCampMaxNumInGuild=4,BaseCampWorkerMaxNum=15,MaxBuildingLimitNum=0,PalSpawnNumRate=1.000000,ServerPlayerMaxNum=32,...)';

const ramScript = String.raw`ps -eo pid,rss,etime,cmd | grep -E '[P]alServer' | awk '{printf "pid=%s rss=%d MB uptime=%s\n", $1, $2/1024, $3}'`;

const restartScript = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  '# REST API is the supported admin interface; RCON is deprecated in 1.1.',
  'REST_API="http://127.0.0.1:8212/v1/api"',
  'ADMIN_PASSWORD="${PAL_ADMIN_PASSWORD:?set PAL_ADMIN_PASSWORD}"',
  '',
  'curl -fsS -u "admin:$ADMIN_PASSWORD" -X POST "$REST_API/save"',
  'curl -fsS -u "admin:$ADMIN_PASSWORD" -H "Content-Type: application/json" \\',
  '  -X POST -d \'{"waittime":30,"message":"Server restart in 30 seconds"}\' "$REST_API/shutdown"',
  '',
  '# With systemd Restart=always the server comes back after the 30s countdown.',
].join('\n');

const systemdCode = ['[Service]', 'Restart=always', 'RestartSec=10'].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Palworld’s dedicated server (current game release v1.1.1; official server docs describe 1.1) is configured by a single long `OptionSettings=(...)` line inside `PalWorldSettings.ini`. Most “my settings did nothing” and “the server eats all RAM” reports come down to two things: the file is in the wrong platform folder or the line was wrapped, and base/Pal limits were raised far past what the host can simulate. This guide fixes both without touching the game files.',
    },
    {
      type: 'heading',
      id: 'ini-path',
      text: 'Exact path for PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'The Palworld dedicated server ships `DefaultPalWorldSettings.ini` as a template and reads your live configuration from `PalWorldSettings.ini` inside the platform config folder. On Linux (SteamCMD install) the path is `Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` under the server root. On Windows it is `Pal/Saved/Config/WindowsServer/PalWorldSettings.ini`.',
    },
    {
      type: 'code',
      filename: 'server paths',
      lang: 'text',
      code: pathsCode,
    },
    {
      type: 'paragraph',
      text: 'If `PalWorldSettings.ini` does not exist yet, copy `DefaultPalWorldSettings.ini` to the path above and edit the copy. Stop the server before editing: `OptionSettings` is read at startup, so changes made while the server is running are not applied until the next restart.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Wrong OS folder',
      text: 'A surprisingly common mistake is editing `WindowsServer/PalWorldSettings.ini` on a Linux host or vice versa. The server silently ignores the wrong platform’s folder and keeps using defaults.',
    },
    {
      type: 'heading',
      id: 'single-line-syntax',
      text: 'OptionSettings must stay on one line',
    },
    {
      type: 'paragraph',
      text: '`PalWorldSettings.ini` has a section header and one long `OptionSettings=(...)` line. Every key/value pair is comma-separated, strings are wrapped in double quotes, booleans use `True`/`False`, and there must be no line breaks, tabs or pretty-printing inside the parentheses. A newline inside `OptionSettings` is the fastest way to make the server ignore the whole file and fall back to defaults.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini',
      lang: 'ini',
      code: singleLineIni,
    },
    {
      type: 'paragraph',
      text: 'The example above is a compact set of the most useful keys. If you need an option that is not listed, start from the full line in `DefaultPalWorldSettings.ini` and edit values in place — whichever line you use, keep it on a single physical line. `Difficulty=None` is a legacy key still present in `DefaultPalWorldSettings.ini`, but the official 1.1 Configuration parameters page does not list it and notes that reserved and deprecated parameters exist; tune the individual multipliers instead of relying on `Difficulty`.',
    },
    {
      type: 'code',
      filename: 'check-single-line.sh',
      lang: 'bash',
      code: lineCheckCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Edit with a mono editor, not a word processor',
      text: 'Keep the file UTF-8 without BOM. Do not paste it through tools that wrap long lines or turn quotes into typographic quotes — both break the `OptionSettings` parser.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-settings',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Ports: UDP 8211 for players (UDP 27015 only for community servers)',
    },
    {
      type: 'paragraph',
      text: 'Players connect to UDP `8211` by default. The actual listening port is set with the `-port=8211` launch argument (or Docker `PORT`); `PublicPort=8211` only advertises the external port for a community server and does **not** change the port the server listens on. Private servers do not need a separate query port: the base game port is `8211/udp`, and `-queryport` is not listed on the official 1.1 Arguments/Requirements pages. UDP `27015` is only relevant for the community servers tab (`COMMUNITY=true` / `-publiclobby`; the thijsvanloef image README marks `27015/udp` as required for the community servers tab, while the official Pocketpair Docker sample publishes only `8211/udp`). Both are UDP — opening TCP is not needed for gameplay.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'If you change the listening port, pass the matching `-port=<port>` (or Docker `PORT`) and update the firewall rule; only change `PublicPort` when an external proxy/NAT maps a different advertised port for a community server. On Windows, create an inbound UDP rule for 8211 in Windows Defender Firewall; add UDP 27015 only if you enable the community servers tab. For remote admin prefer the REST API (`RESTAPIEnabled=True`, TCP 8212) and keep it behind firewall or an SSH tunnel; RCON (TCP 25575) is officially deprecated in 1.1 and scheduled to stop functioning in an upcoming update.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Remote admin exposure: REST API instead of deprecated RCON',
      text: 'Official 1.1 docs mark RCON as deprecated and say it is scheduled to stop functioning in an upcoming update. Use `RESTAPIEnabled=True` with `RESTAPIPort=8212` and a long random `AdminPassword`. Never expose TCP 8212 or legacy RCON 25575 to the world without firewall rules or a VPN.',
    },
    {
      type: 'heading',
      id: 'base-limits',
      text: 'Safe base and Pal limits',
    },
    {
      type: 'paragraph',
      text: 'Each active base keeps its structures, work assignments and Pals simulated. Raising limits multiplies server memory and CPU use quickly, especially on a 16 GB host. These values are a safe baseline for a 16–32 GB community server:',
    },
    {
      type: 'code',
      filename: 'OptionSettings excerpt',
      lang: 'ini',
      code: excerptCode,
    },
    {
      type: 'list',
      items: [
        '`BaseCampMaxNum=64` (vanilla max 128) — server-wide cap. Lower to 32–64 when many players are online or the host is tight on RAM.',
        '`BaseCampMaxNumInGuild=4` (default 4, official max 10) — bases per single guild. Raising it increases processing load; keep 4 or lower on 16 GB hosts.',
        '`BaseCampWorkerMaxNum=15` — vanilla workers per base (official max 50). Keep 15 or lower; raising it toward 30–50 stacks AI and pathfinding load and is the first thing to cut if tick rate drops.',
        '`MaxBuildingLimitNum=0` — per-player structure cap; 0 means unlimited. Set a finite value such as 1000–3000 on busy servers to limit save size and simulation load.',
        '`PalSpawnNumRate=1.0` — wild Pal density multiplier. Values above 1.5–2.0 dramatically increase entity and AI load, memory use and save size.',
        '`ServerPlayerMaxNum=32` (default 32; or 16 on a 16 GB host) — every player loads nearby bases and Pals; do not set 128 on a VPS sized for 16.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Guild bases add up',
      text: '`BaseCampMaxNum` is a server-wide cap, while `BaseCampMaxNumInGuild` (default 4, max 10) is the per-guild limit. On a small host, 32–64 total bases, 4 guild bases and 15 workers is plenty; lowering `BaseCampWorkerMaxNum` to 12–15 is far less disruptive than cutting `PalSpawnNumRate`.',
    },
    {
      type: 'heading',
      id: 'ram-stability',
      text: 'RAM stability: why scheduled restarts help',
    },
    {
      type: 'paragraph',
      text: 'The Palworld dedicated server has a known pattern of gradual memory growth over long uptimes, commonly reported as a memory leak by server owners. Even after patches, long-running worlds with many bases can creep upward until the OS kills the process. Track RSS and restart on a schedule during a low-population window. Estimate your player count, base load and host RAM headroom with the [Palworld RAM & CPU Calculator](/en/palworld/ram-calculator/).',
    },
    {
      type: 'code',
      filename: 'check-palworld-ram.sh',
      lang: 'bash',
      code: ramScript,
    },
    {
      type: 'paragraph',
      text: 'With the REST API enabled (`RESTAPIEnabled=True`, `RESTAPIPort=8212`) save the world and shut down gracefully so players get a countdown. RCON is deprecated in 1.1, so the script below uses `POST /v1/api/save` (no request body) and `POST /v1/api/shutdown` (JSON body with `waittime` and `message`) with Basic Auth `admin:<AdminPassword>`. The systemd unit restarts the server after shutdown.',
    },
    {
      type: 'code',
      filename: 'palworld-restart.sh',
      lang: 'bash',
      code: restartScript,
    },
    {
      type: 'code',
      filename: 'systemd unit excerpt',
      lang: 'ini',
      code: systemdCode,
    },
    {
      type: 'paragraph',
      text: 'Schedule the script once every 12–24 hours with cron or a systemd timer. For Docker, `docker compose restart` works too, but still save first via the REST API `/v1/api/save` if players are online.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Restart with a warning, not kill -9',
      text: 'Always announce and save first. `kill -9` or `docker kill` on Palworld can lose recent world progress and leave a corrupted save. Add memory alerts at 80–85% of host RAM so you see the creep before the OOM killer does.',
    },
    {
      type: 'heading',
      id: 'apply-changes',
      text: 'Applying changes and checking logs',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Stop the server cleanly (REST API `/v1/api/shutdown` or `systemctl stop palworld`; RCON is deprecated).',
        'Back up `Pal/Saved/SaveGames/` and the current `PalWorldSettings.ini`.',
        'Edit the LinuxServer or WindowsServer file, keeping `OptionSettings=(...)` on one line.',
        'Start the server and check the log for settings parsing errors or fallback-to-default warnings.',
        'Watch RSS for an hour after the change; if memory climbs quickly, revert the base, worker or spawn-rate increase first.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер Palworld (актуальный релиз игры v1.1.1; официальная документация сервера описывает версию 1.1) настраивается одной длинной строкой `OptionSettings=(...)` в файле `PalWorldSettings.ini`. Большинство жалоб «настройки не применились» и «сервер съел всю RAM» сводятся к двум вещам: файл лежит в папке не той платформы или строка перенесена, а лимиты баз и палов подняты намного выше того, что хост способен симулировать. Этот гайд исправляет обе проблемы без правки файлов игры.',
    },
    {
      type: 'heading',
      id: 'ini-path',
      text: 'Точный путь к PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'Выделенный сервер Palworld поставляется с шаблоном `DefaultPalWorldSettings.ini`, а рабочие настройки читает из `PalWorldSettings.ini` в папке конфигурации платформы. На Linux (установка через SteamCMD) путь — `Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` в корне сервера. На Windows — `Pal/Saved/Config/WindowsServer/PalWorldSettings.ini`.',
    },
    {
      type: 'code',
      filename: 'server paths',
      lang: 'text',
      code: pathsCode,
    },
    {
      type: 'paragraph',
      text: 'Если `PalWorldSettings.ini` ещё не существует, скопируйте `DefaultPalWorldSettings.ini` по пути выше и редактируйте копию. Остановите сервер перед правкой: `OptionSettings` читается при запуске, поэтому изменения на работающем сервере не применятся до следующего перезапуска.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Не та папка ОС',
      text: 'Очень частая ошибка — редактировать `WindowsServer/PalWorldSettings.ini` на Linux-хосте или наоборот. Сервер молча игнорирует папку чужой платформы и продолжает работать со значениями по умолчанию.',
    },
    {
      type: 'heading',
      id: 'single-line-syntax',
      text: 'OptionSettings должна оставаться одной строкой',
    },
    {
      type: 'paragraph',
      text: '`PalWorldSettings.ini` состоит из заголовка секции и одной длинной строки `OptionSettings=(...)`. Все пары ключ/значение разделяются запятыми, строки заключаются в двойные кавычки, булевы значения пишутся как `True`/`False`, а внутри скобок не должно быть переносов строк, табуляции или форматирования. Перенос строки внутри `OptionSettings` — самый быстрый способ заставить сервер проигнорировать весь файл и откатиться к значениям по умолчанию.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini',
      lang: 'ini',
      code: singleLineIni,
    },
    {
      type: 'paragraph',
      text: 'Пример выше — компактный набор самых полезных ключей. Если нужен параметр, которого здесь нет, возьмите полную строку из `DefaultPalWorldSettings.ini` и меняйте значения на месте. Какую бы строку вы ни использовали, она должна оставаться на одной физической строке. `Difficulty=None` — устаревший ключ, который всё ещё есть в `DefaultPalWorldSettings.ini`, но официальная страница Configuration parameters 1.1 его не перечисляет и отмечает, что существуют зарезервированные и устаревшие параметры; настраивайте отдельные множители вместо ставки на `Difficulty`.',
    },
    {
      type: 'code',
      filename: 'check-single-line.sh',
      lang: 'bash',
      code: lineCheckCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Редактируйте в моношрифтовом редакторе, а не в текстовом процессоре',
      text: 'Сохраняйте файл в UTF-8 без BOM. Не пропускайте его через инструменты, которые переносят длинные строки или заменяют кавычки на типографские, — и то и другое ломает парсер `OptionSettings`.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-settings',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Порты: UDP 8211 для игроков (UDP 27015 — только для серверов сообщества)',
    },
    {
      type: 'paragraph',
      text: 'Игроки подключаются по UDP `8211` по умолчанию. Реальный порт прослушивания задаётся аргументом запуска `-port=8211` (или Docker `PORT`); `PublicPort=8211` лишь объявляет внешний advertised-порт для community-сервера и **не** меняет порт прослушивания. Приватным серверам отдельный query-порт не нужен: базовый игровой порт — `8211/udp`, а `-queryport` не указан на официальных страницах Arguments/Requirements 1.1. UDP `27015` нужен только для вкладки серверов сообщества (`COMMUNITY=true` / `-publiclobby`; README образа thijsvanloef помечает `27015/udp` как обязательный для вкладки серверов сообщества, а официальный пример Pocketpair Docker публикует только `8211/udp`). Оба порта — UDP, открывать TCP для игры не нужно.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Если меняете порт прослушивания, передайте соответствующий `-port=<port>` (или Docker `PORT`) и обновите правило файрвола; меняйте `PublicPort` только когда внешний прокси/NAT транслирует другой advertised-порт для community-сервера. В Windows создайте входящее UDP-правило для 8211 в брандмауэре Windows Defender; добавляйте UDP 27015, только если включаете вкладку серверов сообщества. Для удалённого администрирования предпочитайте REST API (`RESTAPIEnabled=True`, TCP 8212) и держите его за файрволом или SSH-туннелем; RCON (TCP 25575) официально устарел в 1.1 и запланирован к отключению в одном из будущих обновлений.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Доступ к админ-API: REST вместо устаревшего RCON',
      text: 'Официальная документация 1.1 помечает RCON как deprecated и сообщает, что он перестанет работать в одном из будущих обновлений. Используйте `RESTAPIEnabled=True` с `RESTAPIPort=8212` и длинным случайным `AdminPassword`. Никогда не открывайте TCP 8212 или устаревший RCON 25575 всему интернету без правил файрвола или VPN.',
    },
    {
      type: 'heading',
      id: 'base-limits',
      text: 'Безопасные лимиты баз и палов',
    },
    {
      type: 'paragraph',
      text: 'Каждая активная база держит в симуляции постройки, рабочих и палов. Повышение лимитов быстро умножает потребление RAM и CPU, особенно на хосте с 16 ГБ. Эти значения — безопасная база для сервера на 16–32 ГБ:',
    },
    {
      type: 'code',
      filename: 'OptionSettings excerpt',
      lang: 'ini',
      code: excerptCode,
    },
    {
      type: 'list',
      items: [
        '`BaseCampMaxNum=64` (ванильный максимум 128) — лимит на весь сервер. Снижайте до 32–64, если онлайн большой или хосту не хватает RAM.',
        '`BaseCampMaxNumInGuild=4` (по умолчанию 4, официальный максимум 10) — баз на одну гильдию. Повышение увеличивает нагрузку; на хостах с 16 ГБ оставляйте 4 или меньше.',
        '`BaseCampWorkerMaxNum=15` — ванильное число рабочих на базе (официальный максимум 50). Оставляйте 15 или меньше; повышение к 30–50 умножает нагрузку на ИИ и поиск пути, и это первое, что стоит урезать при падении тикрейта.',
        '`MaxBuildingLimitNum=0` — лимит построек на игрока; 0 означает без ограничений. На нагруженных серверах задайте конечное значение вроде 1000–3000, чтобы ограничить размер сохранений и нагрузку симуляции.',
        '`PalSpawnNumRate=1.0` — множитель плотности диких палов. Значения выше 1,5–2,0 резко увеличивают число сущностей, нагрузку на ИИ, память и размер сохранений.',
        '`ServerPlayerMaxNum=32` (по умолчанию 32; или 16 на хосте с 16 ГБ) — каждый игрок загружает соседние базы и палов; не ставьте 128 на VPS, рассчитанный на 16.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Базы гильдий суммируются',
      text: '`BaseCampMaxNum` — лимит на весь сервер, а `BaseCampMaxNumInGuild` (по умолчанию 4, максимум 10) — лимит на гильдию. На небольшом хосте 32–64 баз всего, 4 базы на гильдию и 15 рабочих — достаточно; снижение `BaseCampWorkerMaxNum` до 12–15 гораздо менее болезненно, чем урезание `PalSpawnNumRate`.',
    },
    {
      type: 'heading',
      id: 'ram-stability',
      text: 'Стабильность RAM: зачем перезапуски по расписанию',
    },
    {
      type: 'paragraph',
      text: 'У выделенного сервера Palworld есть известная проблема постепенного роста памяти при долгом аптайме, которую владельцы серверов обычно называют утечкой памяти. Даже после патчей долгоживущие миры с большим числом баз могут постепенно съедать память, пока ОС не убьёт процесс. Следите за RSS и перезапускайте сервер по расписанию в часы низкого онлайна. Оцените число игроков, нагрузку баз и запас RAM хоста в [калькуляторе RAM и CPU Palworld](/ru/palworld/ram-calculator/).',
    },
    {
      type: 'code',
      filename: 'check-palworld-ram.sh',
      lang: 'bash',
      code: ramScript,
    },
    {
      type: 'paragraph',
      text: 'С включённым REST API (`RESTAPIEnabled=True`, `RESTAPIPort=8212`) сохраните мир и корректно завершите работу, чтобы игроки получили обратный отсчёт. RCON в 1.1 устарел, поэтому скрипт ниже использует `POST /v1/api/save` (без тела запроса) и `POST /v1/api/shutdown` (JSON-тело с `waittime` и `message`) с Basic Auth `admin:<AdminPassword>`. systemd-юнит перезапустит сервер после остановки.',
    },
    {
      type: 'code',
      filename: 'palworld-restart.sh',
      lang: 'bash',
      code: restartScript,
    },
    {
      type: 'code',
      filename: 'systemd unit excerpt',
      lang: 'ini',
      code: systemdCode,
    },
    {
      type: 'paragraph',
      text: 'Запускайте скрипт раз в 12–24 часа через cron или systemd timer. Для Docker подойдёт и `docker compose restart`, но если игроки онлайн, всё равно сначала сохраните мир через REST API `/v1/api/save`.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Перезапуск с предупреждением, а не kill -9',
      text: 'Всегда предупреждайте игроков и сохраняйте мир. `kill -9` или `docker kill` для Palworld может привести к потере недавнего прогресса и повреждению сохранения. Настройте оповещения о памяти на 80–85% RAM хоста, чтобы увидеть рост до того, как сработает OOM killer.',
    },
    {
      type: 'heading',
      id: 'apply-changes',
      text: 'Применение изменений и проверка логов',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Корректно остановите сервер (REST API `/v1/api/shutdown` или `systemctl stop palworld`; RCON устарел).',
        'Сделайте бэкап `Pal/Saved/SaveGames/` и текущего `PalWorldSettings.ini`.',
        'Отредактируйте файл в LinuxServer или WindowsServer, оставив `OptionSettings=(...)` в одной строке.',
        'Запустите сервер и проверьте лог на ошибки парсинга настроек или предупреждения об откате к значениям по умолчанию.',
        'Наблюдайте за RSS в течение часа после изменения; если память растёт быстро, сначала откатите увеличение баз, рабочих или плотности спавна.',
      ],
    },
  ],
};

export default content;
