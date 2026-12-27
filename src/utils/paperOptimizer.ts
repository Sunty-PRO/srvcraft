import { addHashAttribution } from './attribution';

export type RedstoneImplementation = 'VANILLA' | 'EIGENCRAFT' | 'ALTERNATE_CURRENT';
export type ChunkUnloadDelay = '5s' | '10s';

export interface OptimizerSettings {
  // bukkit.yml
  spawnMonsters: number;
  spawnAnimals: number;
  spawnWaterAmbient: number;
  spawnAmbient: number;
  ticksPerMonsterSpawns: number;
  autosave: number;

  // spigot.yml
  mergeItemRadius: number;
  mergeExpRadius: number;
  activationMonsters: number;
  activationAnimals: number;
  activationRaiders: number;
  activationMisc: number;
  hopperTransfer: number;
  hopperCheck: number;
  maxEntityCollisions: number;
  nerfSpawnerMobs: boolean;

  // config/paper-world-defaults.yml
  maxAutoSaveChunksPerTick: number;
  preventMovingIntoUnloadedChunks: boolean;
  optimizeExplosions: boolean;
  redstoneImplementation: RedstoneImplementation;
  altItemDespawnRate: boolean;
  disableHopperMoveEvent: boolean;
  perPlayerMobSpawns: boolean;
  delayChunkUnloadsBy: ChunkUnloadDelay;
  fixClimbingBypassingCrammingRule: boolean;
}

export type PresetId = 'vanilla' | 'balanced' | 'highOnline' | 'lowVps';
export type PresetSelection = PresetId | 'custom';

export const PRESET_IDS: readonly PresetId[] = ['vanilla', 'balanced', 'highOnline', 'lowVps'];

/**
 * Vanilla-friendly defaults (Bukkit / Spigot / Paper stock behaviour).
 * Presets below only override the keys they intentionally tune.
 */
const BASE_SETTINGS: OptimizerSettings = {
  spawnMonsters: 70,
  spawnAnimals: 10,
  spawnWaterAmbient: 5,
  spawnAmbient: 15,
  ticksPerMonsterSpawns: 1,
  autosave: 6000,

  mergeItemRadius: 2.5,
  mergeExpRadius: 3.0,
  activationMonsters: 32,
  activationAnimals: 16,
  activationRaiders: 48,
  activationMisc: 16,
  hopperTransfer: 8,
  hopperCheck: 1,
  maxEntityCollisions: 8,
  nerfSpawnerMobs: false,

  maxAutoSaveChunksPerTick: 24,
  preventMovingIntoUnloadedChunks: false,
  optimizeExplosions: true,
  redstoneImplementation: 'VANILLA',
  altItemDespawnRate: false,
  disableHopperMoveEvent: false,
  perPlayerMobSpawns: true,
  delayChunkUnloadsBy: '10s',
  fixClimbingBypassingCrammingRule: false,
};

export const PRESETS: Record<PresetId, OptimizerSettings> = {
  // Vanilla-Friendly (10–25 players): keeps mob/iron farms 100% intact,
  // applies only safe Paper wins.
  vanilla: {
    ...BASE_SETTINGS,
    maxAutoSaveChunksPerTick: 8,
    preventMovingIntoUnloadedChunks: true,
    optimizeExplosions: true,
    redstoneImplementation: 'ALTERNATE_CURRENT',
    perPlayerMobSpawns: true,
  },

  // Balanced SMP (25–60 players): moderate caps for steady TPS.
  balanced: {
    ...BASE_SETTINGS,
    spawnMonsters: 50,
    spawnAnimals: 8,
    spawnWaterAmbient: 4,
    spawnAmbient: 10,
    activationMonsters: 24,
    activationAnimals: 16,
    activationRaiders: 32,
    activationMisc: 12,
    mergeItemRadius: 3.5,
    mergeExpRadius: 3.0,
    maxEntityCollisions: 2,
    maxAutoSaveChunksPerTick: 8,
    preventMovingIntoUnloadedChunks: true,
    optimizeExplosions: true,
    redstoneImplementation: 'ALTERNATE_CURRENT',
    altItemDespawnRate: true,
    perPlayerMobSpawns: true,
    fixClimbingBypassingCrammingRule: true,
  },

  // High Online / Anarchy (60+ players): aggressive TPS protection.
  highOnline: {
    ...BASE_SETTINGS,
    spawnMonsters: 35,
    spawnAnimals: 5,
    spawnWaterAmbient: 3,
    spawnAmbient: 8,
    ticksPerMonsterSpawns: 2,
    activationMonsters: 16,
    activationAnimals: 12,
    activationRaiders: 24,
    activationMisc: 8,
    mergeItemRadius: 4.0,
    mergeExpRadius: 6.0,
    hopperCheck: 3,
    maxEntityCollisions: 2,
    nerfSpawnerMobs: true,
    maxAutoSaveChunksPerTick: 8,
    preventMovingIntoUnloadedChunks: true,
    optimizeExplosions: true,
    redstoneImplementation: 'ALTERNATE_CURRENT',
    altItemDespawnRate: true,
    disableHopperMoveEvent: true,
    perPlayerMobSpawns: true,
    fixClimbingBypassingCrammingRule: true,
  },

  // Low-End VPS (2–4 GB RAM): minimizes chunk and entity memory load.
  lowVps: {
    ...BASE_SETTINGS,
    spawnMonsters: 30,
    spawnAnimals: 6,
    spawnWaterAmbient: 3,
    spawnAmbient: 8,
    mergeItemRadius: 3.5,
    mergeExpRadius: 4.0,
    activationMonsters: 16,
    activationAnimals: 14,
    activationRaiders: 32,
    activationMisc: 12,
    hopperCheck: 2,
    maxEntityCollisions: 2,
    maxAutoSaveChunksPerTick: 6,
    preventMovingIntoUnloadedChunks: true,
    optimizeExplosions: true,
    redstoneImplementation: 'ALTERNATE_CURRENT',
    altItemDespawnRate: true,
    perPlayerMobSpawns: true,
    delayChunkUnloadsBy: '5s',
    fixClimbingBypassingCrammingRule: true,
  },
};

function formatInt(value: number): string {
  return String(Math.round(value));
}

function formatFloat(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

function formatBool(value: boolean): string {
  return value ? 'true' : 'false';
}

const REDSTONE_COMMENTS: Record<RedstoneImplementation, string> = {
  VANILLA: 'Unmodified vanilla redstone engine (best compatibility)',
  EIGENCRAFT: 'Fastest engine; can change complex redstone behavior',
  ALTERNATE_CURRENT: 'Faster engine that keeps vanilla redstone behavior',
};

export function generateBukkitYml(s: OptimizerSettings, toolUrl?: string): string {
  const lines = [
    '# bukkit.yml — Paper / Spigot Config Optimizer',
    '# Merge these keys into your server-root bukkit.yml and back it up before restarting.',
    '',
    'spawn-limits:',
    `  monsters: ${formatInt(s.spawnMonsters)} # Max loaded monsters per player chunk area (default 70)`,
    `  animals: ${formatInt(s.spawnAnimals)} # Max loaded animals per player area (default 10)`,
    `  water-ambient: ${formatInt(s.spawnWaterAmbient)} # Squids, fish, dolphins (default 5)`,
    `  ambient: ${formatInt(s.spawnAmbient)} # Bats (default 15)`,
    '',
    'ticks-per:',
    `  monster-spawns: ${formatInt(s.ticksPerMonsterSpawns)} # Attempt monster spawns every N ticks (default 1)`,
    `  autosave: ${formatInt(s.autosave)} # Auto-save interval in ticks (6000 = 5 minutes)`,
  ];

  return addHashAttribution(`${lines.join('\n')}\n`, toolUrl);
}

export function generateSpigotYml(s: OptimizerSettings, toolUrl?: string): string {
  const lines = [
    '# spigot.yml — Paper / Spigot Config Optimizer',
    '# Merge these keys into world-settings.default in your server-root spigot.yml.',
    '',
    'world-settings:',
    '  default:',
    '    merge-radius:',
    `      item: ${formatFloat(s.mergeItemRadius)} # Merge nearby item drops inside this radius (default 2.5)`,
    `      exp: ${formatFloat(s.mergeExpRadius)} # Merge XP orbs inside this radius (default 3.0)`,
    '    entity-activation-range:',
    `      monsters: ${formatInt(s.activationMonsters)} # Tick monsters only within this range (default 32)`,
    `      animals: ${formatInt(s.activationAnimals)} # Tick animals only within this range (default 16)`,
    `      raiders: ${formatInt(s.activationRaiders)} # Tick raiders only within this range (default 48)`,
    `      misc: ${formatInt(s.activationMisc)} # Tick other entities only within this range (default 16)`,
    `    hopper-transfer: ${formatInt(s.hopperTransfer)} # Ticks between hopper item transfers (default 8)`,
    `    hopper-check: ${formatInt(s.hopperCheck)} # Ticks between hopper inventory checks (default 1)`,
    `    max-entity-collisions: ${formatInt(s.maxEntityCollisions)} # Max collisions handled per entity (default 8)`,
    `    nerf-spawner-mobs: ${formatBool(s.nerfSpawnerMobs)} # Disable spawner mob AI to save TPS (default false)`,
  ];

  return addHashAttribution(`${lines.join('\n')}\n`, toolUrl);
}

export function generatePaperWorldDefaultsYml(s: OptimizerSettings, toolUrl?: string): string {
  const lines = [
    '# config/paper-world-defaults.yml — Paper 1.20–1.21.11 & 26.1+ (replaces the old paper.yml)',
    '# Global Paper settings live in config/paper-global.yml and are configured separately.',
    '# Merge these keys into your existing file and back it up before restarting.',
    '',
    'chunks:',
    '  autosave:',
    `    max-auto-save-chunks-per-tick: ${formatInt(s.maxAutoSaveChunksPerTick)} # Spread auto-save work across ticks (default 24)`,
    `  delay-chunk-unloads-by: ${s.delayChunkUnloadsBy} # Keep chunks loaded briefly after players leave (default 10s)`,
    `  prevent-moving-into-unloaded-chunks: ${formatBool(s.preventMovingIntoUnloadedChunks)} # Block movement into unloaded chunks instead of loading them`,
    '',
    'collisions:',
    `  fix-climbing-bypassing-cramming-rule: ${formatBool(s.fixClimbingBypassingCrammingRule)} # Stop climbing mobs from bypassing cramming limits`,
    `  max-entity-collisions: ${formatInt(s.maxEntityCollisions)} # Max collisions handled per entity (default 8)`,
    '',
    'entities:',
    '  spawning:',
    `    per-player-mob-spawns: ${formatBool(s.perPlayerMobSpawns)} # Scale mob caps with online players (default true)`,
    '    alt-item-despawn-rate:',
    `      enabled: ${formatBool(s.altItemDespawnRate)} # Faster despawn for cobblestone, dirt, netherrack and similar items`,
    '',
    'environment:',
    `  optimize-explosions: ${formatBool(s.optimizeExplosions)} # Faster explosion math with the same visible result`,
    '',
    'hopper:',
    `  disable-hopper-move-event: ${formatBool(s.disableHopperMoveEvent)} # Skip hopper move events when no plugin listens (default false)`,
    '',
    'misc:',
    `  redstone-implementation: ${s.redstoneImplementation} # ${REDSTONE_COMMENTS[s.redstoneImplementation]}`,
  ];

  return addHashAttribution(`${lines.join('\n')}\n`, toolUrl);
}
