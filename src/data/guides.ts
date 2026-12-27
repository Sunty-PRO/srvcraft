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
  status: GuideStatus;
  readTimeMin: number;
  updatedAt: '2026-12-25';
  title: LocalizedText;
  summary: LocalizedText;
  tag: LocalizedText;
  keywords: string[];
  relatedTools: string[];
  officialLinks: GuideOfficialLink[];
}

export type GuideBlock =
  | { type: 'heading'; id: string; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'code'; filename?: string; lang: string; code: string }
  | { type: 'callout'; variant: 'tip' | 'warning'; title?: string; text: string }
  | { type: 'toolCard'; toolSlug: string };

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
      en: 'Deploying a Minecraft Server on Linux (systemd & Docker) from Scratch',
      ru: 'Запуск сервера Minecraft на Linux (systemd и Docker) с нуля',
    },
    summary: {
      en: 'Size RAM and CPU, install Temurin 21, run Paper as a non-root minecraft user with systemd or itzg/minecraft-server Docker Compose, open TCP 25565 and verify players can connect.',
      ru: 'Рассчитайте RAM и CPU, установите Temurin 21, запустите Paper от непривилегированного пользователя minecraft через systemd или Docker Compose (itzg/minecraft-server), откройте TCP 25565 и проверьте подключение игроков.',
    },
    tag: { en: 'Launch', ru: 'Запуск' },
    keywords: [
      'minecraft',
      'linux',
      'docker',
      'systemd',
      'java 21',
      'temurin',
      'paper',
      'itzg',
      'docker compose',
      'ufw',
      '25565',
      'non-root',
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
          en: 'Official Java 21 LTS downloads and Ubuntu/Debian repository instructions.',
          ru: 'Официальные сборки Java 21 LTS и инструкция по репозиторию для Ubuntu/Debian.',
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
      en: 'Paper 1.21+ Server Optimization Without Breaking Farms',
      ru: 'Оптимизация сервера Minecraft Paper 1.21+ без порезки ферм',
    },
    summary: {
      en: 'Tune view-distance vs simulation-distance, paper-world-defaults.yml, Java 21 and Aikar’s flags to cut lag while keeping mob, iron and redstone farms working.',
      ru: 'Настройте view-distance и simulation-distance, paper-world-defaults.yml, Java 21 и флаги Aikar, чтобы убрать лаги и сохранить моб-фермы, железные фермы и редстоун.',
    },
    tag: { en: 'Performance', ru: 'Производительность' },
    keywords: [
      'minecraft',
      'paper',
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
          en: 'Latest Paper 1.21+ builds and changelogs.',
          ru: 'Свежие сборки Paper 1.21+ и список изменений.',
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
        label: 'Eclipse Temurin (Adoptium)',
        url: 'https://adoptium.net/',
        note: {
          en: 'Download or install Java 21 LTS for Paper 1.21+.',
          ru: 'Скачайте или установите Java 21 LTS для Paper 1.21+.',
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
      en: 'Valheim Dedicated Server Setup: Linux, Docker & World Modifiers',
      ru: 'Запуск сервера Valheim на Linux и Docker + модификаторы мира и порталы',
    },
    summary: {
      en: 'Deploy a Valheim dedicated server with SteamCMD or lloesche/valheim-server Docker Compose, open UDP 2456–2457 and configure world modifiers like casual portals and 2x resources.',
      ru: 'Разверните выделенный сервер Valheim через SteamCMD или Docker Compose (lloesche/valheim-server), откройте UDP 2456–2457 и настройте модификаторы мира: порталы casual и ресурсы more.',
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
        label: 'lloesche/valheim-server',
        url: 'https://github.com/lloesche/valheim-server',
        note: {
          en: 'Docker image with SteamCMD updates, scheduled backups and BepInEx mod support.',
          ru: 'Docker-образ с обновлениями через SteamCMD, бэкапами по расписанию и поддержкой модов BepInEx.',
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
      en: 'Manage adminlist.txt, bannedlist.txt and permittedlist.txt, tune -saveinterval and -backups flags, restore .db and .fwl world saves safely and fix crossplay join codes.',
      ru: 'Управляйте adminlist.txt, bannedlist.txt и permittedlist.txt, настройте флаги -saveinterval и -backups, безопасно восстанавливайте .db/.fwl и исправьте коды подключения кроссплея.',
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
        label: 'lloesche/valheim-server',
        url: 'https://github.com/lloesche/valheim-server',
        note: {
          en: 'Docker image with scheduled backups, update checks and crossplay configuration.',
          ru: 'Docker-образ с бэкапами по расписанию, проверкой обновлений и настройкой кроссплея.',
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
      en: 'Install BepInExPack_Valheim on Linux or Docker with BEPINEX=true, separate server-side and client-side mods, enforce settings with ServerSync and update after Valheim patches without corrupting saves.',
      ru: 'Установите BepInExPack_Valheim на Linux или в Docker с BEPINEX=true, разделите серверные и клиентские моды, закрепите настройки через ServerSync и безопасно обновляйтесь после патчей Valheim.',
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
      en: 'Installing a Project Zomboid Dedicated Server on Linux via SteamCMD',
      ru: 'Установка выделенного сервера Project Zomboid на Linux через SteamCMD',
    },
    summary: {
      en: 'Size RAM with the 2 GB baseline plus per-player formula, install app 380870 with SteamCMD, set -Xmx in ProjectZomboid64.json, open UDP 16261–16262, create the admin password and run the server under systemd.',
      ru: 'Рассчитайте RAM по формуле 2 ГБ + память на игрока, установите app 380870 через SteamCMD, задайте -Xmx в ProjectZomboid64.json, откройте UDP 16261–16262, создайте пароль админа и запустите сервер через systemd.',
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
          en: 'Official community guide for Linux and Windows dedicated servers.',
          ru: 'Официальное руководство сообщества по выделенному серверу для Linux и Windows.',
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
      en: 'Locate servertest.ini on Linux or Windows, open UDP 16261–16262 and configure WorkshopItems, Mods, Map order, PvP and safehouse rules without breaking mod loading.',
      ru: 'Найдите servertest.ini в Linux или Windows, откройте UDP 16261–16262 и настройте WorkshopItems, Mods, порядок Map, PvP и убежища без поломки загрузки модов.',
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
      en: 'Tune servertest_SandboxVars.lua for zombie population, transmission, loot rarity and day length, run essential admin commands like /save, /quit, /setaccesslevel and /checkModsNeedUpdate, and manage RCON and mod-update restarts.',
      ru: 'Настройте servertest_SandboxVars.lua: популяция зомби, передача вируса, редкость лута и длина дня; освоите /save, /quit, /setaccesslevel и /checkModsNeedUpdate, а также RCON и перезапуски после обновления модов.',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'Deploying a Palworld Dedicated Server on Linux (SteamCMD & Docker)',
      ru: 'Запуск выделенного сервера Palworld на Linux через SteamCMD и Docker',
    },
    summary: {
      en: 'Size a 16 GB+ host for 8–16 players, install app 2394010 with SteamCMD, fix the steamclient.so symlink, open UDP 8211 and 27015, deploy native systemd or thijsvanloef/palworld-server-docker and schedule automatic backups.',
      ru: 'Подберите хост от 16 ГБ на 8–16 игроков, установите app 2394010 через SteamCMD, исправьте симлинк steamclient.so, откройте UDP 8211 и 27015, разверните systemd или thijsvanloef/palworld-server-docker и настройте автобэкапы.',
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
      'ufw',
      '8211',
      '27015',
      'backups',
      'ram',
      'launch',
      'запуск',
      'установка',
      'сервер',
      'docker',
      'порты',
      'бэкапы',
      'память',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'PalWorldSettings.ini Guide: Rates, Base Limits & RAM Stability',
      ru: 'Настройка PalWorldSettings.ini: рейты, лимиты баз и стабильность RAM',
    },
    summary: {
      en: 'Edit PalWorldSettings.ini at the right path, keep OptionSettings on one line, set safe BaseCampMaxNum and BaseCampWorkerMaxNum limits and keep RAM stable with scheduled restarts.',
      ru: 'Редактируйте PalWorldSettings.ini по правильному пути, держите OptionSettings в одной строке, задайте безопасные BaseCampMaxNum и BaseCampWorkerMaxNum и стабилизируйте RAM перезапусками по расписанию.',
    },
    tag: { en: 'Performance', ru: 'Производительность' },
    keywords: [
      'palworld',
      'palworldsettings.ini',
      'dedicated server',
      'settings',
      'rates',
      'basecampmaxnum',
      'basecampworkermaxnum',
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
      'память',
      'перезапуск',
    ],
    relatedTools: ['server-settings', 'ram-calculator'],
    officialLinks: [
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'Palworld Server Administration: RCON, REST API & Automated Maintenance',
      ru: 'Администрирование сервера Palworld: RCON, REST API и авторестарты',
    },
    summary: {
      en: 'Enable RCONEnabled and RESTAPIEnabled safely, keep RCONPort and RESTAPIPort behind firewall or SSH tunnel, run ShowPlayers, Save, Broadcast and Shutdown, and schedule graceful restarts to prevent RAM creep.',
      ru: 'Безопасно включите RCONEnabled и RESTAPIEnabled, закройте RCONPort и RESTAPIPort файрволом или SSH-туннелем, освоите ShowPlayers, Save, Broadcast и Shutdown и настройте корректные автоперезапуски против роста памяти.',
    },
    tag: { en: 'Administration', ru: 'Администрирование' },
    keywords: [
      'palworld',
      'rcon',
      'rest api',
      'restapi',
      'rconenabled',
      'restapienabled',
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
    ],
    relatedTools: ['server-settings', 'docker-compose', 'rcon-rest-builder'],
    officialLinks: [
      {
        label: 'Palworld — Commands',
        url: 'https://docs.palworldgame.com/settings-and-operation/commands/',
        note: {
          en: 'Official admin commands for RCON and the server console.',
          ru: 'Официальные админ-команды для RCON и консоли сервера.',
        },
      },
      {
        label: 'Palworld — REST API',
        url: 'https://docs.palworldgame.com/api/rest-api/palworld-rest-api/',
        note: {
          en: 'Official REST API authentication, endpoints and request bodies.',
          ru: 'Официальная документация REST API: авторизация, методы и тела запросов.',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'Deploying a Rust Dedicated Server on Linux with SteamCMD & systemd',
      ru: 'Запуск выделенного сервера Rust на Linux через SteamCMD и systemd',
    },
    summary: {
      en: 'Size single-thread CPU and 10–16 GB RAM for 3500–4500 maps, install app 258550 with SteamCMD, run a complete start_rust.sh with worldsize, seed, identity and WebRCON, open 28015/udp, 28016/tcp and 28082/tcp, and add an auto-update wrapper.',
      ru: 'Подберите быстрый CPU и 10–16 ГБ RAM под карты 3500–4500, установите app 258550 через SteamCMD, запустите полный start_rust.sh с worldsize, seed, identity и WebRCON, откройте 28015/udp, 28016/tcp и 28082/tcp и добавьте автообновление.',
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
      '28082',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'Rust Dedicated Server Config: server.cfg, WebRCON & Wipe Schedule',
      ru: 'Настройка сервера Rust: server.cfg, WebRCON и расписание вайпов',
    },
    summary: {
      en: 'Manage server/<identity>/cfg/server.cfg, open 28015/udp, 28016/tcp and 28082/tcp, secure WebRCON, tune decay and upkeep, and plan map vs blueprint wipes.',
      ru: 'Управляйте server/<identity>/cfg/server.cfg, откройте 28015/udp, 28016/tcp и 28082/tcp, защитите WebRCON, настройте decay и upkeep и спланируйте вайпы карты и чертежей.',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'Modding a Rust Server: Oxide (uMod) vs Carbon, Plugins & Permissions',
      ru: 'Моды и плагины на сервер Rust: Oxide (uMod) vs Carbon и права доступа',
    },
    summary: {
      en: 'Compare Oxide (uMod) and Carbon, install Oxide.Rust-linux.zip, organize oxide/plugins, oxide/config and oxide/data, manage groups with oxide.grant and update plugins safely after monthly forced wipes.',
      ru: 'Сравните Oxide (uMod) и Carbon, установите Oxide.Rust-linux.zip, разберитесь в oxide/plugins, oxide/config и oxide/data, настройте группы через oxide.grant и безопасно обновляйте плагины после ежемесячных force wipe.',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'How to Set Up an Enshrouded Dedicated Server (Windows & Docker)',
      ru: 'Как запустить выделенный сервер Enshrouded (Windows и Docker)',
    },
    summary: {
      en: 'Install Enshrouded Dedicated Server with SteamCMD app 2278520 on Windows or Linux, open UDP 15636–15637, deploy a Docker Compose stack and configure enshrouded_server.json for a clean first boot.',
      ru: 'Установите выделенный сервер Enshrouded через SteamCMD (app 2278520) на Windows или Linux, откройте UDP 15636–15637, разверните Docker Compose и настройте enshrouded_server.json для чистого первого запуска.',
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
      '15636',
      '15637',
      'ufw',
      'query port',
      'server setup',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'Enshrouded enshrouded_server.json & Difficulty Settings Explained',
      ru: 'Настройка enshrouded_server.json и сложности сервера Enshrouded',
    },
    summary: {
      en: 'Edit enshrouded_server.json with strict JSON: server slots and ports, voice chat, Default / Relaxed / Hard / Survival / Custom presets, custom multipliers, tombstoneMode and userGroups permissions with reservedSlots.',
      ru: 'Редактируйте enshrouded_server.json в строгом JSON: слоты и порты, голосовой чат, пресеты Default / Relaxed / Hard / Survival / Custom, множители, tombstoneMode и права userGroups с reservedSlots.',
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
      'resourceDropFactor',
      'dayTimeDuration',
      'tombstoneMode',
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
    updatedAt: UPDATED_AT,
    title: {
      en: 'Enshrouded Server Hardware, RAM Requirements & Backup Guide',
      ru: 'Железо, требования к RAM и бэкапы сервера Enshrouded',
    },
    summary: {
      en: 'Plan RAM and vCPU for 4, 8 and 16 player Enshrouded servers, choose NVMe storage and network headroom, then automate savegame backups offline and verify restores.',
      ru: 'Рассчитайте RAM и vCPU для сервера Enshrouded на 4, 8 и 16 игроков, выберите NVMe и запас сети, затем автоматизируйте бэкапы savegame и проверяйте восстановление.',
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
      en: 'How to Set Up a V Rising Dedicated Server (Windows & Docker)',
      ru: 'Как запустить выделенный сервер V Rising (Windows и Docker)',
    },
    summary: {
      en: 'Install V Rising Dedicated Server with SteamCMD app 1829350 on Windows or via Docker, open UDP 9876–9877, generate server configs and verify a clean first launch.',
      ru: 'Установите выделенный сервер V Rising через SteamCMD (app 1829350) на Windows или в Docker, откройте UDP 9876–9877, соберите конфиги сервера и проверьте чистый первый запуск.',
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
          en: 'Official repository with Linux and Windows dedicated server setup instructions.',
          ru: 'Официальный репозиторий с инструкциями по установке выделенного сервера на Linux и Windows.',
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
      en: 'Edit ServerHostSettings.json and ServerGameSettings.json in strict JSON: PvE vs PvP, Brutal difficulty, castle raids, teleporting with loot, clan size and gameplay multipliers.',
      ru: 'Редактируйте ServerHostSettings.json и ServerGameSettings.json в строгом JSON: PvE и PvP, сложность Brutal, рейды на замки, телепорт с лутом, размер клана и игровые множители.',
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
      en: 'Plan RAM and vCPU for 4, 10 and 40 player V Rising servers, tune performance and auto-saves, then automate save-data backups and verify restores.',
      ru: 'Рассчитайте RAM и vCPU для сервера V Rising на 4, 10 и 40 игроков, настройте производительность и автосохранения, затем автоматизируйте бэкапы save-data и проверяйте восстановление.',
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
      en: 'How to Set Up a 7 Days to Die Dedicated Server (Windows & Docker)',
      ru: 'Как запустить выделенный сервер 7 Days to Die (Windows и Docker)',
    },
    summary: {
      en: 'Install the 7 Days to Die Dedicated Server with SteamCMD app 294420 on Windows or Linux, open TCP/UDP 26900 and UDP 26901–26903, then verify the first boot.',
      ru: 'Установите сервер 7 Days to Die через SteamCMD app 294420 на Windows или Linux, откройте TCP/UDP 26900 и UDP 26901–26903 и проверьте первый запуск.',
    },
    tag: { en: 'Setup', ru: 'Запуск' },
    keywords: [
      '7 days to die',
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
      en: '7 Days to Die serverconfig.xml Explained: Blood Moon, RWG & Loot',
      ru: 'Настройка serverconfig.xml в 7 Days to Die: Blood Moon, RWG и лут',
    },
    summary: {
      en: 'Edit serverconfig.xml safely: Blood Moon frequency and enemy count, Navezgane vs RWG and 6K–10K worlds, zombie speeds, loot abundance and land claims.',
      ru: 'Редактируйте serverconfig.xml: частота и число врагов Blood Moon, Navezgane или RWG и миры 6K–10K, скорость зомби, лут и земельные участки.',
    },
    tag: { en: 'Config', ru: 'Конфиг' },
    keywords: [
      '7 days to die',
      '7-days-to-die',
      '7dtd',
      'serverconfig.xml',
      'xml',
      'config',
      'blood moon',
      'bloodmoonfrequency',
      'bloodmoonenemycount',
      'navezgane',
      'rwg',
      'worldgensize',
      'zombie speed',
      'lootabundance',
      'land claim',
      'конфиг',
      'настройки',
      'кровавая луна',
      'зомби',
      'лут',
      'земельный участок',
      'мир',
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
      en: 'Plan RAM and vCPU for 6K–10K maps and player counts, tune Blood Moon and zombie caps, then automate offline Saves and GeneratedWorlds backups and test restores.',
      ru: 'Рассчитайте RAM и vCPU для карт 6K–10K и онлайна, настройте лимиты Blood Moon и зомби, автоматизируйте бэкапы Saves и GeneratedWorlds.',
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
    slug: 'kenshi-dedicated-server-setup',
    gameSlug: 'kenshi',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: UPDATED_AT,
    title: {
      en: 'How to Host a Kenshi Multiplayer Dedicated Server with MeitouClient (Docker & Windows)',
      ru: 'Как запустить выделенный сервер Kenshi на MeitouClient (Docker и Windows)',
    },
    summary: {
      en: 'Run a Kenshi multiplayer dedicated server with MeitouClient using the GHCR Docker image or Windows and Linux launchers, open UDP 27015 and match client and server versions.',
      ru: 'Запустите выделенный сервер Kenshi на MeitouClient через Docker-образ GHCR или скрипты Windows и Linux, откройте UDP 27015 и синхронизируйте версии клиента и сервера.',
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
      en: 'Understand meitou.server.json keys like listen, spawnTowns, noOfflineBreakIns, maxPlayers, adminPassword and rconPort, how CLI flags override them and how environment variables win for secrets.',
      ru: 'Разберитесь в ключах meitou.server.json: listen, spawnTowns, noOfflineBreakIns, maxPlayers, adminPassword и rconPort, приоритете флагов CLI и переменных окружения для секретов.',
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
      en: 'Plan RAM and vCPU for Kenshi multiplayer by players, active loaded zones and modpack size, keep client mods in sync through Meitou Launcher and automate safe save backups.',
      ru: 'Рассчитайте RAM и vCPU для мультиплеера Kenshi по игрокам, активным зонам и размеру модпака, синхронизируйте моды через Meitou Launcher и настройте безопасные бэкапы сохранений.',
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
