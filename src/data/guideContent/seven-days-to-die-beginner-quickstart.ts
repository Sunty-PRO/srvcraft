import type { GuideContent } from '../guides';

const serverConfigXml = [
  '<?xml version="1.0"?>',
  '<!--',
  '  7 Days to Die V3.x dedicated server config (December 2026).',
  '  Edit ServerName, ServerPassword and GameName below, then save the file.',
  '  Keep values inside double quotes and escape & < > " as &amp; &lt; &gt; &quot;.',
  '  Gameplay rules (difficulty, Blood Moon, loot, XP) are NOT set here: open Sandbox Options',
  '  in the game, copy the Sandbox Code and paste it into SandboxCode below.',
  '-->',
  '<ServerSettings>',
  '  <!-- Server identity -->',
  '  <property name="ServerName" value="SrvCraft 7 Days to Die" />',
  '  <property name="ServerDescription" value="A 7 Days to Die server" />',
  '  <property name="ServerPassword" value="1234" />',
  '  <property name="Region" value="Europe" />',
  '  <property name="Language" value="English" />',
  '',
  '  <!-- Network -->',
  '  <property name="ServerPort" value="26900" />',
  '  <property name="ServerVisibility" value="2" />',
  '  <property name="ServerDisabledNetworkProtocols" value="SteamNetworking" />',
  '  <property name="ServerMaxPlayerCount" value="8" />',
  '',
  '  <!-- Admin interfaces: web dashboard off, Telnet on localhost only (empty password) -->',
  '  <property name="WebDashboardEnabled" value="false" />',
  '  <property name="WebDashboardPort" value="8080" />',
  '  <property name="TelnetEnabled" value="true" />',
  '  <property name="TelnetPort" value="8081" />',
  '  <property name="TelnetPassword" value="" />',
  '',
  '  <!-- World and save: GameWorld = Navezgane, RWG, Pregen06k01, Pregen06k02, Pregen08k01 or Pregen08k02 -->',
  '  <property name="EACEnabled" value="true" />',
  '  <property name="GameWorld" value="Navezgane" />',
  '  <property name="WorldGenSeed" value="MyGame" />',
  '  <property name="WorldGenSize" value="6144" />',
  '  <property name="GameName" value="SrvCraftWorld" />',
  '  <property name="GameMode" value="GameModeSurvival" />',
  '',
  '  <!-- Sandbox rules: default code = Adventurer preset (V3.0+) -->',
  '  <property name="SandboxCode" value="AAAJABJACJADJARFBNC" />',
  '',
  '  <!-- Performance -->',
  '  <property name="MaxSpawnedZombies" value="64" />',
  '',
  '  <!-- Multiplayer and land claims -->',
  '  <property name="PlayerKillingMode" value="3" />',
  '  <property name="LandClaimSize" value="41" />',
  '  <property name="LandClaimDeadZone" value="30" />',
  '  <property name="LandClaimExpiryTime" value="7" />',
  '</ServerSettings>',
  '',
].join('\n');

const windowsBatCode = [
  '@echo off',
  'setlocal',
  'title 7 Days to Die Dedicated Server',
  'cd /d "%~dp0"',
  '',
  'rem ServerName, ServerPort and TelnetPort are configured in serverconfig.xml.',
  'rem SteamCMD validate can overwrite serverconfig.xml with the stock file.',
  'rem Back up your edited config or copy it to a custom name and pass it via -configfile.',
  '',
  'if not exist "%~dp07DaysToDieServer.exe" (',
  '  echo 7DaysToDieServer.exe was not found in "%~dp0".',
  '  echo Install the dedicated server first with SteamCMD app 294420:',
  '  echo steamcmd +force_install_dir "%~dp0." +login anonymous +app_update 294420 validate +quit',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'if not exist "%~dp0serverconfig.xml" (',
  '  echo serverconfig.xml was not found in "%~dp0".',
  '  echo Put serverconfig.xml next to this .bat file.',
  '  pause',
  '  exit /b 1',
  ')',
  '',
  'if not exist "%~dp0logs" mkdir "%~dp0logs"',
  '',
  'echo Starting 7 Days to Die dedicated server...',
  'echo Settings are read from serverconfig.xml next to this file.',
  'echo Wait for "StartGame done" in logs\\output_log.txt before joining.',
  'echo Open TCP/UDP 26900 and UDP 26901-26903 in Windows Firewall.',
  '',
  '"%~dp07DaysToDieServer.exe" -logfile "%~dp0logs\\output_log.txt" -quit -batchmode -nographics -configfile="serverconfig.xml" -dedicated',
  'set "EXIT_CODE=%ERRORLEVEL%"',
  '',
  'echo.',
  'echo Server stopped with exit code %EXIT_CODE%.',
  'pause',
  'endlocal',
  '',
].join('\n');

const linuxShCode = [
  '#!/usr/bin/env bash',
  'set -u',
  '',
  'SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"',
  'cd "$SERVER_DIR" || exit 1',
  '',
  'if [ ! -x "./7DaysToDieServer.x86_64" ]; then',
  '  echo "7DaysToDieServer.x86_64 was not found in $SERVER_DIR." >&2',
  '  echo "Install the dedicated server first with SteamCMD app 294420." >&2',
  '  exit 1',
  'fi',
  '',
  'if [ ! -f "./serverconfig.xml" ]; then',
  '  echo "serverconfig.xml was not found in $SERVER_DIR. Put it next to this script." >&2',
  '  exit 1',
  'fi',
  '',
  'mkdir -p "$SERVER_DIR/logs"',
  '',
  'echo "Starting 7 Days to Die dedicated server on port 26900 (config: serverconfig.xml)..."',
  'echo "Wait for \'StartGame done\' in logs/output_log.txt before joining."',
  'echo "Open TCP/UDP 26900 and UDP 26901-26903 in the firewall."',
  '',
  'exec ./7DaysToDieServer.x86_64 -logfile "$SERVER_DIR/logs/output_log.txt" -quit -batchmode -nographics -configfile="serverconfig.xml" -dedicated',
  '',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  sdtd:',
  '    image: vinanrra/7dtd-server:latest',
  '    container_name: sdtd',
  '    restart: unless-stopped',
  '    stop_grace_period: 120s',
  '    # The image README/EXPOSE lists query UDP 26901-26902, but 7 Days to Die uses three',
  '    # consecutive query ports derived from ServerPort (26901-26903 by default); publish all three.',
  '    # Telnet (TCP 8081) is not published by default; use an SSH tunnel or publish it only to trusted IPs.',
  '    # The image reads ServerName, ServerPassword and ServerPort from ./serverfiles/sdtdserver.xml',
  '    ports:',
  '      - "26900:26900/tcp"',
  '      - "26900:26900/udp"',
  '      - "26901-26903:26901-26903/udp"',
  '    environment:',
  '      # START_MODE "1" starts the server. Use "3" once to update the server files, then return to "1".',
  '      START_MODE: "1"',
  '      VERSION: "stable"',
  '      PUID: "1000"',
  '      PGID: "1000"',
  '      TimeZone: "UTC"',
  '      MONITOR: "YES"',
  '    volumes:',
  '      - ./7DaysToDie:/home/sdtdserver/.local/share/7DaysToDie/',
  '      - ./serverfiles:/home/sdtdserver/serverfiles/',
  '      - ./logs:/home/sdtdserver/log/',
  '    # 16 GB matches the official recommended RAM for dedicated servers; 8 GB is minimum only.',
  '    deploy:',
  '      resources:',
  '        limits:',
  '          memory: "16g"',
  '',
].join('\n');

const steamcmdWindowsCode = [
  'steamcmd +force_install_dir "C:\\Servers\\7dtd" +login anonymous +app_update 294420 validate +quit',
].join('\n');

const steamcmdLinuxCode = [
  'steamcmd +force_install_dir /opt/7dtd +login anonymous +app_update 294420 validate +quit',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "7 Days to Die TCP 26900" -Direction Inbound -Protocol TCP -LocalPort 26900 -Action Allow',
  'New-NetFirewallRule -DisplayName "7 Days to Die UDP 26900-26903" -Direction Inbound -Protocol UDP -LocalPort 26900-26903 -Action Allow',
].join('\n');

const windowsVerifyCode = [
  'Get-NetTCPConnection -LocalPort 26900 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State',
  'Get-NetUDPEndpoint -LocalPort 26900,26901,26902,26903 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort',
  'Select-String -Path "C:\\Servers\\7dtd\\logs\\output_log.txt" -Pattern "StartGame done"',
].join('\n');

const dockerCommandsCode = [
  'mkdir -p /opt/7dtd/serverfiles',
  'cd /opt/7dtd',
  '# Put docker-compose.yml into /opt/7dtd and serverconfig.xml (renamed to sdtdserver.xml) into /opt/7dtd/serverfiles',
  'sudo ufw allow 26900/tcp',
  'sudo ufw allow 26900:26903/udp',
  'docker compose up -d',
  'docker compose logs -f sdtd',
  "sudo ss -lunpt | grep -E '26900|26901|26902|26903'",
].join('\n');

const linuxCommandsCode = [
  'sudo mkdir -p /opt/7dtd',
  'sudo chown -R "$USER":"$USER" /opt/7dtd',
  'cd /opt/7dtd',
  'chmod +x start_7dtd.sh',
  'sudo ufw allow 26900/tcp',
  'sudo ufw allow 26900:26903/udp',
  'tmux new -s 7dtd',
  './start_7dtd.sh',
  "sudo ss -lunpt | grep -E '26900|26901|26902|26903'",
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Want to host a 7 Days to Die server for friends without reading a long manual? The current stable version is **V3.5.0** (December 2026), and the dedicated server is free: pick Windows, Docker or Linux below, download the ready files and follow the short steps. The server and every player must run the same version of the game.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'What you need',
    },
    {
      type: 'list',
      items: [
        'A legal copy of **7 Days to Die** (Steam app `251570`) on every player’s PC and the same version on the server — currently **V3.5.0 Stable**. The dedicated server itself is free and downloads with SteamCMD under app `294420`; the login is `anonymous`, so no Steam account is needed.',
        '**RAM:** 8 GB minimum, 16 GB recommended (The Fun Pimps FAQ for dedicated servers). For an 8K map with a group of players, budget 16 GB. Running the server and the game client on the same PC roughly doubles the RAM you need.',
        '**Disk:** at least 20 GB free (The Fun Pimps FAQ; a large RWG map with player data can need about 15 GB more). The Docker image also refuses to install if its saves volume has less than 12 GB free.',
        '**Ports:** TCP `26900` and UDP `26900–26903` open in the server firewall and forwarded on the router or in the hosting panel. Keep Telnet `8081`, the web dashboard `8080` and the map web server `8082` closed to the internet.',
        '**Upload:** at least 2.5 Mbps, 10 Mbps recommended (The Fun Pimps FAQ).',
      ],
    },
    {
      type: 'details',
      summary: 'How to download 7 Days to Die Dedicated Server with SteamCMD (Steam App ID 294420)',
      blocks: [
        {
          type: 'paragraph',
          text: 'The dedicated server is Steam app `294420` and it is free, so `+login anonymous` works. Install SteamCMD from [Valve’s guide](https://developer.valvesoftware.com/wiki/SteamCMD) if you do not have it yet, then run one command for your OS:',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'Run the same command again to update the server later. `validate` can overwrite your `serverconfig.xml` with the stock file, so back up your edited config first — or keep your settings in your own file, for example `myserver.xml`, and change `-configfile=` in the launcher.',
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
                '**Install the dedicated server** into `C:\\Servers\\7dtd\\` with the SteamCMD command from the spoiler above. When it finishes, `7DaysToDieServer.exe` and the `7DaysToDieServer_Data` folder must be directly in `C:\\Servers\\7dtd\\`.',
                '**Download `serverconfig.xml` and `start_7dtd.bat`** into `C:\\Servers\\7dtd\\` next to `7DaysToDieServer.exe`, not into a nested folder.',
                '**Edit three lines in `serverconfig.xml`**: `ServerName`, `ServerPassword` (the default `1234` must be changed) and, if you like, `GameName` (it becomes the save folder name). Keep the XML valid: values stay inside double quotes, every line stays a whole `<property ... />` tag, and `&`, `<`, `>`, `"` inside a value are written as `&amp;`, `&lt;`, `&gt;`, `&quot;`. Save the file and close the editor.',
                '**Create a shortcut to `start_7dtd.bat`** (right-click the file → Show more options → Send to → Desktop (create shortcut)) and start the server from the shortcut. Do not move the `.bat` itself out of `C:\\Servers\\7dtd\\`.',
                '**Open the firewall**: run PowerShell as Administrator once and execute the command below. Forward TCP `26900` and UDP `26900–26903` on your router or in your hosting panel too.',
                '**Start the server with the shortcut and wait for the readiness line.** In `C:\\Servers\\7dtd\\logs\\output_log.txt` wait for `INF StartGame done` — before that the game shows “Server still initializing”. The first start of a new world can take a minute or more. Fallback check: run the `verify.ps1` commands in PowerShell and make sure TCP `26900` and UDP `26900–26903` are listening.',
                '**Join the game.** On the same PC connect to `127.0.0.1:26900`; give friends your external IP and port `26900` plus the password from `serverconfig.xml`. With `ServerVisibility` set to `2` the server is listed publicly.',
                '**Check UDP `26900–26903` from outside.** Open the ports first and keep the server running while testing. Build the exact firewall and router rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=7-days-to-die). Online UDP checkers often report a closed port even when it works. If your ISP gives you a gray IP or CGNAT, router forwarding will not help — use a VPN tunnel such as Radmin VPN or ZeroTier, or host on a VPS.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/7-days-to-die/serverconfig.xml',
                  label: 'serverconfig.xml',
                  note: 'C:\\Servers\\7dtd\\',
                },
                {
                  href: '/downloads/7-days-to-die/start_7dtd.bat',
                  label: 'start_7dtd.bat',
                  note: 'C:\\Servers\\7dtd\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'serverconfig.xml',
              lang: 'xml',
              code: serverConfigXml,
            },
            {
              type: 'code',
              filename: 'start_7dtd.bat',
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
              text: 'The server reads `serverconfig.xml` only at startup: stop it, edit the file and start again. Windows saves and generated worlds live in `%APPDATA%\\7DaysToDie\\Saves` and `%APPDATA%\\7DaysToDie\\GeneratedWorlds`, not in `C:\\Servers\\7dtd\\`.',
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
                '**Install Docker Engine and the Compose plugin** on a Linux host (Docker Desktop on Windows or macOS works too). Create `/opt/7dtd/serverfiles/` and go to `/opt/7dtd/`.',
                '**Download `serverconfig.xml`** into `/opt/7dtd/serverfiles/` and rename it to `sdtdserver.xml`. The image reads exactly this file: `/home/sdtdserver/serverfiles/sdtdserver.xml`. Edit `ServerName`, `ServerPassword` (change the default `1234`) and optionally `GameName`.',
                '**Download `docker-compose.yml`** into `/opt/7dtd/`. It uses the community image `vinanrra/7dtd-server:latest` (current release `v0.10.0`; the `latest` tag was rebuilt on 28 Dec 2026) with the verified variables `START_MODE`, `VERSION`, `PUID`, `PGID`, `TimeZone` and `MONITOR`. If your user is not uid/gid `1000`, set `PUID` and `PGID` to the numbers from `id -u` and `id -g`. If port `26900` is taken, change `ServerPort` in `sdtdserver.xml` and the left side of every port mapping in the Compose file. The Compose file sets `stop_grace_period: 120s` and a `16g` memory limit (the official recommended server RAM). The game derives three query ports from `ServerPort` (`26901–26903`), while the image README and `EXPOSE` list only `26901–26902`; the Compose file publishes all three UDP ports `26901–26903`.',
                '**Start the container** in `/opt/7dtd/` with `docker compose up -d`. The first start takes a while: the image downloads the dedicated server via SteamCMD and needs at least 12 GB free in its saves volume.',
                '**Open the ports**: run `sudo ufw allow 26900/tcp` and `sudo ufw allow 26900:26903/udp` (the helper `docker.sh` below), and open the same ports in your hosting provider’s firewall. The Compose file publishes only the game ports, not Telnet `8081` or the dashboard `8080`.',
                '**Wait for the readiness line**: run `docker compose logs -f sdtd` and wait for `INF StartGame done`. Fallback check: `sudo ss -lunpt | grep -E \'26900|26901|26902|26903\'` shows the published ports. Host logs are in `./logs/`, saves and worlds in `./7DaysToDie/`.',
                '**Join the game**: `127.0.0.1:26900` from the server host itself, or your server’s external IP and port `26900` with the password from `sdtdserver.xml`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/7-days-to-die/serverconfig.xml',
                  label: 'serverconfig.xml',
                  note: 'save as sdtdserver.xml in serverfiles/',
                },
                {
                  href: '/downloads/7-days-to-die/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/7dtd/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'serverconfig.xml',
              lang: 'xml',
              code: serverConfigXml,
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
              text: 'Docker paths: config `./serverfiles/sdtdserver.xml`, saves and worlds `./7DaysToDie/Saves` and `./7DaysToDie/GeneratedWorlds` (inside the container `/home/sdtdserver/.local/share/7DaysToDie/`), logs `./logs/`, mods `./serverfiles/Mods/`. Stop with `docker compose stop`: the image receives `SIGTERM`, runs `sdtdserver stop` and sends `shutdown` to the game via Telnet, and `stop_grace_period: 120s` keeps Docker from killing the server before the save finishes.',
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
                '**Install SteamCMD** on the Linux server (the Valve guide is linked in the spoiler above) and download the dedicated server into `/opt/7dtd/` with the Linux command from the spoiler.',
                '**Download `serverconfig.xml` and `start_7dtd.sh`** into `/opt/7dtd/` next to `7DaysToDieServer.x86_64` and run `chmod +x start_7dtd.sh`.',
                '**Edit three lines in `serverconfig.xml`**: `ServerName`, `ServerPassword` (change the default `1234`) and optionally `GameName`. Keep the XML valid: quoted values, whole `<property ... />` lines, escaped `&amp;`, `&lt;`, `&gt;`, `&quot;`.',
                '**Open the ports**: `sudo ufw allow 26900/tcp` and `sudo ufw allow 26900:26903/udp` (the helper `linux.sh` below), plus the same rules in your hosting provider’s firewall.',
                '**Start the server inside `tmux` or `screen`** so it survives an SSH disconnect: `tmux new -s 7dtd`, then `./start_7dtd.sh`. Detach with `Ctrl+B`, then `D`.',
                '**Wait for the readiness line**: `tail -f /opt/7dtd/logs/output_log.txt` until `INF StartGame done` appears. Fallback check: `sudo ss -lunpt | grep -E \'26900|26901|26902|26903\'`.',
                '**Join the game**: `127.0.0.1:26900` from the server itself, or your server’s external IP and port `26900` with the password from `serverconfig.xml`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/7-days-to-die/serverconfig.xml',
                  label: 'serverconfig.xml',
                  note: '/opt/7dtd/',
                },
                {
                  href: '/downloads/7-days-to-die/start_7dtd.sh',
                  label: 'start_7dtd.sh',
                  note: '/opt/7dtd/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'serverconfig.xml',
              lang: 'xml',
              code: serverConfigXml,
            },
            {
              type: 'code',
              filename: 'start_7dtd.sh',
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
              text: 'On Linux, saves and generated worlds live in `~/.local/share/7DaysToDie/Saves` and `~/.local/share/7DaysToDie/GeneratedWorlds` of the user that runs the server; the log is at `/opt/7dtd/logs/output_log.txt`.',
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
        '**Server and client versions do not match?** Update the server with the SteamCMD command from the spoiler and check that Steam shows the same build (`V3.5.0` stable) for every player. Experimental builds only connect to experimental servers.',
        '**Where do I change the name, password, world and mods?** `ServerName`, `ServerPassword`, `ServerPort`, `GameName` and `GameWorld` live in `serverconfig.xml` (in Docker `./serverfiles/sdtdserver.xml`; stop the server before editing). For a pre-generated map set `GameWorld` to `Pregen06k01`, `Pregen06k02`, `Pregen08k01` or `Pregen08k02`; the old `PREGEN06kA` names are obsolete. Difficulty, Blood Moon, loot, zombie speeds and XP are not separate XML keys since V3.0: set them in Sandbox Options in the game, press the copy code button and paste the code into `<property name="SandboxCode" ... />`. Mods go into `Mods/` next to the server files (`C:\\Servers\\7dtd\\Mods`, `/opt/7dtd/Mods`, in Docker `./serverfiles/Mods`); most mods need `EACEnabled` set to `false` on the server and on every client.',
        '**How do I update without losing the world?** Stop the server cleanly, copy `serverconfig.xml` (and `Mods`) somewhere safe, run the same SteamCMD command again and start the server. Updates do not touch saves or worlds. In Docker set `START_MODE: "3"`, run `docker compose up -d`, wait for the update, then set `START_MODE: "1"` and run `docker compose up -d` again — `./7DaysToDie` stays as it is.',
        '**How do I save and shut down safely, and what should I back up?** Connect to Telnet on `127.0.0.1:8081` (`telnet 127.0.0.1 8081`), type `saveworld`, press Enter, then type `shutdown`; the log shows `INF SaveAndCleanupWorld` and the server exits. In Docker `docker compose stop` does the same through LinuxGSM. Back up `Saves/` and `GeneratedWorlds/` plus `serverconfig.xml` (in Docker `./7DaysToDie/` and `./serverfiles/sdtdserver.xml`); on Windows they are in `%APPDATA%\\7DaysToDie\\`, on Linux in `~/.local/share/7DaysToDie/`. Changing `GameName`, `GameWorld`, the seed or the map size creates a new world instead of loading the old one.',
        '**Common beginner mistakes.** Joining before `INF StartGame done` (the client shows “Server still initializing”); opening only TCP `26900` or testing UDP while the server is stopped; adding removed V2.x keys such as `GameDifficulty` or `BloodMoonFrequency` to `serverconfig.xml` — V3.x ignores them silently, use `SandboxCode`; giving friends the external IP without forwarding TCP `26900` and UDP `26900–26903` on the router, or hosting behind CGNAT; looking for the world in `C:\\Servers\\7dtd` or `/opt/7dtd` when saves live in the user data folders.',
        '**The server is not in the list or friends cannot join.** Check `ServerVisibility` (`2` = public), the password, both firewalls and the router rules, and make sure the ports are open on the host. If the external IP from a “what is my IP” site differs from the WAN IP in your router, you are behind CGNAT: use Radmin VPN, ZeroTier or a VPS.',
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
        'Full Windows, Docker and Linux setup: [7 Days to Die dedicated server setup](/en/7-days-to-die/guides/seven-days-to-die-dedicated-server-setup/).',
        'Every `serverconfig.xml` key and `SandboxCode`: [serverconfig.xml & SandboxCode explained](/en/7-days-to-die/guides/seven-days-to-die-serverconfig-xml-explained/).',
        'RAM, CPU, performance and backups: [7 Days to Die RAM, performance and backup guide](/en/7-days-to-die/guides/seven-days-to-die-ram-performance-backup/).',
        'Tools: [serverconfig.xml generator](/en/7-days-to-die/config-generator/), [start script and Docker generator](/en/7-days-to-die/start-script-generator/), [RAM calculator](/en/7-days-to-die/ram-calculator/).',
        'Firewall and router rules: [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=7-days-to-die).',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Хотите поднять сервер 7 Days to Die для друзей без чтения длинного руководства? Актуальная стабильная версия — **V3.5.0** (декабрь 2026), а выделенный сервер бесплатный: выберите Windows, Docker или Linux ниже, скачайте готовые файлы и пройдите короткие шаги. На сервере и на компьютерах игроков должна стоять одна и та же версия игры.',
    },
    {
      type: 'heading',
      id: 'what-you-need',
      text: 'Что понадобится',
    },
    {
      type: 'list',
      items: [
        'Легальная копия **7 Days to Die** (Steam app `251570`) у каждого игрока и та же версия на сервере — сейчас это **V3.5.0 Stable**. Сам выделенный сервер бесплатный и скачивается через SteamCMD под app `294420` с входом `anonymous`: Steam-аккаунт для него не нужен.',
        '**RAM:** минимум 8 ГБ, рекомендуется 16 ГБ (FAQ The Fun Pimps для выделенных серверов). Для карты 8K с компанией игроков закладывайте 16 ГБ. Если сервер и игровой клиент работают на одном ПК, памяти нужно примерно вдвое больше.',
        '**Диск:** не меньше 20 ГБ свободно (FAQ The Fun Pimps; большая RWG-карта с данными игроков может занять ещё около 15 ГБ). Docker-образ к тому же не станет устанавливаться, если в томе сохранений меньше 12 ГБ свободного места.',
        '**Порты:** TCP `26900` и UDP `26900–26903` открыты в файрволе сервера и проброшены на роутере или в панели хостинга. Telnet `8081`, веб-панель `8080` и веб-сервер карты `8082` не открывайте в интернет.',
        '**Канал:** минимум 2,5 Мбит/с на отдачу, рекомендуется 10 Мбит/с (FAQ The Fun Pimps).',
      ],
    },
    {
      type: 'details',
      summary: 'Как скачать выделенный сервер 7 Days to Die через SteamCMD (Steam App ID 294420)',
      blocks: [
        {
          type: 'paragraph',
          text: 'Выделенный сервер — это Steam app `294420`, он бесплатный, поэтому вход `+login anonymous` работает. Если SteamCMD ещё не установлен, поставьте его по [официальной инструкции Valve](https://developer.valvesoftware.com/wiki/SteamCMD). Затем выполните одну команду для своей ОС:',
        },
        {
          type: 'code',
          filename: 'SteamCMD — Windows',
          lang: 'powershell',
          code: steamcmdWindowsCode,
        },
        {
          type: 'code',
          filename: 'SteamCMD — Linux',
          lang: 'bash',
          code: steamcmdLinuxCode,
        },
        {
          type: 'paragraph',
          text: 'Этой же командой сервер обновляется. `validate` может перезаписать ваш `serverconfig.xml` стандартным файлом, поэтому сначала сохраните копию отредактированного конфига — или держите настройки в отдельном файле, например `myserver.xml`, и поменяйте `-configfile=` в скрипте запуска.',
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
                '**Установите выделенный сервер** в `C:\\Servers\\7dtd\\` командой SteamCMD из спойлера выше. После установки `7DaysToDieServer.exe` и папка `7DaysToDieServer_Data` должны лежать прямо в `C:\\Servers\\7dtd\\`.',
                '**Скачайте `serverconfig.xml` и `start_7dtd.bat`** в `C:\\Servers\\7dtd\\` рядом с `7DaysToDieServer.exe`, без вложенных папок.',
                '**Отредактируйте три строки в `serverconfig.xml`**: `ServerName`, `ServerPassword` (стандартный `1234` обязательно поменяйте) и при желании `GameName` (это имя папки сохранения). XML должен остаться корректным: значения в двойных кавычках, каждая строка — целый тег `<property ... />`, а символы `&`, `<`, `>`, `"` внутри значения записываются как `&amp;`, `&lt;`, `&gt;`, `&quot;`. Сохраните файл и закройте редактор.',
                '**Создайте ярлык для `start_7dtd.bat`** (правый клик по файлу → «Показать дополнительные параметры» → «Отправить» → «Рабочий стол (создать ярлык)») и запускайте сервер с ярлыка. Сам `.bat` из `C:\\Servers\\7dtd\\` не переносите.',
                '**Откройте порты в файрволе**: один раз запустите PowerShell от имени администратора и выполните команду ниже. На роутере или в панели хостинга пробросьте TCP `26900` и UDP `26900–26903`.',
                '**Запустите сервер ярлыком и дождитесь строки готовности.** В `C:\\Servers\\7dtd\\logs\\output_log.txt` должна появиться строка `INF StartGame done` — до неё клиент пишет «Server still initializing». Первый запуск нового мира может занять минуту и больше. Запасная проверка: выполните команды `verify.ps1` в PowerShell и убедитесь, что слушаются TCP `26900` и UDP `26900–26903`.',
                '**Зайдите в игру.** На том же ПК подключайтесь к `127.0.0.1:26900`; друзьям дайте ваш внешний IP и порт `26900`, а также пароль из `serverconfig.xml`. При `ServerVisibility` `2` сервер виден в общем списке.',
                '**Проверьте UDP `26900–26903` снаружи.** Сначала откройте порты и не выключайте сервер во время проверки. Соберите точные правила файрвола и роутера в [генераторе правил файрвола](/ru/tools/firewall-port-generator/?game=7-days-to-die). Онлайн-чекеры часто показывают UDP-порт закрытым, даже когда всё работает. Если у провайдера серый IP или CGNAT, проброс на роутере не поможет — используйте VPN-туннель (Radmin VPN, ZeroTier) или VPS.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/7-days-to-die/serverconfig.xml',
                  label: 'serverconfig.xml',
                  note: 'C:\\Servers\\7dtd\\',
                },
                {
                  href: '/downloads/7-days-to-die/start_7dtd.bat',
                  label: 'start_7dtd.bat',
                  note: 'C:\\Servers\\7dtd\\',
                },
              ],
            },
            {
              type: 'code',
              filename: 'serverconfig.xml',
              lang: 'xml',
              code: serverConfigXml,
            },
            {
              type: 'code',
              filename: 'start_7dtd.bat',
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
              text: 'Сервер читает `serverconfig.xml` только при запуске: остановите его, измените файл и запустите снова. В Windows сохранения и сгенерированные миры лежат в `%APPDATA%\\7DaysToDie\\Saves` и `%APPDATA%\\7DaysToDie\\GeneratedWorlds`, а не в `C:\\Servers\\7dtd\\`.',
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
                '**Установите Docker Engine и плагин Compose** на Linux-хост (Docker Desktop подойдёт и для Windows или macOS). Создайте `/opt/7dtd/serverfiles/` и перейдите в `/opt/7dtd/`.',
                '**Скачайте `serverconfig.xml`** в `/opt/7dtd/serverfiles/` и переименуйте в `sdtdserver.xml`. Образ читает именно этот файл: `/home/sdtdserver/serverfiles/sdtdserver.xml`. Измените `ServerName`, `ServerPassword` (стандартный `1234` поменяйте) и при желании `GameName`.',
                '**Скачайте `docker-compose.yml`** в `/opt/7dtd/`. В нём используется комьюнити-образ `vinanrra/7dtd-server:latest` (текущий релиз `v0.10.0`, тег `latest` пересобран 28 декабря 2026) с проверенными переменными `START_MODE`, `VERSION`, `PUID`, `PGID`, `TimeZone` и `MONITOR`. Если ваш пользователь не uid/gid `1000`, поставьте в `PUID` и `PGID` числа из `id -u` и `id -g`. Если порт `26900` занят, поменяйте `ServerPort` в `sdtdserver.xml` и левую часть всех пробросов портов в Compose-файле. В Compose-файле заданы `stop_grace_period: 120s` и лимит памяти `16g` (официальная рекомендуемая RAM для сервера). Игра выводит три query-порта из `ServerPort` (`26901–26903`), а README образа и `EXPOSE` перечисляют только `26901–26902`; Compose-файл публикует все три UDP-порта `26901–26903`.',
                '**Запустите контейнер** в `/opt/7dtd/` командой `docker compose up -d`. Первый запуск долгий: образ скачивает выделенный сервер через SteamCMD, а тому в томе сохранений нужно минимум 12 ГБ свободного места.',
                '**Откройте порты**: выполните `sudo ufw allow 26900/tcp` и `sudo ufw allow 26900:26903/udp` (это есть в помощнике `docker.sh` ниже), а также откройте те же порты в файрволе хостинг-провайдера. Compose-файл публикует только игровые порты, без Telnet `8081` и панели `8080`.',
                '**Дождитесь строки готовности**: выполните `docker compose logs -f sdtd` и ждите `INF StartGame done`. Запасная проверка: `sudo ss -lunpt | grep -E \'26900|26901|26902|26903\'` покажет опубликованные порты. Логи на хосте лежат в `./logs/`, сохранения и миры — в `./7DaysToDie/`.',
                '**Зайдите в игру**: `127.0.0.1:26900` с самого хоста или внешний IP сервера и порт `26900` с паролем из `sdtdserver.xml`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/7-days-to-die/serverconfig.xml',
                  label: 'serverconfig.xml',
                  note: 'сохранить как sdtdserver.xml в serverfiles/',
                },
                {
                  href: '/downloads/7-days-to-die/docker-compose.yml',
                  label: 'docker-compose.yml',
                  note: '/opt/7dtd/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'serverconfig.xml',
              lang: 'xml',
              code: serverConfigXml,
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
              text: 'Пути в Docker: конфиг `./serverfiles/sdtdserver.xml`, сохранения и миры `./7DaysToDie/Saves` и `./7DaysToDie/GeneratedWorlds` (внутри контейнера `/home/sdtdserver/.local/share/7DaysToDie/`), логи `./logs/`, моды `./serverfiles/Mods/`. Остановка — `docker compose stop`: образ получает `SIGTERM`, запускает `sdtdserver stop` и отправляет игре `shutdown` через Telnet, а `stop_grace_period: 120s` не даёт Docker убить сервер до конца сохранения.',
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
                '**Установите SteamCMD** на Linux-сервер (ссылка на инструкцию Valve — в спойлере выше) и скачайте выделенный сервер в `/opt/7dtd/` командой для Linux из спойлера.',
                '**Скачайте `serverconfig.xml` и `start_7dtd.sh`** в `/opt/7dtd/` рядом с `7DaysToDieServer.x86_64` и выполните `chmod +x start_7dtd.sh`.',
                '**Отредактируйте три строки в `serverconfig.xml`**: `ServerName`, `ServerPassword` (стандартный `1234` поменяйте) и при желании `GameName`. XML должен остаться корректным: значения в кавычках, целые строки `<property ... />`, спецсимволы `&amp;`, `&lt;`, `&gt;`, `&quot;`.',
                '**Откройте порты**: `sudo ufw allow 26900/tcp` и `sudo ufw allow 26900:26903/udp` (см. помощник `linux.sh` ниже), плюс те же правила в файрволе хостинг-провайдера.',
                '**Запускайте сервер внутри `tmux` или `screen`**, чтобы он пережил отключение SSH: `tmux new -s 7dtd`, затем `./start_7dtd.sh`. Отцепиться — `Ctrl+B`, затем `D`.',
                '**Дождитесь строки готовности**: `tail -f /opt/7dtd/logs/output_log.txt` до появления `INF StartGame done`. Запасная проверка: `sudo ss -lunpt | grep -E \'26900|26901|26902|26903\'`.',
                '**Зайдите в игру**: `127.0.0.1:26900` с самого сервера или внешний IP и порт `26900` с паролем из `serverconfig.xml`.',
              ],
            },
            {
              type: 'downloads',
              items: [
                {
                  href: '/downloads/7-days-to-die/serverconfig.xml',
                  label: 'serverconfig.xml',
                  note: '/opt/7dtd/',
                },
                {
                  href: '/downloads/7-days-to-die/start_7dtd.sh',
                  label: 'start_7dtd.sh',
                  note: '/opt/7dtd/',
                },
              ],
            },
            {
              type: 'code',
              filename: 'serverconfig.xml',
              lang: 'xml',
              code: serverConfigXml,
            },
            {
              type: 'code',
              filename: 'start_7dtd.sh',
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
              text: 'В Linux сохранения и сгенерированные миры лежат в `~/.local/share/7DaysToDie/Saves` и `~/.local/share/7DaysToDie/GeneratedWorlds` у пользователя, который запускает сервер; лог — в `/opt/7dtd/logs/output_log.txt`.',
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
        '**Версии сервера и клиента не совпадают?** Обновите сервер командой SteamCMD из спойлера и проверьте, что у всех игроков в Steam стоит та же сборка (`V3.5.0` stable). Экспериментальная ветка подключается только к экспериментальному серверу.',
        '**Где поменять имя, пароль, мир и моды?** `ServerName`, `ServerPassword`, `ServerPort`, `GameName` и `GameWorld` задаются в `serverconfig.xml` (в Docker — `./serverfiles/sdtdserver.xml`; редактируйте при остановленном сервере). Для предсгенерированной карты укажите в `GameWorld` одно из значений `Pregen06k01`, `Pregen06k02`, `Pregen08k01` или `Pregen08k02`; старые имена `PREGEN06kA` устарели. Сложность, Blood Moon, лут, скорость зомби и опыт с V3.0 не задаются отдельными ключами XML: настройте их в Sandbox Options в игре, нажмите кнопку копирования кода и вставьте код в `<property name="SandboxCode" ... />`. Моды кладите в `Mods/` рядом с файлами сервера (`C:\\Servers\\7dtd\\Mods`, `/opt/7dtd/Mods`, в Docker `./serverfiles/Mods`); для большинства модов нужно выставить `EACEnabled` в `false` на сервере и у всех клиентов.',
        '**Как обновить сервер и не потерять мир?** Остановите сервер, сохраните копию `serverconfig.xml` (и `Mods`), снова выполните ту же команду SteamCMD и запустите сервер. Обновление не трогает сохранения и миры. В Docker поставьте `START_MODE: "3"`, выполните `docker compose up -d`, дождитесь обновления, верните `START_MODE: "1"` и снова выполните `docker compose up -d` — папка `./7DaysToDie` остаётся на месте.',
        '**Как безопасно сохранить и выключить сервер и что бэкапить?** Подключитесь по Telnet к `127.0.0.1:8081` (`telnet 127.0.0.1 8081`), введите `saveworld`, нажмите Enter, затем введите `shutdown`; в логе появится `INF SaveAndCleanupWorld`, и сервер завершит работу. В Docker то же самое делает `docker compose stop` через LinuxGSM. Бэкапьте `Saves/` и `GeneratedWorlds/` плюс `serverconfig.xml` (в Docker — `./7DaysToDie/` и `./serverfiles/sdtdserver.xml`); в Windows они лежат в `%APPDATA%\\7DaysToDie\\`, в Linux — в `~/.local/share/7DaysToDie/`. Смена `GameName`, `GameWorld`, сида или размера карты создаёт новый мир, а не загружает старый.',
        '**Частые ошибки новичков.** Подключение до `INF StartGame done` (клиент пишет «Server still initializing»); открыт только TCP `26900` или UDP проверяют при выключенном сервере; в `serverconfig.xml` дописывают старые ключи V2.x вроде `GameDifficulty` или `BloodMoonFrequency` — V3.x молча их игнорирует, нужен `SandboxCode`; друзьям дают внешний IP без проброса TCP `26900` и UDP `26900–26903` на роутере или хостят сервер за CGNAT; мир ищут в `C:\\Servers\\7dtd` или `/opt/7dtd`, хотя сохранения лежат в папках данных пользователя.',
        '**Сервер не виден в списке или друзья не могут зайти.** Проверьте `ServerVisibility` (`2` — публичный), пароль, оба файрвола и правила роутера, а также что порты открыты на хосте. Если внешний IP с сайта «мой IP» отличается от WAN-IP в роутере, вы за CGNAT: нужен Radmin VPN, ZeroTier или VPS.',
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
        'Подробная настройка Windows, Docker и Linux: [гайд по запуску сервера 7 Days to Die](/ru/7-days-to-die/guides/seven-days-to-die-dedicated-server-setup/).',
        'Все ключи `serverconfig.xml` и `SandboxCode`: [разбор serverconfig.xml и SandboxCode](/ru/7-days-to-die/guides/seven-days-to-die-serverconfig-xml-explained/).',
        'RAM, производительность и бэкапы: [гайд по RAM, производительности и бэкапам](/ru/7-days-to-die/guides/seven-days-to-die-ram-performance-backup/).',
        'Инструменты: [генератор serverconfig.xml](/ru/7-days-to-die/config-generator/), [генератор скриптов запуска и Docker](/ru/7-days-to-die/start-script-generator/), [калькулятор RAM](/ru/7-days-to-die/ram-calculator/).',
        'Правила файрвола и роутера: [генератор правил файрвола](/ru/tools/firewall-port-generator/?game=7-days-to-die).',
      ],
    },
  ],
};

export default content;
