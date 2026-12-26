import type { GuideContent } from '../guides';

const pathsCode = String.raw`Linux:   Pal/Saved/Config/LinuxServer/PalWorldSettings.ini
Windows: Pal\Saved\Config\WindowsServer\PalWorldSettings.ini`;

const singleLineIni = [
  '[/Script/Pal.PalGameWorldSettings]',
  'OptionSettings=(Difficulty=None,DayTimeSpeedRate=1.000000,NightTimeSpeedRate=1.000000,ExpRate=1.000000,PalCaptureRate=1.000000,PalSpawnNumRate=1.000000,PalEggDefaultHatchingTime=72.000000,BaseCampMaxNum=64,BaseCampWorkerMaxNum=15,ServerPlayerMaxNum=32,ServerName="SrvCraft Palworld",ServerDescription="Community server",AdminPassword="CHANGE_ME_ADMIN_PASSWORD",ServerPassword="",PublicPort=8211,RCONEnabled=False,RCONPort=25575,DeathPenalty=All,bEnableInvaderEnemy=True)',
].join('\n');

const lineCheckCode = [
  "grep -c '^OptionSettings=' Pal/Saved/Config/LinuxServer/PalWorldSettings.ini",
  '# must print 1 — if it prints 0, the line is wrapped or malformed',
].join('\n');

const ufwCode = [
  "sudo ufw allow 8211/udp comment 'Palworld game port'",
  "sudo ufw allow 27015/udp comment 'Palworld query port'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const excerptCode =
  'OptionSettings=(...,BaseCampMaxNum=64,BaseCampWorkerMaxNum=15,PalSpawnNumRate=1.000000,ServerPlayerMaxNum=32,...)';

const ramScript = String.raw`ps -eo pid,rss,etime,cmd | grep -E '[P]alServer' | awk '{printf "pid=%s rss=%d MB uptime=%s\n", $1, $2/1024, $3}'`;

const restartScript = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'RCON_HOST="127.0.0.1"',
  'RCON_PORT="${RCON_PORT:-25575}"',
  'RCON_PASS="${RCON_PASSWORD:?set RCON_PASSWORD}"',
  '',
  '# Requires rcon-cli (gorcon/rcon-cli) or mcrcon on the host',
  'rcon-cli --host "$RCON_HOST" --port "$RCON_PORT" --password "$RCON_PASS" "Save"',
  'rcon-cli --host "$RCON_HOST" --port "$RCON_PORT" --password "$RCON_PASS" "Shutdown 30 Server restart in 30 seconds"',
  '',
  '# With systemd Restart=always the server comes back after the 30s countdown.',
].join('\n');

const systemdCode = ['[Service]', 'Restart=always', 'RestartSec=10'].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Palworld’s dedicated server is configured by a single long `OptionSettings=(...)` line inside `PalWorldSettings.ini`. Most “my settings did nothing” and “the server eats all RAM” reports come down to two things: the file is in the wrong platform folder or the line was wrapped, and base/Pal limits were raised far past what the host can simulate. This guide fixes both without touching the game files.',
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
      text: 'The example above is a compact set of the most useful keys. If you need an option that is not listed, start from the full line in `DefaultPalWorldSettings.ini` and edit values in place — whichever line you use, keep it on a single physical line.',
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
      text: 'Ports: 8211/udp for players, 27015/udp for queries',
    },
    {
      type: 'paragraph',
      text: 'Players connect to UDP port `8211` by default (`PublicPort=8211`). The server also uses UDP `27015` for the Steam query port so it shows up in the community server list with player counts. Both are UDP — opening TCP is not needed for gameplay.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'If you change `PublicPort`, also pass `-port=<port>` on the server command line and update the firewall rule; if the query port is changed with `-queryport=<port>`, open that UDP port too. On Windows, create inbound UDP rules for 8211 and 27015 in Windows Defender Firewall. RCON, when enabled, uses TCP port `25575` by default — keep it closed to the internet or restricted to your admin IP.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'RCON exposure',
      text: 'Never enable `RCONEnabled=True` with an empty or weak `AdminPassword` and leave TCP 25575 open to the world. Restrict it with firewall rules or a VPN and use a long random password.',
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
        '`BaseCampMaxNum=64` (vanilla max 128) — lower to 32–64 when many players are online or the host is tight on RAM. A server-wide cap of 64 bases is plenty for most communities.',
        '`BaseCampWorkerMaxNum=15` — vanilla workers per base. Keep 15 or lower; raising it toward 50 stacks AI and pathfinding load and is the first thing to cut if tick rate drops.',
        '`PalSpawnNumRate=1.0` — wild Pal density multiplier. Values above 1.5–2.0 dramatically increase entity and AI load, memory use and save size.',
        '`ServerPlayerMaxNum=32` (or 16 on a 16 GB host) — every player loads nearby bases and Pals; do not set 128 on a VPS sized for 16.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Guild bases add up',
      text: '`BaseCampMaxNum` is a server-wide cap, not a per-guild cap. On a small host, 32–64 bases and 15 workers is plenty; lowering `BaseCampWorkerMaxNum` to 12–15 is far less disruptive than cutting `PalSpawnNumRate`.',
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
      text: 'With RCON enabled and an RCON client such as `rcon-cli` installed on the host, save the world and shut down gracefully so players get a countdown. The systemd unit restarts the server after shutdown.',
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
      text: 'Schedule the script once every 12–24 hours with cron or a systemd timer. For Docker, `docker compose restart` works too, but still send `Save` first via RCON if players are online.',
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
        'Stop the server cleanly (RCON `Shutdown 10` or `systemctl stop palworld`).',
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
      text: 'Выделенный сервер Palworld настраивается одной длинной строкой `OptionSettings=(...)` в файле `PalWorldSettings.ini`. Большинство жалоб «настройки не применились» и «сервер съел всю RAM» сводятся к двум вещам: файл лежит в папке не той платформы или строка перенесена, а лимиты баз и палов подняты намного выше того, что хост способен симулировать. Этот гайд исправляет обе проблемы без правки файлов игры.',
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
      text: 'Пример выше — компактный набор самых полезных ключей. Если нужен параметр, которого здесь нет, возьмите полную строку из `DefaultPalWorldSettings.ini` и меняйте значения на месте. Какую бы строку вы ни использовали, она должна оставаться на одной физической строке.',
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
      text: 'Порты: 8211/udp для игроков, 27015/udp для запросов',
    },
    {
      type: 'paragraph',
      text: 'Игроки подключаются по UDP-порту `8211` по умолчанию (`PublicPort=8211`). Сервер также использует UDP `27015` как Steam query, чтобы отображаться в списке серверов с числом игроков. Оба порта — UDP, открывать TCP для игры не нужно.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Если меняете `PublicPort`, также передайте `-port=<port>` в командной строке запуска и обновите правило файрвола; если query-порт изменён через `-queryport=<port>`, откройте и его по UDP. В Windows создайте входящие UDP-правила для 8211 и 27015 в брандмауэре Windows Defender. RCON при включении использует TCP-порт `25575` по умолчанию — держите его закрытым от интернета или ограничьте своим админским IP.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Открытый RCON',
      text: 'Никогда не включайте `RCONEnabled=True` с пустым или слабым `AdminPassword` и не оставляйте TCP 25575 открытым всему интернету. Ограничьте его правилами файрвола или VPN и используйте длинный случайный пароль.',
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
        '`BaseCampMaxNum=64` (ванильный максимум 128) — снижайте до 32–64, если онлайн большой или хосту не хватает RAM. 64 баз на весь сервер достаточно для большинства сообществ.',
        '`BaseCampWorkerMaxNum=15` — ванильное число рабочих на базе. Оставляйте 15 или меньше; повышение к 50 умножает нагрузку на ИИ и поиск пути, и это первое, что стоит урезать при падении тикрейта.',
        '`PalSpawnNumRate=1.0` — множитель плотности диких палов. Значения выше 1,5–2,0 резко увеличивают число сущностей, нагрузку на ИИ, память и размер сохранений.',
        '`ServerPlayerMaxNum=32` (или 16 на хосте с 16 ГБ) — каждый игрок загружает соседние базы и палов; не ставьте 128 на VPS, рассчитанный на 16.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Базы гильдий суммируются',
      text: '`BaseCampMaxNum` — лимит на весь сервер, а не на гильдию. На небольшом хосте 32–64 баз и 15 рабочих — достаточно; снижение `BaseCampWorkerMaxNum` до 12–15 гораздо менее болезненно, чем урезание `PalSpawnNumRate`.',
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
      text: 'Если RCON включён и на хосте установлен RCON-клиент вроде `rcon-cli`, сохраните мир и завершите работу корректно, чтобы игроки получили обратный отсчёт. systemd-юнит перезапустит сервер после остановки.',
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
      text: 'Запускайте скрипт раз в 12–24 часа через cron или systemd timer. Для Docker подойдёт и `docker compose restart`, но если игроки онлайн, всё равно сначала отправьте `Save` через RCON.',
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
        'Корректно остановите сервер (RCON `Shutdown 10` или `systemctl stop palworld`).',
        'Сделайте бэкап `Pal/Saved/SaveGames/` и текущего `PalWorldSettings.ini`.',
        'Отредактируйте файл в LinuxServer или WindowsServer, оставив `OptionSettings=(...)` в одной строке.',
        'Запустите сервер и проверьте лог на ошибки парсинга настроек или предупреждения об откате к значениям по умолчанию.',
        'Наблюдайте за RSS в течение часа после изменения; если память растёт быстро, сначала откатите увеличение баз, рабочих или плотности спавна.',
      ],
    },
  ],
};

export default content;
