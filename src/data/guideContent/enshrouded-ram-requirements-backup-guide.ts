import type { GuideContent } from '../guides';

const dockerBackupCode = [
  'services:',
  '  enshrouded:',
  '    image: mornedhels/enshrouded-server:latest',
  '    stop_grace_period: 90s',
  '    environment:',
  '      - PUID=4711',
  '      - PGID=4711',
  '      - BACKUP_CRON=0 4 * * *',
  '      - BACKUP_MAX_COUNT=7',
  '      - BACKUP_DIR=./backups',
  '    volumes:',
  '      - ./game:/opt/enshrouded',
].join('\n');

const backupScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'STAMP=$(date -u +%Y%m%d-%H%M%S)',
  'mkdir -p /backups/enshrouded',
  'docker compose -f /opt/enshrouded/docker-compose.yml stop',
  'tar -czf "/backups/enshrouded/savegame-${STAMP}.tar.gz" \\',
  '  -C /opt/enshrouded game/server/savegame game/server/enshrouded_server.json',
  'docker compose -f /opt/enshrouded/docker-compose.yml start',
  "find /backups/enshrouded -name 'savegame-*.tar.gz' -mtime +7 -delete",
].join('\n');

const cronCode = [
  'chmod +x /usr/local/bin/backup-enshrouded.sh',
  'crontab -e',
  '# Daily at 04:00 server time',
  '0 4 * * * /usr/local/bin/backup-enshrouded.sh >> /var/log/enshrouded-backup.log 2>&1',
].join('\n');

const restoreCode = [
  'docker compose -f /opt/enshrouded/docker-compose.yml stop',
  'tar -xzf /backups/enshrouded/savegame-20261227-040000.tar.gz -C /opt/enshrouded',
  'docker compose -f /opt/enshrouded/docker-compose.yml start',
  'docker compose -f /opt/enshrouded/docker-compose.yml logs -f enshrouded',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Enshrouded servers are relatively light on network traffic but depend on fast CPU cores and enough RAM for voxel terrain edits, player bases and the explored world. The official Enshrouded recommended server requirements are at least 6 CPU cores, 16 GB RAM, 30 GB SSD and roughly 2 Mbit/s upload per player. This guide sizes the host for 4, 8 and 16 slots, explains what drives load, and sets up a safe `savegame` backup routine you can restore.',
    },
    {
      type: 'heading',
      id: 'ram-by-slots',
      text: 'RAM, CPU and disk per player count',
    },
    {
      type: 'paragraph',
      text: 'Official Enshrouded 1.0 server recommendations: ≥ 6 CPU cores, ≥ 16 GB RAM, ≥ 30 GB SSD (NVMe preferred) and ~2 Mbit/s upload per player. Enshrouded Dedicated Server has a baseline memory footprint before anyone connects and grows as players explore, build and alter terrain. Use these tiers as planning numbers and treat 8 GB or 12 GB RAM as below the official recommendation:',
    },
    {
      type: 'list',
      items: [
        '**4 slots** — 8 GB RAM is below the official 16 GB recommendation; plan 16 GB RAM, 4–6 fast cores and 30 GB SSD, with 6+ cores preferred.',
        '**8 slots** — 12 GB RAM is still below the official recommendation; use 16 GB RAM, 6 CPU cores and 30+ GB SSD.',
        '**16 slots** — 16–24 GB RAM, 6+ high-clock CPU cores, 30–40 GB SSD/NVMe. Leaves headroom for world growth, logs and rolling backups.',
      ],
    },
    {
      type: 'heading',
      id: 'cpu-disk-network',
      text: 'Why CPU, NVMe and network matter',
    },
    {
      type: 'list',
      items: [
        '**CPU:** official minimum is 6 CPU cores. World simulation and voxel updates also favour high single-core clock speed over many slow cores, so pick 6+ modern cores rather than 4 old vCPU.',
        '**RAM:** official minimum is 16 GB. Every player base, flame altar, NPC group and explored region adds state; leave 1–2 GB for the operating system and disk cache. 8–12 GB tiers are below the official recommendation.',
        '**Disk:** official minimum is 30 GB SSD, preferably NVMe, for the server install, `savegame` and backups. Avoid network drives for live saves because writes during world saves can stall the server.',
        '**Network:** Enshrouded 1.0 uses UDP `15637` for Steam queries and game traffic; the legacy UDP `15636` port is obsolete and no longer used. Plan about 2 Mbit/s of upload per active player as the official baseline, with extra headroom for busy 16-slot builds and monthly traffic limits.',
      ],
    },
    {
      type: 'heading',
      id: 'savegame-backup',
      text: 'Where Enshrouded saves live',
    },
    {
      type: 'paragraph',
      text: 'The server writes worlds into `saveDirectory` from `enshrouded_server.json` — `./savegame` by default — and logs to `./logs`. With the `mornedhels/enshrouded-server` Docker image and `./game:/opt/enshrouded`, the config lives at `./game/server/enshrouded_server.json`, saves in `./game/server/savegame` and logs in `./game/server/logs`. Back up the whole `savegame` directory together with `enshrouded_server.json`, because slots, difficulty and user groups affect how the world behaves after a restore.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Automated backups and Docker options',
    },
    {
      type: 'paragraph',
      text: 'The image includes a built-in backup script: set `BACKUP_CRON` (for example `0 4 * * *`) and optionally `BACKUP_MAX_COUNT` and `BACKUP_DIR`. It creates a zip archive of the last saved game state. Always keep `stop_grace_period: 90s` so the server can save on shutdown, and set `PUID`/`PGID` (default `4711/4711`) to the owner you want for game files and backups:',
    },
    {
      type: 'code',
      filename: 'docker-compose.backup.yml',
      lang: 'yaml',
      code: dockerBackupCode,
    },
    {
      type: 'paragraph',
      text: 'For a custom offline backup, stopping the server briefly before copying the world guarantees a consistent save. For a small private server a nightly stop-and-backup is enough; for a busy community run it during low-pop hours or use short save intervals and off-peak restarts. Example for a Docker Compose install in `/opt/enshrouded`:',
    },
    {
      type: 'code',
      filename: 'backup-enshrouded.sh',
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
      text: 'A backup on the same VPS survives a crash but not a lost disk. Sync `/backups/enshrouded` to another host, object storage or a NAS with `rsync` or `rclone` after each run and keep at least one weekly copy for 30 days.',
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
        'Stop the server with `docker compose stop` or your service manager so it cannot write during restore. To restore a built-in zip backup, extract it to the savegame folder.',
        'Extract the archive into the server folder so `savegame` and `enshrouded_server.json` are replaced with matching versions.',
        'Fix ownership after extracting: use `sudo chown -R 4711:4711 /opt/enshrouded` to match the default `PUID`/`PGID` (or your custom values).',
        'Start the server, watch the logs for world-load errors, join and verify bases and progress before allowing players back in.',
      ],
    },
    {
      type: 'code',
      filename: 'restore-enshrouded.sh',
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
      text: 'Need numbers for your exact player count, base load and OS? Use the [Enshrouded RAM, CPU and disk calculator](/en/enshrouded/ram-calculator/) for a live hosting tier, vCPU and NVMe estimate.',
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
      text: 'Серверы Enshrouded довольно нетребовательны к сети, но зависят от быстрых ядер CPU и достаточного объёма RAM для воксельного рельефа, баз игроков и исследованного мира. Официальные рекомендации для сервера Enshrouded: минимум 6 ядер CPU, 16 ГБ RAM, 30 ГБ SSD и примерно 2 Мбит/с отдачи на игрока. В гайде подобрано железо на 4, 8 и 16 слотов, разобрано, что реально создаёт нагрузку, и настроены безопасные бэкапы `savegame` с проверкой восстановления.',
    },
    {
      type: 'heading',
      id: 'ram-by-slots',
      text: 'RAM, CPU и диск для разного числа игроков',
    },
    {
      type: 'paragraph',
      text: 'Официальные рекомендации для сервера Enshrouded 1.0: ≥ 6 ядер CPU, ≥ 16 ГБ RAM, ≥ 30 ГБ SSD (желательно NVMe) и ~2 Мбит/с отдачи на игрока. У Enshrouded Dedicated Server есть базовое потребление памяти до подключения игроков, которое растёт по мере исследования, строительства и изменения рельефа. Ориентируйтесь на эти цифры как на план и считайте 8 или 12 ГБ RAM ниже официальной рекомендации:',
    },
    {
      type: 'list',
      items: [
        '**4 слота** — 8 ГБ RAM ниже официальной рекомендации в 16 ГБ; планируйте 16 ГБ RAM, 4–6 быстрых ядер и 30 ГБ SSD, лучше 6+ ядер.',
        '**8 слотов** — 12 ГБ RAM всё ещё ниже официальной рекомендации; используйте 16 ГБ RAM, 6 ядер CPU и 30+ ГБ SSD.',
        '**16 слотов** — 16–24 ГБ RAM, 6+ высокочастотных ядер CPU, 30–40 ГБ SSD/NVMe. Остаётся запас под рост мира, логи и скользящие бэкапы.',
      ],
    },
    {
      type: 'heading',
      id: 'cpu-disk-network',
      text: 'Почему важны CPU, NVMe и сеть',
    },
    {
      type: 'list',
      items: [
        '**CPU:** официальный минимум — 6 ядер CPU. Симуляция мира и воксельные обновления также любят высокую частоту ядра, поэтому берите 6+ современных ядер, а не 4 старых vCPU.',
        '**RAM:** официальный минимум — 16 ГБ. Каждая база, алтарь пламени, группа NPC и исследованный регион добавляют состояние; оставьте 1–2 ГБ под ОС и дисковый кэш. Тарифы 8–12 ГБ ниже официальной рекомендации.',
        '**Диск:** официальный минимум — 30 ГБ SSD, желательно NVMe, под установку сервера, `savegame` и бэкапы. Не храните живые сохранения на сетевом диске — запись во время сохранения мира может подвесить сервер.',
        '**Сеть:** Enshrouded 1.0 использует UDP `15637` для запросов Steam и игрового трафика; устаревший UDP `15636` больше не используется. Закладывайте около 2 Мбит/с отдачи на активного игрока как официальный ориентир, с запасом для активной застройки на 16 слотов и месячных лимитов трафика.',
      ],
    },
    {
      type: 'heading',
      id: 'savegame-backup',
      text: 'Где хранятся сохранения Enshrouded',
    },
    {
      type: 'paragraph',
      text: 'Сервер пишет миры в `saveDirectory` из `enshrouded_server.json` — по умолчанию `./savegame` — и логи в `./logs`. В Docker-образе `mornedhels/enshrouded-server` с томом `./game:/opt/enshrouded` конфиг лежит в `./game/server/enshrouded_server.json`, сохранения — в `./game/server/savegame`, логи — в `./game/server/logs`. Копируйте целиком папку `savegame` вместе с `enshrouded_server.json`, потому что слоты, сложность и группы пользователей влияют на поведение мира после восстановления.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Автобэкапы и настройки Docker',
    },
    {
      type: 'paragraph',
      text: 'В образ встроен скрипт бэкапов: задайте `BACKUP_CRON` (например, `0 4 * * *`) и при необходимости `BACKUP_MAX_COUNT` и `BACKUP_DIR`. Он создаёт zip-архив последнего сохранения. Обязательно оставляйте `stop_grace_period: 90s`, чтобы сервер успел сохраниться при остановке, и задайте `PUID`/`PGID` (по умолчанию `4711/4711`) под нужного владельца файлов игры и бэкапов:',
    },
    {
      type: 'code',
      filename: 'docker-compose.backup.yml',
      lang: 'yaml',
      code: dockerBackupCode,
    },
    {
      type: 'paragraph',
      text: 'Для собственного офлайн-бэкапа кратковременная остановка перед копированием гарантирует целостное сохранение. Для небольшого приватного сервера достаточно ночного бэкапа с остановкой; для активного сообщества запускайте его в часы низкого онлайна или используйте короткие интервалы сохранения и перезапуски в тихое время. Пример для Docker Compose в `/opt/enshrouded`:',
    },
    {
      type: 'code',
      filename: 'backup-enshrouded.sh',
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
      text: 'Бэкап на том же VPS переживёт сбой, но не потерю диска. Синхронизируйте `/backups/enshrouded` на другой хост, объектное хранилище или NAS через `rsync` или `rclone` после каждого запуска и держите хотя бы одну недельную копию 30 дней.',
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
        'Остановите сервер через `docker compose stop` или ваш сервис-менеджер, чтобы он не писал во время восстановления. Для встроенного zip-бэкапа распакуйте архив в папку savegame.',
        'Распакуйте архив в папку сервера так, чтобы `savegame` и `enshrouded_server.json` заменились согласованной парой.',
        'Исправьте владельца файлов после распаковки: выполните `sudo chown -R 4711:4711 /opt/enshrouded` под стандартные `PUID`/`PGID` (или ваши значения).',
        'Запустите сервер, проверьте логи на ошибки загрузки мира, зайдите и убедитесь в целости баз и прогресса, прежде чем пускать игроков.',
      ],
    },
    {
      type: 'code',
      filename: 'restore-enshrouded.sh',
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
      text: 'Нужны цифры под ваше число игроков, застройку и ОС? Откройте [калькулятор RAM, CPU и диска Enshrouded](/ru/enshrouded/ram-calculator/) — он подберёт тариф RAM, vCPU и NVMe в реальном времени.',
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
