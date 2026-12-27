import type { GuideContent } from '../guides';

const backupScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'STAMP=$(date -u +%Y%m%d-%H%M%S)',
  'mkdir -p /backups/vrising',
  'COMPOSE=/opt/vrising/docker-compose.yml',
  'PERSISTENT_DIR=/opt/vrising/persistentdata',
  '# Older guides used ./save-data; if your host folder still has that name, set PERSISTENT_DIR=/opt/vrising/save-data.',
  'cleanup() {',
  '  docker compose -f "$COMPOSE" start',
  '}',
  'trap cleanup EXIT',
  'docker compose -f "$COMPOSE" stop',
  '# Archive the whole persistent folder: it contains both Settings/ and Saves/',
  'tar -czf "/backups/vrising/persistentdata-${STAMP}.tar.gz" \\',
  '  -C "$(dirname "$PERSISTENT_DIR")" "$(basename "$PERSISTENT_DIR")"',
  "find /backups/vrising -name 'persistentdata-*.tar.gz' -mtime +7 -delete",
].join('\n');

const cronCode = [
  'chmod +x /usr/local/bin/backup-vrising.sh',
  'crontab -e',
  '# Daily at 04:00 server time',
  '0 4 * * * /usr/local/bin/backup-vrising.sh >> /var/log/vrising-backup.log 2>&1',
].join('\n');

const restoreCode = [
  'docker compose -f /opt/vrising/docker-compose.yml stop',
  'tar -xzf /backups/vrising/persistentdata-20261227-040000.tar.gz -C /opt/vrising',
  'docker compose -f /opt/vrising/docker-compose.yml start',
  'docker compose -f /opt/vrising/docker-compose.yml logs -f vrising',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'V Rising servers are moderately light on network traffic but depend on fast CPU cores and enough RAM for persistent castles, servants, item stacks and explored regions. This guide sizes the host for 4, 10 and 40 player slots (the official 1.1 cap is 128 players, with 40 as a practical planning tier), explains what drives load, and sets up a safe persistent-folder backup routine you can actually restore.',
    },
    {
      type: 'heading',
      id: 'ram-by-slots',
      text: 'RAM, CPU and disk per player count',
    },
    {
      type: 'paragraph',
      text: 'V Rising Dedicated Server has a baseline memory footprint before anyone connects, and grows with every player castle, territory and saved world. Treat these tiers as planning numbers rather than hard limits, and keep 2 GB free for the operating system and disk cache:',
    },
    {
      type: 'list',
      items: [
        '**4 slots** — 4–6 GB RAM, 2 vCPU, 10–15 GB NVMe. Enough for a private co-op group with a few castles and moderate exploration.',
        '**10 slots** — 8–12 GB RAM, 4 vCPU, 20–25 GB NVMe. Comfortable for a small community with active PvP, raid windows and several bases.',
        '**40 slots** — 16–32 GB RAM, 4–8 high-clock vCPU, 40–60 GB NVMe. Required headroom for a public server at peak hours, large clan castles and rolling save backups. For 40–128 players move to 48–64 GB RAM and 8 vCPU.',
      ],
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'CPU, NVMe, auto-saves and network',
    },
    {
      type: 'list',
      items: [
        '**CPU:** world simulation, AI and large castle updates favour high single-core clock speed. Four fast vCPU usually beat eight old ones.',
        '**RAM:** each castle, claimed territory, servant and explored region adds state. Watch memory after weekly restarts; if usage climbs steadily, lower the player cap or restart off-peak.',
        '**Disk:** use SSD or NVMe for the server install and persistent data. Never place live saves on a network share — writes during world save can stall the server.',
        '**Auto-saves:** `AutoSaveInterval` and `AutoSaveCount` in `ServerHostSettings.json` default to `120` seconds and `20` backups. Shorter intervals protect progress but add disk writes; longer intervals reduce I/O on busy 40-slot realms.',
        '**Network:** V Rising uses UDP `9876` for game traffic and UDP `9877` for queries. Budget roughly 3–5 Mbps of upload per active player in busy fights; a 1 Gbps port covers 40 slots, but check monthly traffic limits.',
      ],
    },
    {
      type: 'heading',
      id: 'save-data-backup',
      text: 'Where V Rising saves and settings live',
    },
    {
      type: 'paragraph',
      text: 'V Rising stores worlds in the `Saves` subfolder of the path passed to `-persistentDataPath` (the generated Windows launcher uses `%~dp0save-data`, so worlds land in `%~dp0save-data\\Saves`). Without `-persistentDataPath` the Windows default is `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Saves`. Settings live in the sibling `Settings` folder (`<persistentDataPath>/Settings`, or `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings` by default); do not edit `VRisingServer_Data/StreamingAssets/Settings/` because those are default templates overwritten by updates. With the trueosiris/vrising Docker image the host `./persistentdata` folder is mounted to `/mnt/vrising/persistentdata` and contains both `Settings/` and `Saves/`. Back up that whole persistent folder, not individual root JSON files.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Automated offline backup script',
    },
    {
      type: 'paragraph',
      text: 'Stopping the server briefly before copying guarantees a consistent save. For a small private server a nightly stop-and-backup is enough; for a busy community run it during low-pop hours or use short save intervals and off-peak restarts. The example below is for a Docker Compose install in `/opt/vrising`: it archives the whole persistent folder and uses a `trap` so the container starts again even if `tar` or `find` fails.',
    },
    {
      type: 'code',
      filename: 'backup-vrising.sh',
      lang: 'bash',
      code: backupScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab',
      lang: 'bash',
      code: cronCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Copy backups off the server',
      text: 'A backup on the same VPS survives a crash but not a lost disk. Sync `/backups/vrising` to another host, object storage or a NAS with `rsync` or `rclone` after each run and keep at least one weekly copy for 30 days.',
    },
    {
      type: 'heading',
      id: 'restore',
      text: 'How to restore a save',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Stop the server with `docker compose stop` or your service manager so it cannot write during restore.',
        'Extract the archive into `/opt/vrising` so the persistent folder (both `Settings/` and `Saves/`) is replaced with matching versions.',
        'Fix ownership after extracting: on Linux run `sudo chown -R 1000:1000 /opt/vrising` when using the container user.',
        'Start the server, watch the logs for world-load errors, join and verify castles and progress before allowing players back in.',
      ],
    },
    {
      type: 'code',
      filename: 'restore-vrising.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Test your restore',
      text: 'A backup you never restored is only a guess. Test one archive on a spare folder or test server once a month, and keep the previous save until the restored world has booted and accepted players.',
    },
    {
      type: 'paragraph',
      text: 'Want a live tier for your player count, castle activity and mods? Open the [V Rising RAM, CPU and disk calculator](/en/v-rising/ram-calculator/).',
    },
    {
      type: 'paragraph',
      text: 'Size the server config and startup script for your slot count with the two SrvCraft tools:',
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Серверы V Rising довольно нетребовательны к сети, но зависят от быстрых ядер CPU и достаточного объёма RAM для замков, слуг, стаков предметов и исследованных регионов. В гайде подобрано железо на 4, 10 и 40 слотов (официальный лимит 1.1 — 128 игроков, а 40 — практический ориентир), разобрано, что реально создаёт нагрузку, и настроены безопасные бэкапы persistent-папки с проверкой восстановления.',
    },
    {
      type: 'heading',
      id: 'ram-by-slots',
      text: 'RAM, CPU и диск для разного числа игроков',
    },
    {
      type: 'paragraph',
      text: 'У V Rising Dedicated Server есть базовое потребление памяти до подключения игроков, которое растёт с каждым замком, территорией и сохранённым миром. Ориентируйтесь на эти цифры как на план, а не жёсткий лимит, и оставляйте 2 ГБ под операционную систему и дисковый кэш:',
    },
    {
      type: 'list',
      items: [
        '**4 слота** — 4–6 ГБ RAM, 2 vCPU, 10–15 ГБ NVMe. Достаточно для приватной кооп-группы с несколькими замками и умеренным исследованием.',
        '**10 слотов** — 8–12 ГБ RAM, 4 vCPU, 20–25 ГБ NVMe. Комфортно для небольшого сообщества с активным PvP, окнами рейдов и несколькими базами.',
        '**40 слотов** — 16–32 ГБ RAM, 4–8 высокочастотных vCPU, 40–60 ГБ NVMe. Нужен запас для публичного сервера в пиковые часы, крупных клановых замков и скользящих бэкапов. Для 40–128 игроков переходите на 48–64 ГБ RAM и 8 vCPU.',
      ],
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'CPU, NVMe, автосохранения и сеть',
    },
    {
      type: 'list',
      items: [
        '**CPU:** симуляция мира, ИИ и обновления крупных замков любят высокую частоту ядра. Четыре быстрых vCPU обычно лучше восьми старых.',
        '**RAM:** каждый замок, занятая территория, слуга и исследованный регион добавляют состояние. Следите за памятью после еженедельных перезапусков; если потребление стабильно растёт, снизьте лимит игроков или перезапускайте сервер в тихое время.',
        '**Диск:** используйте SSD или NVMe под установку сервера и persistent-данные. Не храните живые сохранения на сетевом диске — запись во время сохранения мира может подвесить сервер.',
        '**Автосохранения:** `AutoSaveInterval` и `AutoSaveCount` в `ServerHostSettings.json` по умолчанию равны `120` секундам и `20` бэкапам. Короткий интервал защищает прогресс, но увеличивает запись на диск; длинный снижает I/O на загруженных серверах на 40 слотов.',
        '**Сеть:** V Rising использует UDP `9876` для игры и UDP `9877` для запросов. Закладывайте примерно 3–5 Мбит/с отдачи на активного игрока в горячих боях; порт 1 Гбит/с тянет 40 слотов, но проверьте месячный лимит трафика.',
      ],
    },
    {
      type: 'heading',
      id: 'save-data-backup',
      text: 'Где хранятся сохранения и настройки V Rising',
    },
    {
      type: 'paragraph',
      text: 'V Rising хранит миры в подпапке `Saves` пути, переданного в `-persistentDataPath` (сгенерированный лаунчер для Windows использует `%~dp0save-data`, поэтому миры лежат в `%~dp0save-data\\Saves`). Без `-persistentDataPath` путь Windows по умолчанию — `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Saves`. Настройки лежат рядом в папке `Settings` (`<persistentDataPath>/Settings` или по умолчанию `%USERPROFILE%\\AppData\\LocalLow\\Stunlock Studios\\VRisingServer\\Settings`); не редактируйте `VRisingServer_Data/StreamingAssets/Settings/`, потому что это шаблоны по умолчанию, перезаписываемые обновлениями. В Docker-образе trueosiris/vrising папка хоста `./persistentdata` монтируется в `/mnt/vrising/persistentdata` и содержит и `Settings/`, и `Saves/`. Бэкапьте именно всю persistent-папку, а не отдельные JSON-файлы в корне.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Автоматический бэкап с остановкой сервера',
    },
    {
      type: 'paragraph',
      text: 'Кратковременная остановка перед копированием гарантирует целостное сохранение. Для небольшого приватного сервера достаточно ночного бэкапа с остановкой; для активного сообщества запускайте его в часы низкого онлайна или используйте короткие интервалы сохранения и перезапуски в тихое время. Пример ниже — для Docker Compose в `/opt/vrising`: он архивирует всю persistent-папку и использует `trap`, чтобы контейнер снова запустился, даже если `tar` или `find` завершатся с ошибкой.',
    },
    {
      type: 'code',
      filename: 'backup-vrising.sh',
      lang: 'bash',
      code: backupScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab',
      lang: 'bash',
      code: cronCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Копируйте бэкапы за пределы сервера',
      text: 'Бэкап на том же VPS переживёт сбой, но не потерю диска. Синхронизируйте `/backups/vrising` на другой хост, объектное хранилище или NAS через `rsync` или `rclone` после каждого запуска и держите хотя бы одну недельную копию 30 дней.',
    },
    {
      type: 'heading',
      id: 'restore',
      text: 'Как восстановить сохранение',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Остановите сервер через `docker compose stop` или ваш сервис-менеджер, чтобы он не писал во время восстановления.',
        'Распакуйте архив в `/opt/vrising`, чтобы persistent-папка (и `Settings/`, и `Saves/`) заменилась согласованной парой.',
        'Исправьте владельца файлов после распаковки: на Linux выполните `sudo chown -R 1000:1000 /opt/vrising`, если используете пользователя контейнера.',
        'Запустите сервер, проверьте логи на ошибки загрузки мира, зайдите и убедитесь в целости замков и прогресса, прежде чем пускать игроков.',
      ],
    },
    {
      type: 'code',
      filename: 'restore-vrising.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Проверяйте восстановление',
      text: 'Бэкап, который вы никогда не восстанавливали, — только догадка. Раз в месяц проверяйте один архив в отдельной папке или тестовом сервере и держите предыдущее сохранение, пока восстановленный мир не загрузится и не примет игроков.',
    },
    {
      type: 'paragraph',
      text: 'Хотите подобрать тариф под число игроков, активность замков и моды? Откройте [калькулятор RAM, CPU и диска V Rising](/ru/v-rising/ram-calculator/).',
    },
    {
      type: 'paragraph',
      text: 'Подберите конфиг сервера и скрипт запуска под число слотов в двух инструментах SrvCraft:',
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
  ],
};

export default content;
