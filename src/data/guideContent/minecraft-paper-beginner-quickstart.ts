import type { GuideContent } from '../guides';

const eulaCode = [
  '# By changing the setting below to TRUE you are indicating your agreement to the Minecraft EULA.',
  'eula=true',
].join('\n');

const serverPropertiesCode = [
  '# Minecraft Java Edition server.properties (Paper 26.3 defaults, minimal quick-start file)',
  '# Edit the values, save the file and restart the server.',
  'server-ip=',
  'server-port=25565',
  'motd=A Minecraft Server',
  'max-players=20',
  'gamemode=survival',
  'difficulty=easy',
  'hardcore=false',
  'pvp=true',
  'online-mode=true',
  'white-list=true',
  'enforce-whitelist=false',
  'enforce-secure-profile=true',
  'level-name=world',
  'level-seed=',
  'level-type=minecraft:normal',
  'view-distance=10',
  'simulation-distance=10',
  'enable-query=false',
  'enable-rcon=false',
  'pause-when-empty-seconds=-1',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal EnableExtensions',
  'cd /d "%~dp0"',
  'title Minecraft Paper Server',
  '',
  'where java >nul 2>nul',
  'if errorlevel 1 (',
  '  echo Java was not found in PATH.',
  '  echo Install Eclipse Temurin 25 JRE x64 from https://adoptium.net/temurin/releases/?version=25',
  '  echo Then close and reopen this window.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'set "JAVA_MAJOR="',
  'for /f "tokens=3" %%V in (\'java -version 2^>^&1 ^| findstr /i "version"\') do (',
  '  if not defined JAVA_MAJOR set "JAVA_MAJOR=%%~V"',
  ')',
  'for /f "tokens=1 delims=." %%A in ("%JAVA_MAJOR%") do set "JAVA_MAJOR=%%A"',
  'if not defined JAVA_MAJOR (',
  '  echo Could not detect the Java version. Run "java -version" in this window.',
  '  pause',
  '  exit /b 1',
  ')',
  'if %JAVA_MAJOR% LSS 25 (',
  '  echo Paper 26.1+ requires Java 25, but this window is using Java %JAVA_MAJOR%.',
  '  echo Install Eclipse Temurin 25 JRE x64 from https://adoptium.net/temurin/releases/?version=25',
  '  echo Legacy Paper 1.20-1.21.11 needs Java 21: see the guide for the two legacy edits.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'set "PAPER_JAR="',
  'for %%F in ("paper-*.jar") do if not defined PAPER_JAR set "PAPER_JAR=%%~fF"',
  'if not defined PAPER_JAR (',
  '  echo paper-*.jar not found in %cd%',
  '  echo Download Paper from https://papermc.io/downloads/paper and put the JAR next to this file.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'echo Starting %PAPER_JAR% ...',
  'echo The server is ready when you see: Done (...)! For help, type "help"',
  'java -Xms6G -Xmx6G -XX:+AlwaysPreTouch -XX:+DisableExplicitGC -XX:+PerfDisableSharedMem -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1HeapRegionSize=8M -XX:G1MaxNewSizePercent=40 -XX:G1MixedGCCountTarget=4 -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1NewSizePercent=30 -XX:G1RSetUpdatingPauseTimePercent=5 -XX:G1ReservePercent=20 -XX:InitiatingHeapOccupancyPercent=15 -XX:MaxTenuringThreshold=1 -XX:SurvivorRatio=32 -XX:+UseCompactObjectHeaders -Dusing.aikars.flags=https://mcflags.emc.gs -Daikars.new.flags=true -jar "%PAPER_JAR%" --nogui',
  'echo.',
  'echo Server stopped. Press any key to close this window.',
  'pause >nul',
].join('\n');

const linuxShCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'cd "$(dirname "$0")"',
  '',
  '# Paper 26.1+ needs Java 25. Legacy Paper 1.20-1.21.11 needs Java 21:',
  '# lower the check below to 21 and remove -XX:+UseCompactObjectHeaders.',
  'if ! command -v java >/dev/null 2>&1; then',
  '  echo "Java was not found in PATH. Install Eclipse Temurin 25 JRE: https://adoptium.net/temurin/releases/?version=25" >&2',
  '  exit 1',
  'fi',
  '',
  'JAVA_MAJOR="$(java -version 2>&1 | awk -F\'"\' \'/version/ {split($2, v, "."); print v[1]; exit}\')"',
  'if [ "${JAVA_MAJOR:-0}" -lt 25 ]; then',
  '  echo "Paper 26.1+ requires Java 25, but java is version ${JAVA_MAJOR:-unknown}." >&2',
  '  echo "Install Eclipse Temurin 25 JRE and make sure it is first in PATH." >&2',
  '  exit 1',
  'fi',
  '',
  'shopt -s nullglob',
  'JARS=(paper-*.jar)',
  'if [ "${#JARS[@]}" -eq 0 ]; then',
  '  echo "paper-*.jar not found in $(pwd). Download Paper from https://papermc.io/downloads/paper" >&2',
  '  exit 1',
  'fi',
  'if [ "${#JARS[@]}" -gt 1 ]; then',
  '  echo "Multiple paper-*.jar files found in $(pwd). Keep only one." >&2',
  '  exit 1',
  'fi',
  '',
  'exec java -Xms6G -Xmx6G \\',
  '  -XX:+AlwaysPreTouch -XX:+DisableExplicitGC -XX:+PerfDisableSharedMem \\',
  '  -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1HeapRegionSize=8M \\',
  '  -XX:G1MaxNewSizePercent=40 -XX:G1MixedGCCountTarget=4 \\',
  '  -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1NewSizePercent=30 \\',
  '  -XX:G1RSetUpdatingPauseTimePercent=5 -XX:G1ReservePercent=20 \\',
  '  -XX:InitiatingHeapOccupancyPercent=15 -XX:MaxTenuringThreshold=1 \\',
  '  -XX:SurvivorRatio=32 -XX:+UseCompactObjectHeaders \\',
  '  -Dusing.aikars.flags=https://mcflags.emc.gs -Daikars.new.flags=true \\',
  '  -jar "${JARS[0]}" --nogui',
].join('\n');

const dockerComposeCode = [
  '# Paper 26.3 quick start with itzg/minecraft-server (Java 25 image).',
  '# Server data, world and configs live in ./data on the host.',
  'services:',
  '  minecraft:',
  '    image: itzg/minecraft-server:java25',
  '    container_name: minecraft',
  '    tty: true',
  '    stdin_open: true',
  '    ports:',
  '      - "25565:25565/tcp"',
  '    environment:',
  '      EULA: "TRUE"',
  '      TYPE: "PAPER"',
  '      VERSION: "LATEST"',
  '      MEMORY: "6G"',
  '      USE_AIKAR_FLAGS: "true"',
  '      ENABLE_WHITELIST: "true"',
  '      MOTD: "A Minecraft Server"',
  '      DIFFICULTY: "easy"',
  '      MAX_PLAYERS: "20"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./data:/data',
  '    restart: unless-stopped',
  '    stop_grace_period: 90s',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Minecraft Java TCP 25565" -Direction Inbound -Protocol TCP -LocalPort 25565 -Action Allow',
].join('\n');

const windowsVerifyCode = [
  'Get-NetTCPConnection -LocalPort 25565 -State Listen -ErrorAction SilentlyContinue',
  'Test-NetConnection -ComputerName 127.0.0.1 -Port 25565',
].join('\n');

const dockerCommandsCode = [
  'mkdir -p /opt/minecraft && cd /opt/minecraft',
  '# Save docker-compose.yml into /opt/minecraft, then:',
  'sudo ufw allow 25565/tcp',
  'docker compose up -d',
  'docker compose logs -f minecraft',
  'sudo ss -tlnp | grep 25565',
  'docker exec -i minecraft rcon-cli whitelist add YourName',
  'docker exec -i minecraft rcon-cli op YourName',
].join('\n');

const linuxCommandsCode = [
  'sudo mkdir -p /opt/minecraft && sudo chown "$USER":"$USER" /opt/minecraft',
  'cd /opt/minecraft',
  'chmod +x start.sh',
  'sudo ufw allow 25565/tcp',
  'tmux new -s minecraft',
  './start.sh',
  '# In a second SSH session if needed:',
  'sudo ss -tlnp | grep 25565',
].join('\n');

const installJavaCode = [
  'sudo apt update',
  'sudo apt install -y wget apt-transport-https gpg',
  'wget -qO - https://packages.adoptium.net/artifactory/api/gpg/key/public | gpg --dearmor | sudo tee /etc/apt/trusted.gpg.d/adoptium.gpg > /dev/null',
  'echo "deb https://packages.adoptium.net/artifactory/deb $(awk -F= \'/^VERSION_CODENAME/{print$2}\' /etc/os-release) main" | sudo tee /etc/apt/sources.list.d/adoptium.list',
  'sudo apt update',
  'sudo apt install -y temurin-25-jre',
  'java -version',
].join('\n');

const paperApiCode = [
  'curl -s -H "User-Agent: srvcraft-guide/1.0 (https://srvcraft.pro)" \\',
  '  https://fill.papermc.io/v3/projects/paper/versions/26.3/builds/latest',
].join('\n');

const paperJavaRowsEn = [
  ['1.7.10 – 1.11', 'Java 8'],
  ['1.12 – 1.16.4', 'Java 11'],
  ['1.16.5', 'Java 16'],
  ['1.17 – 1.19', 'Java 17'],
  ['1.20 – 1.21.11', 'Java 21 (legacy)'],
  ['26.1+ (current 26.3)', 'Java 25'],
];

const paperJavaRowsRu = [
  ['1.7.10 – 1.11', 'Java 8'],
  ['1.12 – 1.16.4', 'Java 11'],
  ['1.16.5', 'Java 16'],
  ['1.17 – 1.19', 'Java 17'],
  ['1.20 – 1.21.11', 'Java 21 (legacy)'],
  ['26.1+ (актуальная 26.3)', 'Java 25'],
];

const windowsDownloadsEn = [
  { href: '/downloads/minecraft/eula.txt', label: 'eula.txt', note: 'C:\\Servers\\Minecraft\\' },
  { href: '/downloads/minecraft/server.properties', label: 'server.properties', note: 'C:\\Servers\\Minecraft\\' },
  { href: '/downloads/minecraft/start.bat', label: 'start.bat', note: 'C:\\Servers\\Minecraft\\' },
];

const windowsDownloadsRu = [
  { href: '/downloads/minecraft/eula.txt', label: 'eula.txt', note: 'C:\\Servers\\Minecraft\\' },
  { href: '/downloads/minecraft/server.properties', label: 'server.properties', note: 'C:\\Servers\\Minecraft\\' },
  { href: '/downloads/minecraft/start.bat', label: 'start.bat', note: 'C:\\Servers\\Minecraft\\' },
];

const dockerDownloadsEn = [
  { href: '/downloads/minecraft/docker-compose.yml', label: 'docker-compose.yml', note: '/opt/minecraft/' },
];

const dockerDownloadsRu = [
  { href: '/downloads/minecraft/docker-compose.yml', label: 'docker-compose.yml', note: '/opt/minecraft/' },
];

const linuxDownloadsEn = [
  { href: '/downloads/minecraft/eula.txt', label: 'eula.txt', note: '/opt/minecraft/' },
  { href: '/downloads/minecraft/server.properties', label: 'server.properties', note: '/opt/minecraft/' },
  { href: '/downloads/minecraft/start.sh', label: 'start.sh', note: '/opt/minecraft/' },
];

const linuxDownloadsRu = [
  { href: '/downloads/minecraft/eula.txt', label: 'eula.txt', note: '/opt/minecraft/' },
  { href: '/downloads/minecraft/server.properties', label: 'server.properties', note: '/opt/minecraft/' },
  { href: '/downloads/minecraft/start.sh', label: 'start.sh', note: '/opt/minecraft/' },
];

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to play Minecraft Java with friends without reading a long manual? Pick Windows, Docker or Linux below, download the ready files and follow the short steps. The server runs Paper 26.3 on Java 25; every player needs the same Minecraft Java Edition version (26.3).',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        '**Paper JAR** from the official [PaperMC downloads page](https://papermc.io/downloads/paper). The current stable release as of December 2026 is Paper 26.3; 26.4.1 builds are still experimental.',
        '**Java 25** for Paper 26.1+ (Eclipse Temurin 25 JRE x64 is fine). Legacy Paper 1.20–1.21.11 needs Java 21.',
        '**RAM:** PaperMC recommends at least 6–10 GB RAM on the machine even for a small server, and 1–1.5 GB of it must stay free for the OS and JVM. The ready files use a 6 GB heap, which fits an 8 GB PC.',
        '**Disk:** about 10 GB free (SSD is better); the world grows over time.',
        '**Network:** TCP port `25565` open on the server PC or VPS; for friends from the internet also forward TCP `25565` on the router or open it in the hosting panel.',
        '**Minecraft Java Edition 26.3** on every player’s PC (same version as Paper; Bedrock Edition cannot join Java servers).',
      ],
    },
    {
      type: 'details',
      summary: 'How to download Paper and install Java 25 (official links)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Open the official [PaperMC downloads page](https://papermc.io/downloads/paper). The main button currently offers **Paper 26.3 build 278** (`paper-26.3-278.jar`, published 2026-12-23). Builds for 26.4.1 are marked experimental — skip them for a stable server. The file name always looks like `paper-<version>-<build>.jar`; put it next to the launch script and keep that name. Do not rename the JAR and do not download Paper from third-party sites.',
        },
        {
          type: 'paragraph',
          text: 'For scripts, PaperMC’s official Fill API returns the latest stable build: `GET https://fill.papermc.io/v3/projects/paper/versions/26.3/builds/latest` (send a descriptive `User-Agent` with contact info, as PaperMC requires). The response points to a direct URL in the form `https://fill-data.papermc.io/v1/objects/<sha256>/paper-<version>-<build>.jar`. For build 278 at the time of checking: `https://fill-data.papermc.io/v1/objects/4f241ca112ac83c862ef6ccb06fa9b6f89a2e65a3ca20d0d3e0ab90815683a80/paper-26.3-278.jar`, SHA-256 `4f241ca112ac83c862ef6ccb06fa9b6f89a2e65a3ca20d0d3e0ab90815683a80`. Links are tied to one build, so always get the newest one from the downloads page or the API.',
        },
        {
          type: 'code',
          filename: 'Paper Fill API — latest 26.3 build',
          lang: 'bash',
          code: paperApiCode,
        },
        {
          type: 'table',
          headers: ['Paper version', 'Required Java (official table)'],
          rows: paperJavaRowsEn,
        },
        {
          type: 'list',
          items: [
            '**Windows:** download **Eclipse Temurin 25 JRE (.msi, x64)** from [Adoptium](https://adoptium.net/temurin/releases/?version=25), run the installer and open a new PowerShell or Command Prompt window. Check it with `java -version`: the first line must start with `openjdk version "25...` and `64-Bit` must appear. If it shows `"21"` or `"17"`, an old Java is still first in `PATH` — fix that before starting Paper.',
            '**Linux (Ubuntu/Debian):** install Temurin 25 from Adoptium’s official repository and check `java -version` (commands below).',
            '**Never install a `-headless` Java package** (`openjdk-25-jre-headless`, `temurin-25-jre-headless`): PaperMC’s docs state that headless variants miss required dependencies for Paper and are not recommended, even when the server runs with `--nogui`.',
            '**Legacy Paper 1.20–1.21.11:** install Temurin 21 (`temurin-21-jre` on Linux or Temurin 21 JRE on Windows), remove `-XX:+UseCompactObjectHeaders` from the launch flags and change the Java 25 check in `start.bat` / `start.sh` to 21. In Docker use the `itzg/minecraft-server:java21` image and `VERSION: "1.21.11"`.',
          ],
        },
        {
          type: 'code',
          filename: 'install-java25.sh',
          lang: 'bash',
          code: installJavaCode,
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Quick start: Windows, Docker or Linux',
    },
    {
      type: 'paragraph',
      text: 'Choose your setup tab. All three panels stay on the page, so you can switch tabs or use Ctrl+F. Ready files are attached to each step and shown in full in the code blocks below.',
    },
    {
      type: 'tabs',
      id: 'os-setup',
      label: 'Server operating system',
      tabs: [
        {
          id: 'windows',
          label: 'Windows',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Download Paper** from [papermc.io/downloads/paper](https://papermc.io/downloads/paper). For this guide take the stable JAR named `paper-26.3-278.jar` (pattern `paper-*.jar`); skip experimental 26.4.1 builds.',
                '**Create the server folder** `C:\\Servers\\Minecraft\\` — keep the path short and without spaces.',
                '**Put Paper and the ready files directly into it** — `C:\\Servers\\Minecraft\\paper-26.3-278.jar`, `eula.txt`, `server.properties`, `start.bat` — with no extra nested folder. The JAR and `.bat` must sit next to each other.',
                '**Check Java 25** by running `java -version` in PowerShell. It must print `openjdk version "25..."` and `64-Bit`. If Java is missing, install Eclipse Temurin 25 JRE x64 (see the spoiler above); `start.bat` also refuses the wrong version.',
                '**Edit `server.properties`** in Notepad and change 2–3 lines: `motd` (server name and description), `difficulty` (`easy`, `normal` or `hard`) and `max-players` (for example `10`). Leave `server-port=25565`, `server-ip=` and `online-mode=true` as they are. Save the file.',
                '**Accept the Minecraft EULA** in `eula.txt`: open it and check that it contains `eula=true` (the ready file already has it). Paper stops with an EULA error without this line.',
                '**Create a shortcut to `start.bat`** on the Desktop if convenient, but do not move the `.bat` out of the server folder: it starts `paper-*.jar` from its own folder.',
                '**Allow TCP 25565 in Windows Firewall**: open PowerShell as Administrator, run `firewall.ps1` below, and forward TCP `25565` on your router if friends connect from the internet.',
                '**Run `start.bat` and wait for the readiness line.** The first start generates the world and takes a minute. The server is ready only when the console prints `Done (...)! For help, type "help"`. If you clicked inside the console and the output seems frozen, press `Esc`.',
                '**Add yourself and friends in the server console:** type `whitelist add <YourName>`, then `op <YourName>` and press Enter. Replace `<YourName>` with the Java Edition profile name (not the Xbox gamertag). Minecraft Java 26.3 and Paper 26.3 enable the whitelist by default, so names must be on it before joining; friends need `whitelist add <FriendName>` too.',
                '**Check the port if the server seems unreachable.** Run the `verify.ps1` commands below: `Get-NetTCPConnection -LocalPort 25565 -State Listen` must show a listener, and `Test-NetConnection 127.0.0.1 -Port 25565` must return `TcpTestSucceeded : True`. If port 25565 is already busy, change `server-port` in `server.properties` and allow the new port in the firewall.',
                '**Join the server.** On the same PC add `127.0.0.1` (or `127.0.0.1:25565`) in Minecraft → Multiplayer → Add Server. Friends add your external IP: `123.45.67.89:25565` (use your real public IP) and the same Java Edition version as the server (26.3). Java and Bedrock cannot play together; if you start with `online-mode=false`, only matching offline-mode clients or a proxy setup can join and player UUIDs change — keep `online-mode=true` for a normal server.',
              ],
            },
            {
              type: 'downloads',
              items: windowsDownloadsEn,
            },
            {
              type: 'code',
              filename: 'eula.txt',
              lang: 'text',
              code: eulaCode,
            },
            {
              type: 'code',
              filename: 'server.properties',
              lang: 'properties',
              code: serverPropertiesCode,
            },
            {
              type: 'code',
              filename: 'start.bat',
              lang: 'bat',
              code: windowsBatCode,
            },
            {
              type: 'code',
              filename: 'firewall.ps1',
              lang: 'powershell',
              code: windowsFirewallCode,
            },
            {
              type: 'code',
              filename: 'verify.ps1',
              lang: 'powershell',
              code: windowsVerifyCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Console commands and one Paper JAR',
              text: 'Keep only one `paper-*.jar` in the folder. Type console commands without the leading slash: `op <name>`, `whitelist add <name>`, `stop`. `start.bat` uses PaperMC’s current Aikar G1GC flags and a 6 GB heap; if your PC has less RAM, lower `-Xms` and `-Xmx` together.',
            },
          ],
        },
        {
          id: 'docker',
          label: 'Docker',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Create `/opt/minecraft`** on a Linux host with Docker and Docker Compose installed (ports and volumes: `25565:25565/tcp`, `./data:/data`).',
                '**Download `docker-compose.yml`** into `/opt/minecraft/`. The image `itzg/minecraft-server:java25` bundles Java 25 and downloads Paper automatically (`TYPE: PAPER`, `VERSION: LATEST` follows the latest stable Paper release; pin `VERSION: "26.3"` for an exact match with players).',
                '**Edit `docker-compose.yml`**: change `MOTD`, `DIFFICULTY` and `MAX_PLAYERS` (and lower `MEMORY: "6G"` to `4G` or `2G` if the host has less than 8 GB RAM and is only for a test). Leave `EULA: "TRUE"`, `ENABLE_WHITELIST: "true"` and `TYPE: "PAPER"` as they are.',
                '**Open TCP 25565**: run `sudo ufw allow 25565/tcp` and open TCP 25565 in your hosting provider firewall.',
                '**Start the server:** in `/opt/minecraft` run `docker compose up -d`, then `docker compose logs -f minecraft`. Wait for `Done (...)! For help, type "help"` in the logs. Press `Ctrl+C` to stop following logs; the container keeps running.',
                '**Add yourself and friends via RCON:** run `docker exec -i minecraft rcon-cli whitelist add YourName` and `docker exec -i minecraft rcon-cli op YourName` (replace `YourName` with the Java Edition profile name). RCON runs inside the container by default with a random password; do not publish port 25575.',
                '**Check the listener if needed:** run `sudo ss -tlnp | grep 25565` and `docker compose ps` (the container should be running); from another PC check `nc -vz -w 5 <SERVER_IP> 25565`.',
                '**Join the server:** add `<SERVER_IP>:25565` (or `127.0.0.1:25565` on the host) in Minecraft Java 26.3. Docker handles the EULA (`EULA: "TRUE"`) and Java inside the image — no Java install on the host is needed.',
                '**Change settings later** in `docker-compose.yml` and run `docker compose up -d` again (data stays in `./data`). To update Paper, change `VERSION` / `PAPER_BUILD` or restart with `LATEST`, after backing up `./data`.',
              ],
            },
            {
              type: 'downloads',
              items: dockerDownloadsEn,
            },
            {
              type: 'code',
              filename: 'docker-compose.yml',
              lang: 'yaml',
              code: dockerComposeCode,
            },
            {
              type: 'code',
              filename: 'docker.sh',
              lang: 'bash',
              code: dockerCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Where the server files live',
              text: 'On the host everything is in `./data`: `server.properties`, `world`, `world_nether`, `world_the_end`, `plugins`, `whitelist.json`, `ops.json`. `stop_grace_period: 90s` gives Paper time to save on `docker compose stop` (itzg’s default `STOP_DURATION` is 60 seconds).',
            },
          ],
        },
        {
          id: 'linux',
          label: 'Linux',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Download the stable Paper JAR** from [papermc.io/downloads/paper](https://papermc.io/downloads/paper) — the file named `paper-26.3-278.jar` (pattern `paper-*.jar`); skip 26.4.1 experimental builds. Also download `eula.txt`, `server.properties` and `start.sh`.',
                '**Install Java 25** (Eclipse Temurin 25 JRE) from the Adoptium repository or your distribution packages; check that `java -version` shows `openjdk version "25..."` and `64-Bit`. Do not use a `-headless` package.',
                '**Create `/opt/minecraft`** and put the JAR and ready files directly into it — no extra nested folder — then run `chmod +x start.sh`.',
                '**Edit `server.properties`**: change `motd`, `difficulty` and `max-players`; keep `server-port=25565`, `server-ip=` and `online-mode=true`. Save the file.',
                '**Check the EULA:** `eula.txt` must contain `eula=true`.',
                '**Open TCP 25565**: run `sudo ufw allow 25565/tcp` (and open it in the hosting provider firewall).',
                '**Start inside `tmux` or `screen`** so the server survives an SSH disconnect: `tmux new -s minecraft`, `cd /opt/minecraft`, `./start.sh`. Wait for `Done (...)! For help, type "help"`. Detach from tmux with `Ctrl+B`, then `D`.',
                '**Add yourself and friends in the console:** type `whitelist add <YourName>`, then `op <YourName>`; friends need `whitelist add <FriendName>`.',
                '**Check the port if needed:** `sudo ss -tlnp | grep 25565` must show the java process; from another machine run `nc -vz -w 5 <SERVER_IP> 25565`.',
                '**Join the server:** connect to `<SERVER_IP>:25565` (or `127.0.0.1:25565` on the server) with Minecraft Java 26.3; keep `online-mode=true` so player UUIDs stay stable.',
              ],
            },
            {
              type: 'downloads',
              items: linuxDownloadsEn,
            },
            {
              type: 'code',
              filename: 'eula.txt',
              lang: 'text',
              code: eulaCode,
            },
            {
              type: 'code',
              filename: 'server.properties',
              lang: 'properties',
              code: serverPropertiesCode,
            },
            {
              type: 'code',
              filename: 'start.sh',
              lang: 'bash',
              code: linuxShCode,
            },
            {
              type: 'code',
              filename: 'linux.sh',
              lang: 'bash',
              code: linuxCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Data and update rule',
              text: 'The world folders, `plugins`, `config` and JSON player lists live in `/opt/minecraft` next to the JAR. Keep that folder when updating Paper; replace only the JAR after a clean `stop` and a backup.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-answers',
      text: 'Quick answers',
    },
    {
      type: 'list',
      items: [
        '**Version or Java mismatch?** `UnsupportedClassVersionError` means Java is too old: Paper 26.1+ (current 26.3) needs Java 25, legacy Paper 1.20–1.21.11 needs Java 21 and launch flags without `-XX:+UseCompactObjectHeaders`. Players also need Minecraft Java 26.3; an old client or server shows “Incompatible client” or “Outdated server”. If your friends are on 1.21.x, download Paper 1.21.11 and use Java 21.',
        '**Where to change MOTD, whitelist, ops and plugins?** MOTD, difficulty, max players and port live in `server.properties` (Docker: environment variables in `docker-compose.yml`, the rest in `data/server.properties`). Minecraft Java 26.3 and Paper 26.3 enable the whitelist by default — manage it with `whitelist add <name>` and `whitelist remove <name>`, which write `whitelist.json`; ops are in `ops.json` and change with `op` / `deop`. Plugins are `.jar` files in `plugins/`; restart after adding them. For colorful MOTDs use the [MOTD generator](/en/minecraft/motd-generator/) or the [customization guide](/en/minecraft/guides/minecraft-motd-whitelist-announcements/).',
        '**How to update Paper without losing the world?** Stop the server cleanly (`stop` or `docker compose stop`), back up the world folders and configs, download the new `paper-*.jar`, replace only the old JAR (keep one JAR in the folder), start again and wait for `Done (...)! For help, type "help"`. In Docker change `VERSION` / `PAPER_BUILD` or restart with `LATEST`; `./data` stays in place.',
        '**How to save and shut down safely?** In the server console type `save-all flush` to write all chunks immediately, then `stop`. Paper saves and exits; wait for the process or container to finish. Back up `world/`, `world_nether/`, `world_the_end/`, `plugins/`, `config/`, `server.properties`, `whitelist.json`, `ops.json`, `banned-players.json`, `banned-ips.json`, `usercache.json` and `logs/` (Docker: the whole `./data` folder). Never copy the world folder of a running server.',
        '**Common beginner mistakes:** (1) double-clicking the Paper JAR or moving `start.bat` away from the JAR — you get `Unable to access jarfile` or `paper-*.jar not found`; (2) skipping `eula=true` or leaving Java 17/21 first in `PATH`; (3) forgetting TCP 25565 in Windows Firewall or the router, or trying to connect with a Bedrock client; (4) typing your external IP into `server-ip` — leave it empty for a normal server, or Paper fails to bind; (5) giving `-Xmx` all RAM of the machine and leaving nothing for the OS and JVM.',
      ],
    },
    {
      type: 'heading',
      id: 'next',
      text: 'More detailed setup in the guide series',
    },
    {
      type: 'list',
      items: [
        'Full Windows, Docker and Linux deployment with systemd: [Minecraft server setup guide](/en/minecraft/guides/minecraft-linux-docker-deploy/).',
        'Optimization without breaking farms (Aikar flags, view and simulation distance, spark): [Paper optimization guide](/en/minecraft/guides/paper-1-21-optimization/).',
        'MOTD, HEX gradients, whitelist/ops and announcements: [Minecraft customization guide](/en/minecraft/guides/minecraft-motd-whitelist-announcements/).',
        'Tools: [RAM calculator](/en/minecraft/ram-calculator/), [server.properties generator](/en/minecraft/server-properties/), [start script generator](/en/minecraft/start-script/), [server status checker](/en/minecraft/server-status/), [Paper optimizer](/en/minecraft/paper-optimizer/), [MOTD generator](/en/minecraft/motd-generator/), [whitelist generator](/en/minecraft/whitelist-generator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=minecraft).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поиграть в Minecraft Java с друзьями без чтения длинного руководства? Выберите Windows, Docker или Linux ниже, скачайте готовые файлы и пройдите короткие шаги. Сервер работает на Paper 26.3 и Java 25; на компьютере у каждого игрока должна быть та же версия Minecraft Java Edition (26.3).',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        '**JAR Paper** со страницы официальных загрузок [PaperMC](https://papermc.io/downloads/paper). Актуальная стабильная версия на декабрь 2026 года — Paper 26.3; сборки 26.4.1 пока экспериментальные.',
        '**Java 25** для Paper 26.1+ (подойдёт Eclipse Temurin 25 JRE x64). Для legacy Paper 1.20–1.21.11 нужна Java 21.',
        '**RAM:** PaperMC рекомендует минимум 6–10 ГБ памяти на машине даже для небольшого сервера, причём 1–1,5 ГБ должны оставаться ОС и самой JVM. В готовых файлах задан heap 6 ГБ — этого хватит на ПК с 8 ГБ RAM.',
        '**Диск:** около 10 ГБ свободного места (лучше SSD); мир со временем растёт.',
        '**Сеть:** открытый TCP-порт `25565` на ПК или VPS с сервером; для друзей из интернета пробросьте TCP `25565` на роутере или откройте его в панели хостинга.',
        '**Minecraft Java Edition 26.3** на каждом компьютере игроков (та же версия, что у Paper; Bedrock Edition к Java-серверам не подключается).',
      ],
    },
    {
      type: 'details',
      summary: 'Как скачать Paper и установить Java 25 (официальные ссылки)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Откройте официальную [страницу загрузок PaperMC](https://papermc.io/downloads/paper). Основная кнопка сейчас предлагает **Paper 26.3, сборка 278** (`paper-26.3-278.jar`, опубликована 23.12.2026). Сборки 26.4.1 помечены как экспериментальные — для стабильного сервера их лучше пропустить. Имя файла всегда выглядит как `paper-<версия>-<сборка>.jar`: положите его рядом со скриптом запуска и оставьте это имя. Не переименовывайте JAR и не скачивайте Paper со сторонних сайтов.',
        },
        {
          type: 'paragraph',
          text: 'Для скриптов официальный Fill API от PaperMC отдаёт последнюю стабильную сборку: `GET https://fill.papermc.io/v3/projects/paper/versions/26.3/builds/latest` (передавайте описательный `User-Agent` с контактом — PaperMC требует этого). В ответе будет прямая ссылка вида `https://fill-data.papermc.io/v1/objects/<sha256>/paper-<версия>-<сборка>.jar`. Для сборки 278 на момент проверки: `https://fill-data.papermc.io/v1/objects/4f241ca112ac83c862ef6ccb06fa9b6f89a2e65a3ca20d0d3e0ab90815683a80/paper-26.3-278.jar`, SHA-256 `4f241ca112ac83c862ef6ccb06fa9b6f89a2e65a3ca20d0d3e0ab90815683a80`. Ссылки привязаны к конкретной сборке, поэтому для новой всегда берите её со страницы загрузок или через API.',
        },
        {
          type: 'code',
          filename: 'Paper Fill API — последняя сборка 26.3',
          lang: 'bash',
          code: paperApiCode,
        },
        {
          type: 'table',
          headers: ['Версия Paper', 'Нужная Java (официальная таблица)'],
          rows: paperJavaRowsRu,
        },
        {
          type: 'list',
          items: [
            '**Windows:** скачайте **Eclipse Temurin 25 JRE (.msi, x64)** со страницы [Adoptium](https://adoptium.net/temurin/releases/?version=25), установите и откройте новое окно PowerShell или командной строки. Проверьте командой `java -version`: первая строка должна начинаться с `openjdk version "25...`, а ниже должно быть `64-Bit`. Если выводится `"21"` или `"17"`, в `PATH` всё ещё стоит старая Java — исправьте это до запуска Paper.',
            '**Linux (Ubuntu/Debian):** установите Temurin 25 из официального репозитория Adoptium и проверьте `java -version` (команды ниже).',
            '**Никогда не ставьте `-headless`-пакет Java** (`openjdk-25-jre-headless`, `temurin-25-jre-headless`): в документации PaperMC сказано, что headless-варианты не содержат нужных Paper зависимостей и не рекомендуются, даже если сервер запускается с `--nogui`.',
            '**Legacy Paper 1.20–1.21.11:** поставьте Temurin 21 (`temurin-21-jre` в Linux или Temurin 21 JRE в Windows), уберите флаг `-XX:+UseCompactObjectHeaders` из запуска и поменяйте проверку Java 25 в `start.bat` / `start.sh` на 21. В Docker используйте образ `itzg/minecraft-server:java21` и `VERSION: "1.21.11"`.',
          ],
        },
        {
          type: 'code',
          filename: 'install-java25.sh',
          lang: 'bash',
          code: installJavaCode,
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-start',
      text: 'Быстрый старт: Windows, Docker или Linux',
    },
    {
      type: 'paragraph',
      text: 'Выберите свою вкладку. Все три панели остаются на странице, поэтому можно переключаться или искать по тексту через Ctrl+F. Готовые файлы прикреплены к шагам и полностью показаны в блоках кода ниже.',
    },
    {
      type: 'tabs',
      id: 'os-setup',
      label: 'Операционная система сервера',
      tabs: [
        {
          id: 'windows',
          label: 'Windows',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Скачайте Paper** со страницы [papermc.io/downloads/paper](https://papermc.io/downloads/paper). Для этого гайда берите стабильный JAR `paper-26.3-278.jar` (шаблон имени `paper-*.jar`); экспериментальные сборки 26.4.1 пропустите.',
                '**Создайте папку сервера** `C:\\Servers\\Minecraft\\` — путь покороче и без пробелов.',
                '**Положите Paper и готовые файлы прямо в неё** — `C:\\Servers\\Minecraft\\paper-26.3-278.jar`, `eula.txt`, `server.properties`, `start.bat` — без лишней вложенной папки. JAR и `.bat` должны лежать рядом.',
                '**Проверьте Java 25:** выполните `java -version` в PowerShell. Должно вывестись `openjdk version "25..."` и `64-Bit`. Если Java нет, установите Eclipse Temurin 25 JRE x64 (см. спойлер выше); `start.bat` тоже откажется запускаться с неподходящей версией.',
                '**Отредактируйте `server.properties`** в Блокноте и поменяйте 2–3 строки: `motd` (название и описание сервера), `difficulty` (`easy`, `normal` или `hard`) и `max-players` (например, `10`). Оставьте `server-port=25565`, `server-ip=` и `online-mode=true` как есть. Сохраните файл.',
                '**Примите EULA Minecraft** в `eula.txt`: откройте файл и убедитесь, что там есть `eula=true` (в готовом файле уже есть). Без этой строки Paper остановится с ошибкой EULA.',
                '**Создайте ярлык для `start.bat`** на рабочем столе, если удобно, но сам `.bat` из папки сервера не переносите: он ищет `paper-*.jar` рядом с собой.',
                '**Откройте TCP 25565 в брандмауэре Windows**: запустите PowerShell от имени администратора и выполните `firewall.ps1` ниже. Если друзья подключаются из интернета, пробросьте TCP `25565` на роутере.',
                '**Запустите `start.bat` и дождитесь строки готовности.** Первый запуск генерирует мир и занимает около минуты. Сервер готов только когда в консоли появится `Done (...)! For help, type "help"`. Если кликнули в окно и вывод будто замер — нажмите `Esc`.',
                '**Добавьте себя и друзей в консоли сервера:** введите `whitelist add <ВашНик>`, затем `op <ВашНик>` и нажмите Enter. Вместо `<ВашНик>` укажите имя профиля Java Edition (не геймтег Xbox). В Minecraft Java 26.3 и Paper 26.3 вайтлист включён по умолчанию, поэтому без него не пустит; друзьям тоже нужна команда `whitelist add <НикДруга>`.',
                '**Проверьте порт, если сервер не отвечает.** Выполните проверки из `verify.ps1` ниже: `Get-NetTCPConnection -LocalPort 25565 -State Listen` должен показать слушающий сокет, а `Test-NetConnection 127.0.0.1 -Port 25565` — вернуть `TcpTestSucceeded : True`. Если порт 25565 уже занят, поменяйте `server-port` в `server.properties` и откройте новый порт в брандмауэре.',
                '**Заходите в игру.** На том же ПК добавьте `127.0.0.1` (или `127.0.0.1:25565`) в Minecraft → Сетевая игра → Добавить сервер. Друзьям дайте внешний IP: `123.45.67.89:25565` (подставьте свой реальный публичный IP) и ту же версию Java Edition, что у сервера (26.3). Java и Bedrock вместе не играют; если запустить сервер с `online-mode=false`, подключаться смогут только клиенты с такой же настройкой или через прокси, а UUID игроков изменятся — для обычного сервера оставляйте `online-mode=true`.',
              ],
            },
            {
              type: 'downloads',
              items: windowsDownloadsRu,
            },
            {
              type: 'code',
              filename: 'eula.txt',
              lang: 'text',
              code: eulaCode,
            },
            {
              type: 'code',
              filename: 'server.properties',
              lang: 'properties',
              code: serverPropertiesCode,
            },
            {
              type: 'code',
              filename: 'start.bat',
              lang: 'bat',
              code: windowsBatCode,
            },
            {
              type: 'code',
              filename: 'firewall.ps1',
              lang: 'powershell',
              code: windowsFirewallCode,
            },
            {
              type: 'code',
              filename: 'verify.ps1',
              lang: 'powershell',
              code: windowsVerifyCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Команды в консоли и один JAR Paper',
              text: 'В папке должен лежать только один `paper-*.jar`. В консоли команды пишутся без ведущего слэша: `op <ник>`, `whitelist add <ник>`, `stop`. `start.bat` использует актуальные флаги Aikar G1GC от PaperMC и heap 6 ГБ; если на ПК меньше памяти, уменьшите `-Xms` и `-Xmx` вместе.',
            },
          ],
        },
        {
          id: 'docker',
          label: 'Docker',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Создайте `/opt/minecraft`** на Linux-хосте с установленными Docker и Docker Compose (порты и тома: `25565:25565/tcp`, `./data:/data`).',
                '**Скачайте `docker-compose.yml`** в `/opt/minecraft/`. Образ `itzg/minecraft-server:java25` уже содержит Java 25 и сам скачивает Paper (`TYPE: PAPER`, `VERSION: LATEST` следует за последним стабильным релизом Paper; закрепите `VERSION: "26.3"` для точного совпадения версий с игроками).',
                '**Отредактируйте `docker-compose.yml`**: поменяйте `MOTD`, `DIFFICULTY` и `MAX_PLAYERS` (а `MEMORY: "6G"` уменьшите до `4G` или `2G`, если на хосте меньше 8 ГБ RAM и это только тест). Оставьте `EULA: "TRUE"`, `ENABLE_WHITELIST: "true"` и `TYPE: "PAPER"` как есть.',
                '**Откройте TCP 25565**: выполните `sudo ufw allow 25565/tcp` и откройте TCP 25565 в брандмауэре хостинг-провайдера.',
                '**Запустите сервер:** в `/opt/minecraft` выполните `docker compose up -d`, затем `docker compose logs -f minecraft`. Дождитесь в логах строки `Done (...)! For help, type "help"`. Выход из логов — `Ctrl+C`, контейнер продолжит работать.',
                '**Добавьте себя и друзей через RCON:** выполните `docker exec -i minecraft rcon-cli whitelist add YourName` и `docker exec -i minecraft rcon-cli op YourName` (вместо `YourName` укажите имя профиля Java Edition). RCON включён внутри контейнера по умолчанию со случайным паролем; порт 25575 наружу не публикуйте.',
                '**Проверьте порт при необходимости:** `sudo ss -tlnp | grep 25565` и `docker compose ps` (контейнер должен быть запущен); с другого ПК — `nc -vz -w 5 <IP_СЕРВЕРА> 25565`.',
                '**Заходите в игру:** добавьте `<IP_СЕРВЕРА>:25565` (или `127.0.0.1:25565` на самом хосте) в Minecraft Java 26.3. Docker сам обрабатывает EULA (`EULA: "TRUE"`) и Java внутри образа — ставить Java на хост не нужно.',
                '**Меняйте настройки позже** в `docker-compose.yml` и снова запускайте `docker compose up -d` (данные остаются в `./data`). Для обновления Paper смените `VERSION` / `PAPER_BUILD` или перезапустите с `LATEST`, предварительно сделав бэкап `./data`.',
              ],
            },
            {
              type: 'downloads',
              items: dockerDownloadsRu,
            },
            {
              type: 'code',
              filename: 'docker-compose.yml',
              lang: 'yaml',
              code: dockerComposeCode,
            },
            {
              type: 'code',
              filename: 'docker.sh',
              lang: 'bash',
              code: dockerCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Где лежат файлы сервера',
              text: 'На хосте всё находится в `./data`: `server.properties`, `world`, `world_nether`, `world_the_end`, `plugins`, `whitelist.json`, `ops.json`. `stop_grace_period: 90s` даёт Paper время сохранить мир при `docker compose stop` (у itzg `STOP_DURATION` по умолчанию — 60 секунд).',
            },
          ],
        },
        {
          id: 'linux',
          label: 'Linux',
          blocks: [
            {
              type: 'list',
              ordered: true,
              items: [
                '**Скачайте стабильный JAR Paper** с [papermc.io/downloads/paper](https://papermc.io/downloads/paper) — файл `paper-26.3-278.jar` (шаблон `paper-*.jar`); экспериментальные сборки 26.4.1 пропустите. Там же скачайте `eula.txt`, `server.properties` и `start.sh`.',
                '**Установите Java 25** (Eclipse Temurin 25 JRE) из репозитория Adoptium или из пакетов дистрибутива; проверьте, что `java -version` показывает `openjdk version "25..."` и `64-Bit`. Не используйте `-headless`-пакет.',
                '**Создайте `/opt/minecraft`** и положите JAR и готовые файлы прямо в неё — без вложенной папки — затем выполните `chmod +x start.sh`.',
                '**Отредактируйте `server.properties`**: поменяйте `motd`, `difficulty` и `max-players`; оставьте `server-port=25565`, `server-ip=` и `online-mode=true`. Сохраните файл.',
                '**Проверьте EULA:** в `eula.txt` должно быть `eula=true`.',
                '**Откройте TCP 25565**: выполните `sudo ufw allow 25565/tcp` (и откройте порт в брандмауэре хостинг-провайдера).',
                '**Запускайте сервер в `tmux` или `screen`**, чтобы он пережил отключение SSH: `tmux new -s minecraft`, `cd /opt/minecraft`, `./start.sh`. Дождитесь `Done (...)! For help, type "help"`. Отключиться от tmux — `Ctrl+B`, затем `D`.',
                '**Добавьте себя и друзей в консоли:** введите `whitelist add <ВашНик>`, затем `op <ВашНик>`; друзьям нужна команда `whitelist add <НикДруга>`.',
                '**Проверьте порт при необходимости:** `sudo ss -tlnp | grep 25565` должен показать процесс java; с другой машины выполните `nc -vz -w 5 <IP_СЕРВЕРА> 25565`.',
                '**Заходите в игру:** подключайтесь к `<IP_СЕРВЕРА>:25565` (или `127.0.0.1:25565` на самом сервере) с Minecraft Java 26.3; оставляйте `online-mode=true`, чтобы UUID игроков не менялись.',
              ],
            },
            {
              type: 'downloads',
              items: linuxDownloadsRu,
            },
            {
              type: 'code',
              filename: 'eula.txt',
              lang: 'text',
              code: eulaCode,
            },
            {
              type: 'code',
              filename: 'server.properties',
              lang: 'properties',
              code: serverPropertiesCode,
            },
            {
              type: 'code',
              filename: 'start.sh',
              lang: 'bash',
              code: linuxShCode,
            },
            {
              type: 'code',
              filename: 'linux.sh',
              lang: 'bash',
              code: linuxCommandsCode,
            },
            {
              type: 'callout',
              variant: 'tip',
              title: 'Данные и правило обновления',
              text: 'Папки мира, `plugins`, `config` и JSON-списки игроков лежат в `/opt/minecraft` рядом с JAR. Сохраняйте эту папку при обновлении Paper; заменяйте только JAR — после штатного `stop` и бэкапа.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      id: 'quick-answers',
      text: 'Быстрые ответы',
    },
    {
      type: 'list',
      items: [
        '**Не совпадают версии или Java?** Ошибка `UnsupportedClassVersionError` значит, что Java слишком старая: Paper 26.1+ (сейчас 26.3) нужна Java 25, legacy Paper 1.20–1.21.11 — Java 21 и запуск без `-XX:+UseCompactObjectHeaders`. У игроков тоже должна быть Minecraft Java 26.3; старый клиент или сервер покажет «Incompatible client» или «Outdated server». Если у друзей 1.21.x, скачайте Paper 1.21.11 и используйте Java 21.',
        '**Где менять MOTD, вайтлист, операторов и плагины?** MOTD, сложность, лимит игроков и порт лежат в `server.properties` (в Docker — переменные окружения в `docker-compose.yml`, остальное — в `data/server.properties`). В Minecraft Java 26.3 и Paper 26.3 вайтлист включён по умолчанию: добавляйте и удаляйте игроков командами `whitelist add <ник>` и `whitelist remove <ник>` — они сами пишут `whitelist.json`. Операторы хранятся в `ops.json` и меняются командами `op` / `deop`. Плагины — это `.jar`-файлы в папке `plugins/`, после добавления перезапустите сервер. Для цветного MOTD используйте [генератор MOTD](/ru/minecraft/motd-generator/) или [гайд по кастомизации](/ru/minecraft/guides/minecraft-motd-whitelist-announcements/).',
        '**Как обновить Paper и не потерять мир?** Остановите сервер штатно (`stop` или `docker compose stop`), сделайте бэкап папок мира и конфигов, скачайте новый `paper-*.jar`, замените только старый JAR (в папке должен остаться один JAR), запустите сервер и дождитесь `Done (...)! For help, type "help"`. В Docker смените `VERSION` / `PAPER_BUILD` или перезапустите с `LATEST`; папка `./data` останется на месте.',
        '**Как сохранить и безопасно остановить сервер?** В консоли сервера введите `save-all flush`, чтобы сразу записать все чанки, затем `stop`. Paper сохранит мир и завершится; дождитесь остановки процесса или контейнера. В бэкап берите `world/`, `world_nether/`, `world_the_end/`, `plugins/`, `config/`, `server.properties`, `whitelist.json`, `ops.json`, `banned-players.json`, `banned-ips.json`, `usercache.json` и `logs/` (в Docker — всю папку `./data`). Не копируйте папку мира у работающего сервера.',
        '**Частые ошибки новичков:** (1) двойной клик по JAR Paper или перенос `start.bat` от JAR — получаете `Unable to access jarfile` или `paper-*.jar not found`; (2) забыли `eula=true` или оставили в `PATH` Java 17/21; (3) не открыли TCP 25565 в брандмауэре Windows или на роутере либо пытаются зайти Bedrock-клиентом; (4) вписали внешний IP в `server-ip` — для обычного сервера это поле должно оставаться пустым, иначе Paper не сможет занять порт; (5) отдали под `-Xmx` всю RAM машины и не оставили памяти ОС и JVM.',
      ],
    },
    {
      type: 'heading',
      id: 'next',
      text: 'Более детальная настройка в серии гайдов',
    },
    {
      type: 'list',
      items: [
        'Подробный запуск на Windows, Docker и Linux с systemd: [гайд по запуску сервера Minecraft Paper](/ru/minecraft/guides/minecraft-linux-docker-deploy/).',
        'Оптимизация без поломки ферм (флаги Aikar, view и simulation distance, spark): [гайд по оптимизации Paper](/ru/minecraft/guides/paper-1-21-optimization/).',
        'MOTD, HEX-градиенты, вайтлист/операторы и объявления: [гайд по кастомизации сервера](/ru/minecraft/guides/minecraft-motd-whitelist-announcements/).',
        'Инструменты: [калькулятор RAM](/ru/minecraft/ram-calculator/), [генератор server.properties](/ru/minecraft/server-properties/), [генератор скриптов запуска](/ru/minecraft/start-script/), [проверка статуса сервера](/ru/minecraft/server-status/), [оптимизатор Paper](/ru/minecraft/paper-optimizer/), [генератор MOTD](/ru/minecraft/motd-generator/), [генератор вайтлиста](/ru/minecraft/whitelist-generator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=minecraft).',
      ],
    },
  ],
};

export default content;
