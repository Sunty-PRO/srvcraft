import { addBatchAttribution, addShellAttribution } from './attribution';

export type ZomboidModpackWeight = 'light' | 'medium' | 'heavy';
export type ZomboidZombiePreset = 'normal' | 'high' | 'insane';
export type ZomboidServerOs = 'linux' | 'windows';
export type ZomboidGcProfile = 'zgc' | 'g1gc';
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
  os: ZomboidServerOs;
  gc: ZomboidGcProfile;
}

export interface ZomboidRamPresetValues {
  players: number;
  modpack: ZomboidModpackWeight;
  zombies: ZomboidZombiePreset;
  includeOsBuffer: boolean;
}

export interface ZomboidRamPreset {
  id: ZomboidRamPresetId;
  values: ZomboidRamPresetValues;
}

export interface ZomboidRamSpecs {
  heapGb: number;
  osBufferGb: number;
  recommendedHostRamGb: number;
  vcpu: number;
  projectZomboidJson: string;
  startServerScript: string;
  startServerBat: string;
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
// PZwiki Tech Support baseline: 3 GB for the server plus ~500 MB per player
// (4 players = 5 GB). The modpack/zombie estimate is used when it is higher.
const PZWIKI_BASE_HEAP_GB = 3.0;
const PZWIKI_PER_PLAYER_HEAP_GB = 0.5;
const HEAP_TIERS: readonly number[] = [4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 48];
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 100;

export const ZOMBOID_RAM_DEFAULTS: ZomboidRamInput = {
  players: 16,
  modpack: 'light',
  zombies: 'normal',
  includeOsBuffer: true,
  os: 'linux',
  gc: 'zgc',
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

export function getZomboidGcFlags(gc: ZomboidGcProfile): string[] {
  if (gc === 'zgc') {
    return [
      '-XX:+UseZGC',
      '-XX:+AlwaysPreTouch',
      '-XX:-CreateCoredumpOnCrash',
      '-XX:-OmitStackTraceInFastThrow',
    ];
  }

  return [
    '-XX:+UseG1GC',
    '-XX:MaxGCPauseMillis=200',
    '-XX:+ParallelRefProcEnabled',
    '-XX:+DisableExplicitGC',
    '-XX:+AlwaysPreTouch',
  ];
}

export function generateProjectZomboidJson(
  heapGb: number,
  gc: ZomboidGcProfile = 'zgc',
): string {
  return JSON.stringify(
    {
      vmArgs: [
        `-Xms${heapGb}g`,
        `-Xmx${heapGb}g`,
        ...getZomboidGcFlags(gc),
        '-Djava.awt.headless=true',
        '-Dzomboid.steam=1',
        '-Dzomboid.znetlog=1',
      ],
    },
    null,
    2,
  );
}

function buildHostBudgetLine(
  heapGb: number,
  osBufferGb: number,
  recommendedHostRamGb: number,
): string {
  return osBufferGb > 0
    ? `Host budget: ${heapGb} GB heap + ${osBufferGb} GB OS/system buffer = ${recommendedHostRamGb} GB RAM`
    : `Host budget: ${heapGb} GB heap (OS/system buffer not included)`;
}

export function generatePzStartServerScript(
  heapGb: number,
  osBufferGb: number,
  recommendedHostRamGb: number,
  toolUrl?: string,
): string {
  const script = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    '# JVM heap and GC flags are read from ProjectZomboid64.json:',
    `#   -Xms${heapGb}g / -Xmx${heapGb}g`,
    `# ${buildHostBudgetLine(heapGb, osBufferGb, recommendedHostRamGb)}`,
    'cd /home/pzserver/pz-server',
    'exec ./start-server.sh -servername servertest',
  ].join('\n');

  return addShellAttribution(script, toolUrl);
}

export function generatePzStartServerBat(
  heapGb: number,
  gc: ZomboidGcProfile,
  osBufferGb: number,
  recommendedHostRamGb: number,
  toolUrl?: string,
): string {
  const javaLine = [
    '".\\jre64\\bin\\java.exe"',
    '-Djava.awt.headless=true',
    '-Dzomboid.steam=1',
    '-Dzomboid.znetlog=1',
    ...getZomboidGcFlags(gc),
    `-Xms${heapGb}g`,
    `-Xmx${heapGb}g`,
    '-Djava.library.path=natives/;natives/win64/;.',
    '-cp "java/;java/projectzomboid.jar"',
    'zombie.network.GameServer',
    '-servername servertest',
    '-statistic 0',
    '%*',
  ].join(' ');

  const script = [
    '@echo off',
    'setlocal',
    'title Project Zomboid Server (servertest)',
    'cd /d "%~dp0"',
    '',
    'REM Project Zomboid dedicated server launcher (Build 42, Windows)',
    'REM Standalone launcher: save as start_pz.bat next to StartServer64.bat,',
    'REM or use this file as a drop-in replacement for StartServer64.bat.',
    `REM Heap is set directly in the java.exe line below: -Xms${heapGb}g -Xmx${heapGb}g.`,
    'REM Uses the same classpath as stock StartServer64.bat (java/;java/projectzomboid.jar), so no stock script variables are needed.',
    `REM ${buildHostBudgetLine(heapGb, osBufferGb, recommendedHostRamGb)}`,
    '',
    'if not exist "jre64\\bin\\java.exe" (',
    '  echo jre64\\bin\\java.exe not found in %~dp0',
    '  echo Install the Project Zomboid Dedicated Server files into this folder first ^(Steam app 380870^).',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    javaLine,
    '',
    'echo.',
    'echo Server stopped.',
    'pause',
  ].join('\n');

  return addBatchAttribution(script, toolUrl);
}

export function calculateZomboidRam(
  input: ZomboidRamInput,
  toolUrl?: string,
): ZomboidRamSpecs {
  const players = clampPlayers(input.players);
  const rawHeapGb = Math.max(
    BASE_HEAP_GB[input.modpack] +
      PER_PLAYER_HEAP_GB * players * ZOMBIE_MULTIPLIER[input.zombies],
    PZWIKI_BASE_HEAP_GB + PZWIKI_PER_PLAYER_HEAP_GB * players,
  );
  const heapGb = snapHeapGb(rawHeapGb);
  const osBufferGb = input.includeOsBuffer ? (heapGb >= 16 ? 4 : 2) : 0;
  const recommendedHostRamGb = heapGb + osBufferGb;
  const vcpu = heapGb <= 6 ? 2 : heapGb <= 12 ? 4 : heapGb <= 24 ? 6 : 8;

  return {
    heapGb,
    osBufferGb,
    recommendedHostRamGb,
    vcpu,
    projectZomboidJson: generateProjectZomboidJson(heapGb, input.gc),
    startServerScript: generatePzStartServerScript(
      heapGb,
      osBufferGb,
      recommendedHostRamGb,
      toolUrl,
    ),
    startServerBat: generatePzStartServerBat(
      heapGb,
      input.gc,
      osBufferGb,
      recommendedHostRamGb,
      toolUrl,
    ),
  };
}
