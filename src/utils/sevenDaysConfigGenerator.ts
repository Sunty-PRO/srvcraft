export type SevenDaysGameWorld =
  | 'Navezgane'
  | 'RWG'
  | 'PREGEN06kA'
  | 'PREGEN08kA'
  | 'PREGEN10kA';
export type SevenDaysWorldGenSize = 6144 | 8192 | 10240;
export type SevenDaysServerVisibility = 0 | 1 | 2;
export type SevenDaysGameDifficulty = 0 | 1 | 2 | 3 | 4 | 5;
export type SevenDaysZombieSpeed = 0 | 1 | 2 | 3 | 4;
export type SevenDaysDropOnDeath = 0 | 1 | 2 | 3 | 4;
export type SevenDaysPlayerKillingMode = 0 | 1 | 2 | 3;

export interface SevenDaysServerConfig {
  /* Server & Network */
  ServerName: string;
  ServerDescription: string;
  ServerPassword: string;
  ServerPort: number;
  ServerMaxPlayerCount: number;
  ServerVisibility: SevenDaysServerVisibility;
  EACEnabled: boolean;

  /* World Generation */
  GameWorld: SevenDaysGameWorld;
  WorldGenSeed: string;
  WorldGenSize: SevenDaysWorldGenSize;
  GameName: string;

  /* Blood Moon & Zombies */
  GameDifficulty: SevenDaysGameDifficulty;
  DayNightLength: number;
  DayLightLength: number;
  BloodMoonFrequency: number;
  BloodMoonRange: number;
  BloodMoonEnemyCount: number;
  MaxSpawnedZombies: number;
  ZombieMove: SevenDaysZombieSpeed;
  ZombieMoveNight: SevenDaysZombieSpeed;
  ZombieBMMove: SevenDaysZombieSpeed;

  /* Loot & Survival */
  XPMultiplier: number;
  LootAbundance: number;
  LootRespawnDays: number;
  DropOnDeath: SevenDaysDropOnDeath;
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

export const SEVEN_DAYS_CONFIG_LIMITS = {
  port: { min: 1, max: 65535 },
  maxPlayers: { min: 1, max: 64 },
  dayNightLength: { min: 10, max: 240 },
  daylightLength: { min: 0, max: 24 },
  bloodMoonFrequency: { min: 0, max: 30 },
  bloodMoonRange: { min: 0, max: 14 },
  bloodMoonEnemyCount: { min: 1, max: 64 },
  maxSpawnedZombies: { min: 8, max: 256 },
  xpMultiplier: { min: 10, max: 1000 },
  lootAbundance: { min: 10, max: 500 },
  lootRespawnDays: { min: 0, max: 365 },
  landClaimSize: { min: 1, max: 200 },
  landClaimDeadZone: { min: 0, max: 100 },
  landClaimExpiryTime: { min: 0, max: 365 },
} as const;

export const SEVEN_DAYS_WORLD_OPTIONS: readonly SevenDaysGameWorld[] = [
  'Navezgane',
  'RWG',
  'PREGEN06kA',
  'PREGEN08kA',
  'PREGEN10kA',
];

export const SEVEN_DAYS_WORLD_SIZE_OPTIONS: readonly SevenDaysWorldGenSize[] = [
  6144,
  8192,
  10240,
];

export const SEVEN_DAYS_VISIBILITY_OPTIONS: readonly SevenDaysServerVisibility[] = [2, 1, 0];

export const SEVEN_DAYS_DIFFICULTY_OPTIONS: readonly SevenDaysGameDifficulty[] = [0, 1, 2, 3, 4, 5];

export const SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS: readonly SevenDaysZombieSpeed[] = [0, 1, 2, 3, 4];

export const SEVEN_DAYS_DROP_ON_DEATH_OPTIONS: readonly SevenDaysDropOnDeath[] = [0, 1, 2, 3, 4];

export const SEVEN_DAYS_PLAYER_KILLING_OPTIONS: readonly SevenDaysPlayerKillingMode[] = [
  0, 1, 2, 3,
];

export function getDefaultSevenDaysConfig(): SevenDaysServerConfig {
  return {
    ServerName: 'SrvCraft 7 Days to Die',
    ServerDescription: 'Welcome to the SrvCraft 7 Days to Die dedicated server!',
    ServerPassword: '',
    ServerPort: 26900,
    ServerMaxPlayerCount: 8,
    ServerVisibility: 2,
    EACEnabled: true,
    GameWorld: 'Navezgane',
    WorldGenSeed: '',
    WorldGenSize: 6144,
    GameName: 'SrvCraftWorld',
    GameDifficulty: 1,
    DayNightLength: 60,
    DayLightLength: 18,
    BloodMoonFrequency: 7,
    BloodMoonRange: 0,
    BloodMoonEnemyCount: 8,
    MaxSpawnedZombies: 64,
    ZombieMove: 0,
    ZombieMoveNight: 1,
    ZombieBMMove: 3,
    XPMultiplier: 100,
    LootAbundance: 100,
    LootRespawnDays: 7,
    DropOnDeath: 1,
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
    property(
      'GameDifficulty',
      SEVEN_DAYS_DIFFICULTY_OPTIONS.includes(config.GameDifficulty) ? config.GameDifficulty : 1,
    ),
    property(
      'DayNightLength',
      clampInt(
        config.DayNightLength,
        SEVEN_DAYS_CONFIG_LIMITS.dayNightLength.min,
        SEVEN_DAYS_CONFIG_LIMITS.dayNightLength.max,
        60,
      ),
    ),
    property(
      'DayLightLength',
      clampInt(
        config.DayLightLength,
        SEVEN_DAYS_CONFIG_LIMITS.daylightLength.min,
        SEVEN_DAYS_CONFIG_LIMITS.daylightLength.max,
        18,
      ),
    ),
    property(
      'BloodMoonFrequency',
      clampInt(
        config.BloodMoonFrequency,
        SEVEN_DAYS_CONFIG_LIMITS.bloodMoonFrequency.min,
        SEVEN_DAYS_CONFIG_LIMITS.bloodMoonFrequency.max,
        7,
      ),
    ),
    property(
      'BloodMoonRange',
      clampInt(
        config.BloodMoonRange,
        SEVEN_DAYS_CONFIG_LIMITS.bloodMoonRange.min,
        SEVEN_DAYS_CONFIG_LIMITS.bloodMoonRange.max,
        0,
      ),
    ),
    property(
      'BloodMoonEnemyCount',
      clampInt(
        config.BloodMoonEnemyCount,
        SEVEN_DAYS_CONFIG_LIMITS.bloodMoonEnemyCount.min,
        SEVEN_DAYS_CONFIG_LIMITS.bloodMoonEnemyCount.max,
        8,
      ),
    ),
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
      'ZombieMove',
      SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS.includes(config.ZombieMove) ? config.ZombieMove : 0,
    ),
    property(
      'ZombieMoveNight',
      SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS.includes(config.ZombieMoveNight)
        ? config.ZombieMoveNight
        : 1,
    ),
    property(
      'ZombieBMMove',
      SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS.includes(config.ZombieBMMove) ? config.ZombieBMMove : 3,
    ),
    property(
      'XPMultiplier',
      clampInt(
        config.XPMultiplier,
        SEVEN_DAYS_CONFIG_LIMITS.xpMultiplier.min,
        SEVEN_DAYS_CONFIG_LIMITS.xpMultiplier.max,
        100,
      ),
    ),
    property(
      'LootAbundance',
      clampInt(
        config.LootAbundance,
        SEVEN_DAYS_CONFIG_LIMITS.lootAbundance.min,
        SEVEN_DAYS_CONFIG_LIMITS.lootAbundance.max,
        100,
      ),
    ),
    property(
      'LootRespawnDays',
      clampInt(
        config.LootRespawnDays,
        SEVEN_DAYS_CONFIG_LIMITS.lootRespawnDays.min,
        SEVEN_DAYS_CONFIG_LIMITS.lootRespawnDays.max,
        7,
      ),
    ),
    property(
      'DropOnDeath',
      SEVEN_DAYS_DROP_ON_DEATH_OPTIONS.includes(config.DropOnDeath) ? config.DropOnDeath : 1,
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
