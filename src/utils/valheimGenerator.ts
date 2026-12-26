import { addBatchAttribution, addHashAttribution, addShellAttribution } from './attribution';

export type ValheimPreset =
  | 'normal'
  | 'casual'
  | 'easy'
  | 'hard'
  | 'hardcore'
  | 'immersive'
  | 'hammer';

export type ValheimCombat =
  | 'default'
  | 'veryeasy'
  | 'easy'
  | 'normal'
  | 'hard'
  | 'veryhard';

export type ValheimDeathPenalty =
  | 'default'
  | 'casual'
  | 'veryeasy'
  | 'easy'
  | 'normal'
  | 'hard'
  | 'hardcore';

export type ValheimResources =
  | 'default'
  | 'muchless'
  | 'less'
  | 'normal'
  | 'more'
  | 'muchmore'
  | 'most';

export type ValheimRaids =
  | 'default'
  | 'none'
  | 'muchless'
  | 'less'
  | 'normal'
  | 'more'
  | 'muchmore';

export type ValheimPortals = 'default' | 'casual' | 'normal' | 'hard' | 'veryhard';

export interface ValheimConfig {
  serverName: string;
  worldName: string;
  password: string;
  port: number;
  isPublic: boolean;
  crossplay: boolean;
  saveDir?: string;
  saveInterval: number;
  backups: number;
  backupShort: number;
  backupLong: number;
  preset: ValheimPreset;
  combat: ValheimCombat;
  deathPenalty: ValheimDeathPenalty;
  resources: ValheimResources;
  raids: ValheimRaids;
  portals: ValheimPortals;
  noBuildCost: boolean;
  playerEvents: boolean;
  passiveMobs: boolean;
  noMap: boolean;
}

export const VALHEIM_CONFIG_DEFAULTS: ValheimConfig = {
  serverName: 'SrvCraft Valheim',
  worldName: 'Midgard',
  password: 'viking123',
  port: 2456,
  isPublic: true,
  crossplay: false,
  saveDir: '',
  saveInterval: 1800,
  backups: 4,
  backupShort: 7200,
  backupLong: 43200,
  preset: 'normal',
  combat: 'default',
  deathPenalty: 'default',
  resources: 'default',
  raids: 'default',
  portals: 'default',
  noBuildCost: false,
  playerEvents: false,
  passiveMobs: false,
  noMap: false,
};

export type ValheimModifierKey =
  | 'preset'
  | 'combat'
  | 'deathPenalty'
  | 'resources'
  | 'raids'
  | 'portals'
  | 'noBuildCost'
  | 'playerEvents'
  | 'passiveMobs'
  | 'noMap';

export type ValheimModifierValues = Pick<ValheimConfig, ValheimModifierKey>;

export type ValheimQuickPresetId = 'vanilla' | 'coop' | 'hardcore' | 'hammer';

export interface ValheimQuickPreset {
  id: ValheimQuickPresetId;
  values: ValheimModifierValues;
}

export const VALHEIM_QUICK_PRESETS: readonly ValheimQuickPreset[] = [
  {
    id: 'vanilla',
    values: {
      preset: 'normal',
      combat: 'default',
      deathPenalty: 'default',
      resources: 'default',
      raids: 'default',
      portals: 'default',
      noBuildCost: false,
      playerEvents: false,
      passiveMobs: false,
      noMap: false,
    },
  },
  {
    id: 'coop',
    values: {
      preset: 'normal',
      combat: 'default',
      deathPenalty: 'casual',
      resources: 'muchmore',
      raids: 'default',
      portals: 'casual',
      noBuildCost: false,
      playerEvents: false,
      passiveMobs: false,
      noMap: false,
    },
  },
  {
    id: 'hardcore',
    values: {
      preset: 'hardcore',
      combat: 'veryhard',
      deathPenalty: 'hardcore',
      resources: 'muchless',
      raids: 'muchmore',
      portals: 'hard',
      noBuildCost: false,
      playerEvents: false,
      passiveMobs: false,
      noMap: false,
    },
  },
  {
    id: 'hammer',
    values: {
      preset: 'hammer',
      combat: 'default',
      deathPenalty: 'casual',
      resources: 'default',
      raids: 'none',
      portals: 'default',
      noBuildCost: true,
      playerEvents: false,
      passiveMobs: true,
      noMap: false,
    },
  },
];

export interface ValheimConfigWarnings {
  passwordTooShort: boolean;
  passwordInServerName: boolean;
}

export function validateValheimConfig(cfg: ValheimConfig): ValheimConfigWarnings {
  const password = cfg.password;
  const normalizedPassword = password.toLowerCase();

  return {
    passwordTooShort: password.length < 5,
    passwordInServerName:
      password.length > 0 && cfg.serverName.toLowerCase().includes(normalizedPassword),
  };
}

function clampNumber(value: number, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function quoteShellArg(value: string): string {
  return `"${sanitizeText(value).replace(/"/g, '\\"')}"`;
}

function quoteYaml(value: string): string {
  return `"${sanitizeText(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function buildValheimModifierFlags(cfg: ValheimConfig): string[] {
  const flags: string[] = [];

  if (cfg.preset !== 'normal') {
    flags.push(`-preset ${cfg.preset}`);
  }
  if (cfg.combat !== 'default') {
    flags.push(`-modifier combat ${cfg.combat}`);
  }
  if (cfg.deathPenalty !== 'default') {
    flags.push(`-modifier deathpenalty ${cfg.deathPenalty}`);
  }
  if (cfg.resources !== 'default') {
    flags.push(`-modifier resources ${cfg.resources}`);
  }
  if (cfg.raids !== 'default') {
    flags.push(`-modifier raids ${cfg.raids}`);
  }
  if (cfg.portals !== 'default') {
    flags.push(`-modifier portals ${cfg.portals}`);
  }
  if (cfg.noBuildCost) {
    flags.push('-setkey nobuildcost');
  }
  if (cfg.playerEvents) {
    flags.push('-setkey playerevents');
  }
  if (cfg.passiveMobs) {
    flags.push('-setkey passivemobs');
  }
  if (cfg.noMap) {
    flags.push('-setkey nomap');
  }
  if (cfg.crossplay) {
    flags.push('-crossplay');
  }

  return flags;
}

function buildBackupFlags(cfg: ValheimConfig): string[] {
  const flags: string[] = [];
  const saveDir = cfg.saveDir?.trim() ?? '';

  if (saveDir !== '') {
    flags.push(`-savedir ${quoteShellArg(saveDir)}`);
  }
  flags.push(`-saveinterval ${clampNumber(cfg.saveInterval, VALHEIM_CONFIG_DEFAULTS.saveInterval, 60, 86400)}`);
  flags.push(`-backups ${clampNumber(cfg.backups, VALHEIM_CONFIG_DEFAULTS.backups, 1, 50)}`);
  flags.push(`-backupshort ${clampNumber(cfg.backupShort, VALHEIM_CONFIG_DEFAULTS.backupShort, 60, 86400)}`);
  flags.push(`-backuplong ${clampNumber(cfg.backupLong, VALHEIM_CONFIG_DEFAULTS.backupLong, 60, 604800)}`);

  return flags;
}

function buildCoreFlags(cfg: ValheimConfig): string[] {
  const port = clampNumber(cfg.port, VALHEIM_CONFIG_DEFAULTS.port, 1, 65535);

  return [
    `-name ${quoteShellArg(cfg.serverName)}`,
    `-port ${port}`,
    `-world ${quoteShellArg(cfg.worldName)}`,
    `-password ${quoteShellArg(cfg.password)}`,
    `-public ${cfg.isPublic ? '1' : '0'}`,
  ];
}

export function generateLinuxScript(cfg: ValheimConfig, toolUrl?: string): string {
  const args: string[] = [
    '-nographics',
    '-batchmode',
    ...buildCoreFlags(cfg),
    ...buildBackupFlags(cfg),
    ...buildValheimModifierFlags(cfg),
  ];

  const lines: string[] = [
    '#!/bin/bash',
    '',
    '# Valheim Dedicated Server start script',
    '',
    'export templdpath=$LD_LIBRARY_PATH',
    'export LD_LIBRARY_PATH=./linux64:$LD_LIBRARY_PATH',
    'export SteamAppId=892970',
    '',
    './valheim_server.x86_64 \\',
  ];

  args.forEach((arg, index) => {
    const continuation = index < args.length - 1 ? ' \\' : '';
    lines.push(`  ${arg}${continuation}`);
  });

  lines.push('');
  return addShellAttribution(lines.join('\n'), toolUrl);
}

export function generateWindowsScript(cfg: ValheimConfig, toolUrl?: string): string {
  const args: string[] = [
    '-nographics',
    '-batchmode',
    ...buildCoreFlags(cfg),
    ...buildBackupFlags(cfg),
    ...buildValheimModifierFlags(cfg),
  ];

  const script = [
    '@echo off',
    'rem Valheim Dedicated Server start script',
    'set SteamAppId=892970',
    'set templdpath=%LD_LIBRARY_PATH%',
    'set LD_LIBRARY_PATH=.;%LD_LIBRARY_PATH%',
    '',
    `valheim_server ${args.join(' ')}`,
    '',
    'pause',
    '',
  ].join('\n');

  return addBatchAttribution(script, toolUrl);
}

export function generateDockerCompose(cfg: ValheimConfig, toolUrl?: string): string {
  const port = clampNumber(cfg.port, VALHEIM_CONFIG_DEFAULTS.port, 1, 65535);
  const serverArgs = [...buildValheimModifierFlags(cfg), ...buildBackupFlags(cfg)].join(' ');
  const environment: Array<[string, string]> = [
    ['SERVER_NAME', cfg.serverName],
    ['WORLD_NAME', cfg.worldName],
    ['SERVER_PASS', cfg.password],
    ['SERVER_PORT', String(port)],
    ['SERVER_PUBLIC', cfg.isPublic ? 'true' : 'false'],
    ['SERVER_ARGS', serverArgs],
  ];

  const lines: string[] = [
    'services:',
    '  valheim:',
    '    image: lloesche/valheim-server:latest',
    '    ports:',
    `      - "${port}-${port + 1}:${port}-${port + 1}/udp"`,
    '    environment:',
    ...environment.map(([key, value]) => `      ${key}: ${quoteYaml(value)}`),
    '    volumes:',
    '      - ./config:/config',
    '      - ./data:/opt/valheim',
    '    restart: unless-stopped',
  ];

  return addHashAttribution(`${lines.join('\n')}\n`, toolUrl);
}
