import type { GuideContent } from '../guides';

const performanceXml = [
  '<property name="GameWorld" value="Pregen08k01" />',
  '<property name="WorldGenSize" value="8192" />',
  '<property name="MaxSpawnedZombies" value="48" />',
  '<property name="SandboxCode" value="AAAJABJACJADJARFBNC" />',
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
  'cp /opt/7dtd/serverfiles/sdtdserver.xml "$BACKUP_DIR/7dtd-${STAMP}-sdtdserver.xml"',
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
      text: '7 Days to Die dedicated servers need RAM for the server process, loaded world chunks, zombie AI and player structures. Load grows sharply with map size (6K, 8K or 10K), player count, Blood Moon hordes and explored territory. In V3.x difficulty, Blood Moon, zombie speeds, loot and XP live in Sandbox Options and the `SandboxCode` property of `serverconfig.xml`. This guide sizes RAM and vCPU with the same formula as the SrvCraft calculator, tunes the busiest settings and sets up offline backups of `Saves`, `GeneratedWorlds` and the config that you can actually restore.',
    },
    {
      type: 'heading',
      id: 'ram-by-map',
      text: 'RAM, CPU and disk by map size and players',
    },
    {
      type: 'paragraph',
      text: 'The SrvCraft calculator starts at 4 GB, adds map cost (6K +2 GB, 8K +4 GB, 10K +6 GB), 0.5 GB per player, horde cost (8 zombies +0, 16 +1, 32 +2, 64 +4 GB), mods (Vanilla +0, Light +2, Overhaul +6 GB), then 1 GB on Linux or 2 GB on Windows and rounds up to standard tiers (6, 8, 12, 16, 24, 32, 48, 64 GB). The table below uses that formula on Linux with an 8-zombie Blood Moon horde and Vanilla mods; add 1 GB on Windows. Shipped pre-generated maps (`Pregen06k01`, `Pregen06k02`, `Pregen08k01`, `Pregen08k02`) reduce the initial CPU spike compared with generating an RWG world on demand; there is no 10K pregen, so use RWG `10240` for a 10K world:',
    },
    {
      type: 'table',
      headers: ['Scenario (Linux, horde 8, vanilla)', 'Recommended RAM', 'vCPU', 'NVMe disk'],
      rows: [
        ['4–8 players, 6K (`6144`)', '12 GB', '2', '~32–34 GB'],
        ['8 players, 8K (`8192`)', '16 GB', '4', '~49 GB'],
        ['16 players, 10K (`10240`), horde 16', '24 GB', '6', '~73 GB'],
        ['32 players, 10K (`10240`), horde 32, light mods', '32 GB', '8', '~91 GB'],
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: '8 players on 8K needs 16 GB, not 8 GB',
      text: '4 GB base + 4 GB for the 8K map + 4 GB for 8 players + 1 GB Linux overhead = 13 GB raw, which rounds up to the 16 GB tier (14 GB on Windows also rounds to 16 GB).',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Map size is not the only memory factor',
      text: 'Large bases, many players online at once, high `MaxSpawnedZombies` in `serverconfig.xml`, a big Blood Moon enemy count in Sandbox Options and mods can push RAM higher than the map tier suggests. Watch memory during a Blood Moon and lower zombie caps before upgrading hardware.',
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'Performance tuning in serverconfig.xml and Sandbox Options',
    },
    {
      type: 'list',
      items: [
        '**Prefer pre-generated maps** for predictable CPU usage. `Pregen08k01` or `Pregen08k02` avoids heavy world generation on first boot; `WorldGenSize` applies only to `RWG`, which is better when you need a fresh random seed.',
        '**Lower `MaxSpawnedZombies`** from `64` to `32–48` on small hosts. This XML property caps all zombies on the server and cuts AI and pathfinding load during busy nights without changing daytime survival much.',
        '**Keep the Blood Moon enemy count realistic in Sandbox Options** — the default `8` per player already spikes CPU on a full server. The removed `BloodMoonEnemyCount`, `BloodMoonFrequency` and `BloodMoonRange` properties now live in the `SandboxCode`; change them in game, copy the new code and paste it into `serverconfig.xml`.',
        '**Tune zombie speed in Sandbox Options** — the old `ZombieMove`, `ZombieMoveNight` and `ZombieBMMove` keys are gone in V3.x. Nightmare-speed Blood Moon hordes add AI load; regenerate the SandboxCode after changing rules, especially if upgrading from V3.0 to V3.1+ where the encoding changed.',
        '**Use NVMe or SSD** for the server and save folders. Never place live `Saves` or `GeneratedWorlds` on a network share: writes during world saves can stall the server.',
        '**Restart off-peak** once a day on long-running servers and watch `output_log.txt` or container logs for memory warnings and errors.',
      ],
    },
    {
      type: 'code',
      filename: 'serverconfig.xml (V3.x excerpt)',
      lang: 'xml',
      code: performanceXml,
    },
    {
      type: 'heading',
      id: 'migration',
      text: 'Migrating V2.6 → V3.x rules before backing up',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Stop the server and back up `Saves/`, `GeneratedWorlds/`, `serverconfig.xml` (or `sdtdserver.xml` in Docker) and your mods folder.',
        'Record the old V2.6 values for difficulty, Blood Moon frequency/range/enemy count, zombie speeds, XP, loot and drop on death.',
        'Recreate those rules in Sandbox Options in game, copy the Sandbox Code and paste it into `SandboxCode` in `serverconfig.xml`.',
        'Start the server with the V3.x files and verify a horde night and a normal save cycle before deleting the old backup.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Old XML keys are silently ignored; saves do not roll back',
      text: 'V3.x ignores the 30 removed properties without an error: difficulty, damage and progression (`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`); day, weather and death (`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`); zombies and AI (`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`); Blood Moon (`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`); loot and air drops (`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`). Existing saves are migrated forward and are not rolled back to V2.6, so keep your pre-upgrade archive until the new server is verified.',
    },
    {
      type: 'heading',
      id: 'save-paths',
      text: 'Where 7 Days to Die saves live',
    },
    {
      type: 'paragraph',
      text: 'On native Linux the server writes to `~/.local/share/7DaysToDie/Saves` and `~/.local/share/7DaysToDie/GeneratedWorlds` (or the folder passed with `-userdatafolder`). On Windows these folders live under `%APPDATA%\\7DaysToDie\\`. With the Docker Compose setup from this site, the host `./7DaysToDie` folder is mounted to `/home/sdtdserver/.local/share/7DaysToDie/`, so it contains both `Saves` and `GeneratedWorlds` on the host. The vinanrra/7dtd-server image reads `./serverfiles/sdtdserver.xml` (mounted as `/home/sdtdserver/serverfiles/sdtdserver.xml`), not `serverconfig.xml`.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Back up both save folders and the config',
      text: '`Saves` holds player and world state, while `GeneratedWorlds` holds generated map data for RWG worlds. Back up both folders together with `serverconfig.xml` (or `sdtdserver.xml` in Docker) and `serverfiles` if you use mods or custom maps so a restore matches the same world and rules, including `SandboxCode`.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Automated offline backup script',
    },
    {
      type: 'paragraph',
      text: 'Stopping the server briefly before archiving guarantees a consistent save. Run the job during low-population hours and keep a few days of archives. Example for a Docker Compose install in `/opt/7dtd` where saves live in `/opt/7dtd/7DaysToDie` and the image config is `/opt/7dtd/serverfiles/sdtdserver.xml`:',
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
      text: 'How to restore Saves, GeneratedWorlds and config',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Stop the server so it cannot write while files are replaced.',
        'Keep the current `Saves`, `GeneratedWorlds` and config aside as a fallback before extracting an archive.',
        'Extract the save archive into the data folder, restore `sdtdserver.xml` or `serverconfig.xml`, then fix ownership with `sudo chown -R 1000:1000 /opt/7dtd/7DaysToDie` when using the container user.',
        'Start the server, check logs for world load errors, join and verify bases, map, `SandboxCode` rules and player progress before reopening to everyone.',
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
      text: 'Tune the V3.x config and sandbox rules for your hardware and generate a matching startup script with the two SrvCraft tools:',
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
      text: 'Выделенному серверу 7 Days to Die нужна RAM для процесса сервера, загруженных чанков мира, ИИ зомби и построек игроков. Нагрузка резко растёт с размером карты (6K, 8K или 10K), числом игроков, ордами Blood Moon и исследованной территорией. В V3.x сложность, Blood Moon, скорость зомби, лут и опыт живут в Sandbox Options и свойстве `SandboxCode` в `serverconfig.xml`. В гайде подобраны RAM и vCPU по той же формуле, что и в калькуляторе SrvCraft, настроены самые тяжёлые параметры и организованы офлайн-бэкапы `Saves`, `GeneratedWorlds` и конфига, которые реально восстановить.',
    },
    {
      type: 'heading',
      id: 'ram-by-map',
      text: 'RAM, CPU и диск по размеру карты и числу игроков',
    },
    {
      type: 'paragraph',
      text: 'Калькулятор SrvCraft начинает с 4 ГБ, добавляет стоимость карты (6K +2 ГБ, 8K +4 ГБ, 10K +6 ГБ), 0,5 ГБ на игрока, стоимость орды (8 зомби +0, 16 +1, 32 +2, 64 +4 ГБ), моды (Vanilla +0, лёгкие +2, оверхол +6 ГБ), затем 1 ГБ для Linux или 2 ГБ для Windows и округляет вверх до стандартных тарифов (6, 8, 12, 16, 24, 32, 48, 64 ГБ). Таблица ниже рассчитана по этой формуле для Linux с ордой из 8 зомби и Vanilla; для Windows добавьте 1 ГБ. Предсгенерированные карты из поставки (`Pregen06k01`, `Pregen06k02`, `Pregen08k01`, `Pregen08k02`) снижают стартовый пик CPU по сравнению с генерацией RWG мира на лету; прегена на 10K нет, поэтому для мира 10K используйте RWG `10240`:',
    },
    {
      type: 'table',
      headers: ['Сценарий (Linux, орда 8, vanilla)', 'Рекомендуемая RAM', 'vCPU', 'NVMe-диск'],
      rows: [
        ['4–8 игроков, 6K (`6144`)', '12 ГБ', '2', '~32–34 ГБ'],
        ['8 игроков, 8K (`8192`)', '16 ГБ', '4', '~49 ГБ'],
        ['16 игроков, 10K (`10240`), орда 16', '24 ГБ', '6', '~73 ГБ'],
        ['32 игрока, 10K (`10240`), орда 32, лёгкие моды', '32 ГБ', '8', '~91 ГБ'],
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: '8 игрокам на 8K нужно 16 ГБ, а не 8 ГБ',
      text: '4 ГБ базы + 4 ГБ за карту 8K + 4 ГБ за 8 игроков + 1 ГБ накладных расходов Linux = 13 ГБ до округления, что даёт тариф 16 ГБ (14 ГБ в Windows тоже округляются до 16 ГБ).',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Размер карты — не единственный фактор памяти',
      text: 'Крупные базы, много игроков одновременно, высокий `MaxSpawnedZombies` в `serverconfig.xml`, большое число врагов Blood Moon в Sandbox Options и моды могут поднять расход RAM выше оценки по карте. Следите за памятью во время Blood Moon и снижайте лимиты зомби до апгрейда железа.',
    },
    {
      type: 'heading',
      id: 'performance',
      text: 'Оптимизация производительности в serverconfig.xml и Sandbox Options',
    },
    {
      type: 'list',
      items: [
        '**Выбирайте предсгенерированные карты** для предсказуемой нагрузки CPU. `Pregen08k01` или `Pregen08k02` избегают тяжёлой генерации при первом запуске; `WorldGenSize` применяется только к `RWG`, который нужен, когда требуется новый случайный сид.',
        '**Снизьте `MaxSpawnedZombies`** с `64` до `32–48` на слабых хостах. Это свойство XML ограничивает всех зомби на сервере и уменьшает нагрузку на ИИ и поиск пути в загруженные ночи почти без влияния на дневное выживание.',
        '**Держите число врагов Blood Moon реалистичным в Sandbox Options** — стандартные `8` на игрока уже дают пик CPU на полном сервере. Удалённые свойства `BloodMoonEnemyCount`, `BloodMoonFrequency` и `BloodMoonRange` теперь задаются через `SandboxCode`: измените их в игре, скопируйте новый код и вставьте в `serverconfig.xml`.',
        '**Настраивайте скорость зомби в Sandbox Options** — старые ключи `ZombieMove`, `ZombieMoveNight` и `ZombieBMMove` в V3.x удалены. Орды на Nightmare добавляют нагрузку на ИИ; после изменения правил перегенерируйте SandboxCode, особенно при обновлении с V3.0 до V3.1+, где изменилась кодировка.',
        '**Используйте NVMe или SSD** для сервера и папок сохранений. Не размещайте живые `Saves` и `GeneratedWorlds` на сетевом диске: запись во время сохранения мира может подвесить сервер.',
        '**Перезапускайте сервер в тихое время** раз в сутки на долгоживущих серверах и проверяйте `output_log.txt` или логи контейнера на предупреждения о памяти и ошибки.',
      ],
    },
    {
      type: 'code',
      filename: 'serverconfig.xml (фрагмент V3.x)',
      lang: 'xml',
      code: performanceXml,
    },
    {
      type: 'heading',
      id: 'migration',
      text: 'Миграция правил V2.6 → V3.x перед бэкапом',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Остановите сервер и сделайте бэкап `Saves/`, `GeneratedWorlds/`, `serverconfig.xml` (или `sdtdserver.xml` в Docker) и папки модов.',
        'Зафиксируйте старые значения V2.6 для сложности, частоты, разброса и числа врагов Blood Moon, скорости зомби, опыта, лута и выпадения при смерти.',
        'Воссоздайте эти правила в Sandbox Options в игре, скопируйте Sandbox Code и вставьте в `SandboxCode` в `serverconfig.xml`.',
        'Запустите сервер с файлами V3.x и проверьте одну ночь орды и обычный цикл сохранения, прежде чем удалять старый бэкап.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Старые ключи XML молча игнорируются, сейвы не откатываются',
      text: 'V3.x игнорирует 30 удалённых свойств без ошибок: сложность, урон и прогресс (`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`); день, погода и смерть (`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`); зомби и ИИ (`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`); Blood Moon (`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`); лут и аирдропы (`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`). Существующие сохранения мигрируют вперёд и не откатываются к V2.6, поэтому держите архив до обновления, пока новый сервер не проверен.',
    },
    {
      type: 'heading',
      id: 'save-paths',
      text: 'Где хранятся сохранения 7 Days to Die',
    },
    {
      type: 'paragraph',
      text: 'В Linux-сервере файлы пишутся в `~/.local/share/7DaysToDie/Saves` и `~/.local/share/7DaysToDie/GeneratedWorlds` (или в папку из `-userdatafolder`). В Windows эти папки находятся в `%APPDATA%\\7DaysToDie\\`. В Docker Compose из этого сайта папка `./7DaysToDie` на хосте монтируется в `/home/sdtdserver/.local/share/7DaysToDie/`, поэтому внутри неё на хосте лежат и `Saves`, и `GeneratedWorlds`. Образ vinanrra/7dtd-server читает `./serverfiles/sdtdserver.xml` (монтируется как `/home/sdtdserver/serverfiles/sdtdserver.xml`), а не `serverconfig.xml`.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Копируйте обе папки сохранений и конфиг',
      text: '`Saves` хранит состояние игроков и мира, а `GeneratedWorlds` — данные сгенерированной карты для RWG миров. Копируйте обе папки вместе с `serverconfig.xml` (или `sdtdserver.xml` в Docker) и `serverfiles`, если используете моды или свои карты, чтобы восстановление совпадало с тем же миром и правилами, включая `SandboxCode`.',
    },
    {
      type: 'heading',
      id: 'automated-backups',
      text: 'Автоматический офлайн-бэкап',
    },
    {
      type: 'paragraph',
      text: 'Кратковременная остановка сервера перед архивированием гарантирует целостное сохранение. Запускайте задачу в часы низкого онлайна и храните архивы за несколько дней. Пример для Docker Compose в `/opt/7dtd`, где сохранения лежат в `/opt/7dtd/7DaysToDie`, а конфиг образа — в `/opt/7dtd/serverfiles/sdtdserver.xml`:',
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
      text: 'Как восстановить Saves, GeneratedWorlds и конфиг',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Остановите сервер, чтобы он не писал файлы во время восстановления.',
        'Сохраните текущие `Saves`, `GeneratedWorlds` и конфиг отдельно как запасной вариант перед распаковкой архива.',
        'Распакуйте архив сохранений в папку данных, восстановите `sdtdserver.xml` или `serverconfig.xml`, затем исправьте владельца командой `sudo chown -R 1000:1000 /opt/7dtd/7DaysToDie`, если используете пользователя контейнера.',
        'Запустите сервер, проверьте логи на ошибки загрузки мира, зайдите и убедитесь в целости баз, карты, правил `SandboxCode` и прогресса игроков, прежде чем открывать сервер всем.',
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
      text: 'Настройте конфиг V3.x и правила Sandbox под своё железо и соберите подходящий скрипт запуска в двух инструментах SrvCraft:',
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
