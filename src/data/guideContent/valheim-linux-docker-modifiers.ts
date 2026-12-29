import type { GuideContent } from '../guides';

const steamCmdCode = [
  'sudo useradd -r -m -d /opt/valheim -s /bin/bash valheim',
  'sudo -u valheim -i',
  'mkdir -p ~/steamcmd ~/valheim-server',
  'cd ~/steamcmd',
  'curl -fsSL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz',
  './steamcmd.sh +force_install_dir ~/valheim-server +login anonymous +app_update 896660 validate +quit',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  valheim:',
  '    image: ghcr.io/community-valheim-tools/valheim-server:latest',
  '    container_name: valheim',
  '    restart: unless-stopped',
  '    stop_grace_period: 2m',
  '    ports:',
  '      - "2456-2457:2456-2457/udp"',
  '    environment:',
  '      SERVER_NAME: "SrvCraft Valheim"',
  '      WORLD_NAME: "Midgard"',
  '      SERVER_PASS: "viking123"',
  '      SERVER_PUBLIC: "true"',
  '      SERVER_PORT: "2456"',
  '      CROSSPLAY: "true"',
  '      SERVER_ARGS: "-modifier portals casual -modifier resources more"',
  '    volumes:',
  '      - ./config:/config',
  '      - ./data:/opt/valheim',
].join('\n');

const deployCode = ['docker compose up -d', 'docker compose logs -f valheim'].join('\n');

const ufwCode = [
  '# ufw uses colon ranges: 2456:2457/udp covers UDP 2456-2457',
  "sudo ufw allow 2456:2457/udp comment 'Valheim game + query'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const startServerCode = String.raw`./valheim_server.x86_64 -nographics -batchmode \
  -name "SrvCraft Valheim" \
  -port 2456 \
  -world "Midgard" \
  -password "viking123" \
  -public 1 \
  -modifier portals casual \
  -modifier resources more \
  -crossplay`;

const windowsInstallCode = [
  'mkdir C:\\Servers\\Valheim',
  'steamcmd.exe +force_install_dir C:\\Servers\\Valheim +login anonymous +app_update 896660 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'cd /d C:\\Servers\\Valheim',
  'set SteamAppId=892970',
  'valheim_server.exe -nographics -batchmode -name "SrvCraft Valheim" -port 2456 -world "Midgard" -password "viking123" -public 1',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Valheim UDP 2456-2457" -Direction Inbound -Protocol UDP -LocalPort 2456-2457 -Action Allow',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Valheim is one of the friendlier survival servers to self-host, but the first boot still fails on three things: missing libraries, closed UDP ports and password rules. This guide takes you from a clean Linux VPS to a running server with Docker Compose or SteamCMD, then layers on world modifiers such as casual portals, 2x resources and crossplay.',
    },
    {
      type: 'heading',
      id: 'hardware-baseline',
      text: 'Hardware baseline for a Valheim server',
    },
    {
      type: 'paragraph',
      text: 'The Valheim dedicated server is CPU-sensitive once the world grows, because world simulation and terrain streaming run in the Unity process. A small group can run on modest hardware, but do not undersize RAM if you plan to keep several days of rolling backups.',
    },
    {
      type: 'list',
      items: [
        'CPU: 2 vCPU minimum; 4 vCPU with strong single-core performance is comfortable for 6–10 players and larger bases.',
        'RAM: 4 GB for a small 2–5 player world; 8 GB for larger groups, heavy exploration or modded servers.',
        'Disk: 10–15 GB SSD/NVMe for the server install plus rolling world backups.',
        'Network: a public IPv4 address with UDP 2456–2457 reachable (2456 for game traffic, 2457 for the Steam query port).',
      ],
    },
    {
      type: 'heading',
      id: 'steamcmd',
      text: 'Option A — SteamCMD install on Linux',
    },
    {
      type: 'paragraph',
      text: 'Valheim Dedicated Server is Steam App `896660`. Install SteamCMD, create a dedicated user, force-install the app into its own directory and update it later with the same command. Running the server as a non-root `valheim` user keeps saves and configs out of root-owned folders.',
    },
    {
      type: 'code',
      filename: 'install-valheim.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'Create a `start_my_server.sh` in `~/valheim-server` (do not edit the original `start_server.sh`, which Steam resets on updates) that exports `SteamAppId=892970`, prepends `./linux64` to `LD_LIBRARY_PATH` safely, for example `export LD_LIBRARY_PATH="./linux64${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"`, and launches `./valheim_server.x86_64` with `-nographics -batchmode` plus your name, world, password and port. To update, stop the server and rerun the `steamcmd.sh` line — the `validate` flag repairs missing files.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: 'Option B — Docker Compose with community-valheim-tools/valheim-server',
    },
    {
      type: 'paragraph',
      text: 'The `ghcr.io/community-valheim-tools/valheim-server` image bundles SteamCMD, scheduled world backups, BepInEx mod support and the server process itself. It stores configuration, world saves and backups in `/config` (`/config/worlds_local`, `/config/backups`), while `/opt/valheim` holds the downloaded server files and SteamCMD depot cache. Mount both so worlds survive container recreation and image updates.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Run `docker compose up -d` and follow the boot log with `docker compose logs -f valheim`. To update the server later, stop it cleanly, run `docker compose pull && docker compose up -d`, and confirm the world loaded from `/config/worlds_local`.',
    },
    {
      type: 'code',
      filename: 'deploy.sh',
      lang: 'bash',
      code: deployCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Docker is the fastest repeatable setup',
      text: 'With Compose you get backups, log handling and restart policy from the image, and updates are one `pull` command. Keep the `./config` and `./data` folders in your own backup rotation too — never rely on a single copy on the same VPS.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: 'Open UDP 2456–2457 with ufw',
    },
    {
      type: 'paragraph',
      text: 'Valheim uses UDP 2456 for game traffic and UDP 2457 for the Steam query port when `SERVER_PORT` (or `-port`) is 2456. If you change the port, open `port` and `port+1`. UDP 2458 is optional: the Docker image README mentions it for the crossplay backend and for mods with custom RPC (game port + 2), while the official manual only requires `port` and `port+1`. On Ubuntu with ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-valheim.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Also open UDP 2456–2457 in your hosting provider’s firewall or security group. A local `ufw allow` does nothing if the cloud firewall drops the packets before they reach the VPS. Generate the exact UFW, firewalld, iptables, Windows or router rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=valheim).',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'UDP only',
      text: 'Do not waste time forwarding TCP 2456 or TCP 2457 — Valheim does not use them. If the server shows as offline, verify both UDP ports and check that the provider firewall allows them.',
    },
    {
      type: 'heading',
      id: 'world-modifiers',
      text: 'World Modifiers, portals and crossplay',
    },
    {
      type: 'paragraph',
      text: 'Valheim world modifiers are passed as server arguments and stored with the world. They can be changed between restarts without resetting progress. Use `-modifier <type> <value>` for individual settings and `-preset <name>` for a complete baseline.',
    },
    {
      type: 'list',
      items: [
        '`-modifier portals casual` lets players carry metal ore and ingots through portals — the most popular quality-of-life change for co-op servers.',
        '`-modifier resources more` gives 1.5x resource drops. Use `muchmore` for 2x, `most` for 3x, `less` for 0.75x or `muchless` for 0.5x.',
        '`-modifier combat` accepts `veryeasy`, `easy`, `hard`, `veryhard`; `-modifier deathpenalty` accepts `casual`, `veryeasy`, `easy`, `hard`, `hardcore`; `-modifier resources` accepts `muchless`, `less`, `more`, `muchmore`, `most`; `-modifier raids` accepts `none`, `muchless`, `less`, `more`, `muchmore`; `-modifier portals` accepts `casual`, `hard`, `veryhard`. There is no `normal` value for individual modifiers — use `-preset normal` for the full default.',
        '`-preset casual`, `-preset easy`, `-preset hard`, `-preset hardcore`, `-preset immersive` and `-preset hammer` apply a full set of modifiers; explicit `-modifier` flags let you adjust individual values.',
        '`-crossplay` allows Xbox and Microsoft Store players to join via PlayFab instead of Steam. In the Docker image set `CROSSPLAY: "true"` and do not also add `-crossplay` to `SERVER_ARGS`. Leave crossplay off if your community is Steam-only, and test joining before announcing the server as crossplay.',
      ],
    },
    {
      type: 'code',
      filename: 'start_my_server.sh',
      lang: 'bash',
      code: startServerCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Edit a copy of the start script',
      text: 'Steam updates overwrite the original `start_headless_server.bat` and `start_server.sh` shipped with the dedicated server. Keep your own `start_my_server.sh` / `start_my_server.bat` copy and point systemd or your launch shortcut at that copy, or your modifiers and credentials will be lost after an update.',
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
      type: 'toolCard',
      toolSlug: 'world-modifiers',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Keep modifiers in the start command',
      text: 'Modifiers are written into the world save, but keeping the same flags in `start_my_server.sh` or Docker `SERVER_ARGS` makes restarts, updates and migrations predictable. If you migrate a world, copy the flags with it.',
    },
    {
      type: 'heading',
      id: 'password-pitfall',
      text: 'Password validation pitfalls',
    },
    {
      type: 'paragraph',
      text: 'Valheim refuses to start when the server password is shorter than 5 characters, or when the password appears anywhere inside the server name. Both checks run on every boot. A server named `Valheim viking123` with password `viking123` will fail validation even though each value looks valid on its own.',
    },
    {
      type: 'list',
      items: [
        'Use at least 5 characters; 8+ mixed characters for a public server.',
        'Never reuse a word from `SERVER_NAME` as the password, even in a different case.',
        'Quote values containing spaces in shell scripts and YAML, and remove trailing spaces.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Check logs when the container restarts in a loop',
      text: 'If `docker compose` shows the container restarting every few seconds, run `docker compose logs valheim` and look for password validation errors or a port already in use before changing anything else.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: 'Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and run the same anonymous install for app `896660` into `C:\\Servers\\Valheim`. You can also install Valheim Dedicated Server from the Steam Library > Tools tab and use that `steamapps\\common` folder instead of `C:\\Servers\\Valheim`. If the server exits with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`, install the Visual C++ Redistributable 2015–2022 x64. Build a `start_my_server.bat` with the [Valheim Startup Script Generator](/en/valheim/start-generator/) (choose the Windows `.bat` tab).',
    },
    {
      type: 'code',
      filename: 'install-valheim.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start_my_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Compare the Linux and Windows paths for server files, start flags, world saves and admin lists:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Server files: `/home/valheim/valheim-server/`', 'Server files: `C:\\Servers\\Valheim\\`'],
        ['Start flags: `/home/valheim/valheim-server/start_my_server.sh`', 'Start flags: `C:\\Servers\\Valheim\\start_my_server.bat`'],
        [
          'World saves: `~/.config/unity3d/IronGate/Valheim/worlds_local/`',
          'World saves: `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\worlds_local\\`',
        ],
        [
          'Admin & ban lists: `~/.config/unity3d/IronGate/Valheim/`',
          'Admin & ban lists: `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Dedicated-server worlds always live in `worlds_local/`. The sibling `worlds/` folder belongs to the Steam client’s cloud saves and is not where the dedicated server stores worlds.',
    },
    {
      type: 'paragraph',
      text: 'Open UDP 2456–2457 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=valheim).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Verify the server before inviting players',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Check the logs (`docker compose logs -f valheim` or the SteamCMD console) for world loading messages and no validation errors.',
        'Test UDP 2456 and 2457 from outside the VPS with `nc -vzu <server-ip> 2456` and `nc -vzu <server-ip> 2457`, or a UDP port checker.',
        'Search for the server name in-game when public, or connect directly to `ip:2456`.',
        'Confirm the world modifiers in game — for example, try carrying ore through a portal after enabling `portals casual`.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Valheim — один из самых дружелюбных к самостоятельному хостингу сурвайвалов, но первый запуск всё равно часто спотыкается о три вещи: отсутствующие библиотеки, закрытые UDP-порты и правила пароля. Этот гайд проведёт вас от чистого Linux VPS до работающего сервера через Docker Compose или SteamCMD, а затем добавит модификаторы мира: порталы casual, ресурсы more и кроссплей.',
    },
    {
      type: 'heading',
      id: 'hardware-baseline',
      text: 'Базовые требования к железу для сервера Valheim',
    },
    {
      type: 'paragraph',
      text: 'Выделенный сервер Valheim становится чувствительным к CPU по мере роста мира, потому что симуляция мира и потоковая загрузка рельефа работают в процессе Unity. Небольшая компания уместится и на скромном железе, но не экономьте на RAM, если планируете хранить несколько дней скользящих бэкапов.',
    },
    {
      type: 'list',
      items: [
        'CPU: минимум 2 vCPU; 4 vCPU с высокой производительностью ядра комфортны для 6–10 игроков и больших баз.',
        'RAM: 4 ГБ для небольшого мира на 2–5 игроков; 8 ГБ для больших групп, активного исследования или серверов с модами.',
        'Диск: 10–15 ГБ SSD/NVMe под установку сервера и скользящие бэкапы миров.',
        'Сеть: публичный IPv4 и доступные по UDP порты 2456–2457 (2456 — игровой трафик, 2457 — Steam query).',
      ],
    },
    {
      type: 'heading',
      id: 'steamcmd',
      text: 'Вариант A — установка через SteamCMD на Linux',
    },
    {
      type: 'paragraph',
      text: 'Valheim Dedicated Server — это Steam App `896660`. Установите SteamCMD, создайте отдельного пользователя, принудительно установите приложение в его каталог, а обновляйте той же командой позже. Запуск от непривилегированного пользователя `valheim` не позволит сохранениям и конфигам оказаться в папках, принадлежащих root.',
    },
    {
      type: 'code',
      filename: 'install-valheim.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'Создайте `start_my_server.sh` в `~/valheim-server` (не редактируйте оригинальный `start_server.sh`, который Steam сбрасывает при обновлениях), который экспортирует `SteamAppId=892970`, безопасно добавляет `./linux64` в начало `LD_LIBRARY_PATH`, например `export LD_LIBRARY_PATH="./linux64${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"`, и запускает `./valheim_server.x86_64` с `-nographics -batchmode`, а также вашими name, world, password и port. Для обновления остановите сервер и повторите строку с `steamcmd.sh` — флаг `validate` восстановит недостающие файлы.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: 'Вариант B — Docker Compose с community-valheim-tools/valheim-server',
    },
    {
      type: 'paragraph',
      text: 'Образ `ghcr.io/community-valheim-tools/valheim-server` объединяет SteamCMD, бэкапы мира по расписанию, поддержку модов BepInEx и сам сервер. Конфигурация, сохранения мира и бэкапы хранятся в `/config` (`/config/worlds_local`, `/config/backups`), а в `/opt/valheim` лежат скачанные файлы сервера и кеш SteamCMD. Смонтируйте оба каталога, чтобы миры переживали пересоздание контейнера и обновления образа.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Запустите `docker compose up -d` и следите за логом запуска через `docker compose logs -f valheim`. Чтобы обновить сервер позже, корректно остановите его, выполните `docker compose pull && docker compose up -d` и убедитесь, что мир загрузился из `/config/worlds_local`.',
    },
    {
      type: 'code',
      filename: 'deploy.sh',
      lang: 'bash',
      code: deployCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Docker — самый быстрый повторяемый запуск',
      text: 'С Compose вы получаете бэкапы, работу с логами и политику перезапуска из образа, а обновление сводится к одной команде `pull`. Держите папки `./config` и `./data` в собственном расписании бэкапов — не полагайтесь на единственную копию на том же VPS.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: 'Открываем UDP 2456–2457 через ufw',
    },
    {
      type: 'paragraph',
      text: 'Valheim использует UDP 2456 для игрового трафика и UDP 2457 для Steam query, когда `SERVER_PORT` (или `-port`) равен 2456. Если меняете порт, открывайте `port` и `port+1`. UDP 2458 необязателен: README Docker-образа упоминает его для crossplay-бэкенда и модов с собственным RPC (игровой порт + 2), а официальная инструкция требует только `port` и `port+1`. На Ubuntu с ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-valheim.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Также откройте UDP 2456–2457 в файрволе или security group вашего хостинг-провайдера. Локальный `ufw allow` ничего не даст, если облачный файрвол отбрасывает пакеты ещё до VPS. Сгенерируйте точные правила для UFW, firewalld, iptables, Windows или роутера в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=valheim).',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Только UDP',
      text: 'Не тратьте время на проброс TCP 2456 или TCP 2457 — Valheim их не использует. Если сервер отображается офлайн, проверьте оба UDP-порта и убедитесь, что файрвол провайдера их пропускает.',
    },
    {
      type: 'heading',
      id: 'world-modifiers',
      text: 'Модификаторы мира, порталы и кроссплей',
    },
    {
      type: 'paragraph',
      text: 'Модификаторы мира Valheim передаются аргументами сервера и сохраняются вместе с миром. Их можно менять между перезапусками без сброса прогресса. Используйте `-modifier <type> <value>` для отдельных параметров и `-preset <name>` для готовой основы.',
    },
    {
      type: 'list',
      items: [
        '`-modifier portals casual` позволяет переносить руду и слитки металлов через порталы — самое популярное улучшение удобства для кооперативных серверов.',
        '`-modifier resources more` даёт 1,5x добычи ресурсов. `muchmore` — 2x, `most` — 3x, `less` — 0,75x, `muchless` — 0,5x.',
        '`-modifier combat` принимает `veryeasy`, `easy`, `hard`, `veryhard`; `-modifier deathpenalty` — `casual`, `veryeasy`, `easy`, `hard`, `hardcore`; `-modifier resources` — `muchless`, `less`, `more`, `muchmore`, `most`; `-modifier raids` — `none`, `muchless`, `less`, `more`, `muchmore`; `-modifier portals` — `casual`, `hard`, `veryhard`. Значения `normal` для отдельных модификаторов нет — используйте `-preset normal` для полного сброса к стандарту.',
        '`-preset casual`, `-preset easy`, `-preset hard`, `-preset hardcore`, `-preset immersive` и `-preset hammer` задают полный набор модификаторов; явные флаги `-modifier` позволяют скорректировать отдельные значения.',
        '`-crossplay` разрешает игрокам с Xbox и Microsoft Store подключаться через PlayFab вместо Steam. В Docker-образе задайте `CROSSPLAY: "true"` и не добавляйте `-crossplay` в `SERVER_ARGS`. Не включайте его, если ваше сообщество только в Steam, и проверьте вход до того, как объявите сервер кроссплейным.',
      ],
    },
    {
      type: 'code',
      filename: 'start_my_server.sh',
      lang: 'bash',
      code: startServerCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Редактируйте копию скрипта запуска',
      text: 'Steam-обновления перезаписывают оригинальные `start_headless_server.bat` и `start_server.sh`, поставляемые с выделенным сервером. Держите собственную пару `start_my_server.sh` / `start_my_server.bat` и указывайте на неё в systemd или ярлыке запуска, иначе после обновления модификаторы и пароль потеряются.',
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
      type: 'toolCard',
      toolSlug: 'world-modifiers',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Храните модификаторы в команде запуска',
      text: 'Модификаторы записываются в сохранение мира, но если те же флаги остаются в `start_my_server.sh` или Docker `SERVER_ARGS`, перезапуски, обновления и переносы становятся предсказуемыми. При переносе мира копируйте флаги вместе с ним.',
    },
    {
      type: 'heading',
      id: 'password-pitfall',
      text: 'Подводные камни проверки пароля',
    },
    {
      type: 'paragraph',
      text: 'Valheim отказывается запускаться, если пароль сервера короче 5 символов или если пароль встречается в любом месте названия сервера. Обе проверки выполняются при каждом запуске. Сервер с именем `Valheim viking123` и паролем `viking123` не пройдёт проверку, хотя каждое значение по отдельности выглядит корректным.',
    },
    {
      type: 'list',
      items: [
        'Используйте минимум 5 символов; для публичного сервера — 8+ символов разных типов.',
        'Никогда не используйте слово из `SERVER_NAME` как пароль, даже в другом регистре.',
        'Заключайте значения с пробелами в кавычки в shell-скриптах и YAML и убирайте пробелы в конце.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Смотрите логи, если контейнер перезапускается по кругу',
      text: 'Если `docker compose` показывает перезапуск контейнера каждые несколько секунд, выполните `docker compose logs valheim` и поищите ошибки проверки пароля или занятый порт, прежде чем что-то менять.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: 'Настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и выполните ту же анонимную установку app `896660` в `C:\\Servers\\Valheim`. Также можно установить Valheim Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common` вместо `C:\\Servers\\Valheim`. Если сервер завершается с ошибкой об отсутствии `VCRUNTIME140.dll` или `MSVCP140.dll`, установите Visual C++ Redistributable 2015–2022 x64. Соберите `start_my_server.bat` в [генераторе скрипта запуска Valheim](/ru/valheim/start-generator/) (вкладка Windows `.bat`).',
    },
    {
      type: 'code',
      filename: 'install-valheim.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start_my_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Сравните пути Linux и Windows для файлов сервера, флагов запуска, сохранений мира и списков админов:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Файлы сервера: `/home/valheim/valheim-server/`', 'Файлы сервера: `C:\\Servers\\Valheim\\`'],
        ['Флаги запуска: `/home/valheim/valheim-server/start_my_server.sh`', 'Флаги запуска: `C:\\Servers\\Valheim\\start_my_server.bat`'],
        [
          'Сохранения мира: `~/.config/unity3d/IronGate/Valheim/worlds_local/`',
          'Сохранения мира: `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\worlds_local\\`',
        ],
        [
          'Списки админов и банов: `~/.config/unity3d/IronGate/Valheim/`',
          'Списки админов и банов: `%USERPROFILE%\\AppData\\LocalLow\\IronGate\\Valheim\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Миры выделенного сервера всегда лежат в `worlds_local/`. Соседняя папка `worlds/` относится к облачным сохранениям клиента Steam и не используется выделенным сервером для хранения миров.',
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 2456–2457 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=valheim).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Проверьте сервер перед приглашением игроков',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Проверьте логи (`docker compose logs -f valheim` или консоль SteamCMD) на сообщения загрузки мира и отсутствие ошибок валидации.',
        'Проверьте UDP 2456 и 2457 снаружи VPS через `nc -vzu <server-ip> 2456` и `nc -vzu <server-ip> 2457` или UDP-порт-чекер.',
        'Найдите сервер по названию в игре, если он публичный, или подключитесь напрямую к `ip:2456`.',
        'Убедитесь в игре, что модификаторы применились, — например, попробуйте пронести руду через портал после включения `portals casual`.',
      ],
    },
  ],
};

export default content;
