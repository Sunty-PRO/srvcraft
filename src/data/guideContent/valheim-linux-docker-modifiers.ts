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
  '    image: lloesche/valheim-server:latest',
  '    container_name: valheim',
  '    ports:',
  '      - "2456-2457:2456-2457/udp"',
  '    environment:',
  '      SERVER_NAME: "SrvCraft Valheim"',
  '      WORLD_NAME: "Midgard"',
  '      SERVER_PASS: "viking123"',
  '      SERVER_PUBLIC: "true"',
  '      SERVER_PORT: "2456"',
  '      SERVER_ARGS: "-crossplay -modifier portals casual -modifier resources more"',
  '    volumes:',
  '      - ./config:/config',
  '      - ./data:/opt/valheim',
  '    restart: unless-stopped',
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
      text: 'Create a `start_server.sh` in `~/valheim-server` that exports `SteamAppId=892970`, prepends `./linux64` to `LD_LIBRARY_PATH` and launches `./valheim_server.x86_64` with `-nographics -batchmode` plus your name, world, password and port. To update, stop the server and rerun the `steamcmd.sh` line — the `validate` flag repairs missing files.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: 'Option B — Docker Compose with lloesche/valheim-server',
    },
    {
      type: 'paragraph',
      text: 'The `lloesche/valheim-server` image bundles SteamCMD, scheduled world backups, BepInEx mod support and the server process itself. It stores configuration and backups in `/config` and server files plus world saves in `/opt/valheim`; mount both so worlds survive container recreation and image updates.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Run `docker compose up -d` and follow the boot log with `docker compose logs -f valheim`. To update the server later, stop it cleanly, run `docker compose pull && docker compose up -d`, and confirm the world loaded from `/opt/valheim`.',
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
      text: 'Valheim uses UDP 2456 for game traffic and UDP 2457 for the Steam query port when `SERVER_PORT` (or `-port`) is 2456. If you change the port, open `port` and `port+1`. On Ubuntu with ufw:',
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
        '`-modifier combat`, `-modifier deathpenalty`, `-modifier raids` and `-modifier portals` accept values such as `easy`, `normal`, `hard`, `hardcore` or `casual` depending on the modifier.',
        '`-preset casual`, `-preset hard`, `-preset hardcore`, `-preset immersive` and `-preset hammer` apply a full set of modifiers; explicit `-modifier` flags let you adjust individual values.',
        '`-crossplay` allows Xbox and Microsoft Store players to join via PlayFab instead of Steam. Leave it off if your community is Steam-only, and test joining before announcing the server as crossplay.',
      ],
    },
    {
      type: 'code',
      filename: 'start_server.sh',
      lang: 'bash',
      code: startServerCode,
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
      text: 'Modifiers are written into the world save, but keeping the same flags in `start_server.sh` or Docker `SERVER_ARGS` makes restarts, updates and migrations predictable. If you migrate a world, copy the flags with it.',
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
      text: 'Создайте `start_server.sh` в `~/valheim-server`, который экспортирует `SteamAppId=892970`, добавляет `./linux64` в начало `LD_LIBRARY_PATH` и запускает `./valheim_server.x86_64` с `-nographics -batchmode`, а также вашими name, world, password и port. Для обновления остановите сервер и повторите строку с `steamcmd.sh` — флаг `validate` восстановит недостающие файлы.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: 'Вариант B — Docker Compose с lloesche/valheim-server',
    },
    {
      type: 'paragraph',
      text: 'Образ `lloesche/valheim-server` объединяет SteamCMD, бэкапы мира по расписанию, поддержку модов BepInEx и сам сервер. Конфигурация и бэкапы хранятся в `/config`, а файлы сервера и сохранения мира — в `/opt/valheim`. Смонтируйте оба каталога, чтобы миры переживали пересоздание контейнера и обновления образа.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Запустите `docker compose up -d` и следите за логом запуска через `docker compose logs -f valheim`. Чтобы обновить сервер позже, корректно остановите его, выполните `docker compose pull && docker compose up -d` и убедитесь, что мир загрузился из `/opt/valheim`.',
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
      text: 'Valheim использует UDP 2456 для игрового трафика и UDP 2457 для Steam query, когда `SERVER_PORT` (или `-port`) равен 2456. Если меняете порт, открывайте `port` и `port+1`. На Ubuntu с ufw:',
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
        '`-modifier combat`, `-modifier deathpenalty`, `-modifier raids` и `-modifier portals` принимают значения вроде `easy`, `normal`, `hard`, `hardcore` или `casual` в зависимости от модификатора.',
        '`-preset casual`, `-preset hard`, `-preset hardcore`, `-preset immersive` и `-preset hammer` задают полный набор модификаторов; явные флаги `-modifier` позволяют скорректировать отдельные значения.',
        '`-crossplay` разрешает игрокам с Xbox и Microsoft Store подключаться через PlayFab вместо Steam. Не включайте его, если ваше сообщество только в Steam, и проверьте вход до того, как объявите сервер кроссплейным.',
      ],
    },
    {
      type: 'code',
      filename: 'start_server.sh',
      lang: 'bash',
      code: startServerCode,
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
      text: 'Модификаторы записываются в сохранение мира, но если те же флаги остаются в `start_server.sh` или Docker `SERVER_ARGS`, перезапуски, обновления и переносы становятся предсказуемыми. При переносе мира копируйте флаги вместе с ним.',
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
