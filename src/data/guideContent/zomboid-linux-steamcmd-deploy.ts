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
  '    "-Xms4G",',
  '    "-Xmx6G",',
  '    "-XX:+UseG1GC",',
  '    "-XX:MaxGCPauseMillis=200"',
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
  'cd /d C:\\Servers\\Zomboid',
  'call StartServer64.bat -servername servertest',
  'pause',
].join('\n');

const windowsFirewallCode = [
  'New-NetFirewallRule -DisplayName "Project Zomboid UDP 16261-16262" -Direction Inbound -Protocol UDP -LocalPort 16261-16262 -Action Allow',
].join('\n');

const content: GuideContent = {
  en: [
    {
      type: 'paragraph',
      text: 'A Project Zomboid dedicated server on Linux is lightweight to install but easy to undersize: the world simulation, zombie population and Workshop mods all compete for Java heap. This guide walks through the RAM formula, installing Steam app `380870` with SteamCMD, editing the heap in `ProjectZomboid64.json`, opening UDP 16261–16262, creating the first admin password and keeping the server running under systemd.',
    },
    {
      type: 'heading',
      id: 'ram-sizing',
      text: '1. RAM allocation formula',
    },
    {
      type: 'paragraph',
      text: 'Plan memory around the player count and mod list using a simple baseline: **2 GB base + roughly 500 MB per player + mod overhead**. The base covers the OS, JVM overhead and an empty world; each connected player adds loaded cells, zombie simulation and network state; large map mods, vehicles and thousands of items add another 0.5–2 GB depending on the modpack. Add 1–1.5 GB on top for the Linux host itself, then set the JVM `-Xmx` below the total VPS RAM so the OOM killer never touches the server.',
    },
    {
      type: 'list',
      items: [
        '4 players, light mods: 2 GB + 2 GB + ~0.5 GB = ~4.5 GB budget → 6 GB VPS, `-Xmx4G`–`5G`.',
        '10 players, moderate mods: 2 GB + 5 GB + ~1 GB = ~8 GB budget → 10 GB VPS, `-Xmx6G`–`7G`.',
        '16 players, heavy map/vehicle mods: 2 GB + 8 GB + ~2 GB = ~12 GB budget → 14–16 GB VPS, `-Xmx10G`–`12G`.',
        'CPU: 2–4 fast vCPU is plenty for small groups; zombie count, map streaming and mods benefit from a fast single core more than many slow cores.',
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
      text: 'If you intentionally opt into a beta branch for Build 42 testing, add the branch flag to the SteamCMD command shown on SteamDB (for example `-beta <branch>`), and keep the built-in stable and beta server installs in separate directories so a branch change never overwrites a production save. Check SteamDB before choosing a branch name.',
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
      text: 'On Linux the launcher script reads `ProjectZomboid64.json` from the server directory. Its `vmArgs` array contains `-Xms` and `-Xmx` heap flags plus JVM options. Back up the file, replace only the heap values with your calculated sizes and keep the other VM arguments intact. Set `-Xms` equal to or lower than `-Xmx`; for a stable server many admins use the same value for both.',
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
      type: 'paragraph',
      text: 'For a clean shutdown that saves the world, prefer sending `quit` through the server console or RCON before `systemctl stop zomboid`; systemd’s `TimeoutStopSec=120` gives a slow save time to finish if a stop signal is used directly.',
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
      text: 'On Windows, unpack SteamCMD into `C:\\steamcmd` and install app `380870` into `C:\\Servers\\Zomboid`. You can also install Project Zomboid Dedicated Server from the Steam Library > Tools tab and use its `steamapps\\common` folder instead. If the server fails to start with a missing `VCRUNTIME140.dll` or `MSVCP140.dll`, install the Visual C++ Redistributable 2015–2022 x64. Create `servertest.ini` and `SandboxVars.lua` with the [Project Zomboid Config Generator](/en/project-zomboid/server-ini/), then launch the server from `StartServer64.bat`.',
    },
    {
      type: 'code',
      filename: 'install-zomboid.bat',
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
      id: 'checklist',
      text: '9. Deployment checklist',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Estimate memory with 2 GB base + ~500 MB per player + mod overhead, then set `-Xmx` in `ProjectZomboid64.json` below the VPS RAM.',
        'Install app `380870` into `/home/pzserver/pz-server` with SteamCMD and run it as the `pzserver` user.',
        'Start once in the foreground, create the admin password and stop with `quit`.',
        'Open UDP 16261–16262 in ufw and the provider firewall.',
        'Create and enable the `zomboid.service` systemd unit for boot start and crash recovery.',
        'Join with the game client as `admin`, verify the world loads and back up the save and config files.',
      ],
    },
  ],
  ru: [
    {
      type: 'paragraph',
      text: 'Выделенный сервер Project Zomboid на Linux прост в установке, но его легко недооценить по памяти: симуляция мира, популяция зомби и моды Workshop делят между собой heap Java. В этом руководстве разберём формулу RAM, установку Steam-приложения `380870` через SteamCMD, правку heap в `ProjectZomboid64.json`, открытие UDP 16261–16262, создание первого пароля администратора и запуск сервера через systemd.',
    },
    {
      type: 'heading',
      id: 'ram-sizing',
      text: '1. Формула расчёта RAM',
    },
    {
      type: 'paragraph',
      text: 'Планируйте память по числу игроков и списку модов по простой базе: **2 ГБ база + примерно 500 МБ на игрока + запас под моды**. База покрывает ОС, накладные расходы JVM и пустой мир; каждый подключённый игрок добавляет загруженные ячейки, симуляцию зомби и сеть; большие карты, машины и тысячи предметов добавляют ещё 0,5–2 ГБ в зависимости от модпака. Сверху добавьте 1–1,5 ГБ для самой Linux-системы, а `-Xmx` ставьте ниже общего объёма RAM VPS, чтобы OOM-killer не трогал сервер.',
    },
    {
      type: 'list',
      items: [
        '4 игрока, лёгкие моды: 2 ГБ + 2 ГБ + ~0,5 ГБ = ~4,5 ГБ бюджета → VPS 6 ГБ, `-Xmx4G`–`5G`.',
        '10 игроков, средние моды: 2 ГБ + 5 ГБ + ~1 ГБ = ~8 ГБ бюджета → VPS 10 ГБ, `-Xmx6G`–`7G`.',
        '16 игроков, тяжёлые карты и машины: 2 ГБ + 8 ГБ + ~2 ГБ = ~12 ГБ бюджета → VPS 14–16 ГБ, `-Xmx10G`–`12G`.',
        'CPU: 2–4 быстрых vCPU хватает небольшим группам; число зомби, потоковая загрузка карты и моды больше зависят от быстрого ядра, чем от множества медленных ядер.',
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
      text: 'Если вы намеренно переходите на beta-ветку для теста Build 42, добавьте флаг ветки в команду SteamCMD из SteamDB (например `-beta <branch>`) и держите стабильную и beta-установки в разных каталогах, чтобы смена ветки не перезаписала рабочие сохранения. Перед выбором имени ветки проверьте SteamDB.',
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
      text: 'На Linux скрипт запуска читает `ProjectZomboid64.json` из папки сервера. В массиве `vmArgs` лежат флаги heap `-Xms` и `-Xmx` и опции JVM. Сделайте копию файла, замените только значения heap на рассчитанные и не трогайте остальные аргументы VM. Ставьте `-Xms` равным `-Xmx` или меньше; для стабильного сервера многие админы используют одинаковые значения.',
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
      type: 'paragraph',
      text: 'Для корректной остановки с сохранением мира лучше отправить `quit` через консоль сервера или RCON до `systemctl stop zomboid`; `TimeoutStopSec=120` в systemd даёт медленному сохранению время завершиться, если остановка идёт по сигналу.',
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
      text: 'В Windows распакуйте SteamCMD в `C:\\steamcmd` и установите app `380870` в `C:\\Servers\\Zomboid`. Также можно установить Project Zomboid Dedicated Server из вкладки «Инструменты» (Tools) библиотеки Steam и использовать её папку `steamapps\\common`. Если сервер не стартует из-за отсутствия `VCRUNTIME140.dll` или `MSVCP140.dll`, установите Visual C++ Redistributable 2015–2022 x64. Создайте `servertest.ini` и `SandboxVars.lua` в [генераторе конфига Project Zomboid](/ru/project-zomboid/server-ini/), затем запускайте сервер через `StartServer64.bat`.',
    },
    {
      type: 'code',
      filename: 'install-zomboid.bat',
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
      id: 'checklist',
      text: '9. Чек-лист развёртывания',
    },
    {
      type: 'list',
      ordered: true,
      items: [
        'Оцените память по формуле 2 ГБ база + ~500 МБ на игрока + запас под моды и выставьте `-Xmx` в `ProjectZomboid64.json` ниже объёма RAM VPS.',
        'Установите приложение `380870` в `/home/pzserver/pz-server` через SteamCMD и запускайте от пользователя `pzserver`.',
        'Запустите один раз в переднем плане, создайте пароль админа и остановите через `quit`.',
        'Откройте UDP 16261–16262 в ufw и файрволе провайдера.',
        'Создайте и включите systemd-юнит `zomboid.service` для автозапуска и восстановления после падений.',
        'Подключитесь игровым клиентом как `admin`, проверьте загрузку мира и сделайте бэкап сохранения и конфигов.',
      ],
    },
  ],
};

export default content;
