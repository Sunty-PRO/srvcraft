export type SevenDaysGameWorld =
  | 'Navezgane'
  | 'RWG'
  | 'Pregen06k01'
  | 'Pregen06k02'
  | 'Pregen08k01'
  | 'Pregen08k02';
export type SevenDaysRegion =
  | 'NorthAmericaEast'
  | 'NorthAmericaWest'
  | 'CentralAmerica'
  | 'SouthAmerica'
  | 'Europe'
  | 'Russia'
  | 'Asia'
  | 'MiddleEast'
  | 'Africa'
  | 'Oceania';
export type SevenDaysNetworkProtocol = 'LiteNetLib' | 'SteamNetworking';
export type SevenDaysGameMode = 'GameModeSurvival';
export type SevenDaysWorldGenSize = 6144 | 8192 | 10240;
export type SevenDaysServerVisibility = 0 | 1 | 2;
export type SevenDaysPlayerKillingMode = 0 | 1 | 2 | 3;

export interface SevenDaysServerConfig {
  /* Server & Network */
  ServerName: string;
  ServerDescription: string;
  ServerPassword: string;
  Region: SevenDaysRegion;
  Language: string;
  ServerPort: number;
  ServerMaxPlayerCount: number;
  ServerVisibility: SevenDaysServerVisibility;
  ServerDisabledNetworkProtocols: string;
  EACEnabled: boolean;

  /* World Generation */
  GameWorld: SevenDaysGameWorld;
  WorldGenSeed: string;
  WorldGenSize: SevenDaysWorldGenSize;
  GameName: string;
  GameMode: SevenDaysGameMode;

  /* Sandbox Rules (V3.x) */
  SandboxCode: string;
  MaxSpawnedZombies: number;

  /* Survival & Land Claims */
  PlayerKillingMode: SevenDaysPlayerKillingMode;
  LandClaimSize: number;
  LandClaimDeadZone: number;
  LandClaimExpiryTime: number;

  /* Admin / Telnet / Web Dashboard */
  TelnetEnabled: boolean;
  TelnetPort: number;
  TelnetPassword: string;
  WebDashboardEnabled: boolean;
  WebDashboardPort: number;
}

export const SEVEN_DAYS_DEFAULT_SANDBOX_CODE = 'AAAJABJACJADJARFBNC';

export const SEVEN_DAYS_CONFIG_LIMITS = {
  port: { min: 1, max: 65535 },
  maxPlayers: { min: 1, max: 64 },
  maxSpawnedZombies: { min: 8, max: 256 },
  landClaimSize: { min: 1, max: 200 },
  landClaimDeadZone: { min: 0, max: 100 },
  landClaimExpiryTime: { min: 0, max: 365 },
} as const;

export const SEVEN_DAYS_WORLD_OPTIONS: readonly SevenDaysGameWorld[] = [
  'Navezgane',
  'RWG',
  'Pregen06k01',
  'Pregen06k02',
  'Pregen08k01',
  'Pregen08k02',
];

export const SEVEN_DAYS_REGION_OPTIONS: readonly SevenDaysRegion[] = [
  'NorthAmericaEast',
  'NorthAmericaWest',
  'CentralAmerica',
  'SouthAmerica',
  'Europe',
  'Russia',
  'Asia',
  'MiddleEast',
  'Africa',
  'Oceania',
];

export const SEVEN_DAYS_LANGUAGE_OPTIONS: readonly string[] = [
  'English',
  'French',
  'German',
  'Italian',
  'Japanese',
  'Korean',
  'Polish',
  'Portuguese',
  'Russian',
  'SimplifiedChinese',
  'Spanish',
  'TraditionalChinese',
];

export const SEVEN_DAYS_NETWORK_PROTOCOLS: readonly SevenDaysNetworkProtocol[] = [
  'LiteNetLib',
  'SteamNetworking',
];

export const SEVEN_DAYS_GAME_MODE_OPTIONS: readonly SevenDaysGameMode[] = ['GameModeSurvival'];

export const SEVEN_DAYS_WORLD_SIZE_OPTIONS: readonly SevenDaysWorldGenSize[] = [
  6144,
  8192,
  10240,
];

export const SEVEN_DAYS_VISIBILITY_OPTIONS: readonly SevenDaysServerVisibility[] = [2, 1, 0];

export const SEVEN_DAYS_PLAYER_KILLING_OPTIONS: readonly SevenDaysPlayerKillingMode[] = [
  0, 1, 2, 3,
];

export function getDefaultSevenDaysConfig(): SevenDaysServerConfig {
  return {
    ServerName: 'SrvCraft 7 Days to Die',
    ServerDescription: 'Welcome to the SrvCraft 7 Days to Die dedicated server!',
    ServerPassword: '',
    Region: 'Europe',
    Language: 'English',
    ServerPort: 26900,
    ServerMaxPlayerCount: 8,
    ServerVisibility: 2,
    ServerDisabledNetworkProtocols: 'SteamNetworking',
    EACEnabled: true,
    GameWorld: 'Navezgane',
    WorldGenSeed: '',
    WorldGenSize: 6144,
    GameName: 'SrvCraftWorld',
    GameMode: 'GameModeSurvival',
    SandboxCode: SEVEN_DAYS_DEFAULT_SANDBOX_CODE,
    MaxSpawnedZombies: 64,
    PlayerKillingMode: 3,
    LandClaimSize: 41,
    LandClaimDeadZone: 30,
    LandClaimExpiryTime: 7,
    TelnetEnabled: true,
    TelnetPort: 8081,
    TelnetPassword: '',
    WebDashboardEnabled: false,
    WebDashboardPort: 8080,
  };
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function sanitizeSandboxCode(value: string): string {
  const cleaned = sanitizeText(value).replace(/\s+/g, '');
  return cleaned || SEVEN_DAYS_DEFAULT_SANDBOX_CODE;
}

function sanitizeLanguage(value: string): string {
  const cleaned = sanitizeText(value);
  return cleaned || 'English';
}

function sanitizeNetworkProtocols(value: string): string {
  const allowed = new Set<string>(SEVEN_DAYS_NETWORK_PROTOCOLS);
  const selected = sanitizeText(value)
    .split(',')
    .map((item) => item.trim())
    .filter((item) => allowed.has(item));
  return Array.from(new Set(selected)).join(',');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function property(name: string, value: string | number | boolean): string {
  const serialized = typeof value === 'boolean' ? String(value) : String(value);
  return `  <property name="${name}" value="${escapeXml(serialized)}" />`;
}

export function serializeSevenDaysConfig(config: SevenDaysServerConfig): string {
  const lines: string[] = [
    '<?xml version="1.0"?>',
    '<ServerSettings>',
    property('ServerName', sanitizeText(config.ServerName) || 'SrvCraft 7 Days to Die'),
    property('ServerDescription', sanitizeText(config.ServerDescription)),
    property('ServerPassword', sanitizeText(config.ServerPassword)),
    property(
      'Region',
      SEVEN_DAYS_REGION_OPTIONS.includes(config.Region) ? config.Region : 'Europe',
    ),
    property('Language', sanitizeLanguage(config.Language)),
    property(
      'ServerPort',
      clampInt(
        config.ServerPort,
        SEVEN_DAYS_CONFIG_LIMITS.port.min,
        SEVEN_DAYS_CONFIG_LIMITS.port.max,
        26900,
      ),
    ),
    property(
      'ServerMaxPlayerCount',
      clampInt(
        config.ServerMaxPlayerCount,
        SEVEN_DAYS_CONFIG_LIMITS.maxPlayers.min,
        SEVEN_DAYS_CONFIG_LIMITS.maxPlayers.max,
        8,
      ),
    ),
    property(
      'ServerVisibility',
      SEVEN_DAYS_VISIBILITY_OPTIONS.includes(config.ServerVisibility)
        ? config.ServerVisibility
        : 2,
    ),
    property('ServerDisabledNetworkProtocols', sanitizeNetworkProtocols(config.ServerDisabledNetworkProtocols)),
    property(
      'GameMode',
      SEVEN_DAYS_GAME_MODE_OPTIONS.includes(config.GameMode) ? config.GameMode : 'GameModeSurvival',
    ),
    property('EACEnabled', Boolean(config.EACEnabled)),
    property(
      'GameWorld',
      SEVEN_DAYS_WORLD_OPTIONS.includes(config.GameWorld) ? config.GameWorld : 'Navezgane',
    ),
    property('WorldGenSeed', sanitizeText(config.WorldGenSeed)),
    property(
      'WorldGenSize',
      SEVEN_DAYS_WORLD_SIZE_OPTIONS.includes(config.WorldGenSize) ? config.WorldGenSize : 6144,
    ),
    property('GameName', sanitizeText(config.GameName) || 'SrvCraftWorld'),
    property('SandboxCode', sanitizeSandboxCode(config.SandboxCode)),
    property(
      'MaxSpawnedZombies',
      clampInt(
        config.MaxSpawnedZombies,
        SEVEN_DAYS_CONFIG_LIMITS.maxSpawnedZombies.min,
        SEVEN_DAYS_CONFIG_LIMITS.maxSpawnedZombies.max,
        64,
      ),
    ),
    property(
      'PlayerKillingMode',
      SEVEN_DAYS_PLAYER_KILLING_OPTIONS.includes(config.PlayerKillingMode)
        ? config.PlayerKillingMode
        : 3,
    ),
    property(
      'LandClaimSize',
      clampInt(
        config.LandClaimSize,
        SEVEN_DAYS_CONFIG_LIMITS.landClaimSize.min,
        SEVEN_DAYS_CONFIG_LIMITS.landClaimSize.max,
        41,
      ),
    ),
    property(
      'LandClaimDeadZone',
      clampInt(
        config.LandClaimDeadZone,
        SEVEN_DAYS_CONFIG_LIMITS.landClaimDeadZone.min,
        SEVEN_DAYS_CONFIG_LIMITS.landClaimDeadZone.max,
        30,
      ),
    ),
    property(
      'LandClaimExpiryTime',
      clampInt(
        config.LandClaimExpiryTime,
        SEVEN_DAYS_CONFIG_LIMITS.landClaimExpiryTime.min,
        SEVEN_DAYS_CONFIG_LIMITS.landClaimExpiryTime.max,
        7,
      ),
    ),
    property('TelnetEnabled', Boolean(config.TelnetEnabled)),
    property(
      'TelnetPort',
      clampInt(
        config.TelnetPort,
        SEVEN_DAYS_CONFIG_LIMITS.port.min,
        SEVEN_DAYS_CONFIG_LIMITS.port.max,
        8081,
      ),
    ),
    property('TelnetPassword', sanitizeText(config.TelnetPassword)),
    property('WebDashboardEnabled', Boolean(config.WebDashboardEnabled)),
    property(
      'WebDashboardPort',
      clampInt(
        config.WebDashboardPort,
        SEVEN_DAYS_CONFIG_LIMITS.port.min,
        SEVEN_DAYS_CONFIG_LIMITS.port.max,
        8080,
      ),
    ),
    '</ServerSettings>',
  ];

  return lines.join('\n');
}
