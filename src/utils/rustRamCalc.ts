import { buildAttributionLine } from './attribution';

export type RustModdingTier = 'vanilla' | 'light' | 'heavy';
export type RustWipeStage = 'fresh' | 'mid' | 'late';
export type RustRamPresetId =
  | 'smallFastWipe'
  | 'vanillaMonthly'
  | 'modded2x'
  | 'highPopMain';

export interface RustRamInput {
  worldsize: number;
  maxPlayers: number;
  modding: RustModdingTier;
  wipeStage: RustWipeStage;
}

export interface RustRamPreset {
  id: RustRamPresetId;
  values: RustRamInput;
}

export interface RustRamSpecs {
  mapBaseGb: number;
  recommendedRamGb: number;
  peakEntities: number;
  gcBufferMb: 2048 | 4096;
  startupFlags: string;
  perfCfg: string;
}

const MAP_BASE_COEFFICIENT = 0.44;
const MAP_BASE_OFFSET_GB = 0.5;
const PLAYER_RAM_GB = 0.035;
const OS_BUFFER_GB = 2;
const RAM_TIERS: readonly number[] = [12, 16, 24, 32, 48, 64];
const MIN_WORLDSIZE = 1000;
const MAX_WORLDSIZE = 6000;
const MIN_PLAYERS = 20;
const MAX_PLAYERS = 500;

const PLUGIN_RAM_GB: Record<RustModdingTier, number> = {
  vanilla: 0,
  light: 1.5,
  heavy: 3.5,
};

const WIPE_RAM_GB: Record<RustWipeStage, number> = {
  fresh: 0,
  mid: 2.5,
  late: 5.5,
};

const WIPE_ENTITY_MULTIPLIER: Record<RustWipeStage, number> = {
  fresh: 0.8,
  mid: 1.15,
  late: 1.55,
};

const MODDING_ENTITY_MULTIPLIER: Record<RustModdingTier, number> = {
  vanilla: 1.0,
  light: 1.1,
  heavy: 1.25,
};

export const RUST_RAM_DEFAULTS: RustRamInput = {
  worldsize: 4000,
  maxPlayers: 100,
  modding: 'vanilla',
  wipeStage: 'late',
};

export const RUST_RAM_PRESETS: readonly RustRamPreset[] = [
  {
    id: 'smallFastWipe',
    values: { worldsize: 2000, maxPlayers: 50, modding: 'vanilla', wipeStage: 'fresh' },
  },
  {
    id: 'vanillaMonthly',
    values: { worldsize: 4000, maxPlayers: 100, modding: 'vanilla', wipeStage: 'late' },
  },
  {
    id: 'modded2x',
    values: { worldsize: 4250, maxPlayers: 200, modding: 'heavy', wipeStage: 'mid' },
  },
  {
    id: 'highPopMain',
    values: { worldsize: 4500, maxPlayers: 350, modding: 'light', wipeStage: 'late' },
  },
];

function clampWorldsize(value: number): number {
  if (!Number.isFinite(value)) return RUST_RAM_DEFAULTS.worldsize;
  return Math.min(MAX_WORLDSIZE, Math.max(MIN_WORLDSIZE, Math.round(value)));
}

function clampPlayers(value: number): number {
  if (!Number.isFinite(value)) return RUST_RAM_DEFAULTS.maxPlayers;
  return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(value)));
}

function snapRamGb(rawRamGb: number): number {
  for (const tier of RAM_TIERS) {
    if (rawRamGb <= tier) return tier;
  }
  return Math.ceil(rawRamGb / 8) * 8;
}

// Facepunch publishes 12 GB free/available RAM for the server process, not total host RAM.
export const RUST_MIN_HOST_RAM_GB = 12;
export const RUST_MIN_HOST_DISK_GB = 15;

export function isRustRamPresetActive(input: RustRamInput, preset: RustRamPreset): boolean {
  return (
    input.worldsize === preset.values.worldsize &&
    input.maxPlayers === preset.values.maxPlayers &&
    input.modding === preset.values.modding &&
    input.wipeStage === preset.values.wipeStage
  );
}

export function generateRustStartupFlags(
  input: RustRamInput,
  recommendedRamGb: number,
  gcBufferMb: number,
  toolUrl?: string,
): string {
  return [
    buildAttributionLine('#', toolUrl),
    `# SrvCraft Rust startup flags (recommended host RAM: ${recommendedRamGb} GB, including OS headroom)`,
    `# Facepunch minimum: ${RUST_MIN_HOST_RAM_GB} GB free RAM for the server process (6k maps need more) and ${RUST_MIN_HOST_DISK_GB} GB free SSD/NVMe.`,
    '# The 12 GB is free/available RAM for Rust, not a 12g container cap: leave OS and map-generation headroom on the host.',
    '# Verify +server.identity and all ports (28015/udp game, 28017/udp query, 28016/tcp RCON localhost only, 28082/tcp Rust+ optional) with the Rust Start Script Generator.',
    './RustDedicated -batchmode \\',
    '  +server.identity "my-rust" \\',
    '  +server.hostname "SrvCraft Rust" \\',
    `  +server.worldsize ${input.worldsize} \\`,
    `  +server.maxplayers ${input.maxPlayers} \\`,
    '  +server.seed 12345 \\',
    '  +server.port 28015 \\',
    '  +server.queryport 28017 \\',
    '  +rcon.web 1 \\',
    '  +rcon.port 28016 \\',
    '  +rcon.password "CHANGE_ME_LONG_RANDOM_PASSWORD" \\',
    '  +app.port 28082 \\',
    '  +fps.limit 30 \\',
    `  +gc.buffer ${gcBufferMb}`,
  ].join('\n');
}

export function generateRustPerfCfg(gcBufferMb: number, toolUrl?: string): string {
  return [
    buildAttributionLine('#', toolUrl),
    '# SrvCraft Rust GC & performance tuning',
    `gc.buffer ${gcBufferMb}`,
    'gc.incremental_milliseconds 3',
    'server.saveinterval 600',
    'fps.limit 30',
  ].join('\n');
}

export function calculateRustRam(input: RustRamInput, toolUrl?: string): RustRamSpecs {
  const worldsize = clampWorldsize(input.worldsize);
  const maxPlayers = clampPlayers(input.maxPlayers);
  const normalized: RustRamInput = {
    worldsize,
    maxPlayers,
    modding: input.modding,
    wipeStage: input.wipeStage,
  };

  const areaFactor = Math.pow(worldsize / 1000, 2);
  const mapBaseGb = MAP_BASE_COEFFICIENT * areaFactor + MAP_BASE_OFFSET_GB;
  const rawRamGb =
    mapBaseGb +
    maxPlayers * PLAYER_RAM_GB +
    PLUGIN_RAM_GB[input.modding] +
    WIPE_RAM_GB[input.wipeStage] +
    OS_BUFFER_GB;
  // Facepunch's 12 GB is free RAM for the server process; add OS/map-generation headroom
  // before rounding to a host RAM tier (12 GB free + 2 GB headroom rounds up to 16 GB).
  const minimumHostRamGb = RUST_MIN_HOST_RAM_GB + OS_BUFFER_GB;
  const recommendedRamGb = snapRamGb(Math.max(rawRamGb, minimumHostRamGb));

  const rawEntities =
    (areaFactor * 10000 + maxPlayers * 150) *
    WIPE_ENTITY_MULTIPLIER[input.wipeStage] *
    MODDING_ENTITY_MULTIPLIER[input.modding];
  const peakEntities = Math.round(rawEntities / 1000) * 1000;

  const gcBufferMb: 2048 | 4096 = recommendedRamGb <= 16 ? 2048 : 4096;

  return {
    mapBaseGb,
    recommendedRamGb,
    peakEntities,
    gcBufferMb,
    startupFlags: generateRustStartupFlags(normalized, recommendedRamGb, gcBufferMb, toolUrl),
    perfCfg: generateRustPerfCfg(gcBufferMb, toolUrl),
  };
}
