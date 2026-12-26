import type { GuideContent } from '../guides';

const steamCmdWindowsCode = [
  'mkdir C:\\vrising',
  'steamcmd +force_install_dir C:\\vrising +login anonymous +app_update 1829350 validate +quit',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  vrising:',
  '    image: trueosiris/vrising:latest',
  '    container_name: vrising',
  '    restart: unless-stopped',
  '    ports:',
  '      - "9876:9876/udp"',
  '      - "9877:9877/udp"',
  '    environment:',
  '      SERVERNAME: "SrvCraft V Rising"',
  '      WORLDNAME: "world1"',
  '      GAME_PORT: "9876"',
  '      QUERY_PORT: "9877"',
  '      MAX_USERS: "40"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./save-data:/data',
].join('\n');

const composeRunCode = [
  'mkdir -p save-data',
  'docker compose up -d',
  'docker compose logs -f vrising',
].join('\n');

const ufwCode = [
  "sudo ufw allow 9876:9877/udp comment 'V Rising game + query'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkPortsCode = [
  "sudo ss -lunp | grep -E '9876|9877'",
  'docker compose logs -f vrising',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'V Rising runs as a standalone dedicated server installed through SteamCMD app `1829350`. The server listens on UDP `9876` for game traffic and UDP `9877` for server-browser queries, and reads its settings from `ServerHostSettings.json` and `ServerGameSettings.json` inside `VRisingServer_Data/StreamingAssets/Settings/`. This guide gets a clean server running on Windows, Linux or Docker and verifies that players can join.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'A host with 2 vCPU and 4–6 GB RAM for a small 4-player server; plan 8–12 GB for 10 players and 16–32 GB for a full 40-slot public server.',
        'SteamCMD installed and able to reach Steam content servers.',
        'UDP `9876` and UDP `9877` open on the VPS firewall and on your hosting provider firewall or security group.',
        'A public IPv4 address; players connect by server name or through the server browser.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option A — Windows with SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Download SteamCMD for Windows, unpack it into `C:\\steamcmd`, then install or update V Rising Dedicated Server into its own folder. The same command updates the server later; `validate` repairs missing files after a patch.',
    },
    {
      type: 'code',
      filename: 'install-vrising.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'paragraph',
      text: 'Place `ServerHostSettings.json` and `ServerGameSettings.json` in `C:\\vrising\\VRisingServer_Data\\StreamingAssets\\Settings\\`, then run `VRisingServer.exe` from `C:\\vrising` for the first boot. For a repeatable launcher that updates through SteamCMD, stores saves in `save-data` and restarts after a crash, generate a `start_server.bat` with the tool below.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Option B — Linux with Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'The dedicated server binary is a Windows executable, so on Linux the community `trueosiris/vrising` image wraps Wine, SteamCMD and restart handling. Write a Compose file that publishes both UDP ports and mounts `save-data` so worlds survive container updates:',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: composeRunCode,
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Open UDP 9876–9877',
    },
    {
      type: 'paragraph',
      text: 'V Rising uses UDP only. Open `9876` for game traffic and `9877` for the query port, or both as a range. On Ubuntu with ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-vrising.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Open ports on both firewalls',
      text: 'A local `ufw allow` does not help if your hosting provider firewall or cloud security group blocks UDP 9876–9877. Open both UDP ports there as well, and do not forward TCP for game traffic. Generate the matching UDP rules and router forwarding rows in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=v-rising).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure server settings',
    },
    {
      type: 'paragraph',
      text: 'V Rising splits configuration into two strict JSON files: `ServerHostSettings.json` for name, ports, player cap, auto-save and RCON, and `ServerGameSettings.json` for PvP or PvE, difficulty, castle damage, clan size and multipliers. Stop the server before replacing them and avoid comments, trailing commas and single quotes. Build both files without syntax mistakes in the SrvCraft generators:',
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Verify the first boot',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Check logs (`docker compose logs -f vrising`, `logs\\VRisingServer.log` or the server console) for startup errors and confirm the world loaded.',
        'Confirm UDP listeners on the host: `9876` game and `9877` query by default.',
        'Join from the game client by server name or with the server IP, creating a vampire and confirming the world save appears under `save-data`.',
        'Stop the server once, copy the `save-data` folder somewhere safe, and restart to confirm persistence.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkPortsCode,
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'V Rising работает как отдельный выделенный сервер, устанавливаемый через SteamCMD (app `1829350`). Сервер слушает UDP `9876` для игрового трафика и UDP `9877` для запросов списка серверов, а настройки читает из `ServerHostSettings.json` и `ServerGameSettings.json` в папке `VRisingServer_Data/StreamingAssets/Settings/`. Этот гайд поможет чисто запустить сервер на Windows, Linux или в Docker и проверить подключение игроков.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Хост с 2 vCPU и 4–6 ГБ RAM для небольшого сервера на 4 игроков; планируйте 8–12 ГБ на 10 игроков и 16–32 ГБ для публичного сервера на 40 слотов.',
        'Установленный SteamCMD с доступом к серверам загрузки Steam.',
        'Открытые UDP `9876` и UDP `9877` в файрволе VPS и в файрволе или security group хостинг-провайдера.',
        'Публичный IPv4-адрес; игроки подключаются по названию сервера или через список серверов.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант A — Windows и SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Скачайте SteamCMD для Windows, распакуйте в `C:\\steamcmd` и установите или обновите V Rising Dedicated Server в отдельную папку. Та же команда обновляет сервер позже; `validate` восстанавливает недостающие файлы после патча.',
    },
    {
      type: 'code',
      filename: 'install-vrising.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'paragraph',
      text: 'Положите `ServerHostSettings.json` и `ServerGameSettings.json` в `C:\\vrising\\VRisingServer_Data\\StreamingAssets\\Settings\\` и запустите `VRisingServer.exe` из `C:\\vrising` для первого старта. Для повторяемого запуска с обновлением через SteamCMD, сохранениями в `save-data` и перезапуском после сбоя сгенерируйте `start_server.bat` в инструменте ниже.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Вариант B — Linux и Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'Исполняемый файл выделенного сервера — Windows-приложение, поэтому на Linux комьюнити-образ `trueosiris/vrising` объединяет Wine, SteamCMD и перезапуск. Создайте Compose-файл, публикующий оба UDP-порта и монтирующий `save-data`, чтобы миры переживали обновления контейнера:',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'run.sh',
      lang: 'bash',
      code: composeRunCode,
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Открываем UDP 9876–9877',
    },
    {
      type: 'paragraph',
      text: 'V Rising использует только UDP. Откройте `9876` для игрового трафика и `9877` для query-порта или оба порта диапазоном. На Ubuntu с ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-vrising.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Откройте порты в обоих файрволах',
      text: 'Локальный `ufw allow` не поможет, если файрвол или security group хостинг-провайдера блокирует UDP 9876–9877. Откройте оба UDP-порта и там и не пробрасывайте TCP для игрового трафика. Сгенерируйте подходящие UDP-правила и строки проброса на роутере в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=v-rising).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Настройка сервера',
    },
    {
      type: 'paragraph',
      text: 'V Rising разделяет конфигурацию на два строгих JSON-файла: `ServerHostSettings.json` для названия, портов, лимита игроков, автосохранения и RCON и `ServerGameSettings.json` для PvP или PvE, сложности, урона замкам, размера клана и множителей. Остановите сервер перед заменой и избегайте комментариев, висячих запятых и одинарных кавычек. Соберите оба файла без ошибок в генераторах SrvCraft:',
    },
    {
      type: 'toolCard',
      toolSlug: 'config-generator',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script-generator',
    },
    {
      type: 'heading',
      id: 'verify',
      text: 'Проверяем первый запуск',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Проверьте логи (`docker compose logs -f vrising`, `logs\\VRisingServer.log` или консоль сервера) на ошибки запуска и убедитесь, что мир загрузился.',
        'Убедитесь, что на хосте слушаются UDP-порты: `9876` игровой и `9877` query по умолчанию.',
        'Подключитесь из игрового клиента по названию сервера или IP, создайте персонажа и проверьте, что сохранение мира появилось в `save-data`.',
        'Остановите сервер, скопируйте папку `save-data` в надёжное место и запустите снова, чтобы убедиться в сохранении прогресса.',
      ],
    },
    {
      type: 'code',
      filename: 'check-ports.sh',
      lang: 'bash',
      code: checkPortsCode,
    },
  ],
};

export default content;
