import type { GuideContent } from '../guides';

const pathsCode = String.raw`Linux:   ~/Zomboid/Server/servertest.ini
Windows: %UserProfile%\Zomboid\Server\servertest.ini`;

const ufwCode = [
  '# ufw uses colon ranges: 16261:16262/udp covers UDP 16261-16262',
  "sudo ufw allow 16261:16262/udp comment 'Project Zomboid game ports'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const coreIniCode = [
  'PublicName=SrvCraft Zomboid',
  'PublicDescription=Dedicated Survival Server',
  'Public=true',
  'Open=true',
  'Password=',
  'MaxPlayers=16',
  'DefaultPort=16261',
  'UDPPort=16262',
  'PauseEmpty=true',
  'GlobalChat=true',
  '',
  'PVP=true',
  'SafetySystem=true',
  'ShowSafety=true',
  'SafetyToggleTimer=2',
  'SafetyCooldownTimer=3',
  'NoFire=false',
  '',
  'PlayerSafehouse=true',
  'AdminSafehouse=false',
  'SafehouseAllowTrepass=false',
  'SafehouseAllowFire=false',
  'SafehouseAllowLoot=false',
  'SafehouseAllowRespawn=true',
  'SafehouseDaySurvivedToClaim=0',
  'SafeHouseRemovalTime=144',
  'Faction=true',
].join('\n');

const workshopExampleCode = [
  'WorkshopItems=1111111111;2222222222;3333333333',
  'Mods=ModFolderA;ModFolderB;ModFolderC',
  'Map=CustomMapFolder;Muldraugh, KY',
].join('\n');

const mapOrderCode = 'Map=CustomMapA;CustomMapB;Muldraugh, KY';

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Project Zomboid Build 42 dedicated servers (Build 42.23 stable since 14 December 2026; the public `legacy41` branch was removed on that date) are configured almost entirely through one INI file, and modded servers live or die by two lists inside it: `WorkshopItems` and `Mods`. This guide covers both OS paths, the UDP ports, safe PvP and safehouse defaults, whitelist controls and the exact rules that keep Steam Workshop mods loading in the right order.',
    },
    {
      type: 'heading',
      id: 'ini-paths',
      text: 'Where servertest.ini lives',
    },
    {
      type: 'paragraph',
      text: 'A Project Zomboid dedicated server reads its settings from `servertest.ini` (plus optional `servertest_SandboxVars.lua` and `servertest_spawnregions.lua`) inside the `Zomboid/Server` directory. On Linux the default path is `~/Zomboid/Server/servertest.ini` for the user that launches the server; on Windows it is `%UserProfile%\\Zomboid\\Server\\servertest.ini`, usually `C:\\Users\\<name>\\Zomboid\\Server\\servertest.ini`.',
    },
    {
      type: 'code',
      filename: 'server paths',
      lang: 'text',
      code: pathsCode,
    },
    {
      type: 'paragraph',
      text: 'If you installed the server with SteamCMD into `/opt/pz-server` or `C:\\pz-server`, the `Zomboid` folder is created in the home directory of the user that runs `start-server.sh` or `StartServer64.bat`. Linux paths are case-sensitive: the folder is `Server` with an uppercase `S`, and the file name is `servertest.ini` in lowercase.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Stop the server before editing',
      text: 'Project Zomboid can write server state back to `servertest.ini` during shutdown. Edit the file while the server is stopped, then start it again — otherwise your changes may be overwritten or only partially applied.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: 'Open UDP 16261–16262',
    },
    {
      type: 'paragraph',
      text: 'The server uses `DefaultPort=16261` for the main game port and `UDPPort=16262` for the second UDP port used by the network layer. The server binds both, so allow both over UDP. RCON uses TCP 27015 only if you enable RCON; keep that port closed or restricted to your admin IP.',
    },
    {
      type: 'code',
      filename: 'ufw-zomboid.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'If you change `DefaultPort`, keep `UDPPort` one above it and open that exact range. On Windows, add an inbound rule for UDP 16261–16262 in Windows Defender Firewall with Advanced Security, and open the same range in your hosting provider’s firewall.',
    },
    {
      type: 'heading',
      id: 'core-baseline',
      text: 'servertest.ini baseline: players, PvP and safehouses',
    },
    {
      type: 'paragraph',
      text: 'Settle these values before inviting players. `PVP=true` enables player damage, `SafetySystem=true` keeps the short safety window that prevents accidental kills right after toggling PvP, and `SafehouseAllowTrepass=false` stops strangers from walking into claimed safehouses.',
    },
    {
      type: 'code',
      filename: 'servertest.ini',
      lang: 'ini',
      code: coreIniCode,
    },
    {
      type: 'list',
      items: [
        '`PVP=true` with `SafetySystem=true` turns on PvP while giving players a short safety timer; `SafetyToggleTimer` and `SafetyCooldownTimer` are measured in seconds.',
        '`PlayerSafehouse=true` lets players claim a safehouse after `SafehouseDaySurvivedToClaim` days (`0` means immediately). Keep `SafehouseAllowLoot=false` and `SafehouseAllowTrepass=false` for locked safehouses.',
        '`SafeHouseRemovalTime=144` removes a safehouse after 144 real-world hours (six days) without an owner logging in — not in-game hours. Lower it on public servers if you want abandoned bases freed sooner.',
        '`Open=false` is the Build 42 whitelist mode: players cannot create their own accounts, and an admin must add each one with `/adduser "name" "password"` or the admin panel. `DropOffWhiteListAfterDeath=true` removes the account from the whitelist after death, and `/removeuserfromwhitelist "name"` revokes access manually. `Password=` sets a join password and is separate from the whitelist; leave it empty only for an open public server. Legacy `AutoCreateUserInWhiteList` was removed in Build 42 and should not be used.',
        '`MaxPlayers` is a hard cap — do not raise it beyond what your CPU and RAM can simulate; zombie count scales with player activity and loaded cells.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Keep sandbox settings next to the INI',
      text: 'Copy the default `servertest.ini` to `servertest.ini.bak` before your first edit, and back up `servertest_SandboxVars.lua` together with it. Sandbox loot, zombie and XP settings live in the Lua file and are easy to lose during a server migration.',
    },
    {
      type: 'heading',
      id: 'workshop-items-vs-mods',
      text: 'WorkshopItems vs Mods: two different lists',
    },
    {
      type: 'paragraph',
      text: 'This is the most common mistake on modded Project Zomboid servers: `WorkshopItems=` and `Mods=` are not interchangeable. `WorkshopItems` is a semicolon-separated list of numeric Steam Workshop item IDs — the number in the Workshop URL (`?id=...`) — and tells the server what to download from Steam. `Mods` is a semicolon-separated list of internal Mod IDs (the folder name inside the mod’s `mods/` directory or the `id=` in `mod.info`), and it controls load order. Both lists must have the same number of entries in the same order, with no spaces around semicolons.',
    },
    {
      type: 'paragraph',
      text: 'Illustrative example — replace the IDs and folder names with the ones from your own Workshop items:',
    },
    {
      type: 'code',
      filename: 'servertest.ini (example)',
      lang: 'ini',
      code: workshopExampleCode,
    },
    {
      type: 'list',
      items: [
        '`WorkshopItems` and `Mods` are ordered lists separated by `;` — no spaces before or after entries, no commas and no trailing `;`.',
        'Each entry in `Mods` must match the Mod ID / folder name for the corresponding Workshop item. Open the server’s `steamapps/workshop/content/108600/<workshopId>/mods/` folder to see the real folder names.',
        'Load order matters: libraries and map mods first, overhauls and patches after them, small tweaks last. Keep both lists in the same order.',
        'Map mods also need their map folder added to `Map=`, and the vanilla map `Muldraugh, KY` must stay last.',
        'After adding or updating mods, restart the server and check the console for missing Mod IDs or Workshop download errors. One typo can stop the server from starting.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'server-ini',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'No spaces around semicolons',
      text: 'The server parses `WorkshopItems`, `Mods` and `Map` literally. A stray space such as `Mods=ModA; ModB` becomes part of the folder name and the mod fails to load. Keep lists tight: `Mods=ModA;ModB`.',
    },
    {
      type: 'heading',
      id: 'map-order',
      text: 'Keep Muldraugh, KY last in Map=',
    },
    {
      type: 'paragraph',
      text: '`Map=` is a semicolon-separated list of map folders. Custom map mods must be listed before the vanilla map `Muldraugh, KY`. If `Muldraugh, KY` comes first, vanilla cells take priority and custom map cells can be overwritten or fail to load. Always end the list with `Muldraugh, KY`, with no trailing semicolon.',
    },
    {
      type: 'code',
      filename: 'servertest.ini',
      lang: 'ini',
      code: mapOrderCode,
    },
    {
      type: 'paragraph',
      text: 'The folder names in `Map=` are the map folder names shipped by each map mod, not the numeric Workshop IDs. Check the mod’s `media/maps/` directory if you are unsure — the folder inside `media/maps/` is what goes into `Map=`.',
    },
    {
      type: 'heading',
      id: 'verify-mods',
      text: 'Verify mods and Workshop downloads',
    },
    {
      type: 'paragraph',
      text: 'When the server boots, the console lists the Workshop items and mods it loaded. If a mod does not appear in game, check these in order:',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'The numeric ID is in `WorkshopItems=` and matches the Workshop page URL (`?id=...`).',
        'The internal Mod ID is in `Mods=` and matches the folder inside the mod’s `mods/` directory or the `id=` in `mod.info`.',
        'Both lists have the same order, no spaces and no trailing separators.',
        'Map mods are in `Map=` before `Muldraugh, KY`.',
        'The server has write access to `~/Zomboid/` and enough disk space for Workshop downloads; restart after changing `servertest.ini`.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Test major map changes on a fresh save',
      text: 'Adding or removing map mods on an existing save can corrupt chunks or leave invisible terrain. Test map changes on a new save first, and back up `~/Zomboid/Saves/Multiplayer/<serverName>` before touching `Map=`.',
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер Project Zomboid Build 42 (Build 42.23 стабильна с 14 декабря 2026 года; публичную ветку `legacy41` тогда же удалили) настраивается почти полностью через один INI-файл, а серверы с модами держатся или рушатся из-за двух списков внутри него: `WorkshopItems` и `Mods`. Этот гайд разбирает пути для обеих ОС, UDP-порты, безопасные значения PvP и убежищ, вайтлист, а также точные правила, благодаря которым моды Steam Workshop загружаются в правильном порядке.',
    },
    {
      type: 'heading',
      id: 'ini-paths',
      text: 'Где находится servertest.ini',
    },
    {
      type: 'paragraph',
      text: 'Выделенный сервер Project Zomboid читает настройки из `servertest.ini` (плюс опциональные `servertest_SandboxVars.lua` и `servertest_spawnregions.lua`) в каталоге `Zomboid/Server`. На Linux путь по умолчанию — `~/Zomboid/Server/servertest.ini` для пользователя, запускающего сервер; на Windows — `%UserProfile%\\Zomboid\\Server\\servertest.ini`, обычно `C:\\Users\\<name>\\Zomboid\\Server\\servertest.ini`.',
    },
    {
      type: 'code',
      filename: 'server paths',
      lang: 'text',
      code: pathsCode,
    },
    {
      type: 'paragraph',
      text: 'Если вы установили сервер через SteamCMD в `/opt/pz-server` или `C:\\pz-server`, папка `Zomboid` создаётся в домашнем каталоге пользователя, который запускает `start-server.sh` или `StartServer64.bat`. Пути в Linux чувствительны к регистру: папка называется `Server` с заглавной `S`, а имя файла — `servertest.ini` в нижнем регистре.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Остановите сервер перед редактированием',
      text: 'Project Zomboid может записать состояние сервера обратно в `servertest.ini` при остановке. Редактируйте файл, пока сервер остановлен, и только потом запускайте его — иначе изменения могут перезаписаться или примениться частично.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: 'Открываем UDP 16261–16262',
    },
    {
      type: 'paragraph',
      text: 'Сервер использует `DefaultPort=16261` как основной игровой порт и `UDPPort=16262` как второй UDP-порт сетевого слоя. Сервер слушает оба, поэтому разрешите оба по UDP. RCON использует TCP 27015 только при включении RCON; держите этот порт закрытым или ограничьте его своим админским IP.',
    },
    {
      type: 'code',
      filename: 'ufw-zomboid.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Если меняете `DefaultPort`, оставляйте `UDPPort` на единицу больше и открывайте именно этот диапазон. В Windows добавьте входящее правило для UDP 16261–16262 в брандмауэре Windows Defender и откройте тот же диапазон в файрволе хостинг-провайдера.',
    },
    {
      type: 'heading',
      id: 'core-baseline',
      text: 'База servertest.ini: игроки, PvP и убежища',
    },
    {
      type: 'paragraph',
      text: 'Определите эти значения до приглашения игроков. `PVP=true` включает урон между игроками, `SafetySystem=true` сохраняет короткое окно безопасности, предотвращающее случайные убийства сразу после переключения PvP, а `SafehouseAllowTrepass=false` не пускает посторонних в занятые убежища.',
    },
    {
      type: 'code',
      filename: 'servertest.ini',
      lang: 'ini',
      code: coreIniCode,
    },
    {
      type: 'list',
      items: [
        '`PVP=true` вместе с `SafetySystem=true` включает PvP и даёт игрокам короткий таймер безопасности; `SafetyToggleTimer` и `SafetyCooldownTimer` задаются в секундах.',
        '`PlayerSafehouse=true` позволяет игрокам занять убежище после `SafehouseDaySurvivedToClaim` дней (`0` — сразу). Оставляйте `SafehouseAllowLoot=false` и `SafehouseAllowTrepass=false` для закрытых убежищ.',
        '`SafeHouseRemovalTime=144` удаляет убежище после 144 реальных часов (шести дней) без входа владельца — это не игровые часы. На публичных серверах значение можно уменьшить, чтобы брошенные базы освобождались быстрее.',
        '`Open=false` — это режим вайтлиста в Build 42: игроки не могут сами создать аккаунт, администратор должен добавить каждого через `/adduser "имя" "пароль"` или админ-панель. `DropOffWhiteListAfterDeath=true` удаляет аккаунт из вайтлиста после смерти, а `/removeuserfromwhitelist "имя"` отзывает доступ вручную. `Password=` задаёт пароль на вход и не заменяет вайтлист; оставляйте его пустым только для открытого публичного сервера. Устаревший `AutoCreateUserInWhiteList` удалён в Build 42, и его не следует использовать.',
        '`MaxPlayers` — жёсткий лимит; не поднимайте его выше того, что реально смогут симулировать CPU и RAM: число зомби растёт вместе с активностью игроков и загруженными ячейками.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Храните настройки песочницы рядом с INI',
      text: 'Сделайте копию `servertest.ini` как `servertest.ini.bak` перед первой правкой и сохраняйте `servertest_SandboxVars.lua` вместе с ним. Настройки лута, зомби и опыта живут в Lua-файле и легко теряются при переносе сервера.',
    },
    {
      type: 'heading',
      id: 'workshop-items-vs-mods',
      text: 'WorkshopItems и Mods: два разных списка',
    },
    {
      type: 'paragraph',
      text: 'Это самая частая ошибка на серверах Project Zomboid с модами: `WorkshopItems=` и `Mods=` не взаимозаменяемы. `WorkshopItems` — список числовых ID предметов Steam Workshop через точку с запятой (число из URL мастерской `?id=...`); он говорит серверу, что скачать из Steam. `Mods` — список внутренних Mod ID через точку с запятой (имя папки внутри `mods/` мода или `id=` из `mod.info`); он управляет порядком загрузки. В обоих списках должно быть одинаковое число элементов в одном и том же порядке, без пробелов вокруг точек с запятой.',
    },
    {
      type: 'paragraph',
      text: 'Наглядный пример — замените ID и имена папок на значения из ваших предметов Workshop:',
    },
    {
      type: 'code',
      filename: 'servertest.ini (example)',
      lang: 'ini',
      code: workshopExampleCode,
    },
    {
      type: 'list',
      items: [
        '`WorkshopItems` и `Mods` — упорядоченные списки, разделённые `;`: без пробелов до и после элементов, без запятых и без завершающей `;`.',
        'Каждый элемент `Mods` должен совпадать с Mod ID / именем папки соответствующего предмета Workshop. Откройте папку сервера `steamapps/workshop/content/108600/<workshopId>/mods/`, чтобы увидеть реальные имена папок.',
        'Порядок загрузки важен: сначала библиотеки и карты, затем крупные переработки и патчи, в конце небольшие правки. В обоих списках порядок должен совпадать.',
        'Папки карт-модов также нужно добавить в `Map=`, а ванильная карта `Muldraugh, KY` должна оставаться последней.',
        'После добавления или обновления модов перезапустите сервер и проверьте консоль на отсутствующие Mod ID и ошибки загрузки Workshop. Одна опечатка может не дать серверу запуститься.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'server-ini',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Никаких пробелов вокруг точек с запятой',
      text: 'Сервер читает `WorkshopItems`, `Mods` и `Map` буквально. Лишний пробел вроде `Mods=ModA; ModB` становится частью имени папки, и мод не загружается. Пишите списки плотно: `Mods=ModA;ModB`.',
    },
    {
      type: 'heading',
      id: 'map-order',
      text: 'Muldraugh, KY всегда последней в Map=',
    },
    {
      type: 'paragraph',
      text: '`Map=` — список папок карт через точку с запятой. Карты-моды должны идти перед ванильной картой `Muldraugh, KY`. Если `Muldraugh, KY` стоит первой, ванильные ячейки получают приоритет, а ячейки пользовательских карт могут перезаписаться или не загрузиться. Всегда заканчивайте список на `Muldraugh, KY` без завершающей точки с запятой.',
    },
    {
      type: 'code',
      filename: 'servertest.ini',
      lang: 'ini',
      code: mapOrderCode,
    },
    {
      type: 'paragraph',
      text: 'Имена в `Map=` — это имена папок карт из модов, а не числовые Workshop ID. Если сомневаетесь, загляните в каталог мода `media/maps/`: в `Map=` попадает именно имя папки внутри `media/maps/`.',
    },
    {
      type: 'heading',
      id: 'verify-mods',
      text: 'Проверка модов и загрузок Workshop',
    },
    {
      type: 'paragraph',
      text: 'При запуске сервер выводит в консоль список загруженных предметов Workshop и модов. Если мод не появился в игре, проверьте по порядку:',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Числовой ID указан в `WorkshopItems=` и совпадает с URL страницы Workshop (`?id=...`).',
        'Внутренний Mod ID указан в `Mods=` и совпадает с папкой внутри `mods/` мода или `id=` в `mod.info`.',
        'Оба списка в одном порядке, без пробелов и лишних разделителей.',
        'Карты-моды стоят в `Map=` перед `Muldraugh, KY`.',
        'У сервера есть права на запись в `~/Zomboid/` и достаточно места для загрузок Workshop; после правки `servertest.ini` сервер перезапущен.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Проверяйте крупные карты на новом сохранении',
      text: 'Добавление или удаление карт-модов на существующем сохранении может повредить чанки или оставить невидимый рельеф. Сначала проверьте изменения карты на новом сохранении и сделайте бэкап `~/Zomboid/Saves/Multiplayer/<serverName>` перед правкой `Map=`.',
    },
  ],
};

export default content;
