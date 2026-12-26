import type { GuideContent } from '../guides';

const configExampleCode = [
  '{',
  '  "name": "SrvCraft Enshrouded",',
  '  "saveDirectory": "./savegame",',
  '  "logDirectory": "./logs",',
  '  "ip": "0.0.0.0",',
  '  "queryPort": 15637,',
  '  "slotCount": 16,',
  '  "voiceChatMode": "Proximity",',
  '  "enableVoiceChat": true,',
  '  "enableTextChat": true,',
  '  "gameSettingsPreset": "Custom",',
  '  "gameSettings": {',
  '    "playerHealthFactor": 1.5,',
  '    "playerManaFactor": 1,',
  '    "playerStaminaFactor": 1.5,',
  '    "enemyDamageFactor": 0.75,',
  '    "enemyHealthFactor": 0.75,',
  '    "resourceDropFactor": 2,',
  '    "miningDamageFactor": 2,',
  '    "dayTimeDuration": 1800,',
  '    "nightTimeDuration": 600,',
  '    "tombstoneMode": "AddBackpackMaterials"',
  '  },',
  '  "userGroups": [',
  '    {',
  '      "name": "Admin",',
  '      "password": "ChangeMeAdmin",',
  '      "canKickBan": true,',
  '      "canAccessInventories": true,',
  '      "canEditBase": true,',
  '      "canExtendBase": true,',
  '      "reservedSlots": 0',
  '    },',
  '    {',
  '      "name": "Default",',
  '      "password": "",',
  '      "canKickBan": false,',
  '      "canAccessInventories": false,',
  '      "canEditBase": false,',
  '      "canExtendBase": false,',
  '      "reservedSlots": 0',
  '    }',
  '  ]',
  '}',
].join('\n');

const validateCode = [
  'jq . enshrouded_server.json',
  'python3 -m json.tool enshrouded_server.json > /dev/null && echo "JSON OK"',
].join('\n');

const userGroupsCode = [
  '"userGroups": [',
  '  {',
  '    "name": "Friend",',
  '    "password": "friends-only-pass",',
  '    "canKickBan": false,',
  '    "canAccessInventories": true,',
  '    "canEditBase": true,',
  '    "canExtendBase": false,',
  '    "reservedSlots": 2',
  '  }',
  ']',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: '`enshrouded_server.json` controls everything about an Enshrouded dedicated server: its name, network ports, voice chat mode, difficulty preset, custom gameplay multipliers and user groups. It lives in the server root next to `enshrouded_server.exe` and must contain valid JSON — no comments, no trailing commas and double quotes only. This guide walks through every block and the syntax mistakes that stop the server from starting.',
    },
    {
      type: 'heading',
      id: 'file-location',
      text: 'Where the file lives and how to edit it safely',
    },
    {
      type: 'paragraph',
      text: 'Stop the server before editing. Keep a copy of the current file (`cp enshrouded_server.json enshrouded_server.json.bak`), then replace it with your new version. If the server is running while you edit, it can overwrite your changes when it saves or shuts down.',
    },
    {
      type: 'heading',
      id: 'core-settings',
      text: 'Core server and communication settings',
    },
    {
      type: 'list',
      items: [
        '`name` — server name shown to players; keep it short and without quotes inside the value.',
        '`saveDirectory` / `logDirectory` — world saves and logs (defaults `./savegame` and `./logs`).',
        '`ip` — bind address; `0.0.0.0` listens on all interfaces.',
        '`queryPort` — UDP query port for the server browser, default `15637`. Game traffic uses `15636`.',
        '`slotCount` — maximum players from 1 to 16; default `16`.',
        '`voiceChatMode` — `Proximity` or `Global`; `enableVoiceChat` and `enableTextChat` toggle each chat channel.',
      ],
    },
    {
      type: 'code',
      filename: 'enshrouded_server.json',
      lang: 'json',
      code: configExampleCode,
    },
    {
      type: 'heading',
      id: 'presets-multipliers',
      text: 'Difficulty presets and custom multipliers',
    },
    {
      type: 'paragraph',
      text: '`gameSettingsPreset` accepts `Default`, `Relaxed`, `Hard`, `Survival` or `Custom`. Presets are a quick baseline; choosing `Custom` activates the numbers inside `gameSettings`. A value of `1` keeps the normal balance, values above `1` make that stat stronger or longer, and values below `1` reduce it.',
    },
    {
      type: 'list',
      items: [
        '`playerHealthFactor`, `playerManaFactor`, `playerStaminaFactor` — player survivability and sustain; for example `1.5` gives 50% more.',
        '`enemyDamageFactor`, `enemyHealthFactor` — hostile difficulty; `0.75` makes enemies deal and take 25% less.',
        '`resourceDropFactor`, `miningDamageFactor` — gathering speed and yield; `2` doubles drops and mining damage.',
        '`dayTimeDuration` and `nightTimeDuration` — day and night length in seconds (defaults `1800` and `600`).',
        '`tombstoneMode` — `AddBackpackMaterials` returns backpack materials, `Everything` drops everything, `NoTombstone` disables tombstones.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Edit a multiplier? Switch to Custom',
      text: 'If you change `playerHealthFactor` or any other multiplier while a preset is selected, set `gameSettingsPreset` to `"Custom"` or the server may ignore your custom numbers. The SrvCraft generator does this automatically.',
    },
    {
      type: 'heading',
      id: 'user-groups',
      text: 'User groups, passwords and permissions',
    },
    {
      type: 'paragraph',
      text: '`userGroups` is an array of roles. Common roles are `Admin`, `Friend`, `Guest` and `Default`. Each group has its own `password`, permission booleans (`canKickBan`, `canAccessInventories`, `canEditBase`, `canExtendBase`) and `reservedSlots` to keep player slots free for that group.',
    },
    {
      type: 'code',
      filename: 'userGroups.example.json',
      lang: 'json',
      code: userGroupsCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Passwords are stored in plain text',
      text: '`enshrouded_server.json` stores group passwords unencrypted. Use unique passwords per group, never reuse the Admin password, and restrict file permissions on the server (`chmod 600 enshrouded_server.json` on Linux).',
    },
    {
      type: 'heading',
      id: 'json-errors',
      text: 'Avoiding JSON syntax errors',
    },
    {
      type: 'list',
      items: [
        'No `//` or `#` comments — JSON does not support them inside the file.',
        'No trailing comma after the last property in an object or array.',
        'All keys and string values need double quotes; numbers, `true` and `false` stay unquoted.',
        'Check the file before restarting: `jq . enshrouded_server.json` prints the parsed JSON or the exact line of the error.',
      ],
    },
    {
      type: 'code',
      filename: 'validate-json.sh',
      lang: 'bash',
      code: validateCode,
    },
    {
      type: 'paragraph',
      text: 'Build the config visually and copy or download a strict JSON file with the SrvCraft generator, then pair it with a matching startup script:',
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
      text: '`enshrouded_server.json` управляет всем на выделенном сервере Enshrouded: названием, сетевыми портами, режимом голосового чата, пресетом сложности, кастомными множителями и группами пользователей. Файл лежит в корне сервера рядом с `enshrouded_server.exe` и должен быть валидным JSON — без комментариев, висячих запятых и только с двойными кавычками. В гайде разобраны все блоки и ошибки синтаксиса, из-за которых сервер не стартует.',
    },
    {
      type: 'heading',
      id: 'file-location',
      text: 'Где лежит файл и как безопасно его менять',
    },
    {
      type: 'paragraph',
      text: 'Остановите сервер перед редактированием. Сохраните копию текущего файла (`cp enshrouded_server.json enshrouded_server.json.bak`) и замените его новой версией. Если сервер работает во время правки, он может перезаписать изменения при сохранении или остановке.',
    },
    {
      type: 'heading',
      id: 'core-settings',
      text: 'Основные настройки сервера и связи',
    },
    {
      type: 'list',
      items: [
        '`name` — название сервера для игроков; держите его коротким и без кавычек внутри значения.',
        '`saveDirectory` / `logDirectory` — сохранения мира и логи (по умолчанию `./savegame` и `./logs`).',
        '`ip` — адрес привязки; `0.0.0.0` слушает все интерфейсы.',
        '`queryPort` — UDP-порт запросов для списка серверов, по умолчанию `15637`. Игровой трафик идёт на `15636`.',
        '`slotCount` — максимум игроков от 1 до 16, по умолчанию `16`.',
        '`voiceChatMode` — `Proximity` или `Global`; `enableVoiceChat` и `enableTextChat` включают соответствующие каналы чата.',
      ],
    },
    {
      type: 'code',
      filename: 'enshrouded_server.json',
      lang: 'json',
      code: configExampleCode,
    },
    {
      type: 'heading',
      id: 'presets-multipliers',
      text: 'Пресеты сложности и кастомные множители',
    },
    {
      type: 'paragraph',
      text: '`gameSettingsPreset` принимает `Default`, `Relaxed`, `Hard`, `Survival` или `Custom`. Пресеты задают быструю основу; выбор `Custom` включает числа внутри `gameSettings`. Значение `1` сохраняет обычный баланс, больше `1` усиливает или удлиняет параметр, меньше `1` ослабляет его.',
    },
    {
      type: 'list',
      items: [
        '`playerHealthFactor`, `playerManaFactor`, `playerStaminaFactor` — живучесть и выносливость игрока; например `1.5` даёт +50%.',
        '`enemyDamageFactor`, `enemyHealthFactor` — сложность врагов; `0.75` снижает их урон и здоровье на 25%.',
        '`resourceDropFactor`, `miningDamageFactor` — добыча и урон по руде; `2` удваивает дроп и скорость добычи.',
        '`dayTimeDuration` и `nightTimeDuration` — длина дня и ночи в секундах (по умолчанию `1800` и `600`).',
        '`tombstoneMode` — `AddBackpackMaterials` возвращает материалы рюкзака, `Everything` роняет всё, `NoTombstone` отключает надгробия.',
      ],
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Меняете множитель? Переключитесь на Custom',
      text: 'Если вы меняете `playerHealthFactor` или другой множитель при выбранном пресете, установите `gameSettingsPreset` в `"Custom"`, иначе сервер может проигнорировать кастомные числа. Генератор SrvCraft делает это автоматически.',
    },
    {
      type: 'heading',
      id: 'user-groups',
      text: 'Группы пользователей, пароли и права',
    },
    {
      type: 'paragraph',
      text: '`userGroups` — массив ролей. Обычно используются `Admin`, `Friend`, `Guest` и `Default`. У каждой группы свой `password`, флаги прав (`canKickBan`, `canAccessInventories`, `canEditBase`, `canExtendBase`) и `reservedSlots` для резерва слотов под эту группу.',
    },
    {
      type: 'code',
      filename: 'userGroups.example.json',
      lang: 'json',
      code: userGroupsCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Пароли хранятся в открытом виде',
      text: '`enshrouded_server.json` хранит пароли групп без шифрования. Используйте уникальные пароли для каждой группы, не повторяйте пароль Admin и ограничьте права на файл (`chmod 600 enshrouded_server.json` на Linux).',
    },
    {
      type: 'heading',
      id: 'json-errors',
      text: 'Как избежать ошибок синтаксиса JSON',
    },
    {
      type: 'list',
      items: [
        'Никаких комментариев `//` или `#` — JSON не поддерживает их внутри файла.',
        'Никаких висячих запятых после последнего свойства объекта или элемента массива.',
        'Все ключи и строковые значения — в двойных кавычках; числа, `true` и `false` без кавычек.',
        'Проверьте файл до перезапуска: `jq . enshrouded_server.json` выведет разобранный JSON или точную строку ошибки.',
      ],
    },
    {
      type: 'code',
      filename: 'validate-json.sh',
      lang: 'bash',
      code: validateCode,
    },
    {
      type: 'paragraph',
      text: 'Соберите конфиг визуально и скопируйте или скачайте строгий JSON в генераторе SrvCraft, а затем подберите к нему скрипт запуска:',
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
