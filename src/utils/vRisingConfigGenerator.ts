export type VRisingGameDifficulty = 'Easy' | 'Normal' | 'Brutal';
export type VRisingGameModeType = 'PvP' | 'PvE';
export type VRisingCastleDamageMode = 'Never' | 'Always' | 'TimeRestricted';

export interface VRisingRconSettings {
  Enabled: boolean;
  Port: number;
  Password: string;
}

export interface VRisingHostSettings {
  Name: string;
  Description: string;
  Port: number;
  QueryPort: number;
  MaxConnectedUsers: number;
  MaxConnectedAdmins: number;
  Password: string;
  SaveName: string;
  ListOnSteam: boolean;
  ListOnEOS: boolean;
  AutoSaveCount: number;
  AutoSaveInterval: number;
  Rcon: VRisingRconSettings;
}

export interface VRisingGameSettings {
  GameDifficulty: VRisingGameDifficulty;
  GameModeType: VRisingGameModeType;
  CastleDamageMode: VRisingCastleDamageMode;
  ClanSize: number;
  TeleportBoundItems: boolean;
  BatBoundItems: boolean;
  InventoryStacksModifier: number;
  DropTableModifier_General: number;
  DropTableModifier_Missions: number;
  MaterialYieldModifier_Global: number;
  CraftRateModifier: number;
  RefinementRateModifier: number;
  BloodDrainModifier: number;
  DayDurationInSeconds: number;
}

export interface VRisingConfig {
  host: VRisingHostSettings;
  game: VRisingGameSettings;
}

export const VRISING_CONFIG_LIMITS = {
  port: { min: 1, max: 65535 },
  maxConnectedUsers: { min: 1, max: 100 },
  maxConnectedAdmins: { min: 0, max: 20 },
  autoSaveCount: { min: 1, max: 100 },
  autoSaveInterval: { min: 10, max: 3600 },
  rconPort: { min: 1, max: 65535 },
  clanSize: { min: 1, max: 10 },
  multiplier: { min: 0.1, max: 10 },
  dayDuration: { min: 60, max: 86400 },
} as const;

export const VRISING_DIFFICULTY_OPTIONS: readonly VRisingGameDifficulty[] = [
  'Easy',
  'Normal',
  'Brutal',
];

export const VRISING_GAME_MODE_OPTIONS: readonly VRisingGameModeType[] = ['PvP', 'PvE'];

export const VRISING_CASTLE_DAMAGE_OPTIONS: readonly VRisingCastleDamageMode[] = [
  'Never',
  'Always',
  'TimeRestricted',
];

export function getDefaultVRisingConfig(): VRisingConfig {
  return {
    host: {
      Name: 'SrvCraft V Rising',
      Description: 'Welcome to the SrvCraft V Rising dedicated server!',
      Port: 9876,
      QueryPort: 9877,
      MaxConnectedUsers: 40,
      MaxConnectedAdmins: 4,
      Password: '',
      SaveName: 'world1',
      ListOnSteam: true,
      ListOnEOS: true,
      AutoSaveCount: 20,
      AutoSaveInterval: 120,
      Rcon: {
        Enabled: false,
        Port: 25575,
        Password: '',
      },
    },
    game: {
      GameDifficulty: 'Normal',
      GameModeType: 'PvP',
      CastleDamageMode: 'Never',
      ClanSize: 4,
      TeleportBoundItems: true,
      BatBoundItems: false,
      InventoryStacksModifier: 1,
      DropTableModifier_General: 1,
      DropTableModifier_Missions: 1,
      MaterialYieldModifier_Global: 1,
      CraftRateModifier: 1,
      RefinementRateModifier: 1,
      BloodDrainModifier: 1,
      DayDurationInSeconds: 1080,
    },
  };
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampMultiplier(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  const clamped = Math.min(
    VRISING_CONFIG_LIMITS.multiplier.max,
    Math.max(VRISING_CONFIG_LIMITS.multiplier.min, value),
  );
  return Math.round(clamped * 100) / 100;
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function serializeVRisingHostSettings(host: VRisingHostSettings): string {
  const output = {
    Name: sanitizeText(host.Name) || 'SrvCraft V Rising',
    Description: sanitizeText(host.Description),
    Port: clampInt(
      host.Port,
      VRISING_CONFIG_LIMITS.port.min,
      VRISING_CONFIG_LIMITS.port.max,
      9876,
    ),
    QueryPort: clampInt(
      host.QueryPort,
      VRISING_CONFIG_LIMITS.port.min,
      VRISING_CONFIG_LIMITS.port.max,
      9877,
    ),
    MaxConnectedUsers: clampInt(
      host.MaxConnectedUsers,
      VRISING_CONFIG_LIMITS.maxConnectedUsers.min,
      VRISING_CONFIG_LIMITS.maxConnectedUsers.max,
      40,
    ),
    MaxConnectedAdmins: clampInt(
      host.MaxConnectedAdmins,
      VRISING_CONFIG_LIMITS.maxConnectedAdmins.min,
      VRISING_CONFIG_LIMITS.maxConnectedAdmins.max,
      4,
    ),
    Password: sanitizeText(host.Password),
    SaveName: sanitizeText(host.SaveName) || 'world1',
    ListOnSteam: Boolean(host.ListOnSteam),
    ListOnEOS: Boolean(host.ListOnEOS),
    AutoSaveCount: clampInt(
      host.AutoSaveCount,
      VRISING_CONFIG_LIMITS.autoSaveCount.min,
      VRISING_CONFIG_LIMITS.autoSaveCount.max,
      20,
    ),
    AutoSaveInterval: clampInt(
      host.AutoSaveInterval,
      VRISING_CONFIG_LIMITS.autoSaveInterval.min,
      VRISING_CONFIG_LIMITS.autoSaveInterval.max,
      120,
    ),
    Rcon: {
      Enabled: Boolean(host.Rcon.Enabled),
      Port: clampInt(
        host.Rcon.Port,
        VRISING_CONFIG_LIMITS.rconPort.min,
        VRISING_CONFIG_LIMITS.rconPort.max,
        25575,
      ),
      Password: sanitizeText(host.Rcon.Password),
    },
  };

  return JSON.stringify(output, null, 2);
}

export function serializeVRisingGameSettings(game: VRisingGameSettings): string {
  const output = {
    GameDifficulty: VRISING_DIFFICULTY_OPTIONS.includes(game.GameDifficulty)
      ? game.GameDifficulty
      : 'Normal',
    GameModeType: VRISING_GAME_MODE_OPTIONS.includes(game.GameModeType)
      ? game.GameModeType
      : 'PvP',
    CastleDamageMode: VRISING_CASTLE_DAMAGE_OPTIONS.includes(game.CastleDamageMode)
      ? game.CastleDamageMode
      : 'Never',
    ClanSize: clampInt(
      game.ClanSize,
      VRISING_CONFIG_LIMITS.clanSize.min,
      VRISING_CONFIG_LIMITS.clanSize.max,
      4,
    ),
    TeleportBoundItems: Boolean(game.TeleportBoundItems),
    BatBoundItems: Boolean(game.BatBoundItems),
    InventoryStacksModifier: clampMultiplier(game.InventoryStacksModifier, 1),
    DropTableModifier_General: clampMultiplier(game.DropTableModifier_General, 1),
    DropTableModifier_Missions: clampMultiplier(game.DropTableModifier_Missions, 1),
    MaterialYieldModifier_Global: clampMultiplier(game.MaterialYieldModifier_Global, 1),
    CraftRateModifier: clampMultiplier(game.CraftRateModifier, 1),
    RefinementRateModifier: clampMultiplier(game.RefinementRateModifier, 1),
    BloodDrainModifier: clampMultiplier(game.BloodDrainModifier, 1),
    DayDurationInSeconds: clampInt(
      game.DayDurationInSeconds,
      VRISING_CONFIG_LIMITS.dayDuration.min,
      VRISING_CONFIG_LIMITS.dayDuration.max,
      1080,
    ),
  };

  return JSON.stringify(output, null, 2);
}
