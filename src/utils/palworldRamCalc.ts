import { addShellAttribution, buildAttributionLine } from './attribution';

export type PalworldRestartCadence = '6h' | '12h' | '24h';
export type PalworldPalsPerBase = 15 | 20 | 25 | 30 | 50;
export type PalworldRamPresetId =
  | 'smallCoop'
  | 'friendsServer'
  | 'activeCommunity'
  | 'maxCap';
export type PalworldVcpuTier = 'low' | 'mid' | 'high';

export interface PalworldRamInput {
  players: number;
  bases: number;
  palsPerBase: PalworldPalsPerBase;
  cadence: PalworldRestartCadence;
}

export interface PalworldRamPreset {
  id: PalworldRamPresetId;
  values: PalworldRamInput;
}

export interface PalworldRamSpecs {
  players: number;
  bases: number;
  palsPerBase: PalworldPalsPerBase;
  cadence: PalworldRestartCadence;
  cronExpression: string;
  restartHours: number;
  recommendedRamGb: number;
  vcpuTier: PalworldVcpuTier;
  dockerEnv: string;
  restartScript: string;
}

const BASE_RAM_GB = 6.5;
const PER_PLAYER_RAM_GB = 0.65;
const BASE_PAL_RAM_GB = 0.45;
const RAM_TIERS: readonly number[] = [12, 16, 24, 32, 48, 64];
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 32;
const MIN_BASES = 1;
const MAX_BASES = 30;

const LEAK_HEADROOM_GB: Record<PalworldRestartCadence, number> = {
  '6h': 2.5,
  '12h': 5.0,
  '24h': 8.0,
};

const CRON_EXPRESSION: Record<PalworldRestartCadence, string> = {
  '6h': '0 */6 * * *',
  '12h': '0 */12 * * *',
  '24h': '0 4 * * *',
};

const RESTART_HOURS: Record<PalworldRestartCadence, number> = {
  '6h': 6,
  '12h': 12,
  '24h': 24,
};

export const PALWORLD_RAM_DEFAULTS: PalworldRamInput = {
  players: 8,
  bases: 4,
  palsPerBase: 15,
  cadence: '12h',
};

export const PALWORLD_RAM_PRESETS: readonly PalworldRamPreset[] = [
  {
    id: 'smallCoop',
    values: { players: 4, bases: 3, palsPerBase: 15, cadence: '12h' },
  },
  {
    id: 'friendsServer',
    values: { players: 10, bases: 6, palsPerBase: 15, cadence: '12h' },
  },
  {
    id: 'activeCommunity',
    values: { players: 20, bases: 12, palsPerBase: 20, cadence: '6h' },
  },
  {
    id: 'maxCap',
    values: { players: 32, bases: 20, palsPerBase: 20, cadence: '6h' },
  },
];

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function snapRamGb(rawRamGb: number): number {
  for (const tier of RAM_TIERS) {
    if (rawRamGb <= tier) return tier;
  }
  return Math.ceil(rawRamGb / 16) * 16;
}

export function isPalworldRamPresetActive(
  input: PalworldRamInput,
  preset: PalworldRamPreset,
): boolean {
  return (
    input.players === preset.values.players &&
    input.bases === preset.values.bases &&
    input.palsPerBase === preset.values.palsPerBase &&
    input.cadence === preset.values.cadence
  );
}

export function generatePalworldDockerEnv(
  cadence: PalworldRestartCadence,
  recommendedRamGb: number,
  toolUrl?: string,
): string {
  const cron = CRON_EXPRESSION[cadence];
  const hours = RESTART_HOURS[cadence];

  return [
    buildAttributionLine('#', toolUrl),
    '# thijsvanloef/palworld-server-docker anti-leak auto-restart',
    `# Recommended host: ${recommendedRamGb} GB RAM | restart every ${hours} hours | add 8 GB swap`,
    'AUTO_REBOOT_ENABLED=true',
    `AUTO_REBOOT_CRON_EXPRESSION="${cron}"`,
    'AUTO_REBOOT_WARN_MINUTES=5',
    '# Optional: MULTITHREADING=true — test on v1.0+ before enabling; leaving it off may perform better.',
  ].join('\n');
}

export function generatePalworldRestartScript(
  cadence: PalworldRestartCadence,
  toolUrl?: string,
): string {
  const cron = CRON_EXPRESSION[cadence];
  const hours = RESTART_HOURS[cadence];

  const script = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    '# Palworld graceful restart via REST API (/v1/api/shutdown)',
    '# Enable RESTAPIEnabled=True, RESTAPIPort=8212 and set a strong AdminPassword first.',
    'REST_URL="http://127.0.0.1:8212/v1/api/shutdown"',
    'ADMIN_PASSWORD="CHANGE_ME_ADMIN_PASSWORD"',
    'WAIT_SECONDS=60',
    '',
    'AUTH="$(printf \'admin:%s\' "$ADMIN_PASSWORD" | base64 | tr -d \'\\n\')"',
    '',
    'curl -fsS -X POST "$REST_URL" \\',
    '  -H "Authorization: Basic ${AUTH}" \\',
    '  -H "Content-Type: application/json" \\',
    '  -d "{\\"waittime\\":${WAIT_SECONDS},\\"message\\":\\"Server restarting for memory maintenance\\"}"',
    '',
    '# Give the server time to save and exit, then restart it:',
    'sleep $((WAIT_SECONDS + 15))',
    'sudo systemctl restart palworld',
    '# Docker instead of systemd:',
    '# docker restart palworld-server',
    '',
    `# Add to crontab -e (every ${hours} hours, server local time):`,
    `# ${cron} /home/palworld/restart.sh >> /home/palworld/palworld-restart.log 2>&1`,
  ].join('\n');

  return addShellAttribution(script, toolUrl);
}

export function calculatePalworldRam(
  input: PalworldRamInput,
  toolUrl?: string,
): PalworldRamSpecs {
  const players = clampInt(input.players, MIN_PLAYERS, MAX_PLAYERS, PALWORLD_RAM_DEFAULTS.players);
  const bases = clampInt(input.bases, MIN_BASES, MAX_BASES, PALWORLD_RAM_DEFAULTS.bases);
  const palsPerBase = input.palsPerBase;
  const cadence = input.cadence;

  const rawRamGb =
    BASE_RAM_GB +
    players * PER_PLAYER_RAM_GB +
    bases * (palsPerBase / 15) * BASE_PAL_RAM_GB +
    LEAK_HEADROOM_GB[cadence];
  const minimumRamGb = players >= 6 ? 16 : 12;
  const recommendedRamGb = Math.max(snapRamGb(rawRamGb), minimumRamGb);

  const vcpuTier: PalworldVcpuTier =
    players <= 8 ? 'low' : players <= 20 ? 'mid' : 'high';

  return {
    players,
    bases,
    palsPerBase,
    cadence,
    cronExpression: CRON_EXPRESSION[cadence],
    restartHours: RESTART_HOURS[cadence],
    recommendedRamGb,
    vcpuTier,
    dockerEnv: generatePalworldDockerEnv(cadence, recommendedRamGb, toolUrl),
    restartScript: generatePalworldRestartScript(cadence, toolUrl),
  };
}
