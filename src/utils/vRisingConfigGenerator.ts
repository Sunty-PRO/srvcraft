export type VRisingGameDifficulty = 0 | 1 | 2;
export type VRisingGameModeType = 0 | 1;
export type VRisingCastleDamageMode = 0 | 1 | 2;
export type VRisingPlayerDamageMode = 0 | 1;
export type VRisingCastleHeartDamageMode = 0 | 1 | 2;
export type VRisingSiegeWeaponHealth = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type VRisingGameDifficultyPreset =
  | ''
  | 'Difficulty_Easy'
  | 'Difficulty_Normal'
  | 'Difficulty_Brutal';
export type VRisingDayOfReset =
  | 'Any'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface VRisingRconSettings {
  Enabled: boolean;
  Port: number;
  Password: string;
  BindAddress: string;
}

export interface VRisingHostSettings {
  Name: string;
  Description: string;
  Port: number;
  QueryPort: number;
  Address: string;
  HideIPAddress: boolean;
  MaxConnectedUsers: number;
  MaxConnectedAdmins: number;
  ServerFps: number;
  LowerFPSWhenEmpty: boolean;
  LowerFPSWhenEmptyValue: number;
  Password: string;
  Secure: boolean;
  ListOnSteam: boolean;
  ListOnEOS: boolean;
  GameSettingsPreset: string;
  GameDifficultyPreset: VRisingGameDifficultyPreset;
  SaveName: string;
  AutoSaveCount: number;
  AutoSaveInterval: number;
  AutoSaveSmartKeep: string;
  LanMode: boolean;
  ResetDaysInterval: number;
  DayOfReset: VRisingDayOfReset;
  SafeReconnectTime: number;
  SafeReconnectSlots: number;
  Rcon: VRisingRconSettings;
}

export interface VRisingGameTimeModifiers {
  DayDurationInSeconds: number;
}

export interface VRisingGameSettings {
  GameDifficulty: VRisingGameDifficulty;
  GameModeType: VRisingGameModeType;
  CastleDamageMode: VRisingCastleDamageMode;
  SiegeWeaponHealth: VRisingSiegeWeaponHealth;
  PlayerDamageMode: VRisingPlayerDamageMode;
  CastleHeartDamageMode: VRisingCastleHeartDamageMode;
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
  DurabilityDrainModifier: number;
  GameTimeModifiers: VRisingGameTimeModifiers;
}

export interface VRisingConfig {
  host: VRisingHostSettings;
  game: VRisingGameSettings;
}

export const VRISING_CONFIG_LIMITS = {
  port: { min: 1, max: 65535 },
  maxConnectedUsers: { min: 1, max: 128 },
  maxConnectedAdmins: { min: 0, max: 20 },
  serverFps: { min: 1, max: 120 },
  lowerFpsWhenEmptyValue: { min: 1, max: 120 },
  autoSaveCount: { min: 1, max: 100 },
  autoSaveInterval: { min: 10, max: 3600 },
  resetDaysInterval: { min: 0, max: 365 },
  safeReconnectTime: { min: 0, max: 3600 },
  safeReconnectSlots: { min: 0, max: 128 },
  rconPort: { min: 1, max: 65535 },
  clanSize: { min: 1, max: 50 },
  multiplier: { min: 0.1, max: 10 },
  dayDuration: { min: 60, max: 86400 },
} as const;

export const VRISING_DIFFICULTY_OPTIONS: readonly VRisingGameDifficulty[] = [0, 1, 2];

export const VRISING_DIFFICULTY_PRESET_OPTIONS: readonly VRisingGameDifficultyPreset[] = [
  '',
  'Difficulty_Easy',
  'Difficulty_Normal',
  'Difficulty_Brutal',
];

export const VRISING_GAME_MODE_OPTIONS: readonly VRisingGameModeType[] = [0, 1];

export const VRISING_CASTLE_DAMAGE_OPTIONS: readonly VRisingCastleDamageMode[] = [0, 1, 2];

export const VRISING_PLAYER_DAMAGE_OPTIONS: readonly VRisingPlayerDamageMode[] = [0, 1];

export const VRISING_CASTLE_HEART_DAMAGE_OPTIONS: readonly VRisingCastleHeartDamageMode[] = [
  0, 1, 2,
];

export const VRISING_SIEGE_WEAPON_HEALTH_OPTIONS: readonly VRisingSiegeWeaponHealth[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8,
];

export const VRISING_DAY_OF_RESET_OPTIONS: readonly VRisingDayOfReset[] = [
  'Any',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function getDefaultVRisingConfig(): VRisingConfig {
  return {
    host: {
      Name: 'SrvCraft V Rising',
      Description: 'Welcome to the SrvCraft V Rising dedicated server!',
      Port: 9876,
      QueryPort: 9877,
      Address: '',
      HideIPAddress: false,
      MaxConnectedUsers: 40,
      MaxConnectedAdmins: 4,
      ServerFps: 30,
      LowerFPSWhenEmpty: true,
      LowerFPSWhenEmptyValue: 10,
      Password: '',
      Secure: true,
      ListOnSteam: true,
      ListOnEOS: true,
      GameSettingsPreset: '',
      GameDifficultyPreset: '',
      SaveName: 'world1',
      AutoSaveCount: 20,
      AutoSaveInterval: 120,
      AutoSaveSmartKeep: '',
      LanMode: false,
      ResetDaysInterval: 0,
      DayOfReset: 'Any',
      SafeReconnectTime: 300,
      SafeReconnectSlots: 10,
      Rcon: {
        Enabled: false,
        Port: 25575,
        Password: '',
        BindAddress: '',
      },
    },
    game: {
      GameDifficulty: 1,
      GameModeType: 1,
      CastleDamageMode: 0,
      SiegeWeaponHealth: 4,
      PlayerDamageMode: 0,
      CastleHeartDamageMode: 1,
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
      DurabilityDrainModifier: 1,
      GameTimeModifiers: {
        DayDurationInSeconds: 1080,
      },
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

function sanitizePreset(value: string): string {
  return sanitizeText(value).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
}

function sanitizeSmartKeep(value: string): string {
  return sanitizeText(value).replace(/[^0-9:,]/g, '').slice(0, 500);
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
    Address: sanitizeText(host.Address),
    HideIPAddress: Boolean(host.HideIPAddress),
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
    ServerFps: clampInt(
      host.ServerFps,
      VRISING_CONFIG_LIMITS.serverFps.min,
      VRISING_CONFIG_LIMITS.serverFps.max,
      30,
    ),
    LowerFPSWhenEmpty: Boolean(host.LowerFPSWhenEmpty),
    LowerFPSWhenEmptyValue: clampInt(
      host.LowerFPSWhenEmptyValue,
      VRISING_CONFIG_LIMITS.lowerFpsWhenEmptyValue.min,
      VRISING_CONFIG_LIMITS.lowerFpsWhenEmptyValue.max,
      10,
    ),
    Password: sanitizeText(host.Password),
    Secure: Boolean(host.Secure),
    ListOnSteam: Boolean(host.ListOnSteam),
    ListOnEOS: Boolean(host.ListOnEOS),
    GameSettingsPreset: sanitizePreset(host.GameSettingsPreset),
    GameDifficultyPreset: VRISING_DIFFICULTY_PRESET_OPTIONS.includes(host.GameDifficultyPreset)
      ? host.GameDifficultyPreset
      : '',
    SaveName: sanitizeText(host.SaveName) || 'world1',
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
    AutoSaveSmartKeep: sanitizeSmartKeep(host.AutoSaveSmartKeep),
    LanMode: Boolean(host.LanMode),
    ResetDaysInterval: clampInt(
      host.ResetDaysInterval,
      VRISING_CONFIG_LIMITS.resetDaysInterval.min,
      VRISING_CONFIG_LIMITS.resetDaysInterval.max,
      0,
    ),
    DayOfReset: VRISING_DAY_OF_RESET_OPTIONS.includes(host.DayOfReset) ? host.DayOfReset : 'Any',
    SafeReconnectTime: clampInt(
      host.SafeReconnectTime,
      VRISING_CONFIG_LIMITS.safeReconnectTime.min,
      VRISING_CONFIG_LIMITS.safeReconnectTime.max,
      300,
    ),
    SafeReconnectSlots: clampInt(
      host.SafeReconnectSlots,
      VRISING_CONFIG_LIMITS.safeReconnectSlots.min,
      VRISING_CONFIG_LIMITS.safeReconnectSlots.max,
      10,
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
      BindAddress: sanitizeText(host.Rcon.BindAddress),
    },
  };

  return JSON.stringify(output, null, 2);
}

export function serializeVRisingGameSettings(game: VRisingGameSettings): string {
  const output = {
    GameDifficulty: VRISING_DIFFICULTY_OPTIONS.includes(game.GameDifficulty)
      ? game.GameDifficulty
      : 1,
    GameModeType: VRISING_GAME_MODE_OPTIONS.includes(game.GameModeType) ? game.GameModeType : 1,
    CastleDamageMode: VRISING_CASTLE_DAMAGE_OPTIONS.includes(game.CastleDamageMode)
      ? game.CastleDamageMode
      : 0,
    SiegeWeaponHealth: VRISING_SIEGE_WEAPON_HEALTH_OPTIONS.includes(game.SiegeWeaponHealth)
      ? game.SiegeWeaponHealth
      : 4,
    PlayerDamageMode: VRISING_PLAYER_DAMAGE_OPTIONS.includes(game.PlayerDamageMode)
      ? game.PlayerDamageMode
      : 0,
    CastleHeartDamageMode: VRISING_CASTLE_HEART_DAMAGE_OPTIONS.includes(game.CastleHeartDamageMode)
      ? game.CastleHeartDamageMode
      : 1,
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
    DurabilityDrainModifier: clampMultiplier(game.DurabilityDrainModifier, 1),
    GameTimeModifiers: {
      DayDurationInSeconds: clampInt(
        game.GameTimeModifiers?.DayDurationInSeconds ?? 1080,
        VRISING_CONFIG_LIMITS.dayDuration.min,
        VRISING_CONFIG_LIMITS.dayDuration.max,
        1080,
      ),
    },
  };

  return JSON.stringify(output, null, 2);
}
