import { buildAttributionLine } from './attribution';

export interface ZomboidSandboxConfig {
  // Time & World
  DayLength: number;
  WaterShut: number;
  ElecShut: number;
  Helicopter: number;
  MetaEvent: number;
  MultiHitZombies: boolean;
  StarterKit: boolean;
  XpMultiplier: number;

  // Zombie Population
  PopulationMultiplier: number;
  PopulationStartMultiplier: number;
  PopulationPeakMultiplier: number;
  PopulationPeakDay: number;
  RespawnHours: number;
  RespawnUnseenHours: number;
  RespawnMultiplier: number;
  RallyGroupSize: number;

  // Zombie Lore & Infection
  Speed: number;
  Strength: number;
  Toughness: number;
  Transmission: number;
  Mortality: number;
  Cognition: number;
  Memory: number;

  // Loot & Vehicles
  FoodLoot: number;
  CannedFoodLoot: number;
  WeaponLoot: number;
  RangedWeaponLoot: number;
  AmmoLoot: number;
  MedicalLoot: number;
  SurvivalGearsLoot: number;
  MechanicsLoot: number;
  LiteratureLoot: number;
  CarSpawnRate: number;
  CarGasConsumption: number;
  DamageToPlayerFromHitByACar: number;
}

export type ZomboidSandboxPresetId =
  | 'apocalypse'
  | 'survivor'
  | 'coop'
  | 'hardcore'
  | 'builder';

const APOCALYPSE: ZomboidSandboxConfig = {
  DayLength: 3,
  WaterShut: 2,
  ElecShut: 2,
  Helicopter: 2,
  MetaEvent: 2,
  MultiHitZombies: false,
  StarterKit: false,
  XpMultiplier: 1.0,
  PopulationMultiplier: 1.0,
  PopulationStartMultiplier: 1.0,
  PopulationPeakMultiplier: 1.5,
  PopulationPeakDay: 28,
  RespawnHours: 72.0,
  RespawnUnseenHours: 16.0,
  RespawnMultiplier: 0.1,
  RallyGroupSize: 20,
  Speed: 2,
  Strength: 2,
  Toughness: 2,
  Transmission: 1,
  Mortality: 5,
  Cognition: 3,
  Memory: 2,
  FoodLoot: 4,
  CannedFoodLoot: 4,
  WeaponLoot: 4,
  RangedWeaponLoot: 4,
  AmmoLoot: 4,
  MedicalLoot: 4,
  SurvivalGearsLoot: 4,
  MechanicsLoot: 4,
  LiteratureLoot: 4,
  CarSpawnRate: 4,
  CarGasConsumption: 1.0,
  DamageToPlayerFromHitByACar: 3,
};

export const ZOMBOID_SANDBOX_DEFAULTS: ZomboidSandboxConfig = { ...APOCALYPSE };

export const ZOMBOID_SANDBOX_PRESETS: Record<ZomboidSandboxPresetId, ZomboidSandboxConfig> = {
  apocalypse: { ...APOCALYPSE },
  survivor: {
    ...APOCALYPSE,
    StarterKit: true,
    MultiHitZombies: true,
    Toughness: 3,
    MedicalLoot: 5,
    AmmoLoot: 5,
  },
  coop: {
    ...APOCALYPSE,
    DayLength: 4,
    MultiHitZombies: true,
    StarterKit: true,
    XpMultiplier: 1.0,
    RespawnHours: 0.0,
    RespawnMultiplier: 0.0,
    Speed: 3,
    Transmission: 2,
  },
  hardcore: {
    ...APOCALYPSE,
    WaterShut: 1,
    ElecShut: 1,
    Helicopter: 3,
    MetaEvent: 3,
    PopulationMultiplier: 1.6,
    PopulationStartMultiplier: 1.2,
    PopulationPeakMultiplier: 2.0,
    PopulationPeakDay: 14,
    RespawnHours: 24.0,
    RespawnUnseenHours: 8.0,
    RespawnMultiplier: 0.2,
    RallyGroupSize: 40,
    Speed: 1,
    Strength: 1,
    Toughness: 2,
    Transmission: 1,
    Mortality: 1,
    Cognition: 1,
    Memory: 1,
    FoodLoot: 3,
    CannedFoodLoot: 3,
    WeaponLoot: 3,
    RangedWeaponLoot: 3,
    AmmoLoot: 3,
    MedicalLoot: 3,
    SurvivalGearsLoot: 3,
    MechanicsLoot: 3,
    LiteratureLoot: 3,
    CarSpawnRate: 3,
    CarGasConsumption: 1.5,
    DamageToPlayerFromHitByACar: 4,
  },
  builder: {
    ...APOCALYPSE,
    DayLength: 4,
    WaterShut: 3,
    ElecShut: 3,
    Helicopter: 1,
    MetaEvent: 1,
    MultiHitZombies: true,
    StarterKit: true,
    XpMultiplier: 3.0,
    PopulationMultiplier: 0.5,
    PopulationStartMultiplier: 0.5,
    PopulationPeakMultiplier: 1.0,
    PopulationPeakDay: 28,
    RespawnHours: 0.0,
    RespawnUnseenHours: 16.0,
    RespawnMultiplier: 0.0,
    RallyGroupSize: 10,
    Speed: 3,
    Strength: 3,
    Toughness: 3,
    Transmission: 4,
    Mortality: 5,
    Cognition: 3,
    Memory: 3,
    FoodLoot: 6,
    CannedFoodLoot: 6,
    WeaponLoot: 6,
    RangedWeaponLoot: 6,
    AmmoLoot: 6,
    MedicalLoot: 6,
    SurvivalGearsLoot: 6,
    MechanicsLoot: 6,
    LiteratureLoot: 6,
    CarSpawnRate: 5,
    CarGasConsumption: 0.5,
    DamageToPlayerFromHitByACar: 2,
  },
};

function luaInteger(value: number): string {
  return String(Number.isFinite(value) ? Math.round(value) : 0);
}

function luaFloat(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value * 10000) / 10000 : 0;
  const text = String(safe);
  return text.includes('.') ? text : `${text}.0`;
}

function luaBoolean(value: boolean): string {
  return value ? 'true' : 'false';
}

export function generateSandboxVars(config: ZomboidSandboxConfig, toolUrl?: string): string {
  return [
    buildAttributionLine('--', toolUrl),
    '-- servertest_SandboxVars.lua',
    '-- Project Zomboid dedicated server sandbox settings (Build 41 / 42 compatible)',
    '-- Rename the servertest_ prefix to match your server name (-servername).',
    '',
    'SandboxVars = {',
    '    VERSION = 5,',
    '',
    '    -- Time & World',
    `    DayLength = ${luaInteger(config.DayLength)},`,
    `    WaterShut = ${luaInteger(config.WaterShut)},`,
    `    ElecShut = ${luaInteger(config.ElecShut)},`,
    `    Helicopter = ${luaInteger(config.Helicopter)},`,
    `    MetaEvent = ${luaInteger(config.MetaEvent)},`,
    `    MultiHitZombies = ${luaBoolean(config.MultiHitZombies)},`,
    `    StarterKit = ${luaBoolean(config.StarterKit)},`,
    `    XpMultiplier = ${luaFloat(config.XpMultiplier)},`,
    '',
    '    -- Loot & Vehicles',
    `    FoodLoot = ${luaInteger(config.FoodLoot)},`,
    `    CannedFoodLoot = ${luaInteger(config.CannedFoodLoot)},`,
    `    WeaponLoot = ${luaInteger(config.WeaponLoot)},`,
    `    RangedWeaponLoot = ${luaInteger(config.RangedWeaponLoot)},`,
    `    AmmoLoot = ${luaInteger(config.AmmoLoot)},`,
    `    MedicalLoot = ${luaInteger(config.MedicalLoot)},`,
    `    SurvivalGearsLoot = ${luaInteger(config.SurvivalGearsLoot)},`,
    `    MechanicsLoot = ${luaInteger(config.MechanicsLoot)},`,
    `    LiteratureLoot = ${luaInteger(config.LiteratureLoot)},`,
    `    CarSpawnRate = ${luaInteger(config.CarSpawnRate)},`,
    `    CarGasConsumption = ${luaFloat(config.CarGasConsumption)},`,
    `    DamageToPlayerFromHitByACar = ${luaInteger(config.DamageToPlayerFromHitByACar)},`,
    '',
    '    -- Zombie Lore & Infection',
    '    ZombieLore = {',
    `        Speed = ${luaInteger(config.Speed)},`,
    `        Strength = ${luaInteger(config.Strength)},`,
    `        Toughness = ${luaInteger(config.Toughness)},`,
    `        Transmission = ${luaInteger(config.Transmission)},`,
    `        Mortality = ${luaInteger(config.Mortality)},`,
    `        Cognition = ${luaInteger(config.Cognition)},`,
    `        Memory = ${luaInteger(config.Memory)},`,
    '    },',
    '',
    '    -- Zombie Population',
    '    ZombieConfig = {',
    `        PopulationMultiplier = ${luaFloat(config.PopulationMultiplier)},`,
    `        PopulationStartMultiplier = ${luaFloat(config.PopulationStartMultiplier)},`,
    `        PopulationPeakMultiplier = ${luaFloat(config.PopulationPeakMultiplier)},`,
    `        PopulationPeakDay = ${luaInteger(config.PopulationPeakDay)},`,
    `        RespawnHours = ${luaFloat(config.RespawnHours)},`,
    `        RespawnUnseenHours = ${luaFloat(config.RespawnUnseenHours)},`,
    `        RespawnMultiplier = ${luaFloat(config.RespawnMultiplier)},`,
    `        RallyGroupSize = ${luaInteger(config.RallyGroupSize)},`,
    '    },',
    '}',
    '',
  ].join('\n');
}
