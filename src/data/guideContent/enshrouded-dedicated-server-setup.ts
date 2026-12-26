import type { GuideContent } from '../guides';

const steamCmdWindowsCode = [
  'mkdir C:\\enshrouded',
  'steamcmd +force_install_dir C:\\enshrouded +login anonymous +app_update 2278520 validate +quit',
].join('\n');

const steamCmdLinuxCode = [
  'sudo useradd -r -m -d /opt/enshrouded -s /bin/bash enshrouded',
  'sudo -u enshrouded -i',
  'mkdir -p ~/steamcmd ~/enshrouded-server',
  'cd ~/steamcmd',
  'curl -fsSL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz',
  './steamcmd.sh +force_install_dir ~/enshrouded-server +login anonymous +app_update 2278520 validate +quit',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  enshrouded:',
  '    image: mornedhels/enshrouded-server:latest',
  '    container_name: enshrouded',
  '    restart: unless-stopped',
  '    ports:',
  '      - "15636:15636/udp"',
  '      - "15637:15637/udp"',
  '    environment:',
  '      SERVER_NAME: "SrvCraft Enshrouded"',
  '      SERVER_QUERY_PORT: "15637"',
  '      SERVER_SLOT_COUNT: "16"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./savegame:/opt/enshrouded/savegame',
  '      - ./logs:/opt/enshrouded/logs',
  '    deploy:',
  '      resources:',
  '        limits:',
  '          memory: "8g"',
].join('\n');

const composeRunCode = [
  'mkdir -p savegame logs',
  'docker compose up -d',
  'docker compose logs -f enshrouded',
].join('\n');

const ufwCode = [
  "sudo ufw allow 15636:15637/udp comment 'Enshrouded game + query'",
  'sudo ufw allow OpenSSH',
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkPortsCode = [
  "sudo ss -lunp | grep -E '15636|15637'",
  'docker compose logs -f enshrouded',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Enshrouded runs as a standalone dedicated server installed through SteamCMD app `2278520`. The server listens on UDP `15636` for game traffic and UDP `15637` for server-browser queries, and reads its settings from `enshrouded_server.json` next to the server executable. This guide gets a clean server running on Windows, Linux or Docker and verifies that players can join.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'A host with 4 vCPU and 8 GB RAM for a small 4-player server; plan 12–16 GB or more for 8–16 players.',
        'SteamCMD installed and able to reach Steam content servers.',
        'UDP `15636` and UDP `15637` open on the VPS firewall and on your hosting provider firewall or security group.',
        'A public IPv4 address; players connect with `<server-ip>:15636`.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option A — Windows with SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Download SteamCMD for Windows, unpack it into `C:\\steamcmd`, then install or update Enshrouded Dedicated Server into its own folder. The same command updates the server later; `validate` repairs missing files after a patch.',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'paragraph',
      text: 'Run `enshrouded_server.exe` from `C:\\enshrouded` for the first boot, or generate a `start_server.bat` that updates through SteamCMD and restarts the server after a crash. Keep `enshrouded_server.json` in the same folder as the executable.',
    },
    {
      type: 'heading',
      id: 'linux',
      text: 'Option B — Linux with SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'On Linux, run the server as an unprivileged user so saves, logs and configs stay outside root-owned directories. Install SteamCMD and app `2278520` inside that account:',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.sh',
      lang: 'bash',
      code: steamCmdLinuxCode,
    },
    {
      type: 'paragraph',
      text: 'Create `~/enshrouded-server/enshrouded_server.json` (the generator below produces a valid file), then start `./enshrouded_server.exe` from `~/enshrouded-server`. Use the same SteamCMD command with the server stopped to update after a game patch.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Option C — Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'The community `mornedhels/enshrouded-server` image wraps SteamCMD, the server process and restart handling. Write a Compose file that publishes both UDP ports and mounts `savegame` and `logs` so worlds survive container updates:',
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
      text: 'Open UDP 15636–15637',
    },
    {
      type: 'paragraph',
      text: 'Enshrouded uses UDP only. Open `15636` for game traffic and `15637` for the query port, or both as a range. On Ubuntu with ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-enshrouded.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Open ports on both firewalls',
      text: 'A local `ufw allow` does not help if your hosting provider firewall or cloud security group blocks UDP 15636–15637. Open both UDP ports there as well, and do not forward TCP. Generate both UDP rules and router forwarding rows in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=enshrouded).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure enshrouded_server.json',
    },
    {
      type: 'paragraph',
      text: 'On first boot the server creates `enshrouded_server.json`. Set the server name, query port, slot count, difficulty preset and user groups there. The file must be strict JSON — no comments, no trailing commas and double quotes around keys — and the server must be stopped when you replace it. Use the two SrvCraft tools to build both files without syntax mistakes:',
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
        'Check logs (`docker compose logs -f enshrouded` or the server console) for startup errors and confirm the world loaded.',
        'Confirm UDP listeners on the host: `15636` game and the configured `queryPort` (`15637` by default).',
        'Join from the game client with `<server-ip>:15636` or find the server by name in the server browser.',
        'Stop the server once, copy the `savegame` folder somewhere safe, and restart to confirm persistence.',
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
      text: 'Enshrouded работает как отдельный выделенный сервер, устанавливаемый через SteamCMD (app `2278520`). Сервер слушает UDP `15636` для игрового трафика и UDP `15637` для запросов списка серверов, а настройки читает из `enshrouded_server.json` рядом с исполняемым файлом. Этот гайд поможет чисто запустить сервер на Windows, Linux или в Docker и проверить подключение игроков.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Хост с 4 vCPU и 8 ГБ RAM для небольшого сервера на 4 игроков; планируйте 12–16 ГБ и больше для 8–16 игроков.',
        'Установленный SteamCMD с доступом к серверам загрузки Steam.',
        'Открытые UDP `15636` и UDP `15637` в файрволе VPS и в файрволе или security group хостинг-провайдера.',
        'Публичный IPv4-адрес; игроки подключаются через `<server-ip>:15636`.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант A — Windows и SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Скачайте SteamCMD для Windows, распакуйте в `C:\\steamcmd` и установите или обновите Enshrouded Dedicated Server в отдельную папку. Та же команда обновляет сервер позже; `validate` восстанавливает недостающие файлы после патча.',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'paragraph',
      text: 'Запустите `enshrouded_server.exe` из `C:\\enshrouded` для первого старта или сгенерируйте `start_server.bat`, который обновляется через SteamCMD и перезапускает сервер после сбоя. Файл `enshrouded_server.json` должен лежать рядом с исполняемым файлом.',
    },
    {
      type: 'heading',
      id: 'linux',
      text: 'Вариант B — Linux и SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'На Linux запускайте сервер от непривилегированного пользователя, чтобы сохранения, логи и конфиги не оказались в папках root. Установите SteamCMD и app `2278520` внутри этого аккаунта:',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.sh',
      lang: 'bash',
      code: steamCmdLinuxCode,
    },
    {
      type: 'paragraph',
      text: 'Создайте `~/enshrouded-server/enshrouded_server.json` (генератор ниже выдаёт валидный файл) и запустите `./enshrouded_server.exe` из `~/enshrouded-server`. Для обновления после патча остановите сервер и повторите ту же команду SteamCMD.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Вариант C — Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'Комьюнити-образ `mornedhels/enshrouded-server` объединяет SteamCMD, процесс сервера и перезапуск. Создайте Compose-файл, публикующий оба UDP-порта и монтирующий `savegame` и `logs`, чтобы миры переживали обновления контейнера:',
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
      text: 'Открываем UDP 15636–15637',
    },
    {
      type: 'paragraph',
      text: 'Enshrouded использует только UDP. Откройте `15636` для игрового трафика и `15637` для query-порта или оба порта диапазоном. На Ubuntu с ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-enshrouded.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Откройте порты в обоих файрволах',
      text: 'Локальный `ufw allow` не поможет, если файрвол или security group хостинг-провайдера блокирует UDP 15636–15637. Откройте оба UDP-порта и там и не пробрасывайте TCP. Сгенерируйте оба UDP-правила и строки проброса на роутере в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=enshrouded).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Настройка enshrouded_server.json',
    },
    {
      type: 'paragraph',
      text: 'При первом запуске сервер создаёт `enshrouded_server.json`. Укажите там название сервера, query-порт, число слотов, пресет сложности и группы пользователей. Файл должен быть строгим JSON — без комментариев, висячих запятых и с двойными кавычками вокруг ключей — а сервер должен быть остановлен на время замены. Соберите оба файла без синтаксических ошибок в инструментах SrvCraft:',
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
        'Проверьте логи (`docker compose logs -f enshrouded` или консоль сервера) на ошибки запуска и убедитесь, что мир загрузился.',
        'Убедитесь, что на хосте слушаются UDP-порты: `15636` игровой и настроенный `queryPort` (`15637` по умолчанию).',
        'Подключитесь из игрового клиента по `<server-ip>:15636` или найдите сервер по названию в списке серверов.',
        'Остановите сервер, скопируйте папку `savegame` в надёжное место и запустите снова, чтобы убедиться в сохранении прогресса.',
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
