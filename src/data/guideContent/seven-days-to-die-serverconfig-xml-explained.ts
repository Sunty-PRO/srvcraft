import type { GuideContent } from '../guides';

const xmlSnippet = [
  '<?xml version="1.0"?>',
  '<ServerSettings>',
  '  <property name="ServerName" value="SrvCraft 7 Days to Die" />',
  '  <property name="Region" value="Europe" />',
  '  <property name="Language" value="English" />',
  '  <property name="ServerPort" value="26900" />',
  '  <property name="ServerDisabledNetworkProtocols" value="SteamNetworking" />',
  '  <property name="EACEnabled" value="true" />',
  '  <property name="GameWorld" value="RWG" />',
  '  <property name="WorldGenSize" value="8192" />',
  '  <property name="GameMode" value="GameModeSurvival" />',
  '  <property name="SandboxCode" value="AAAJABJACJADJARFBNC" />',
  '  <property name="MaxSpawnedZombies" value="64" />',
  '</ServerSettings>',
].join('\n');

const escapedSnippet = [
  '<property name="ServerName" value="Tom &amp; Jerry&#39;s &quot;Hardcore&quot;" />',
  '<!-- Use &amp; and &lt; and &gt; and &quot; inside XML attributes -->',
  '<property name="ServerDescription" value="Survive &lt;7&gt; nights &amp; thrive" />',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: '7 Days to Die V3.x (current stable branch around V3.5.0) splits server rules between two places. `serverconfig.xml` keeps server, network, world generation, land claim and admin settings, while gameplay rules — difficulty, day/night cycle, Blood Moon, zombie speeds, XP, loot and drop on death — are configured in the in-game Sandbox Options menu and stored in a single `SandboxCode` property. This guide covers the V3.x XML, how to generate a valid SandboxCode and how to migrate rules from V2.6.',
    },
    {
      type: 'heading',
      id: 'structure',
      text: 'Serverconfig.xml structure and syntax',
    },
    {
      type: 'paragraph',
      text: 'The file starts with `<?xml version="1.0"?>` and a root `<ServerSettings>` element. Every option is a self-closing `<property name="..." value="..." />` line. Values are always inside double quotes, including numbers and booleans. Stop the server, back up the previous file, edit it, then start the server again to apply changes.',
    },
    {
      type: 'code',
      filename: 'serverconfig.xml',
      lang: 'xml',
      code: xmlSnippet,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Escape special characters in XML',
      text: 'A raw `&`, `<`, `>` or `"` inside a value breaks the XML parser and the server may fall back to defaults or refuse to start. Replace them with `&amp;`, `&lt;`, `&gt;` and `&quot;`. The SrvCraft generator escapes them automatically.',
    },
    {
      type: 'code',
      filename: 'escaping.xml',
      lang: 'xml',
      code: escapedSnippet,
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'heading',
      id: 'sandboxcode',
      text: 'SandboxCode and Sandbox Options in V3.x',
    },
    {
      type: 'paragraph',
      text: 'In V3.0 the following 30 properties were removed from `serverconfig.xml` and replaced by Sandbox Options / `SandboxCode`: difficulty, damage and progression (`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`); day, weather and death (`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`); zombies and AI (`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`); Blood Moon (`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`); loot and air drops (`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`). Open Sandbox Options in the game, set the rules you want, then copy the generated code and paste it into `<property name="SandboxCode" value="..." />`. The default `AAAJABJACJADJARFBNC` matches the old Adventurer / `GameDifficulty=1` preset.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'V3.1+ changed the SandboxCode encoding',
      text: 'If you are upgrading from V3.0, regenerate the code in the Sandbox Options menu instead of reusing the old string. The current stable branch is around V3.5.0, so always verify the code on the game version you actually run.',
    },
    {
      type: 'table',
      headers: ['Removed XML properties (30 total)', 'Configure now in Sandbox Options'],
      rows: [
        [
          '`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`',
          'Difficulty, block damage, XP multiplier, biome and quest progression',
        ],
        [
          '`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`',
          '24 day cycle, daylight length, storms, death penalty, drops and jar refund',
        ],
        [
          '`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`',
          'Enemy spawning/difficulty, feral sense, zombie speeds (day/night/feral/Blood Moon) and AI smell',
        ],
        [
          '`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`',
          'Blood Moon frequency, range, warning and enemy count',
        ],
        [
          '`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`',
          'Loot abundance/respawn days and air drop frequency/marker',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: '`MaxSpawnedZombies` is still a valid `serverconfig.xml` property and caps all simultaneously spawned zombies on the server (default `64`). Lower it to `32–48` on small hosts. `PlayerKillingMode` and the `LandClaim*` settings also remain in the XML.',
    },
    {
      type: 'heading',
      id: 'migration',
      text: 'Migrating V2.6 → V3.x rules',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Stop the server and make a full backup: `Saves/`, `GeneratedWorlds/`, `serverconfig.xml` (or `sdtdserver.xml` in the Docker image) and your mods folder.',
        'Write down the old V2.6 values you used for difficulty, day/night length, Blood Moon, zombie speeds, XP, loot and drop on death.',
        'Start the V3.x server (or open a single-player world with the same rules), go to Sandbox Options and recreate those values.',
        'Copy the Sandbox Code from the menu and paste it into `SandboxCode` in `serverconfig.xml`; remove the old removed keys from the file.',
        'Start the server, confirm the world loads and test one Blood Moon or a quick rule change before opening it to players.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Old keys are ignored and saves do not roll back',
      text: 'V3.x silently ignores the removed XML properties, so leaving them in the file gives no error but also no effect. Existing saves are migrated forward and are not rolled back to V2.6 — keep the full backup until you confirm the server works.',
    },
    {
      type: 'heading',
      id: 'worlds',
      text: 'Navezgane vs RWG and 6K / 8K / 10K worlds',
    },
    {
      type: 'paragraph',
      text: '`GameWorld` picks the map. `Navezgane` is the fixed handcrafted map and ignores `WorldGenSeed` and `WorldGenSize`. `RWG` generates a random world from `WorldGenSeed` and `WorldGenSize`. Use a fixed seed to recreate the same layout; leave the seed empty for a random map. `WorldGenSize` is measured in blocks: `6144` (6K), `8192` (8K) or `10240` (10K).',
    },
    {
      type: 'list',
      items: [
        '`Navezgane` — fixed map, lowest generation cost, ideal for a first server or small co-op group.',
        '`RWG` + `WorldGenSize` — random generated world. Larger worlds give more exploration space but need more RAM, CPU and disk.',
        '`Pregen06k01`, `Pregen06k02`, `Pregen08k01`, `Pregen08k02` — shipped pre-generated maps that skip the initial generation spike on first boot and are useful for predictable performance. There is no 10K pregen; use `RWG` with `WorldGenSize` `10240`.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Save name controls the world folder',
      text: '`GameName` is the save folder next to the server files. Changing `GameWorld`, `WorldGenSeed`, `WorldGenSize` or `GameName` can create a fresh world instead of loading your existing progress. Copy the old save before testing big world changes.',
    },
    {
      type: 'heading',
      id: 'server-fields',
      text: 'Server, network and survival fields that stay in XML',
    },
    {
      type: 'list',
      items: [
        '`ServerName`, `ServerDescription`, `ServerPassword`, `ServerPort`, `ServerMaxPlayerCount`, `ServerVisibility` and `EACEnabled` control the server listing, access and anti-cheat.',
        '`Region` accepts `NorthAmericaEast`, `NorthAmericaWest`, `CentralAmerica`, `SouthAmerica`, `Europe`, `Russia`, `Asia`, `MiddleEast`, `Africa` or `Oceania`. `Language` is the English name of the main language (for example `German`, not `Deutsch`). `ServerDisabledNetworkProtocols` takes comma-separated `LiteNetLib` and/or `SteamNetworking` (empty disables none; default `SteamNetworking`).',
        '`GameWorld`, `WorldGenSeed`, `WorldGenSize`, `GameName` and `GameMode` define the world and its save folder. `GameMode` only accepts `GameModeSurvival`.',
        '`PlayerKillingMode` — `0` no killing, `1` kill allies only, `2` kill strangers only, `3` kill everyone (default PvP).',
        '`LandClaimSize` — claim area size in blocks, default `41`. `LandClaimDeadZone` — minimum spacing between claims, default `30`. `LandClaimExpiryTime` — days before inactive claims expire, default `7`.',
      ],
    },
    {
      type: 'heading',
      id: 'admin',
      text: 'Telnet, Web Dashboard and EAC',
    },
    {
      type: 'paragraph',
      text: '`EACEnabled` defaults to `true` and requires Easy Anti-Cheat on clients. Disable it only for a controlled private server or mods that conflict with EAC. For remote administration, `TelnetEnabled` opens TCP `8081` (set a strong `TelnetPassword`), and `WebDashboardEnabled` opens TCP `8080` (`WebDashboardPort`). Both are high-risk interfaces: keep them closed on the public firewall, allow only your admin IP or reach them through an SSH tunnel, and enable the dashboard only when needed. Pair the XML with the startup script generator so ports and crash restarts match your config:',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: '7 Days to Die V3.x (актуальная стабильная ветка — примерно V3.5.0) делит настройки сервера на две части. В `serverconfig.xml` остаются сервер, сеть, генерация мира, земельные участки и администрирование, а игровые правила — сложность, цикл дня и ночи, Blood Moon, скорость зомби, опыт, лут и выпадение при смерти — задаются в меню Sandbox Options в игре и хранятся в одном свойстве `SandboxCode`. В гайде разобраны XML V3.x, генерация корректного SandboxCode и перенос правил с V2.6.',
    },
    {
      type: 'heading',
      id: 'structure',
      text: 'Структура и синтаксис serverconfig.xml',
    },
    {
      type: 'paragraph',
      text: 'Файл начинается с `<?xml version="1.0"?>` и корневого элемента `<ServerSettings>`. Каждый параметр — отдельная самозакрывающаяся строка `<property name="..." value="..." />`. Значения всегда в двойных кавычках, включая числа и булевы значения. Остановите сервер, сохраните резервную копию, отредактируйте файл и запустите сервер заново, чтобы применить изменения.',
    },
    {
      type: 'code',
      filename: 'serverconfig.xml',
      lang: 'xml',
      code: xmlSnippet,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Экранируйте спецсимволы в XML',
      text: 'Сырые `&`, `<`, `>` или `"` внутри значения ломают XML-парсер, и сервер может вернуться к значениям по умолчанию или не запуститься. Заменяйте их на `&amp;`, `&lt;`, `&gt;` и `&quot;`. Генератор SrvCraft экранирует их автоматически.',
    },
    {
      type: 'code',
      filename: 'escaping.xml',
      lang: 'xml',
      code: escapedSnippet,
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'heading',
      id: 'sandboxcode',
      text: 'SandboxCode и Sandbox Options в V3.x',
    },
    {
      type: 'paragraph',
      text: 'В V3.0 из `serverconfig.xml` удалили 30 свойств и заменили их Sandbox Options / `SandboxCode`: сложность, урон и прогресс (`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`); день, погода и смерть (`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`); зомби и ИИ (`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`); Blood Moon (`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`); лут и аирдропы (`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`). Откройте Sandbox Options в игре, задайте нужные правила, скопируйте сгенерированный код и вставьте его в `<property name="SandboxCode" value="..." />`. Значение по умолчанию `AAAJABJACJADJARFBNC` соответствует старому пресету Adventurer / `GameDifficulty=1`.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'В V3.1+ изменилась кодировка SandboxCode',
      text: 'Если вы обновляетесь с V3.0, перегенерируйте код в меню Sandbox Options, а не используйте старую строку. Актуальная стабильная ветка — примерно V3.5.0, поэтому всегда проверяйте код на той версии игры, которая у вас запущена.',
    },
    {
      type: 'table',
      headers: ['Удалённые свойства XML (всего 30)', 'Где настроить в Sandbox Options'],
      rows: [
        [
          '`GameDifficulty`, `BlockDamagePlayer`, `BlockDamageAI`, `BlockDamageAIBM`, `XPMultiplier`, `BiomeProgression`, `QuestProgressionDailyLimit`',
          'Сложность, урон по блокам, множитель опыта, прогрессия биомов и квестов',
        ],
        [
          '`DayNightLength`, `DayLightLength`, `StormFreq`, `DeathPenalty`, `DropOnDeath`, `DropOnQuit`, `JarRefund`',
          'Цикл дня и ночи, светлое время, штормы, штраф смерти, выпадение вещей и возврат банок',
        ],
        [
          '`EnemySpawnMode`, `EnemyDifficulty`, `ZombieFeralSense`, `ZombieMove`, `ZombieMoveNight`, `ZombieFeralMove`, `ZombieBMMove`, `AISmellMode`',
          'Спавн и сложность врагов, чутьё, скорость зомби (день/ночь/Feral/Blood Moon) и нюх ИИ',
        ],
        [
          '`BloodMoonFrequency`, `BloodMoonRange`, `BloodMoonWarning`, `BloodMoonEnemyCount`',
          'Частота, разброс, предупреждение и число врагов Blood Moon',
        ],
        [
          '`LootAbundance`, `LootRespawnDays`, `AirDropFrequency`, `AirDropMarker`',
          'Обилие лута, респавн лута и частота/маркер аирдропов',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: '`MaxSpawnedZombies` по-прежнему валидное свойство `serverconfig.xml` и ограничивает всех одновременно заспавненных зомби на сервере (по умолчанию `64`). На слабых хостах снизьте его до `32–48`. `PlayerKillingMode` и настройки `LandClaim*` тоже остаются в XML.',
    },
    {
      type: 'heading',
      id: 'migration',
      text: 'Миграция правил V2.6 → V3.x',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Остановите сервер и сделайте полный бэкап: `Saves/`, `GeneratedWorlds/`, `serverconfig.xml` (или `sdtdserver.xml` в Docker-образе) и папку модов.',
        'Зафиксируйте старые значения V2.6 для сложности, длины дня и ночи, Blood Moon, скорости зомби, опыта, лута и выпадения при смерти.',
        'Запустите сервер V3.x (или одиночный мир с теми же правилами), откройте Sandbox Options и воссоздайте эти значения.',
        'Скопируйте Sandbox Code из меню и вставьте в `SandboxCode` в `serverconfig.xml`; удалите старые удалённые ключи из файла.',
        'Запустите сервер, убедитесь, что мир загрузился, проверьте одну Blood Moon или быстрое изменение правила и только потом открывайте сервер игрокам.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Старые ключи игнорируются, а сейвы не откатываются',
      text: 'V3.x молча игнорирует удалённые свойства XML: ошибки не будет, но и эффекта тоже. Существующие сохранения мигрируют вперёд и не откатываются к V2.6 — держите полный бэкап, пока не убедитесь, что сервер работает.',
    },
    {
      type: 'heading',
      id: 'worlds',
      text: 'Navezgane или RWG и миры 6K / 8K / 10K',
    },
    {
      type: 'paragraph',
      text: '`GameWorld` выбирает карту. `Navezgane` — фиксированная созданная вручную карта, она игнорирует `WorldGenSeed` и `WorldGenSize`. `RWG` генерирует случайный мир по `WorldGenSeed` и `WorldGenSize`. Укажите фиксированный сид, чтобы воссоздать тот же рельеф, или оставьте сид пустым для случайного мира. `WorldGenSize` задаётся в блоках: `6144` (6K), `8192` (8K) или `10240` (10K).',
    },
    {
      type: 'list',
      items: [
        '`Navezgane` — фиксированная карта с минимальной нагрузкой на генерацию, подходит для первого сервера или маленького кооператива.',
        '`RWG` + `WorldGenSize` — случайно генерируемый мир. Большие карты дают простор для исследования, но требуют больше RAM, CPU и диска.',
        '`Pregen06k01`, `Pregen06k02`, `Pregen08k01`, `Pregen08k02` — предсгенерированные карты из поставки без пиковой нагрузки генерации при первом запуске, удобны для предсказуемой производительности. Прегена на 10K нет; используйте `RWG` с `WorldGenSize` `10240`.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Имя сохранения определяет папку мира',
      text: '`GameName` — папка сохранения рядом с файлами сервера. Смена `GameWorld`, `WorldGenSeed`, `WorldGenSize` или `GameName` может создать новый мир вместо загрузки текущего прогресса. Копируйте старое сохранение перед экспериментами с параметрами мира.',
    },
    {
      type: 'heading',
      id: 'server-fields',
      text: 'Серверные, сетевые и survival-поля, которые остаются в XML',
    },
    {
      type: 'list',
      items: [
        '`ServerName`, `ServerDescription`, `ServerPassword`, `ServerPort`, `ServerMaxPlayerCount`, `ServerVisibility` и `EACEnabled` отвечают за список серверов, доступ и античит.',
        '`Region` принимает `NorthAmericaEast`, `NorthAmericaWest`, `CentralAmerica`, `SouthAmerica`, `Europe`, `Russia`, `Asia`, `MiddleEast`, `Africa` или `Oceania`. `Language` — английское название основного языка (например, `German`, а не `Deutsch`). `ServerDisabledNetworkProtocols` задаётся списком через запятую из `LiteNetLib` и/или `SteamNetworking` (пусто — ничего не отключать; по умолчанию `SteamNetworking`).',
        '`GameWorld`, `WorldGenSeed`, `WorldGenSize`, `GameName` и `GameMode` задают мир и папку сохранения. `GameMode` принимает только `GameModeSurvival`.',
        '`PlayerKillingMode` — `0` запрет убийств, `1` только союзники, `2` только чужие, `3` все (стандартный PvP).',
        '`LandClaimSize` — размер участка в блоках, по умолчанию `41`. `LandClaimDeadZone` — минимальный зазор между участками, по умолчанию `30`. `LandClaimExpiryTime` — дней до истечения неактивного участка, по умолчанию `7`.',
      ],
    },
    {
      type: 'heading',
      id: 'admin',
      text: 'Telnet, веб-панель и EAC',
    },
    {
      type: 'paragraph',
      text: '`EACEnabled` по умолчанию `true` и требует Easy Anti-Cheat у клиентов. Отключайте его только для контролируемого приватного сервера или модов, конфликтующих с EAC. Для удалённого администрирования `TelnetEnabled` открывает TCP `8081` (задайте сложный `TelnetPassword`), а `WebDashboardEnabled` открывает TCP `8080` (`WebDashboardPort`). Оба интерфейса рискованны: держите их закрытыми в публичном файрволе, разрешайте только IP администратора или подключайтесь через SSH-туннель, а панель включайте по необходимости. Свяжите XML с генератором скрипта запуска, чтобы порты и перезапуск при сбое совпадали с конфигом:',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
  ],
};

export default content;
