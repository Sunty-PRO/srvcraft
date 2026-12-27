import type { GuideContent } from '../guides';

const installJavaCode = [
  'sudo apt update',
  'sudo apt install -y wget apt-transport-https gpg',
  'wget -qO- https://packages.adoptium.net/artifactory/api/gpg/key/public | sudo gpg --dearmor -o /usr/share/keyrings/adoptium.gpg',
  'echo "deb [signed-by=/usr/share/keyrings/adoptium.gpg] https://packages.adoptium.net/artifactory/deb $(. /etc/os-release && echo "$VERSION_CODENAME") main" | sudo tee /etc/apt/sources.list.d/adoptium.list',
  'sudo apt update',
  'sudo apt install -y temurin-21-jre',
  'java -version',
].join('\n');

const createUserCode = [
  'sudo useradd --system --create-home --home-dir /opt/minecraft --shell /usr/sbin/nologin minecraft',
  'sudo -u minecraft mkdir -p /opt/minecraft/plugins',
  '# Upload the Paper JAR from papermc.io, then move it into place:',
  'sudo mv ~/paper.jar /opt/minecraft/paper.jar',
  'sudo chown minecraft:minecraft /opt/minecraft/paper.jar',
].join('\n');

const eulaCode = [
  "sudo -u minecraft tee /opt/minecraft/eula.txt > /dev/null <<'EOF'",
  'eula=true',
  'EOF',
].join('\n');

const systemdUnitCode = [
  '[Unit]',
  'Description=Minecraft Java Server (Paper)',
  'After=network-online.target',
  'Wants=network-online.target',
  '',
  '[Service]',
  'User=minecraft',
  'Group=minecraft',
  'WorkingDirectory=/opt/minecraft',
  'ExecStart=/usr/bin/java -Xms3G -Xmx3G -XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 -jar /opt/minecraft/paper.jar --nogui',
  'Restart=on-failure',
  'RestartSec=10',
  'SuccessExitStatus=143',
  'LimitNOFILE=65536',
  'NoNewPrivileges=true',
  'PrivateTmp=true',
  '',
  '[Install]',
  'WantedBy=multi-user.target',
].join('\n');

const systemctlCode = [
  'sudo systemctl daemon-reload',
  'sudo systemctl enable --now minecraft',
  'sudo systemctl status minecraft',
  'sudo journalctl -u minecraft -f',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  minecraft:',
  '    image: itzg/minecraft-server:latest',
  '    container_name: minecraft',
  '    ports:',
  '      - "25565:25565/tcp"',
  '    environment:',
  '      EULA: "TRUE"',
  '      TYPE: "PAPER"',
  '      VERSION: "1.21.4"',
  '      MEMORY: "3G"',
  '      SERVER_NAME: "SrvCraft Minecraft"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./data:/data',
  '    restart: unless-stopped',
  '    stop_grace_period: 30s',
].join('\n');

const dockerStartCode = [
  'mkdir -p ~/minecraft && cd ~/minecraft',
  '# save the compose file as docker-compose.yml, then:',
  'docker compose up -d',
  'docker compose logs -f minecraft',
].join('\n');

const ufwCode = [
  "sudo ufw allow OpenSSH",
  "sudo ufw allow 25565/tcp comment 'Minecraft Java'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const verifyCode = [
  'sudo ss -tulpn | grep 25565',
  '# Run from your PC or another host:',
  'nc -vz -w 5 <SERVER_IP> 25565',
  '# Follow the server log while a player joins:',
  'sudo journalctl -u minecraft -f',
].join('\n');

const windowsInstallCode = [
  'mkdir C:\\Servers\\Minecraft',
  '# Install Eclipse Temurin 21 (x64) from adoptium.net, then verify:',
  'java -version',
  '# Put paper.jar and eula.txt (eula=true) in C:\\Servers\\Minecraft',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'cd /d C:\\Servers\\Minecraft',
  'java -Xms2G -Xmx2G -XX:+UseG1GC -jar paper.jar --nogui',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Minecraft Java 25565" -Direction Inbound -Protocol TCP -LocalPort 25565 -Action Allow',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'A reliable Minecraft Java server on Linux comes down to four things: enough CPU and RAM for your player count, a supported Java 21 runtime, a non-root service user and one clean startup method. This guide sets up Paper with either native systemd or the itzg/minecraft-server Docker image, opens TCP 25565 and verifies the server from outside the VPS.',
    },
    {
      type: 'heading',
      id: 'hardware-sizing',
      text: '1. Size RAM and CPU before installing',
    },
    {
      type: 'paragraph',
      text: 'Minecraft is mostly single-thread heavy: chunk ticking, mob AI, redstone and world generation all depend on one fast core, while a few extra cores help with async chunk I/O, networking and garbage collection. RAM should be sized so the JVM heap plus roughly 1–1.5 GB for the OS, JVM overhead and off-heap structures fits comfortably inside the VPS.',
    },
    {
      type: 'list',
      items: [
        '2 GB RAM / 2 vCPU: 1–4 friends on vanilla or lightly modded Paper, view-distance 7–8, -Xmx around 1.5 GB.',
        '4 GB RAM / 2 vCPU: 5–10 players on Paper with a few plugins, -Xmx around 2.5–3 GB.',
        '8 GB RAM / 4 vCPU: 10–25 players, larger view-distance or several plugins, -Xmx around 5–6 GB.',
        '16 GB RAM / 4+ vCPU: public or modpack servers; still avoid assigning every gigabyte to -Xmx, because the OS needs headroom for page cache and the JVM itself.',
        'Storage: any SSD/NVMe with 10–20 GB free for Paper, plugins and world growth. Avoid slow network storage for the world folder.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Keep -Xms equal to -Xmx',
      text: 'Set `-Xms` and `-Xmx` to the same value so the heap does not repeatedly resize during play. Never allocate all host RAM to the heap: leave at least 1 GB for the system and JVM internal memory, or the server will be killed by the Linux OOM killer.',
    },
    {
      type: 'heading',
      id: 'java-21',
      text: '2. Install Eclipse Temurin Java 21 on Ubuntu/Debian',
    },
    {
      type: 'paragraph',
      text: 'Paper 1.21+ requires Java 21. Install Eclipse Temurin 21 from Adoptium’s official APT repository instead of distribution packages that may still point at Java 17. The JRE is sufficient to run the server; install `temurin-21-jdk` only if you plan to profile or build plugins.',
    },
    {
      type: 'code',
      filename: 'install-java21.sh',
      lang: 'bash',
      code: installJavaCode,
    },
    {
      type: 'paragraph',
      text: '`java -version` should print `openjdk version "21..."` with Temurin in the output. If another Java appears, point the systemd unit or start script directly at `/usr/lib/jvm/temurin-21-jre-amd64/bin/java` instead of relying on the default `java` alternative.',
    },
    {
      type: 'heading',
      id: 'non-root-user',
      text: '3. Create a non-root minecraft user and install Paper',
    },
    {
      type: 'paragraph',
      text: 'Run the server as a dedicated, unprivileged system user so a plugin exploit or a bad command cannot read the rest of the host. Download the latest Paper JAR from papermc.io/downloads/paper, upload it to the VPS and place it in `/opt/minecraft/paper.jar`. Rename it to a fixed name so your service unit never changes when you update Paper.',
    },
    {
      type: 'code',
      filename: 'create-user.sh',
      lang: 'bash',
      code: createUserCode,
    },
    {
      type: 'code',
      filename: 'eula.txt',
      lang: 'text',
      code: eulaCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'EULA and file ownership',
      text: 'Setting `eula=true` means you accept the Minecraft EULA. Every file the server writes must stay owned by `minecraft`; if you copy files as root later, run `sudo chown -R minecraft:minecraft /opt/minecraft` or the server will fail to save the world.',
    },
    {
      type: 'heading',
      id: 'systemd-service',
      text: '4. Option A — run Paper with a systemd service',
    },
    {
      type: 'paragraph',
      text: 'A systemd unit restarts the server after crashes, starts it at boot and gives you logs through `journalctl`. Replace `-Xms3G -Xmx3G` with the heap size you chose for your host; the rest of the flags below are a compact G1GC baseline suitable for small and medium servers.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/minecraft.service',
      lang: 'ini',
      code: systemdUnitCode,
    },
    {
      type: 'code',
      filename: 'systemctl',
      lang: 'bash',
      code: systemctlCode,
    },
    {
      type: 'paragraph',
      text: 'Wait for `Done (...)! For help, type "help"` in the journal, then join with your Minecraft client using the VPS public IP and port 25565. To update Paper later, stop the service, replace `/opt/minecraft/paper.jar`, keep ownership on `minecraft` and start it again.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: '5. Option B — Docker Compose with itzg/minecraft-server',
    },
    {
      type: 'paragraph',
      text: 'The `itzg/minecraft-server` image downloads Paper on first boot, handles `eula.txt`, maps memory settings and stores the whole server in `/data`. Use it when you prefer repeatable containers and easy image updates. Pin `VERSION` to a specific release such as `1.21.4` and test plugin updates on a copy before changing it.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'deploy.sh',
      lang: 'bash',
      code: dockerStartCode,
    },
    {
      type: 'paragraph',
      text: 'The container creates `./data` with `server.properties`, `world/`, `plugins/` and Paper configuration files. Back up that folder on a schedule and keep it mounted outside the container so `docker compose pull && docker compose up -d` preserves the world.',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Pick one deployment method',
      text: 'Do not run both the systemd service and the Docker container against the same port or world folder. Stop and disable one method before switching to the other, and check with `ss -tulpn | grep 25565` that only one process owns the port.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: '6. Open TCP 25565 with ufw',
    },
    {
      type: 'paragraph',
      text: 'Minecraft Java uses TCP 25565 for game traffic. Allow SSH first so you do not lock yourself out, then allow 25565/tcp. If your VPS provider has an external firewall or security group, open the same TCP port there as well. Plan matching ufw, firewalld, iptables, Windows PowerShell or router rules with the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=minecraft).',
    },
    {
      type: 'code',
      filename: 'ufw-minecraft.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: '7. Verify reachability before inviting players',
    },
    {
      type: 'paragraph',
      text: 'Check that Java is listening on 25565, test the TCP handshake from outside the VPS and watch the console while your client connects. If the port is open locally but not from the internet, the provider firewall or a NAT/security group is dropping traffic before it reaches ufw.',
    },
    {
      type: 'code',
      filename: 'verify-server.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'server-status',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Check the right port and protocol',
      text: 'Minecraft Java uses TCP, not UDP. Bedrock Edition uses UDP 19132, so do not confuse tutorials for Bedrock when configuring a Java server. If a status checker cannot see the server, confirm the port, the public IP and that the server has finished generating its first world.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '8. Windows setup: Java 21, paper.jar and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, install Eclipse Temurin 21 (Adoptium) x64, create `C:\\Servers\\Minecraft`, download the Paper JAR from papermc.io and set `eula=true` in `eula.txt`. Run the server from a `.bat` file so the heap flags and working directory stay consistent; use the [Minecraft Startup Script Generator](/en/minecraft/start-script/) and choose Windows for `start.bat`.',
    },
    {
      type: 'code',
      filename: 'install-minecraft.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Use this 2-column table to locate the same config, plugin and world paths on a Linux VPS and on Windows:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Server files: `/opt/minecraft/`', 'Server files: `C:\\Servers\\Minecraft\\`'],
        ['Config: `/opt/minecraft/server.properties`', 'Config: `C:\\Servers\\Minecraft\\server.properties`'],
        ['World save: `/opt/minecraft/world/`', 'World save: `C:\\Servers\\Minecraft\\world\\`'],
        ['Plugins: `/opt/minecraft/plugins/`', 'Plugins: `C:\\Servers\\Minecraft\\plugins\\`'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open TCP 25565 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=minecraft).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '9. Deployment checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Choose heap size from your host RAM and player count, and keep `-Xms` equal to `-Xmx`.',
        'Install Temurin 21 and confirm `java -version` reports Java 21.',
        'Run Paper as the `minecraft` user with `eula=true` and correct ownership in `/opt/minecraft`.',
        'Use either the systemd unit or the Docker Compose stack, not both on the same port.',
        'Allow TCP 25565 in ufw and in the provider firewall, then test from an external machine.',
        'Join with the normal Minecraft client, confirm the world loads and check the logs for warnings.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Надёжный сервер Minecraft Java на Linux держится на четырёх вещах: достаточных CPU и RAM под число игроков, поддерживаемой среде Java 21, отдельном непривилегированном пользователе и одном понятном способе запуска. В этом руководстве мы настроим Paper через systemd или Docker-образ itzg/minecraft-server, откроем TCP 25565 и проверим сервер снаружи VPS.',
    },
    {
      type: 'heading',
      id: 'hardware-sizing',
      text: '1. Рассчитайте RAM и CPU до установки',
    },
    {
      type: 'paragraph',
      text: 'Minecraft в основном нагружает одно ядро: тики чанков, ИИ мобов, редстоун и генерация мира зависят от быстрого ядра, а дополнительные ядра помогают с асинхронным вводом-выводом чанков, сетью и сборкой мусора. RAM подбирайте так, чтобы heap JVM плюс примерно 1–1,5 ГБ на ОС, накладные расходы JVM и внехиповые структуры комфортно помещались в память VPS.',
    },
    {
      type: 'list',
      items: [
        '2 ГБ RAM / 2 vCPU: 1–4 друга на ванильном или слегка модифицированном Paper, view-distance 7–8, -Xmx около 1,5 ГБ.',
        '4 ГБ RAM / 2 vCPU: 5–10 игроков на Paper с несколькими плагинами, -Xmx около 2,5–3 ГБ.',
        '8 ГБ RAM / 4 vCPU: 10–25 игроков, увеличенный view-distance или больше плагинов, -Xmx около 5–6 ГБ.',
        '16 ГБ RAM / 4+ vCPU: публичные серверы или модпаки; всё равно не отдавайте весь объём под -Xmx, ОС нужен запас под кэш страниц и саму JVM.',
        'Диск: SSD/NVMe с 10–20 ГБ свободного места под Paper, плагины и рост мира. Не размещайте папку мира на медленном сетевом хранилище.',
      ],
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Держите -Xms равным -Xmx',
      text: 'Задавайте `-Xms` и `-Xmx` одинаковыми, чтобы heap не перестраивался во время игры. Никогда не отдавайте под heap всю память хоста: оставляйте минимум 1 ГБ системе и внутренним структурам JVM, иначе сервер убьёт OOM-killer Linux.',
    },
    {
      type: 'heading',
      id: 'java-21',
      text: '2. Установите Eclipse Temurin Java 21 на Ubuntu/Debian',
    },
    {
      type: 'paragraph',
      text: 'Paper 1.21+ требует Java 21. Установите Eclipse Temurin 21 из официального APT-репозитория Adoptium, а не из пакетов дистрибутива, которые могут всё ещё указывать на Java 17. Для запуска сервера достаточно JRE; ставьте `temurin-21-jdk`, только если планируете профилировать или собирать плагины.',
    },
    {
      type: 'code',
      filename: 'install-java21.sh',
      lang: 'bash',
      code: installJavaCode,
    },
    {
      type: 'paragraph',
      text: '`java -version` должна показать `openjdk version "21..."` с упоминанием Temurin. Если запускается другая Java, укажите в systemd-юните или скрипте запуска прямой путь `/usr/lib/jvm/temurin-21-jre-amd64/bin/java`, а не полагайтесь на альтернативу `java` по умолчанию.',
    },
    {
      type: 'heading',
      id: 'non-root-user',
      text: '3. Создайте пользователя minecraft и установите Paper',
    },
    {
      type: 'paragraph',
      text: 'Запускайте сервер от отдельного непривилегированного системного пользователя, чтобы уязвимость плагина или ошибочная команда не дали доступ ко всему хосту. Скачайте свежий JAR Paper с papermc.io/downloads/paper, загрузите его на VPS и положите в `/opt/minecraft/paper.jar`. Используйте постоянное имя, чтобы systemd-юнит не приходилось менять при обновлении Paper.',
    },
    {
      type: 'code',
      filename: 'create-user.sh',
      lang: 'bash',
      code: createUserCode,
    },
    {
      type: 'code',
      filename: 'eula.txt',
      lang: 'text',
      code: eulaCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'EULA и владелец файлов',
      text: 'Значение `eula=true` означает согласие с EULA Minecraft. Все файлы, которые создаёт сервер, должны принадлежать пользователю `minecraft`; если позже копируете файлы от root, выполните `sudo chown -R minecraft:minecraft /opt/minecraft`, иначе сервер не сможет сохранить мир.',
    },
    {
      type: 'heading',
      id: 'systemd-service',
      text: '4. Вариант A — запуск Paper через systemd',
    },
    {
      type: 'paragraph',
      text: 'Systemd-юнит перезапускает сервер после падений, стартует его при загрузке и отдаёт логи через `journalctl`. Замените `-Xms3G -Xmx3G` на выбранный размер heap для вашего хоста; остальные флаги ниже — компактная база G1GC для небольших и средних серверов.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/minecraft.service',
      lang: 'ini',
      code: systemdUnitCode,
    },
    {
      type: 'code',
      filename: 'systemctl',
      lang: 'bash',
      code: systemctlCode,
    },
    {
      type: 'paragraph',
      text: 'Дождитесь в журнале строки `Done (...)! For help, type "help"`, затем подключитесь клиентом Minecraft по публичному IP VPS и порту 25565. Чтобы позже обновить Paper, остановите сервис, замените `/opt/minecraft/paper.jar`, сохраните владельца `minecraft` и запустите сервис снова.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: '5. Вариант B — Docker Compose с itzg/minecraft-server',
    },
    {
      type: 'paragraph',
      text: 'Образ `itzg/minecraft-server` скачивает Paper при первом запуске, сам создаёт `eula.txt`, применяет настройки памяти и хранит весь сервер в `/data`. Используйте его, если нужны повторяемые контейнеры и простое обновление образа. Закрепите `VERSION` на конкретном релизе вроде `1.21.4` и проверяйте обновления плагинов на копии.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'code',
      filename: 'deploy.sh',
      lang: 'bash',
      code: dockerStartCode,
    },
    {
      type: 'paragraph',
      text: 'Контейнер создаёт `./data` с `server.properties`, `world/`, `plugins/` и конфигами Paper. Делайте резервные копии этой папки по расписанию и держите её на хосте вне контейнера, чтобы `docker compose pull && docker compose up -d` сохранял мир.',
    },
    {
      type: 'toolCard',
      toolSlug: 'start-script',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Выберите один способ запуска',
      text: 'Не запускайте одновременно systemd-сервис и Docker-контейнер с одним портом или папкой мира. Остановите и отключите один способ перед переходом на другой и проверьте через `ss -tulpn | grep 25565`, что порт занимает только один процесс.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: '6. Откройте TCP 25565 через ufw',
    },
    {
      type: 'paragraph',
      text: 'Minecraft Java использует TCP 25565 для игрового трафика. Сначала разрешите SSH, чтобы не потерять доступ, затем откройте 25565/tcp. Если у вашего VPS есть внешний файрвол или security group, откройте тот же TCP-порт и там. Соберите подходящие правила для ufw, firewalld, iptables, Windows PowerShell или роутера в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=minecraft).',
    },
    {
      type: 'code',
      filename: 'ufw-minecraft.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: '7. Проверьте доступность до приглашения игроков',
    },
    {
      type: 'paragraph',
      text: 'Убедитесь, что Java слушает 25565, проверьте TCP-соединение снаружи VPS и следите за консолью в момент подключения клиента. Если порт открыт локально, но недоступен из интернета, трафик режет внешний файрвол провайдера или security group до попадания в ufw.',
    },
    {
      type: 'code',
      filename: 'verify-server.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'server-status',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Проверяйте правильный порт и протокол',
      text: 'Minecraft Java использует TCP, а не UDP. Bedrock Edition использует UDP 19132, поэтому не путайте инструкции для Bedrock при настройке Java-сервера. Если чекер статуса не видит сервер, проверьте порт, публичный IP и то, что сервер закончил генерацию первого мира.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '8. Настройка на Windows: Java 21, paper.jar и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows установите Eclipse Temurin 21 (Adoptium) x64, создайте папку `C:\\Servers\\Minecraft`, скачайте JAR Paper с papermc.io и укажите `eula=true` в `eula.txt`. Запускайте сервер из `.bat`, чтобы флаги heap и рабочая папка не менялись; используйте [генератор скрипта запуска Minecraft](/ru/minecraft/start-script/) и выберите Windows для `start.bat`.',
    },
    {
      type: 'code',
      filename: 'install-minecraft.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Сравните пути к конфигам, плагинам и миру на Linux VPS и в Windows в компактной таблице:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Файлы сервера: `/opt/minecraft/`', 'Файлы сервера: `C:\\Servers\\Minecraft\\`'],
        ['Конфиг: `/opt/minecraft/server.properties`', 'Конфиг: `C:\\Servers\\Minecraft\\server.properties`'],
        ['Мир: `/opt/minecraft/world/`', 'Мир: `C:\\Servers\\Minecraft\\world\\`'],
        ['Плагины: `/opt/minecraft/plugins/`', 'Плагины: `C:\\Servers\\Minecraft\\plugins\\`'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте TCP 25565 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=minecraft).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '9. Чек-лист развёртывания',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Выберите размер heap по RAM хоста и числу игроков и держите `-Xms` равным `-Xmx`.',
        'Установите Temurin 21 и убедитесь, что `java -version` показывает Java 21.',
        'Запускайте Paper от пользователя `minecraft` с `eula=true` и правильным владельцем файлов в `/opt/minecraft`.',
        'Используйте либо systemd-юнит, либо Docker Compose, но не оба сразу на одном порту.',
        'Разрешите TCP 25565 в ufw и в файрволе провайдера, затем проверьте подключение с внешней машины.',
        'Подключитесь обычным клиентом Minecraft, убедитесь, что мир загружается, и проверьте логи на предупреждения.',
      ],
    },
  ],
};

export default content;
