import { addHashAttribution, addShellAttribution } from './attribution';

export type ValheimModdingTier = 'vanilla' | 'light' | 'heavy';
export type ValheimWorldDensity = 'fresh' | 'mid' | 'late';
export type ValheimRamPresetId =
  | 'smallCoop'
  | 'bepinexFriends'
  | 'heavyMegabase'
  | 'crossplay';

export interface ValheimRamInput {
  players: number;
  modding: ValheimModdingTier;
  world: ValheimWorldDensity;
  crossplay: boolean;
}

export interface ValheimRamPreset {
  id: ValheimRamPresetId;
  values: ValheimRamInput;
}

export interface ValheimRamSpecs {
  players: number;
  recommendedRamGb: number;
  uploadBandwidthMbps: number;
  vcpu: number;
  showBandwidthTip: boolean;
  startHeadlessScript: string;
  dockerConfig: string;
}

const BASE_RAM_GB: Record<ValheimModdingTier, number> = {
  vanilla: 2.0,
  light: 3.2,
  heavy: 4.8,
};

const WORLD_MULTIPLIER: Record<ValheimWorldDensity, number> = {
  fresh: 1.0,
  mid: 1.2,
  late: 1.45,
};

const MODDING_LABEL: Record<ValheimModdingTier, string> = {
  vanilla: 'Vanilla',
  light: 'BepInEx Light',
  heavy: 'Heavy Modpack',
};

const WORLD_LABEL: Record<ValheimWorldDensity, string> = {
  fresh: 'Fresh / Compact',
  mid: 'Mid-Game',
  late: 'Late-Game Megabases',
};

const PER_PLAYER_RAM_GB = 0.25;
const OS_BUFFER_GB = 1.5;
const RAM_TIERS: readonly number[] = [4, 6, 8, 12, 16];
const PLAYER_BANDWIDTH_MBPS = 1.6;
const MIN_UPLOAD_MBPS = 10;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 20;

export const VALHEIM_RAM_DEFAULTS: ValheimRamInput = {
  players: 6,
  modding: 'vanilla',
  world: 'mid',
  crossplay: false,
};

export const VALHEIM_RAM_PRESETS: readonly ValheimRamPreset[] = [
  {
    id: 'smallCoop',
    values: { players: 4, modding: 'vanilla', world: 'fresh', crossplay: false },
  },
  {
    id: 'bepinexFriends',
    values: { players: 8, modding: 'light', world: 'mid', crossplay: false },
  },
  {
    id: 'heavyMegabase',
    values: { players: 12, modding: 'heavy', world: 'late', crossplay: false },
  },
  {
    id: 'crossplay',
    values: { players: 6, modding: 'vanilla', world: 'mid', crossplay: true },
  },
];

function clampPlayers(value: number): number {
  if (!Number.isFinite(value)) return VALHEIM_RAM_DEFAULTS.players;
  return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(value)));
}

function snapRamGb(rawRamGb: number): number {
  for (const tier of RAM_TIERS) {
    if (rawRamGb <= tier) return tier;
  }
  return Math.ceil(rawRamGb / 4) * 4;
}

export function isValheimRamPresetActive(
  input: ValheimRamInput,
  preset: ValheimRamPreset,
): boolean {
  return (
    input.players === preset.values.players &&
    input.modding === preset.values.modding &&
    input.world === preset.values.world &&
    input.crossplay === preset.values.crossplay
  );
}

export function generateValheimStartScript(
  input: ValheimRamInput,
  players: number,
  recommendedRamGb: number,
  uploadBandwidthMbps: number,
  vcpu: number,
  toolUrl?: string,
): string {
  const crossplayLine = input.crossplay ? ' \\\n  -crossplay' : '';

  const script = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    `# Sizing: ${recommendedRamGb} GB RAM | ${uploadBandwidthMbps} Mbps upload | ${vcpu} vCPU`,
    `# Profile: ${players} players | ${MODDING_LABEL[input.modding]} | ${WORLD_LABEL[input.world]}`,
    'export SteamAppId=892970',
    'export SteamGameId=892970',
    'export LD_LIBRARY_PATH="./linux64:${LD_LIBRARY_PATH:-}"',
    '',
    './valheim_server.x86_64 -nographics -batchmode \\',
    '  -name "SrvCraft Valheim" \\',
    '  -port 2456 \\',
    '  -world "Dedicated" \\',
    '  -password "CHANGE_ME_LONG_PASSWORD" \\',
    `  -public 1${crossplayLine}`,
  ].join('\n');

  return addShellAttribution(script, toolUrl);
}

export function generateValheimDockerConfig(
  input: ValheimRamInput,
  recommendedRamGb: number,
  uploadBandwidthMbps: number,
  vcpu: number,
  toolUrl?: string,
): string {
  const lines = [
    '# ghcr.io/community-valheim-tools/valheim-server sizing from SrvCraft',
    `# Recommended: ${recommendedRamGb} GB RAM | ${uploadBandwidthMbps} Mbps upload | ${vcpu} vCPU`,
    'services:',
    '  valheim:',
    '    image: ghcr.io/community-valheim-tools/valheim-server:latest',
    '    container_name: valheim',
    `    mem_limit: ${recommendedRamGb}g`,
    '    ports:',
    '      - "2456-2457:2456-2457/udp"',
    '    environment:',
    '      SERVER_NAME: "SrvCraft Valheim"',
    '      WORLD_NAME: "Dedicated"',
    '      SERVER_PASS: "CHANGE_ME_LONG_PASSWORD"',
    '      SERVER_PORT: "2456"',
    '      SERVER_PUBLIC: "true"',
  ];

  if (input.crossplay) {
    lines.push('      SERVER_ARGS: "-crossplay"');
  }

  lines.push(
    '    volumes:',
    '      - ./config:/config',
    '      - ./data:/opt/valheim',
    '    restart: unless-stopped',
    '    stop_grace_period: 2m',
  );

  return addHashAttribution(lines.join('\n'), toolUrl);
}

export function calculateValheimRam(
  input: ValheimRamInput,
  toolUrl?: string,
): ValheimRamSpecs {
  const players = clampPlayers(input.players);
  const worldMultiplier = WORLD_MULTIPLIER[input.world];
  const rawRamGb =
    BASE_RAM_GB[input.modding] +
    PER_PLAYER_RAM_GB * players * worldMultiplier +
    OS_BUFFER_GB;
  const recommendedRamGb = snapRamGb(rawRamGb);

  const uploadBandwidthMbps = Math.max(
    MIN_UPLOAD_MBPS,
    Math.ceil(players * PLAYER_BANDWIDTH_MBPS * worldMultiplier),
  );

  const vcpu =
    players >= 13 || input.world === 'late'
      ? 6
      : players >= 7 || input.modding !== 'vanilla'
        ? 4
        : 2;

  const normalized: ValheimRamInput = { ...input, players };

  return {
    players,
    recommendedRamGb,
    uploadBandwidthMbps,
    vcpu,
    showBandwidthTip: players >= 6,
    startHeadlessScript: generateValheimStartScript(
      normalized,
      players,
      recommendedRamGb,
      uploadBandwidthMbps,
      vcpu,
      toolUrl,
    ),
    dockerConfig: generateValheimDockerConfig(
      normalized,
      recommendedRamGb,
      uploadBandwidthMbps,
      vcpu,
      toolUrl,
    ),
  };
}
