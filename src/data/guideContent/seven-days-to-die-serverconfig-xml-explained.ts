import type { GuideContent } from '../guides';

const xmlSnippet = [
  '<?xml version="1.0"?>',
  '<ServerSettings>',
  '  <property name="ServerName" value="SrvCraft 7 Days to Die" />',
  '  <property name="ServerPort" value="26900" />',
  '  <property name="GameWorld" value="RWG" />',
  '  <property name="WorldGenSize" value="6144" />',
  '  <property name="BloodMoonFrequency" value="7" />',
  '  <property name="EACEnabled" value="true" />',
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
      text: '7 Days to Die stores every dedicated server rule in `serverconfig.xml`, an XML file placed next to the server executable. It controls the server name and ports, map choice, Blood Moon schedule, zombie speeds, loot abundance and land claim limits. This guide explains the settings that matter most and how to avoid breaking the file.',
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
        '`PREGEN06kA`, `PREGEN08kA`, `PREGEN10kA` — pre-generated maps that skip the initial generation spike on first boot and are useful for predictable performance.',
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
      id: 'bloodmoon',
      text: 'Blood Moon frequency, range and enemy count',
    },
    {
      type: 'list',
      items: [
        '`BloodMoonFrequency` — days between Blood Moon hordes. Default `7`; set `0` to disable horde nights entirely.',
        '`BloodMoonRange` — random variation in days added to the Blood Moon schedule. Default `0` keeps a fixed day; higher values make it less predictable.',
        '`BloodMoonEnemyCount` — maximum zombies spawned per player during a Blood Moon horde. Default `8`; raise it for bigger hordes and more CPU load.',
        '`MaxSpawnedZombies` — global cap on simultaneously spawned zombies. Default `64`; lower it to `32–48` on small hosts.',
        '`DayNightLength` and `DayLightLength` — full cycle in real minutes (default `60`) and daylight hours (default `18`), so nights are short by default.',
      ],
    },
    {
      type: 'heading',
      id: 'zombies',
      text: 'Difficulty and zombie movement speeds',
    },
    {
      type: 'paragraph',
      text: '`GameDifficulty` runs from `0` (Scavenger) to `1` (Adventurer), `2` (Nomad), `3` (Warrior), `4` (Survivalist) and `5` (Insane). Higher difficulty increases enemy toughness and survival pressure. Movement uses the same 0–4 scale in three separate properties: `ZombieMove` for daytime, `ZombieMoveNight` for night and `ZombieBMMove` for Blood Moon hordes.',
    },
    {
      type: 'list',
      items: [
        '`0` — Walk: slow shambling zombies, easiest on players and CPU.',
        '`1` — Jog: default night speed; zombies keep pressure without sprinting.',
        '`2` — Run: fast chasers, much harder to outrun without stamina planning.',
        '`3` — Sprint: default Blood Moon speed; dangerous during hordes and base raids.',
        '`4` — Nightmare: relentless pursuers; use only on prepared, high-pop servers.',
      ],
    },
    {
      type: 'heading',
      id: 'loot-survival',
      text: 'Loot abundance, XP and land claim blocks',
    },
    {
      type: 'list',
      items: [
        '`XPMultiplier` and `LootAbundance` — percentages where `100` is default. `200` doubles XP or loot; `50` halves it.',
        '`LootRespawnDays` — days before looted containers can refill. Default `7`; `0` allows quick replenishment and increases farming.',
        '`DropOnDeath` — `0` nothing, `1` everything (default), `2` toolbelt only, `3` backpack only, `4` delete all.',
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
      text: '7 Days to Die хранит все правила выделенного сервера в `serverconfig.xml` — XML-файле рядом с исполняемым файлом сервера. Он задаёт название и порты, выбор карты, расписание Blood Moon, скорость зомби, обилие лута и лимиты земельных участков. В гайде разобраны главные параметры и типичные ошибки, ломающие файл.',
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
        '`PREGEN06kA`, `PREGEN08kA`, `PREGEN10kA` — заранее сгенерированные карты без пиковой нагрузки генерации при первом запуске, удобны для предсказуемой производительности.',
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
      id: 'bloodmoon',
      text: 'Частота, разброс и число врагов Blood Moon',
    },
    {
      type: 'list',
      items: [
        '`BloodMoonFrequency` — дней между ордами Blood Moon. По умолчанию `7`; значение `0` полностью отключает ночи орд.',
        '`BloodMoonRange` — случайный разброс в днях, добавляемый к расписанию Blood Moon. По умолчанию `0` — фиксированный день; большее значение делает расписание менее предсказуемым.',
        '`BloodMoonEnemyCount` — максимум зомби на игрока во время орды Blood Moon. По умолчанию `8`; повышение даёт большие орды и больше нагрузки на CPU.',
        '`MaxSpawnedZombies` — общий лимит одновременно заспавненных зомби. По умолчанию `64`; на слабых хостах снизьте до `32–48`.',
        '`DayNightLength` и `DayLightLength` — полный цикл в реальных минутах (по умолчанию `60`) и часы светлого времени (по умолчанию `18`), поэтому ночи по умолчанию короткие.',
      ],
    },
    {
      type: 'heading',
      id: 'zombies',
      text: 'Сложность и скорость зомби',
    },
    {
      type: 'paragraph',
      text: '`GameDifficulty` идёт от `0` (Scavenger) к `1` (Adventurer), `2` (Nomad), `3` (Warrior), `4` (Survivalist) и `5` (Insane). Чем выше сложность, тем крепче враги и суровее выживание. Скорость задаётся той же шкалой 0–4 в трёх свойствах: `ZombieMove` днём, `ZombieMoveNight` ночью и `ZombieBMMove` для орд Blood Moon.',
    },
    {
      type: 'list',
      items: [
        '`0` — Walk: медленные шатающиеся зомби, проще всего игрокам и CPU.',
        '`1` — Jog: стандартная ночная скорость; зомби давят, но не бегут.',
        '`2` — Run: быстрые преследователи, от них сложно уйти без запаса выносливости.',
        '`3` — Sprint: стандартная скорость Blood Moon; опасно в ордах и рейдах на базы.',
        '`4` — Nightmare: неотвязные преследователи; только для подготовленных серверов с большим онлайном.',
      ],
    },
    {
      type: 'heading',
      id: 'loot-survival',
      text: 'Обилие лута, опыт и земельные участки',
    },
    {
      type: 'list',
      items: [
        '`XPMultiplier` и `LootAbundance` — проценты, где `100` — стандарт. `200` удваивает опыт или лут, `50` уменьшает вдвое.',
        '`LootRespawnDays` — дней до повторного наполнения обысканных контейнеров. По умолчанию `7`; `0` разрешает быстрое восстановление и упрощает фарм.',
        '`DropOnDeath` — `0` ничего, `1` всё (по умолчанию), `2` только пояс, `3` только рюкзак, `4` удалить всё.',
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
