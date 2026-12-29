import type { GuideContent } from '../guides';

const steamCmdCode = [
  'sudo useradd -r -m -d /home/pzserver -s /bin/bash pzserver',
  'sudo -iu pzserver',
  '',
  'mkdir -p ~/steamcmd ~/pz-server',
  'cd ~/steamcmd',
  'curl -fsSL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz',
  './steamcmd.sh +force_install_dir ~/pz-server +login anonymous +app_update 380870 validate +quit',
].join('\n');

const heapEditCode = [
  'cd ~/pz-server',
  'cp ProjectZomboid64.json ProjectZomboid64.json.bak',
  'grep -nE -- \'-Xm[sx]\' ProjectZomboid64.json',
  "sed -i 's/\"-Xms[^\"]*\"/\"-Xms4G\"/; s/\"-Xmx[^\"]*\"/\"-Xmx6G\"/' ProjectZomboid64.json",
  'grep -nE -- \'-Xm[sx]\' ProjectZomboid64.json',
].join('\n');

const heapSnippetCode = [
  '{',
  '  "vmArgs": [',
  '    "-Xms6G",',
  '    "-Xmx6G",',
  '    "-XX:+UseZGC",',
  '    "-XX:+AlwaysPreTouch",',
  '    "-XX:-CreateCoredumpOnCrash",',
  '    "-XX:-OmitStackTraceInFastThrow"',
  '  ]',
  '}',
].join('\n');

const firstStartCode = [
  'cd ~/pz-server',
  './start-server.sh -servername servertest',
  '',
  '# On the very first launch the console asks:',
  '# Enter new administrator password:',
  '# Enter new administrator password again:',
  '',
  '# Once the server is running and has created ~/Zomboid/Server/servertest.ini,',
  '# stop it cleanly from the console so you can edit configs:',
  'quit',
].join('\n');

const systemdUnitCode = [
  '[Unit]',
  'Description=Project Zomboid Dedicated Server (servertest)',
  'After=network-online.target',
  'Wants=network-online.target',
  '',
  '[Service]',
  'Type=simple',
  'User=pzserver',
  'Group=pzserver',
  'WorkingDirectory=/home/pzserver/pz-server',
  'ExecStart=/home/pzserver/pz-server/start-server.sh -servername servertest',
  'Restart=on-failure',
  'RestartSec=20',
  'TimeoutStopSec=120',
  'LimitNOFILE=65536',
  '',
  '[Install]',
  'WantedBy=multi-user.target',
].join('\n');

const systemctlCode = [
  'sudo systemctl daemon-reload',
  'sudo systemctl enable --now zomboid',
  'sudo systemctl status zomboid',
  'sudo journalctl -u zomboid -f',
].join('\n');

const systemdFifoUnitCode = [
  '# Keep the same [Unit], [Install] and basic [Service] options as above, then add:',
  '[Service]',
  'User=pzserver',
  'Group=pzserver',
  'WorkingDirectory=/home/pzserver/pz-server',
  "ExecStartPre=/bin/sh -c 'rm -f /home/pzserver/pz-server/console.fifo && mkfifo -m 600 /home/pzserver/pz-server/console.fifo'",
  "ExecStart=/bin/sh -c 'exec /home/pzserver/pz-server/start-server.sh -servername servertest < /home/pzserver/pz-server/console.fifo'",
  "ExecStop=/bin/sh -c 'printf \"save\\n\" > /home/pzserver/pz-server/console.fifo; sleep 5; printf \"quit\\n\" > /home/pzserver/pz-server/console.fifo'",
  'TimeoutStopSec=180',
  'Restart=on-failure',
  'RestartSec=20',
].join('\n');

const ufwCode = [
  "sudo ufw allow OpenSSH",
  "sudo ufw allow 16261:16262/udp comment 'Project Zomboid game ports'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const sysctlCode = [
  "echo 'vm.max_map_count=262144' | sudo tee /etc/sysctl.d/99-zomboid.conf",
  'sudo sysctl --system',
].join('\n');

const verifyCode = [
  'sudo ss -ulpn | grep -E \'16261|16262\'',
  'tail -n 80 ~/Zomboid/Logs/*_DebugLog-server.txt',
].join('\n');

const windowsInstallCode = [
  'mkdir C:\\Servers\\Zomboid',
  'steamcmd.exe +force_install_dir C:\\Servers\\Zomboid +login anonymous +app_update 380870 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'setlocal',
  'title Project Zomboid Server (servertest)',
  'cd /d "%~dp0"',
  '',
  'rem Java heap: PZwiki sizing is 3 GB base + 500 MB per player (5 GB for 4 players).',
  'rem Raise both values for more players or mods, keeping 1.5-2 GB RAM free for Windows.',
  'set "PZ_XMS=5g"',
  'set "PZ_XMX=5g"',
  '',
  'if not exist "jre64\\bin\\java.exe" (',
  '  echo jre64\\bin\\java.exe not found in %~dp0',
  '  echo Install the Project Zomboid Dedicated Server files into this folder first ^(Steam app 380870^).',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  '".\\jre64\\bin\\java.exe" -Djava.awt.headless=true -Dzomboid.steam=1 -Dzomboid.znetlog=1 -XX:+UseZGC -XX:-CreateCoredumpOnCrash -XX:-OmitStackTraceInFastThrow -Xms%PZ_XMS% -Xmx%PZ_XMX% -Djava.library.path=natives/;natives/win64/;. -cp "java/;java/projectzomboid.jar" zombie.network.GameServer -servername servertest -statistic 0 %*',
  '',
  'echo.',
  'echo Server stopped.',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Project Zomboid UDP 16261-16262" -Direction Inbound -Protocol UDP -LocalPort 16261-16262 -Action Allow',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  zomboid:',
  '    image: docker.io/renegademaster/zomboid-dedicated-server:3.0.0',
  '    container_name: zomboid',
  '    restart: unless-stopped',
  '    ports:',
  '      - "16261:16261/udp"',
  '      - "16262:16262/udp"',
  '    environment:',
  '      TZ: "UTC"',
  '      # Server profile and PublicName. Rename servertest.ini and servertest_SandboxVars.lua if you change it.',
  '      SERVER_NAME: "servertest"',
  '      ADMIN_USERNAME: "admin"',
  '      ADMIN_PASSWORD: "change-me-admin"',
  '      SERVER_PASSWORD: "change-me"',
  '      PUBLIC_SERVER: "true"',
  '      MAX_PLAYERS: "4"',
  '      MAX_RAM: "5120m"',
  '      DEFAULT_PORT: "16261"',
  '      UDP_PORT: "16262"',
  '      PAUSE_ON_EMPTY: "true"',
  '      # RCON_PORT "0" disables RCON, so TCP 27015 is not published.',
  '      RCON_PORT: "0"',
  '      GAME_VERSION: "public"',
  '      GC_CONFIG: "ZGC"',
  '    volumes:',
  '      - ./ZomboidConfig:/home/steam/Zomboid',
  '      - ./ZomboidDedicatedServer:/home/steam/ZomboidDedicatedServer',
].join('\n');

const dockerCommandsCode = [
  'sudo mkdir -p /opt/pz-server/ZomboidConfig/Server /opt/pz-server/ZomboidDedicatedServer',
  'sudo chown -R 1000:1000 /opt/pz-server/ZomboidConfig /opt/pz-server/ZomboidDedicatedServer',
  'cd /opt/pz-server',
  'sudo ufw allow 16261:16262/udp',
  'docker compose up -d',
  'docker compose logs -f zomboid',
  'sudo ss -lunp | grep -E \'16261|16262\'',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'A Project Zomboid Build 42 dedicated server on Linux is lightweight to install but easy to undersize: the world simulation, zombie population and Workshop mods all compete for Java heap. Build 42 is the current stable branch (Build 42.23 since 14 December 2026, which also removed the public `legacy41` branch). This guide walks through the RAM formula, installing Steam app `380870` with SteamCMD, editing the heap in `ProjectZomboid64.json`, opening UDP 16261–16262, creating the first admin password, running the server under systemd and using the community Docker image.',
    },
    {
      type: 'heading',
      id: 'ram-sizing',
      text: '1. RAM allocation formula',
    },
    {
      type: 'paragraph',
      text: 'Plan memory around the player count, modpack weight and zombie population with the same formula as the RAM calculator: **base heap (light 2 GB, medium 4 GB, heavy 6.5 GB) + 0.45 GB per player × zombie multiplier (Normal 1.0, High 1.2, Insane 1.45)**, but never below PZwiki’s vanilla baseline of **3 GB + 0.5 GB per player (5 GB for 4 players)**, then round up to the next tier (4, 5, 6, 8, 10, 12, 16, 20, 24, 32 or 48 GB). Add an OS/system buffer outside the heap: 2 GB for heaps below 16 GB and 4 GB at 16 GB or more. Recommended vCPU is 2 up to 6 GB heap, 4 up to 12 GB, 6 up to 24 GB and 8 above that. Keep `-Xmx` below the total VPS RAM so the OOM killer never touches the server.',
    },
    {
      type: 'list',
      items: [
        '4 players, light mods, Normal zombies: PZwiki baseline 3 GB + 0.5 × 4 = 5 GB → 5 GB heap tier + 2 GB OS buffer = 7 GB VPS, `-Xmx5G`, 2 vCPU.',
        '10 players, medium mods, Normal zombies: 4 GB + 0.45 × 10 × 1.0 = 8.5 GB → 10 GB heap tier + 2 GB OS buffer = 12 GB VPS, `-Xmx10G`, 4 vCPU.',
        '16 players, heavy mods, High zombies: 6.5 GB + 0.45 × 16 × 1.2 = 15.14 GB → 16 GB heap tier + 4 GB OS buffer = 20 GB VPS, `-Xmx16G`, 6 vCPU.',
        'CPU: the calculator recommends 2 vCPU for heaps up to 6 GB, 4 up to 12 GB, 6 up to 24 GB and 8 above that; zombie count, map streaming and mods benefit from a fast single core more than many slow cores.',
        'Disk: 10–20 GB SSD/NVMe for the server, saves, logs and Workshop content; leave room for backups.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'MaxPlayers is not a memory plan',
      text: 'Setting `MaxPlayers=32` on a 4 GB server does not make it able to host 32 players. PZ loads map cells and simulates zombies around online players, so the practical player cap is limited by CPU, heap and mod count long before the INI limit.',
    },
    {
      type: 'heading',
      id: 'steamcmd-install',
      text: '2. Install the dedicated server with SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Project Zomboid Dedicated Server is Steam App `380870` and installs with an anonymous SteamCMD login. Run it as a dedicated non-root `pzserver` user, install into `/home/pzserver/pz-server` and update later with the same `app_update 380870 validate` command. The game client app is `108600`; Workshop items are downloaded into the server’s Steam workshop content folder when the server starts.',
    },
    {
      type: 'code',
      filename: 'install-pz.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'Build 42.23 is the current stable branch, so the default SteamCMD command above installs it. The public `legacy41` branch was removed on 14 December 2026 with the 42.23 release. Build 41 survives only as the hidden `legacy41backup` branch with the password `UseAtOwnRisk`; The Indie Stone calls it temporary, unsupported and used at your own risk as a rollback to finish old saves. Stay on Build 42 for a new server, and never install both builds into the same directory because Build 42 worlds are not compatible with Build 41 saves.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Verify the download',
      text: 'After SteamCMD finishes, confirm that `~/pz-server/start-server.sh`, `ProjectZomboid64.json` and the `java` folder exist. The `validate` flag re-checks missing files if an update was interrupted.',
    },
    {
      type: 'heading',
      id: 'heap-flags',
      text: '3. Set the heap in ProjectZomboid64.json',
    },
    {
      type: 'paragraph',
      text: 'On Linux the launcher script reads `ProjectZomboid64.json` from the server directory. Its `vmArgs` array contains `-Xms` and `-Xmx` heap flags plus JVM options. Back up the file, replace only the heap values with your calculated sizes and keep the other VM arguments intact. Set `-Xms` equal to or lower than `-Xmx`; for a stable server many admins use the same value for both. The excerpt uses the ZGC profile from the PZwiki Build 42 example; G1GC remains a valid alternative if you prefer the classic pause-time flags.',
    },
    {
      type: 'code',
      filename: 'edit-heap.sh',
      lang: 'bash',
      code: heapEditCode,
    },
    {
      type: 'code',
      filename: 'ProjectZomboid64.json (excerpt)',
      lang: 'json',
      code: heapSnippetCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Do not give PZ all host RAM',
      text: 'A JVM at `-Xmx16G` on a 16 GB VPS leaves nothing for Linux, the page cache or off-heap memory and the server will be killed under load. Keep at least 1–2 GB outside the heap, and check `free -h` and `journalctl -k | grep -i oom` after crashes.',
    },
    {
      type: 'heading',
      id: 'first-start',
      text: '4. First start, admin password and servertest.ini',
    },
    {
      type: 'paragraph',
      text: 'Run the server once in the foreground as `pzserver` with `-servername servertest` (or your chosen profile name). On the first run it creates the database and pauses at the console prompt asking for a new administrator password. Type a strong password twice, let initialization finish, then stop the server cleanly with the console command `quit` before editing configuration files.',
    },
    {
      type: 'code',
      filename: 'first-start.sh',
      lang: 'bash',
      code: firstStartCode,
    },
    {
      type: 'paragraph',
      text: 'The first run creates `~/Zomboid/Server/servertest.ini` and `servertest_SandboxVars.lua` along with the world under `~/Zomboid/Saves/Multiplayer/servertest`. Your admin account is named `admin`; use it with the password you set when logging in from the game client. Back up the INI and SandboxVars files before making changes, and use the generator below to build consistent player slots, PvP, safehouse and workshop settings.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-ini',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Stop before editing configs',
      text: 'Project Zomboid can write server state back to `servertest.ini` during shutdown. Edit `servertest.ini`, `servertest_SandboxVars.lua` and `ProjectZomboid64.json` only while the server is stopped, then start it again.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: '5. Open UDP 16261–16262 with ufw',
    },
    {
      type: 'paragraph',
      text: 'The default game port is `DefaultPort=16261` (UDP) and the second network port is `UDPPort=16262` (UDP). Both must be reachable from the internet. Allow SSH first, then open the UDP range; if you also enable RCON later, restrict TCP 27015 to your admin IP only.',
    },
    {
      type: 'code',
      filename: 'ufw-zomboid.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Also open UDP 16261–16262 in your VPS provider’s firewall or security group. If you change `DefaultPort`, keep `UDPPort` one above it and open the matching range. Build the matching UFW, firewalld, iptables, Windows or router rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=project-zomboid).',
    },
    {
      type: 'heading',
      id: 'systemd',
      text: '6. Run the server with a systemd unit',
    },
    {
      type: 'paragraph',
      text: 'Once the first-run prompt is done and world files exist, switch to systemd so the server starts at boot and restarts after crashes. The unit below runs as `pzserver` from the install directory and uses the same `servertest` profile every time.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/zomboid.service',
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
      type: 'callout',
      variant: 'warning',
      title: 'SIGTERM can interrupt a save',
      text: 'A plain `systemctl stop zomboid` sends SIGTERM to the Java process. Project Zomboid may be terminated before it finishes writing the world, so a normal stop is not a guaranteed clean shutdown. Prefer sending `save` and then `quit` through the server console or RCON first, wait for the process to exit, and only back up `~/Zomboid/Saves/Multiplayer` and `~/Zomboid/Server` after that clean `quit`.',
    },
    {
      type: 'paragraph',
      text: 'If you want systemd itself to ask the server to save and quit, give it a FIFO console socket and an `ExecStop` that writes `save` and `quit`:',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/zomboid.service (FIFO ExecStop excerpt)',
      lang: 'ini',
      code: systemdFifoUnitCode,
    },
    {
      type: 'paragraph',
      text: 'Wait until `systemctl status zomboid` reports the unit as inactive before copying `~/Zomboid/Saves/Multiplayer/servertest` and `~/Zomboid/Server` to your backup location — a backup taken while the server is still shutting down can contain a half-written save.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Raise vm.max_map_count on busy modded servers',
      text: 'Large maps and modded servers can hit the Linux virtual memory map limit. If the server log complains about `max_map_count`, apply the sysctl setting and reboot or run `sysctl --system`.',
    },
    {
      type: 'code',
      filename: 'sysctl-zomboid.sh',
      lang: 'bash',
      code: sysctlCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: '7. Verify ports, logs and first login',
    },
    {
      type: 'paragraph',
      text: 'Check that the Java process is listening, follow the boot log for map load errors and connect from the game client with the VPS IP and port `16261`. Log in as `admin` with the password you created on first start, confirm the world loads and then character creation works before inviting players.',
    },
    {
      type: 'code',
      filename: 'verify-zomboid.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Give the first map load time',
      text: 'The first boot generates and caches world data, which can take several minutes on a small VPS. Do not keep restarting while the log is still processing map cells; wait for the server to report that it is ready and accepting connections.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '8. Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `380870` into `C:\\Servers\\Zomboid` with the command below (`+login anonymous` is required). You can also install Project Zomboid Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. If the server fails to start with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`, install the Visual C++ Redistributable 2015–2022 x64. Create `servertest.ini` and `servertest_SandboxVars.lua` with the [Project Zomboid Config Generator](/en/project-zomboid/server-ini/) and sandbox generator, then launch the server with the standalone `start_pz.bat` below. It uses the same `java/;java/projectzomboid.jar` classpath as the stock `StartServer64.bat` and your chosen heap, so you do not need to edit the stock launcher; set `PZ_XMS` and `PZ_XMX` to the RAM calculator result.',
    },
    {
      type: 'code',
      filename: 'install-zomboid.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start_pz.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Do not launch the stock StartServer64.bat unchanged',
      text: 'The stock `StartServer64.bat` asks for 16 GB of heap in its `java.exe` line, so it fails on hosts with less RAM or with any smaller calculated heap. Use the standalone `start_pz.bat` below (or set the stock heap flags to your calculated value, for example `-Xms5g -Xmx5g` for 4 players), and keep the ZGC or G1GC flags from the RAM calculator. Leave 2–4 GB of RAM free for Windows, as in the RAM formula above.',
    },
    {
      type: 'paragraph',
      text: 'Compare the Linux and Windows paths for server files, heap settings, INI config and world saves:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Server files: `/home/pzserver/pz-server/`', 'Server files: `C:\\Servers\\Zomboid\\`'],
        [
          'Heap JSON: `/home/pzserver/pz-server/ProjectZomboid64.json`',
          'Heap JSON: `C:\\Servers\\Zomboid\\ProjectZomboid64.json`',
        ],
        ['Server INI: `~/Zomboid/Server/servertest.ini`', 'Server INI: `%USERPROFILE%\\Zomboid\\Server\\servertest.ini`'],
        [
          'World save: `~/Zomboid/Saves/Multiplayer/servertest/`',
          'World save: `%USERPROFILE%\\Zomboid\\Saves\\Multiplayer\\servertest\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open UDP 16261–16262 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=project-zomboid).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'docker',
      text: '9. Docker alternative (community image)',
    },
    {
      type: 'paragraph',
      text: 'Docker is not required, but on a Linux host with Docker Engine and the Compose plugin you can run the same dedicated server with the community image `docker.io/renegademaster/zomboid-dedicated-server:3.0.0` (published 12 December 2026, linux/amd64 only). It is not officially supported by The Indie Stone; the variables and mounts below follow its README and start script, and match the Docker tab of the [Project Zomboid quick start](/en/project-zomboid/guides/zomboid-beginner-quickstart/).',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        '**Create the host folders** with the commands below. The container runs as user `steam` (uid/gid `1000:1000`), so `ZomboidConfig` and `ZomboidDedicatedServer` must be writable by that user; folder names and mounts must match the Compose file.',
        '**Save `docker-compose.yml`** in `/opt/pz-server/` and put `servertest.ini` and `servertest_SandboxVars.lua` in `/opt/pz-server/ZomboidConfig/Server/`. Keep `SERVER_NAME: "servertest"`: this image uses the value both as the profile name (file names) and as `PublicName`.',
        '**Edit the passwords** `ADMIN_PASSWORD` and `SERVER_PASSWORD` in `docker-compose.yml`. In Docker change the join password there, not in `servertest.ini`: on every start the image rewrites `Password`, `PublicName`, `Open`, `MaxPlayers`, `DefaultPort`, `UDPPort`, `Map`, `Mods`, `WorkshopItems`, `PauseEmpty`, `SaveWorldEveryMinutes` and the RCON keys from the environment. `PUBLIC_SERVER` controls the INI `Open` setting, not `Public`.',
        '**Check heap, version and RCON:** `MAX_RAM: "5120m"` is the Java heap (5 GB fits 4 players without mods; raise it for mods or more players), `GAME_VERSION: "public"` installs the current stable Build 42.23 through SteamCMD at container start, and `RCON_PORT: "0"` disables RCON so TCP 27015 stays unpublished. With RCON disabled the image has no typing console and `docker compose stop` only sends SIGTERM.',
        '**Open UDP 16261–16262** with `sudo ufw allow 16261:16262/udp` and in your hosting provider’s firewall. Do not publish TCP 27015 unless you enable RCON with a long `RCON_PASSWORD`; keep that port restricted to your admin IP.',
        '**Start and verify the container:** `cd /opt/pz-server && docker compose up -d`, follow `docker compose logs -f zomboid` until `*** SERVER STARTED ****` and `LuaNet: Initialization [DONE]`, and check the UDP sockets with `sudo ss -lunp | grep -E \'16261|16262\'`. Restarting the container re-runs SteamCMD for the `public` branch, and a newer image release can be pulled by changing the tag and running `docker compose up -d`.',
        '**Join the game** at the host’s `IP:16261` (or `127.0.0.1:16261` on the Docker host). Admins log in with `ADMIN_USERNAME` and `ADMIN_PASSWORD`; players use `SERVER_PASSWORD`. Saves live on the host in `/opt/pz-server/ZomboidConfig/Saves/Multiplayer/servertest/`.',
      ],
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
      variant: 'warning',
      title: 'Community image, no interactive console',
      text: 'The image is maintained by a community member, not The Indie Stone. It has no interactive server console: enable RCON only if you need to send `save` and `quit` commands, and never expose TCP 27015 to the whole internet. Back up `/opt/pz-server/ZomboidConfig/` (configs and saves) and `/opt/pz-server/ZomboidDedicatedServer/` before updating.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '10. Deployment checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Estimate memory with base heap (2/4/6.5 GB by modpack) + 0.45 GB × players × zombie multiplier, never below PZwiki’s 3 GB base plus 500 MB per player (5 GB for 4 players), round up to the calculator tier, add the 2–4 GB OS buffer and set `-Xmx` below the VPS RAM in `ProjectZomboid64.json` (Linux) or `start_pz.bat` / `StartServer64.bat` (Windows).',
        'Install app `380870` into `/home/pzserver/pz-server` with SteamCMD and run it as the `pzserver` user.',
        'Start once in the foreground, create the admin password and stop with `quit`.',
        'Open UDP 16261–16262 in ufw and the provider firewall.',
        'Create and enable the `zomboid.service` systemd unit for boot start and crash recovery, or run the Docker Compose service on a Linux host.',
        'Join with the game client as `admin`, verify the world loads and back up the save and config files.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер Project Zomboid Build 42 на Linux прост в установке, но его легко недооценить по памяти: симуляция мира, популяция зомби и моды Workshop делят между собой heap Java. Build 42 — текущая стабильная ветка (Build 42.23 с 14 декабря 2026 года; тогда же удалили публичную ветку `legacy41`). В этом руководстве разберём формулу RAM, установку Steam-приложения `380870` через SteamCMD, правку heap в `ProjectZomboid64.json`, открытие UDP 16261–16262, создание первого пароля администратора, запуск сервера через systemd и вариант с образом сообщества для Docker.',
    },
    {
      type: 'heading',
      id: 'ram-sizing',
      text: '1. Формула расчёта RAM',
    },
    {
      type: 'paragraph',
      text: 'Планируйте память по числу игроков, тяжести модпака и популяции зомби по той же формуле, что и калькулятор RAM: **базовый heap (лёгкий 2 ГБ, средний 4 ГБ, тяжёлый 6,5 ГБ) + 0,45 ГБ на игрока × множитель зомби (Normal 1.0, High 1.2, Insane 1.45)**, но не ниже ванильного минимума PZwiki **3 ГБ + 0,5 ГБ на игрока (5 ГБ на 4 игроков)**, затем округлите вверх до ступени (4, 5, 6, 8, 10, 12, 16, 20, 24, 32 или 48 ГБ). Добавьте буфер ОС вне heap: 2 ГБ при heap меньше 16 ГБ и 4 ГБ при 16 ГБ и выше. Рекомендуемые vCPU: 2 до 6 ГБ heap, 4 до 12 ГБ, 6 до 24 ГБ и 8 выше. Держите `-Xmx` ниже общего объёма RAM VPS, чтобы OOM-killer не трогал сервер.',
    },
    {
      type: 'list',
      items: [
        '4 игрока, лёгкие моды, Normal-зомби: минимум PZwiki 3 ГБ + 0,5 × 4 = 5 ГБ → ступень 5 ГБ heap + 2 ГБ буфер ОС = VPS 7 ГБ, `-Xmx5G`, 2 vCPU.',
        '10 игроков, средние моды, Normal-зомби: 4 ГБ + 0,45 × 10 × 1.0 = 8,5 ГБ → ступень 10 ГБ heap + 2 ГБ буфер ОС = VPS 12 ГБ, `-Xmx10G`, 4 vCPU.',
        '16 игроков, тяжёлые моды, High-зомби: 6,5 ГБ + 0,45 × 16 × 1.2 = 15,14 ГБ → ступень 16 ГБ heap + 4 ГБ буфер ОС = VPS 20 ГБ, `-Xmx16G`, 6 vCPU.',
        'CPU: калькулятор рекомендует 2 vCPU для heap до 6 ГБ, 4 до 12 ГБ, 6 до 24 ГБ и 8 выше; число зомби, потоковая загрузка карты и моды больше зависят от быстрого ядра, чем от множества медленных ядер.',
        'Диск: 10–20 ГБ SSD/NVMe под сервер, сохранения, логи и контент Workshop; оставьте место под бэкапы.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'MaxPlayers — это ещё не план по памяти',
      text: 'Значение `MaxPlayers=32` на сервере с 4 ГБ не позволит принять 32 игрока. PZ загружает ячейки карты и симулирует зомби вокруг онлайн-игроков, поэтому реальный предел упирается в CPU, heap и число модов задолго до лимита INI.',
    },
    {
      type: 'heading',
      id: 'steamcmd-install',
      text: '2. Установка выделенного сервера через SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Project Zomboid Dedicated Server — это Steam-приложение `380870`, которое ставится анонимным логином SteamCMD. Запускайте его от отдельного непривилегированного пользователя `pzserver`, устанавливайте в `/home/pzserver/pz-server`, а обновляйте той же командой `app_update 380870 validate`. Клиентское приложение — `108600`; предметы Workshop скачиваются в папку Steam workshop сервера при его запуске.',
    },
    {
      type: 'code',
      filename: 'install-pz.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'Build 42.23 — текущая стабильная ветка, поэтому команда SteamCMD выше устанавливает именно её. Публичную ветку `legacy41` удалили 14 декабря 2026 года вместе с релизом 42.23. Build 41 остался только как скрытая ветка `legacy41backup` с паролем `UseAtOwnRisk`: The Indie Stone называет её временной, без поддержки и используемой на свой риск для отката и завершения старых сохранений. Для нового сервера выбирайте Build 42 и не ставьте обе сборки в один каталог: миры Build 42 несовместимы с сохранениями Build 41.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Проверьте загрузку',
      text: 'После завершения SteamCMD убедитесь, что существуют `~/pz-server/start-server.sh`, `ProjectZomboid64.json` и папка `java`. Флаг `validate` перепроверит недостающие файлы, если обновление прервалось.',
    },
    {
      type: 'heading',
      id: 'heap-flags',
      text: '3. Настройка heap в ProjectZomboid64.json',
    },
    {
      type: 'paragraph',
      text: 'На Linux скрипт запуска читает `ProjectZomboid64.json` из папки сервера. В массиве `vmArgs` лежат флаги heap `-Xms` и `-Xmx` и опции JVM. Сделайте копию файла, замените только значения heap на рассчитанные и не трогайте остальные аргументы VM. Ставьте `-Xms` равным `-Xmx` или меньше; для стабильного сервера многие админы используют одинаковые значения. В примере используется профиль ZGC из примера PZwiki для Build 42; G1GC остаётся допустимой альтернативой, если вы предпочитаете классические флаги пауз.',
    },
    {
      type: 'code',
      filename: 'edit-heap.sh',
      lang: 'bash',
      code: heapEditCode,
    },
    {
      type: 'code',
      filename: 'ProjectZomboid64.json (excerpt)',
      lang: 'json',
      code: heapSnippetCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Не отдавайте PZ всю RAM хоста',
      text: 'JVM с `-Xmx16G` на VPS с 16 ГБ не оставит ничего Linux, кэшу страниц и внехиповой памяти — сервер убьют под нагрузкой. Оставляйте минимум 1–2 ГБ вне heap и после падений проверяйте `free -h` и `journalctl -k | grep -i oom`.',
    },
    {
      type: 'heading',
      id: 'first-start',
      text: '4. Первый запуск, пароль админа и servertest.ini',
    },
    {
      type: 'paragraph',
      text: 'Запустите сервер один раз в переднем плане от `pzserver` с `-servername servertest` (или выбранным именем профиля). При первом запуске он создаёт базу данных и останавливается в консоли с запросом нового пароля администратора. Введите надёжный пароль дважды, дождитесь завершения инициализации и корректно остановите сервер консольной командой `quit` перед правкой конфигов.',
    },
    {
      type: 'code',
      filename: 'first-start.sh',
      lang: 'bash',
      code: firstStartCode,
    },
    {
      type: 'paragraph',
      text: 'Первый запуск создаёт `~/Zomboid/Server/servertest.ini` и `servertest_SandboxVars.lua`, а мир появляется в `~/Zomboid/Saves/Multiplayer/servertest`. Ваш аккаунт администратора называется `admin`; используйте его с заданным паролем при входе из игрового клиента. Сделайте копию INI и SandboxVars перед изменениями и используйте генератор ниже, чтобы собрать согласованные слоты, PvP, убежища и настройки Workshop.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-ini',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Остановите сервер перед правкой конфигов',
      text: 'Project Zomboid может записать состояние сервера обратно в `servertest.ini` при остановке. Редактируйте `servertest.ini`, `servertest_SandboxVars.lua` и `ProjectZomboid64.json` только при остановленном сервере, затем запускайте его снова.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: '5. Открываем UDP 16261–16262 через ufw',
    },
    {
      type: 'paragraph',
      text: 'Основной игровой порт по умолчанию — `DefaultPort=16261` (UDP), второй сетевой порт — `UDPPort=16262` (UDP). Оба должны быть доступны из интернета. Сначала разрешите SSH, затем откройте диапазон UDP; если позже включите RCON, ограничьте TCP 27015 только админским IP.',
    },
    {
      type: 'code',
      filename: 'ufw-zomboid.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'Также откройте UDP 16261–16262 в файрволе или security group вашего VPS-провайдера. Если меняете `DefaultPort`, оставляйте `UDPPort` на единицу больше и открывайте соответствующий диапазон. Соберите подходящие правила для UFW, firewalld, iptables, Windows или роутера в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=project-zomboid).',
    },
    {
      type: 'heading',
      id: 'systemd',
      text: '6. Запуск сервера через systemd-юнит',
    },
    {
      type: 'paragraph',
      text: 'Когда первый запуск с созданием пароля завершён и файлы мира существуют, переходите на systemd — сервер будет стартовать при загрузке и перезапускаться после падений. Юнит ниже работает от `pzserver` в каталоге установки и всегда использует профиль `servertest`.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/zomboid.service',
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
      type: 'callout',
      variant: 'warning',
      title: 'SIGTERM может прервать сохранение',
      text: 'Обычный `systemctl stop zomboid` отправляет SIGTERM Java-процессу. Project Zomboid может завершиться до того, как допишет мир, поэтому обычная остановка через systemd не гарантирует корректное сохранение. Лучше сначала отправить `save`, а затем `quit` через консоль сервера или RCON, дождаться выхода процесса и только после чистого `quit` делать бэкап `~/Zomboid/Saves/Multiplayer` и `~/Zomboid/Server`.',
    },
    {
      type: 'paragraph',
      text: 'Если вы хотите, чтобы systemd сам просил сервер сохраниться и выйти, дайте ему FIFO-сокет консоли и `ExecStop`, который записывает `save` и `quit`:',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/zomboid.service (FIFO ExecStop, фрагмент)',
      lang: 'ini',
      code: systemdFifoUnitCode,
    },
    {
      type: 'paragraph',
      text: 'Дождитесь, пока `systemctl status zomboid` покажет, что юнит неактивен, прежде чем копировать `~/Zomboid/Saves/Multiplayer/servertest` и `~/Zomboid/Server` в место бэкапа — бэкап во время остановки может содержать недописанное сохранение.',
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Увеличьте vm.max_map_count на нагруженных модовых серверах',
      text: 'Большие карты и серверы с модами могут упереться в лимит карт виртуальной памяти Linux. Если в логе сервера есть жалобы на `max_map_count`, примените настройку sysctl и перезагрузитесь или выполните `sysctl --system`.',
    },
    {
      type: 'code',
      filename: 'sysctl-zomboid.sh',
      lang: 'bash',
      code: sysctlCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: '7. Проверка портов, логов и первого входа',
    },
    {
      type: 'paragraph',
      text: 'Проверьте, что Java-процесс слушает порты, проследите лог запуска на ошибки загрузки карты и подключитесь игровым клиентом по IP VPS и порту `16261`. Войдите как `admin` с паролем из первого запуска, убедитесь, что мир загружается и создание персонажа работает, прежде чем приглашать игроков.',
    },
    {
      type: 'code',
      filename: 'verify-zomboid.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Дайте время первой загрузке карты',
      text: 'Первый запуск генерирует и кэширует данные мира, что на небольшом VPS может занять несколько минут. Не перезапускайте сервер снова и снова, пока лог ещё обрабатывает ячейки карты; дождитесь сообщения, что сервер готов принимать подключения.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '8. Настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `380870` в `C:\\Servers\\Zomboid` командой ниже (`+login anonymous` обязателен). Также можно установить Project Zomboid Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Если сервер не стартует из-за отсутствия `VCRUNTIME140.dll` или `MSVCP140.dll`, установите Visual C++ Redistributable 2015–2022 x64. Создайте `servertest.ini` и `servertest_SandboxVars.lua` в [генераторе конфига Project Zomboid](/ru/project-zomboid/server-ini/) и генераторе песочницы, затем запускайте сервер отдельным `start_pz.bat` ниже. Он использует тот же classpath `java/;java/projectzomboid.jar`, что и стоковый `StartServer64.bat`, и выбранный heap, поэтому править стандартный лаунчер не нужно; задайте `PZ_XMS` и `PZ_XMX` по результату калькулятора RAM.',
    },
    {
      type: 'code',
      filename: 'install-zomboid.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start_pz.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Не запускайте стандартный StartServer64.bat без изменений',
      text: 'В стандартном `StartServer64.bat` в строке `java.exe` запрошено 16 ГБ heap, поэтому на хостах с меньшим объёмом RAM или с любым меньшим рассчитанным heap он не запустится. Используйте отдельный `start_pz.bat` ниже (или выставьте в стандартном файле свои значения heap, например `-Xms5g -Xmx5g` для 4 игроков) и сохраните флаги ZGC или G1GC из калькулятора RAM. Оставьте 2–4 ГБ RAM свободными для Windows, как в формуле выше.',
    },
    {
      type: 'paragraph',
      text: 'Сравните пути Linux и Windows для файлов сервера, настроек heap, INI и сохранений мира:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Файлы сервера: `/home/pzserver/pz-server/`', 'Файлы сервера: `C:\\Servers\\Zomboid\\`'],
        [
          'Heap JSON: `/home/pzserver/pz-server/ProjectZomboid64.json`',
          'Heap JSON: `C:\\Servers\\Zomboid\\ProjectZomboid64.json`',
        ],
        ['Server INI: `~/Zomboid/Server/servertest.ini`', 'Server INI: `%USERPROFILE%\\Zomboid\\Server\\servertest.ini`'],
        [
          'Сохранение мира: `~/Zomboid/Saves/Multiplayer/servertest/`',
          'Сохранение мира: `%USERPROFILE%\\Zomboid\\Saves\\Multiplayer\\servertest\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 16261–16262 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=project-zomboid).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'docker',
      text: '9. Вариант с Docker (образ сообщества)',
    },
    {
      type: 'paragraph',
      text: 'Docker не обязателен, но на Linux-хосте с Docker Engine и плагином Compose можно запустить тот же выделенный сервер на образе сообщества `docker.io/renegademaster/zomboid-dedicated-server:3.0.0` (опубликован 12 декабря 2026 года, только linux/amd64). Образ не поддерживается The Indie Stone; переменные и точки монтирования ниже взяты из его README и файла запуска и совпадают с вкладкой Docker в [быстром старте Project Zomboid](/ru/project-zomboid/guides/zomboid-beginner-quickstart/).',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        '**Создайте папки на хосте** командами ниже. Контейнер работает от пользователя `steam` (uid/gid `1000:1000`), поэтому `ZomboidConfig` и `ZomboidDedicatedServer` должны быть доступны ему на запись; имена папок и монтирование должны совпадать с Compose-файлом.',
        '**Сохраните `docker-compose.yml`** в `/opt/pz-server/`, а `servertest.ini` и `servertest_SandboxVars.lua` положите в `/opt/pz-server/ZomboidConfig/Server/`. Не меняйте `SERVER_NAME: "servertest"`: образ использует это значение и как имя профиля (имена файлов), и как `PublicName`.',
        '**Смените пароли** `ADMIN_PASSWORD` и `SERVER_PASSWORD` в `docker-compose.yml`. В Docker пароль для входа меняйте здесь, а не в `servertest.ini`: при каждом старте образ перезаписывает `Password`, `PublicName`, `Open`, `MaxPlayers`, `DefaultPort`, `UDPPort`, `Map`, `Mods`, `WorkshopItems`, `PauseEmpty`, `SaveWorldEveryMinutes` и ключи RCON из переменных окружения. `PUBLIC_SERVER` управляет параметром INI `Open`, а не `Public`.',
        '**Проверьте heap, версию и RCON:** `MAX_RAM: "5120m"` — это heap Java (5 ГБ хватает на 4 игроков без модов; больше нужно для модов и игроков), `GAME_VERSION: "public"` устанавливает через SteamCMD текущую стабильную сборку Build 42.23 при запуске контейнера, а `RCON_PORT: "0"` отключает RCON, поэтому TCP 27015 не публикуется. Без RCON у образа нет консоли для ввода команд, и `docker compose stop` отправляет только SIGTERM.',
        '**Откройте UDP 16261–16262** командой `sudo ufw allow 16261:16262/udp` и в файрволе хостинг-провайдера. Не публикуйте TCP 27015, если не включаете RCON с длинным `RCON_PASSWORD`; держите этот порт закрытым для всех, кроме админского IP.',
        '**Запустите и проверьте контейнер:** `cd /opt/pz-server && docker compose up -d`, смотрите `docker compose logs -f zomboid` до строк `*** SERVER STARTED ****` и `LuaNet: Initialization [DONE]` и проверьте UDP-сокеты командой `sudo ss -lunp | grep -E \'16261|16262\'`. Перезапуск контейнера снова запускает SteamCMD для ветки `public`, а новый релиз образа можно получить сменой тега и командой `docker compose up -d`.',
        '**Зайдите в игру** по адресу `IP:16261` хоста (или `127.0.0.1:16261` на Docker-хосте). Админ входит с `ADMIN_USERNAME` и `ADMIN_PASSWORD`, игроки — с `SERVER_PASSWORD`. Сохранения лежат на хосте в `/opt/pz-server/ZomboidConfig/Saves/Multiplayer/servertest/`.',
      ],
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
      variant: 'warning',
      title: 'Образ сообщества, без интерактивной консоли',
      text: 'Образ поддерживается участником сообщества, а не The Indie Stone. У образа нет интерактивной консоли сервера: включайте RCON, только если нужно отправлять `save` и `quit`, и никогда не открывайте TCP 27015 всему интернету. Перед обновлением сделайте бэкап `/opt/pz-server/ZomboidConfig/` (конфиги и сохранения) и `/opt/pz-server/ZomboidDedicatedServer/`.',
    },
    {
      type: 'heading',
      id: 'checklist',
      text: '10. Чек-лист развёртывания',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Оцените память по формуле базовый heap (2/4/6,5 ГБ по модпаку) + 0,45 ГБ × игроки × множитель зомби, но не ниже минимума PZwiki 3 ГБ базово плюс 500 МБ на игрока (5 ГБ на 4 игроков), округлите до ступени калькулятора, добавьте буфер ОС 2–4 ГБ и выставьте `-Xmx` ниже объёма RAM VPS в `ProjectZomboid64.json` (Linux) или `start_pz.bat` / `StartServer64.bat` (Windows).',
        'Установите приложение `380870` в `/home/pzserver/pz-server` через SteamCMD и запускайте от пользователя `pzserver`.',
        'Запустите один раз в переднем плане, создайте пароль админа и остановите через `quit`.',
        'Откройте UDP 16261–16262 в ufw и файрволе провайдера.',
        'Создайте и включите systemd-юнит `zomboid.service` для автозапуска и восстановления после падений или запустите сервис Docker Compose на Linux-хосте.',
        'Подключитесь игровым клиентом как `admin`, проверьте загрузку мира и сделайте бэкап сохранения и конфигов.',
      ],
    },
  ],
};

export default content;
