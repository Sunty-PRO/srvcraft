import type { GuideContent } from '../guides';

const onlineModeCode = [
  'online-mode=true',
  'white-list=true',
  'enforce-secure-profile=true',
].join('\n');

const whitelistJsonCode = [
  '[',
  '  {',
  '    "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5",',
  '    "name": "Notch"',
  '  }',
  ']',
].join('\n');

const opsJsonCode = [
  '[',
  '  {',
  '    "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5",',
  '    "name": "Notch",',
  '    "level": 4,',
  '    "bypassesPlayerLimit": false',
  '  }',
  ']',
].join('\n');

const whitelistCommandsCode = [
  '/whitelist on',
  '/whitelist add Steve',
  '/whitelist remove Steve',
  '/whitelist list',
  '/whitelist reload',
  '/op Steve',
  '/deop Steve',
].join('\n');

const motdPropertiesCode = [
  'motd=\\u00A77\\u00A7lSrvCraft SMP\\n\\u00A7fJava 1.21 \\u00A78| \\u00A7bplay.srvcraft.pro',
].join('\n');

const motdMiniMessageCode = [
  '# MiniMOTD / proxy MOTD config using MiniMessage',
  '<gradient:#10B981:#38BDF8><bold>SrvCraft SMP</bold></gradient>',
  '<gray>Java 1.21 <dark_gray>|</dark_gray> <aqua>play.srvcraft.pro</aqua></gray>',
].join('\n');

const gradientCode = [
  '# LuckPerms / TAB / EssentialsX — per-character HEX codes',
  '&#10B981&lS&#24BBBD&lM&#38BDF8&lP',
  '',
  '# MiniMessage — gradient tag (plugins/proxies with Adventure support)',
  '<gradient:#10B981:#38BDF8><bold>SMP</bold></gradient>',
  '',
  '# Spigot / BungeeCord legacy hex sequence',
  '&x&1&0&B&9&8&1&lS&x&2&4&B&B&B&D&lM&x&3&8&B&D&F&8&lP',
].join('\n');

const tellrawLegacyCode = [
  '/tellraw @a [{"text":"Join our Discord: ","color":"gray"},{"text":"discord.gg/srvcraft","color":"#7289DA","bold":true,"underlined":true,"clickEvent":{"action":"open_url","value":"https://discord.gg/srvcraft"},"hoverEvent":{"action":"show_text","contents":"Click to open the SrvCraft Discord"}}]',
].join('\n');

const tellrawModernCode = [
  '/tellraw @a [{"text":"Join our Discord: ","color":"gray"},{"text":"discord.gg/srvcraft","color":"#7289DA","bold":true,"underlined":true,"click_event":{"action":"open_url","url":"https://discord.gg/srvcraft"},"hover_event":{"action":"show_text","value":"Click to open the SrvCraft Discord"}}]',
].join('\n');

const titleCode = [
  '# 1.16 – 1.21.4: JSON text components',
  '/title @a times 10 70 20',
  '/title @a title {"text":"Welcome to SrvCraft","color":"gold","bold":true}',
  '/title @a subtitle {"text":"Survival SMP • play.srvcraft.pro","color":"aqua"}',
  '',
  '# 1.21.5+: SNBT text components (still valid as quoted JSON subset)',
  '/title @a title {text:"Welcome to SrvCraft",color:"gold",bold:true}',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Once players can join, the next layer of server administration is identity and presentation: who is allowed in, how the server looks in the multiplayer list and how staff messages appear in chat. This guide covers the UUID traps around `online-mode`, applying `whitelist.json` and `ops.json`, formatting two-line MOTDs, adding HEX gradients to plugin prefixes and sending clickable Discord announcements with `/tellraw` and `/title`.',
    },
    {
      type: 'heading',
      id: 'online-mode-uuids',
      text: '1. online-mode=true vs false: UUID pitfalls',
    },
    {
      type: 'paragraph',
      text: 'With `online-mode=true` (the default), every player is authenticated by Mojang/Microsoft and identified by their real account UUID. With `online-mode=false`, the server trusts any username sent by the client and calculates an offline UUID from that name. Those two UUIDs are completely different, even for the same player name, and almost every player-data file is keyed by UUID: `whitelist.json`, `ops.json`, `usercache.json`, playerdata inventories, advancements and plugin permissions or balances.',
    },
    {
      type: 'code',
      filename: 'server.properties',
      lang: 'properties',
      code: onlineModeCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Never toggle online-mode on a live world',
      text: 'Switching `online-mode` changes every player UUID. Players will appear as new accounts, lose inventories and permissions, and the whitelist or ops entries you created earlier will stop matching. If you must switch, plan a wipe or migrate UUID-based data and regenerate `whitelist.json` and `ops.json` with the correct UUID source.',
    },
    {
      type: 'list',
      items: [
        'Public servers: keep `online-mode=true`. It prevents username spoofing and gives every player a stable UUID across servers.',
        'Offline/cracked servers behind a proxy: terminate authentication on the proxy, keep the backend servers isolated from the internet and generate whitelist/ops entries with offline UUIDs.',
        'Plugins and permissions: LuckPerms, EssentialsX and most economy plugins store data by UUID. Check whether your server mode is online or offline before importing old data.',
        'When in doubt, generate two separate test entries in the Whitelist & Ops Generator — one in online mode and one in offline mode — and compare the UUID column.',
      ],
    },
    {
      type: 'heading',
      id: 'whitelist-ops',
      text: '2. Applying whitelist.json and ops.json',
    },
    {
      type: 'paragraph',
      text: 'Both files live in the server root next to `server.properties` and are JSON arrays. `whitelist.json` only needs `uuid` and `name`. `ops.json` adds `level` (1–4) and `bypassesPlayerLimit`. The safest workflow is to let the server write these files through commands, or generate them with the tool, stop the server, replace the files and start it again.',
    },
    {
      type: 'code',
      filename: 'whitelist.json',
      lang: 'json',
      code: whitelistJsonCode,
    },
    {
      type: 'code',
      filename: 'ops.json',
      lang: 'json',
      code: opsJsonCode,
    },
    {
      type: 'code',
      filename: 'server console / in-game',
      lang: 'bash',
      code: whitelistCommandsCode,
    },
    {
      type: 'list',
      items: [
        '`/whitelist on` enables enforcement while `white-list=true` in `server.properties` keeps it enabled across restarts.',
        '`/whitelist add <player>` looks up the correct UUID for the current online-mode and writes `whitelist.json` automatically.',
        '`/whitelist reload` re-reads `whitelist.json` from disk without restarting the server. Console commands are typed without the leading slash.',
        'Manually edited `ops.json` is not reloaded by `/whitelist reload`; use `/op` and `/deop` or restart the server after replacing the file.',
        'Op levels: 1 can bypass spawn protection, 2 can use most cheat commands, 3 can kick/ban and 4 is full administrator. Give level 4 only to people who need it.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'whitelist-generator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Match UUID mode to online-mode',
      text: 'A whitelist entry with an online UUID will be ignored on an offline server, and an offline UUID will be ignored on an online server. Also stop the server before overwriting `ops.json`; replacing files while the server is running can be overwritten on shutdown.',
    },
    {
      type: 'heading',
      id: 'motd',
      text: '3. Two-line MOTD: \\u00A7 in server.properties vs MiniMessage',
    },
    {
      type: 'paragraph',
      text: '`server.properties` is a Java properties file, so the MOTD is written as a single line with literal escape sequences: `\\n` inserts the second line and `\\u00A7` is the section-sign color code prefix. A leading `&` code does not work in vanilla `server.properties`. Legacy color and format codes (`0`–`f`, `l`, `o`, `n`, `m`, `r`) are supported, and Hex RGB is possible through the long `§x§R§R§G§G§B§B`/`\\u00A7x...` form in the generator.',
    },
    {
      type: 'code',
      filename: 'server.properties',
      lang: 'properties',
      code: motdPropertiesCode,
    },
    {
      type: 'paragraph',
      text: 'Plugins and proxies such as MiniMOTD, Velocity or Paper-based MOTD plugins usually accept MiniMessage instead, which is much easier for gradients and nested styles. Keep the vanilla `server.properties` MOTD as a plain fallback and let the plugin own the fancy two-line layout.',
    },
    {
      type: 'code',
      filename: 'MiniMessage MOTD example',
      lang: 'text',
      code: motdMiniMessageCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'motd-generator',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Centering and width',
      text: 'The server list renders the MOTD in a fixed-width font area. Keep lines short, avoid trailing spaces and test both lines in the multiplayer server list after a restart or `/whitelist reload` is not enough for MOTD — `server.properties` changes require a server restart.',
    },
    {
      type: 'heading',
      id: 'hex-gradients',
      text: '4. HEX gradients for LuckPerms, TAB and EssentialsX',
    },
    {
      type: 'paragraph',
      text: 'Different plugins expose the same Minecraft colors through different syntaxes. Legacy `&` codes still work everywhere, per-character `&#RRGGBB` is widely supported by EssentialsX, TAB and LuckPerms-style formatters, Spigot/BungeeCord accepts the `&x&R&R&G&G&B&B` sequence, and MiniMessage uses `<gradient:#hex1:#hex2>text</gradient>` wherever Adventure is supported.',
    },
    {
      type: 'code',
      filename: 'hex-gradients.txt',
      lang: 'text',
      code: gradientCode,
    },
    {
      type: 'list',
      items: [
        'LuckPerms: paste the formatted string into a prefix or suffix value (or set it with `/lp` metadata commands). Keep prefixes short; long per-character gradients add noise to chat.',
        'TAB: use the gradient in `tablist-name`, `header`/`footer` or `%player%` display lines according to the TAB version — TAB supports MiniMessage in modern builds and legacy/HEX codes in older configs.',
        'EssentialsX: paste the same string into `chat.format` or a nick format in `plugins/Essentials/config.yml`; EssentialsX supports legacy `&` and HEX `&#RRGGBB` codes.',
        'A gradient is just a sequence of per-character colors. If a plugin renders the raw codes, check whether it expects `&#RRGGBB`, `&x&...` or MiniMessage tags.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'color-codes',
    },
    {
      type: 'heading',
      id: 'tellraw-title',
      text: '5. Clickable Discord announcements with /tellraw and /title',
    },
    {
      type: 'paragraph',
      text: '`/tellraw` sends a chat message built from text components. On Java 1.16–1.21.4 those components are JSON objects with camelCase `clickEvent`/`hoverEvent`, where the click target lives in `value` and the hover text in `contents`. Use `open_url` for Discord links, `run_command` for server actions and `show_text` for hover hints.',
    },
    {
      type: 'code',
      filename: 'tellraw-1.16-1.21.4.txt',
      lang: 'json',
      code: tellrawLegacyCode,
    },
    {
      type: 'paragraph',
      text: 'Starting with Minecraft Java 1.21.5, text components in commands use SNBT syntax: event fields become snake_case `click_event` and `hover_event`, and payload fields become action-specific (`url`, `command`, or `value`). A quoted JSON object is still accepted as a valid SNBT subset, but update the key names or the click and hover events silently do nothing.',
    },
    {
      type: 'code',
      filename: 'tellraw-1.21.5+.txt',
      lang: 'text',
      code: tellrawModernCode,
    },
    {
      type: 'paragraph',
      text: 'Use `/title` for bigger moments such as a restart warning or first-join welcome. Set timing with `times <fadeIn> <stay> <fadeOut>` in ticks (20 ticks = 1 second), then send `title`, `subtitle` or `actionbar`. The same JSON vs SNBT rules apply on 1.21.5+.',
    },
    {
      type: 'code',
      filename: 'title-announcements.txt',
      lang: 'text',
      code: titleCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'tellraw-generator',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Announcements from a scheduler or plugin',
      text: 'In a plugin config or a scheduled restart script, send the commands through the console without a leading slash. Keep the Discord URL visible in the message text as well as clickable, and test the announcement in-game on the exact server version before scheduling it.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '6. Customization checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Confirm whether the server runs `online-mode=true` or `false` and generate `whitelist.json` and `ops.json` with matching UUIDs.',
        'Apply whitelist changes with `/whitelist reload`; restart after manually editing `ops.json`.',
        'Set a two-line MOTD in `server.properties` using `\\u00A7` and `\\n`, or move fancy formatting into a MiniMessage plugin.',
        'Use per-character HEX or MiniMessage gradients consistently across LuckPerms, TAB and EssentialsX.',
        'Build clickable Discord announcements with the correct syntax for your server version: JSON `clickEvent` up to 1.21.4, SNBT `click_event` from 1.21.5+.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Когда игроки уже могут подключаться, следующий слой администрирования — это идентификация и оформление: кого пускать на сервер, как сервер выглядит в списке мультиплеера и как сообщения администрации выглядят в чате. В этом руководстве разберём ловушки UUID при `online-mode`, применение `whitelist.json` и `ops.json`, двухстрочный MOTD, HEX-градиенты в префиксах плагинов и кликабельные объявления Discord через `/tellraw` и `/title`.',
    },
    {
      type: 'heading',
      id: 'online-mode-uuids',
      text: '1. online-mode=true и false: подводные камни UUID',
    },
    {
      type: 'paragraph',
      text: 'При `online-mode=true` (значение по умолчанию) каждый игрок проходит проверку Mojang/Microsoft и определяется своим настоящим UUID аккаунта. При `online-mode=false` сервер доверяет любому имени от клиента и вычисляет оффлайн-UUID из этого имени. Эти два UUID совершенно разные даже для одного и того же ника, а почти все файлы данных игрока привязаны к UUID: `whitelist.json`, `ops.json`, `usercache.json`, инвентари playerdata, достижения, права и балансы плагинов.',
    },
    {
      type: 'code',
      filename: 'server.properties',
      lang: 'properties',
      code: onlineModeCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Не переключайте online-mode на живом мире',
      text: 'Смена `online-mode` меняет UUID всех игроков. Игроки станут новыми аккаунтами, потеряют инвентари и права, а старые записи в whitelist и ops перестанут совпадать. Если переключение необходимо, планируйте вайп или перенос данных по UUID и перегенерируйте `whitelist.json` и `ops.json` из правильного источника UUID.',
    },
    {
      type: 'list',
      items: [
        'Публичные серверы: оставляйте `online-mode=true`. Это защищает от подмены ников и даёт стабильный UUID на разных серверах.',
        'Оффлайн-серверы за прокси: завершайте авторизацию на прокси, изолируйте бэкенд-серверы от интернета и создавайте записи whitelist/ops с оффлайн-UUID.',
        'Плагины и права: LuckPerms, EssentialsX и большинство экономических плагинов хранят данные по UUID. Проверьте режим сервера до импорта старых данных.',
        'Если сомневаетесь, сгенерируйте две тестовые записи в Whitelist & Ops Generator — в онлайн- и оффлайн-режиме — и сравните столбец UUID.',
      ],
    },
    {
      type: 'heading',
      id: 'whitelist-ops',
      text: '2. Применяем whitelist.json и ops.json',
    },
    {
      type: 'paragraph',
      text: 'Оба файла лежат в корне сервера рядом с `server.properties` и представляют собой JSON-массивы. В `whitelist.json` нужны только `uuid` и `name`. В `ops.json` добавляются `level` (1–4) и `bypassesPlayerLimit`. Самый безопасный путь — дать серверу записать файлы командами или сгенерировать их инструментом, остановить сервер, заменить файлы и запустить снова.',
    },
    {
      type: 'code',
      filename: 'whitelist.json',
      lang: 'json',
      code: whitelistJsonCode,
    },
    {
      type: 'code',
      filename: 'ops.json',
      lang: 'json',
      code: opsJsonCode,
    },
    {
      type: 'code',
      filename: 'консоль сервера / чат',
      lang: 'bash',
      code: whitelistCommandsCode,
    },
    {
      type: 'list',
      items: [
        '`/whitelist on` включает проверку, а `white-list=true` в `server.properties` сохраняет её после перезапуска.',
        '`/whitelist add <player>` находит правильный UUID для текущего online-mode и сам записывает `whitelist.json`.',
        '`/whitelist reload` перечитывает `whitelist.json` с диска без перезапуска сервера. В консоли команды пишутся без ведущего слэша.',
        'Вручную изменённый `ops.json` не перечитывается командой `/whitelist reload`; используйте `/op` и `/deop` или перезапустите сервер после замены файла.',
        'Уровни оператора: 1 обходит защиту спавна, 2 использует большинство чит-команд, 3 может кикать и банить, 4 — полный администратор. Давайте уровень 4 только тем, кому он действительно нужен.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'whitelist-generator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Режим UUID должен совпадать с online-mode',
      text: 'Запись whitelist с онлайн-UUID будет проигнорирована на оффлайн-сервере, а оффлайн-UUID — на онлайн-сервере. Также останавливайте сервер перед перезаписью `ops.json`: файл, заменённый на работающем сервере, может быть перезаписан при остановке.',
    },
    {
      type: 'heading',
      id: 'motd',
      text: '3. Двухстрочный MOTD: \\u00A7 в server.properties и MiniMessage',
    },
    {
      type: 'paragraph',
      text: '`server.properties` — это файл свойств Java, поэтому MOTD записывается одной строкой с буквальными escape-последовательностями: `\\n` вставляет вторую строку, а `\\u00A7` — префикс цвета section-sign. Коды с `&` в ванильном `server.properties` не работают. Поддерживаются legacy-цвета и форматы (`0`–`f`, `l`, `o`, `n`, `m`, `r`), а Hex RGB возможен через длинную форму `§x§R§R§G§G§B§B`/`\\u00A7x...` из генератора.',
    },
    {
      type: 'code',
      filename: 'server.properties',
      lang: 'properties',
      code: motdPropertiesCode,
    },
    {
      type: 'paragraph',
      text: 'Плагины и прокси вроде MiniMOTD, Velocity или MOTD-плагинов для Paper обычно принимают MiniMessage — с ним градиенты и вложенные стили задавать гораздо проще. Оставляйте MOTD в `server.properties` простым запасным вариантом, а красивое двухстрочное оформление отдавайте плагину.',
    },
    {
      type: 'code',
      filename: 'пример MiniMessage MOTD',
      lang: 'text',
      code: motdMiniMessageCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'motd-generator',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Центрирование и ширина',
      text: 'Список серверов рисует MOTD в области фиксированной ширины. Держите строки короткими, убирайте лишние пробелы в конце и проверяйте обе строки в списке серверов. Для применения MOTD недостаточно `/whitelist reload` — изменения в `server.properties` требуют перезапуска сервера.',
    },
    {
      type: 'heading',
      id: 'hex-gradients',
      text: '4. HEX-градиенты для LuckPerms, TAB и EssentialsX',
    },
    {
      type: 'paragraph',
      text: 'Разные плагины показывают одни и те же цвета Minecraft через разный синтаксис. Legacy-коды `&` работают везде, посимвольные `&#RRGGBB` широко поддерживаются EssentialsX, TAB и форматтерами в стиле LuckPerms, Spigot/BungeeCord понимает последовательность `&x&R&R&G&G&B&B`, а MiniMessage использует `<gradient:#hex1:#hex2>текст</gradient>` там, где поддерживается Adventure.',
    },
    {
      type: 'code',
      filename: 'hex-gradients.txt',
      lang: 'text',
      code: gradientCode,
    },
    {
      type: 'list',
      items: [
        'LuckPerms: вставьте отформатированную строку в значение префикса или суффикса (или задайте метаданными через `/lp`). Держите префиксы короткими; длинные посимвольные градиенты засоряют чат.',
        'TAB: используйте градиент в `tablist-name`, `header`/`footer` или строках отображения `%player%` по возможностям вашей версии — современные сборки TAB поддерживают MiniMessage, старые конфиги — legacy/HEX коды.',
        'EssentialsX: вставьте ту же строку в `chat.format` или формат ника в `plugins/Essentials/config.yml`; EssentialsX поддерживает legacy `&` и HEX `&#RRGGBB`.',
        'Градиент — это просто последовательность цветов для каждого символа. Если плагин выводит сырые коды, проверьте, что он ждёт: `&#RRGGBB`, `&x&...` или теги MiniMessage.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'color-codes',
    },
    {
      type: 'heading',
      id: 'tellraw-title',
      text: '5. Кликабельные объявления Discord через /tellraw и /title',
    },
    {
      type: 'paragraph',
      text: '`/tellraw` отправляет в чат сообщение из текстовых компонентов. В Java 1.16–1.21.4 это JSON-объекты с camelCase полями `clickEvent`/`hoverEvent`, где адрес клика лежит в `value`, а текст подсказки — в `contents`. Используйте `open_url` для ссылок Discord, `run_command` для серверных действий и `show_text` для подсказок при наведении.',
    },
    {
      type: 'code',
      filename: 'tellraw-1.16-1.21.4.txt',
      lang: 'json',
      code: tellrawLegacyCode,
    },
    {
      type: 'paragraph',
      text: 'Начиная с Minecraft Java 1.21.5 текстовые компоненты в командах используют синтаксис SNBT: поля событий становятся snake_case `click_event` и `hover_event`, а полезная нагрузка — зависит от действия (`url`, `command` или `value`). JSON в кавычках всё ещё принимается как допустимое подмножество SNBT, но обновите имена ключей, иначе клик и наведение просто перестанут работать.',
    },
    {
      type: 'code',
      filename: 'tellraw-1.21.5+.txt',
      lang: 'text',
      code: tellrawModernCode,
    },
    {
      type: 'paragraph',
      text: '`/title` используйте для крупных моментов вроде предупреждения о перезапуске или приветствия при первом входе. Тайминги задаются командой `times <fadeIn> <stay> <fadeOut>` в тиках (20 тиков = 1 секунда), затем отправляйте `title`, `subtitle` или `actionbar`. На 1.21.5+ действуют те же правила JSON и SNBT.',
    },
    {
      type: 'code',
      filename: 'title-announcements.txt',
      lang: 'text',
      code: titleCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'tellraw-generator',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Объявления из планировщика или плагина',
      text: 'В конфиге плагина или скрипте перезапуска отправляйте команды через консоль без ведущего слэша. Держите ссылку Discord видимой в тексте сообщения и одновременно кликабельной, а перед планированием проверьте объявление в игре на точной версии сервера.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '6. Чек-лист кастомизации',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Убедитесь, что сервер работает с `online-mode=true` или `false`, и сгенерируйте `whitelist.json` и `ops.json` с соответствующими UUID.',
        'Применяйте изменения whitelist через `/whitelist reload`; после ручной правки `ops.json` перезапускайте сервер.',
        'Задайте двухстрочный MOTD в `server.properties` через `\\u00A7` и `\\n` или перенесите красивое оформление в плагин MiniMessage.',
        'Используйте посимвольные HEX или MiniMessage-градиенты единообразно в LuckPerms, TAB и EssentialsX.',
        'Собирайте кликабельные объявления Discord с правильным синтаксисом вашей версии: JSON `clickEvent` до 1.21.4, SNBT `click_event` с 1.21.5+.',
      ],
    },
  ],
};

export default content;
