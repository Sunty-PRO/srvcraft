import type { GuideContent } from '../guides';

const adoptiumRepoSetup = [
  'sudo apt update',
  'sudo apt install -y wget apt-transport-https gpg',
  'wget -qO - https://packages.adoptium.net/artifactory/api/gpg/key/public | gpg --dearmor | sudo tee /etc/apt/trusted.gpg.d/adoptium.gpg > /dev/null',
  'echo "deb https://packages.adoptium.net/artifactory/deb $(awk -F= \'/^VERSION_CODENAME/{print$2}\' /etc/os-release) main" | sudo tee /etc/apt/sources.list.d/adoptium.list',
  'sudo apt update',
].join('\n');

const installJavaCode = [
  adoptiumRepoSetup,
  'sudo apt install -y temurin-25-jre',
  'java -version',
].join('\n');

const installJavaLegacyCode = [
  adoptiumRepoSetup,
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
  'ExecStart=/usr/bin/java -Xms6G -Xmx6G -XX:+AlwaysPreTouch -XX:+DisableExplicitGC -XX:+PerfDisableSharedMem -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1HeapRegionSize=8M -XX:G1MaxNewSizePercent=40 -XX:G1MixedGCCountTarget=4 -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1NewSizePercent=30 -XX:G1RSetUpdatingPauseTimePercent=5 -XX:G1ReservePercent=20 -XX:InitiatingHeapOccupancyPercent=15 -XX:MaxTenuringThreshold=1 -XX:SurvivorRatio=32 -XX:+UseCompactObjectHeaders -Dusing.aikars.flags=https://mcflags.emc.gs -Daikars.new.flags=true -jar /opt/minecraft/paper.jar --nogui',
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
  '# PaperMC recommends 6-10 GB RAM even for a small server; lower MEMORY only for tests.',
  '# Legacy Paper 1.20-1.21.11 (Java 21): use image itzg/minecraft-server:java21 and VERSION "1.21.11".',
  'services:',
  '  minecraft:',
  '    image: itzg/minecraft-server:java25',
  '    container_name: minecraft',
  '    ports:',
  '      - "25565:25565/tcp"',
  '    environment:',
  '      EULA: "TRUE"',
  '      TYPE: "PAPER"',
  '      VERSION: "LATEST"',
  '      SERVER_PORT: "25565"',
  '      MEMORY: "6G"',
  '      USE_AIKAR_FLAGS: "true"',
  '      ENABLE_WHITELIST: "true"',
  '      MOTD: "SrvCraft Minecraft"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./data:/data',
  '    restart: unless-stopped',
  '    # itzg STOP_DURATION defaults to 60s; 90s leaves time for the final save.',
  '    stop_grace_period: 90s',
].join('\n');

const dockerStartCode = [
  'mkdir -p ~/minecraft && cd ~/minecraft',
  '# save the compose file as docker-compose.yml, then:',
  'docker compose up -d',
  'docker compose logs -f minecraft',
].join('\n');

const dockerBackupCode = [
  'cd ~/minecraft',
  '# Send in the server console (or via RCON):',
  '#   save-all flush',
  '#   stop',
  '# Wait until the container has exited cleanly, then archive ./data offline:',
  'docker compose stop',
  'mkdir -p backups',
  'tar -czf "backups/minecraft-$(date +%F-%H%M).tar.gz" ./data',
  'docker compose up -d',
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
  '@echo off',
  'setlocal',
  'mkdir C:\\Servers\\Minecraft 2>nul',
  'where java >nul 2>nul',
  'if errorlevel 1 (',
  '  echo Install Eclipse Temurin 25 JRE x64 for Paper 26.1+: https://adoptium.net/temurin/releases/?version=25',
  '  echo Legacy Paper 1.20-1.21.11 needs Eclipse Temurin 21 instead: https://adoptium.net/temurin/releases/?version=21',
  '  echo Never install a -headless Java package.',
  '  exit /b 1',
  ')',
  'java -version',
  'echo Put paper.jar and eula.txt (eula=true) in C:\\Servers\\Minecraft',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'setlocal EnableExtensions',
  'cd /d C:\\Servers\\Minecraft',
  '',
  'where java >nul 2>nul',
  'if errorlevel 1 (',
  '  echo Java was not found in PATH. Install Eclipse Temurin 25 JRE x64: https://adoptium.net/temurin/releases/?version=25',
  '  echo Then close and reopen this window.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'set "JAVA_MAJOR="',
  'for /f "tokens=3" %%V in (\'java -version 2^>^&1 ^| findstr /i "version"\') do if not defined JAVA_MAJOR set "JAVA_MAJOR=%%~V"',
  'for /f "tokens=1 delims=." %%A in ("%JAVA_MAJOR%") do set "JAVA_MAJOR=%%A"',
  'if not defined JAVA_MAJOR (',
  '  echo Could not detect the Java version. Run "java -version" in this window.',
  '  pause',
  '  exit /b 1',
  ')',
  'if %JAVA_MAJOR% LSS 25 (',
  '  echo Paper 26.1+ requires Java 25, but this window is using Java %JAVA_MAJOR%.',
  '  echo Install Eclipse Temurin 25 JRE x64: https://adoptium.net/temurin/releases/?version=25',
  '  echo Legacy Paper 1.20-1.21.11 needs Java 21: lower this check to 21 and remove -XX:+UseCompactObjectHeaders.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'if not exist "paper.jar" (',
  '  echo paper.jar was not found in %cd%. Download Paper from https://papermc.io/downloads/paper',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'REM 6 GB heap fits an 8 GB PC; PaperMC recommends 6-10 GB RAM even for small servers.',
  'REM Lower -Xms/-Xmx together only for a short test. Legacy Paper 1.20-1.21.11: use Java 21 and remove -XX:+UseCompactObjectHeaders.',
  'java -Xms6G -Xmx6G -XX:+AlwaysPreTouch -XX:+DisableExplicitGC -XX:+PerfDisableSharedMem -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1HeapRegionSize=8M -XX:G1MaxNewSizePercent=40 -XX:G1MixedGCCountTarget=4 -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1NewSizePercent=30 -XX:G1RSetUpdatingPauseTimePercent=5 -XX:G1ReservePercent=20 -XX:InitiatingHeapOccupancyPercent=15 -XX:MaxTenuringThreshold=1 -XX:SurvivorRatio=32 -XX:+UseCompactObjectHeaders -Dusing.aikars.flags=https://mcflags.emc.gs -Daikars.new.flags=true -jar paper.jar --nogui',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Minecraft Java 25565" -Direction Inbound -Protocol TCP -LocalPort 25565 -Action Allow',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'A reliable Minecraft Java server on Linux comes down to four things: enough CPU and RAM for your player count, a supported Java runtime (Java 25 for Paper 26.1+, or Java 21 for legacy Paper 1.20–1.21.11), a non-root service user and one clean startup method. This guide sets up Paper with either native systemd or the itzg/minecraft-server Docker image, opens TCP 25565 and verifies the server from outside the VPS.',
    },
    {
      type: 'heading',
      id: 'hardware-sizing',
      text: '1. Size RAM and CPU before installing',
    },
    {
      type: 'paragraph',
      text: 'Minecraft is mostly single-thread heavy: chunk ticking, mob AI, redstone and world generation all depend on one fast core, while a few extra cores help with async chunk I/O, networking and garbage collection. PaperMC recommends at least 6–10 GB RAM even for small servers, and RAM should be sized so the JVM heap plus roughly 1–1.5 GB for the OS, JVM overhead and off-heap structures fits comfortably inside the VPS.',
    },
    {
      type: 'list',
      items: [
        '2 GB RAM / 2 vCPU: smoke test only for 1–4 friends; view-distance 7–8, -Xmx around 1 G, not a long-term public server.',
        '4 GB RAM / 2 vCPU: small private Paper server with a few plugins, -Xmx around 2.5 GB (below PaperMC’s 6–10 GB baseline).',
        '8 GB RAM / 4 vCPU: recommended small/medium Paper baseline for 10–25 players, -Xmx around 6.5 GB.',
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
      id: 'java-25',
      text: '2. Install Eclipse Temurin Java 25 on Ubuntu/Debian',
    },
    {
      type: 'paragraph',
      text: 'Paper 26.1+ requires Java 25. Legacy Paper 1.20–1.21.11 requires Java 21. Install Eclipse Temurin 25 from Adoptium’s official APT repository instead of distribution packages that may still point at Java 17 or 21. Use `temurin-25-jre` for Paper 26.1+ or `temurin-21-jre` for legacy Paper; the JRE is sufficient to run the server, and install the JDK only if you plan to profile or build plugins.',
    },
    {
      type: 'code',
      filename: 'install-java25.sh',
      lang: 'bash',
      code: installJavaCode,
    },
    {
      type: 'paragraph',
      text: 'For legacy Paper 1.20–1.21.11, install Java 21 from the same Adoptium repository instead:',
    },
    {
      type: 'code',
      filename: 'install-java21-legacy.sh',
      lang: 'bash',
      code: installJavaLegacyCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Never install -headless Java packages',
      text: 'Install `temurin-25-jre` (or `temurin-21-jre` for legacy Paper) — never a `-headless` package such as `openjdk-25-jre-headless`. Minecraft may fail at startup because classes from the desktop/AWT modules are missing even when you launch with `--nogui`.',
    },
    {
      type: 'paragraph',
      text: '`java -version` should print `openjdk version "25..."` with Temurin in the output (or `"21..."` for legacy Paper). If another Java appears, point the systemd unit or start script directly at `/usr/lib/jvm/temurin-25-jre-amd64/bin/java` (or `temurin-21-jre-amd64` for legacy) instead of relying on the default `java` alternative.',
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
      text: 'A systemd unit restarts the server after crashes, starts it at boot and gives you logs through `journalctl`. Replace `-Xms6G -Xmx6G` with the heap size you chose for your host (recommended RAM minus 1–1.5 GB; PaperMC recommends 6–10 GB RAM even for small servers, and lower values are only for tests). The flags below are PaperMC’s current single-profile Aikar G1GC settings for Paper 26.1+ on Java 25, including `-XX:+UseCompactObjectHeaders`; on legacy Paper 1.20–1.21.11 with Java 21, remove only `-XX:+UseCompactObjectHeaders`.',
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
      text: 'The `itzg/minecraft-server` image downloads Paper on first boot, handles `eula.txt`, maps memory settings and stores the whole server in `/data`. Use it when you prefer repeatable containers and easy image updates. The `java25` tag bundles Java 25 for Paper 26.1+; for legacy Paper 1.20–1.21.11 use `itzg/minecraft-server:java21`. `LATEST` follows the newest Paper build, or pin `VERSION` to a concrete release such as `26.3` for the current Java 25 line, or `1.21.11` for legacy Paper on Java 21, and test plugin updates on a copy before changing it. `MOTD` sets the message of the day shown in the server list; `SERVER_NAME` is a different property and not the MOTD. `MEMORY: "6G"` matches PaperMC’s 6–10 GB recommendation, and `USE_AIKAR_FLAGS: "true"` enables PaperMC’s current G1GC profile — lower `MEMORY` only for short tests. Keep `SERVER_PORT` and the port mapping aligned with `server-port` in `server.properties` — the internal container port must match `server-port`.',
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
      text: 'The container creates `./data` with `server.properties`, `world/`, `plugins/` and Paper configuration files. Back up that folder on a schedule and keep it mounted outside the container so `docker compose pull && docker compose up -d` preserves the world. Before archiving `./data`, flush and stop the server cleanly: run `save-all flush` and then `stop` in the server console (or over RCON), wait for the container to exit, and only then create the archive while the server is offline. `stop_grace_period: 90s` gives the JVM time to finish saving — itzg’s default `STOP_DURATION` is 60 seconds, so the Docker grace period must be at least that long to avoid SIGKILL during save.',
    },
    {
      type: 'code',
      filename: 'backup-minecraft.sh',
      lang: 'bash',
      code: dockerBackupCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Test your backups',
      text: 'After creating an archive, check that it extracts cleanly and contains `world/`, `server.properties` and `plugins/`. Restore into a separate folder first so a corrupt backup does not overwrite the live world.',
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
      text: '8. Windows setup: Java 25, paper.jar and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, install Eclipse Temurin 25 (Adoptium) x64 for Paper 26.1+ — or Temurin 21 for legacy Paper 1.20–1.21.11 — create `C:\\Servers\\Minecraft`, download the Paper JAR from papermc.io, rename it to `paper.jar` and set `eula=true` in `eula.txt`. Do not install `-headless` Java builds. Run the server from a `.bat` file so the heap flags and working directory stay consistent: the example `start.bat` checks `java -version` (refusing Java below 25), uses a 6 GB heap (fits an 8 GB PC; lower only for tests) and PaperMC’s current Aikar flags including `-XX:+UseCompactObjectHeaders`. For legacy Paper 1.20–1.21.11 on Java 21, lower the version check to 21 and remove `-XX:+UseCompactObjectHeaders`. The [Minecraft Startup Script Generator](/en/minecraft/start-script/) generates the same checks for the Paper branch you pick.',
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
        'Choose heap size from your host RAM (recommended RAM minus 1–1.5 GB) and keep `-Xms` equal to `-Xmx`.',
        'Install Temurin 25 for Paper 26.1+ (or Temurin 21 for legacy 1.20–1.21.11), never a `-headless` package, and confirm `java -version`.',
        'Run Paper as the `minecraft` user with `eula=true` and correct ownership in `/opt/minecraft`.',
        'Use either the systemd unit or the Docker Compose stack, not both on the same port; keep the container port equal to `server-port`.',
        'Allow TCP 25565 in ufw and in the provider firewall, then test from an external machine.',
        'Flush saves (`save-all flush`) and stop the server cleanly before taking an offline backup or updating Paper.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Надёжный сервер Minecraft Java на Linux держится на четырёх вещах: достаточных CPU и RAM под число игроков, поддерживаемой среде Java (Java 25 для Paper 26.1+ или Java 21 для legacy Paper 1.20–1.21.11), отдельном непривилегированном пользователе и одном понятном способе запуска. В этом руководстве мы настроим Paper через systemd или Docker-образ itzg/minecraft-server, откроем TCP 25565 и проверим сервер снаружи VPS.',
    },
    {
      type: 'heading',
      id: 'hardware-sizing',
      text: '1. Рассчитайте RAM и CPU до установки',
    },
    {
      type: 'paragraph',
      text: 'Minecraft в основном нагружает одно ядро: тики чанков, ИИ мобов, редстоун и генерация мира зависят от быстрого ядра, а дополнительные ядра помогают с асинхронным вводом-выводом чанков, сетью и сборкой мусора. PaperMC рекомендует минимум 6–10 ГБ RAM даже для небольших серверов, а RAM подбирайте так, чтобы heap JVM плюс примерно 1–1,5 ГБ на ОС, накладные расходы JVM и внехиповые структуры комфортно помещались в память VPS.',
    },
    {
      type: 'list',
      items: [
        '2 ГБ RAM / 2 vCPU: только короткий тест на 1–4 друзей; view-distance 7–8, -Xmx около 1 ГБ, не для долгого публичного сервера.',
        '4 ГБ RAM / 2 vCPU: маленький приватный Paper с несколькими плагинами, -Xmx около 2,5 ГБ (ниже ориентира PaperMC 6–10 ГБ).',
        '8 ГБ RAM / 4 vCPU: рекомендуемая база для небольшого/среднего Paper на 10–25 игроков, -Xmx около 6,5 ГБ.',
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
      id: 'java-25',
      text: '2. Установите Eclipse Temurin Java 25 на Ubuntu/Debian',
    },
    {
      type: 'paragraph',
      text: 'Paper 26.1+ требует Java 25. Legacy Paper 1.20–1.21.11 требует Java 21. Установите Eclipse Temurin 25 из официального APT-репозитория Adoptium, а не из пакетов дистрибутива, которые могут всё ещё указывать на Java 17 или 21. Используйте `temurin-25-jre` для Paper 26.1+ или `temurin-21-jre` для legacy Paper; для запуска сервера достаточно JRE, а JDK ставьте только если планируете профилировать или собирать плагины.',
    },
    {
      type: 'code',
      filename: 'install-java25.sh',
      lang: 'bash',
      code: installJavaCode,
    },
    {
      type: 'paragraph',
      text: 'Для legacy Paper 1.20–1.21.11 установите Java 21 из того же репозитория Adoptium:',
    },
    {
      type: 'code',
      filename: 'install-java21-legacy.sh',
      lang: 'bash',
      code: installJavaLegacyCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Никогда не ставьте -headless-пакеты Java',
      text: 'Ставьте `temurin-25-jre` (или `temurin-21-jre` для legacy Paper) — никогда не ставьте `-headless`-пакет вроде `openjdk-25-jre-headless`. Minecraft может не запуститься из-за отсутствующих классов desktop/AWT-модулей даже с `--nogui`.',
    },
    {
      type: 'paragraph',
      text: '`java -version` должна показать `openjdk version "25..."` с упоминанием Temurin (или `"21..."` для legacy Paper). Если запускается другая Java, укажите в systemd-юните или скрипте запуска прямой путь `/usr/lib/jvm/temurin-25-jre-amd64/bin/java` (или `temurin-21-jre-amd64` для legacy), а не полагайтесь на альтернативу `java` по умолчанию.',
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
      text: 'Systemd-юнит перезапускает сервер после падений, стартует его при загрузке и отдаёт логи через `journalctl`. Замените `-Xms6G -Xmx6G` на выбранный размер heap для вашего хоста (рекомендуемая RAM минус 1–1,5 ГБ; PaperMC рекомендует 6–10 ГБ RAM даже для небольших серверов, а меньшие значения годятся только для тестов). Флаги ниже — актуальный единый профиль Aikar G1GC от PaperMC для Paper 26.1+ на Java 25, включая `-XX:+UseCompactObjectHeaders`; на legacy Paper 1.20–1.21.11 с Java 21 удалите только `-XX:+UseCompactObjectHeaders`.',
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
      text: 'Образ `itzg/minecraft-server` скачивает Paper при первом запуске, сам создаёт `eula.txt`, применяет настройки памяти и хранит весь сервер в `/data`. Используйте его, если нужны повторяемые контейнеры и простое обновление образа. Тег `java25` содержит Java 25 для Paper 26.1+; для legacy Paper 1.20–1.21.11 используйте `itzg/minecraft-server:java21`. `LATEST` берёт свежую сборку Paper; можно закрепить `VERSION` на конкретном релизе, например `26.3` для текущей ветки Java 25 или `1.21.11` для legacy Paper на Java 21, и проверять обновления плагинов на копии. `MOTD` задаёт сообщение дня в списке серверов; `SERVER_NAME` — другое свойство и не MOTD. `MEMORY: "6G"` соответствует рекомендации PaperMC 6–10 ГБ, а `USE_AIKAR_FLAGS: "true"` включает актуальный профиль G1GC от PaperMC — уменьшайте `MEMORY` только для коротких тестов. Держите `SERVER_PORT` и проброс порта согласованными с `server-port` в `server.properties` — внутренний порт контейнера должен совпадать с `server-port`.',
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
      text: 'Контейнер создаёт `./data` с `server.properties`, `world/`, `plugins/` и конфигами Paper. Делайте резервные копии этой папки по расписанию и держите её на хосте вне контейнера, чтобы `docker compose pull && docker compose up -d` сохранял мир. Перед архивацией `./data` корректно сохраните и остановите сервер: выполните `save-all flush`, затем `stop` в консоли сервера (или через RCON), дождитесь выхода контейнера и только после этого создавайте архив при остановленном сервере. `stop_grace_period: 90s` даёт JVM время завершить сохранение — у itzg значение `STOP_DURATION` по умолчанию 60 секунд, поэтому grace period Docker должен быть не меньше, иначе возможен SIGKILL во время сохранения.',
    },
    {
      type: 'code',
      filename: 'backup-minecraft.sh',
      lang: 'bash',
      code: dockerBackupCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Проверяйте бэкапы',
      text: 'После создания архива убедитесь, что он распаковывается без ошибок и содержит `world/`, `server.properties` и `plugins/`. Сначала восстанавливайте копию в отдельную папку, чтобы повреждённый бэкап не затёр рабочий мир.',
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
      text: '8. Настройка на Windows: Java 25, paper.jar и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows установите Eclipse Temurin 25 (Adoptium) x64 для Paper 26.1+ — или Temurin 21 для legacy Paper 1.20–1.21.11 — создайте папку `C:\\Servers\\Minecraft`, скачайте JAR Paper с papermc.io, переименуйте его в `paper.jar` и укажите `eula=true` в `eula.txt`. Не устанавливайте `-headless`-сборки Java. Запускайте сервер из `.bat`, чтобы флаги heap и рабочая папка не менялись: пример `start.bat` проверяет `java -version` (отказывается запускаться на Java ниже 25), использует heap 6 ГБ (помещается на ПК с 8 ГБ RAM; уменьшайте только для тестов) и актуальные флаги Aikar от PaperMC, включая `-XX:+UseCompactObjectHeaders`. Для legacy Paper 1.20–1.21.11 на Java 21 снизьте проверку версии до 21 и удалите `-XX:+UseCompactObjectHeaders`. [Генератор скрипта запуска Minecraft](/ru/minecraft/start-script/) создаёт такие же проверки для выбранной ветки Paper.',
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
        'Выберите размер heap по RAM хоста (рекомендуемая RAM минус 1–1,5 ГБ) и держите `-Xms` равным `-Xmx`.',
        'Установите Temurin 25 для Paper 26.1+ (или Temurin 21 для legacy 1.20–1.21.11), не `-headless`-пакет, и проверьте `java -version`.',
        'Запускайте Paper от пользователя `minecraft` с `eula=true` и правильным владельцем файлов в `/opt/minecraft`.',
        'Используйте либо systemd-юнит, либо Docker Compose, но не оба сразу на одном порту; внутренний порт контейнера должен совпадать с `server-port`.',
        'Разрешите TCP 25565 в ufw и в файрволе провайдера, затем проверьте подключение с внешней машины.',
        'Перед офлайн-бэкапом или обновлением Paper сохраните мир (`save-all flush`) и корректно остановите сервер.',
      ],
    },
  ],
};

export default content;
