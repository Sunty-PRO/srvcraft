import type { GuideContent } from '../guides';

const steamCmdCode = [
  'mkdir C:\\7dtd',
  'steamcmd +force_install_dir C:\\7dtd +login anonymous +app_update 294420 validate +quit',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  sdtd:',
  '    image: vinanrra/7dtd-server:latest',
  '    container_name: sdtd',
  '    restart: unless-stopped',
  '    ports:',
  '      - "26900:26900/tcp"',
  '      - "26900:26900/udp"',
  '      - "26901-26903:26901-26903/udp"',
  '      - "8081:8081/tcp"',
  '    environment:',
  '      START_MODE: "1"',
  '      VERSION: "stable"',
  '      TimeZone: "UTC"',
  '    volumes:',
  '      - ./7DaysToDie:/home/sdtdserver/.local/share/7DaysToDie/',
  '      - ./serverfiles:/home/sdtdserver/serverfiles/',
  '      - ./logs:/home/sdtdserver/log/',
].join('\n');

const composeRunCode = [
  'mkdir -p 7DaysToDie serverfiles logs',
  'docker compose up -d',
  'docker compose logs -f sdtd',
].join('\n');

const ufwCode = [
  "sudo ufw allow 26900/tcp comment '7DTD game TCP'",
  "sudo ufw allow 26900/udp comment '7DTD game UDP'",
  "sudo ufw allow 26901:26903/udp comment '7DTD query ports'",
  "sudo ufw allow 8081/tcp comment '7DTD telnet (restrict to admin IPs)'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const checkPortsCode = [
  "sudo ss -lunpt | grep -E '26900|26901|26902|26903|8081'",
  'docker compose logs -f sdtd',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: '7 Days to Die Dedicated Server installs through SteamCMD app `294420` and runs as `7DaysToDieServer.exe` on Windows or the Linux server binary on Linux. Players connect on TCP and UDP `26900`; the next three UDP ports (`26901–26903`) handle server queries, and Telnet (`8081`) and the Web Dashboard (`8080`) are optional admin services. This guide gets a clean first boot on Windows, Linux or Docker.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Before you start',
    },
    {
      type: 'list',
      items: [
        'A host with 2–4 vCPU and 6–8 GB RAM for a small 4–8 player server; 4+ vCPU and 8–16 GB RAM for 8K/10K maps and larger groups.',
        'SteamCMD installed and able to reach Steam content servers.',
        'TCP and UDP `26900` plus UDP `26901–26903` open on the VPS firewall and on your hosting provider firewall or security group.',
        'A valid `serverconfig.xml` in the server folder. Generate one with the SrvCraft config tool if you do not have it yet.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Option A — Windows with SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Download SteamCMD for Windows, unpack it into `C:\\steamcmd`, then install or update the dedicated server into its own folder. The same command updates the files later; `validate` repairs missing files after a patch.',
    },
    {
      type: 'code',
      filename: 'install-7dtd.bat',
      lang: 'bat',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'Place `serverconfig.xml` next to `7DaysToDieServer.exe` in `C:\\7dtd`, then launch it once from a console to verify the world loads: `7DaysToDieServer.exe -configfile=serverconfig.xml -logfile logs\\output_log.txt -dedicated`. For a repeatable launcher with optional SteamCMD updates, port reminders and crash restart, generate `start_server.bat` below.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Option B — Linux with Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'The community `vinanrra/7dtd-server` image wraps LinuxGSM, SteamCMD and backups, and works on Linux hosts where you prefer containers. Write a Compose file that publishes game, query and admin ports and mounts saves, server files and logs:',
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
      type: 'paragraph',
      text: 'Put your `serverconfig.xml` inside `./serverfiles` before the first start, and keep `ServerPort` on `26900` unless you also update the published ports in `docker-compose.yml`.',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Open TCP/UDP 26900 and UDP 26901–26903',
    },
    {
      type: 'paragraph',
      text: 'The game port is both TCP and UDP; query traffic uses three consecutive UDP ports derived from `ServerPort`. Open `26900/tcp`, `26900/udp` and `26901–26903/udp`. Only open Telnet `8081/tcp` or Web Dashboard `8080/tcp` if you use them and can restrict them to trusted IPs. On Ubuntu with ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-7dtd.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Open ports on both firewalls',
      text: 'A local `ufw allow` does not help if your hosting provider firewall or cloud security group blocks the ports. Open TCP/UDP `26900` and UDP `26901–26903` there as well, and never expose Telnet or the Web Dashboard to the public internet without a strong password and IP allowlist. Build the exact TCP/UDP rules and router forwarding rows in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=7-days-to-die).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Configure serverconfig.xml',
    },
    {
      type: 'paragraph',
      text: 'The server reads `serverconfig.xml` from its root folder. Generate a valid file with XML escaping for names, passwords and special characters, or build a matching Windows or Docker startup script:',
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
        'Check the console or logs (`logs\\output_log.txt`, `docker compose logs -f sdtd`) for startup errors and confirm the world loaded.',
        'Confirm listeners on the host: TCP/UDP `26900`, UDP `26901–26903` and TCP `8081` if Telnet is enabled.',
        'Join from the game client by IP and game port `26900`, create a character and confirm the world appears under the save name (`GameName`).',
        'Stop the server once, copy `Saves` and `GeneratedWorlds`, start it again and verify the world still loads before inviting players.',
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
      text: 'Выделенный сервер 7 Days to Die устанавливается через SteamCMD (app `294420`) и запускается как `7DaysToDieServer.exe` на Windows или Linux-бинарником на Linux. Игроки подключаются по TCP и UDP `26900`; следующие три UDP-порта (`26901–26903`) обслуживают запросы списка серверов, а Telnet (`8081`) и веб-панель (`8080`) — необязательные админ-сервисы. Гайд поможет выполнить чистый первый запуск на Windows, Linux или в Docker.',
    },
    {
      type: 'heading',
      id: 'requirements',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Хост с 2–4 vCPU и 6–8 ГБ RAM для небольшого сервера на 4–8 игроков; 4+ vCPU и 8–16 ГБ RAM для карт 8K/10K и больших групп.',
        'Установленный SteamCMD с доступом к серверам загрузки Steam.',
        'Открытые TCP и UDP `26900`, а также UDP `26901–26903` в файрволе VPS и в файрволе или security group хостинг-провайдера.',
        'Валидный `serverconfig.xml` в папке сервера. Если файла ещё нет, создайте его в генераторе конфига SrvCraft.',
      ],
    },
    {
      type: 'heading',
      id: 'windows',
      text: 'Вариант A — Windows и SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Скачайте SteamCMD для Windows, распакуйте в `C:\\steamcmd` и установите или обновите выделенный сервер в отдельную папку. Та же команда обновляет файлы позже; `validate` восстанавливает недостающие файлы после патча.',
    },
    {
      type: 'code',
      filename: 'install-7dtd.bat',
      lang: 'bat',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'Положите `serverconfig.xml` рядом с `7DaysToDieServer.exe` в `C:\\7dtd` и запустите сервер из консоли для проверки загрузки мира: `7DaysToDieServer.exe -configfile=serverconfig.xml -logfile logs\\output_log.txt -dedicated`. Для повторяемого запуска с обновлением SteamCMD, напоминанием о портах и перезапуском при сбое сгенерируйте `start_server.bat` в инструменте ниже.',
    },
    {
      type: 'heading',
      id: 'docker',
      text: 'Вариант B — Linux и Docker Compose',
    },
    {
      type: 'paragraph',
      text: 'Комьюнити-образ `vinanrra/7dtd-server` объединяет LinuxGSM, SteamCMD и бэкапы и подходит для Linux-хостов, где удобнее контейнеры. Создайте Compose-файл, публикующий игровые, query- и админ-порты и монтирующий сохранения, файлы сервера и логи:',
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
      type: 'paragraph',
      text: 'Положите `serverconfig.xml` в `./serverfiles` перед первым запуском и оставьте `ServerPort` на `26900`, если только не меняете опубликованные порты в `docker-compose.yml` одновременно.',
    },
    {
      type: 'heading',
      id: 'ports',
      text: 'Открываем TCP/UDP 26900 и UDP 26901–26903',
    },
    {
      type: 'paragraph',
      text: 'Игровой порт используется и по TCP, и по UDP; query-трафик идёт по трём последовательным UDP-портам после `ServerPort`. Откройте `26900/tcp`, `26900/udp` и `26901–26903/udp`. Telnet `8081/tcp` и веб-панель `8080/tcp` открывайте только при использовании и ограничивайте доверенными IP. На Ubuntu с ufw:',
    },
    {
      type: 'code',
      filename: 'ufw-7dtd.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Откройте порты в обоих файрволах',
      text: 'Локальный `ufw allow` не поможет, если файрвол или security group хостинг-провайдера блокирует порты. Откройте TCP/UDP `26900` и UDP `26901–26903` и там, и не выставляйте Telnet или веб-панель в интернет без надёжного пароля и списка разрешённых IP. Соберите точные правила TCP/UDP и строки проброса на роутере в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=7-days-to-die).',
    },
    {
      type: 'heading',
      id: 'config',
      text: 'Настройка serverconfig.xml',
    },
    {
      type: 'paragraph',
      text: 'Сервер читает `serverconfig.xml` из корневой папки. Сгенерируйте валидный файл с экранированием XML для названий, паролей и спецсимволов или соберите подходящий скрипт запуска для Windows или Docker:',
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
        'Проверьте консоль или логи (`logs\\output_log.txt`, `docker compose logs -f sdtd`) на ошибки запуска и убедитесь, что мир загрузился.',
        'Убедитесь, что на хосте слушаются порты: TCP/UDP `26900`, UDP `26901–26903` и TCP `8081`, если включён Telnet.',
        'Подключитесь из игрового клиента по IP и игровому порту `26900`, создайте персонажа и проверьте, что мир появился под именем сохранения (`GameName`).',
        'Остановите сервер, скопируйте `Saves` и `GeneratedWorlds`, запустите снова и убедитесь, что мир загружается, прежде чем звать игроков.',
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
