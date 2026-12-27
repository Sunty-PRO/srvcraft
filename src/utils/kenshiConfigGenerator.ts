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
  public: boolean;
  publicPort: number;
  pauseWhenEmpty: boolean;

  /* Gameplay & World */
  motd: string;
  spawnTowns: string;
  noOfflineBreakIns: boolean;
  freezeOffline: boolean;
  noOfflineRaids: boolean;
  noOfflineWar: boolean;
  charactersPerPlayer: number;
  maxHousesPerTown: number;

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
}

export const KENSHI_CONFIG_LIMITS = {
  port: { min: 1, max: 65535 },
  maxPlayers: { min: 0, max: 200 },
  charactersPerPlayer: { min: 1, max: 2048 },
  maxHousesPerTown: { min: 0, max: 1000 },
} as const;

export const KENSHI_TRANSPORT_OPTIONS: readonly KenshiTransport[] = ['udp', 'tcp'];

export const KENSHI_PLAYER_MODE_OPTIONS: readonly KenshiPlayerMode[] = ['clans', 'coop'];

export function getDefaultKenshiServerConfig(): KenshiServerConfig {
  return {
    serverName: 'SrvCraft Kenshi',
    listen: 27015,
    listenBind: '',
    transport: 'udp',
    playerMode: 'clans',
    maxPlayers: 8,
    public: false,
    publicPort: 27015,
    pauseWhenEmpty: false,
    motd: 'Welcome to SrvCraft Kenshi!',
    spawnTowns: '',
    noOfflineBreakIns: true,
    freezeOffline: false,
    noOfflineRaids: false,
    noOfflineWar: false,
    charactersPerPlayer: 10,
    maxHousesPerTown: 1,
    adminPassword: '',
    adminPort: 8080,
    adminBind: '',
    rconPassword: '',
    rconPort: 27020,
    rconBind: '',
    hostToken: '',
    serverPassword: '',
    pluginsDir: '',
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

/**
 * Serializes a strict `meitou.server.json` using only keys accepted by
 * `ServerConfigFile.Options` (camelCase of the server launch options) and the
 * file-only secret keys (`adminPassword`, `rconPassword`, `hostToken`,
 * `serverPassword`). Empty secrets and optional keys are omitted; `adminPort`
 * and `rconPort` are always written so they still apply when the password is
 * supplied through `MEITOU_ADMIN_PASSWORD` / `MEITOU_RCON_PASSWORD`.
 * `--public` only works with UDP, so `public` is forced off for TCP transport.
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
  output.playerMode = KENSHI_PLAYER_MODE_OPTIONS.includes(config.playerMode)
    ? config.playerMode
    : 'clans';
  output.maxPlayers = clampInt(
    config.maxPlayers,
    KENSHI_CONFIG_LIMITS.maxPlayers.min,
    KENSHI_CONFIG_LIMITS.maxPlayers.max,
    8,
  );
  const isPublic = transport === 'udp' && Boolean(config.public);
  output.public = isPublic;

  if (isPublic) {
    output.publicPort = clampInt(
      config.publicPort,
      KENSHI_CONFIG_LIMITS.port.min,
      KENSHI_CONFIG_LIMITS.port.max,
      listen,
    );
  }

  output.pauseWhenEmpty = Boolean(config.pauseWhenEmpty);
  output.motd = sanitizeText(config.motd);

  const spawnTowns = sanitizeText(config.spawnTowns);
  if (spawnTowns) output.spawnTowns = spawnTowns;

  output.noOfflineBreakIns = Boolean(config.noOfflineBreakIns);
  output.freezeOffline = Boolean(config.freezeOffline);
  output.noOfflineRaids = Boolean(config.noOfflineRaids);
  output.noOfflineWar = Boolean(config.noOfflineWar);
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

  return JSON.stringify(output, null, 2);
}
