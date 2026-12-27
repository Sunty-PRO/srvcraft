export type MinecraftSoftware = 'vanilla' | 'paper' | 'fabric' | 'forge';

export type CpuRecommendation = '2 vCPU' | '3–4 vCPU' | '4–6+ vCPU';

export interface MinecraftSpecsInput {
  software: MinecraftSoftware;
  players: number;
  mods: number;
}

export interface MinecraftSpecs {
  minRamGb: number;
  recommendedRamGb: number;
  cpuCores: CpuRecommendation;
  storageGb: number;
  jvmXmsXmx: string;
}

const SOFTWARE_BASE_RAM_GB: Record<MinecraftSoftware, number> = {
  vanilla: 2.0,
  paper: 1.5,
  fabric: 2.0,
  forge: 2.5,
};

const RAM_PER_PLAYER_GB: Record<MinecraftSoftware, number> = {
  vanilla: 0.15,
  paper: 0.1,
  fabric: 0.12,
  forge: 0.15,
};

const RAM_PER_MOD_GB: Record<MinecraftSoftware, number> = {
  vanilla: 0,
  paper: 0.04,
  fabric: 0.03,
  forge: 0.06,
};

const MIN_TEST_RAM_GB = 2;
const PAPERMC_RECOMMENDED_MIN_GB = 6;
const JVM_OVERHEAD_GB = 1.5;
const BASE_STORAGE_GB = 10;
const STORAGE_PER_PLAYER_GB = 0.5;
const STORAGE_PER_MOD_GB = 0.1;

function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function roundUpSafe(value: number): number {
  return Math.ceil(Number(value.toFixed(6)));
}

export function calculateMinecraftSpecs(input: MinecraftSpecsInput): MinecraftSpecs {
  const players = clampNonNegative(input.players);
  const mods = input.software === 'vanilla' ? 0 : clampNonNegative(input.mods);

  const rawRam =
    SOFTWARE_BASE_RAM_GB[input.software] +
    RAM_PER_PLAYER_GB[input.software] * players +
    RAM_PER_MOD_GB[input.software] * mods;

  // 2 GB is only enough for a small smoke test. PaperMC recommends at least
  // 6-10 GB even for a handful of players, so the recommended figure starts at 6 GB
  // and scales upward with player count, plugins and mods.
  const minRamGb = MIN_TEST_RAM_GB;
  const recommendedRamGb = Math.max(PAPERMC_RECOMMENDED_MIN_GB, roundUpSafe(rawRam));
  const jvmHeapGb = Math.max(1, Math.round((recommendedRamGb - JVM_OVERHEAD_GB) * 2) / 2);

  let cpuCores: CpuRecommendation;
  if (players <= 10 && mods <= 20) {
    cpuCores = '2 vCPU';
  } else if (players <= 30 && mods <= 80) {
    cpuCores = '3–4 vCPU';
  } else {
    cpuCores = '4–6+ vCPU';
  }

  const rawStorage =
    BASE_STORAGE_GB + STORAGE_PER_PLAYER_GB * players + STORAGE_PER_MOD_GB * mods;
  const storageGb = Math.round(rawStorage / 5) * 5;

  return {
    minRamGb,
    recommendedRamGb,
    cpuCores,
    storageGb,
    jvmXmsXmx: `-Xms${jvmHeapGb}G -Xmx${jvmHeapGb}G`,
  };
}
