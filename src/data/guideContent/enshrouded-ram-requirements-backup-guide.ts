import type { GuideContent } from '../guides';

const backupScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'STAMP=$(date -u +%Y%m%d-%H%M%S)',
  'mkdir -p /backups/enshrouded',
  'docker compose -f /opt/enshrouded/docker-compose.yml stop',
  'tar -czf "/backups/enshrouded/savegame-${STAMP}.tar.gz" \\',
  '  -C /opt/enshrouded savegame enshrouded_server.json',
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
      text: 'Enshrouded servers are relatively light on network traffic but depend on fast CPU cores and enough RAM for voxel terrain edits, player bases and the explored world. This guide sizes the host for 4, 8 and 16 slots, explains what actually drives load, and sets up a safe `savegame` backup routine you can restore.',
    },
    {
      type: 'heading',
      id: 'ram-by-slots',
      text: 'RAM, CPU and disk per player count',
    },
    {
      type: 'paragraph',
      text: 'Enshrouded Dedicated Server has a baseline memory footprint before anyone connects, and grows as players explore, build and alter terrain. Use these tiers as planning numbers rather than hard limits:',
    },
    {
      type: 'list',
      items: [
        '**4 slots** — 8 GB RAM, 2–4 vCPU, 10 GB NVMe. Fine for a private co-op group with small bases.',
        '**8 slots** — 12–16 GB RAM, 4 vCPU, 20 GB NVMe. Comfortable at peak hours when several bases and large explored areas are active.',
        '**16 slots** — 16–24 GB RAM, 4–6 high-clock vCPU, 30–40 GB NVMe. Leaves headroom for world growth, logs and rolling backups.',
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
        '**CPU:** world simulation and voxel updates favour high single-core clock speed over many slow cores. Four fast vCPU usually beat eight old ones.',
        '**RAM:** every player base, flame altar, NPC group and explored region adds state. Leave 1–2 GB for the operating system and disk cache.',
        '**Disk:** use SSD or NVMe for the server install, `savegame` and backups. Avoid network drives for live saves because writes during world saves can stall the server.',
        '**Network:** Enshrouded uses UDP `15636` for game traffic and UDP `15637` for queries. Plan roughly 5–10 Mbps of upload per active player at busy builds; a 1 Gbps port covers 16 slots easily, but monthly traffic limits are worth checking.',
      ],
    },
    {
      type: 'heading',
      id: 'savegame-backup',
      text: 'Where Enshrouded saves live',
    },
    {
      type: 'paragraph',
      text: 'The server writes worlds into `saveDirectory` from `enshrouded_server.json` — `./savegame` by default — and logs to `./logs`. Back up the whole `savegame` directory together with `enshrouded_server.json`, because slots, difficulty and user groups affect how the world behaves after a restore. In Docker keep the `./savegame`, `./logs` and compose files in a folder you back up as one unit.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Automated offline backup script',
    },
    {
      type: 'paragraph',
      text: 'Stopping the server briefly before copying the world guarantees a consistent save. For a small private server a nightly stop-and-backup is enough; for a busy community run it during low-pop hours or use short save intervals and off-peak restarts. Example for a Docker Compose install in `/opt/enshrouded`:',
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
        'Stop the server with `docker compose stop` or your service manager so it cannot write during restore.',
        'Extract the archive into the server folder so `savegame` and `enshrouded_server.json` are replaced with matching versions.',
        'Fix ownership after extracting: on Linux run `sudo chown -R enshrouded:enshrouded /opt/enshrouded` when using a dedicated user.',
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
      text: 'Серверы Enshrouded довольно нетребовательны к сети, но зависят от быстрых ядер CPU и достаточного объёма RAM для воксельного рельефа, баз игроков и исследованного мира. В гайде подобрано железо на 4, 8 и 16 слотов, разобрано, что реально создаёт нагрузку, и настроены безопасные бэкапы `savegame` с проверкой восстановления.',
    },
    {
      type: 'heading',
      id: 'ram-by-slots',
      text: 'RAM, CPU и диск для разного числа игроков',
    },
    {
      type: 'paragraph',
      text: 'У Enshrouded Dedicated Server есть базовое потребление памяти до подключения игроков, которое растёт по мере исследования, строительства и изменения рельефа. Ориентируйтесь на эти цифры как на план, а не жёсткий лимит:',
    },
    {
      type: 'list',
      items: [
        '**4 слота** — 8 ГБ RAM, 2–4 vCPU, 10 ГБ NVMe. Подойдёт для приватной кооп-группы с небольшими базами.',
        '**8 слотов** — 12–16 ГБ RAM, 4 vCPU, 20 ГБ NVMe. Комфортно в пиковые часы с несколькими базами и большими исследованными территориями.',
        '**16 слотов** — 16–24 ГБ RAM, 4–6 высокочастотных vCPU, 30–40 ГБ NVMe. Остаётся запас под рост мира, логи и скользящие бэкапы.',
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
        '**CPU:** симуляция мира и воксельные обновления любят высокую частоту ядра, а не множество медленных ядер. Четыре быстрых vCPU обычно лучше восьми старых.',
        '**RAM:** каждая база, алтарь пламени, группа NPC и исследованный регион добавляют состояние. Оставьте 1–2 ГБ под ОС и дисковый кэш.',
        '**Диск:** используйте SSD или NVMe под установку сервера, `savegame` и бэкапы. Не храните живые сохранения на сетевом диске — запись во время сохранения мира может подвесить сервер.',
        '**Сеть:** Enshrouded использует UDP `15636` для игры и UDP `15637` для запросов. Закладывайте примерно 5–10 Мбит/с отдачи на активного игрока при активной застройке; порт 1 Гбит/с легко тянет 16 слотов, но проверьте месячный лимит трафика.',
      ],
    },
    {
      type: 'heading',
      id: 'savegame-backup',
      text: 'Где хранятся сохранения Enshrouded',
    },
    {
      type: 'paragraph',
      text: 'Сервер пишет миры в `saveDirectory` из `enshrouded_server.json` — по умолчанию `./savegame` — и логи в `./logs`. Копируйте целиком папку `savegame` вместе с `enshrouded_server.json`, потому что слоты, сложность и группы пользователей влияют на поведение мира после восстановления. В Docker держите `./savegame`, `./logs` и compose-файлы в одной папке, которую бэкапите целиком.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Автоматический бэкап с остановкой сервера',
    },
    {
      type: 'paragraph',
      text: 'Кратковременная остановка перед копированием гарантирует целостное сохранение. Для небольшого приватного сервера достаточно ночного бэкапа с остановкой; для активного сообщества запускайте его в часы низкого онлайна или используйте короткие интервалы сохранения и перезапуски в тихое время. Пример для Docker Compose в `/opt/enshrouded`:',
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
        'Остановите сервер через `docker compose stop` или ваш сервис-менеджер, чтобы он не писал во время восстановления.',
        'Распакуйте архив в папку сервера так, чтобы `savegame` и `enshrouded_server.json` заменились согласованной парой.',
        'Исправьте владельца файлов после распаковки: на Linux выполните `sudo chown -R enshrouded:enshrouded /opt/enshrouded`, если используете отдельного пользователя.',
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
