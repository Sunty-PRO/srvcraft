import { addShellAttribution } from './attribution';

export type ZomboidModpackWeight = 'light' | 'medium' | 'heavy';
export type ZomboidZombiePreset = 'normal' | 'high' | 'insane';
export type ZomboidRamPresetId =
  | 'vanillaCoop'
  | 'moddedFriends'
  | 'heavyRp'
  | 'largeCommunity';

export interface ZomboidRamInput {
  players: number;
  modpack: ZomboidModpackWeight;
  zombies: ZomboidZombiePreset;
  includeOsBuffer: boolean;
}

export interface ZomboidRamPreset {
  id: ZomboidRamPresetId;
  values: ZomboidRamInput;
}

export interface ZomboidRamSpecs {
  heapGb: number;
  osBufferGb: number;
  recommendedHostRamGb: number;
  vcpu: number;
  projectZomboidJson: string;
  startServerScript: string;
}

const BASE_HEAP_GB: Record<ZomboidModpackWeight, number> = {
  light: 2.0,
  medium: 4.0,
  heavy: 6.5,
};

const ZOMBIE_MULTIPLIER: Record<ZomboidZombiePreset, number> = {
  normal: 1.0,
  high: 1.2,
  insane: 1.45,
};

const PER_PLAYER_HEAP_GB = 0.45;
const HEAP_TIERS: readonly number[] = [4, 6, 8, 10, 12, 16, 20, 24, 32, 48];
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 100;

export const ZOMBOID_RAM_DEFAULTS: ZomboidRamInput = {
  players: 16,
  modpack: 'light',
  zombies: 'normal',
  includeOsBuffer: true,
};

export const ZOMBOID_RAM_PRESETS: readonly ZomboidRamPreset[] = [
  {
    id: 'vanillaCoop',
    values: { players: 6, modpack: 'light', zombies: 'normal', includeOsBuffer: true },
  },
  {
    id: 'moddedFriends',
    values: { players: 12, modpack: 'medium', zombies: 'normal', includeOsBuffer: true },
  },
  {
    id: 'heavyRp',
    values: { players: 32, modpack: 'heavy', zombies: 'high', includeOsBuffer: true },
  },
  {
    id: 'largeCommunity',
    values: { players: 64, modpack: 'heavy', zombies: 'high', includeOsBuffer: true },
  },
];

function clampPlayers(value: number): number {
  if (!Number.isFinite(value)) return ZOMBOID_RAM_DEFAULTS.players;
  return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(value)));
}

function snapHeapGb(rawHeapGb: number): number {
  for (const tier of HEAP_TIERS) {
    if (rawHeapGb <= tier) return tier;
  }
  return Math.ceil(rawHeapGb / 8) * 8;
}

export function isZomboidRamPresetActive(
  input: ZomboidRamInput,
  preset: ZomboidRamPreset,
): boolean {
  return (
    input.players === preset.values.players &&
    input.modpack === preset.values.modpack &&
    input.zombies === preset.values.zombies &&
    input.includeOsBuffer === preset.values.includeOsBuffer
  );
}

export function generateProjectZomboidJson(heapGb: number): string {
  return JSON.stringify(
    {
      vmArgs: [
        `-Xms${heapGb}g`,
        `-Xmx${heapGb}g`,
        '-XX:+UseG1GC',
        '-XX:MaxGCPauseMillis=200',
        '-XX:+ParallelRefProcEnabled',
        '-XX:+DisableExplicitGC',
        '-XX:+AlwaysPreTouch',
        '-Djava.awt.headless=true',
        '-Dzomboid.steam=1',
        '-Dzomboid.znetlog=1',
      ],
    },
    null,
    2,
  );
}

export function generatePzStartServerScript(
  heapGb: number,
  osBufferGb: number,
  recommendedHostRamGb: number,
  toolUrl?: string,
): string {
  const budgetLine =
    osBufferGb > 0
      ? `# Host budget: ${heapGb} GB heap + ${osBufferGb} GB OS/system buffer = ${recommendedHostRamGb} GB RAM`
      : `# Host budget: ${heapGb} GB heap (OS/system buffer not included)`;

  const script = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    '# JVM heap is read from ProjectZomboid64.json:',
    `#   -Xms${heapGb}g / -Xmx${heapGb}g`,
    budgetLine,
    'cd /home/pzserver/pz-server',
    'exec ./start-server.sh -servername servertest',
  ].join('\n');

  return addShellAttribution(script, toolUrl);
}

export function calculateZomboidRam(
  input: ZomboidRamInput,
  toolUrl?: string,
): ZomboidRamSpecs {
  const players = clampPlayers(input.players);
  const rawHeapGb =
    BASE_HEAP_GB[input.modpack] +
    PER_PLAYER_HEAP_GB * players * ZOMBIE_MULTIPLIER[input.zombies];
  const heapGb = snapHeapGb(rawHeapGb);
  const osBufferGb = input.includeOsBuffer ? (heapGb >= 16 ? 4 : 2) : 0;
  const recommendedHostRamGb = heapGb + osBufferGb;
  const vcpu = heapGb <= 6 ? 2 : heapGb <= 12 ? 4 : heapGb <= 24 ? 6 : 8;

  return {
    heapGb,
    osBufferGb,
    recommendedHostRamGb,
    vcpu,
    projectZomboidJson: generateProjectZomboidJson(heapGb),
    startServerScript: generatePzStartServerScript(
      heapGb,
      osBufferGb,
      recommendedHostRamGb,
      toolUrl,
    ),
  };
}
