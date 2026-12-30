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
  updatedAt: '2026-12-25' | '2026-12-28' | '2026-12-29' | '2026-12-30';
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
    slug: 'minecraft-paper-beginner-quickstart',
    gameSlug: 'minecraft',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 10,
    updatedAt: '2026-12-29',
    title: {
      en: 'Minecraft Paper Server Quick Start for Beginners: Ready Files for Windows, Docker & Linux',
      ru: 'Быстрый старт сервера Minecraft Paper для новичков: готовые файлы для Windows, Docker и Linux',
    },
    summary: {
      en: 'Start a Minecraft Paper 26.3 server on Windows, Docker or Linux with ready files: Java 25, start scripts, TCP 25565, eula.txt and server.properties.',
      ru: 'Быстрый старт сервера Minecraft Paper 26.3 на Windows, Docker или Linux: готовые файлы, Java 25, скрипты запуска, порт TCP 25565 и server.properties.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'minecraft',
      'paper',
      'paper 26.3',
      'quick start',
      'beginner',
      'java 25',
      'java 21',
      'windows',
      'docker',
      'docker compose',
      'linux',
      'eula.txt',
      'server.properties',
      'start.bat',
      'start.sh',
      'docker-compose.yml',
      'itzg',
      'aikar flags',
      '25565',
      'whitelist',
      'backups',
      'быстрый старт',
      'для новичков',
      'майнкрафт',
      'сервер',
      'запуск',
      'windows',
      'docker',
      'linux',
      'вайтлист',
      'порт 25565',
      'бэкапы',
    ],
    relatedTools: ['start-script', 'server-properties', 'ram-calculator', 'whitelist-generator', 'server-status'],
    officialLinks: [
      {
        label: 'PaperMC Downloads',
        url: 'https://papermc.io/downloads/paper',
        note: {
          en: 'Official Paper JAR downloads: Paper 26.3 build 278 is the current stable release (Paper 26.1+ needs Java 25; legacy 1.20–1.21.11 needs Java 21).',
          ru: 'Официальные загрузки JAR Paper: актуальный стабильный релиз — Paper 26.3, сборка 278 (Paper 26.1+ нужна Java 25; legacy 1.20–1.21.11 — Java 21).',
        },
      },
      {
        label: 'PaperMC Docs — Getting Started',
        url: 'https://docs.papermc.io/paper/getting-started/',
        note: {
          en: 'Official Java version table, download steps and the basic java -jar paper.jar --nogui launch command.',
          ru: 'Официальная таблица версий Java, инструкция по загрузке и базовый запуск java -jar paper.jar --nogui.',
        },
      },
      {
        label: 'PaperMC Docs — Aikar’s Flags',
        url: 'https://docs.papermc.io/paper/aikars-flags/',
        note: {
          en: 'PaperMC’s current G1GC startup flags (including -XX:+UseCompactObjectHeaders) and memory guidance: 6–10 GB RAM, with 1–1.5 GB left for the OS and JVM.',
          ru: 'Актуальные флаги G1GC от PaperMC (включая -XX:+UseCompactObjectHeaders) и рекомендации по памяти: 6–10 ГБ RAM, 1–1,5 ГБ оставьте ОС и JVM.',
        },
      },
      {
        label: 'PaperMC Docs — server.properties Reference',
        url: 'https://docs.papermc.io/paper/reference/server-properties/',
        note: {
          en: 'Official defaults for server-port, motd, difficulty, white-list, online-mode and other keys.',
          ru: 'Официальные значения по умолчанию для server-port, motd, difficulty, white-list, online-mode и других ключей.',
        },
      },
      {
        label: 'PaperMC Docs — Installing or Updating Java',
        url: 'https://docs.papermc.io/misc/java-install/',
        note: {
          en: 'PaperMC’s Java install and verification guide, including why -headless Java packages are not recommended.',
          ru: 'Руководство PaperMC по установке и проверке Java, в том числе почему не стоит ставить -headless-пакеты.',
        },
      },
      {
        label: 'Eclipse Temurin (Adoptium)',
        url: 'https://adoptium.net/temurin/releases/?version=25',
        note: {
          en: 'Official Temurin 25 LTS downloads (JRE/JDK for Windows, Linux, macOS); use Java 21 only for legacy Paper 1.20–1.21.11.',
          ru: 'Официальные загрузки Temurin 25 LTS (JRE/JDK для Windows, Linux, macOS); Java 21 нужна только для legacy Paper 1.20–1.21.11.',
        },
      },
      {
        label: 'PaperMC Docs — Downloads Service',
        url: 'https://docs.papermc.io/misc/downloads-service/',
        note: {
          en: 'Official Fill API examples for resolving the latest stable Paper build and direct download URL.',
          ru: 'Официальные примеры Fill API для получения последней стабильной сборки Paper и прямой ссылки на скачивание.',
        },
      },
      {
        label: 'itzg/docker-minecraft-server',
        url: 'https://github.com/itzg/docker-minecraft-server',
        note: {
          en: 'Docker image docs: TYPE=PAPER, VERSION, MEMORY, EULA, ENABLE_WHITELIST, UID/GID, ./data:/data and stop_grace_period.',
          ru: 'Документация Docker-образа: TYPE=PAPER, VERSION, MEMORY, EULA, ENABLE_WHITELIST, UID/GID, ./data:/data и stop_grace_period.',
        },
      },
    ],
  },
  {
    slug: 'minecraft-linux-docker-deploy',
    gameSlug: 'minecraft',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
    title: {
      en: 'Customizing Your Minecraft Server: MOTD, HEX Gradients, Whitelist & /tellraw',
      ru: 'Доработка сервера Minecraft: MOTD, HEX-градиенты, Whitelist и объявления /tellraw',
    },
    summary: {
      en: 'Avoid online-mode UUID traps, apply whitelist.json and ops.json safely, build two-line MOTDs with MiniMessage HEX gradients and send /tellraw announcements.',
      ru: 'Избегите ловушек UUID в online-mode, безопасно применяйте whitelist.json и ops.json, соберите MOTD с HEX-градиентами MiniMessage и шлите объявления /tellraw.',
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
    slug: 'valheim-beginner-quickstart',
    gameSlug: 'valheim',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 9,
    updatedAt: '2026-12-29',
    title: {
      en: 'How to Set Up a Valheim Dedicated Server: Beginner Quick Start (Windows, Docker & Linux)',
      ru: 'Как запустить сервер Valheim: быстрый старт для новичков (Windows, Docker и Linux)',
    },
    summary: {
      en: 'Set up a Valheim server in minutes: SteamCMD app 896660, ready start_my_server.bat/.sh and Docker files, UDP 2456–2457, crossplay join codes and safe saves.',
      ru: 'Запустите сервер Valheim за несколько минут: SteamCMD 896660, готовые start_my_server.bat/.sh и Docker, порты UDP 2456–2457, кроссплей и безопасные сохранения.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'valheim',
      'dedicated server',
      'quick start',
      'steamcmd',
      '896660',
      'windows',
      'linux',
      'docker',
      'docker compose',
      'start_my_server.bat',
      'start_my_server.sh',
      '2456',
      '2457',
      '2458',
      'crossplay',
      'join code',
      'password',
      'worlds_local',
      'запуск',
      'сервер',
      'быстрый старт',
      'новичкам',
      'докер',
      'кроссплей',
      'порты',
      'пароль',
      'сохранения',
    ],
    relatedTools: ['start-generator', 'docker-compose', 'world-modifiers', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Valheim — A Guide to Dedicated Servers',
        url: 'https://valheim.com/support/a-guide-to-dedicated-servers',
        note: {
          en: 'Official Iron Gate guide: original start scripts, 2456–2457 ports, crossplay relay (PlayFab), join methods and safe shutdown with Ctrl+C.',
          ru: 'Официальная инструкция Iron Gate: оригинальные скрипты запуска, порты 2456–2457, кроссплей через relay PlayFab, способы входа и остановка через Ctrl+C.',
        },
      },
      {
        label: 'Valheim Wiki — Dedicated servers',
        url: 'https://valheim.weirdgloop.org/w/Dedicated_servers',
        note: {
          en: 'Valheim Wiki reference: ports 2456/2457, crossplay relay details, save paths, SteamCMD commands and required Linux packages.',
          ru: 'Справочник Valheim Wiki: порты 2456/2457, детали кроссплей-relay, пути сохранений, команды SteamCMD и нужные пакеты Linux.',
        },
      },
      {
        label: 'Valheim Wiki — World Modifiers',
        url: 'https://valheim.weirdgloop.org/w/World_Modifiers',
        note: {
          en: 'Modifier and preset values: presets normal, casual, easy, hard, hardcore, immersive, hammer; per-modifier "normal" does not exist.',
          ru: 'Значения пресетов и модификаторов: normal, casual, easy, hard, hardcore, immersive, hammer; значения normal у отдельного модификатора нет.',
        },
      },
      {
        label: 'community-valheim-tools/valheim-server (Docker image)',
        url: 'https://github.com/community-valheim-tools/valheim-server-docker',
        note: {
          en: 'Docker image ghcr.io/community-valheim-tools/valheim-server: env vars, volumes /config and /opt/valheim, stop grace period, backups, 2458/udp note.',
          ru: 'Docker-образ ghcr.io/community-valheim-tools/valheim-server: переменные, тома /config и /opt/valheim, таймаут остановки, бэкапы и примечание про 2458/udp.',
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
    slug: 'valheim-linux-docker-modifiers',
    gameSlug: 'valheim',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    slug: 'zomboid-beginner-quickstart',
    gameSlug: 'project-zomboid',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 10,
    updatedAt: '2026-12-29',
    title: {
      en: 'Project Zomboid Dedicated Server Quick Start: Ready Files for Windows, Docker & Linux',
      ru: 'Быстрый старт сервера Project Zomboid для новичков: готовые файлы для Windows, Docker и Linux',
    },
    summary: {
      en: 'Start a Project Zomboid Build 42.23 server on Windows, Docker or Linux with ready files: servertest.ini, SandboxVars, launchers and UDP 16261–16262.',
      ru: 'Запустите сервер Project Zomboid Build 42.23 на Windows, Docker или Linux с готовыми файлами: servertest.ini, SandboxVars, лаунчеры и порты UDP 16261–16262.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'zomboid',
      'project zomboid',
      'quick start',
      'beginner',
      'build 42',
      '42.23',
      'windows',
      'docker',
      'docker compose',
      'linux',
      'steamcmd',
      '380870',
      'servertest.ini',
      'sandboxvars',
      'start_pz.bat',
      'start_pz.sh',
      'docker-compose.yml',
      '16261',
      '16262',
      'udp',
      'firewall',
      'быстрый старт',
      'для новичков',
      'сервер',
      'запуск',
      'windows',
      'docker',
      'linux',
      'steamcmd',
      'файрвол',
      'сохранения',
    ],
    relatedTools: ['server-ini', 'sandbox-vars', 'ram-calculator'],
    officialLinks: [
      {
        label: 'PZ Wiki — Dedicated Server',
        url: 'https://pzwiki.net/wiki/Dedicated_server',
        note: {
          en: 'SteamCMD install, UDP 16261–16262, the StartServer64.bat memory warning and server file paths.',
          ru: 'Установка через SteamCMD, UDP 16261–16262, предупреждение о памяти StartServer64.bat и пути к файлам сервера.',
        },
      },
      {
        label: 'PZ Wiki — Server Settings',
        url: 'https://pzwiki.net/wiki/Server_settings',
        note: {
          en: 'Build 42 servertest.ini keys and the VERSION = 6 SandboxVars reference with default values.',
          ru: 'Ключи servertest.ini для Build 42 и справочник SandboxVars версии 6 со значениями по умолчанию.',
        },
      },
      {
        label: 'The Indie Stone — Build 42.23 Released',
        url: 'https://projectzomboid.com/blog/news/2026/12/build-42-23-released',
        note: {
          en: 'Stable release of 14 December 2026, multiplayer changes and the removal of the public legacy41 branch.',
          ru: 'Стабильный релиз 14 декабря 2026 года, изменения мультиплеера и закрытие публичной ветки legacy41.',
        },
      },
      {
        label: 'The Indie Stone — Update on Build 41 and ‘back-up’ betas',
        url: 'https://projectzomboid.com/blog/news/2026/12/update-on-build-41-and-back-up-betas',
        note: {
          en: 'How the temporary hidden legacy41backup branch (password UseAtOwnRisk) works.',
          ru: 'Как работает временная скрытая ветка legacy41backup (пароль UseAtOwnRisk).',
        },
      },
      {
        label: 'SteamDB — Project Zomboid Dedicated Server',
        url: 'https://steamdb.info/app/380870/',
        note: {
          en: 'App 380870 branches, builds and depot size.',
          ru: 'Ветки, сборки и размер файлов приложения 380870.',
        },
      },
      {
        label: 'Renegade-Master/zomboid-dedicated-server',
        url: 'https://github.com/Renegade-Master/zomboid-dedicated-server',
        note: {
          en: 'Community Docker image used in the Docker tab; variables and mounts follow its README.',
          ru: 'Docker-образ сообщества из вкладки Docker; переменные и монтирования — по его README.',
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
    slug: 'zomboid-linux-steamcmd-deploy',
    gameSlug: 'project-zomboid',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-29',
    title: {
      en: 'Installing a Project Zomboid Dedicated Server on Linux & Windows (SteamCMD & .bat)',
      ru: 'Установка выделенного сервера Project Zomboid на Linux и Windows через SteamCMD',
    },
    summary: {
      en: 'Install a Project Zomboid Build 42 server on Linux and Windows: size RAM, run SteamCMD, set -Xmx and open UDP 16261–16262 (legacy41 closed).',
      ru: 'Установите сервер Project Zomboid Build 42 на Linux и Windows: расчёт RAM, SteamCMD, -Xmx и порты UDP 16261–16262 (ветка legacy41 закрыта).',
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
          en: 'Official community guide for Build 42 dedicated servers; the public legacy41 branch was removed on 14 December 2026 (temporary hidden legacy41backup uses password UseAtOwnRisk).',
          ru: 'Официальное руководство по выделенному серверу Build 42; публичную ветку legacy41 закрыли 14 декабря 2026 года (временная скрытая legacy41backup — пароль UseAtOwnRisk).',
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
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    slug: 'palworld-beginner-quickstart',
    gameSlug: 'palworld',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 10,
    updatedAt: '2026-12-29',
    title: {
      en: 'Palworld Beginner Quickstart: Dedicated Server on Windows, Docker or Linux',
      ru: 'Palworld для новичков: запуск выделенного сервера на Windows, Docker или Linux',
    },
    summary: {
      en: 'Set up a Palworld 1.1.1 dedicated server on Windows, Docker or Linux: download ready files, open UDP 8211, join by IP and back up saves.',
      ru: 'Запустите выделенный сервер Palworld 1.1.1 на Windows, Docker или Linux: готовые файлы, порт UDP 8211, вход по IP и бэкап сохранений.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'palworld',
      'quick start',
      'beginner',
      'windows',
      'docker',
      'docker compose',
      'linux',
      'steamcmd',
      '2394010',
      '8211',
      '8212',
      'rest api',
      'palworldsettings.ini',
      'start_palworld.bat',
      'start_palworld.sh',
      'docker-compose.yml',
      'backups',
      'thijsvanloef',
      'палворлд',
      'быстрый старт',
      'для новичков',
      'сервер',
      'установка',
      'порты',
      'бэкапы',
      'память',
    ],
    relatedTools: ['server-settings', 'docker-compose', 'ram-calculator', 'rcon-rest-builder'],
    officialLinks: [
      {
        label: 'Palworld — Requirements',
        url: 'https://docs.palworldgame.com/getting-started/requirements/',
        note: {
          en: 'Official RAM, CPU, storage and UDP 8211 port requirements (docs version 1.1.0).',
          ru: 'Официальные требования к RAM, CPU, диску и порту UDP 8211 (документация 1.1.0).',
        },
      },
      {
        label: 'Palworld — Deploy dedicated server',
        url: 'https://docs.palworldgame.com/getting-started/deploy-dedicated-server/',
        note: {
          en: 'Official SteamCMD command: app 2394010 with anonymous login.',
          ru: 'Официальная команда SteamCMD: приложение 2394010 с анонимным входом.',
        },
      },
      {
        label: 'Palworld — Configuration parameters',
        url: 'https://docs.palworldgame.com/settings-and-operation/configuration/',
        note: {
          en: 'PalWorldSettings.ini paths for WindowsServer and LinuxServer, keys, defaults and native backups.',
          ru: 'Пути PalWorldSettings.ini для WindowsServer и LinuxServer, ключи, значения по умолчанию и штатные бэкапы.',
        },
      },
      {
        label: 'Palworld — Arguments',
        url: 'https://docs.palworldgame.com/settings-and-operation/arguments/',
        note: {
          en: 'Launch flags: -port, -publiclobby, PublicPort behavior, and the official note that leaving multithreading flags unset may improve performance in v1.0+.',
          ru: 'Флаги запуска: -port, -publiclobby, поведение PublicPort и официальная пометка, что без флагов многопоточности в v1.0+ производительность может быть выше.',
        },
      },
      {
        label: 'Palworld — REST API',
        url: 'https://docs.palworldgame.com/api/rest-api/palwold-rest-api',
        note: {
          en: 'Basic Auth REST API on http://localhost:8212/v1/api (keep it off the internet).',
          ru: 'REST API с Basic Auth на http://localhost:8212/v1/api (не открывайте в интернет).',
        },
      },
      {
        label: 'Palworld — RCON (Deprecated)',
        url: 'https://docs.palworldgame.com/api/rcon/',
        note: {
          en: 'Official notice that RCON is deprecated and scheduled to stop functioning.',
          ru: 'Официальное уведомление: RCON устарел и будет отключён.',
        },
      },
      {
        label: 'thijsvanloef/palworld-server-docker',
        url: 'https://github.com/thijsvanloef/palworld-server-docker',
        note: {
          en: 'Docker image used in the quickstart: env regenerates PalWorldSettings.ini (DISABLE_GENERATE_SETTINGS=true enables manual INI), volumes, ports and stop_grace_period.',
          ru: 'Docker-образ из быстрого старта: env перегенерирует PalWorldSettings.ini (DISABLE_GENERATE_SETTINGS=true включает ручной INI), тома, порты и stop_grace_period.',
        },
      },
      {
        label: 'Palworld — v1.1.1 Bug fixes (Steam News)',
        url: 'https://store.steampowered.com/news/app/1623730/view/385784326414927033',
        note: {
          en: 'Steam announcement of Palworld v1.1.1, 21 December 2026.',
          ru: 'Анонс Palworld v1.1.1 в Steam от 21 декабря 2026.',
        },
      },
    ],
  },
  {
    slug: 'palworld-linux-steamcmd-docker-deploy',
    gameSlug: 'palworld',
    stage: 1,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-29',
    title: {
      en: 'Deploying a Palworld Dedicated Server on Linux & Windows (SteamCMD, Docker & .bat)',
      ru: 'Запуск выделенного сервера Palworld на Linux и Windows через SteamCMD и Docker',
    },
    summary: {
      en: 'Deploy a Palworld 1.1.1 server on Linux or Windows with SteamCMD, systemd, Docker or .bat, an official helper.sh mount, backups and UDP 8211.',
      ru: 'Запустите сервер Palworld 1.1.1 на Linux или Windows через SteamCMD, systemd, Docker или .bat, официальный helper.sh, бэкапы и UDP 8211.',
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
          en: 'Docker image with SteamCMD updates, env config that regenerates PalWorldSettings.ini (DISABLE_GENERATE_SETTINGS=true for manual INI) and backup helpers.',
          ru: 'Docker-образ с обновлениями через SteamCMD, env-настройкой, перегенерирующей PalWorldSettings.ini (DISABLE_GENERATE_SETTINGS=true для ручного INI), и помощниками для бэкапов.',
        },
      },
      {
        label: 'pocketpairjp/palworld-dedicated-server-docker',
        url: 'https://github.com/pocketpairjp/palworld-dedicated-server-docker',
        note: {
          en: 'Official Palworld Docker image ghcr.io/pocketpairjp/palserver; the sample Compose sets entrypoint /pal/helper.sh and requires mounting helper.sh read-only.',
          ru: 'Официальный Docker-образ Palworld ghcr.io/pocketpairjp/palserver; пример Compose задаёт entrypoint /pal/helper.sh и требует смонтировать helper.sh только для чтения.',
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
    updatedAt: '2026-12-29',
    title: {
      en: 'PalWorldSettings.ini Guide: Rates, Base Limits & RAM Stability',
      ru: 'Настройка PalWorldSettings.ini: рейты, лимиты баз и стабильность RAM',
    },
    summary: {
      en: 'Edit PalWorldSettings.ini 1.1.1 at the right path, keep OptionSettings on one line, set guild bases, building and worker limits and stabilize RAM.',
      ru: 'Настройте PalWorldSettings.ini 1.1.1 по нужному пути, держите OptionSettings в одной строке, задайте лимиты баз, построек и рабочих и стабилизируйте RAM.',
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
    updatedAt: '2026-12-29',
    title: {
      en: 'Palworld Server Administration: REST API (RCON Deprecated) & Auto-Restarts',
      ru: 'Администрирование сервера Palworld: REST API (RCON устарел) и авторестарты',
    },
    summary: {
      en: 'Use the Palworld 1.1.1 REST API (announce, settings, stop, game-data) behind a firewall, avoid deprecated RCON and automate safe restarts.',
      ru: 'Используйте REST API Palworld 1.1.1 (announce, settings, stop, game-data) за файрволом, избегайте устаревшего RCON и настройте безопасные авторестарты.',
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
          en: 'Official REST API authentication and endpoints; POST /save and /stop require no request body.',
          ru: 'Официальная документация REST API: авторизация и методы; POST /save и /stop не требуют тела запроса.',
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
    slug: 'rust-beginner-quickstart',
    gameSlug: 'rust',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 9,
    updatedAt: '2026-12-29',
    title: {
      en: 'Rust Server Quick Start for Beginners: Ready Files for Windows, Docker & Linux',
      ru: 'Быстрый старт сервера Rust для новичков: готовые файлы для Windows, Docker и Linux',
    },
    summary: {
      en: 'Run a Rust server on Windows, Docker or Linux with ready files, SteamCMD app 258550, UDP 28015, server.cfg and a closed RCON port.',
      ru: 'Запустите сервер Rust на Windows, Docker или Linux: готовые файлы, SteamCMD app 258550, порт UDP 28015, server.cfg и закрытый RCON.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'rust',
      'quick start',
      'beginner',
      'windows',
      'docker',
      'docker compose',
      'linux',
      'steamcmd',
      '258550',
      'start_rust.bat',
      'start_rust.sh',
      'server.cfg',
      'docker-compose.yml',
      '28015',
      '28017',
      '28016',
      '28082',
      'rcon',
      'server startup complete',
      'быстрый старт',
      'для новичков',
      'сервер',
      'запуск',
      'windows',
      'docker',
      'linux',
      'файрвол',
      'порты',
      'rcon',
    ],
    relatedTools: ['server-cfg', 'start-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Facepunch Wiki — Creating a Server',
        url: 'https://wiki.facepunch.com/rust/Creating-a-server',
        note: {
          en: 'Requirements, SteamCMD app 258550, launch arguments, server.cfg priority, ports and the first connection.',
          ru: 'Требования, SteamCMD app 258550, аргументы запуска, приоритет server.cfg, порты и первое подключение.',
        },
      },
      {
        label: 'Facepunch Wiki — Useful Console Commands',
        url: 'https://wiki.facepunch.com/rust/useful_commands',
        note: {
          en: 'Server console commands: connect, ownerid, server.writecfg and quit, which saves and closes the server.',
          ru: 'Консольные команды сервера: connect, ownerid, server.writecfg и quit (сохраняет и закрывает сервер).',
        },
      },
      {
        label: 'Facepunch Wiki — Rust+ Server',
        url: 'https://wiki.facepunch.com/rust/rust-companion-server',
        note: {
          en: 'Rust+ companion app port: TCP 28082 by default (game or RCON port + 67), and it must be 10000 or higher.',
          ru: 'Порт приложения Rust+: TCP 28082 по умолчанию (игровой порт или порт RCON + 67), должен быть не ниже 10000.',
        },
      },
      {
        label: 'Facepunch Wiki — Server Wipe Timer',
        url: 'https://wiki.facepunch.com/rust/server-wipe-timer',
        note: {
          en: 'Default wipe schedule: first Thursday of the month at 19:00 London time, aligned with forced wipes.',
          ru: 'Расписание вайпов по умолчанию: первый четверг месяца в 19:00 по Лондону, синхронно с принудительными вайпами.',
        },
      },
      {
        label: 'Facepunch Wiki — Creating a Hidden, Whitelisted Server',
        url: 'https://wiki.facepunch.com/rust/Creating_a_hidden_whitelisted_server',
        note: {
          en: 'Vanilla Rust has no built-in whitelist or join password; the wiki covers hiding the server and Oxide-based whitelisting.',
          ru: 'В ванильном Rust нет встроенного вайтлиста и пароля на вход; вики описывает скрытие сервера и вайтлист через Oxide.',
        },
      },
      {
        label: 'didstopia/rust-server — Docker image',
        url: 'https://github.com/Didstopia/rust-server',
        note: {
          en: 'Docker image didstopia/rust-server used in the Docker tab: environment variables, /steamcmd/rust volume, WebRCON and graceful shutdown.',
          ru: 'Docker-образ didstopia/rust-server для вкладки Docker: переменные окружения, том /steamcmd/rust, WebRCON и корректная остановка.',
        },
      },
    ],
  },
  {
    slug: 'rust-linux-steamcmd-deploy',
    gameSlug: 'rust',
    stage: 1,
    status: 'published',
    readTimeMin: 12,
    updatedAt: '2026-12-29',
    title: {
      en: 'Deploying a Rust Dedicated Server on Linux & Windows (SteamCMD, systemd & .bat)',
      ru: 'Запуск выделенного сервера Rust на Linux и Windows (SteamCMD, systemd и .bat)',
    },
    summary: {
      en: 'Deploy a Rust server on Linux and Windows: SteamCMD app 258550, systemd or .bat, a 12 GB free-RAM minimum for the server process and private WebRCON.',
      ru: 'Запустите сервер Rust на Linux и Windows: SteamCMD app 258550, systemd или .bat, минимум 12 ГБ свободной RAM для сервера и приватный WebRCON.',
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
    updatedAt: '2026-12-29',
    title: {
      en: 'Rust Dedicated Server Config: server.cfg, WebRCON & Wipe Schedule',
      ru: 'Настройка сервера Rust: server.cfg, WebRCON и расписание вайпов',
    },
    summary: {
      en: 'Manage server/<identity>/cfg/server.cfg, open only 28015/udp and 28017/udp, keep WebRCON TCP 28016 private (localhost/SSH), tune decay and plan wipes.',
      ru: 'Управляйте server/<identity>/cfg/server.cfg, откройте только 28015/udp и 28017/udp, держите WebRCON 28016 приватным (localhost/SSH), настройте decay и вайпы.',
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
    slug: 'enshrouded-beginner-quickstart',
    gameSlug: 'enshrouded',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 6,
    updatedAt: '2026-12-29',
    title: {
      en: 'Enshrouded Dedicated Server Quick Start: Windows & Docker',
      ru: 'Быстрый старт сервера Enshrouded: Windows и Docker',
    },
    summary: {
      en: 'Set up an Enshrouded dedicated server on Windows or Docker: SteamCMD app 2278520, UDP 15637, enshrouded_server.json and joining friends.',
      ru: 'Запустите сервер Enshrouded на Windows или в Docker: SteamCMD app 2278520, UDP 15637, настройка enshrouded_server.json и подключение друзей.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'enshrouded',
      'dedicated server',
      'quick start',
      'windows',
      'docker',
      'docker compose',
      'steamcmd',
      '2278520',
      '15637',
      'enshrouded_server.json',
      'userGroups',
      'proton',
      'wine',
      'быстрый старт',
      'сервер',
      'установка',
      'windows',
      'докер',
      'steamcmd',
      'порт',
      'файрвол',
      'новичкам',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Enshrouded Help Center — Dedicated Server Installation on Steam',
        url: 'https://enshrouded.zendesk.com/hc/en-us/articles/16051370691485-Dedicated-Server-Installation-on-Steam',
        note: {
          en: 'Official Steam Tools installation, running enshrouded_server.exe directly, and the note that only Windows is supported for now.',
          ru: 'Официальная установка через раздел «Инструменты» Steam, запуск enshrouded_server.exe напрямую и пометка, что сейчас поддерживается только Windows.',
        },
      },
      {
        label: 'Enshrouded Help Center — Dedicated Server Configuration',
        url: 'https://enshrouded.zendesk.com/hc/en-us/articles/16055441447709-Dedicated-Server-Configuration',
        note: {
          en: 'Official enshrouded_server.json core keys: name, saveDirectory, logDirectory, ip, queryPort 15637, slotCount 16.',
          ru: 'Официальные основные ключи enshrouded_server.json: name, saveDirectory, logDirectory, ip, queryPort 15637, slotCount 16.',
        },
      },
      {
        label: 'Enshrouded Help Center — Server Gameplay Settings',
        url: 'https://enshrouded.zendesk.com/hc/en-us/articles/20453241249821-Server-Gameplay-Settings',
        note: {
          en: 'Difficulty presets, Custom multipliers, nanosecond day/night durations and the default server JSON.',
          ru: 'Пресеты сложности, множители Custom, длительность дня и ночи в наносекундах и стандартный JSON сервера.',
        },
      },
      {
        label: 'Enshrouded Help Center — Server Roles Configuration',
        url: 'https://enshrouded.zendesk.com/hc/en-us/articles/19191581489309-Server-Roles-Configuration',
        note: {
          en: 'How userGroups, role passwords, permissions and reservedSlots work on a dedicated server.',
          ru: 'Как работают userGroups, пароли ролей, права и reservedSlots на выделенном сервере.',
        },
      },
      {
        label: 'Enshrouded Help Center — Dedicated Server FAQ',
        url: 'https://enshrouded.zendesk.com/hc/en-us/articles/16056312924957-Dedicated-Server-FAQ',
        note: {
          en: 'Port 15637, IPv4-only networking, save every 5 minutes, the HostOnline readiness line and how to join a server.',
          ru: 'Порт 15637, только IPv4, сохранение раз в 5 минут, строка готовности HostOnline и способы подключения к серверу.',
        },
      },
      {
        label: 'Enshrouded Help Center — Recommended Server Specifications',
        url: 'https://enshrouded.zendesk.com/hc/en-us/articles/16055628734109-Recommended-Server-Specifications',
        note: {
          en: 'Official server recommendations: 6 cores/16 GB RAM/30 GB SSD for 4–6 players, 8 cores for 16 players, 2 Mbit/s upload per player.',
          ru: 'Официальные рекомендации: 6 ядер/16 ГБ RAM/30 ГБ SSD для 4–6 игроков, 8 ядер для 16 игроков, 2 Мбит/с отдачи на игрока.',
        },
      },
      {
        label: 'mornedhels/enshrouded-server (Docker image)',
        url: 'https://github.com/mornedhels/enshrouded-server',
        note: {
          en: 'Docker image used in the guide: environment variables, volume /opt/enshrouded, UDP 15637, PUID/PGID 4711 and supervisor update/backup commands.',
          ru: 'Docker-образ из гайда: переменные окружения, том /opt/enshrouded, UDP 15637, PUID/PGID 4711 и команды supervisor для обновлений и бэкапов.',
        },
      },
      {
        label: 'SteamDB — Enshrouded Dedicated Server',
        url: 'https://steamdb.info/app/2278520/',
        note: {
          en: 'Steam App ID 2278520: free Tool, Windows-only, parent game 1203620.',
          ru: 'Steam App ID 2278520: бесплатный инструмент, только Windows, родительская игра 1203620.',
        },
      },
      {
        label: 'Enshrouded — Official FAQ (Linux hosting note)',
        url: 'https://enshrouded.com/FAQ',
        note: {
          en: 'Keen Games: dedicated servers on Linux currently need a Windows emulator; native Linux support is planned for later.',
          ru: 'Keen Games: на Linux выделенному серверу сейчас нужен Windows-эмулятор; нативная поддержка Linux запланирована на будущее.',
        },
      },
    ],
  },
  {
    slug: 'enshrouded-dedicated-server-setup',
    gameSlug: 'enshrouded',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    slug: 'v-rising-beginner-quickstart',
    gameSlug: 'v-rising',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 10,
    updatedAt: '2026-12-29',
    title: {
      en: 'V Rising Dedicated Server Quick Start for Beginners: Ready Files for Windows & Docker',
      ru: 'Быстрый старт сервера V Rising для новичков: готовые файлы для Windows и Docker',
    },
    summary: {
      en: 'Start a V Rising 1.1 server on Windows or Docker with ready files: ServerHostSettings.json, start_vrising.bat, ports 9876-9877 and SteamCMD.',
      ru: 'Быстрый старт сервера V Rising 1.1 на Windows или в Docker: готовые файлы, ServerHostSettings.json, start_vrising.bat, порты UDP 9876–9877 и SteamCMD.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      'v rising',
      'v-rising',
      'quick start',
      'beginner',
      'windows',
      'docker',
      'docker compose',
      'linux',
      'steamcmd',
      '1829350',
      'ServerHostSettings.json',
      'ServerGameSettings.json',
      'start_vrising.bat',
      'docker-compose.yml',
      '9876',
      '9877',
      'rcon',
      '25575',
      'persistentDataPath',
      'save-data',
      'persistentdata',
      'udp',
      'firewall',
      'быстрый старт',
      'для новичков',
      'сервер',
      'запуск',
      'файрвол',
      'сохранения',
      'v rising',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: 'Stunlock Studios — V Rising 1.1.x PC Dedicated Server Instructions',
        url: 'https://github.com/StunlockStudios/vrising-dedicated-server-instructions/blob/master/1.1.x-pc/INSTRUCTIONS.md',
        note: {
          en: 'Official 1.1.x instructions: App ID 1829350, Windows-only server, -persistentDataPath, ServerHostSettings.json keys, RCON commands and backups.',
          ru: 'Официальная инструкция 1.1.x: App ID 1829350, сервер только для Windows, -persistentDataPath, ключи ServerHostSettings.json, команды RCON и бэкапы.',
        },
      },
      {
        label: 'TrueOsiris/docker-vrising',
        url: 'https://github.com/TrueOsiris/docker-vrising',
        note: {
          en: 'Docker image trueosiris/vrising with Wine, entrypoint fix, volumes, ports, SERVERNAME/GAMEPORT/QUERYPORT and HOST_SETTINGS_*/GAME_SETTINGS_* variables.',
          ru: 'Docker-образ trueosiris/vrising с Wine, исправлением entrypoint, томами, портами, переменными SERVERNAME/GAMEPORT/QUERYPORT и HOST_SETTINGS_*/GAME_SETTINGS_*.',
        },
      },
      {
        label: 'Stunlock Blog — V Rising 1.1 Patch Notes',
        url: 'https://blog.stunlock.com/v-rising-1-1-patch-notes/',
        note: {
          en: 'Official 1.1 update notes: new server settings, Oakveil, and why server and clients must match versions.',
          ru: 'Официальные заметки обновления 1.1: новые настройки сервера, Oakveil и причина, почему версии сервера и клиентов должны совпадать.',
        },
      },
      {
        label: 'V Rising — Steam Store Page',
        url: 'https://store.steampowered.com/app/1604030/V_Rising/',
        note: {
          en: 'Client Steam App ID 1604030 (used via steam_appid.txt); the dedicated server tool is App ID 1829350.',
          ru: 'Steam App ID клиента 1604030 (используется через steam_appid.txt); инструмент выделенного сервера — App ID 1829350.',
        },
      },
    ],
  },
  {
    slug: 'v-rising-dedicated-server-setup',
    gameSlug: 'v-rising',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    slug: 'seven-days-to-die-beginner-quickstart',
    gameSlug: '7-days-to-die',
    stage: 1,
    isQuickstart: true,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-29',
    title: {
      en: '7 Days to Die V3.5 Quick Start for Beginners: Ready Files for Windows, Docker & Linux',
      ru: 'Быстрый старт сервера 7 Days to Die V3.5 для новичков: готовые файлы для Windows, Docker и Linux',
    },
    summary: {
      en: 'Launch a 7 Days to Die V3.5 dedicated server on Windows, Linux or Docker: SteamCMD app 294420, serverconfig.xml, ports 26900–26903 and SandboxCode.',
      ru: 'Запустите выделенный сервер 7 Days to Die V3.5 на Windows, Linux или в Docker: SteamCMD 294420, serverconfig.xml, порты 26900–26903 и SandboxCode.',
    },
    tag: { en: 'Quick Start', ru: 'Для новичков' },
    keywords: [
      '7 days to die',
      '7 days to die v3.5',
      '7-days-to-die',
      '7dtd',
      'quick start',
      'dedicated server',
      'steamcmd',
      '294420',
      'serverconfig.xml',
      'sandboxcode',
      '26900',
      '26901',
      '26903',
      'docker',
      'windows',
      'linux',
      'firewall',
      'ufw',
      'saves',
      'backup',
      'быстрый старт',
      'сервер',
      'новичкам',
      'docker',
      'порты',
      'файрвол',
      'сохранения',
      'бэкап',
    ],
    relatedTools: ['config-generator', 'start-script-generator', 'ram-calculator'],
    officialLinks: [
      {
        label: '7 Days to Die — V3.5.0 Stable',
        url: 'https://7daystodie.com/v3-5-0-stable/',
        note: {
          en: 'Official release notes for the current stable build (9 December 2026).',
          ru: 'Официальные примечания к текущей стабильной сборке (9 декабря 2026).',
        },
      },
      {
        label: '7 Days to Die — V3.0 Dead Hot Summer Release Notes',
        url: 'https://7daystodie.com/v3-0-dead-hot-summer-release-notes/',
        note: {
          en: 'Introduces SandboxCode (default AAAJABJACJADJARFBNC) and lists the legacy serverconfig.xml properties removed in V3.0.',
          ru: 'Представляет SandboxCode (по умолчанию AAAJABJACJADJARFBNC) и перечисляет старые свойства serverconfig.xml, удалённые в V3.0.',
        },
      },
      {
        label: 'The Fun Pimps Forum — SUPPORT FAQ: server requirements and ports',
        url: 'https://community.thefunpimps.com/threads/support-faq-information-and-common-solutions.3998/post-47970',
        note: {
          en: 'Official forum reference: dedicated server RAM/disk/upload requirements and the port table (TCP 26900, UDP 26900–26903).',
          ru: 'Официальный форум: требования к RAM, диску и каналу выделенного сервера и таблица портов (TCP 26900, UDP 26900–26903).',
        },
      },
      {
        label: 'vinanrra/7dtd-server — Docker image documentation',
        url: 'https://github.com/vinanrra/Docker-7DaysToDie',
        note: {
          en: 'Environment variables, volumes, START_MODE update flow and sdtdserver.xml for the vinanrra/7dtd-server image.',
          ru: 'Переменные окружения, тома, обновление через START_MODE и файл sdtdserver.xml для образа vinanrra/7dtd-server.',
        },
      },
      {
        label: 'SteamDB — 7 Days to Die Dedicated Server (App ID 294420)',
        url: 'https://steamdb.info/app/294420/',
        note: {
          en: 'App ID 294420, build history and branch tracking (page may block automated checks).',
          ru: 'App ID 294420, история сборок и ветки (страница может блокировать автоматические проверки).',
        },
      },
    ],
  },
  {
    slug: 'seven-days-to-die-dedicated-server-setup',
    gameSlug: '7-days-to-die',
    stage: 1,
    status: 'published',
    readTimeMin: 11,
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-29',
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
    updatedAt: '2026-12-30',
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
    updatedAt: '2026-12-30',
    title: {
      en: 'How to Host a Kenshi Multiplayer Dedicated Server with MeitouClient on Linux & Windows',
      ru: 'Как запустить выделенный сервер Kenshi на MeitouClient на Linux и Windows',
    },
    summary: {
      en: 'Set up a Kenshi server with MeitouClient 0.59.2 on Docker, Windows or Linux: copy Kenshi, open UDP 27015, configure meitou.server.json and update safely.',
      ru: 'Запустите сервер Kenshi на MeitouClient 0.59.2 в Docker, Windows или Linux: откройте UDP 27015, настройте meitou.server.json и обновляйте без потери сохранений.',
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
    updatedAt: '2026-12-30',
    title: {
      en: 'Kenshi meitou.server.json Settings Explained: Ports, RCON & Admin',
      ru: 'Настройка meitou.server.json для сервера Kenshi: порты, RCON и админка',
    },
    summary: {
      en: 'Configure meitou.server.json for Kenshi 0.59.2: network, world and Clans/Co-op keys, switch types, secrets, RCON commands and the web admin dashboard.',
      ru: 'Настройте meitou.server.json для Kenshi 0.59.2: сеть, мир и лимиты Clans/Co-op, типы переключателей, секреты, RCON-команды и веб-админку.',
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
    updatedAt: '2026-12-30',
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
