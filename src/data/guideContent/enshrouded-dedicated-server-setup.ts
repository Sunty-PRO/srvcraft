import type { GuideContent } from '../guides';

const steamCmdWindowsCode = [
  'mkdir C:\\Servers\\Enshrouded',
  'steamcmd.exe +force_install_dir C:\\Servers\\Enshrouded +login anonymous +app_update 2278520 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'cd /d C:\\Servers\\Enshrouded',
  'enshrouded_server.exe',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Enshrouded UDP 15636-15637" -Direction Inbound -Protocol UDP -LocalPort 15636-15637 -Action Allow',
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
      text: 'Option A — Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `2278520` into `C:\\Servers\\Enshrouded`. You can also install Enshrouded Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. Install the Visual C++ Redistributable 2015–2022 x64 if `enshrouded_server.exe` exits with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`. Generate `start_server.bat` in the [Enshrouded Startup Script Generator](/en/enshrouded/start-script-generator/) (choose the Windows `.bat` tab) and keep `enshrouded_server.json` next to the executable.',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Compare the Linux and Windows paths for server files, config, savegame and logs:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Server files: `/home/enshrouded/enshrouded-server/`', 'Server files: `C:\\Servers\\Enshrouded\\`'],
        [
          'Config: `~/enshrouded-server/enshrouded_server.json`',
          'Config: `C:\\Servers\\Enshrouded\\enshrouded_server.json`',
        ],
        [
          'Savegame: `~/enshrouded-server/savegame/` (Docker: `/opt/enshrouded/savegame`)',
          'Savegame: `C:\\Servers\\Enshrouded\\savegame\\`',
        ],
        ['Logs: `~/enshrouded-server/logs/`', 'Logs: `C:\\Servers\\Enshrouded\\logs\\`'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open UDP 15636–15637 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=enshrouded).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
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
      text: 'Вариант A — настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `2278520` в `C:\\Servers\\Enshrouded`. Также можно установить Enshrouded Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Установите Visual C++ Redistributable 2015–2022 x64, если `enshrouded_server.exe` завершается с ошибкой об отсутствии `VCRUNTIME140.dll` или `MSVCP140.dll`. Сгенерируйте `start_server.bat` в [генераторе скрипта запуска Enshrouded](/ru/enshrouded/start-script-generator/) (вкладка Windows `.bat`) и храните `enshrouded_server.json` рядом с исполняемым файлом.',
    },
    {
      type: 'code',
      filename: 'install-enshrouded.bat',
      lang: 'bat',
      code: steamCmdWindowsCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Сравните пути Linux и Windows для файлов сервера, конфига, сохранений и логов:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Файлы сервера: `/home/enshrouded/enshrouded-server/`', 'Файлы сервера: `C:\\Servers\\Enshrouded\\`'],
        [
          'Конфиг: `~/enshrouded-server/enshrouded_server.json`',
          'Конфиг: `C:\\Servers\\Enshrouded\\enshrouded_server.json`',
        ],
        [
          'Сохранения: `~/enshrouded-server/savegame/` (Docker: `/opt/enshrouded/savegame`)',
          'Сохранения: `C:\\Servers\\Enshrouded\\savegame\\`',
        ],
        ['Логи: `~/enshrouded-server/logs/`', 'Логи: `C:\\Servers\\Enshrouded\\logs\\`'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 15636–15637 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=enshrouded).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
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
