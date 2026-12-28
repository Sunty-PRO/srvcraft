import type { GameSlug } from './games';

export type GuideStage = 1 | 2 | 3;
export type GuideStatus = 'published' | 'soon';
export type GuideLang = 'en' | 'ru';

export interface LocalizedText {
  en: string;
  ru: string;
}

export interface GuideOfficialLink {
  label: string;
  url: string;
  note?: LocalizedText;
}

export interface GuideMeta {
  slug: string;
  gameSlug: GameSlug;
  stage: GuideStage;
  isQuickstart?: boolean;
  status: GuideStatus;
  readTimeMin: number;
  updatedAt: '2026-12-25' | '2026-12-28' | '2026-12-29';
  title: LocalizedText;
  summary: LocalizedText;
  tag: LocalizedText;
  keywords: string[];
  relatedTools: string[];
  officialLinks: GuideOfficialLink[];
}

export interface GuideDownloadItem {
  href: string;
  label: string;
  filename?: string;
  note?: string;
}

export interface GuideTab {
  id: string;
  label: string;
  blocks: GuideBlock[];
}

export type GuideBlock =
  | { type: 'heading'; id: string; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'code'; filename?: string; lang: string; code: string }
  | { type: 'callout'; variant: 'tip' | 'warning'; title?: string; text: string }
  | { type: 'toolCard'; toolSlug: string }
  | { type: 'downloads'; items: GuideDownloadItem[] }
  | { type: 'details'; summary: string; blocks: GuideBlock[] }
  | { type: 'tabs'; id: string; label: string; tabs: GuideTab[] };

export interface GuideContent {
  en: GuideBlock[];
  ru: GuideBlock[];
}

export const GUIDE_STAGES: readonly GuideStage[] = [1, 2, 3];

const UPDATED_AT = '2026-12-25' as const;

export const GUIDES: GuideMeta[] = [
  /* ------------------------------------------------------------------ */
  /* Minecraft                                                           */
  /* ------------------------------------------------------------------ */
  {
    slug: 'minecraft-linux-docker-deploy',
    gameSlug: 'minecraft',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Deploying a Minecraft Paper Server on Linux & Windows (Java 25, systemd, Docker & .bat)',
      ru: 'Запуск сервера Minecraft Paper на Linux и Windows (Java 25, systemd, Docker и .bat)',
    },
    summary: {
      en: 'Deploy Minecraft Paper 26.1+ on Linux or Windows with Java 25, systemd, Docker or .bat, TCP 25565, offline backups and legacy Java 21.',
      ru: 'Запустите Minecraft Paper 26.1+ на Linux или Windows с Java 25, systemd, Docker или .bat, портом TCP 25565, офлайн-бэкапами и legacy Java 21.',
    },
    tag: { en: 'Launch', ru: 'Запуск' },
    keywords: [
      'minecraft',
      'linux',
      'docker',
      'systemd',
      'java 25',
      'java 21',
      'paper 26.1',
      'temurin',
      'paper',
      'itzg',
      'docker compose',
      'ufw',
      '25565',
      'non-root',
      'backups',
      'запуск',
      'установка',
      'сервер',
      'linux',
      'докер',
      'порт',
      'память',
    ],
    relatedTools: ['ram-calculator', 'start-script', 'server-status'],
    officialLinks: [
      {
        label: 'Eclipse Temurin (Adoptium)',
        url: 'https://adoptium.net/',
        note: {
          en: 'Official Java 25 downloads and Ubuntu/Debian repository instructions (use Java 21 only for legacy Paper 1.20–1.21.11).',
          ru: 'Официальные сборки Java 25 и инструкция по репозиторию для Ubuntu/Debian (Java 21 нужна только для legacy Paper 1.20–1.21.11).',
        },
      },
      {
        label: 'itzg/docker-minecraft-server',
        url: 'https://github.com/itzg/docker-minecraft-server',
        note: {
          en: 'Docker image with EULA handling, automatic Paper downloads and environment variables.',
          ru: 'Docker-образ с обработкой EULA, автоматической загрузкой Paper и переменными окружения.',
        },
      },
      {
        label: 'PaperMC',
        url: 'https://papermc.io/',
        note: {
          en: 'Download the latest Paper JAR and read the official server docs.',
          ru: 'Скачайте свежий JAR Paper и изучите официальную документацию сервера.',
        },
      },
    ],
  },
  {
    slug: 'paper-1-21-optimization',
    gameSlug: 'minecraft',
    stage: 2,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Paper 26.1+ & 1.20–1.21.11 Server Optimization Without Breaking Farms',
      ru: 'Оптимизация сервера Minecraft Paper 26.1+ и 1.20–1.21.11 без порезки ферм',
    },
    summary: {
      en: 'Optimize Paper 26.1+ on Java 25 and legacy 1.20–1.21.11 on Java 21: view-distance vs simulation-distance, paper-world-defaults.yml, Aikar flags and spark.',
      ru: 'Оптимизируйте Paper 26.1+ на Java 25 и legacy 1.20–1.21.11 на Java 21: view-distance, simulation-distance, paper-world-defaults.yml, флаги Aikar и spark.',
    },
    tag: { en: 'Performance', ru: 'Производительность' },
    keywords: [
      'minecraft',
      'paper',
      'paper 26.1',
      '1.21',
      'optimization',
      'tps',
      'mspt',
      'view-distance',
      'simulation-distance',
      'paper-world-defaults',
      'aikar',
      'aikar flags',
      'spark',
      'redstone',
      'farms',
      'java 25',
      'java 21',
      'оптимизация',
      'производительность',
      'лаги',
      'фермы',
      'флаги',
      'память',
    ],
    relatedTools: ['paper-optimizer', 'ram-calculator', 'start-script', 'server-properties'],
    officialLinks: [
      {
        label: 'Paper Downloads',
        url: 'https://papermc.io/downloads/paper',
        note: {
          en: 'Latest Paper 26.1+ builds and changelogs (legacy 1.20–1.21.11 builds are also available).',
          ru: 'Свежие сборки Paper 26.1+ и список изменений (также доступны legacy-сборки 1.20–1.21.11).',
        },
      },
      {
        label: 'Paper World Configuration',
        url: 'https://docs.papermc.io/paper/reference/world-configuration',
        note: {
          en: 'Reference for config/paper-world-defaults.yml keys and defaults.',
          ru: 'Справочник по ключам и значениям по умолчанию config/paper-world-defaults.yml.',
        },
      },
      {
        label: 'Aikar’s Flags',
        url: 'https://docs.papermc.io/paper/aikars-flags/',
        note: {
          en: 'Official PaperMC G1GC flag profile, including -XX:+UseCompactObjectHeaders for Java 25.',
          ru: 'Официальный профиль G1GC-флагов PaperMC, включая -XX:+UseCompactObjectHeaders для Java 25.',
        },
      },
      {
        label: 'Eclipse Temurin (Adoptium)',
        url: 'https://adoptium.net/',
        note: {
          en: 'Install Java 25 for Paper 26.1+ or Java 21 LTS for legacy Paper 1.20–1.21.11.',
          ru: 'Установите Java 25 для Paper 26.1+ или Java 21 LTS для legacy Paper 1.20–1.21.11.',
        },
      },
      {
        label: 'spark Profiler',
        url: 'https://spark.lucko.me/',
        note: {
          en: 'Profile tick time, lag spikes and GC pauses in production.',
          ru: 'Профилируйте время тиков, лаги и паузы GC на живом сервере.',
        },
      },
    ],
  },
  {
    slug: 'minecraft-motd-whitelist-announcements',
    gameSlug: 'minecraft',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Customizing Your Minecraft Server: MOTD, HEX Gradients, Whitelist & /tellraw',
      ru: 'Доработка сервера Minecraft: MOTD, HEX-градиенты, Whitelist и объявления /tellraw',
    },
    summary: {
      en: 'Avoid online-mode UUID traps, apply whitelist.json and ops.json safely, build two-line MOTDs with section-sign codes or MiniMessage, add HEX gradients and send clickable Discord announcements with /tellraw and /title.',
      ru: 'Избегите ловушек UUID в online-mode, безопасно применяйте whitelist.json и ops.json, соберите двухстрочный MOTD на § или MiniMessage, добавьте HEX-градиенты и кликабельные объявления Discord через /tellraw и /title.',
    },
    tag: { en: 'Customize', ru: 'Кастомизация' },
    keywords: [
      'minecraft',
      'motd',
      'hex',
      'gradient',
      'minimessage',
      'whitelist',
      'ops',
      'uuid',
      'online-mode',
      'tellraw',
      'title',
      'luckperms',
      'tab',
      'essentialsx',
      'кастомизация',
      'градиент',
      'вайтлист',
      'объявления',
    ],
    relatedTools: ['motd-generator', 'color-codes', 'whitelist-generator', 'tellraw-generator'],
    officialLinks: [
      {
        label: 'Adventure — MiniMessage Format',
        url: 'https://docs.advntr.dev/minimessage/format.html',
        note: {
          en: 'Reference for gradient, color and style tags used by modern Paper plugins.',
          ru: 'Справочник по тегам градиентов, цветов и стилей для современных плагинов Paper.',
        },
      },
      {
        label: 'LuckPerms',
        url: 'https://luckperms.net/',
        note: {
          en: 'Permissions, prefixes and suffixes with legacy and HEX color support.',
          ru: 'Права, префиксы и суффиксы с поддержкой legacy- и HEX-цветов.',
        },
      },
      {
        label: 'Modrinth — Plugins',
        url: 'https://modrinth.com/plugins',
        note: {
          en: 'Find maintained Paper and proxy plugins for MOTD, chat and announcements.',
          ru: 'Найдите поддерживаемые плагины Paper и прокси для MOTD, чата и объявлений.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Valheim                                                             */
  /* ------------------------------------------------------------------ */
  {
    slug: 'valheim-linux-docker-modifiers',
    gameSlug: 'valheim',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Valheim Dedicated Server Setup on Linux & Windows (SteamCMD, Docker & .bat)',
      ru: 'Запуск сервера Valheim на Linux и Windows (SteamCMD, Docker, .bat и модификаторы)',
    },
    summary: {
      en: 'Set up a Valheim dedicated server on Linux and Windows with SteamCMD or Docker, open UDP 2456–2457, use a .bat launcher and configure world modifiers.',
      ru: 'Разверните сервер Valheim на Linux и Windows через SteamCMD или Docker, откройте UDP 2456–2457, настройте .bat и модификаторы мира.',
    },
    tag: { en: 'Setup', ru: 'Запуск' },
    keywords: [
      'valheim',
      'dedicated',
      'linux',
      'docker',
      'docker compose',
      'steamcmd',
      'world modifiers',
      'modifiers',
      'portals',
      'resources',
      'crossplay',
      'ufw',
      '2456',
      '2457',
      'password',
      'запуск',
      'сервер',
      'модификаторы',
      'порталы',
      'кроссплей',
      'файрвол',
    ],
    relatedTools: ['start-generator', 'docker-compose', 'world-modifiers', 'ram-calculator'],
    officialLinks: [
      {
        label: 'community-valheim-tools/valheim-server',
        url: 'https://github.com/community-valheim-tools/valheim-server-docker',
        note: {
          en: 'Docker image (ghcr.io/community-valheim-tools/valheim-server) with SteamCMD updates, scheduled backups and BepInEx mod support.',
          ru: 'Docker-образ (ghcr.io/community-valheim-tools/valheim-server) с обновлениями через SteamCMD, бэкапами по расписанию и поддержкой модов BepInEx.',
        },
      },
      {
        label: 'SteamDB — Valheim Dedicated Server',
        url: 'https://steamdb.info/app/896660/',
        note: {
          en: 'Steam App ID 896660, build history and update tracking.',
          ru: 'Steam App ID 896660, история сборок и обновлений.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Official SteamCMD installation and command reference.',
          ru: 'Официальная инструкция по установке и командам SteamCMD.',
        },
      },
    ],
  },
  {
    slug: 'valheim-backups-admin-crossplay',
    gameSlug: 'valheim',
    stage: 2,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Valheim Server Administration: Admin Lists, Automated Backups & Crossplay',
      ru: 'Настройка сервера Valheim: права админа, автобэкапы и кроссплей PlayFab',
    },
    summary: {
      en: 'Manage Valheim admin lists, tune -saveinterval and -backups, restore .db/.fwl saves safely and fix crossplay join codes.',
      ru: 'Управляйте списками админов Valheim, настройте -saveinterval и -backups, восстанавливайте .db/.fwl и чините коды кроссплея.',
    },
    tag: { en: 'Administration', ru: 'Администрирование' },
    keywords: [
      'valheim',
      'adminlist',
      'bannedlist',
      'permittedlist',
      'steamid64',
      'playfab',
      'crossplay',
      'backups',
      'saveinterval',
      'restore',
      'админ',
      'кроссплей',
      'бэкапы',
      'восстановление',
      'whitelist',
    ],
    relatedTools: ['start-generator', 'docker-compose'],
    officialLinks: [
      {
        label: 'community-valheim-tools/valheim-server',
        url: 'https://github.com/community-valheim-tools/valheim-server-docker',
        note: {
          en: 'Docker image (ghcr.io/community-valheim-tools/valheim-server) with scheduled backups, update checks and crossplay configuration.',
          ru: 'Docker-образ (ghcr.io/community-valheim-tools/valheim-server) с бэкапами по расписанию, проверкой обновлений и настройкой кроссплея.',
        },
      },
      {
        label: 'Valheim Wiki — Dedicated Servers',
        url: 'https://valheim.fandom.com/wiki/Dedicated_servers',
        note: {
          en: 'Community reference for server arguments, save files and player lists.',
          ru: 'Справочник сообщества по аргументам сервера, файлам сохранений и спискам игроков.',
        },
      },
    ],
  },
  {
    slug: 'valheim-bepinex-valheim-plus-modding',
    gameSlug: 'valheim',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Modding a Valheim Server: BepInEx, Thunderstore & Syncing Configs',
      ru: 'Моды на сервер Valheim: установка BepInEx, Thunderstore и синхронизация конфигов',
    },
    summary: {
      en: 'Install BepInExPack_Valheim on Linux or Docker, split server and client mods, sync configs with ServerSync and update safely.',
      ru: 'Установите BepInExPack_Valheim на Linux или в Docker, разделите серверные и клиентские моды и обновляйтесь после патчей.',
    },
    tag: { en: 'Mods', ru: 'Моды' },
    keywords: [
      'valheim',
      'mods',
      'bepinex',
      'thunderstore',
      'serversync',
      'bepinexpack',
      'config',
      'update',
      'моды',
      'конфиги',
      'синхронизация',
      'обновление',
    ],
    relatedTools: ['start-generator'],
    officialLinks: [
      {
        label: 'Thunderstore — Valheim',
        url: 'https://thunderstore.io/c/valheim/',
        note: {
          en: 'Valheim mod catalogue with dependencies, changelogs and manual downloads.',
          ru: 'Каталог модов Valheim с зависимостями, изменениями и ручной загрузкой.',
        },
      },
      {
        label: 'BepInEx',
        url: 'https://github.com/BepInEx/BepInEx',
        note: {
          en: 'Unity plugin framework used by BepInExPack_Valheim.',
          ru: 'Фреймворк плагинов Unity, используемый в BepInExPack_Valheim.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Project Zomboid                                                     */
  /* ------------------------------------------------------------------ */
  {
    slug: 'zomboid-linux-steamcmd-deploy',
    gameSlug: 'project-zomboid',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Installing a Project Zomboid Dedicated Server on Linux & Windows (SteamCMD & .bat)',
      ru: 'Установка выделенного сервера Project Zomboid на Linux и Windows через SteamCMD',
    },
    summary: {
      en: 'Install a Project Zomboid Build 42 server on Linux and Windows (Build 41 is legacy -beta legacy41): size RAM, run SteamCMD, set -Xmx and open UDP 16261–16262.',
      ru: 'Установите сервер Project Zomboid Build 42 на Linux и Windows (Build 41 — legacy -beta legacy41): расчёт RAM, SteamCMD, -Xmx и порты UDP 16261–16262.',
    },
    tag: { en: 'Launch', ru: 'Запуск' },
    keywords: [
      'zomboid',
      'project zomboid',
      'linux',
      'steamcmd',
      '380870',
      'systemd',
      '16261',
      '16262',
      'xmx',
      'admin password',
      'запуск',
      'установка',
      'сервер',
      'память',
    ],
    relatedTools: ['ram-calculator', 'server-ini'],
    officialLinks: [
      {
        label: 'PZ Wiki — Dedicated Server',
        url: 'https://pzwiki.net/wiki/Dedicated_server',
        note: {
          en: 'Official community guide for Build 42 dedicated servers; Build 41 stays on the -beta legacy41 branch.',
          ru: 'Официальное руководство по выделенному серверу Build 42; Build 41 остаётся в ветке -beta legacy41.',
        },
      },
      {
        label: 'SteamDB — Project Zomboid',
        url: 'https://steamdb.info/app/380870/',
        note: {
          en: 'App 380870 page with branches, build history and file updates.',
          ru: 'Страница приложения 380870 с ветками, историей сборок и обновлениями файлов.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Official SteamCMD installation and command reference.',
          ru: 'Официальная инструкция по установке и командам SteamCMD.',
        },
      },
    ],
  },
  {
    slug: 'zomboid-servertest-ini-workshop-mods',
    gameSlug: 'project-zomboid',
    stage: 2,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Project Zomboid servertest.ini & Steam Workshop Mods Setup',
      ru: 'Настройка servertest.ini и модов Steam Workshop в Project Zomboid',
    },
    summary: {
      en: 'Configure Project Zomboid Build 42 servertest.ini on Linux or Windows: UDP 16261–16262, WorkshopItems vs Mods, Map order, safehouses and whitelist rules.',
      ru: 'Настройте servertest.ini для Project Zomboid Build 42 на Linux или Windows: UDP 16261–16262, WorkshopItems и Mods, порядок Map, убежища и вайтлист.',
    },
    tag: { en: 'Mods & Config', ru: 'Моды и конфиг' },
    keywords: [
      'zomboid',
      'project zomboid',
      'servertest.ini',
      'workshop',
      'steam workshop',
      'mods',
      'mod ids',
      'workshopitems',
      'map',
      'muldraugh',
      'pvp',
      'safehouse',
      'build 41',
      'build 42',
      'моды',
      'мастерская',
      'конфиг',
      'сервер',
      'убежища',
      'карта',
      'порядок загрузки',
    ],
    relatedTools: ['ram-calculator', 'server-ini'],
    officialLinks: [
      {
        label: 'PZ Wiki — Dedicated Server',
        url: 'https://pzwiki.net/wiki/Dedicated_server',
        note: {
          en: 'Official community reference for server setup, INI options and admin commands.',
          ru: 'Справочник сообщества по настройке сервера, параметрам INI и админ-командам.',
        },
      },
      {
        label: 'SteamDB — Project Zomboid',
        url: 'https://steamdb.info/app/380870/',
        note: {
          en: 'Client app page; the dedicated server files ship with the same game install.',
          ru: 'Страница клиента; файлы выделенного сервера поставляются в той же установке игры.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Install and update the dedicated server with SteamCMD.',
          ru: 'Установка и обновление выделенного сервера через SteamCMD.',
        },
      },
    ],
  },
  {
    slug: 'zomboid-sandboxvars-admin-rcon',
    gameSlug: 'project-zomboid',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Project Zomboid Server Customization: SandboxVars.lua, Admin Commands & RCON',
      ru: 'Доработка сервера Project Zomboid: SandboxVars.lua, админ-команды и RCON',
    },
    summary: {
      en: 'Tune Project Zomboid Build 42 SandboxVars.lua for zombies, loot multipliers and day length, then use admin commands, RCON and safe mod-update restarts.',
      ru: 'Настройте SandboxVars.lua для Project Zomboid Build 42: зомби, лут и длина дня, плюс админ-команды, RCON и перезапуски после обновления модов.',
    },
    tag: { en: 'Administration', ru: 'Администрирование' },
    keywords: [
      'zomboid',
      'project zomboid',
      'sandboxvars',
      'sandboxvars.lua',
      'admin commands',
      'rcon',
      'setaccesslevel',
      'checkmodsneedupdate',
      'transmission',
      'loot',
      'population',
      'админ-команды',
      'настройка',
      'моды',
      'обновления',
    ],
    relatedTools: ['server-ini', 'sandbox-vars'],
    officialLinks: [
      {
        label: 'PZ Wiki — Server Settings',
        url: 'https://pzwiki.net/wiki/Server_settings',
        note: {
          en: 'Full servertest.ini and SandboxVars.lua option reference.',
          ru: 'Полный справочник параметров servertest.ini и SandboxVars.lua.',
        },
      },
      {
        label: 'PZ Wiki — Admin Commands',
        url: 'https://pzwiki.net/wiki/Admin_commands',
        note: {
          en: 'In-game, console and RCON commands with arguments and access levels.',
          ru: 'Команды в игре, консоли и RCON с аргументами и уровнями доступа.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Palworld                                                            */
  /* ------------------------------------------------------------------ */
  {
    slug: 'palworld-linux-steamcmd-docker-deploy',
    gameSlug: 'palworld',
    stage: 1,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-28',
    title: {
      en: 'Deploying a Palworld Dedicated Server on Linux & Windows (SteamCMD, Docker & .bat)',
      ru: 'Запуск выделенного сервера Palworld на Linux и Windows через SteamCMD и Docker',
    },
    summary: {
      en: 'Deploy a Palworld 1.1 server on Linux or Windows with SteamCMD, systemd, Docker or .bat, mods via PalModSettings.ini, backups and ports 8211/27015.',
      ru: 'Запустите сервер Palworld 1.1 на Linux или Windows через SteamCMD, systemd, Docker или .bat, моды PalModSettings.ini, бэкапы и порты 8211/27015.',
    },
    tag: { en: 'Launch', ru: 'Запуск' },
    keywords: [
      'palworld',
      'linux',
      'steamcmd',
      '2394010',
      'steamclient.so',
      'docker',
      'docker compose',
      'thijsvanloef',
      'palworld-server-docker',
      'ghcr.io/pocketpairjp/palserver',
      'palserver',
      'ufw',
      '8211',
      '27015',
      'backups',
      'ram',
      'mods',
      'palmodsettings.ini',
      'launch',
      'запуск',
      'установка',
      'сервер',
      'docker',
      'порты',
      'бэкапы',
      'память',
      'моды',
    ],
    relatedTools: ['server-settings', 'docker-compose', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Palworld — Deploy Dedicated Server',
        url: 'https://docs.palworldgame.com/getting-started/deploy-dedicated-server/',
        note: {
          en: 'Official Linux and Windows dedicated server deployment and startup instructions.',
          ru: 'Официальная инструкция по развёртыванию и запуску выделенного сервера на Linux и Windows.',
        },
      },
      {
        label: 'thijsvanloef/palworld-server-docker',
        url: 'https://github.com/thijsvanloef/palworld-server-docker',
        note: {
          en: 'Docker image with SteamCMD updates, environment configuration and backup helpers.',
          ru: 'Docker-образ с обновлениями через SteamCMD, настройкой через переменные окружения и помощниками для бэкапов.',
        },
      },
      {
        label: 'pocketpairjp/palworld-dedicated-server-docker',
        url: 'https://github.com/pocketpairjp/palworld-dedicated-server-docker',
        note: {
          en: 'Official Palworld Docker image ghcr.io/pocketpairjp/palserver with sample Compose file.',
          ru: 'Официальный Docker-образ Palworld ghcr.io/pocketpairjp/palserver с примером Compose.',
        },
      },
      {
        label: 'Palworld — Installing Mods on a Server',
        url: 'https://docs.palworldgame.com/settings-and-operation/mod/',
        note: {
          en: 'Official PalModSettings.ini and Workshop server mod setup.',
          ru: 'Официальная настройка серверных модов через PalModSettings.ini и Workshop.',
        },
      },
      {
        label: 'SteamDB — Palworld Dedicated Server',
        url: 'https://steamdb.info/app/2394010/',
        note: {
          en: 'Dedicated server App ID 2394010, branches and update history.',
          ru: 'App ID выделенного сервера 2394010, ветки и история обновлений.',
        },
      },
    ],
  },
  {
    slug: 'palworld-settings-ini-performance',
    gameSlug: 'palworld',
    stage: 2,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-28',
    title: {
      en: 'PalWorldSettings.ini Guide: Rates, Base Limits & RAM Stability',
      ru: 'Настройка PalWorldSettings.ini: рейты, лимиты баз и стабильность RAM',
    },
    summary: {
      en: 'Edit PalWorldSettings.ini 1.1 at the right path, keep OptionSettings on one line, set guild bases, building and worker limits and stabilize RAM.',
      ru: 'Настройте PalWorldSettings.ini 1.1 по нужному пути, держите OptionSettings в одной строке, задайте лимиты баз, построек и рабочих и стабилизируйте RAM.',
    },
    tag: { en: 'Performance', ru: 'Производительность' },
    keywords: [
      'palworld',
      'palworldsettings.ini',
      'dedicated server',
      'settings',
      'rates',
      'basecampmaxnum',
      'basecampmaxnuminguild',
      'basecampworkermaxnum',
      'maxbuildinglimitnum',
      'publicport',
      'restapi',
      'ram',
      'memory leak',
      'restart',
      'rcon',
      'ports',
      '8211',
      '27015',
      'настройка',
      'рейты',
      'лимиты',
      'базы',
      'постройки',
      'память',
      'перезапуск',
    ],
    relatedTools: ['server-settings', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Palworld — Configuration Parameters',
        url: 'https://docs.palworldgame.com/settings-and-operation/configuration/',
        note: {
          en: 'Official 1.1 PalWorldSettings.ini key reference and defaults notes.',
          ru: 'Официальная справка по ключам PalWorldSettings.ini 1.1.',
        },
      },
      {
        label: 'Palworld — Requirements',
        url: 'https://docs.palworldgame.com/getting-started/requirements/',
        note: {
          en: 'Official RAM, CPU, storage and port requirements.',
          ru: 'Официальные требования к RAM, CPU, диску и портам.',
        },
      },
      {
        label: 'Palworld — Deploy Dedicated Server',
        url: 'https://docs.palworldgame.com/getting-started/deploy-dedicated-server/',
        note: {
          en: 'Official dedicated server deployment and configuration docs.',
          ru: 'Официальная документация по развёртыванию и настройке выделенного сервера.',
        },
      },
      {
        label: 'SteamDB — Palworld Dedicated Server',
        url: 'https://steamdb.info/app/2394010/',
        note: {
          en: 'Dedicated server App ID 2394010, branches and update history.',
          ru: 'App ID выделенного сервера 2394010, ветки и история обновлений.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Install and update the server with SteamCMD.',
          ru: 'Установка и обновление сервера через SteamCMD.',
        },
      },
    ],
  },
  {
    slug: 'palworld-rcon-rest-api-admin',
    gameSlug: 'palworld',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-28',
    title: {
      en: 'Palworld Server Administration: REST API (RCON Deprecated) & Auto-Restarts',
      ru: 'Администрирование сервера Palworld: REST API (RCON устарел) и авторестарты',
    },
    summary: {
      en: 'Use the Palworld 1.1 REST API (announce, settings, stop, game-data) behind a firewall, avoid deprecated RCON and automate safe restarts.',
      ru: 'Используйте REST API Palworld 1.1 (announce, settings, stop, game-data) за файрволом, избегайте устаревшего RCON и настройте безопасные авторестарты.',
    },
    tag: { en: 'Administration', ru: 'Администрирование' },
    keywords: [
      'palworld',
      'rcon',
      'rcon deprecated',
      'rest api',
      'restapi',
      'rconenabled',
      'restapienabled',
      'restapiport',
      'settings',
      'game-data',
      'stop',
      'announce',
      'admin',
      'commands',
      'broadcast',
      'shutdown',
      'showplayers',
      'restart',
      'ram leak',
      'ssh tunnel',
      'администрирование',
      'админ-команды',
      'перезапуск',
      'память',
      'rest api',
      'устарел',
    ],
    relatedTools: ['server-settings', 'docker-compose', 'rcon-rest-builder'],
    officialLinks: [
      {
        label: 'Palworld — Commands',
        url: 'https://docs.palworldgame.com/settings-and-operation/commands/',
        note: {
          en: 'Official admin commands for the server console and legacy RCON.',
          ru: 'Официальные админ-команды для консоли сервера и устаревшего RCON.',
        },
      },
      {
        label: 'Palworld — REST API',
        url: 'https://docs.palworldgame.com/api/rest-api/palwold-rest-api',
        note: {
          en: 'Official REST API authentication, endpoints and request bodies.',
          ru: 'Официальная документация REST API: авторизация, методы и тела запросов.',
        },
      },
      {
        label: 'Palworld — RCON (Deprecated)',
        url: 'https://docs.palworldgame.com/api/rcon/',
        note: {
          en: 'Official notice that RCON is deprecated and scheduled to stop functioning.',
          ru: 'Официальное уведомление, что RCON устарел и будет отключён.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Rust                                                                */
  /* ------------------------------------------------------------------ */
  {
    slug: 'rust-linux-steamcmd-deploy',
    gameSlug: 'rust',
    stage: 1,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-28',
    title: {
      en: 'Deploying a Rust Dedicated Server on Linux & Windows (SteamCMD, systemd & .bat)',
      ru: 'Запуск выделенного сервера Rust на Linux и Windows (SteamCMD, systemd и .bat)',
    },
    summary: {
      en: 'Deploy a Rust server on Linux and Windows with SteamCMD app 258550, systemd or .bat, WebRCON, 12 GB RAM minimum and ports 28015, 28017, 28016, 28082.',
      ru: 'Запустите сервер Rust на Linux и Windows: SteamCMD app 258550, systemd или .bat, WebRCON, минимум 12 ГБ RAM и порты 28015, 28017, 28016, 28082.',
    },
    tag: { en: 'Launch', ru: 'Запуск' },
    keywords: [
      'rust',
      'linux',
      'steamcmd',
      '258550',
      'systemd',
      'worldsize',
      'seed',
      'identity',
      'rcon.web',
      'webrcon',
      '28015',
      '28016',
      '28017',
      'queryport',
      '28082',
      '12 gb',
      '15 gb',
      'auto update',
      'launch',
      'запуск',
      'установка',
      'сервер',
      'память',
      'автообновление',
    ],
    relatedTools: ['server-cfg', 'start-generator'],
    officialLinks: [
      {
        label: 'Facepunch Wiki — Creating a Server',
        url: 'https://wiki.facepunch.com/rust/Creating-a-server',
        note: {
          en: 'Official startup arguments, convars and save file reference.',
          ru: 'Официальные аргументы запуска, конвары и описание файлов сохранений.',
        },
      },
      {
        label: 'SteamDB — Rust Dedicated Server',
        url: 'https://steamdb.info/app/258550/',
        note: {
          en: 'Dedicated server App ID 258550, branches and update history.',
          ru: 'App ID выделенного сервера 258550, ветки и история обновлений.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Official SteamCMD installation and command reference.',
          ru: 'Официальная инструкция по установке и командам SteamCMD.',
        },
      },
    ],
  },
  {
    slug: 'rust-server-cfg-rcon-wipes',
    gameSlug: 'rust',
    stage: 2,
    status: 'published',
    readTimeMin: 13,
    updatedAt: '2026-12-28',
    title: {
      en: 'Rust Dedicated Server Config: server.cfg, WebRCON & Wipe Schedule',
      ru: 'Настройка сервера Rust: server.cfg, WebRCON и расписание вайпов',
    },
    summary: {
      en: 'Manage server/<identity>/cfg/server.cfg, open 28015/udp and 28017/udp, secure WebRCON on TCP 28016, tune decay and plan map vs blueprint wipes.',
      ru: 'Управляйте server/<identity>/cfg/server.cfg, откройте 28015/udp и 28017/udp, защитите WebRCON на TCP 28016, настройте decay и планируйте вайпы карты и чертежей.',
    },
    tag: { en: 'Config', ru: 'Конфиг' },
    keywords: [
      'rust',
      'server.cfg',
      'rcon',
      'webrcon',
      'wipe',
      'blueprint wipe',
      'map wipe',
      'decay',
      'upkeep',
      'oxide',
      'umod',
      '28015',
      '28016',
      '28017',
      'queryport',
      'server.queryport',
      '28082',
      'rustplus',
      'настройка',
      'вайпы',
      'чертежи',
      'конфиг',
      'сервер',
      'расписание',
    ],
    relatedTools: ['server-cfg', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Facepunch Wiki — Creating a Server',
        url: 'https://wiki.facepunch.com/rust/Creating-a-server',
        note: {
          en: 'Official server startup arguments, convars and save file reference.',
          ru: 'Официальные аргументы запуска, конвары и описание файлов сохранений.',
        },
      },
      {
        label: 'SteamDB — Rust Dedicated Server',
        url: 'https://steamdb.info/app/258550/',
        note: {
          en: 'Dedicated server App ID 258550, branches and update history.',
          ru: 'App ID выделенного сервера 258550, ветки и история обновлений.',
        },
      },
      {
        label: 'uMod — Rust',
        url: 'https://umod.org/games/rust',
        note: {
          en: 'Oxide/uMod plugins and documentation for modded Rust servers.',
          ru: 'Плагины Oxide/uMod и документация для модифицированных серверов Rust.',
        },
      },
    ],
  },
  {
    slug: 'rust-oxide-umod-carbon-plugins',
    gameSlug: 'rust',
    stage: 3,
    status: 'published',
    readTimeMin: 13,
    updatedAt: '2026-12-28',
    title: {
      en: 'Modding a Rust Server: Oxide (uMod) vs Carbon, Plugins & Permissions',
      ru: 'Моды и плагины на сервер Rust: Oxide (uMod) vs Carbon и права доступа',
    },
    summary: {
      en: 'Compare Oxide (uMod) and Carbon for Rust, install Oxide.Rust-linux.zip, manage oxide/plugins and permissions, and update plugins safely after forced wipes.',
      ru: 'Сравните Oxide (uMod) и Carbon, установите Oxide.Rust-linux.zip, настройте oxide/plugins и права oxide.grant и безопасно обновляйте плагины после force wipe.',
    },
    tag: { en: 'Mods', ru: 'Моды' },
    keywords: [
      'rust',
      'oxide',
      'umod',
      'carbon',
      'plugins',
      'permissions',
      'oxide.grant',
      'oxide/plugins',
      'oxide/config',
      'oxide/data',
      'forced wipe',
      'mods',
      'моды',
      'плагины',
      'права',
      'обновления',
      'вайп',
    ],
    relatedTools: ['server-cfg', 'ram-calculator'],
    officialLinks: [
      {
        label: 'uMod — Rust',
        url: 'https://umod.org/games/rust',
        note: {
          en: 'Oxide downloads and the official Rust plugin catalogue.',
          ru: 'Загрузки Oxide и официальный каталог плагинов для Rust.',
        },
      },
      {
        label: 'Carbon Community — GitHub',
        url: 'https://github.com/CarbonCommunity/Carbon',
        note: {
          en: 'Carbon releases, documentation and Linux server packages.',
          ru: 'Релизы Carbon, документация и пакеты для Linux-серверов.',
        },
      },
      {
        label: 'Facepunch Wiki — Rust',
        url: 'https://wiki.facepunch.com/rust/',
        note: {
          en: 'Official Rust server documentation, updates and patch notes.',
          ru: 'Официальная документация сервера Rust, обновления и патчноуты.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Enshrouded                                                          */
  /* ------------------------------------------------------------------ */
  {
    slug: 'enshrouded-dedicated-server-setup',
    gameSlug: 'enshrouded',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-28',
    title: {
      en: 'How to Set Up an Enshrouded Dedicated Server on Linux & Windows (SteamCMD & Docker)',
      ru: 'Как запустить выделенный сервер Enshrouded на Linux и Windows (SteamCMD и Docker)',
    },
    summary: {
      en: 'Set up an Enshrouded 1.0 dedicated server: SteamCMD app 2278520, UDP 15637, Docker Compose with Proton/Wine and enshrouded_server.json.',
      ru: 'Запустите выделенный сервер Enshrouded 1.0: SteamCMD app 2278520, UDP 15637, Docker Compose с Proton/Wine и enshrouded_server.json.',
    },
    tag: { en: 'Setup', ru: 'Запуск' },
    keywords: [
      'enshrouded',
      'dedicated server',
      'windows',
      'linux',
      'docker',
      'docker compose',
      'steamcmd',
      '2278520',
      '15637',
      'ufw',
      'query port',
      'server setup',
      'proton',
      'wine',
      'запуск',
      'сервер',
      'установка',
      'windows',
      'linux',
      'докер',
      'steamcmd',
      'порты',
      'файрвол',
    ],
    relatedTools: ['config-generator', 'start-script-generator'],
    officialLinks: [
      {
        label: 'SteamDB — Enshrouded Dedicated Server',
        url: 'https://steamdb.info/app/2278520/',
        note: {
          en: 'Dedicated server App ID 2278520, branches and update history.',
          ru: 'App ID выделенного сервера 2278520, ветки и история обновлений.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Official SteamCMD installation and command reference.',
          ru: 'Официальная инструкция по установке и командам SteamCMD.',
        },
      },
      {
        label: 'Enshrouded — Official Site',
        url: 'https://www.enshrouded.com/',
        note: {
          en: 'Official game site with patch notes and server news.',
          ru: 'Официальный сайт игры с патчноутами и новостями о серверах.',
        },
      },
    ],
  },
  {
    slug: 'enshrouded-server-json-difficulty-settings',
    gameSlug: 'enshrouded',
    stage: 2,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-28',
    title: {
      en: 'Enshrouded enshrouded_server.json & Difficulty Settings Explained',
      ru: 'Настройка enshrouded_server.json и сложности сервера Enshrouded',
    },
    summary: {
      en: 'Edit enshrouded_server.json for Enshrouded 1.0: slots, queryPort 15637, difficulty multipliers, nanosecond day/night durations and userGroups permissions.',
      ru: 'Настройте enshrouded_server.json для Enshrouded 1.0: слоты, queryPort 15637, множители сложности, длительность дня и ночи в наносекундах и права userGroups.',
    },
    tag: { en: 'Config', ru: 'Конфиг' },
    keywords: [
      'enshrouded',
      'enshrouded_server.json',
      'json',
      'config',
      'difficulty',
      'gameSettingsPreset',
      'gameSettings',
      'playerHealthFactor',
      'enemyDamageFactor',
      'resourceDropStackAmountFactor',
      'dayTimeDuration',
      'tombstoneMode',
      'canEditWorld',
      'visitor',
      'fishingDifficulty',
      'userGroups',
      'reservedSlots',
      'permissions',
      'конфиг',
      'настройки',
      'сложность',
      'группы',
      'права',
      'json',
    ],
    relatedTools: ['config-generator', 'start-script-generator'],
    officialLinks: [
      {
        label: 'SteamDB — Enshrouded Dedicated Server',
        url: 'https://steamdb.info/app/2278520/',
        note: {
          en: 'Dedicated server App ID 2278520, branches and update history.',
          ru: 'App ID выделенного сервера 2278520, ветки и история обновлений.',
        },
      },
      {
        label: 'Enshrouded — Official Site',
        url: 'https://www.enshrouded.com/',
        note: {
          en: 'Official game news and updates that may affect server settings.',
          ru: 'Официальные новости и обновления игры, влияющие на настройки сервера.',
        },
      },
    ],
  },
  {
    slug: 'enshrouded-ram-requirements-backup-guide',
    gameSlug: 'enshrouded',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-28',
    title: {
      en: 'Enshrouded Server Hardware, RAM Requirements & Backup Guide',
      ru: 'Железо, требования к RAM и бэкапы сервера Enshrouded',
    },
    summary: {
      en: 'Plan Enshrouded 1.0 server hardware: official 6+ cores, 16 GB RAM, 30 GB SSD and ~2 Mbit/s upload per player, plus safe savegame backups.',
      ru: 'Рассчитайте железо сервера Enshrouded 1.0: официальные 6+ ядер, 16 ГБ RAM, 30 ГБ SSD и ~2 Мбит/с отдачи на игрока, плюс бэкапы savegame.',
    },
    tag: { en: 'Hardware & Backups', ru: 'Железо и бэкапы' },
    keywords: [
      'enshrouded',
      'ram',
      'cpu',
      'hardware',
      'requirements',
      'slots',
      'players',
      'savegame',
      'backup',
      'backups',
      'restore',
      'nvme',
      'disk',
      'озу',
      'память',
      'процессор',
      'требования',
      'слоты',
      'игроки',
      'бэкап',
      'бэкапы',
      'восстановление',
      'железо',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'SteamDB — Enshrouded Dedicated Server',
        url: 'https://steamdb.info/app/2278520/',
        note: {
          en: 'Dedicated server App ID 2278520, build size and update history.',
          ru: 'App ID выделенного сервера 2278520, размер сборки и история обновлений.',
        },
      },
      {
        label: 'Enshrouded — Official Site',
        url: 'https://www.enshrouded.com/',
        note: {
          en: 'Official game site with update notes and roadmap.',
          ru: 'Официальный сайт игры с патчноутами и планом обновлений.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* V Rising                                                            */
  /* ------------------------------------------------------------------ */
  {
    slug: 'v-rising-dedicated-server-setup',
    gameSlug: 'v-rising',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'How to Set Up a V Rising Dedicated Server on Linux & Windows (SteamCMD & Docker)',
      ru: 'Как запустить выделенный сервер V Rising на Linux и Windows (SteamCMD и Docker)',
    },
    summary: {
      en: 'Set up a V Rising 1.1 dedicated server on Windows or Docker: install app 1829350, open UDP 9876–9877, configure persistent Settings and start.',
      ru: 'Запустите сервер V Rising 1.1 на Windows или в Docker: установите app 1829350, откройте UDP 9876–9877, настройте persistent Settings и запуск.',
    },
    tag: { en: 'Setup', ru: 'Запуск' },
    keywords: [
      'v rising',
      'v-rising',
      'dedicated server',
      'windows',
      'docker',
      'docker compose',
      'steamcmd',
      '1829350',
      '9876',
      '9877',
      'ufw',
      'server setup',
      'v rising server',
      'запуск',
      'сервер',
      'установка',
      'windows',
      'докер',
      'steamcmd',
      'порты',
      'файрвол',
    ],
    relatedTools: ['config-generator', 'start-script-generator'],
    officialLinks: [
      {
        label: 'Stunlock Studios — Dedicated Server Instructions',
        url: 'https://github.com/StunlockStudios/vrising-dedicated-server-instructions',
        note: {
          en: 'Official repository with dedicated server setup instructions and launch parameters.',
          ru: 'Официальный репозиторий с инструкциями по настройке выделенного сервера и параметрами запуска.',
        },
      },
      {
        label: 'SteamDB — V Rising Dedicated Server',
        url: 'https://steamdb.info/app/1829350/',
        note: {
          en: 'Dedicated server App ID 1829350, branches and update history.',
          ru: 'App ID выделенного сервера 1829350, ветки и история обновлений.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Official SteamCMD installation and command reference.',
          ru: 'Официальная инструкция по установке и командам SteamCMD.',
        },
      },
    ],
  },
  {
    slug: 'v-rising-server-settings-explained',
    gameSlug: 'v-rising',
    stage: 2,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'V Rising ServerGameSettings.json & ServerHostSettings.json Explained',
      ru: 'Настройка ServerGameSettings.json и ServerHostSettings.json в V Rising',
    },
    summary: {
      en: 'Edit ServerHostSettings.json and ServerGameSettings.json in strict JSON: 1.1 numeric enums, presets, PvP/PvE, raids, clan size and multipliers.',
      ru: 'Редактируйте ServerHostSettings.json и ServerGameSettings.json в строгом JSON: числовые enum 1.1, пресеты, PvP/PvE, рейды, клан и множители.',
    },
    tag: { en: 'Config', ru: 'Конфиг' },
    keywords: [
      'v rising',
      'servergamesettings.json',
      'serverhostsettings.json',
      'json',
      'config',
      'pvp',
      'pve',
      'brutal',
      'castle damage',
      'castle raids',
      'teleport bound items',
      'clan size',
      'multipliers',
      'rcon',
      'конфиг',
      'настройки',
      'сложность',
      'рейды',
      'замок',
      'телепорт',
      'клан',
      'множители',
    ],
    relatedTools: ['config-generator', 'start-script-generator'],
    officialLinks: [
      {
        label: 'Stunlock Studios — Dedicated Server Instructions',
        url: 'https://github.com/StunlockStudios/vrising-dedicated-server-instructions',
        note: {
          en: 'Official reference for server files, launch arguments and default settings.',
          ru: 'Официальный справочник по файлам сервера, аргументам запуска и настройкам по умолчанию.',
        },
      },
      {
        label: 'SteamDB — V Rising Dedicated Server',
        url: 'https://steamdb.info/app/1829350/',
        note: {
          en: 'Dedicated server App ID 1829350, branches and update history.',
          ru: 'App ID выделенного сервера 1829350, ветки и история обновлений.',
        },
      },
    ],
  },
  {
    slug: 'v-rising-ram-performance-backup',
    gameSlug: 'v-rising',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'V Rising Server RAM Requirements, Performance & Backup Guide',
      ru: 'Требования к RAM, производительность и бэкапы сервера V Rising',
    },
    summary: {
      en: 'Plan RAM and vCPU for 4, 10 and 40+ player V Rising servers, tune auto-saves, then automate persistent-folder backups and verify restores.',
      ru: 'Рассчитайте RAM и vCPU для сервера V Rising на 4, 10 и 40+ игроков, настройте автосохранения, бэкапы persistent-папки и проверку восстановления.',
    },
    tag: { en: 'Hardware & Backups', ru: 'Железо и бэкапы' },
    keywords: [
      'v rising',
      'ram',
      'cpu',
      'hardware',
      'requirements',
      'slots',
      'players',
      'performance',
      'save-data',
      'backup',
      'backups',
      'restore',
      'nvme',
      'disk',
      'озу',
      'память',
      'процессор',
      'требования',
      'слоты',
      'игроки',
      'производительность',
      'бэкап',
      'бэкапы',
      'восстановление',
      'железо',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Stunlock Studios — Dedicated Server Instructions',
        url: 'https://github.com/StunlockStudios/vrising-dedicated-server-instructions',
        note: {
          en: 'Official server files, persistent data path and launch arguments.',
          ru: 'Официальные файлы сервера, путь данных и аргументы запуска.',
        },
      },
      {
        label: 'SteamDB — V Rising Dedicated Server',
        url: 'https://steamdb.info/app/1829350/',
        note: {
          en: 'Dedicated server App ID 1829350, build size and update history.',
          ru: 'App ID выделенного сервера 1829350, размер сборки и история обновлений.',
        },
      },
      {
        label: 'V Rising — Official Site',
        url: 'https://playvrising.com/',
        note: {
          en: 'Official game site with update notes and server news.',
          ru: 'Официальный сайт игры с патчноутами и новостями о серверах.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 7 Days to Die                                                       */
  /* ------------------------------------------------------------------ */
  {
    slug: 'seven-days-to-die-dedicated-server-setup',
    gameSlug: '7-days-to-die',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'How to Set Up a 7 Days to Die V3.x Dedicated Server on Linux & Windows (SteamCMD & Docker)',
      ru: 'Как запустить выделенный сервер 7 Days to Die V3.x на Linux и Windows (SteamCMD и Docker)',
    },
    summary: {
      en: 'Set up a 7 Days to Die V3.x dedicated server on Linux and Windows: install app 294420, open ports 26900–26903, use Docker or .bat and configure sandbox rules.',
      ru: 'Запустите выделенный сервер 7 Days to Die V3.x на Linux и Windows: установите app 294420, откройте порты 26900–26903, настройте Docker или .bat и Sandbox.',
    },
    tag: { en: 'Setup', ru: 'Запуск' },
    keywords: [
      '7 days to die',
      '7 days to die v3',
      '7-days-to-die',
      '7dtd',
      'dedicated server',
      'windows',
      'linux',
      'docker',
      'docker compose',
      'steamcmd',
      '294420',
      '26900',
      '26901',
      '26903',
      'serverconfig.xml',
      'sdtdserver.xml',
      'sandboxcode',
      'start_mode',
      'ufw',
      'launch',
      'запуск',
      'сервер',
      'установка',
      'докер',
      'steamcmd',
      'порты',
      'файрвол',
    ],
    relatedTools: ['config-generator', 'start-script-generator'],
    officialLinks: [
      {
        label: 'SteamDB — 7 Days to Die Dedicated Server',
        url: 'https://steamdb.info/app/294420/',
        note: {
          en: 'Dedicated server App ID 294420, branches and update history.',
          ru: 'App ID выделенного сервера 294420, ветки и история обновлений.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Official SteamCMD installation and command reference.',
          ru: 'Официальная инструкция по установке и командам SteamCMD.',
        },
      },
      {
        label: '7 Days to Die — Official Site',
        url: 'https://7daystodie.com/',
        note: {
          en: 'Official game site with patch notes and dedicated server news.',
          ru: 'Официальный сайт игры с патчноутами и новостями о выделенных серверах.',
        },
      },
    ],
  },
  {
    slug: 'seven-days-to-die-serverconfig-xml-explained',
    gameSlug: '7-days-to-die',
    stage: 2,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: '7 Days to Die V3.x serverconfig.xml & SandboxCode Explained',
      ru: 'Настройка serverconfig.xml и SandboxCode в 7 Days to Die V3.x',
    },
    summary: {
      en: 'Edit the V3.x serverconfig.xml safely: server and world fields, SandboxCode for Blood Moon, zombie speeds, difficulty, loot, land claims and V2.6 migration.',
      ru: 'Настройте serverconfig.xml в 7 Days to Die V3.x: сервер и мир, SandboxCode для Blood Moon, зомби, сложности, лута, участков и миграции с V2.6.',
    },
    tag: { en: 'Config', ru: 'Конфиг' },
    keywords: [
      '7 days to die',
      '7 days to die v3',
      '7-days-to-die',
      '7dtd',
      'serverconfig.xml',
      'sandboxcode',
      'sandbox options',
      'xml',
      'config',
      'blood moon',
      'v3.0',
      'v3.1',
      'v2.6 migration',
      'navezgane',
      'rwg',
      'worldgensize',
      'zombie speed',
      'land claim',
      'конфиг',
      'настройки',
      'sandboxcode',
      'sandbox options',
      'кровавая луна',
      'зомби',
      'лут',
      'земельный участок',
      'мир',
      'миграция',
    ],
    relatedTools: ['config-generator', 'start-script-generator'],
    officialLinks: [
      {
        label: 'SteamDB — 7 Days to Die Dedicated Server',
        url: 'https://steamdb.info/app/294420/',
        note: {
          en: 'Dedicated server App ID 294420, branches and update history.',
          ru: 'App ID выделенного сервера 294420, ветки и история обновлений.',
        },
      },
      {
        label: '7 Days to Die — Official Site',
        url: 'https://7daystodie.com/',
        note: {
          en: 'Official game news and updates that may change serverconfig.xml behavior.',
          ru: 'Официальные новости и обновления игры, влияющие на работу serverconfig.xml.',
        },
      },
    ],
  },
  {
    slug: 'seven-days-to-die-ram-performance-backup',
    gameSlug: '7-days-to-die',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: '7 Days to Die Server RAM Requirements, Performance & Backup Guide',
      ru: 'Требования к RAM, производительность и бэкапы сервера 7 Days to Die',
    },
    summary: {
      en: 'Plan RAM and vCPU for 6K–10K maps and player counts with the calculator formula, tune SandboxCode and zombie caps, then automate offline backups and restores.',
      ru: 'Рассчитайте RAM и vCPU для карт 6K–10K и онлайна по формуле калькулятора, настройте SandboxCode и лимиты зомби, автоматизируйте офлайн-бэкапы и восстановление.',
    },
    tag: { en: 'Hardware & Backups', ru: 'Железо и бэкапы' },
    keywords: [
      '7 days to die',
      '7-days-to-die',
      '7dtd',
      'ram',
      'cpu',
      'hardware',
      'requirements',
      'performance',
      'world size',
      '6k',
      '8k',
      '10k',
      'saves',
      'generatedworlds',
      'sandboxcode',
      'v3',
      'backup',
      'backups',
      'restore',
      'nvme',
      'озу',
      'память',
      'процессор',
      'требования',
      'производительность',
      'размер мира',
      'sandboxcode',
      'бэкап',
      'бэкапы',
      'восстановление',
      'железо',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'SteamDB — 7 Days to Die Dedicated Server',
        url: 'https://steamdb.info/app/294420/',
        note: {
          en: 'Dedicated server App ID 294420, build size and update history.',
          ru: 'App ID выделенного сервера 294420, размер сборки и история обновлений.',
        },
      },
      {
        label: '7 Days to Die — Official Site',
        url: 'https://7daystodie.com/',
        note: {
          en: 'Official game site with update notes and server changes.',
          ru: 'Официальный сайт игры с патчноутами и изменениями сервера.',
        },
      },
      {
        label: 'Valve Developer Wiki — SteamCMD',
        url: 'https://developer.valvesoftware.com/wiki/SteamCMD',
        note: {
          en: 'Install and update the dedicated server with SteamCMD.',
          ru: 'Установка и обновление выделенного сервера через SteamCMD.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Kenshi                                                              */
  /* ------------------------------------------------------------------ */
  {
    slug: 'kenshi-beginner-quickstart',
    gameSlug: 'kenshi',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 10,
    updatedAt: '2026-12-29',
    title: {
      en: 'Kenshi Multiplayer Quick Start for Beginners: Ready Files for Windows, Docker & Linux',
      ru: 'Быстрый старт сервера Kenshi для новичков: готовые файлы для Windows, Docker и Linux',
    },
    summary: {
      en: 'Start a Kenshi multiplayer server on Windows, Docker or Linux with ready files: meitou.server.json, start scripts, UDP 27015 and SteamCMD.',
      ru: 'Быстрый старт сервера Kenshi на Windows, Docker или Linux: готовые файлы, meitou.server.json, скрипты запуска и порт UDP 27015.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'kenshi',
      'meitouclient',
      'quick start',
      'beginner',
      'windows',
      'docker',
      'docker compose',
      'linux',
      'steamcmd',
      '233860',
      'start_server.bat',
      'start_server.sh',
      'docker-compose.yml',
      'meitou.server.json',
      '27015',
      'udp',
      'firewall',
      'быстрый старт',
      'для новичков',
      'сервер',
      'запуск',
      'windows',
      'docker',
      'linux',
      'файрвол',
      'сохранения',
      'кенши',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'MeitouClient Releases & Meitou Launcher',
        url: 'https://github.com/VlcekM/MeitouClient/releases',
        note: {
          en: 'Download the latest Windows x64 or Linux x64 MeitouClient release (not Meitou Launcher) for the server and every player; all builds must match.',
          ru: 'Скачайте актуальную сборку MeitouClient для Windows x64 или Linux x64 (не Meitou Launcher) для сервера и всех игроков; версии должны совпадать.',
        },
      },
      {
        label: 'MeitouClient Wiki — Hosting a dedicated server',
        url: 'https://github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server',
        note: {
          en: 'Official guide for the dedicated server image, startup, options and RCON.',
          ru: 'Официальное руководство по образу выделенного сервера, запуску, опциям и RCON.',
        },
      },
      {
        label: 'Kenshi — Official Site',
        url: 'https://lofigames.com/',
        note: {
          en: 'MeitouClient ships no game assets; an installed legal copy of Kenshi is required.',
          ru: 'MeitouClient не содержит игровых файлов; нужна установленная легальная копия Kenshi.',
        },
      },
    ],
  },
  {
    slug: 'kenshi-dedicated-server-setup',
    gameSlug: 'kenshi',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'How to Host a Kenshi Multiplayer Dedicated Server with MeitouClient on Linux & Windows',
      ru: 'Как запустить выделенный сервер Kenshi на MeitouClient на Linux и Windows',
    },
    summary: {
      en: 'Set up a Kenshi server with MeitouClient 0.53.0 on Docker, Windows or Linux: copy Kenshi, open UDP 27015, configure meitou.server.json and update safely.',
      ru: 'Запустите сервер Kenshi на MeitouClient 0.53.0 в Docker, Windows или Linux: откройте UDP 27015, настройте meitou.server.json и обновляйте без потери сохранений.',
    },
    tag: { en: 'Launch', ru: 'Запуск' },
    keywords: [
      'kenshi',
      'meitouclient',
      'dedicated server',
      'multiplayer',
      'docker',
      'docker compose',
      'windows',
      'linux',
      'ghcr',
      'meitou-server',
      '27015',
      'meitou.server.json',
      'rcon',
      'admin dashboard',
      'launch',
      'запуск',
      'сервер',
      'мультиплеер',
      'докер',
      'windows',
      'linux',
      'порты',
      'кенши',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'MeitouClient Wiki — Hosting a dedicated server',
        url: 'https://github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server',
        note: {
          en: 'Primary official guide for the dedicated server image, startup, options, access and RCON.',
          ru: 'Основное официальное руководство по образу выделенного сервера, запуску, опциям, доступу и RCON.',
        },
      },
      {
        label: 'VlcekM/MeitouClient',
        url: 'https://github.com/VlcekM/MeitouClient',
        note: {
          en: 'Open-source Kenshi engine reimplementation with multiplayer, dedicated server docs and source code.',
          ru: 'Открытая реализация движка Kenshi с мультиплеером, документацией выделенного сервера и исходным кодом.',
        },
      },
      {
        label: 'MeitouClient Releases & Meitou Launcher',
        url: 'https://github.com/VlcekM/MeitouClient/releases',
        note: {
          en: 'Latest game builds for Windows, Linux and macOS plus the Meitou Launcher installers.',
          ru: 'Свежие сборки игры для Windows, Linux и macOS, а также установщики Meitou Launcher.',
        },
      },
      {
        label: 'Kenshi — Official Site',
        url: 'https://lofigames.com/',
        note: {
          en: 'MeitouClient ships no game assets; an installed legal copy of Kenshi is required.',
          ru: 'MeitouClient не содержит игровых файлов; нужна установленная легальная копия Kenshi.',
        },
      },
    ],
  },
  {
    slug: 'kenshi-server-json-settings-explained',
    gameSlug: 'kenshi',
    stage: 2,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Kenshi meitou.server.json Settings Explained: Ports, RCON & Admin',
      ru: 'Настройка meitou.server.json для сервера Kenshi: порты, RCON и админка',
    },
    summary: {
      en: 'Configure meitou.server.json for Kenshi 0.53.0: network, world and Clans/Co-op keys, switch types, secrets, RCON commands and the web admin dashboard.',
      ru: 'Настройте meitou.server.json для Kenshi 0.53.0: сеть, мир и лимиты Clans/Co-op, типы переключателей, секреты, RCON-команды и веб-админку.',
    },
    tag: { en: 'Config', ru: 'Конфиг' },
    keywords: [
      'kenshi',
      'meitou.server.json',
      'meitouclient',
      'json',
      'config',
      'spawntowns',
      'noofflinebreakins',
      'maxplayers',
      'rcon',
      'adminpassword',
      'rconpassword',
      'hosttoken',
      'admin-port',
      'source rcon',
      'web admin',
      'конфиг',
      'настройки',
      'сервер',
      'админка',
      'порты',
      'кенши',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'MeitouClient Wiki — Hosting a dedicated server',
        url: 'https://github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server',
        note: {
          en: 'Primary official source for server options, meitou.server.json types, RCON and access.',
          ru: 'Основной официальный источник по опциям сервера, типам meitou.server.json, RCON и доступу.',
        },
      },
      {
        label: 'MeitouClient — Dedicated Server Docs',
        url: 'https://github.com/VlcekM/MeitouClient/blob/master/docs/dedicated-server.md',
        note: {
          en: 'Official guide for the dedicated image, meitou.server.json, RCON, web administration and saves.',
          ru: 'Официальное руководство по образу сервера, meitou.server.json, RCON, веб-администрированию и сохранениям.',
        },
      },
      {
        label: 'MeitouClient — Launch Options',
        url: 'https://github.com/VlcekM/MeitouClient/blob/master/docs/launch-options.md',
        note: {
          en: 'Full list of command-line flags and MEITOU_* environment variables.',
          ru: 'Полный список флагов командной строки и переменных окружения MEITOU_*.',
        },
      },
      {
        label: 'VlcekM/MeitouClient',
        url: 'https://github.com/VlcekM/MeitouClient',
        note: {
          en: 'Project repository, releases and issue tracker.',
          ru: 'Репозиторий проекта, релизы и трекер задач.',
        },
      },
    ],
  },
  {
    slug: 'kenshi-ram-cpu-mod-sync-backup',
    gameSlug: 'kenshi',
    stage: 3,
    status: 'published',
    readTimeMin: 12,
    updatedAt: UPDATED_AT,
    title: {
      en: 'Kenshi Dedicated Server RAM, CPU & Mod Sync Guide',
      ru: 'RAM, CPU и синхронизация модов для выделенного сервера Kenshi',
    },
    summary: {
      en: 'Size a Kenshi server with the RAM, vCPU and NVMe formula, tune performance flags, add mods with mods.cfg and Meitou Launcher, and automate safe RCON backups.',
      ru: 'Рассчитайте RAM, vCPU и NVMe для сервера Kenshi, настройте производительность, добавьте моды через mods.cfg и Meitou Launcher и автоматизируйте бэкапы.',
    },
    tag: { en: 'Hardware & Backups', ru: 'Железо и бэкапы' },
    keywords: [
      'kenshi',
      'meitouclient',
      'ram',
      'cpu',
      'nvme',
      'hardware',
      'requirements',
      'zones',
      'squads',
      'mods',
      'mod sync',
      'meitou launcher',
      'mods.cfg',
      'backup',
      'saves',
      'restore',
      'озу',
      'память',
      'процессор',
      'требования',
      'зоны',
      'отряды',
      'моды',
      'синхронизация',
      'бэкап',
      'сохранения',
      'железо',
    ],
    relatedTools: ['ram-calculator', 'config-generator', 'start-script-generator'],
    officialLinks: [
      {
        label: 'MeitouClient Wiki — Hosting a dedicated server',
        url: 'https://github.com/VlcekM/MeitouClient/wiki/Hosting-a-dedicated-server',
        note: {
          en: 'Primary official guide for performance options, plugins, saves and dedicated server operation.',
          ru: 'Основное официальное руководство по опциям производительности, плагинам, сохранениям и работе выделенного сервера.',
        },
      },
      {
        label: 'MeitouClient — Server Scaling Docs',
        url: 'https://github.com/VlcekM/MeitouClient/blob/master/docs/simulation.md',
        note: {
          en: 'How the dedicated server simulates loaded zones, squads and Slowshift under load.',
          ru: 'Как выделенный сервер симулирует загруженные зоны, отряды и Slowshift под нагрузкой.',
        },
      },
      {
        label: 'MeitouClient — Replication & Mod Parity',
        url: 'https://github.com/VlcekM/MeitouClient/blob/master/docs/replication.md',
        note: {
          en: 'Multiplayer protocol, server rules, mod parity checks and dedicated server operation.',
          ru: 'Сетевой протокол, правила сервера, проверка совпадения модов и работа выделенного сервера.',
        },
      },
      {
        label: 'MeitouClient Releases & Meitou Launcher',
        url: 'https://github.com/VlcekM/MeitouClient/releases',
        note: {
          en: 'Download matching client and server builds and install mods through Meitou Launcher.',
          ru: 'Скачайте совпадающие сборки клиента и сервера и устанавливайте моды через Meitou Launcher.',
        },
      },
    ],
  },
];

export function getGuideBySlug(slug: string): GuideMeta | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}

export function getGuidesByGame(gameSlug: GameSlug): GuideMeta[] {
  return GUIDES.filter((guide) => guide.gameSlug === gameSlug).sort(
    (a, b) => a.stage - b.stage,
  );
}

export function getPublishedGuides(): GuideMeta[] {
  return GUIDES.filter((guide) => guide.status === 'published');
}

export function getPublishedGuidesByGame(gameSlug: GameSlug): GuideMeta[] {
  return getGuidesByGame(gameSlug).filter((guide) => guide.status === 'published');
}

export function getStageKey(stage: GuideStage): '1' | '2' | '3' {
  return String(stage) as '1' | '2' | '3';
}

export function getGuideUrl(lang: GuideLang, gameSlug: GameSlug, guide: GuideMeta): string {
  return guide.status === 'published'
    ? `/${lang}/${gameSlug}/guides/${guide.slug}/`
    : `/${lang}/${gameSlug}/guides/`;
}
