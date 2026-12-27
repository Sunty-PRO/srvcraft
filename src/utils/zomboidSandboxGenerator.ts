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
  GlobalMultiplier: number;
  GlobalMultiplierToggle: boolean;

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
  FoodLootNew: number;
  CannedFoodLootNew: number;
  WeaponLootNew: number;
  RangedWeaponLootNew: number;
  AmmoLootNew: number;
  MedicalLootNew: number;
  SurvivalGearsLootNew: number;
  MechanicsLootNew: number;
  LiteratureLootNew: number;
  SkillBookLoot: number;
  RecipeResourceLoot: number;
  OtherLootNew: number;
  HoursForLootRespawn: number;
  MaxItemsForLootRespawn: number;
  ConstructionPreventsLootRespawn: boolean;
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
  DayLength: 4,
  WaterShut: 2,
  ElecShut: 2,
  Helicopter: 2,
  MetaEvent: 2,
  MultiHitZombies: false,
  StarterKit: false,
  GlobalMultiplier: 1.0,
  GlobalMultiplierToggle: true,
  PopulationMultiplier: 0.65,
  PopulationStartMultiplier: 1.0,
  PopulationPeakMultiplier: 1.5,
  PopulationPeakDay: 28,
  RespawnHours: 0.0,
  RespawnUnseenHours: 0.0,
  RespawnMultiplier: 0.0,
  RallyGroupSize: 20,
  Speed: 4,
  Strength: 2,
  Toughness: 4,
  Transmission: 1,
  Mortality: 5,
  Cognition: 3,
  Memory: 2,
  FoodLootNew: 0.8,
  CannedFoodLootNew: 0.6,
  WeaponLootNew: 0.6,
  RangedWeaponLootNew: 1.2,
  AmmoLootNew: 0.6,
  MedicalLootNew: 0.6,
  SurvivalGearsLootNew: 0.6,
  MechanicsLootNew: 0.6,
  LiteratureLootNew: 0.6,
  SkillBookLoot: 0.6,
  RecipeResourceLoot: 0.6,
  OtherLootNew: 0.8,
  HoursForLootRespawn: 0,
  MaxItemsForLootRespawn: 5,
  ConstructionPreventsLootRespawn: true,
  CarSpawnRate: 3,
  CarGasConsumption: 1.0,
  DamageToPlayerFromHitByACar: 1,
};

export const ZOMBOID_SANDBOX_DEFAULTS: ZomboidSandboxConfig = { ...APOCALYPSE };

export const ZOMBOID_SANDBOX_PRESETS: Record<ZomboidSandboxPresetId, ZomboidSandboxConfig> = {
  apocalypse: { ...APOCALYPSE },
  survivor: {
    ...APOCALYPSE,
    StarterKit: true,
    MultiHitZombies: true,
    Toughness: 3,
    MedicalLootNew: 0.8,
    AmmoLootNew: 0.8,
  },
  coop: {
    ...APOCALYPSE,
    DayLength: 4,
    MultiHitZombies: true,
    StarterKit: true,
    GlobalMultiplier: 1.0,
    GlobalMultiplierToggle: true,
    RespawnHours: 0.0,
    RespawnUnseenHours: 0.0,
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
    FoodLootNew: 0.4,
    CannedFoodLootNew: 0.4,
    WeaponLootNew: 0.4,
    RangedWeaponLootNew: 0.6,
    AmmoLootNew: 0.3,
    MedicalLootNew: 0.4,
    SurvivalGearsLootNew: 0.4,
    MechanicsLootNew: 0.4,
    LiteratureLootNew: 0.4,
    SkillBookLoot: 0.4,
    RecipeResourceLoot: 0.4,
    OtherLootNew: 0.4,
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
    GlobalMultiplier: 3.0,
    GlobalMultiplierToggle: true,
    PopulationMultiplier: 0.5,
    PopulationStartMultiplier: 0.5,
    PopulationPeakMultiplier: 1.0,
    PopulationPeakDay: 28,
    RespawnHours: 0.0,
    RespawnUnseenHours: 0.0,
    RespawnMultiplier: 0.0,
    RallyGroupSize: 10,
    Speed: 3,
    Strength: 3,
    Toughness: 3,
    Transmission: 4,
    Mortality: 5,
    Cognition: 3,
    Memory: 3,
    FoodLootNew: 1.5,
    CannedFoodLootNew: 1.5,
    WeaponLootNew: 1.5,
    RangedWeaponLootNew: 2.0,
    AmmoLootNew: 1.5,
    MedicalLootNew: 1.5,
    SurvivalGearsLootNew: 1.5,
    MechanicsLootNew: 1.5,
    LiteratureLootNew: 1.5,
    SkillBookLoot: 1.5,
    RecipeResourceLoot: 1.5,
    OtherLootNew: 1.5,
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

function luaLoot(value: number): string {
  const safe = Number.isFinite(value) ? Math.min(4, Math.max(0, value)) : 0;
  return safe.toFixed(2);
}

function luaBoolean(value: boolean): string {
  return value ? 'true' : 'false';
}

export function generateSandboxVars(config: ZomboidSandboxConfig, toolUrl?: string): string {
  return [
    buildAttributionLine('--', toolUrl),
    '-- servertest_SandboxVars.lua',
    '-- Project Zomboid dedicated server sandbox settings (Build 42, VERSION = 6)',
    '-- Build 41 legacy servers use VERSION = 5 and older keys.',
    '-- Rename the servertest_ prefix to match your server name (-servername).',
    '',
    'SandboxVars = {',
    '    VERSION = 6,',
    '',
    '    -- Time & World',
    `    DayLength = ${luaInteger(config.DayLength)},`,
    `    WaterShut = ${luaInteger(config.WaterShut)},`,
    `    ElecShut = ${luaInteger(config.ElecShut)},`,
    `    Helicopter = ${luaInteger(config.Helicopter)},`,
    `    MetaEvent = ${luaInteger(config.MetaEvent)},`,
    `    MultiHitZombies = ${luaBoolean(config.MultiHitZombies)},`,
    `    StarterKit = ${luaBoolean(config.StarterKit)},`,
    '',
    '    -- Loot & Vehicles',
    `    FoodLootNew = ${luaLoot(config.FoodLootNew)},`,
    `    CannedFoodLootNew = ${luaLoot(config.CannedFoodLootNew)},`,
    `    WeaponLootNew = ${luaLoot(config.WeaponLootNew)},`,
    `    RangedWeaponLootNew = ${luaLoot(config.RangedWeaponLootNew)},`,
    `    AmmoLootNew = ${luaLoot(config.AmmoLootNew)},`,
    `    MedicalLootNew = ${luaLoot(config.MedicalLootNew)},`,
    `    SurvivalGearsLootNew = ${luaLoot(config.SurvivalGearsLootNew)},`,
    `    MechanicsLootNew = ${luaLoot(config.MechanicsLootNew)},`,
    `    LiteratureLootNew = ${luaLoot(config.LiteratureLootNew)},`,
    `    SkillBookLoot = ${luaLoot(config.SkillBookLoot)},`,
    `    RecipeResourceLoot = ${luaLoot(config.RecipeResourceLoot)},`,
    `    OtherLootNew = ${luaLoot(config.OtherLootNew)},`,
    '',
    '    -- Loot respawn (moved from servertest.ini in Build 42)',
    `    HoursForLootRespawn = ${luaInteger(config.HoursForLootRespawn)},`,
    `    MaxItemsForLootRespawn = ${luaInteger(config.MaxItemsForLootRespawn)},`,
    `    ConstructionPreventsLootRespawn = ${luaBoolean(config.ConstructionPreventsLootRespawn)},`,
    '',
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
    '',
    '    -- XP / Skill Multipliers',
    '    MultiplierConfig = {',
    `        Global = ${luaFloat(config.GlobalMultiplier)},`,
    `        GlobalToggle = ${luaBoolean(config.GlobalMultiplierToggle)},`,
    '    },',
    '}',
    '',
  ].join('\n');
}
