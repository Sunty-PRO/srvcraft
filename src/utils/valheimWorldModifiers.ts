export type ValheimWorldPreset =
  | 'normal'
  | 'casual'
  | 'easy'
  | 'hard'
  | 'hardcore'
  | 'immersive'
  | 'hammer';

export type ValheimWorldCombat = 'default' | 'veryeasy' | 'easy' | 'hard' | 'veryhard';

export type ValheimWorldDeathPenalty =
  | 'default'
  | 'casual'
  | 'veryeasy'
  | 'easy'
  | 'hard'
  | 'hardcore';

export type ValheimWorldResources =
  | 'default'
  | 'muchless'
  | 'less'
  | 'more'
  | 'muchmore'
  | 'most';

export type ValheimWorldRaids = 'default' | 'none' | 'muchless' | 'less' | 'more' | 'muchmore';

export type ValheimWorldPortals = 'default' | 'casual' | 'hard' | 'veryhard';

export type ValheimWorldKey =
  | 'nobuildcost'
  | 'playerevents'
  | 'passivemobs'
  | 'nomap'
  | 'fire'
  | 'noportals'
  | 'teleportall';

export interface ValheimWorldModifiersState {
  preset: ValheimWorldPreset;
  combat: ValheimWorldCombat;
  deathPenalty: ValheimWorldDeathPenalty;
  resources: ValheimWorldResources;
  raids: ValheimWorldRaids;
  portals: ValheimWorldPortals;
  crossplay: boolean;
  keys: Record<ValheimWorldKey, boolean>;
}

export const VALHEIM_WORLD_PRESETS: readonly ValheimWorldPreset[] = [
  'normal',
  'casual',
  'easy',
  'hard',
  'hardcore',
  'immersive',
  'hammer',
];

export const VALHEIM_WORLD_COMBAT_OPTIONS: readonly ValheimWorldCombat[] = [
  'default',
  'veryeasy',
  'easy',
  'hard',
  'veryhard',
];

export const VALHEIM_WORLD_DEATH_PENALTY_OPTIONS: readonly ValheimWorldDeathPenalty[] = [
  'default',
  'casual',
  'veryeasy',
  'easy',
  'hard',
  'hardcore',
];

export const VALHEIM_WORLD_RESOURCES_OPTIONS: readonly ValheimWorldResources[] = [
  'default',
  'muchless',
  'less',
  'more',
  'muchmore',
  'most',
];

export const VALHEIM_WORLD_RAIDS_OPTIONS: readonly ValheimWorldRaids[] = [
  'default',
  'none',
  'muchless',
  'less',
  'more',
  'muchmore',
];

export const VALHEIM_WORLD_PORTALS_OPTIONS: readonly ValheimWorldPortals[] = [
  'default',
  'casual',
  'hard',
  'veryhard',
];

export const VALHEIM_WORLD_KEY_ORDER: readonly ValheimWorldKey[] = [
  'nobuildcost',
  'playerevents',
  'passivemobs',
  'nomap',
  'fire',
  'noportals',
  'teleportall',
];

export const VALHEIM_WORLD_MODIFIERS_DEFAULTS: ValheimWorldModifiersState = {
  preset: 'normal',
  combat: 'default',
  deathPenalty: 'default',
  resources: 'default',
  raids: 'default',
  portals: 'default',
  crossplay: false,
  keys: {
    nobuildcost: false,
    playerevents: false,
    passivemobs: false,
    nomap: false,
    fire: false,
    noportals: false,
    teleportall: false,
  },
};

export function createValheimWorldModifiersState(): ValheimWorldModifiersState {
  return {
    ...VALHEIM_WORLD_MODIFIERS_DEFAULTS,
    keys: { ...VALHEIM_WORLD_MODIFIERS_DEFAULTS.keys },
  };
}

export function buildValheimWorldFlags(state: ValheimWorldModifiersState): string[] {
  const flags: string[] = [];

  flags.push(`-preset ${state.preset}`);
  if (state.combat !== 'default') {
    flags.push(`-modifier combat ${state.combat}`);
  }
  if (state.deathPenalty !== 'default') {
    flags.push(`-modifier deathpenalty ${state.deathPenalty}`);
  }
  if (state.resources !== 'default') {
    flags.push(`-modifier resources ${state.resources}`);
  }
  if (state.raids !== 'default') {
    flags.push(`-modifier raids ${state.raids}`);
  }
  if (state.portals !== 'default') {
    flags.push(`-modifier portals ${state.portals}`);
  }
  for (const key of VALHEIM_WORLD_KEY_ORDER) {
    if (state.keys[key]) {
      flags.push(`-setkey ${key}`);
    }
  }

  return flags;
}

export function generateValheimCliFlags(state: ValheimWorldModifiersState): string {
  return buildValheimWorldFlags(state).join(' ');
}

export function generateValheimDockerServerArgs(state: ValheimWorldModifiersState): string {
  const lines: string[] = [];
  if (state.crossplay) {
    lines.push('CROSSPLAY="true"');
  }
  lines.push(`SERVER_ARGS="${buildValheimWorldFlags(state).join(' ')}"`);
  return lines.join('\n');
}

export function hasValheimWorldOverrides(state: ValheimWorldModifiersState): boolean {
  return (
    state.combat !== 'default' ||
    state.deathPenalty !== 'default' ||
    state.resources !== 'default' ||
    state.raids !== 'default' ||
    state.portals !== 'default' ||
    VALHEIM_WORLD_KEY_ORDER.some((key) => state.keys[key])
  );
}
