export type KenshiTransport = 'udp' | 'tcp';
export type KenshiPlayerMode = 'clans' | 'coop';

export interface KenshiServerConfig {
  /* Server & Network */
  serverName: string;
  listen: number;
  listenBind: string;
  transport: KenshiTransport;
  playerMode: KenshiPlayerMode;
  maxPlayers: number;
  joinRate: number;
  maxQueue: number;
  public: boolean;
  publicHost: string;
  publicPort: number;
  pauseWhenEmpty: boolean;
  releaseNormalSeconds: number;
  hideSpeedVoters: boolean;

  /* Gameplay & World */
  motd: string;
  discordUrl: string;
  kofiUrl: string;
  localPatrols: boolean;
  spawnTowns: string;
  startStats: string;
  noOfflineBreakIns: boolean;
  freezeOffline: boolean;
  noOfflineRaids: boolean;
  noOfflineWar: boolean;
  charactersPerPlayer: number;
  coopFactionSize: number;
  coopSquadSize: number;
  coopMaxSquads: number;
  maxHousesPerTown: number;
  bossAttackSlots: number;
  combatData: boolean;

  /* Upkeep & Rent */
  outpostUpkeep: string;
  townPropertyUpkeep: number;
  offlineUpkeep: boolean;
  noOfflineRent: boolean;
  rentGraceHours: number;
  realDayBilling: boolean;

  /* Admin, RCON & Web Dashboard (file-only secrets) */
  adminPassword: string;
  adminPort: number;
  adminBind: string;
  rconPassword: string;
  rconPort: number;
  rconBind: string;
  hostToken: string;
  serverPassword: string;
  pluginsDir: string;
  ticketWebhook: string;
  moderationWebhook: string;
}

export const KENSHI_CONFIG_LIMITS = {
  port: { min: 1, max: 65535 },
  maxPlayers: { min: 0, max: 500 },
  joinRate: { min: 0, max: 50 },
  maxQueue: { min: 0, max: 500 },
  charactersPerPlayer: { min: 1, max: 2048 },
  coopFactionSize: { min: 1, max: 2048 },
  coopSquadSize: { min: 1, max: 2048 },
  coopMaxSquads: { min: 1, max: 2048 },
  maxHousesPerTown: { min: 0, max: 1000 },
  bossAttackSlots: { min: 0, max: 5 },
  townPropertyUpkeep: { min: 0, max: 100 },
  rentGraceHours: { min: 0, max: 2400 },
  releaseNormalSeconds: { min: 1, max: 3600 },
} as const;

export const KENSHI_TRANSPORT_OPTIONS: readonly KenshiTransport[] = ['udp', 'tcp'];

export const KENSHI_PLAYER_MODE_OPTIONS: readonly KenshiPlayerMode[] = ['clans', 'coop'];

export const KENSHI_OUTPOST_UPKEEP_DEFAULT_CLANS = '250,500,1000,2000';

export function getDefaultKenshiServerConfig(): KenshiServerConfig {
  return {
    serverName: 'SrvCraft Kenshi',
    listen: 27015,
    listenBind: '',
    transport: 'udp',
    playerMode: 'clans',
    maxPlayers: 8,
    joinRate: 2,
    maxQueue: 64,
    public: false,
    publicHost: '',
    publicPort: 27015,
    pauseWhenEmpty: false,
    releaseNormalSeconds: 30,
    hideSpeedVoters: false,
    motd: 'Welcome to SrvCraft Kenshi!',
    discordUrl: '',
    kofiUrl: '',
    localPatrols: true,
    spawnTowns: '',
    startStats: '',
    noOfflineBreakIns: true,
    freezeOffline: false,
    noOfflineRaids: true,
    noOfflineWar: false,
    charactersPerPlayer: 10,
    coopFactionSize: 30,
    coopSquadSize: 20,
    coopMaxSquads: 10,
    maxHousesPerTown: 1,
    bossAttackSlots: 1,
    combatData: false,
    outpostUpkeep: KENSHI_OUTPOST_UPKEEP_DEFAULT_CLANS,
    townPropertyUpkeep: 2,
    offlineUpkeep: false,
    noOfflineRent: false,
    rentGraceHours: 24,
    realDayBilling: false,
    adminPassword: '',
    adminPort: 8080,
    adminBind: '',
    rconPassword: '',
    rconPort: 27020,
    rconBind: '',
    hostToken: '',
    serverPassword: '',
    pluginsDir: '',
    ticketWebhook: '',
    moderationWebhook: '',
  };
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function sanitizeSecret(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]+/g, '').trim();
}

function isValidDnsName(value: string): boolean {
  if (!value || value.length > 253 || !value.includes('.')) return false;
  if (/^[0-9.]+$/.test(value)) return false;
  const labels = value.split('.');
  if (labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return false;
  const suffix = labels[labels.length - 1].toLowerCase();
  if (suffix === 'local' || suffix === 'localhost' || suffix === 'internal') return false;
  return /[a-z]/.test(suffix);
}

function sanitizeOutpostUpkeep(value: string, fallback: string): string {
  const cleaned = sanitizeText(value).replace(/\s+/g, '');
  if (!cleaned) return fallback;
  if (cleaned === '0') return '0';
  const parts = cleaned.split(',');
  if (
    parts.length === 4 &&
    parts.every((part) => /^\d+$/.test(part) && Number(part) <= 2147483647)
  ) {
    return parts.join(',');
  }
  return fallback;
}

function sanitizeStartStats(value: string): string {
  const cleaned = sanitizeText(value).replace(/\s+/g, '');
  return /^(?:[1-9]\d?|100)(?:-(?:[1-9]\d?|100))?$/.test(cleaned) ? cleaned : '';
}

function isDiscordWebhook(value: string): boolean {
  return /^https:\/\/discord\.com\/api\/webhooks\/\d{1,20}\/[A-Za-z0-9_-]{1,256}$/.test(value);
}

/* Mirrors MotdLinks.TryParseHttps in MeitouClient v0.61.0 (HTTPS, default port, no credentials, <=256 chars). */
function parseMotdHttpsUrl(value: string): URL | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 256 || /[\u0000-\u001F\u007F\s]/.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function hasNonEmptySegment(pathname: string, prefix: string): boolean {
  if (!pathname.toLowerCase().startsWith(prefix.toLowerCase())) return false;
  return pathname.slice(prefix.length).replace(/^\/+|\/+$/g, '').length > 0;
}

/* Mirrors MotdLinks.TryNormalizeDiscord in MeitouClient v0.61.0. */
function sanitizeDiscordInviteUrl(value: string): string {
  const url = parseMotdHttpsUrl(value);
  if (!url) return '';
  const host = url.hostname.toLowerCase();
  const isDiscordGg = host === 'discord.gg' || host === 'www.discord.gg';
  const isDiscordInviteHost =
    host === 'discord.com' ||
    host === 'www.discord.com' ||
    host === 'discordapp.com' ||
    host === 'www.discordapp.com';
  const valid = isDiscordGg
    ? hasNonEmptySegment(url.pathname, '/')
    : isDiscordInviteHost && hasNonEmptySegment(url.pathname, '/invite/');
  return valid ? url.href : '';
}

/* Mirrors MotdLinks.TryNormalizeKofi in MeitouClient v0.61.0. */
function sanitizeKofiUrl(value: string): string {
  const url = parseMotdHttpsUrl(value);
  if (!url) return '';
  const host = url.hostname.toLowerCase();
  if (host !== 'ko-fi.com' && host !== 'www.ko-fi.com') return '';
  return hasNonEmptySegment(url.pathname, '/') ? url.href : '';
}

/**
 * Serializes a strict `meitou.server.json` using only keys accepted by
 * `ServerConfigFile.Options` (camelCase of the server launch options) and the
 * file-only secret keys (`adminPassword`, `rconPassword`, `hostToken`,
 * `serverPassword`, `chatTranslationKey`). Empty secrets and optional keys are
 * omitted; `adminPort` and `rconPort` are always written so they still apply
 * when the password is supplied through `MEITOU_ADMIN_PASSWORD` /
 * `MEITOU_RCON_PASSWORD`. `--public` only works with UDP, so `public` (and
 * therefore `publicHost`/`publicPort`) is forced off for TCP transport.
 */
export function serializeKenshiServerConfig(config: KenshiServerConfig): string {
  const serverName = sanitizeText(config.serverName).slice(0, 48) || 'SrvCraft Kenshi';
  const listen = clampInt(
    config.listen,
    KENSHI_CONFIG_LIMITS.port.min,
    KENSHI_CONFIG_LIMITS.port.max,
    27015,
  );
  const transport = KENSHI_TRANSPORT_OPTIONS.includes(config.transport)
    ? config.transport
    : 'udp';
  const output: Record<string, string | number | boolean> = {
    serverName,
    listen,
  };

  const listenBind = sanitizeText(config.listenBind);
  if (listenBind) output.listenBind = listenBind;

  output.transport = transport;
  const playerMode = KENSHI_PLAYER_MODE_OPTIONS.includes(config.playerMode)
    ? config.playerMode
    : 'clans';
  output.playerMode = playerMode;
  output.maxPlayers = clampInt(
    config.maxPlayers,
    KENSHI_CONFIG_LIMITS.maxPlayers.min,
    KENSHI_CONFIG_LIMITS.maxPlayers.max,
    8,
  );
  output.joinRate = clampInt(
    config.joinRate,
    KENSHI_CONFIG_LIMITS.joinRate.min,
    KENSHI_CONFIG_LIMITS.joinRate.max,
    2,
  );
  output.maxQueue = clampInt(
    config.maxQueue,
    KENSHI_CONFIG_LIMITS.maxQueue.min,
    KENSHI_CONFIG_LIMITS.maxQueue.max,
    64,
  );
  const isPublic = transport === 'udp' && Boolean(config.public);
  output.public = isPublic;

  if (isPublic) {
    const publicHost = sanitizeText(config.publicHost).replace(/\.$/, '').toLowerCase();
    if (publicHost && isValidDnsName(publicHost)) output.publicHost = publicHost;
    output.publicPort = clampInt(
      config.publicPort,
      KENSHI_CONFIG_LIMITS.port.min,
      KENSHI_CONFIG_LIMITS.port.max,
      listen,
    );
  }

  output.pauseWhenEmpty = Boolean(config.pauseWhenEmpty);
  const releaseNormalSeconds = clampInt(
    config.releaseNormalSeconds,
    KENSHI_CONFIG_LIMITS.releaseNormalSeconds.min,
    KENSHI_CONFIG_LIMITS.releaseNormalSeconds.max,
    30,
  );
  if (releaseNormalSeconds !== 30) output.releaseNormalSeconds = releaseNormalSeconds;
  if (playerMode === 'clans' && config.hideSpeedVoters) output.hideSpeedVoters = true;

  output.motd = sanitizeText(config.motd);
  const discordUrl = sanitizeDiscordInviteUrl(sanitizeSecret(config.discordUrl));
  if (discordUrl) output.discordUrl = discordUrl;
  const kofiUrl = sanitizeKofiUrl(sanitizeSecret(config.kofiUrl));
  if (kofiUrl) output.kofiUrl = kofiUrl;
  output.localPatrols = Boolean(config.localPatrols);

  const spawnTowns = sanitizeText(config.spawnTowns);
  if (spawnTowns) output.spawnTowns = spawnTowns;

  const startStats = sanitizeStartStats(config.startStats);
  if (startStats) output.startStats = startStats;

  output.noOfflineBreakIns = Boolean(config.noOfflineBreakIns);
  output.freezeOffline = Boolean(config.freezeOffline);
  output.noOfflineRaids = Boolean(config.noOfflineRaids);
  output.noOfflineWar = Boolean(config.noOfflineWar);
  output.combatData = Boolean(config.combatData);
  if (playerMode === 'clans') {
    output.charactersPerPlayer = clampInt(
      config.charactersPerPlayer,
      KENSHI_CONFIG_LIMITS.charactersPerPlayer.min,
      KENSHI_CONFIG_LIMITS.charactersPerPlayer.max,
      10,
    );
    output.maxHousesPerTown = clampInt(
      config.maxHousesPerTown,
      KENSHI_CONFIG_LIMITS.maxHousesPerTown.min,
      KENSHI_CONFIG_LIMITS.maxHousesPerTown.max,
      1,
    );
  } else {
    output.coopFactionSize = clampInt(
      config.coopFactionSize,
      KENSHI_CONFIG_LIMITS.coopFactionSize.min,
      KENSHI_CONFIG_LIMITS.coopFactionSize.max,
      30,
    );
  }
  output.coopSquadSize = clampInt(
    config.coopSquadSize,
    KENSHI_CONFIG_LIMITS.coopSquadSize.min,
    KENSHI_CONFIG_LIMITS.coopSquadSize.max,
    20,
  );
  output.coopMaxSquads = clampInt(
    config.coopMaxSquads,
    KENSHI_CONFIG_LIMITS.coopMaxSquads.min,
    KENSHI_CONFIG_LIMITS.coopMaxSquads.max,
    10,
  );
  output.bossAttackSlots = clampInt(
    config.bossAttackSlots,
    KENSHI_CONFIG_LIMITS.bossAttackSlots.min,
    KENSHI_CONFIG_LIMITS.bossAttackSlots.max,
    playerMode === 'clans' ? 1 : 0,
  );

  output.outpostUpkeep = sanitizeOutpostUpkeep(
    config.outpostUpkeep,
    playerMode === 'clans' ? KENSHI_OUTPOST_UPKEEP_DEFAULT_CLANS : '0',
  );
  output.townPropertyUpkeep = clampInt(
    config.townPropertyUpkeep,
    KENSHI_CONFIG_LIMITS.townPropertyUpkeep.min,
    KENSHI_CONFIG_LIMITS.townPropertyUpkeep.max,
    playerMode === 'clans' ? 2 : 0,
  );
  output.offlineUpkeep = Boolean(config.offlineUpkeep);
  output.noOfflineRent = Boolean(config.noOfflineRent);
  output.rentGraceHours = clampInt(
    config.rentGraceHours,
    KENSHI_CONFIG_LIMITS.rentGraceHours.min,
    KENSHI_CONFIG_LIMITS.rentGraceHours.max,
    24,
  );
  output.realDayBilling = Boolean(config.realDayBilling);

  const adminPassword = sanitizeSecret(config.adminPassword);
  if (adminPassword) output.adminPassword = adminPassword;
  output.adminPort = clampInt(
    config.adminPort,
    KENSHI_CONFIG_LIMITS.port.min,
    KENSHI_CONFIG_LIMITS.port.max,
    8080,
  );
  const adminBind = sanitizeText(config.adminBind);
  if (adminBind) output.adminBind = adminBind;

  const rconPassword = sanitizeSecret(config.rconPassword);
  if (rconPassword) output.rconPassword = rconPassword;
  output.rconPort = clampInt(
    config.rconPort,
    KENSHI_CONFIG_LIMITS.port.min,
    KENSHI_CONFIG_LIMITS.port.max,
    27020,
  );
  const rconBind = sanitizeText(config.rconBind);
  if (rconBind) output.rconBind = rconBind;

  const hostToken = sanitizeSecret(config.hostToken);
  if (hostToken) output.hostToken = hostToken;

  const serverPassword = sanitizeSecret(config.serverPassword);
  if (serverPassword) output.serverPassword = serverPassword;

  const pluginsDir = sanitizeText(config.pluginsDir);
  if (pluginsDir) output.pluginsDir = pluginsDir;

  const ticketWebhook = sanitizeSecret(config.ticketWebhook);
  if (ticketWebhook && isDiscordWebhook(ticketWebhook)) output.ticketWebhook = ticketWebhook;

  const moderationWebhook = sanitizeSecret(config.moderationWebhook);
  if (
    moderationWebhook &&
    (moderationWebhook === 'outbox' || isDiscordWebhook(moderationWebhook))
  ) {
    output.moderationWebhook = moderationWebhook;
  }

  return JSON.stringify(output, null, 2);
}
