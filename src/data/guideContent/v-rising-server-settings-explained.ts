import type { GuideContent } from '../guides';

const hostSettingsCode = [
  '{',
  '  "Name": "SrvCraft V Rising",',
  '  "Description": "Welcome to the SrvCraft V Rising server!",',
  '  "Port": 9876,',
  '  "QueryPort": 9877,',
  '  "MaxConnectedUsers": 40,',
  '  "MaxConnectedAdmins": 4,',
  '  "Password": "",',
  '  "SaveName": "world1",',
  '  "ListOnSteam": true,',
  '  "ListOnEOS": true,',
  '  "AutoSaveCount": 20,',
  '  "AutoSaveInterval": 120,',
  '  "Rcon": {',
  '    "Enabled": false,',
  '    "Port": 25575,',
  '    "Password": ""',
  '  }',
  '}',
].join('\n');

const gameSettingsCode = [
  '{',
  '  "GameDifficulty": "Normal",',
  '  "GameModeType": "PvP",',
  '  "CastleDamageMode": "TimeRestricted",',
  '  "ClanSize": 4,',
  '  "TeleportBoundItems": false,',
  '  "BatBoundItems": false,',
  '  "InventoryStacksModifier": 1,',
  '  "DropTableModifier_General": 1,',
  '  "DropTableModifier_Missions": 1,',
  '  "MaterialYieldModifier_Global": 1,',
  '  "CraftRateModifier": 1,',
  '  "RefinementRateModifier": 1,',
  '  "BloodDrainModifier": 1,',
  '  "DayDurationInSeconds": 1080',
  '}',
].join('\n');

const validateCode = [
  'jq . ServerHostSettings.json',
  'jq . ServerGameSettings.json',
  'python3 -m json.tool ServerHostSettings.json > /dev/null && echo "JSON OK"',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'V Rising dedicated servers are configured by two JSON files in `VRisingServer_Data/StreamingAssets/Settings/`. `ServerHostSettings.json` controls networking, player slots, the server password, auto-saves and RCON. `ServerGameSettings.json` controls PvP or PvE, difficulty, castle raiding, clan size, teleport rules and gameplay multipliers. Both files must be strict JSON — no comments, no trailing commas and double quotes only.',
    },
    {
      type: 'heading',
      id: 'host-settings',
      text: 'ServerHostSettings.json — networking and server access',
    },
    {
      type: 'list',
      items: [
        '`Name` / `Description` — server name and message shown in the server browser.',
        '`Port` / `QueryPort` — UDP `9876` for game traffic and UDP `9877` for queries by default; open both on the firewall.',
        '`MaxConnectedUsers` / `MaxConnectedAdmins` — total player cap (default `40`) and reserved admin slots (default `4`).',
        '`Password` / `SaveName` — join password and world save folder name; changing `SaveName` starts a fresh world.',
        '`ListOnSteam` / `ListOnEOS` — publish the server in Steam and Epic Online Services browser lists.',
        '`AutoSaveCount` / `AutoSaveInterval` — how many automatic save backups to keep (default `20`) and how often to save in seconds (default `120`).',
        '`Rcon` — `Enabled`, `Port` and `Password` for remote console access; keep the port closed on public firewalls.',
      ],
    },
    {
      type: 'code',
      filename: 'ServerHostSettings.json',
      lang: 'json',
      code: hostSettingsCode,
    },
    {
      type: 'heading',
      id: 'game-settings',
      text: 'ServerGameSettings.json — PvP, PvE, raids and progression',
    },
    {
      type: 'paragraph',
      text: '`GameModeType` sets `PvP` or `PvE`. PvP allows player combat and castle sieges; PvE disables direct player damage while keeping shared-world progression. `GameDifficulty` selects `Easy`, `Normal` or `Brutal` — Brutal makes enemies considerably more dangerous and survival harsher, so test it before opening a public realm.',
    },
    {
      type: 'list',
      items: [
        '`CastleDamageMode` — `Never` disables siege damage, `Always` allows raiding anytime, and `TimeRestricted` limits castle damage to configured raid windows.',
        '`ClanSize` — maximum clan members from `1` to `10`; default `4`. Larger clans speed up progression but concentrate power on PvP servers.',
        '`TeleportBoundItems` — when `true`, items bound to the player cannot travel through waygates and teleporters; set `false` if players should teleport with loot.',
        '`BatBoundItems` — when `true`, the same bound-item rule applies while travelling in bat form.',
        '`InventoryStacksModifier`, `DropTableModifier_General`, `DropTableModifier_Missions`, `MaterialYieldModifier_Global`, `CraftRateModifier`, `RefinementRateModifier`, `BloodDrainModifier` — multipliers where `1` is default, values above `1` speed up or increase that system, and values below `1` reduce it.',
        '`DayDurationInSeconds` — full day and night cycle length; default `1080` seconds (18 minutes).',
      ],
    },
    {
      type: 'code',
      filename: 'ServerGameSettings.json',
      lang: 'json',
      code: gameSettingsCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'PvE with opt-in conflict or friendly PvP',
      text: 'For a relaxed private server use `GameModeType: "PvE"` with `CastleDamageMode: "Never"` and `TeleportBoundItems: false`. For a public PvP realm, `CastleDamageMode: "TimeRestricted"` gives players offline protection while keeping scheduled castle raids meaningful.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Protect passwords and RCON',
      text: 'Server and RCON passwords are stored in plain text in `ServerHostSettings.json`. Use unique values, limit file permissions with `chmod 600` on Linux, and never expose the RCON port to the public internet.',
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
        'Stop the server before editing so it does not overwrite your changes on shutdown or save.',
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
      text: 'Build both files visually and copy or download strict JSON with the SrvCraft config generator, then pair them with a matching startup script:',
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
      text: 'Выделенный сервер V Rising настраивается двумя JSON-файлами в `VRisingServer_Data/StreamingAssets/Settings/`. `ServerHostSettings.json` отвечает за сеть, слоты игроков, пароль сервера, автосохранения и RCON. `ServerGameSettings.json` задаёт PvP или PvE, сложность, рейды на замки, размер клана, правила телепорта и игровые множители. Оба файла должны быть строгим JSON — без комментариев, висячих запятых и только с двойными кавычками.',
    },
    {
      type: 'heading',
      id: 'host-settings',
      text: 'ServerHostSettings.json — сеть и доступ к серверу',
    },
    {
      type: 'list',
      items: [
        '`Name` / `Description` — название сервера и сообщение в списке серверов.',
        '`Port` / `QueryPort` — UDP `9876` для игрового трафика и UDP `9877` для запросов по умолчанию; откройте оба порта в файрволе.',
        '`MaxConnectedUsers` / `MaxConnectedAdmins` — общий лимит игроков (по умолчанию `40`) и резерв слотов для админов (по умолчанию `4`).',
        '`Password` / `SaveName` — пароль для входа и имя папки сохранения мира; смена `SaveName` запускает новый мир.',
        '`ListOnSteam` / `ListOnEOS` — публикация сервера в списках Steam и Epic Online Services.',
        '`AutoSaveCount` / `AutoSaveInterval` — сколько автосохранений хранить (по умолчанию `20`) и как часто сохраняться в секундах (по умолчанию `120`).',
        '`Rcon` — `Enabled`, `Port` и `Password` для удалённой консоли; не открывайте порт RCON в публичный интернет.',
      ],
    },
    {
      type: 'code',
      filename: 'ServerHostSettings.json',
      lang: 'json',
      code: hostSettingsCode,
    },
    {
      type: 'heading',
      id: 'game-settings',
      text: 'ServerGameSettings.json — PvP, PvE, рейды и прогресс',
    },
    {
      type: 'paragraph',
      text: '`GameModeType` выбирает `PvP` или `PvE`. В PvP доступны бой между игроками и осады замков; в PvE прямой урон игрокам отключён, но общий прогресс мира остаётся. `GameDifficulty` задаёт `Easy`, `Normal` или `Brutal` — на Brutal враги заметно опаснее, а выживание суровее, поэтому проверьте баланс до открытия публичного мира.',
    },
    {
      type: 'list',
      items: [
        '`CastleDamageMode` — `Never` отключает урон замкам, `Always` разрешает рейды в любое время, а `TimeRestricted` ограничивает осады заданными окнами.',
        '`ClanSize` — максимум участников клана от `1` до `10`; по умолчанию `4`. Большие кланы ускоряют прогресс, но концентрируют силу на PvP-серверах.',
        '`TeleportBoundItems` — при `true` привязанные к игроку предметы нельзя проносить через врата и телепорты; установите `false`, если игроки должны телепортироваться с лутом.',
        '`BatBoundItems` — при `true` то же ограничение действует при полёте в форме летучей мыши.',
        '`InventoryStacksModifier`, `DropTableModifier_General`, `DropTableModifier_Missions`, `MaterialYieldModifier_Global`, `CraftRateModifier`, `RefinementRateModifier`, `BloodDrainModifier` — множители, где `1` — стандарт, больше `1` ускоряет или увеличивает систему, меньше `1` снижает её.',
        '`DayDurationInSeconds` — длина полного дня и ночи; по умолчанию `1080` секунд (18 минут).',
      ],
    },
    {
      type: 'code',
      filename: 'ServerGameSettings.json',
      lang: 'json',
      code: gameSettingsCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'PvE с добровольным PvP или дружелюбный PvP',
      text: 'Для спокойного приватного сервера используйте `GameModeType: "PvE"`, `CastleDamageMode: "Never"` и `TeleportBoundItems: false`. Для публичного PvP-мира `CastleDamageMode: "TimeRestricted"` даёт защиту вне окон рейдов и сохраняет осады замков осмысленными.',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Защитите пароли и RCON',
      text: 'Пароли сервера и RCON хранятся в открытом виде в `ServerHostSettings.json`. Используйте уникальные значения, ограничьте права на файл через `chmod 600` на Linux и никогда не открывайте порт RCON в публичный интернет.',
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
        'Остановите сервер перед редактированием, чтобы он не перезаписал изменения при сохранении или остановке.',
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
      text: 'Соберите оба файла визуально и скопируйте или скачайте строгий JSON в генераторе SrvCraft, а затем подберите к ним скрипт запуска:',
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
