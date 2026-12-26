import type { GuideContent } from '../guides';

const performanceXml = [
  '<property name="GameWorld" value="PREGEN08kA" />',
  '<property name="WorldGenSize" value="8192" />',
  '<property name="MaxSpawnedZombies" value="48" />',
  '<property name="BloodMoonEnemyCount" value="8" />',
  '<property name="BloodMoonFrequency" value="7" />',
].join('\n');

const backupScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'STAMP=$(date -u +%Y%m%d-%H%M%S)',
  'BACKUP_DIR=/backups/7dtd',
  'DATA_DIR=/opt/7dtd/7DaysToDie',
  'mkdir -p "$BACKUP_DIR"',
  'docker compose -f /opt/7dtd/docker-compose.yml stop',
  'tar -czf "$BACKUP_DIR/7dtd-${STAMP}.tar.gz" \\',
  '  -C "$DATA_DIR" Saves GeneratedWorlds',
  'cp /opt/7dtd/serverfiles/serverconfig.xml "$BACKUP_DIR/7dtd-${STAMP}-serverconfig.xml"',
  'docker compose -f /opt/7dtd/docker-compose.yml start',
  "find \"$BACKUP_DIR\" -name '7dtd-*.tar.gz' -mtime +14 -delete",
].join('\n');

const cronCode = [
  'chmod +x /usr/local/bin/backup-7dtd.sh',
  'crontab -e',
  '# Daily at 04:30 server time',
  '30 4 * * * /usr/local/bin/backup-7dtd.sh >> /var/log/7dtd-backup.log 2>&1',
].join('\n');

const restoreCode = [
  'docker compose -f /opt/7dtd/docker-compose.yml stop',
  'tar -xzf /backups/7dtd/7dtd-20261227-043000.tar.gz -C /opt/7dtd/7DaysToDie',
  'docker compose -f /opt/7dtd/docker-compose.yml start',
  'docker compose -f /opt/7dtd/docker-compose.yml logs -f sdtd',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: '7 Days to Die dedicated servers need RAM for the server process, loaded world chunks, zombie AI and player structures. Load grows sharply with map size (6K, 8K or 10K), player count, Blood Moon hordes and explored territory. This guide sizes RAM and vCPU, tunes the busiest settings and sets up offline backups of `Saves` and `GeneratedWorlds` that you can actually restore.',
    },
    {
      type: 'heading',
      id: 'ram-by-map',
      text: 'RAM, CPU and disk by map size and players',
    },
    {
      type: 'paragraph',
      text: 'Use these tiers as planning numbers and leave 2 GB free for the operating system and disk cache. Pre-generated maps (`PREGEN06kA`, `PREGEN08kA`, `PREGEN10kA`) reduce the initial CPU spike compared with generating an RWG world on demand:',
    },
    {
      type: 'list',
      items: [
        '**4–8 players, 6K (`6144`)** — 4–6 GB RAM, 2 vCPU, 30 GB NVMe. Suitable for small co-op groups on `Navezgane`, `PREGEN06kA` or a 6K RWG map.',
        '**8–16 players, 8K (`8192`)** — 8 GB RAM, 4 vCPU, 50 GB NVMe. Comfortable for a community server with active bases, hordes and a 6K or 8K world.',
        '**16–32 players, 10K (`10240`)** — 12–16 GB RAM, 4–6 high-clock vCPU, 80 GB NVMe. Headroom for a busy public server, large explored maps, 10K worlds and rolling backups.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Map size is not the only memory factor',
      text: 'Large bases, many players online at once, high `MaxSpawnedZombies`, big `BloodMoonEnemyCount` and mods can push RAM higher than the map tier suggests. Watch memory during a Blood Moon and lower zombie caps before upgrading hardware.',
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'Performance tuning in serverconfig.xml',
    },
    {
      type: 'list',
      items: [
        '**Prefer pre-generated maps** for predictable CPU usage. `PREGEN08kA` with `WorldGenSize` `8192` avoids heavy world generation on first boot; RWG is better when you need a fresh random seed.',
        '**Lower `MaxSpawnedZombies`** from `64` to `32–48` on small hosts. This cuts AI and pathfinding load during busy nights without changing daytime survival much.',
        '**Keep `BloodMoonEnemyCount` realistic** — default `8` per player already spikes CPU on a full server; raise it slowly and test one horde night.',
        '**Use NVMe or SSD** for the server and save folders. Never place live `Saves` or `GeneratedWorlds` on a network share: writes during world saves can stall the server.',
        '**Restart off-peak** once a day on long-running servers and watch `output_log.txt` or container logs for memory warnings and errors.',
      ],
    },
    {
      type: 'code',
      filename: 'serverconfig.xml',
      lang: 'xml',
      code: performanceXml,
    },
    {
      type: 'heading',
      id: 'save-paths',
      text: 'Where 7 Days to Die saves live',
    },
    {
      type: 'paragraph',
      text: 'On native Linux the server writes to `~/.local/share/7DaysToDie/Saves` and `~/.local/share/7DaysToDie/GeneratedWorlds` (or the folder passed with `-userdatafolder`). On Windows these folders live under `%APPDATA%\\7DaysToDie\\`. With the Docker Compose setup from this site, the host `./7DaysToDie` folder is mounted to `/home/sdtdserver/.local/share/7DaysToDie/`, so it contains both `Saves` and `GeneratedWorlds` on the host.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Back up both save folders and the config',
      text: '`Saves` holds player and world state, while `GeneratedWorlds` holds generated map data for RWG worlds. Back up both folders together with `serverconfig.xml` (and `serverfiles` if you use mods or custom maps) so a restore matches the same world and rules.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Automated offline backup script',
    },
    {
      type: 'paragraph',
      text: 'Stopping the server briefly before archiving guarantees a consistent save. Run the job during low-population hours and keep a few days of archives. Example for a Docker Compose install in `/opt/7dtd` where saves live in `/opt/7dtd/7DaysToDie` and `serverconfig.xml` is in `/opt/7dtd/serverfiles`:',
    },
    {
      type: 'code',
      filename: 'backup-7dtd.sh',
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
      text: 'A backup stored on the same VPS survives a crash but not a lost disk. Sync `/backups/7dtd` to another host, object storage or a NAS with `rsync` or `rclone` after each run and keep at least one weekly copy for 30 days.',
    },
    {
      type: 'heading',
      id: 'restore',
      text: 'How to restore Saves and GeneratedWorlds',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Stop the server so it cannot write while files are replaced.',
        'Keep the current `Saves` and `GeneratedWorlds` folders aside as a fallback before extracting an archive.',
        'Extract the archive into the data folder, then fix ownership with `sudo chown -R 1000:1000 /opt/7dtd/7DaysToDie` when using the container user.',
        'Start the server, check logs for world load errors, join and verify bases, map and player progress before reopening to everyone.',
      ],
    },
    {
      type: 'code',
      filename: 'restore-7dtd.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Test your restore',
      text: 'A backup you never restored is only a guess. Test one archive in a spare folder or test server each month and keep the previous save until the restored world boots, loads the correct `GameName` and accepts players.',
    },
    {
      type: 'paragraph',
      text: 'Want a live tier for your map size, horde cap and mods? Open the [7 Days to Die RAM, CPU and disk calculator](/en/7-days-to-die/ram-calculator/).',
    },
    {
      type: 'paragraph',
      text: 'Tune the world, zombie and loot settings for your hardware and generate a matching startup script with the two SrvCraft tools:',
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
      text: 'Выделенному серверу 7 Days to Die нужна RAM для процесса сервера, загруженных чанков мира, ИИ зомби и построек игроков. Нагрузка резко растёт с размером карты (6K, 8K или 10K), числом игроков, ордами Blood Moon и исследованной территорией. В гайде подобраны RAM и vCPU, настроены самые тяжёлые параметры и организованы офлайн-бэкапы `Saves` и `GeneratedWorlds`, которые реально восстановить.',
    },
    {
      type: 'heading',
      id: 'ram-by-map',
      text: 'RAM, CPU и диск по размеру карты и числу игроков',
    },
    {
      type: 'paragraph',
      text: 'Ориентируйтесь на эти цифры как на план и оставляйте 2 ГБ свободными под операционную систему и дисковый кэш. Предсгенерированные карты (`PREGEN06kA`, `PREGEN08kA`, `PREGEN10kA`) снижают стартовый пик CPU по сравнению с генерацией RWG мира на лету:',
    },
    {
      type: 'list',
      items: [
        '**4–8 игроков, 6K (`6144`)** — 4–6 ГБ RAM, 2 vCPU, 30 ГБ NVMe. Подходит для небольших кооп-групп на `Navezgane`, `PREGEN06kA` или 6K RWG-карте.',
        '**8–16 игроков, 8K (`8192`)** — 8 ГБ RAM, 4 vCPU, 50 ГБ NVMe. Комфортно для сервера сообщества с активными базами, ордами и миром 6K или 8K.',
        '**16–32 игрока, 10K (`10240`)** — 12–16 ГБ RAM, 4–6 высокочастотных vCPU, 80 ГБ NVMe. Запас для загруженного публичного сервера, больших исследованных карт, миров 10K и скользящих бэкапов.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Размер карты — не единственный фактор памяти',
      text: 'Крупные базы, много игроков одновременно, высокий `MaxSpawnedZombies`, большой `BloodMoonEnemyCount` и моды могут поднять расход RAM выше оценки по карте. Следите за памятью во время Blood Moon и снижайте лимиты зомби до апгрейда железа.',
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'Оптимизация производительности в serverconfig.xml',
    },
    {
      type: 'list',
      items: [
        '**Выбирайте предсгенерированные карты** для предсказуемой нагрузки CPU. `PREGEN08kA` с `WorldGenSize` `8192` избегает тяжёлой генерации при первом запуске; RWG нужен, когда требуется новый случайный сид.',
        '**Снизьте `MaxSpawnedZombies`** с `64` до `32–48` на слабых хостах. Это уменьшает нагрузку на ИИ и поиск пути в загруженные ночи почти без влияния на дневное выживание.',
        '**Держите `BloodMoonEnemyCount` реалистичным** — стандартные `8` на игрока уже дают пик CPU на полном сервере; повышайте постепенно и проверяйте одну ночь орды.',
        '**Используйте NVMe или SSD** для сервера и папок сохранений. Не размещайте живые `Saves` и `GeneratedWorlds` на сетевом диске: запись во время сохранения мира может подвесить сервер.',
        '**Перезапускайте сервер в тихое время** раз в сутки на долгоживущих серверах и проверяйте `output_log.txt` или логи контейнера на предупреждения о памяти и ошибки.',
      ],
    },
    {
      type: 'code',
      filename: 'serverconfig.xml',
      lang: 'xml',
      code: performanceXml,
    },
    {
      type: 'heading',
      id: 'save-paths',
      text: 'Где хранятся сохранения 7 Days to Die',
    },
    {
      type: 'paragraph',
      text: 'В Linux-сервере файлы пишутся в `~/.local/share/7DaysToDie/Saves` и `~/.local/share/7DaysToDie/GeneratedWorlds` (или в папку из `-userdatafolder`). В Windows эти папки находятся в `%APPDATA%\\7DaysToDie\\`. В Docker Compose из этого сайта папка `./7DaysToDie` на хосте монтируется в `/home/sdtdserver/.local/share/7DaysToDie/`, поэтому внутри неё на хосте лежат и `Saves`, и `GeneratedWorlds`.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Копируйте обе папки сохранений и конфиг',
      text: '`Saves` хранит состояние игроков и мира, а `GeneratedWorlds` — данные сгенерированной карты для RWG миров. Копируйте обе папки вместе с `serverconfig.xml` (и `serverfiles`, если используете моды или свои карты), чтобы восстановление совпадало с тем же миром и правилами.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Автоматический офлайн-бэкап',
    },
    {
      type: 'paragraph',
      text: 'Кратковременная остановка сервера перед архивированием гарантирует целостное сохранение. Запускайте задачу в часы низкого онлайна и храните архивы за несколько дней. Пример для Docker Compose в `/opt/7dtd`, где сохранения лежат в `/opt/7dtd/7DaysToDie`, а `serverconfig.xml` — в `/opt/7dtd/serverfiles`:',
    },
    {
      type: 'code',
      filename: 'backup-7dtd.sh',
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
      text: 'Бэкап на том же VPS переживёт сбой, но не потерю диска. Синхронизируйте `/backups/7dtd` на другой хост, объектное хранилище или NAS через `rsync` или `rclone` после каждого запуска и держите хотя бы одну недельную копию 30 дней.',
    },
    {
      type: 'heading',
      id: 'restore',
      text: 'Как восстановить Saves и GeneratedWorlds',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Остановите сервер, чтобы он не писал файлы во время восстановления.',
        'Сохраните текущие папки `Saves` и `GeneratedWorlds` отдельно как запасной вариант перед распаковкой архива.',
        'Распакуйте архив в папку данных, затем исправьте владельца командой `sudo chown -R 1000:1000 /opt/7dtd/7DaysToDie`, если используете пользователя контейнера.',
        'Запустите сервер, проверьте логи на ошибки загрузки мира, зайдите и убедитесь в целости баз, карты и прогресса игроков, прежде чем открывать сервер всем.',
      ],
    },
    {
      type: 'code',
      filename: 'restore-7dtd.sh',
      lang: 'bash',
      code: restoreCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Проверяйте восстановление',
      text: 'Бэкап, который вы никогда не восстанавливали, — только догадка. Раз в месяц проверяйте один архив в отдельной папке или тестовом сервере и держите предыдущее сохранение, пока восстановленный мир не загрузится, не подхватит правильный `GameName` и не примет игроков.',
    },
    {
      type: 'paragraph',
      text: 'Хотите подобрать тариф под размер карты, лимит орды и моды? Откройте [калькулятор RAM, CPU и диска 7 Days to Die](/ru/7-days-to-die/ram-calculator/).',
    },
    {
      type: 'paragraph',
      text: 'Настройте мир, зомби и лут под своё железо и соберите подходящий скрипт запуска в двух инструментах SrvCraft:',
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
