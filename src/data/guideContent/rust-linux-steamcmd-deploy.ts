import type { GuideContent } from '../guides';

const steamCmdCode = [
  'sudo useradd -r -m -d /home/rustserver -s /bin/bash rustserver',
  'sudo -iu rustserver',
  '',
  'mkdir -p ~/steamcmd ~/rust-server',
  'cd ~/steamcmd',
  'curl -fsSL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz',
  './steamcmd.sh +force_install_dir ~/rust-server +login anonymous +app_update 258550 validate +quit',
].join('\n');

const startScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'cd "$(dirname "$0")/rust-server"',
  '',
  'exec ./RustDedicated -batchmode \\',
  '  +server.identity "srvcraft-rust" \\',
  '  +server.hostname "SrvCraft Rust" \\',
  '  +server.description "Community server | Wipes monthly" \\',
  '  +server.level "Procedural Map" \\',
  '  +server.port 28015 \\',
  '  +server.queryport 28017 \\',
  '  +server.maxplayers 100 \\',
  '  +server.worldsize 4000 \\',
  '  +server.seed 12345 \\',
  '  +server.saveinterval 600 \\',
  '  +rcon.web 1 \\',
  '  +rcon.port 28016 \\',
  '  +rcon.password "CHANGE_ME_LONG_RANDOM_RCON_PASSWORD" \\',
  '  +app.port 28082',
].join('\n');

const systemdUnitCode = [
  '[Unit]',
  'Description=Rust Dedicated Server',
  'After=network-online.target',
  'Wants=network-online.target',
  '',
  '[Service]',
  'User=rustserver',
  'Group=rustserver',
  'WorkingDirectory=/home/rustserver/rust-server',
  'ExecStart=/home/rustserver/start_rust.sh',
  'Restart=on-failure',
  'RestartSec=15',
  'TimeoutStopSec=120',
  'LimitNOFILE=100000',
  '',
  '[Install]',
  'WantedBy=multi-user.target',
].join('\n');

const systemctlCode = [
  'chmod +x /home/rustserver/start_rust.sh',
  'sudo chown rustserver:rustserver /home/rustserver/start_rust.sh',
  'sudo systemctl daemon-reload',
  'sudo systemctl enable --now rust',
  'sudo systemctl status rust',
  'sudo journalctl -u rust -f',
].join('\n');

const ufwCode = [
  "sudo ufw allow OpenSSH",
  "sudo ufw allow 28015/udp comment 'Rust game port'",
  "sudo ufw allow 28017/udp comment 'Rust query port'",
  "sudo ufw allow from 203.0.113.10 to any port 28016 proto tcp comment 'Rust WebRCON admin IP'",
  "# sudo ufw allow 28082/tcp comment 'Rust+ mobile app (optional)'",
  'sudo ufw enable',
  'sudo ufw status numbered',
].join('\n');

const updateScriptCode = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'exec >> /var/log/rust-update.log 2>&1',
  '',
  'STEAMCMD="/home/rustserver/steamcmd/steamcmd.sh"',
  'SERVER_DIR="/home/rustserver/rust-server"',
  '',
  'echo "[$(date -u +%FT%TZ)] stopping Rust for update"',
  'systemctl stop rust',
  '',
  'if ! sudo -u rustserver "$STEAMCMD" +force_install_dir "$SERVER_DIR" \\',
  '  +login anonymous +app_update 258550 validate +quit; then',
  '  echo "[$(date -u +%FT%TZ)] SteamCMD failed; starting existing build"',
  'fi',
  '',
  'systemctl start rust',
  'echo "[$(date -u +%FT%TZ)] update wrapper finished"',
].join('\n');

const updateCronCode = [
  'chmod +x /home/rustserver/update-rust.sh',
  'sudo crontab -e',
  '',
  '# Check once a day at 04:15 UTC; SteamCMD does nothing when the build is current',
  '15 4 * * * /home/rustserver/update-rust.sh',
].join('\n');

const verifyCode = [
  "sudo ss -tulpn | grep -E '28015|28017|28016|28082'",
  'sudo journalctl -u rust -n 100 --no-pager',
  'sudo -u rustserver ls -lh /home/rustserver/rust-server/RustDedicated',
].join('\n');

const windowsInstallCode = [
  'mkdir C:\\Servers\\Rust',
  'steamcmd.exe +force_install_dir C:\\Servers\\Rust +login anonymous +app_update 258550 validate +quit',
].join('\n');

const windowsStartBatCode = [
  '@echo off',
  'cd /d C:\\Servers\\Rust',
  'RustDedicated.exe -batchmode +server.identity "srvcraft-rust" +server.hostname "SrvCraft Rust" +server.description "Community server | Wipes monthly" +server.level "Procedural Map" +server.port 28015 +server.queryport 28017 +server.maxplayers 100 +server.worldsize 4000 +server.seed 12345 +server.saveinterval 600 +rcon.web 1 +rcon.port 28016 +rcon.password "CHANGE_ME_LONG_RANDOM_RCON_PASSWORD" +app.port 28082',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Rust Game UDP 28015" -Direction Inbound -Protocol UDP -LocalPort 28015 -Action Allow',
  'New-NetFirewallRule -DisplayName "Rust Query UDP 28017" -Direction Inbound -Protocol UDP -LocalPort 28017 -Action Allow',
  'New-NetFirewallRule -DisplayName "Rust WebRCON 28016" -Direction Inbound -Protocol TCP -LocalPort 28016 -RemoteAddress 203.0.113.10 -Action Allow',
  '# Optional: only if players use the Rust+ mobile app',
  'New-NetFirewallRule -DisplayName "Rust+ TCP 28082" -Direction Inbound -Protocol TCP -LocalPort 28082 -Action Allow',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'A Rust dedicated server is lightweight to install but demanding on CPU and RAM. World size, entity count, bases and player structures all affect memory, while most simulation runs on a single busy main thread. This guide sizes the host, installs Steam app `258550` into a non-root account, builds a complete `start_rust.sh` with a fixed identity, map seed and WebRCON, runs it under systemd, opens the right ports and adds a safe update wrapper.',
    },
    {
      type: 'heading',
      id: 'sizing',
      text: '1. CPU single-thread and RAM sizing',
    },
    {
      type: 'paragraph',
      text: 'Rust favors fast single-core performance over many slow cores: entity AI, building simulation and much of the server tick run on the main thread, while additional cores help with networking, saving and background work. For RAM, Facepunch’s official minimum is **12 GB free RAM** (6k maps use more) and **15 GB free disk**, with SSD/NVMe highly preferred. Map size, wipe age and player count all push memory higher, so leave 1–2 GB above the server footprint for Linux and disk cache.',
    },
    {
      type: 'list',
      items: [
        'Official minimum: 12 GB free RAM and 15 GB free SSD/NVMe (6k maps and heavy modding need more).',
        'Small map (`1000–3000`), low population: 12–16 GB RAM, 2–4 fast vCPU.',
        'Standard map (`3500–4000`): 12–16 GB RAM, 4 vCPU with strong single-core benchmark score.',
        'Large map (`4000–4500`): 16 GB+ RAM, 4+ vCPU; memory grows as bases and entities accumulate over a monthly wipe.',
        'Busy 100+ player server: 16–32 GB RAM and a high-frequency CPU; monitor RSS and entity counts after each wipe.',
        'Disk: plan at least 50 GB SSD/NVMe for a long-running large server with server files, map saves, logs and backups (official baseline is 15 GB free); avoid network storage for saves.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Do not downsize RAM based on empty-server usage',
      text: 'A freshly wiped server can idle below the official baseline, then climb steadily as players build. Do not size below Facepunch’s 12 GB RAM / 15 GB SSD-NVMe minimum: size for late-wipe load and keep 1–2 GB outside the server process so Linux does not kill it during a save or update.',
    },
    {
      type: 'heading',
      id: 'steamcmd-install',
      text: '2. Install Rust Dedicated Server with SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Rust Dedicated Server is Steam App `258550` and installs anonymously. Run it as a dedicated `rustserver` user. If SteamCMD fails to start on Ubuntu/Debian with a 32-bit loader error, install `lib32gcc-s1` from the i386 architecture first, then continue as the server user.',
    },
    {
      type: 'code',
      filename: 'install-rust.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Optional SteamCMD prerequisite on Ubuntu/Debian',
      text: 'Before running SteamCMD, if it reports missing `lib32gcc`, run `sudo dpkg --add-architecture i386 && sudo apt update && sudo apt install -y lib32gcc-s1`. Confirm `~/rust-server/RustDedicated` and `~/rust-server/RustDedicated_Data` exist after the install.',
    },
    {
      type: 'heading',
      id: 'start-script',
      text: '3. Complete start_rust.sh with map, identity and WebRCON',
    },
    {
      type: 'paragraph',
      text: 'Create `/home/rustserver/start_rust.sh` as the `rustserver` user. The script changes into the server directory, then `exec`s `RustDedicated` so systemd tracks the real server process. Replace the hostname, identity, seed, map size and RCON password before first boot. Keep `+server.identity` stable: it selects `server/<identity>/`, including `cfg/server.cfg`, map saves and blueprint databases.',
    },
    {
      type: 'code',
      filename: '/home/rustserver/start_rust.sh',
      lang: 'bash',
      code: startScriptCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'start-generator',
    },
    {
      type: 'list',
      items: [
        '`+server.worldsize 4000`: map width in metres (valid range `1000–6000`); larger maps use more RAM and CPU for generation and streaming.',
        '`+server.seed 12345`: any value `0–2147483647`; change it when you want a new procedural layout on the next map wipe.',
        '`+server.queryport 28017`: UDP server-browser query port; it cannot equal `+server.port`. If omitted, Rust defaults to `1 + max(server.port, rcon.port)`.',
        '`+server.identity "srvcraft-rust"`: folder name under `server/` holding saves and `cfg/server.cfg`.',
        '`+rcon.web 1`: enables WebRCON on TCP `28016`; `+rcon.web 0` switches RCON to the legacy protocol rather than disabling it. Protect the port either way.',
        '`+rcon.password`: use a long random value; the same password grants full console access.',
        '`+app.port 28082`: Rust+ mobile app port. Leave it closed in the firewall if players do not use the companion app.',
      ],
    },
    {
      type: 'heading',
      id: 'systemd',
      text: '4. Run Rust under systemd',
    },
    {
      type: 'paragraph',
      text: 'A systemd unit gives you boot start, crash recovery and logs through `journalctl`. Give the server a 120-second stop timeout so it can finish saving, and keep `Restart=on-failure` rather than restarting on a normal administrative stop.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/rust.service',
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
      text: 'The first boot generates the map and takes longer than later starts. Wait until the console reports the server is ready and check the log for save or network errors. Put gameplay convars in `server/<identity>/cfg/server.cfg` and keep map-critical options in the start script.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: '5. Open 28015/udp, 28017/udp, 28016/tcp and 28082/tcp safely',
    },
    {
      type: 'paragraph',
      text: 'Rust uses UDP `28015` for game traffic, UDP `28017` for server-browser queries (`+server.queryport`), TCP `28016` for WebRCON and TCP `28082` for the Rust+ mobile app. Open the game and query ports to players, restrict WebRCON to your admin IP (or do not open it and use an SSH tunnel/VPN), and open Rust+ only if players use the companion app. Apply the same rules in the VPS provider firewall. Build targeted UFW, firewalld, iptables, Windows or router rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=rust).',
    },
    {
      type: 'code',
      filename: 'ufw-rust.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'WebRCON is full server control',
      text: 'Anyone with `+rcon.password` can run `quit`, `restart`, `ban`, item spawns and `server.writecfg`. Never open `28016/tcp` to `0.0.0.0/0`, never reuse the RCON password elsewhere and replace `203.0.113.10` in the ufw rule with your real admin IP.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-cfg',
    },
    {
      type: 'heading',
      id: 'auto-update',
      text: '6. Auto-update wrapper for SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Rust receives updates monthly on force-wipe Thursday and occasional hotfixes. Use a root-run wrapper that stops the service cleanly, verifies the SteamCMD install and starts the server again. Running it daily means SteamCMD quickly reports “already up to date” on most days and applies real updates during a maintenance window. **Running `+app_update 258550 validate` inside the startup script overwrites Oxide/Carbon back to vanilla**: on modded servers disable startup auto-update and follow the manual update scenario in the [Oxide/Carbon guide](/en/rust/guides/rust-oxide-umod-carbon-plugins/) after checking that the framework and plugins support the new build.',
    },
    {
      type: 'code',
      filename: '/home/rustserver/update-rust.sh',
      lang: 'bash',
      code: updateScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab (root)',
      lang: 'bash',
      code: updateCronCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Announce updates and avoid force-wipe surprises',
      text: 'A daily update check can restart the server around 04:15 UTC, so pick a quiet hour and post the maintenance window. On force-wipe Thursday, update during planned downtime and confirm players know whether map and blueprints will wipe.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '7. Windows setup: SteamCMD, paths, .bat and firewall',
    },
    {
      type: 'paragraph',
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `258550` into `C:\\Servers\\Rust`. You can also install Rust Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. Install the Visual C++ Redistributable 2015–2022 x64 if `RustDedicated.exe` exits with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`. Generate `start.bat` in the [Rust Startup Script Generator](/en/rust/start-generator/) (choose the Windows `.bat` tab) and keep `server.cfg` in `server\\<identity>\\cfg\\`.',
    },
    {
      type: 'code',
      filename: 'install-rust.bat',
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
      text: 'Compare the Linux and Windows paths for server files, server.cfg and map saves:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Server files: `/home/rustserver/rust-server/`', 'Server files: `C:\\Servers\\Rust\\`'],
        [
          'Config: `/home/rustserver/rust-server/server/<identity>/cfg/server.cfg`',
          'Config: `C:\\Servers\\Rust\\server\\<identity>\\cfg\\server.cfg`',
        ],
        [
          'Saves & blueprints: `/home/rustserver/rust-server/server/<identity>/`',
          'Saves & blueprints: `C:\\Servers\\Rust\\server\\<identity>\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Open UDP 28015 and UDP 28017 for game and query traffic, TCP 28016 for WebRCON (admin IP only) and optionally TCP 28082 for the Rust+ mobile app in Windows Defender Firewall with PowerShell (run as Administrator), then generate router or provider rules in the [Firewall & Port Forwarding Generator](/en/tools/firewall-port-generator/?game=rust).',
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
      text: '8. Verify ports, logs and first connection',
    },
    {
      type: 'code',
      filename: 'verify-rust.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Confirm `RustDedicated` is running under the `rustserver` user and the service is enabled at boot.',
        'Check that UDP `28015`, UDP `28017`, TCP `28016` and optional TCP `28082` are listening; verify the game port from an external client.',
        'Connect with your WebRCON tool using `+rcon.web 1` and run a harmless command such as `server.info`.',
        'Join from the Rust client with the hostname search or direct connect and test a save with `server.save` from RCON.',
        'Verify `server/<identity>/cfg/server.cfg` exists and `server.readcfg` reports no errors.',
        'Set up a backup script for `server/<identity>/` before the first wipe or update.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер Rust легко установить, но он требователен к CPU и RAM. Размер мира, число сущностей, баз и построек влияют на память, а большая часть симуляции выполняется в одном нагруженном главном потоке. В этом руководстве подберём сервер, установим Steam-приложение `258550` от непривилегированного пользователя, соберём полный `start_rust.sh` с постоянным identity, сидом карты и WebRCON, запустим через systemd, откроем нужные порты и добавим безопасный скрипт автообновления.',
    },
    {
      type: 'heading',
      id: 'sizing',
      text: '1. Производительность одного ядра CPU и расчёт RAM',
    },
    {
      type: 'paragraph',
      text: 'Rust предпочитает высокую скорость одного ядра, а не много медленных ядер: ИИ сущностей, симуляция построек и значительная часть тика сервера идут в главном потоке, а остальные ядра помогают с сетью, сохранением и фоновыми задачами. По RAM официальный минимум Facepunch — **12 ГБ свободной RAM** (для карт 6000 нужно больше) и **15 ГБ свободного диска**, при этом SSD/NVMe настоятельно рекомендуется. Размер карты, возраст вайпа и число игроков дополнительно повышают расход памяти, поэтому оставляйте 1–2 ГБ сверху для Linux и дискового кэша.',
    },
    {
      type: 'list',
      items: [
        'Официальный минимум: 12 ГБ свободной RAM и 15 ГБ свободного SSD/NVMe (карты 6000 и тяжёлые моды требуют больше).',
        'Маленькая карта (`1000–3000`), низкий онлайн: 12–16 ГБ RAM, 2–4 быстрых vCPU.',
        'Стандартная карта (`3500–4000`): 12–16 ГБ RAM, 4 vCPU с высоким результатом одноядерного теста.',
        'Большая карта (`4000–4500`): 16+ ГБ RAM, 4+ vCPU; память растёт по мере накопления баз и сущностей за месячный вайп.',
        'Нагруженный сервер на 100+ игроков: 16–32 ГБ RAM и высокочастотный CPU; следите за RSS и числом сущностей после каждого вайпа.',
        'Диск: планируйте минимум 50 ГБ SSD/NVMe под долгоживущий большой сервер с файлами, сохранениями карты, логами и бэкапами (официальный минимум — 15 ГБ свободно); не храните сохранения на сетевом диске.',
      ],
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'Не уменьшайте RAM по потреблению пустого сервера',
      text: 'Только что вайпнутый сервер может простаивать ниже официального минимума, а затем потребление стабильно растёт по мере застройки. Не опускайтесь ниже минимума Facepunch 12 ГБ RAM / 15 ГБ SSD-NVMe: рассчитывайте память под конец вайпа и оставляйте 1–2 ГБ вне процесса сервера, чтобы Linux не убил его во время сохранения или обновления.',
    },
    {
      type: 'heading',
      id: 'steamcmd-install',
      text: '2. Установка Rust Dedicated Server через SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Rust Dedicated Server — Steam-приложение `258550`, устанавливаемое анонимно. Запускайте его от отдельного пользователя `rustserver`. Если SteamCMD на Ubuntu/Debian не стартует из-за 32-битного загрузчика, сначала установите `lib32gcc-s1` из архитектуры i386, затем продолжайте от пользователя сервера.',
    },
    {
      type: 'code',
      filename: 'install-rust.sh',
      lang: 'bash',
      code: steamCmdCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Необязательная зависимость SteamCMD на Ubuntu/Debian',
      text: 'Если перед запуском SteamCMD ругается на отсутствующий `lib32gcc`, выполните `sudo dpkg --add-architecture i386 && sudo apt update && sudo apt install -y lib32gcc-s1`. После установки убедитесь, что существуют `~/rust-server/RustDedicated` и `~/rust-server/RustDedicated_Data`.',
    },
    {
      type: 'heading',
      id: 'start-script',
      text: '3. Полный start_rust.sh с картой, identity и WebRCON',
    },
    {
      type: 'paragraph',
      text: 'Создайте `/home/rustserver/start_rust.sh` от пользователя `rustserver`. Скрипт переходит в каталог сервера и запускает `RustDedicated` через `exec`, чтобы systemd отслеживал реальный процесс. Перед первым запуском замените hostname, identity, сид, размер карты и пароль RCON. Держите `+server.identity` неизменным: он выбирает папку `server/<identity>/`, включая `cfg/server.cfg`, сохранения карты и базы чертежей.',
    },
    {
      type: 'code',
      filename: '/home/rustserver/start_rust.sh',
      lang: 'bash',
      code: startScriptCode,
    },
    {
      type: 'toolCard',
      toolSlug: 'start-generator',
    },
    {
      type: 'list',
      items: [
        '`+server.worldsize 4000`: ширина карты в метрах (диапазон `1000–6000`); большие карты потребляют больше RAM и CPU при генерации и стриминге.',
        '`+server.seed 12345`: любое значение `0–2147483647`; меняйте при желании получить новую процедурную карту после следующего вайпа.',
        '`+server.queryport 28017`: UDP-порт запросов из браузера серверов; не может совпадать с `+server.port`. Если не задан, Rust использует `1 + max(server.port, rcon.port)`.',
        '`+server.identity "srvcraft-rust"`: имя папки в `server/` с сохранениями и `cfg/server.cfg`.',
        '`+rcon.web 1`: включает WebRCON на TCP `28016`; `+rcon.web 0` переключает RCON на legacy-протокол, а не отключает его. Всё равно защищайте порт.',
        '`+rcon.password`: длинный случайный пароль; он даёт полный доступ к консоли.',
        '`+app.port 28082`: порт мобильного приложения Rust+. Держите его закрытым в файрволе, если игроки не пользуются приложением.',
      ],
    },
    {
      type: 'heading',
      id: 'systemd',
      text: '4. Запуск Rust через systemd',
    },
    {
      type: 'paragraph',
      text: 'Systemd-юнит даёт автозапуск при загрузке, восстановление после падений и логи через `journalctl`. Дайте серверу таймаут остановки 120 секунд для завершения сохранения и используйте `Restart=on-failure`, чтобы сервис не перезапускался после штатной административной остановки.',
    },
    {
      type: 'code',
      filename: '/etc/systemd/system/rust.service',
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
      text: 'Первый запуск генерирует карту и занимает больше времени, чем последующие. Дождитесь сообщения о готовности сервера и проверьте лог на ошибки сохранения или сети. Игровые конвары кладите в `server/<identity>/cfg/server.cfg`, а критичные для карты параметры оставляйте в скрипте запуска.',
    },
    {
      type: 'heading',
      id: 'firewall',
      text: '5. Безопасно открываем 28015/udp, 28017/udp, 28016/tcp и 28082/tcp',
    },
    {
      type: 'paragraph',
      text: 'Rust использует UDP `28015` для игрового трафика, UDP `28017` для запросов из браузера серверов (`+server.queryport`), TCP `28016` для WebRCON и TCP `28082` для мобильного приложения Rust+. Открывайте игровой и query-порты игрокам, ограничивайте WebRCON своим админским IP (или не открывайте и используйте SSH-туннель/VPN), а Rust+ открывайте только если игроки пользуются приложением. Продублируйте правила в файрволе VPS-провайдера. Соберите точечные правила для UFW, firewalld, iptables, Windows или роутера в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=rust).',
    },
    {
      type: 'code',
      filename: 'ufw-rust.sh',
      lang: 'bash',
      code: ufwCode,
    },
    {
      type: 'callout',
      variant: 'warning',
      title: 'WebRCON — это полный контроль над сервером',
      text: 'Любой с `+rcon.password` может выполнять `quit`, `restart`, `ban`, спавн предметов и `server.writecfg`. Никогда не открывайте `28016/tcp` для `0.0.0.0/0`, не переиспользуйте пароль RCON и замените `203.0.113.10` в правиле ufw на свой реальный админский IP.',
    },
    {
      type: 'toolCard',
      toolSlug: 'server-cfg',
    },
    {
      type: 'heading',
      id: 'auto-update',
      text: '6. Обёртка автообновления через SteamCMD',
    },
    {
      type: 'paragraph',
      text: 'Rust получает обновления ежемесячно в четверг принудительного вайпа и иногда внеплановые исправления. Используйте root-скрипт, который корректно останавливает сервис, проверяет установку через SteamCMD и запускает сервер снова. При ежедневном запуске SteamCMD в большинстве дней быстро сообщает «already up to date», а реальные обновления применяются в окно обслуживания. **Запуск `+app_update 258550 validate` в стартовом скрипте перезаписывает Oxide/Carbon обратно на vanilla**: на модовых серверах отключите автообновление при старте и используйте ручной сценарий из [гайда по Oxide/Carbon](/ru/rust/guides/rust-oxide-umod-carbon-plugins/), убедившись, что фреймворк и плагины поддерживают новую сборку.',
    },
    {
      type: 'code',
      filename: '/home/rustserver/update-rust.sh',
      lang: 'bash',
      code: updateScriptCode,
    },
    {
      type: 'code',
      filename: 'crontab (root)',
      lang: 'bash',
      code: updateCronCode,
    },
    {
      type: 'callout',
      variant: 'tip',
      title: 'Объявляйте обновления и не делайте force-wipe сюрпризом',
      text: 'Ежедневная проверка обновлений может перезапустить сервер около 04:15 UTC, поэтому выбирайте тихий час и публикуйте окно обслуживания. В четверг принудительного вайпа обновляйтесь в плановый простой и убедитесь, что игроки знают о вайпе карты и чертежей.',
    },
    {
      type: 'heading',
      id: 'windows-setup',
      text: '7. Настройка на Windows: SteamCMD, пути, .bat и файрвол',
    },
    {
      type: 'paragraph',
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `258550` в `C:\\Servers\\Rust`. Также можно установить Rust Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Установите Visual C++ Redistributable 2015–2022 x64, если `RustDedicated.exe` завершается с ошибкой об отсутствии `VCRUNTIME140.dll` или `MSVCP140.dll`. Сгенерируйте `start.bat` в [генераторе скрипта запуска Rust](/ru/rust/start-generator/) (вкладка Windows `.bat`) и храните `server.cfg` в `server\\<identity>\\cfg\\`.',
    },
    {
      type: 'code',
      filename: 'install-rust.bat',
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
      text: 'Сравните пути Linux и Windows для файлов сервера, server.cfg и сохранений карты:',
    },
    {
      type: 'table',
      headers: ['Linux', 'Windows'],
      rows: [
        ['Файлы сервера: `/home/rustserver/rust-server/`', 'Файлы сервера: `C:\\Servers\\Rust\\`'],
        [
          'Конфиг: `/home/rustserver/rust-server/server/<identity>/cfg/server.cfg`',
          'Конфиг: `C:\\Servers\\Rust\\server\\<identity>\\cfg\\server.cfg`',
        ],
        [
          'Сохранения и чертежи: `/home/rustserver/rust-server/server/<identity>/`',
          'Сохранения и чертежи: `C:\\Servers\\Rust\\server\\<identity>\\`',
        ],
      ],
    },
    {
      type: 'paragraph',
      text: 'Откройте UDP 28015 и UDP 28017 для игрового трафика и запросов, TCP 28016 для WebRCON (только админский IP) и при необходимости TCP 28082 для мобильного приложения Rust+ в брандмауэре Windows Defender через PowerShell (от имени администратора), а правила для роутера или провайдера соберите в [генераторе правил фаервола](/ru/tools/firewall-port-generator/?game=rust).',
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
      text: '8. Проверка портов, логов и первого подключения',
    },
    {
      type: 'code',
      filename: 'verify-rust.sh',
      lang: 'bash',
      code: verifyCode,
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Убедитесь, что `RustDedicated` запущен от пользователя `rustserver`, а сервис включён в автозагрузку.',
        'Проверьте прослушивание UDP `28015`, UDP `28017`, TCP `28016` и опционального TCP `28082`; доступность игрового порта проверьте с внешнего клиента.',
        'Подключитесь WebRCON-инструментом с `+rcon.web 1` и выполните безопасную команду вроде `server.info`.',
        'Зайдите клиентом Rust через поиск по hostname или прямое подключение и проверьте сохранение командой `server.save` через RCON.',
        'Убедитесь, что `server/<identity>/cfg/server.cfg` существует и `server.readcfg` не выдаёт ошибок.',
        'Настройте скрипт бэкапа `server/<identity>/` до первого вайпа или обновления.',
      ],
    },
  ],
};

export default content;
