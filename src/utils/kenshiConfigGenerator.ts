export type KenshiTransport = 'udp' | 'tcp';
export type KenshiPlayerMode = 'clans' | 'coop';

export interface KenshiServerConfig {
  /* Server & Network */
  serverName: string;
  listen: number;
  transport: KenshiTransport;
  playerMode: KenshiPlayerMode;
  maxPlayers: number;
  public: boolean;
  publicPort: number;
  pauseWhenEmpty: boolean;

  /* World & Spawns */
  spawnTowns: string;

  /* Offline Protection & PvP */
  noOfflineBreakIns: boolean;
  freezeOffline: boolean;
  noOfflineRaids: boolean;
  noOfflineWar: boolean;
  offlineCagesOpen: boolean;
  mutualWar: boolean;
  pvpZone: string;

  /* Squad & Base Limits */
  charactersPerPlayer: number;
  maxHousesPerTown: number;
  coopFactionSize: number;
  coopSquadSize: number;
  coopMaxSquads: number;

  /* Respawn, Loot & Economy */
  vendorRespawn: boolean;
  dailyRestock: boolean;
  perPlayerVendorCats: boolean;
  learnInPlace: boolean;
  realDayBilling: boolean;
  bossRespawn: number;
  bossRegear: number;
  nestRespawn: number;
  lootRespawn: number;
  uniqueRespawn: number;
  blueprintRecovery: number;
  outpostUpkeep: string;
  townPropertyUpkeep: number;

  /* Chat, Voice & QoL */
  motd: string;
  noVoice: boolean;
  voiceRadius: number;
  chatLocalRadius: number;
  noCameraLeash: boolean;
  sparringXp: number;
  interactionTime: number;
  playerQuicksaves: boolean;

  /* Admin, RCON & Web Dashboard (file-only secrets) */
  adminPassword: string;
  adminPort: number;
  rconPassword: string;
  rconPort: number;
  hostToken: string;
  serverPassword: string;
}

export const KENSHI_CONFIG_LIMITS = {
  port: { min: 1, max: 65535 },
  maxPlayers: { min: 0, max: 200 },
  charactersPerPlayer: { min: 1, max: 2048 },
  maxHousesPerTown: { min: 0, max: 1000 },
  coopSize: { min: 1, max: 2048 },
  respawnHours: { min: 0, max: 8760 },
  blueprintRecovery: { min: 0, max: 60 },
  townPropertyUpkeep: { min: 0, max: 100 },
  radius: { min: 1, max: 100000 },
  sparringXp: { min: 0, max: 10 },
  interactionTime: { min: 0.1, max: 100 },
} as const;

export const KENSHI_TRANSPORT_OPTIONS: readonly KenshiTransport[] = ['udp', 'tcp'];

export const KENSHI_PLAYER_MODE_OPTIONS: readonly KenshiPlayerMode[] = ['clans', 'coop'];

export function getDefaultKenshiServerConfig(): KenshiServerConfig {
  return {
    serverName: 'SrvCraft Kenshi',
    listen: 27015,
    transport: 'udp',
    playerMode: 'clans',
    maxPlayers: 8,
    public: false,
    publicPort: 27015,
    pauseWhenEmpty: false,
    spawnTowns: '',
    noOfflineBreakIns: true,
    freezeOffline: false,
    noOfflineRaids: false,
    noOfflineWar: false,
    offlineCagesOpen: false,
    mutualWar: false,
    pvpZone: 'Bast',
    charactersPerPlayer: 10,
    maxHousesPerTown: 1,
    coopFactionSize: 30,
    coopSquadSize: 20,
    coopMaxSquads: 10,
    vendorRespawn: false,
    dailyRestock: false,
    perPlayerVendorCats: false,
    learnInPlace: false,
    realDayBilling: false,
    bossRespawn: 0,
    bossRegear: 72,
    nestRespawn: 0,
    lootRespawn: 0,
    uniqueRespawn: 0,
    blueprintRecovery: 0,
    outpostUpkeep: '0',
    townPropertyUpkeep: 2,
    motd: 'Welcome to SrvCraft Kenshi!',
    noVoice: false,
    voiceRadius: 2250,
    chatLocalRadius: 2250,
    noCameraLeash: false,
    sparringXp: 0.5,
    interactionTime: 1,
    playerQuicksaves: false,
    adminPassword: '',
    adminPort: 8080,
    rconPassword: '',
    rconPort: 27020,
    hostToken: '',
    serverPassword: '',
  };
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampDecimal(
  value: number,
  min: number,
  max: number,
  fallback: number,
  decimals = 2,
): number {
  if (!Number.isFinite(value)) return fallback;
  const factor = 10 ** decimals;
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * factor) / factor;
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function sanitizeSecret(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]+/g, '').trim();
}

function sanitizePvpZone(value: string): string {
  const zone = sanitizeText(value).slice(0, 200);
  return zone || 'Bast';
}

function sanitizeOutpostUpkeep(value: string): string {
  const text = sanitizeText(value);
  if (!text) return '0';
  const parts = text.split(',').map((part) => part.trim());
  if (parts.length !== 4 || parts.some((part) => !/^\d+$/.test(part))) return '0';
  const normalized = parts.map((part) => String(Number(part)));
  return normalized.every((part) => part === '0') ? '0' : normalized.join(',');
}

/**
 * Serializes a strict `meitou.server.json` using only keys accepted by
 * `ServerConfigFile.Options` (camelCase of the server launch options) and the
 * file-only secret keys (`adminPassword`, `rconPassword`, `hostToken`,
 * `serverPassword`). Empty secrets and optional keys are omitted.
 */
export function serializeKenshiServerConfig(config: KenshiServerConfig): string {
  const serverName = sanitizeText(config.serverName).slice(0, 48) || 'SrvCraft Kenshi';
  const listen = clampInt(
    config.listen,
    KENSHI_CONFIG_LIMITS.port.min,
    KENSHI_CONFIG_LIMITS.port.max,
    27015,
  );
  const output: Record<string, string | number | boolean> = {
    serverName,
    listen,
    transport: KENSHI_TRANSPORT_OPTIONS.includes(config.transport) ? config.transport : 'udp',
    playerMode: KENSHI_PLAYER_MODE_OPTIONS.includes(config.playerMode) ? config.playerMode : 'clans',
    maxPlayers: clampInt(
      config.maxPlayers,
      KENSHI_CONFIG_LIMITS.maxPlayers.min,
      KENSHI_CONFIG_LIMITS.maxPlayers.max,
      8,
    ),
    public: Boolean(config.public),
  };

  if (config.public) {
    output.publicPort = clampInt(
      config.publicPort,
      KENSHI_CONFIG_LIMITS.port.min,
      KENSHI_CONFIG_LIMITS.port.max,
      listen,
    );
  }

  output.pauseWhenEmpty = Boolean(config.pauseWhenEmpty);

  const spawnTowns = sanitizeText(config.spawnTowns);
  if (spawnTowns) output.spawnTowns = spawnTowns;

  output.noOfflineBreakIns = Boolean(config.noOfflineBreakIns);
  output.freezeOffline = Boolean(config.freezeOffline);
  output.noOfflineRaids = Boolean(config.noOfflineRaids);
  output.noOfflineWar = Boolean(config.noOfflineWar);
  output.offlineCagesOpen = Boolean(config.offlineCagesOpen);
  output.mutualWar = Boolean(config.mutualWar);
  output.pvpZone = sanitizePvpZone(config.pvpZone);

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
  output.coopFactionSize = clampInt(
    config.coopFactionSize,
    KENSHI_CONFIG_LIMITS.coopSize.min,
    KENSHI_CONFIG_LIMITS.coopSize.max,
    30,
  );
  output.coopSquadSize = clampInt(
    config.coopSquadSize,
    KENSHI_CONFIG_LIMITS.coopSize.min,
    KENSHI_CONFIG_LIMITS.coopSize.max,
    20,
  );
  output.coopMaxSquads = clampInt(
    config.coopMaxSquads,
    KENSHI_CONFIG_LIMITS.coopSize.min,
    KENSHI_CONFIG_LIMITS.coopSize.max,
    10,
  );

  output.vendorRespawn = Boolean(config.vendorRespawn);
  output.dailyRestock = Boolean(config.dailyRestock);
  output.perPlayerVendorCats = Boolean(config.perPlayerVendorCats);
  output.learnInPlace = Boolean(config.learnInPlace);
  output.realDayBilling = Boolean(config.realDayBilling);
  output.bossRespawn = clampInt(
    config.bossRespawn,
    KENSHI_CONFIG_LIMITS.respawnHours.min,
    KENSHI_CONFIG_LIMITS.respawnHours.max,
    0,
  );
  output.bossRegear = clampInt(
    config.bossRegear,
    KENSHI_CONFIG_LIMITS.respawnHours.min,
    KENSHI_CONFIG_LIMITS.respawnHours.max,
    72,
  );
  output.nestRespawn = clampInt(
    config.nestRespawn,
    KENSHI_CONFIG_LIMITS.respawnHours.min,
    KENSHI_CONFIG_LIMITS.respawnHours.max,
    0,
  );
  output.lootRespawn = clampInt(
    config.lootRespawn,
    KENSHI_CONFIG_LIMITS.respawnHours.min,
    KENSHI_CONFIG_LIMITS.respawnHours.max,
    0,
  );
  output.uniqueRespawn = clampInt(
    config.uniqueRespawn,
    KENSHI_CONFIG_LIMITS.respawnHours.min,
    KENSHI_CONFIG_LIMITS.respawnHours.max,
    0,
  );
  output.blueprintRecovery = clampInt(
    config.blueprintRecovery,
    KENSHI_CONFIG_LIMITS.blueprintRecovery.min,
    KENSHI_CONFIG_LIMITS.blueprintRecovery.max,
    0,
  );
  output.outpostUpkeep = sanitizeOutpostUpkeep(config.outpostUpkeep);
  output.townPropertyUpkeep = clampInt(
    config.townPropertyUpkeep,
    KENSHI_CONFIG_LIMITS.townPropertyUpkeep.min,
    KENSHI_CONFIG_LIMITS.townPropertyUpkeep.max,
    2,
  );

  output.motd = sanitizeText(config.motd);
  output.noVoice = Boolean(config.noVoice);
  output.voiceRadius = clampInt(
    config.voiceRadius,
    KENSHI_CONFIG_LIMITS.radius.min,
    KENSHI_CONFIG_LIMITS.radius.max,
    2250,
  );
  output.chatLocalRadius = clampInt(
    config.chatLocalRadius,
    KENSHI_CONFIG_LIMITS.radius.min,
    KENSHI_CONFIG_LIMITS.radius.max,
    2250,
  );
  output.noCameraLeash = Boolean(config.noCameraLeash);
  output.sparringXp = clampDecimal(
    config.sparringXp,
    KENSHI_CONFIG_LIMITS.sparringXp.min,
    KENSHI_CONFIG_LIMITS.sparringXp.max,
    0.5,
  );
  output.interactionTime = clampDecimal(
    config.interactionTime,
    KENSHI_CONFIG_LIMITS.interactionTime.min,
    KENSHI_CONFIG_LIMITS.interactionTime.max,
    1,
  );
  output.playerQuicksaves = Boolean(config.playerQuicksaves);

  const adminPassword = sanitizeSecret(config.adminPassword);
  if (adminPassword) {
    output.adminPassword = adminPassword;
    output.adminPort = clampInt(
      config.adminPort,
      KENSHI_CONFIG_LIMITS.port.min,
      KENSHI_CONFIG_LIMITS.port.max,
      8080,
    );
  }

  const rconPassword = sanitizeSecret(config.rconPassword);
  if (rconPassword) {
    output.rconPassword = rconPassword;
    output.rconPort = clampInt(
      config.rconPort,
      KENSHI_CONFIG_LIMITS.port.min,
      KENSHI_CONFIG_LIMITS.port.max,
      27020,
    );
  }

  const hostToken = sanitizeSecret(config.hostToken);
  if (hostToken) output.hostToken = hostToken;

  const serverPassword = sanitizeSecret(config.serverPassword);
  if (serverPassword) output.serverPassword = serverPassword;

  return JSON.stringify(output, null, 2);
}
