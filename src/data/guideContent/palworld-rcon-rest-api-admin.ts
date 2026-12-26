import type { GuideContent } from '../guides';

const iniCode = [
  '[/Script/Pal.PalGameWorldSettings]',
  'OptionSettings=(AdminPassword="CHANGE_ME_LONG_ADMIN_PASSWORD",ServerName="SrvCraft Palworld",ServerPlayerMaxNum=16,PublicPort=8211,RCONEnabled=True,RCONPort=25575,RESTAPIEnabled=True,RESTAPIPort=8212)',
].join('\n');

const lineCheckCode = [
  "grep -c '^OptionSettings=' ~/palworld-server/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini",
  '# must print 1 — if it prints 0, the line is wrapped or malformed',
].join('\n');

const firewallCode = [
  'sudo ufw allow OpenSSH',
  'sudo ufw deny 25575/tcp',
  'sudo ufw deny 8212/tcp',
  '# Or allow only your admin IP instead of denying everything:',
  '# sudo ufw allow from 203.0.113.10 to any port 25575 proto tcp comment "Palworld RCON admin IP"',
  '# sudo ufw allow from 203.0.113.10 to any port 8212 proto tcp comment "Palworld REST API admin IP"',
  'sudo ufw status numbered',
].join('\n');

const tunnelCode = [
  '# From your admin workstation: forward both admin ports over SSH',
  'ssh -N -L 25575:127.0.0.1:25575 -L 8212:127.0.0.1:8212 palworld@SERVER_IP',
  '',
  '# Keep the tunnel open, then use localhost on your workstation',
].join('\n');

const dockerPortsCode = [
  'services:',
  '  palworld:',
  '    ports:',
  '      - "8211:8211/udp"',
  '      - "27015:27015/udp"',
  '      - "127.0.0.1:25575:25575/tcp"',
  '      - "127.0.0.1:8212:8212/tcp"',
].join('\n');

const rconCode = [
  'export RCON_PASSWORD="CHANGE_ME_LONG_ADMIN_PASSWORD"',
  '',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "ShowPlayers"',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "Save"',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "Broadcast Server restart in 10 minutes"',
  'rcon-cli --host 127.0.0.1 --port 25575 --password "$RCON_PASSWORD" "Shutdown 30 Server restarting in 30 seconds"',
].join('\n');

const apiCode = [
  'export PAL_ADMIN_PASSWORD="CHANGE_ME_LONG_ADMIN_PASSWORD"',
  'API="http://127.0.0.1:8212/v1/api"',
  '',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" "$API/info"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" "$API/players"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -H "Content-Type: application/json" \\',
  '  -X POST -d "{}" "$API/save"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -H "Content-Type: application/json" \\',
  '  -X POST -d \'{"message":"Server restart in 10 minutes"}\' "$API/broadcast"',
  'curl -fsS -u "admin:$PAL_ADMIN_PASSWORD" -H "Content-Type: application/json" \\',
  '  -X POST -d \'{"waittime":60,"message":"Scheduled maintenance restart"}\' "$API/shutdown"',
].join('\n');

const restartScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  '# /etc/palworld-admin.env should contain PAL_ADMIN_PASSWORD and be chmod 600 root:root',
  'set -a',
  '. /etc/palworld-admin.env',
  'set +a',
  '',
  'API="http://127.0.0.1:8212/v1/api"',
  'AUTH="admin:${PAL_ADMIN_PASSWORD:?set PAL_ADMIN_PASSWORD}"',
  '',
  'curl -fsS -u "$AUTH" -H "Content-Type: application/json" -X POST \\',
  '  -d \'{"message":"Scheduled restart in 60 seconds — find a safe spot"}\' "$API/broadcast" >/dev/null',
  'curl -fsS -u "$AUTH" -H "Content-Type: application/json" -X POST \\',
  '  -d "{}" "$API/save" >/dev/null',
  'curl -fsS -u "$AUTH" -H "Content-Type: application/json" -X POST \\',
  '  -d \'{"waittime":60,"message":"Server restarting for scheduled maintenance"}\' "$API/shutdown" >/dev/null',
  '',
  '# systemd Restart=always (or Docker restart: unless-stopped) starts the server again after exit.',
].join('\n');

const serverdExcerptCode = [
  '[Service]',
  'Restart=always',
  'RestartSec=15',
].join('\n');

const cronCode = [
  '# Run daily at 05:00 server time',
  '0 5 * * * /opt/palworld/restart-palworld.sh >> /var/log/palworld-restart.log 2>&1',
].join('\n');

const ramCheckCode = [
  "ps -eo pid,rss,etime,cmd | grep -E '[P]alServer' | awk '{printf \"pid=%s rss=%d MB uptime=%s\\n\", $1, $2/1024, $3}'",
  'free -h',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Once Palworld is running, daily administration happens through two optional interfaces: RCON for quick console commands and the HTTP REST API for scripts and dashboards. Both are disabled by default, both use the server’s admin password, and both listen on TCP ports that should never be exposed to the public internet. This guide enables them safely, covers the core admin commands and builds a graceful restart routine for Palworld’s long-uptime memory creep.',
    },
    {
      type: 'heading',
      id: 'enable-admin-interfaces',
      text: '1. Enable RCONEnabled and RESTAPIEnabled in PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'Stop the server, open `Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` inside the server directory (or `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` for the Docker image) and add the RCON and REST API keys to the existing `OptionSettings=(...)` line. On Linux the default ports are TCP `25575` for RCON and TCP `8212` for the REST API. Keep `OptionSettings` on one physical line and choose a long random `AdminPassword` that is not reused anywhere else.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini (compact example)',
      lang: 'ini',
      code: iniCode,
    },
    {
      type: 'code',
      filename: 'check-single-line.sh',
      lang: 'bash',
      code: lineCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Changing admin ports requires a restart',
      text: 'Both interfaces read their settings at startup. Restart the server after editing the INI, and verify the line count before starting so a wrapped `OptionSettings` line does not silently disable your changes. If you run Docker, also confirm the image reads the same `PalWorldSettings.ini` volume and that your compose environment does not override it.',
    },
    {
      type: 'heading',
      id: 'network-isolation',
      text: '2. Keep RCONPort and RESTAPIPort behind firewall or SSH tunnel',
    },
    {
      type: 'paragraph',
      text: 'RCON can shut down, save and broadcast; the REST API exposes player lists and admin actions over HTTP Basic Auth. Treat both as full admin access. On a native install leave TCP `25575` and `8212` closed in ufw for the world and reach them through an SSH tunnel, or at minimum allow only your fixed admin IP. Never write a broad `ufw allow 25575/tcp` or `ufw allow 8212/tcp` rule.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld-admin.sh',
      lang: 'bash',
      code: firewallCode,
    },
    {
      type: 'paragraph',
      text: 'An SSH tunnel is the safest remote workflow: the admin ports stay closed publicly, and tools on your own computer connect to `127.0.0.1` while SSH forwards traffic to the server’s loopback interface.',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: tunnelCode,
    },
    {
      type: 'paragraph',
      text: 'For Docker, never publish admin ports as `25575:25575` or `8212:8212` on `0.0.0.0`. Bind them to host loopback only if you need local scripts, or keep them unpublished and run admin commands from inside the container network. Then use the SSH tunnel or firewall rules above for remote access.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml (ports excerpt)',
      lang: 'yaml',
      code: dockerPortsCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Same password as the admin account',
      text: 'Palworld RCON authenticates with `AdminPassword`, and the REST API uses Basic Auth with username `admin` and the same `AdminPassword`. A leaked password gives full control of the server. Rotate it if it ever appears in a log, screenshot or Discord message.',
    },
    {
      type: 'heading',
      id: 'rcon-commands',
      text: '3. Essential admin commands over RCON',
    },
    {
      type: 'paragraph',
      text: 'Any RCON client that speaks the Source RCON protocol works; `rcon-cli` from the gorcon project is a small cross-platform option installed on your admin workstation or server host. Keep the password in an environment variable or local secret store instead of your shell history, and connect to `127.0.0.1` when using an SSH tunnel.',
    },
    {
      type: 'code',
      filename: 'palworld-rcon.sh',
      lang: 'bash',
      code: rconCode,
    },
    {
      type: 'list',
      items: [
        '`ShowPlayers`: lists connected players with their player UID, Steam ID and name. Use the UID for kick/ban commands.',
        '`Save`: forces a world save immediately. Run it before maintenance, risky settings changes or manual backups.',
        '`Broadcast <message>`: sends a chat announcement to every online player. Quoted text with spaces works as one argument.',
        '`Shutdown <seconds> <message>`: announces a countdown and shuts the server down after the delay. This is the clean way to stop for maintenance.',
        '`Info`: prints server name, version and current player count. Useful for a quick health check from scripts.',
        '`DoExit`: exits immediately without a countdown. Avoid it while players are online because recent unsaved progress may be lost.',
      ],
    },
    {
      type: 'heading',
      id: 'rest-api',
      text: '4. Palworld REST API with curl',
    },
    {
      type: 'paragraph',
      text: 'The official REST API runs on HTTP port `8212` by default and uses Basic Authentication with username `admin` and your `AdminPassword`. It is ideal for monitoring and automation because responses are structured JSON. The examples below assume you are on the server host or forwarding `8212` through the SSH tunnel; use `-k` only if you deliberately configured HTTPS with a self-signed certificate.',
    },
    {
      type: 'code',
      filename: 'palworld-rest-api.sh',
      lang: 'bash',
      code: apiCode,
    },
    {
      type: 'list',
      items: [
        '`GET /v1/api/info`: server name, description, version and player counts.',
        '`GET /v1/api/players`: connected player list with names and IDs.',
        '`POST /v1/api/save`: saves the world; send an empty JSON object as the body.',
        '`POST /v1/api/broadcast`: sends a chat message using a JSON body with a `message` field.',
        '`POST /v1/api/shutdown`: shuts down after `waittime` seconds and shows `message` to players.',
        'Additional documented endpoints cover kicking, banning and unbanning players; check the official REST API reference before scripting them.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Test locally before opening a tunnel',
      text: 'Run one `curl` against `127.0.0.1:8212` on the server first. If it fails, check that `RESTAPIEnabled=True` is inside the single `OptionSettings` line, the server was restarted, and the port matches `RESTAPIPort`.',
    },
    {
      type: 'heading',
      id: 'automated-restarts',
      text: '5. Automated restart script to prevent RAM creep',
    },
    {
      type: 'paragraph',
      text: 'Palworld servers commonly show gradual RSS growth over long uptimes as bases, Pals and explored regions accumulate. A scheduled graceful restart during a low-population window resets memory without losing progress. Store the admin password in a root-only environment file, broadcast a warning, save, then ask the server to shut down after a countdown. With systemd `Restart=always` or Docker `restart: unless-stopped`, the service comes back automatically.',
    },
    {
      type: 'code',
      filename: '/opt/palworld/restart-palworld.sh',
      lang: 'bash',
      code: restartScriptCode,
    },
    {
      type: 'code',
      filename: 'systemd unit excerpt',
      lang: 'ini',
      code: serverdExcerptCode,
    },
    {
      type: 'code',
      filename: 'crontab (root)',
      lang: 'bash',
      code: cronCode,
    },
    {
      type: 'paragraph',
      text: 'Create `/etc/palworld-admin.env` with `PAL_ADMIN_PASSWORD=...` and `chmod 600` it before scheduling the script. Monitor memory between restarts with `ps` and `free` so you notice an abnormal leak before the OOM killer does. If the server is idle and you want to skip a restart, add a check against `GET /v1/api/info` and exit early when the player count is zero.',
    },
    {
      type: 'code',
      filename: 'check-palworld-ram.sh',
      lang: 'bash',
      code: ramCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Never use kill -9 or docker kill for routine restarts',
      text: 'A hard kill can interrupt a world save and corrupt the save. Always broadcast, save and use `Shutdown` first. Give the process enough time to exit and let systemd or Docker bring it back cleanly.',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'toolCard',
      toolSlug: 'rcon-rest-builder',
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
        'Add `RCONEnabled=True`, `RCONPort=25575`, `RESTAPIEnabled=True` and `RESTAPIPort=8212` to the single-line `OptionSettings` and restart.',
        'Keep TCP `25575` and `8212` closed to the internet or restricted to your admin IP/SSH tunnel.',
        'Test `ShowPlayers`, `Save`, `Broadcast` and `Shutdown` over RCON from localhost.',
        'Test `/v1/api/info`, `/v1/api/players` and `/v1/api/save` with curl and Basic Auth `admin:<AdminPassword>`.',
        'Schedule a graceful restart during low population and monitor RSS so memory creep is caught early.',
        'Back up `Pal/Saved/SaveGames` and `Pal/Saved/Config` before major updates or settings changes.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'После запуска Palworld повседневное администрирование идёт через два необязательных интерфейса: RCON для быстрых консольных команд и HTTP REST API для скриптов и панелей мониторинга. Оба по умолчанию выключены, оба используют пароль администратора сервера и слушают TCP-порты, которые нельзя открывать всему интернету. В этом руководстве безопасно включим их, разберём основные админ-команды и соберём корректный скрипт перезапуска против постепенного роста памяти Palworld.',
    },
    {
      type: 'heading',
      id: 'enable-admin-interfaces',
      text: '1. Включаем RCONEnabled и RESTAPIEnabled в PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'Остановите сервер, откройте `Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` в каталоге сервера (или `./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini` для Docker-образа) и добавьте ключи RCON и REST API в существующую строку `OptionSettings=(...)`. На Linux порты по умолчанию — TCP `25575` для RCON и TCP `8212` для REST API. Держите `OptionSettings` на одной физической строке и выберите длинный случайный `AdminPassword`, который нигде больше не используется.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini (компактный пример)',
      lang: 'ini',
      code: iniCode,
    },
    {
      type: 'code',
      filename: 'check-single-line.sh',
      lang: 'bash',
      code: lineCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Смена админ-портов требует перезапуска',
      text: 'Оба интерфейса читают настройки при старте. Перезапустите сервер после правки INI и проверьте число строк до запуска, чтобы перенесённая строка `OptionSettings` не отключила изменения молча. Если используете Docker, убедитесь, что образ читает тот же том с `PalWorldSettings.ini` и переменные compose его не перекрывают.',
    },
    {
      type: 'heading',
      id: 'network-isolation',
      text: '2. Прячем RCONPort и RESTAPIPort за файрвол или SSH-туннель',
    },
    {
      type: 'paragraph',
      text: 'RCON умеет сохранять, выключать сервер и рассылать сообщения; REST API отдаёт списки игроков и выполняет админ-действия по HTTP Basic Auth. Относитесь к обоим как к полному админскому доступу. При нативной установке держите TCP `25575` и `8212` закрытыми в ufw для интернета и подключайтесь через SSH-туннель, либо как минимум разрешите только свой постоянный админский IP. Никогда не пишите широкие правила `ufw allow 25575/tcp` или `ufw allow 8212/tcp`.',
    },
    {
      type: 'code',
      filename: 'ufw-palworld-admin.sh',
      lang: 'bash',
      code: firewallCode,
    },
    {
      type: 'paragraph',
      text: 'SSH-туннель — самый безопасный удалённый вариант: админ-порты остаются закрытыми снаружи, а инструменты на вашем компьютере подключаются к `127.0.0.1`, пока SSH пересылает трафик на loopback сервера.',
    },
    {
      type: 'code',
      filename: 'ssh-tunnel.sh',
      lang: 'bash',
      code: tunnelCode,
    },
    {
      type: 'paragraph',
      text: 'Для Docker никогда не публикуйте админ-порты как `25575:25575` или `8212:8212` на `0.0.0.0`. Привязывайте их только к loopback хоста, если нужны локальные скрипты, либо вообще не публикуйте и запускайте админ-команды из сети контейнера. Для удалённого доступа используйте SSH-туннель или правила файрвола выше.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml (фрагмент ports)',
      lang: 'yaml',
      code: dockerPortsCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Тот же пароль, что у админ-аккаунта',
      text: 'Palworld RCON авторизуется по `AdminPassword`, а REST API использует Basic Auth с логином `admin` и тем же `AdminPassword`. Утечка пароля даёт полный контроль над сервером. Меняйте его, если он когда-либо попал в лог, скриншот или сообщение Discord.',
    },
    {
      type: 'heading',
      id: 'rcon-commands',
      text: '3. Основные админ-команды через RCON',
    },
    {
      type: 'paragraph',
      text: 'Подойдёт любой RCON-клиент с протоколом Source RCON; `rcon-cli` из проекта gorcon — небольшой кроссплатформенный вариант для админской машины или самого сервера. Храните пароль в переменной окружения или локальном секрете, а не в истории команд, и подключайтесь к `127.0.0.1` при работе через SSH-туннель.',
    },
    {
      type: 'code',
      filename: 'palworld-rcon.sh',
      lang: 'bash',
      code: rconCode,
    },
    {
      type: 'list',
      items: [
        '`ShowPlayers`: показывает подключённых игроков с UID, Steam ID и именем. UID нужен для kick/ban.',
        '`Save`: немедленно сохраняет мир. Выполняйте перед обслуживанием, рискованными изменениями настроек или ручным бэкапом.',
        '`Broadcast <message>`: отправляет чат-объявление всем игрокам онлайн. Текст с пробелами передаётся одной строкой в кавычках.',
        '`Shutdown <seconds> <message>`: объявляет обратный отсчёт и выключает сервер через указанную задержку. Это корректный способ остановки на обслуживание.',
        '`Info`: выводит имя сервера, версию и текущее число игроков. Удобно для быстрой проверки из скриптов.',
        '`DoExit`: выходит немедленно без обратного отсчёта. Избегайте при игроках онлайн, иначе свежий прогресс может не сохраниться.',
      ],
    },
    {
      type: 'heading',
      id: 'rest-api',
      text: '4. REST API Palworld через curl',
    },
    {
      type: 'paragraph',
      text: 'Официальный REST API по умолчанию работает на HTTP-порту `8212` и использует Basic Authentication с логином `admin` и вашим `AdminPassword`. Он удобен для мониторинга и автоматизации, потому что возвращает структурированный JSON. Примеры ниже предполагают запуск на хосте сервера или проброс `8212` через SSH-туннель; используйте `-k` только если намеренно настроили HTTPS с самоподписанным сертификатом.',
    },
    {
      type: 'code',
      filename: 'palworld-rest-api.sh',
      lang: 'bash',
      code: apiCode,
    },
    {
      type: 'list',
      items: [
        '`GET /v1/api/info`: имя сервера, описание, версия и число игроков.',
        '`GET /v1/api/players`: список подключённых игроков с именами и ID.',
        '`POST /v1/api/save`: сохраняет мир; в теле передаётся пустой JSON-объект.',
        '`POST /v1/api/broadcast`: отправляет сообщение в чат; тело JSON с полем `message`.',
        '`POST /v1/api/shutdown`: выключает сервер через `waittime` секунд и показывает игрокам `message`.',
        'Другие документированные методы позволяют кикать, банить и разбанивать игроков; сверяйтесь с официальной справкой REST API перед автоматизацией.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Проверьте локально до открытия туннеля',
      text: 'Сначала выполните один `curl` на `127.0.0.1:8212` прямо на сервере. Если не работает, проверьте, что `RESTAPIEnabled=True` находится внутри единственной строки `OptionSettings`, сервер перезапущен, а порт совпадает с `RESTAPIPort`.',
    },
    {
      type: 'heading',
      id: 'automated-restarts',
      text: '5. Скрипт авторестарта против роста памяти',
    },
    {
      type: 'paragraph',
      text: 'Серверы Palworld часто показывают постепенный рост RSS при долгом аптайме по мере накопления баз, палов и исследованных регионов. Плановый корректный перезапуск в часы низкого онлайна сбрасывает память без потери прогресса. Храните пароль администратора в env-файле, доступном только root, разошлите предупреждение, сохраните мир и попросите сервер выключиться после обратного отсчёта. С systemd `Restart=always` или Docker `restart: unless-stopped` сервис поднимется автоматически.',
    },
    {
      type: 'code',
      filename: '/opt/palworld/restart-palworld.sh',
      lang: 'bash',
      code: restartScriptCode,
    },
    {
      type: 'code',
      filename: 'фрагмент systemd-юнита',
      lang: 'ini',
      code: serverdExcerptCode,
    },
    {
      type: 'code',
      filename: 'crontab (root)',
      lang: 'bash',
      code: cronCode,
    },
    {
      type: 'paragraph',
      text: 'Создайте `/etc/palworld-admin.env` с `PAL_ADMIN_PASSWORD=...` и выставьте `chmod 600` перед планированием скрипта. Следите за памятью между перезапусками через `ps` и `free`, чтобы заметить аномальную утечку раньше OOM-killer. Если сервер пуст и перезапуск не нужен, добавьте проверку `GET /v1/api/info` и завершайте скрипт без действий при нулевом числе игроков.',
    },
    {
      type: 'code',
      filename: 'check-palworld-ram.sh',
      lang: 'bash',
      code: ramCheckCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Никогда не используйте kill -9 или docker kill для плановых перезапусков',
      text: 'Жёсткое убийство процесса может прервать сохранение мира и повредить сохранение. Всегда сначала объявляйте, сохраняйте и используйте `Shutdown`. Дайте процессу достаточно времени на выход и позвольте systemd или Docker поднять его корректно.',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'toolCard',
      toolSlug: 'rcon-rest-builder',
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
        'Добавьте `RCONEnabled=True`, `RCONPort=25575`, `RESTAPIEnabled=True` и `RESTAPIPort=8212` в однострочный `OptionSettings` и перезапустите сервер.',
        'Держите TCP `25575` и `8212` закрытыми для интернета или ограничьте админским IP/SSH-туннелем.',
        'Проверьте `ShowPlayers`, `Save`, `Broadcast` и `Shutdown` через RCON с localhost.',
        'Проверьте `/v1/api/info`, `/v1/api/players` и `/v1/api/save` через curl с Basic Auth `admin:<AdminPassword>`.',
        'Запланируйте корректный перезапуск в часы низкого онлайна и следите за RSS, чтобы вовремя замечать рост памяти.',
        'Делайте бэкап `Pal/Saved/SaveGames` и `Pal/Saved/Config` перед крупными обновлениями или сменой настроек.',
      ],
    },
  ],
};

export default content;
