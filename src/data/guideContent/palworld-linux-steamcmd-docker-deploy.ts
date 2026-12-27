import type { GuideContent } from '../guides';

const steamCmdCode = [
  'sudo useradd -r -m -d /home/palworld -s /bin/bash palworld',
  'sudo -iu palworld',
  '',
  'mkdir -p ~/steamcmd ~/palworld-server',
  'cd ~/steamcmd',
  'curl -fsSL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz',
  './steamcmd.sh +force_install_dir ~/palworld-server +login anonymous +app_update 2394010 validate +quit',
].join('\n');

const steamClientFixCode = [
  '# Run as the palworld user (not root)',
  'mkdir -p ~/.steam/sdk64 ~/.steam/sdk32',
  'ln -sf ~/steamcmd/linux64/steamclient.so ~/.steam/sdk64/steamclient.so',
  'ln -sf ~/steamcmd/linux32/steamclient.so ~/.steam/sdk32/steamclient.so',
  'ls -l ~/.steam/sdk64/steamclient.so',
].join('\n');

const iniCode = [
  '[/Script/Pal.PalGameWorldSettings]',
  'OptionSettings=(Difficulty=None,ServerName="SrvCraft Palworld",ServerDescription="Community server",AdminPassword="CHANGE_ME_LONG_ADMIN_PASSWORD",ServerPassword="CHANGE_ME_JOIN_PASSWORD",ServerPlayerMaxNum=16,PublicPort=8211,RCONEnabled=False,DeathPenalty=All)',
].join('\n');

const firstStartCode = [
  'cd ~/palworld-server/Pal/Saved/Config/LinuxServer',
  'cp DefaultPalWorldSettings.ini PalWorldSettings.ini 2>/dev/null || true',
  '# Edit PalWorldSettings.ini as shown below, then start:',
  'cd ~/palworld-server',
  './PalServer.sh -port=8211 -queryport=27015 -useperfthreads -NoAsyncLoadingThread -UseMultithreadForDS',
].join('\n');

const systemdUnitCode = [
  '[Unit]',
  'Description=Palworld Dedicated Server',
  'After=network-online.target',
  'Wants=network-online.target',
  '',
  '[Service]',
  'User=palworld',
  'Group=palworld',
  'WorkingDirectory=/home/palworld/palworld-server',
  'ExecStart=/home/palworld/palworld-server/PalServer.sh -port=8211 -queryport=27015 -useperfthreads -NoAsyncLoadingThread -UseMultithreadForDS',
  'Restart=always',
  'RestartSec=15',
  'TimeoutStopSec=60',
  'LimitNOFILE=65536',
  '',
  '[Install]',
  'WantedBy=multi-user.target',
].join('\n');

const systemctlCode = [
  'sudo systemctl daemon-reload',
  'sudo systemctl enable --now palworld',
  'sudo systemctl status palworld',
  'sudo journalctl -u palworld -f',
].join('\n');

const ufwCode = [
  "sudo ufw allow OpenSSH",
  "sudo ufw allow 8211/udp comment 'Palworld game port'",
  "sudo ufw allow 27015/udp comment 'Palworld query port'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const dockerComposeCode = [
  'services:',
  '  palworld:',
  '    image: thijsvanloef/palworld-server-docker:latest',
  '    container_name: palworld-server',
  '    restart: unless-stopped',
  '    stop_grace_period: 30s',
  '    ports:',
  '      - "8211:8211/udp"',
  '      - "27015:27015/udp"',
  '    environment:',
  '      PUID: "1000"',
  '      PGID: "1000"',
  '      PORT: "8211"',
  '      PLAYERS: "16"',
  '      SERVER_NAME: "SrvCraft Palworld"',
  '      SERVER_PASSWORD: "CHANGE_ME_JOIN_PASSWORD"',
  '      ADMIN_PASSWORD: "CHANGE_ME_LONG_ADMIN_PASSWORD"',
  '      UPDATE_ON_BOOT: "true"',
  '      TZ: "UTC"',
  '    volumes:',
  '      - ./palworld:/palworld/',
].join('\n');

const dockerDeployCode = [
  'mkdir -p ~/palworld-docker && cd ~/palworld-docker',
  '# Save the compose file above as docker-compose.yml, wait for first boot to create files,',
  '# then edit ./palworld/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini and restart:',
  'docker compose up -d',
  'docker compose logs -f palworld-server',
].join('\n');

const backupScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  '',
  'BACKUP_DIR="/home/palworld/backups"',
  'SERVER_DIR="/home/palworld/palworld-server"',
  'STAMP="$(date -u +%Y%m%d-%H%M%S)"',
  '',
  'mkdir -p "$BACKUP_DIR"',
  '# For a consistent copy on a busy server, send Save via REST API (/v1/api/save) or pause briefly first.',
  'tar -czf "$BACKUP_DIR/palworld-$STAMP.tar.gz" \\',
  '  -C "$SERVER_DIR/Pal/Saved" SaveGames Config',
  '',
  '# Keep roughly the last 7 days of archives',
  'find "$BACKUP_DIR" -name "palworld-*.tar.gz" -mtime +7 -delete',
].join('\n');

const backupCronCode = [
  'chmod +x /home/palworld/backup-palworld.sh',
  'sudo crontab -u palworld -e',
  '',
  '# Daily at 04:00 server time',
  '0 4 * * * /home/palworld/backup-palworld.sh >> /home/palworld/backups/backup.log 2>&1',
].join('\n');

const verifyCode = [
  "sudo ss -tulpn | grep -E '8211|27015'",
  'sudo journalctl -u palworld -n 100 --no-pager',
  '# Docker:',
  'docker compose ps',
  'docker compose logs --tail=100 palworld-server',
].join('\n');

const modsIniCode = [
  '; Windows dedicated server only. Created after the first server launch.',
  '; Path: PalServer\\Mods\\PalModSettings.ini (next to PalServer.exe)',
  '[PalModSettings]',
  'bGlobalEnableMod=true',
  'ActiveModList=GamingCattiva',
  'ActiveModList=FarmingQuivern',
  '; Optional: load Workshop mods from an explicit folder',
  '; WorkshopRootDir=C:\\Program Files (x86)\\Steam\\steamapps\\workshop\\content\\1623730',
].join('\n');

const modsTreeCode = [
  'PalServer.exe',
  'Mods\\PalModSettings.ini',
  'Mods\\Workshop\\[any folder name]\\Info.json',
].join('\n');

const windowsInstallCode = [
  'mkdir C:\\Servers\\Palworld',
  'steamcmd.exe +force_install_dir C:\\Servers\\Palworld +login anonymous +app_update 2394010 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'cd /d C:\\Servers\\Palworld',
  'PalServer.exe -port=8211 -queryport=27015 -useperfthreads -NoAsyncLoadingThread -UseMultithreadForDS',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Palworld Game UDP 8211" -Direction Inbound -Protocol UDP -LocalPort 8211 -Action Allow',
  'New-NetFirewallRule -DisplayName "Palworld Query UDP 27015" -Direction Inbound -Protocol UDP -LocalPort 27015 -Action Allow',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'Palworld’s dedicated server is an Unreal Engine 5 build that loads a large open world and simulates every active base and Pal, so it needs more RAM and faster single-core CPU than a typical survival server. This guide installs Steam app `2394010` with SteamCMD, fixes the common `steamclient.so` failure on Linux, opens UDP `8211` and `27015`, shows a native systemd service or the `thijsvanloef/palworld-server-docker` Compose stack, and schedules automatic backups.',
    },
    {
      type: 'heading',
      id: 'sizing',
      text: '1. Realistic RAM, CPU and disk sizing',
    },
    {
      type: 'paragraph',
      text: 'Plan for **16 GB RAM or more for 8–16 players** on default rates and base limits. Palworld memory use grows with player count, number of active bases, worker Pals and world exploration, so a 4 GB or 8 GB VPS quickly runs out of memory during raids or base building. CPU matters too: world simulation and entity updates lean on a fast core, while extra cores handle networking and background tasks.',
    },
    {
      type: 'list',
      items: [
        '2–4 players, low base limits: 8 GB RAM minimum, 4 vCPU, expect tight memory once several bases appear.',
        '8–16 players, vanilla rates: 16 GB RAM recommended, 4 vCPU with strong single-core performance.',
        '20+ players or raised base/Pal limits: 24–32 GB RAM, 6+ vCPU, and scheduled restarts.',
        'Disk: 30–50 GB SSD/NVMe for the server files, saves, logs and archives; keep another 10 GB free for backups.',
        'Network: open UDP `8211` for game traffic and UDP `27015` for Steam queries. Avoid running on burstable shared CPU plans.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Swap is a safety net, not RAM',
      text: 'A small swap file can stop an OOM kill during a brief spike, but Palworld running from swap will stutter badly. Size the VPS for the player count you actually expect and lower base limits in `PalWorldSettings.ini` before adding players.',
    },
    {
      type: 'heading',
      id: 'steamcmd-install',
      text: '2. Install the dedicated server with SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Palworld Dedicated Server is Steam App `2394010` and installs anonymously. Run it as a dedicated non-root `palworld` user, install SteamCMD into `~/steamcmd` and the game into `~/palworld-server`. Re-run the same `app_update 2394010 validate` command whenever you need to update or repair the server files while it is stopped.',
    },
    {
      type: 'code',
      filename: 'install-palworld.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'SteamCMD may first update itself and then download several gigabytes. When it finishes, confirm that `~/palworld-server/PalServer.sh`, `Pal/Binaries/Linux/PalServer-Linux-Shipping` and `Pal/Saved/Config/LinuxServer/DefaultPalWorldSettings.ini` exist before continuing.',
    },
    {
      type: 'heading',
      id: 'steamclient-fix',
      text: '3. Fix steamclient.so on Linux',
    },
    {
      type: 'paragraph',
      text: 'On many Linux installs Palworld exits immediately, fails to initialize Steam or prints an error about `steamclient.so` because it looks for the Steam client library in `~/.steam/sdk64/`. Create that directory and symlink the `steamclient.so` that ships with SteamCMD. Perform the fix as the `palworld` user so the links live in the correct home directory.',
    },
    {
      type: 'code',
      filename: 'fix-steamclient.sh',
      lang: 'bash',
      code: steamClientFixCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'If you move the server or SteamCMD',
      text: 'The symlinks must point to the actual `linux64/steamclient.so` path inside your SteamCMD folder. If you install SteamCMD in `/opt/steamcmd` or run under a different user, run the fix again for that user and update the symlink target.',
    },
    {
      type: 'heading',
      id: 'first-config',
      text: '4. First start and PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'Start the server once in the foreground as `palworld` to generate the save folders, then stop it and create `PalWorldSettings.ini` under `~/palworld-server/Pal/Saved/Config/LinuxServer/`. Copy the template from `DefaultPalWorldSettings.ini` if the file does not exist yet. Keep `OptionSettings=(...)` on a single line, set a long unique `AdminPassword`, and decide whether players need a `ServerPassword`.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini (compact example)',
      lang: 'ini',
      code: iniCode,
    },
    {
      type: 'code',
      filename: 'first-start.sh',
      lang: 'bash',
      code: firstStartCode,
    },
    {
      type: 'paragraph',
      text: 'For rates, base caps, worker limits and the full one-line syntax, use the PalWorldSettings.ini Generator. Do not paste pretty-printed multi-line settings into `PalWorldSettings.ini`: the server ignores malformed `OptionSettings` and silently falls back to defaults. Keep RCON disabled — it is officially deprecated in 1.1 — and use the REST API (`RESTAPIEnabled=True`, `RESTAPIPort=8212`) behind a firewall once you have read the administration guide. The launch flags `-useperfthreads -NoAsyncLoadingThread -UseMultithreadForDS` are optional: official 1.1 Arguments note that in v1.0+ leaving them unset may improve performance.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-settings',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'heading',
      id: 'server-mods',
      text: 'Server mods: PalModSettings.ini (Windows-only for now)',
    },
    {
      type: 'paragraph',
      text: 'Official 1.1 docs state that server-side mods work only on the Windows dedicated server edition. Mods are enabled through `Mods/PalModSettings.ini` next to `PalServer.exe`; the file is created automatically after the first server launch. Copy Workshop mods into `Mods/Workshop/<any folder name>/` with `Info.json` directly inside that folder, or point to a custom folder with `WorkshopRootDir=<absolute path>` in the INI or the `-workshopdir="<absolute path>"` launch argument.',
    },
    {
      type: 'code',
      filename: 'Mods/PalModSettings.ini',
      lang: 'ini',
      code: modsIniCode,
    },
    {
      type: 'code',
      filename: 'Server folder layout (Windows)',
      lang: 'text',
      code: modsTreeCode,
    },
    {
      type: 'list',
      items: [
        'Set `bGlobalEnableMod=true` under `[PalModSettings]`, then add one `ActiveModList=<PackageName>` line per mod. `PackageName` comes from the mod’s `Info.json` — it is not the folder name.',
        'Only mods built for servers work; check that `Info.json` marks `"IsServer": true` in its install rules. Restart the server to deploy mods to `Mods/ManagedMods/<PackageName>/`.',
        'Add the `-NoMods` launch argument to forcibly disable all server mods. Back up `Pal/Saved/SaveGames` before installing or updating mods because they may cause crashes or save corruption.',
      ],
    },
    {
      type: 'heading',
      id: 'systemd',
      text: '5. Run the native server with systemd',
    },
    {
      type: 'paragraph',
      text: 'Once the server starts cleanly in the foreground, switch to a systemd unit so it starts at boot and restarts after crashes or an intentional shutdown. Keep `Restart=always` and give it a generous stop timeout so the world can save during maintenance.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/palworld.service',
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
      type: 'heading',
      id: 'firewall',
      text: '6. Open UDP 8211 and 27015 with ufw',
    },
    {
      type: 'paragraph',
      text: 'Players connect to UDP `8211` by default (the listening port is set by `-port=8211` or Docker `PORT`; `PublicPort` only advertises the external port for community servers). Steam/community images also use UDP `27015` for Steam queries, but `-queryport` and `27015/udp` are not listed on the official 1.1 Arguments or Requirements pages, and the official Pocketpair image publishes only `8211/udp`. Allow SSH first so you do not lock yourself out, then open the needed UDP ports. Open the same ports in your VPS provider’s firewall or security group as well. Generate matching UFW, firewalld, iptables, Windows or router rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=palworld).',
    },
    {
      type: 'code',
      filename: 'ufw-palworld.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'The REST API (`8212/tcp`) is the recommended remote-admin interface and is not needed for players to join. Legacy RCON (`25575/tcp`) is officially deprecated in 1.1. Leave both closed in ufw, or restrict them to your admin IP or an SSH tunnel as described in the administration guide.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: '7. Option B — Docker Compose with palworld-server-docker',
    },
    {
      type: 'paragraph',
      text: 'The `thijsvanloef/palworld-server-docker` image bundles SteamCMD, automatic updates and environment-based configuration. Use it when you prefer repeatable containers and easy image upgrades. Pin a known-good image tag in production rather than tracking `latest` blindly, and keep `./palworld` on an SSD volume so saves and updates persist. For this image, Docker environment variables take priority over matching keys in `PalWorldSettings.ini` (Docker env > PalWorldSettings.ini), so set values that have no env variable in the mounted INI.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Pocketpair also publishes an official image, `ghcr.io/pocketpairjp/palserver`, with a sample `compose.yaml`: it mounts `./Saved:/pal/Package/Pal/Saved`, passes launch flags via `command`, and reads game settings from `./Saved/Config/LinuxServer/PalWorldSettings.ini`. Avoid running the official image on Docker Desktop (Windows/macOS), especially in production: disk I/O is limited and increases the risk of save corruption or malfunction; use a Linux host or the Steam-based Windows server instead.',
    },
    {
      type: 'code',
      filename: 'deploy-docker.sh',
      lang: 'bash',
      code: dockerDeployCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Pick one deployment method',
      text: 'Run either the native systemd service or the Docker container, not both against the same UDP ports. If you switch later, stop and disable the old service, copy the save files into the new `Pal/Saved` volume and check that only one process listens on `8211` and `27015`.',
    },
    {
      type: 'heading',
      id: 'backup-cron',
      text: '8. Schedule automated backups with cron',
    },
    {
      type: 'paragraph',
      text: 'Palworld saves live under `Pal/Saved/SaveGames` and configuration under `Pal/Saved/Config`. Create a small backup script that archives both with a UTC timestamp, deletes archives older than about a week and runs from the `palworld` user’s crontab. For a native install point `SERVER_DIR` at `~/palworld-server`; for Docker point it at the host folder containing `./palworld/Pal/Saved` and archive that folder instead.',
    },
    {
      type: 'code',
      filename: '/home/palworld/backup-palworld.sh',
      lang: 'bash',
      code: backupScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab',
      lang: 'bash',
      code: backupCronCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Copy backups off the server',
      text: 'A backup on the same disk disappears if the VPS disk fails or is rebuilt. Sync the archive folder to another host or object storage, and test a restore once before you need it in an emergency.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '9. Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `2394010` into `C:\\Servers\\Palworld`. You can also install Palworld Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. Install the Visual C++ Redistributable 2015–2022 x64 if `PalServer.exe` exits with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`. Build `PalWorldSettings.ini` in the [PalWorldSettings.ini Generator](/en/palworld/server-settings/), place it in `Pal\\Saved\\Config\\WindowsServer\\` and start the server with a `.bat` file.',
    },
    {
      type: 'code',
      filename: 'install-palworld.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Compare the Linux and Windows paths for server files, config and save games:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Server files: `/home/palworld/palworld-server/`', 'Server files: `C:\\Servers\\Palworld\\`'],
        [
          'Config: `/home/palworld/palworld-server/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini`',
          'Config: `C:\\Servers\\Palworld\\Pal\\Saved\\Config\\WindowsServer\\PalWorldSettings.ini`',
        ],
        [
          'Saves: `/home/palworld/palworld-server/Pal/Saved/SaveGames/`',
          'Saves: `C:\\Servers\\Palworld\\Pal\\Saved\\SaveGames\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open UDP 8211 and 27015 in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=palworld).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: '10. Verify the server before inviting players',
    },
    {
      type: 'code',
      filename: 'verify-palworld.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Confirm the service or container is running and the log shows the game server listening on port `8211` without Steam errors.',
        'Check `ss` output for UDP `8211` and `27015`, then test connectivity from outside the VPS with your provider firewall open.',
        'Search for the server name in the Palworld server browser and join with the join password.',
        'Log in with the admin password, confirm the world loads and verify a manual backup archive can be listed with `tar -tzf`.',
        'Check `free -h` after several players join to confirm RAM headroom before opening the server widely.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер Palworld собран на Unreal Engine 5, загружает большой открытый мир и симулирует каждую активную базу и пала, поэтому ему нужно больше RAM и более быстрое одно ядро CPU, чем типичному survival-серверу. В этом руководстве установим Steam-приложение `2394010` через SteamCMD, исправим частую ошибку `steamclient.so` на Linux, откроем UDP `8211` и `27015`, покажем нативный systemd-сервис или Docker Compose на `thijsvanloef/palworld-server-docker` и настроим автоматические бэкапы.',
    },
    {
      type: 'heading',
      id: 'sizing',
      text: '1. Реальные требования к RAM, CPU и диску',
    },
    {
      type: 'paragraph',
      text: 'Планируйте **от 16 ГБ RAM на 8–16 игроков** при стандартных рейтах и лимитах баз. Потребление памяти Palworld растёт вместе с числом игроков, активных баз, рабочих палов и исследованного мира, поэтому VPS на 4 или 8 ГБ быстро упирается в нехватку памяти во время рейдов и стройки. CPU тоже важен: симуляция мира и сущностей сильно зависит от быстрого ядра, а дополнительные ядра помогают с сетью и фоновыми задачами.',
    },
    {
      type: 'list',
      items: [
        '2–4 игрока, низкие лимиты баз: минимум 8 ГБ RAM, 4 vCPU; после появления нескольких баз память будет впритык.',
        '8–16 игроков, ванильные рейты: рекомендуется 16 ГБ RAM, 4 vCPU с высокой производительностью на ядро.',
        '20+ игроков или повышенные лимиты баз/палов: 24–32 ГБ RAM, 6+ vCPU и перезапуски по расписанию.',
        'Диск: 30–50 ГБ SSD/NVMe под сервер, сохранения, логи и архивы; ещё 10 ГБ свободного места под бэкапы.',
        'Сеть: откройте UDP `8211` для игры и UDP `27015` для Steam-запросов. Не запускайте сервер на планах с урезанным общим CPU.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Swap — страховка, а не замена RAM',
      text: 'Небольшой swap может спасти от OOM-killer при кратковременном скачке, но Palworld из swap будет сильно тормозить. Подбирайте VPS под реальное число игроков и снижайте лимиты баз в `PalWorldSettings.ini` до того, как добавлять людей.',
    },
    {
      type: 'heading',
      id: 'steamcmd-install',
      text: '2. Установка выделенного сервера через SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Palworld Dedicated Server — это Steam-приложение `2394010`, устанавливаемое анонимным логином. Запускайте сервер от отдельного непривилегированного пользователя `palworld`, установите SteamCMD в `~/steamcmd`, а игру — в `~/palworld-server`. Повторяйте ту же команду `app_update 2394010 validate` при каждом обновлении или восстановлении файлов сервера на остановленном сервере.',
    },
    {
      type: 'code',
      filename: 'install-palworld.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'paragraph',
      text: 'SteamCMD может сначала обновить себя, а затем скачает несколько гигабайт. После завершения убедитесь, что существуют `~/palworld-server/PalServer.sh`, `Pal/Binaries/Linux/PalServer-Linux-Shipping` и `Pal/Saved/Config/LinuxServer/DefaultPalWorldSettings.ini`.',
    },
    {
      type: 'heading',
      id: 'steamclient-fix',
      text: '3. Исправление steamclient.so на Linux',
    },
    {
      type: 'paragraph',
      text: 'На многих Linux-системах Palworld сразу завершается, не инициализирует Steam или пишет ошибку про `steamclient.so`, потому что ищет клиентскую библиотеку Steam в `~/.steam/sdk64/`. Создайте этот каталог и симлинк на `steamclient.so` из SteamCMD. Выполняйте исправление от пользователя `palworld`, чтобы ссылки оказались в правильном домашнем каталоге.',
    },
    {
      type: 'code',
      filename: 'fix-steamclient.sh',
      lang: 'bash',
      code: steamClientFixCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Если переносите сервер или SteamCMD',
      text: 'Симлинки должны указывать на реальный путь `linux64/steamclient.so` внутри папки SteamCMD. Если SteamCMD установлен в `/opt/steamcmd` или сервер работает от другого пользователя, повторите исправление для этого пользователя и обновите цель ссылки.',
    },
    {
      type: 'heading',
      id: 'first-config',
      text: '4. Первый запуск и PalWorldSettings.ini',
    },
    {
      type: 'paragraph',
      text: 'Запустите сервер один раз в переднем плане от `palworld`, чтобы создались папки сохранений, затем остановите его и создайте `PalWorldSettings.ini` в `~/palworld-server/Pal/Saved/Config/LinuxServer/`. Если файла ещё нет, скопируйте шаблон из `DefaultPalWorldSettings.ini`. Держите `OptionSettings=(...)` в одной строке, задайте длинный уникальный `AdminPassword` и решите, нужен ли игрокам `ServerPassword`.',
    },
    {
      type: 'code',
      filename: 'PalWorldSettings.ini (компактный пример)',
      lang: 'ini',
      code: iniCode,
    },
    {
      type: 'code',
      filename: 'first-start.sh',
      lang: 'bash',
      code: firstStartCode,
    },
    {
      type: 'paragraph',
      text: 'Для рейтов, лимитов баз, рабочих и полного синтаксиса одной строки используйте генератор PalWorldSettings.ini. Не вставляйте в `PalWorldSettings.ini` красиво отформатированные многострочные настройки: сервер проигнорирует сломанный `OptionSettings` и молча вернётся к значениям по умолчанию. Не включайте RCON — он официально устарел в 1.1 — и используйте REST API (`RESTAPIEnabled=True`, `RESTAPIPort=8212`) за файрволом после прочтения руководства по администрированию. Флаги запуска `-useperfthreads -NoAsyncLoadingThread -UseMultithreadForDS` опциональны: официальные Arguments 1.1 отмечают, что в v1.0+ без них производительность может быть выше.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-settings',
    },
    {
      type: 'toolCard',
      toolSlug: 'docker-compose',
    },
    {
      type: 'toolCard',
      toolSlug: 'ram-calculator',
    },
    {
      type: 'heading',
      id: 'server-mods',
      text: 'Серверные моды: PalModSettings.ini (пока только Windows)',
    },
    {
      type: 'paragraph',
      text: 'Официальная документация 1.1 сообщает, что серверные моды работают только на Windows-версии выделенного сервера. Моды включаются через `Mods/PalModSettings.ini` рядом с `PalServer.exe`; файл создаётся автоматически после первого запуска сервера. Скопируйте Workshop-моды в `Mods/Workshop/<любая папка>/` так, чтобы `Info.json` лежал прямо внутри этой папки, либо укажите свой каталог через `WorkshopRootDir=<абсолютный путь>` в INI или аргумент запуска `-workshopdir="<абсолютный путь>"`.',
    },
    {
      type: 'code',
      filename: 'Mods/PalModSettings.ini',
      lang: 'ini',
      code: modsIniCode,
    },
    {
      type: 'code',
      filename: 'Структура папок сервера (Windows)',
      lang: 'text',
      code: modsTreeCode,
    },
    {
      type: 'list',
      items: [
        'Установите `bGlobalEnableMod=true` в секции `[PalModSettings]` и добавьте по одной строке `ActiveModList=<PackageName>` на мод. `PackageName` берётся из `Info.json` мода — это не имя папки.',
        'Работают только моды, собранные для сервера; проверьте, что в правилах установки `Info.json` указано `"IsServer": true`. Перезапустите сервер, чтобы моды развернулись в `Mods/ManagedMods/<PackageName>/`.',
        'Аргумент запуска `-NoMods` принудительно отключает все серверные моды. Делайте бэкап `Pal/Saved/SaveGames` перед установкой или обновлением модов, так как они могут вызвать падения или повреждение сохранений.',
      ],
    },
    {
      type: 'heading',
      id: 'systemd',
      text: '5. Запуск нативного сервера через systemd',
    },
    {
      type: 'paragraph',
      text: 'Когда сервер стабильно стартует в переднем плане, переходите на systemd-юнит, чтобы он запускался при загрузке и перезапускался после падений или плановой остановки. Оставьте `Restart=always` и достаточный таймаут остановки, чтобы мир успел сохраниться во время обслуживания.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/palworld.service',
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
      type: 'heading',
      id: 'firewall',
      text: '6. Открываем UDP 8211 и 27015 через ufw',
    },
    {
      type: 'paragraph',
      text: 'Игроки по умолчанию подключаются по UDP `8211` (порт прослушивания задаётся через `-port=8211` или Docker `PORT`; `PublicPort` лишь объявляет внешний порт для community-сервера). Steam/community-образы также используют UDP `27015` как Steam query, но `-queryport` и `27015/udp` не указаны на официальных страницах Arguments и Requirements 1.1, а официальный образ Pocketpair публикует только `8211/udp`. Сначала разрешите SSH, чтобы не потерять доступ, затем откройте нужные UDP-порты. Откройте те же порты в файрволе или security group вашего VPS-провайдера. Сгенерируйте правила для UFW, firewalld, iptables, Windows или роутера в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=palworld).',
    },
    {
      type: 'code',
      filename: 'ufw-palworld.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'paragraph',
      text: 'REST API (`8212/tcp`) — рекомендуемый интерфейс удалённого администрирования; игрокам он не нужен для входа. Устаревший RCON (`25575/tcp`) официально помечен как deprecated в 1.1. Держите оба закрытыми в ufw или ограничьте админским IP либо SSH-туннелем, как описано в руководстве по администрированию.',
    },
    {
      type: 'heading',
      id: 'docker-compose',
      text: '7. Вариант B — Docker Compose с palworld-server-docker',
    },
    {
      type: 'paragraph',
      text: 'Образ `thijsvanloef/palworld-server-docker` объединяет SteamCMD, автообновления и настройку через переменные окружения. Используйте его, если нужны повторяемые контейнеры и простое обновление образа. В продакшене закрепите проверенный тег образа вместо слепого использования `latest` и храните `./palworld` на SSD-томе, чтобы сохранения и обновления переживали пересоздание контейнера. Для этого образа переменные окружения Docker имеют приоритет над одноимёнными ключами `PalWorldSettings.ini` (Docker env > PalWorldSettings.ini), поэтому параметры без env-переменной задавайте в смонтированном INI.',
    },
    {
      type: 'code',
      filename: 'docker-compose.yml',
      lang: 'yaml',
      code: dockerComposeCode,
    },
    {
      type: 'paragraph',
      text: 'Pocketpair также публикует официальный образ `ghcr.io/pocketpairjp/palserver` с примером `compose.yaml`: он монтирует `./Saved:/pal/Package/Pal/Saved`, передаёт флаги запуска через `command` и читает игровые настройки из `./Saved/Config/LinuxServer/PalWorldSettings.ini`. Не запускайте официальный образ на Docker Desktop (Windows/macOS), особенно в продакшене: диск ввода-вывода ограничен, что повышает риск повреждения сохранений и сбоев; используйте Linux-хост или Steam-сервер на Windows.',
    },
    {
      type: 'code',
      filename: 'deploy-docker.sh',
      lang: 'bash',
      code: dockerDeployCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Выберите один способ развёртывания',
      text: 'Запускайте либо нативный systemd-сервис, либо Docker-контейнер, но не оба на одних UDP-портах. При переходе остановите и отключите старый сервис, перенесите сохранения в новый том `Pal/Saved` и проверьте, что порты `8211` и `27015` слушает только один процесс.',
    },
    {
      type: 'heading',
      id: 'backup-cron',
      text: '8. Автоматические бэкапы через cron',
    },
    {
      type: 'paragraph',
      text: 'Сохранения Palworld лежат в `Pal/Saved/SaveGames`, конфигурация — в `Pal/Saved/Config`. Создайте небольшой скрипт, который архивирует оба каталога с меткой времени UTC, удаляет архивы старше примерно недели и запускается из crontab пользователя `palworld`. Для нативной установки укажите в `SERVER_DIR` путь `~/palworld-server`; для Docker — папку на хосте с `./palworld/Pal/Saved` и архивируйте её.',
    },
    {
      type: 'code',
      filename: '/home/palworld/backup-palworld.sh',
      lang: 'bash',
      code: backupScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab',
      lang: 'bash',
      code: backupCronCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Копируйте бэкапы за пределы сервера',
      text: 'Бэкап на том же диске исчезнет при отказе диска VPS или пересоздании сервера. Синхронизируйте папку архивов на другой хост или объектное хранилище и один раз проверьте восстановление до того, как оно понадобится в аварии.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '9. Настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `2394010` в `C:\\Servers\\Palworld`. Также можно установить Palworld Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Установите Visual C++ Redistributable 2015–2022 x64, если `PalServer.exe` завершается с ошибкой об отсутствии `VCRUNTIME140.dll` или `MSVCP140.dll`. Соберите `PalWorldSettings.ini` в [генераторе PalWorldSettings.ini](/ru/palworld/server-settings/), положите его в `Pal\\Saved\\Config\\WindowsServer\\` и запускайте сервер через `.bat`.',
    },
    {
      type: 'code',
      filename: 'install-palworld.bat',
      lang: 'bat',
      code: windowsInstallCode,
    },
    {
      type: 'code',
      filename: 'start_server.bat',
      lang: 'bat',
      code: windowsStartBatCode,
    },
    {
      type: 'paragraph',
      text: 'Сравните пути Linux и Windows для файлов сервера, конфига и сохранений:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Файлы сервера: `/home/palworld/palworld-server/`', 'Файлы сервера: `C:\\Servers\\Palworld\\`'],
        [
          'Конфиг: `/home/palworld/palworld-server/Pal/Saved/Config/LinuxServer/PalWorldSettings.ini`',
          'Конфиг: `C:\\Servers\\Palworld\\Pal\\Saved\\Config\\WindowsServer\\PalWorldSettings.ini`',
        ],
        [
          'Сохранения: `/home/palworld/palworld-server/Pal/Saved/SaveGames/`',
          'Сохранения: `C:\\Servers\\Palworld\\Pal\\Saved\\SaveGames\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 8211 и 27015 в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=palworld).',
    },
    {
      type: 'code',
      filename: 'windows-firewall.ps1',
      lang: 'powershell',
      code: windowsFirewallCode,
    },
    {
      type: 'heading',
      id: 'verify',
      text: '10. Проверка сервера перед приглашением игроков',
    },
    {
      type: 'code',
      filename: 'verify-palworld.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Убедитесь, что сервис или контейнер работает, а в логе сервер слушает порт `8211` без ошибок Steam.',
        'Проверьте в выводе `ss` UDP-порты `8211` и `27015`, затем проверьте доступность снаружи VPS при открытом файрволе провайдера.',
        'Найдите сервер по имени в списке серверов Palworld и войдите с паролем подключения.',
        'Войдите с паролем администратора, убедитесь, что мир загружается, и проверьте ручной архив бэкапа командой `tar -tzf`.',
        'После входа нескольких игроков посмотрите `free -h` и убедитесь, что в RAM остаётся запас перед открытием сервера для всех.',
      ],
    },
  ],
};

export default content;
