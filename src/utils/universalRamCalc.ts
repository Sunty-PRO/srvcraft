export type UniversalRamGameSlug = 'enshrouded' | 'v-rising' | '7-days-to-die' | 'kenshi';
export type UniversalRamOs = 'linux' | 'windows';
export type UniversalRamFieldKind = 'world' | 'map' | 'horde' | 'mods';

export interface UniversalRamFieldOption {
  id: string;
  additiveGb: number;
}

export interface UniversalRamSelectField {
  kind: UniversalRamFieldKind;
  defaultValue: string;
  options: readonly UniversalRamFieldOption[];
}

export interface UniversalRamState {
  players: number;
  os: UniversalRamOs;
  selections: Record<string, string>;
}

export interface UniversalRamConfig {
  baseRamGb: number;
  perPlayerRamGb: number;
  players: { min: number; max: number; default: number };
  tiers: readonly number[];
  osOverheadGb: Record<UniversalRamOs, number>;
  fields: readonly UniversalRamSelectField[];
  vcpu: (state: UniversalRamState, additions: Record<string, number>) => number;
  diskGb: (state: UniversalRamState) => number;
}

export interface UniversalRamFieldBreakdown {
  kind: UniversalRamFieldKind;
  optionId: string;
  additiveGb: number;
}

export interface UniversalRamResult {
  players: number;
  os: UniversalRamOs;
  selections: Record<string, string>;
  baseRamGb: number;
  playersRamGb: number;
  fieldBreakdown: UniversalRamFieldBreakdown[];
  osOverheadGb: number;
  rawRamGb: number;
  recommendedRamGb: number;
  vcpu: number;
  diskGb: number;
}

export const UNIVERSAL_RAM_GAME_SLUGS: readonly UniversalRamGameSlug[] = [
  'enshrouded',
  'v-rising',
  '7-days-to-die',
  'kenshi',
];

const RAM_TIERS: readonly number[] = [6, 8, 12, 16, 24, 32, 48, 64];

const UNIVERSAL_RAM_CONFIGS: Record<UniversalRamGameSlug, UniversalRamConfig> = {
  enshrouded: {
    baseRamGb: 4,
    perPlayerRamGb: 0.5,
    players: { min: 1, max: 16, default: 4 },
    tiers: RAM_TIERS,
    osOverheadGb: { linux: 1, windows: 2 },
    fields: [
      {
        kind: 'world',
        defaultValue: 'medium',
        options: [
          { id: 'light', additiveGb: 0 },
          { id: 'medium', additiveGb: 2 },
          { id: 'heavy', additiveGb: 4 },
        ],
      },
    ],
    vcpu: (state, additions) => {
      const world = additions.world ?? 0;
      if (state.players <= 4 && world <= 2) return 2;
      if (state.players <= 8) return 4;
      return 6;
    },
    diskGb: (state) => {
      const worldDisk: Record<string, number> = { light: 0, medium: 5, heavy: 10 };
      return 10 + (worldDisk[state.selections.world] ?? 0) + Math.ceil(state.players / 2);
    },
  },
  'v-rising': {
    baseRamGb: 4,
    perPlayerRamGb: 0.25,
    players: { min: 1, max: 40, default: 10 },
    tiers: RAM_TIERS,
    osOverheadGb: { linux: 1, windows: 2 },
    fields: [
      {
        kind: 'world',
        defaultValue: 'standard',
        options: [
          { id: 'low', additiveGb: 0 },
          { id: 'standard', additiveGb: 1 },
          { id: 'high', additiveGb: 3 },
        ],
      },
      {
        kind: 'mods',
        defaultValue: 'none',
        options: [
          { id: 'none', additiveGb: 0 },
          { id: 'light', additiveGb: 1 },
          { id: 'heavy', additiveGb: 3 },
        ],
      },
    ],
    vcpu: (state, additions) => {
      const mods = additions.mods ?? 0;
      const world = additions.world ?? 0;
      if (state.players <= 4 && mods === 0 && world <= 1) return 2;
      if (state.players <= 12 && mods <= 1) return 4;
      if (state.players <= 24 && mods <= 1) return 6;
      return 8;
    },
    diskGb: (state) => {
      const worldDisk: Record<string, number> = { low: 0, standard: 5, high: 10 };
      const modsDisk: Record<string, number> = { none: 0, light: 5, heavy: 10 };
      return (
        15 +
        (worldDisk[state.selections.world] ?? 0) +
        (modsDisk[state.selections.mods] ?? 0) +
        Math.ceil(state.players * 0.5)
      );
    },
  },
  '7-days-to-die': {
    baseRamGb: 4,
    perPlayerRamGb: 0.5,
    players: { min: 1, max: 32, default: 8 },
    tiers: RAM_TIERS,
    osOverheadGb: { linux: 1, windows: 2 },
    fields: [
      {
        kind: 'map',
        defaultValue: '8k',
        options: [
          { id: '6k', additiveGb: 2 },
          { id: '8k', additiveGb: 4 },
          { id: '10k', additiveGb: 6 },
        ],
      },
      {
        kind: 'horde',
        defaultValue: '8',
        options: [
          { id: '8', additiveGb: 0 },
          { id: '16', additiveGb: 1 },
          { id: '32', additiveGb: 2 },
          { id: '64', additiveGb: 4 },
        ],
      },
      {
        kind: 'mods',
        defaultValue: 'vanilla',
        options: [
          { id: 'vanilla', additiveGb: 0 },
          { id: 'light', additiveGb: 2 },
          { id: 'overhaul', additiveGb: 6 },
        ],
      },
    ],
    vcpu: (state, additions) => {
      const map = additions.map ?? 0;
      const horde = additions.horde ?? 0;
      const mods = additions.mods ?? 0;
      if (state.players <= 8 && map <= 2 && horde <= 1 && mods === 0) return 2;
      if (state.players <= 16 && map <= 4 && mods <= 2) return 4;
      if (state.players <= 24 && mods <= 2) return 6;
      return 8;
    },
    diskGb: (state) => {
      const mapDisk: Record<string, number> = { '6k': 10, '8k': 25, '10k': 45 };
      const modsDisk: Record<string, number> = { vanilla: 0, light: 10, overhaul: 20 };
      return (
        20 +
        (mapDisk[state.selections.map] ?? 10) +
        Math.ceil(state.players * 0.5) +
        (modsDisk[state.selections.mods] ?? 0)
      );
    },
  },
  kenshi: {
    baseRamGb: 4,
    perPlayerRamGb: 0.5,
    players: { min: 1, max: 64, default: 8 },
    tiers: RAM_TIERS,
    osOverheadGb: { linux: 1, windows: 2 },
    fields: [
      {
        kind: 'world',
        defaultValue: 'medium',
        options: [
          { id: 'light', additiveGb: 0 },
          { id: 'medium', additiveGb: 3 },
          { id: 'heavy', additiveGb: 8 },
        ],
      },
      {
        kind: 'mods',
        defaultValue: 'vanilla',
        options: [
          { id: 'vanilla', additiveGb: 0 },
          { id: 'light', additiveGb: 2 },
          { id: 'heavy', additiveGb: 6 },
        ],
      },
    ],
    vcpu: (state, additions) => {
      const zones = additions.world ?? 0;
      const mods = additions.mods ?? 0;
      if (state.players <= 4 && zones === 0 && mods === 0) return 2;
      if (state.players <= 12) return 4;
      if (state.players <= 32 && mods <= 2) return 6;
      return 8;
    },
    diskGb: (state) => {
      const zonesDisk: Record<string, number> = { light: 0, medium: 5, heavy: 15 };
      const modsDisk: Record<string, number> = { vanilla: 0, light: 5, heavy: 15 };
      return (
        35 +
        (zonesDisk[state.selections.world] ?? 5) +
        (modsDisk[state.selections.mods] ?? 0) +
        Math.ceil(state.players * 0.5)
      );
    },
  },
};

function clampPlayers(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function snapRamGb(rawRamGb: number, tiers: readonly number[]): number {
  for (const tier of tiers) {
    if (rawRamGb <= tier) return tier;
  }
  return Math.ceil(rawRamGb / 16) * 16;
}

export function getUniversalRamConfig(slug: UniversalRamGameSlug): UniversalRamConfig {
  return UNIVERSAL_RAM_CONFIGS[slug];
}

export function getDefaultUniversalRamSelections(
  slug: UniversalRamGameSlug,
): Record<string, string> {
  const config = UNIVERSAL_RAM_CONFIGS[slug];
  const selections: Record<string, string> = {};
  for (const field of config.fields) {
    selections[field.kind] = field.defaultValue;
  }
  return selections;
}

export function calculateUniversalRam(
  slug: UniversalRamGameSlug,
  playersInput: number,
  os: UniversalRamOs,
  selectionsInput: Record<string, string>,
): UniversalRamResult {
  const config = UNIVERSAL_RAM_CONFIGS[slug];
  const players = clampPlayers(
    playersInput,
    config.players.min,
    config.players.max,
    config.players.default,
  );

  const selections: Record<string, string> = {};
  const additions: Record<string, number> = {};
  const fieldBreakdown: UniversalRamFieldBreakdown[] = [];

  let rawRamGb = config.baseRamGb + config.perPlayerRamGb * players;

  for (const field of config.fields) {
    const requested = selectionsInput[field.kind] ?? field.defaultValue;
    const option =
      field.options.find((item) => item.id === requested) ?? field.options[0];
    selections[field.kind] = option.id;
    additions[field.kind] = option.additiveGb;
    rawRamGb += option.additiveGb;
    fieldBreakdown.push({
      kind: field.kind,
      optionId: option.id,
      additiveGb: option.additiveGb,
    });
  }

  const osOverheadGb = config.osOverheadGb[os];
  rawRamGb += osOverheadGb;

  const recommendedRamGb = snapRamGb(rawRamGb, config.tiers);
  const state: UniversalRamState = { players, os, selections };

  return {
    players,
    os,
    selections,
    baseRamGb: config.baseRamGb,
    playersRamGb: config.perPlayerRamGb * players,
    fieldBreakdown,
    osOverheadGb,
    rawRamGb,
    recommendedRamGb,
    vcpu: config.vcpu(state, additions),
    diskGb: config.diskGb(state),
  };
}
