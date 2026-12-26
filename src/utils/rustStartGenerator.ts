import {
  addBatchAttribution,
  addHashAttribution,
  addShellAttribution,
} from './attribution';

export type RustMapLevel = 'Procedural Map' | 'Barren' | 'HapisIsland' | 'SavasIsland';

export const RUST_MAP_LEVELS: readonly RustMapLevel[] = [
  'Procedural Map',
  'Barren',
  'HapisIsland',
  'SavasIsland',
];

export const RUST_START_LIMITS = {
  worldsize: { min: 1000, max: 6000 },
  seed: { min: 1, max: 2147483647 },
  maxplayers: { min: 1, max: 500 },
  saveinterval: { min: 60, max: 86400 },
  tickrate: { min: 10, max: 60 },
  port: { min: 1, max: 65535 },
} as const;

export interface RustStartConfig {
  hostname: string;
  identity: string;
  level: RustMapLevel;
  worldsize: number;
  seed: number;
  maxplayers: number;
  saveinterval: number;
  tickrate: number;
  pve: boolean;
  port: number;
  queryport: number;
  rconWeb: boolean;
  rconPort: number;
  rconPassword: string;
  appPort: number;
  autoUpdate: boolean;
  autoRestart: boolean;
  installPathLinux: string;
  installPathWindows: string;
  steamcmdPathLinux: string;
  steamcmdPathWindows: string;
  exportLdLibraryPath: boolean;
  memoryLimit?: string;
}

export const RUST_START_DEFAULTS: RustStartConfig = {
  hostname: 'My Rust Server',
  identity: 'my_server',
  level: 'Procedural Map',
  worldsize: 4000,
  seed: 12345,
  maxplayers: 100,
  saveinterval: 600,
  tickrate: 30,
  pve: false,
  port: 28015,
  queryport: 28017,
  rconWeb: true,
  rconPort: 28016,
  rconPassword: 'CHANGE_ME_RCON_PASSWORD',
  appPort: 28082,
  autoUpdate: true,
  autoRestart: true,
  installPathLinux: '/home/rust/server',
  installPathWindows: 'C:\\rustserver',
  steamcmdPathLinux: '/usr/games/steamcmd',
  steamcmdPathWindows: 'C:\\steamcmd\\steamcmd.exe',
  exportLdLibraryPath: false,
  memoryLimit: '8g',
};

export type RustStartPresetId =
  | 'vanillaMonthly'
  | 'smallFastWipe'
  | 'highPopMain'
  | 'pveFriends';

export interface RustStartPreset {
  id: RustStartPresetId;
  values: Partial<RustStartConfig>;
}

export const RUST_START_PRESETS: readonly RustStartPreset[] = [
  {
    id: 'vanillaMonthly',
    values: { worldsize: 4000, maxplayers: 100, rconWeb: true, autoUpdate: true },
  },
  {
    id: 'smallFastWipe',
    values: { worldsize: 3000, maxplayers: 50, saveinterval: 300 },
  },
  {
    id: 'highPopMain',
    values: { worldsize: 4500, maxplayers: 250, tickrate: 30 },
  },
  {
    id: 'pveFriends',
    values: { worldsize: 3500, maxplayers: 20, pve: true },
  },
];

export function isPresetActive(config: RustStartConfig, preset: RustStartPreset): boolean {
  const keys = Object.keys(preset.values) as (keyof RustStartConfig)[];
  return keys.every((key) => config[key] === preset.values[key]);
}

function randomUint32(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return buffer[0] ?? 0;
  }
  return Math.floor(Math.random() * 0x100000000);
}

export function generateRandomSeed(): number {
  return (randomUint32() % RUST_START_LIMITS.seed.max) + 1;
}

const PASSWORD_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_';

export function generateStrongPassword(length = 28): string {
  const size = Math.max(16, Math.floor(length));
  let result = '';
  for (let i = 0; i < size; i += 1) {
    result += PASSWORD_ALPHABET[randomUint32() % PASSWORD_ALPHABET.length] ?? 'x';
  }
  return result;
}

export function sanitizeIdentityInput(value: string): string {
  return value.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 64);
}

export function normalizeIdentity(value: string): string {
  const cleaned = sanitizeIdentityInput(value.trim());
  return cleaned.length > 0 ? cleaned : RUST_START_DEFAULTS.identity;
}

function cleanLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function clampInt(value: number, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

interface NormalizedConfig {
  hostname: string;
  identity: string;
  level: RustMapLevel;
  worldsize: number;
  seed: number;
  maxplayers: number;
  saveinterval: number;
  tickrate: number;
  pve: boolean;
  port: number;
  queryport: number;
  rconWeb: boolean;
  rconPort: number;
  rconPassword: string;
  appPort: number;
  autoUpdate: boolean;
  autoRestart: boolean;
  installPathLinux: string;
  installPathWindows: string;
  steamcmdPathLinux: string;
  steamcmdPathWindows: string;
  exportLdLibraryPath: boolean;
}

function normalizeConfig(cfg: RustStartConfig): NormalizedConfig {
  return {
    hostname: cleanLine(cfg.hostname) || RUST_START_DEFAULTS.hostname,
    identity: normalizeIdentity(cfg.identity),
    level: RUST_MAP_LEVELS.includes(cfg.level) ? cfg.level : RUST_START_DEFAULTS.level,
    worldsize: clampInt(
      cfg.worldsize,
      RUST_START_DEFAULTS.worldsize,
      RUST_START_LIMITS.worldsize.min,
      RUST_START_LIMITS.worldsize.max,
    ),
    seed: clampInt(
      cfg.seed,
      RUST_START_DEFAULTS.seed,
      RUST_START_LIMITS.seed.min,
      RUST_START_LIMITS.seed.max,
    ),
    maxplayers: clampInt(
      cfg.maxplayers,
      RUST_START_DEFAULTS.maxplayers,
      RUST_START_LIMITS.maxplayers.min,
      RUST_START_LIMITS.maxplayers.max,
    ),
    saveinterval: clampInt(
      cfg.saveinterval,
      RUST_START_DEFAULTS.saveinterval,
      RUST_START_LIMITS.saveinterval.min,
      RUST_START_LIMITS.saveinterval.max,
    ),
    tickrate: clampInt(
      cfg.tickrate,
      RUST_START_DEFAULTS.tickrate,
      RUST_START_LIMITS.tickrate.min,
      RUST_START_LIMITS.tickrate.max,
    ),
    pve: cfg.pve,
    port: clampInt(
      cfg.port,
      RUST_START_DEFAULTS.port,
      RUST_START_LIMITS.port.min,
      RUST_START_LIMITS.port.max,
    ),
    queryport: clampInt(
      cfg.queryport,
      RUST_START_DEFAULTS.queryport,
      RUST_START_LIMITS.port.min,
      RUST_START_LIMITS.port.max,
    ),
    rconWeb: cfg.rconWeb,
    rconPort: clampInt(
      cfg.rconPort,
      RUST_START_DEFAULTS.rconPort,
      RUST_START_LIMITS.port.min,
      RUST_START_LIMITS.port.max,
    ),
    rconPassword: cleanLine(cfg.rconPassword) || RUST_START_DEFAULTS.rconPassword,
    appPort: clampInt(
      cfg.appPort,
      RUST_START_DEFAULTS.appPort,
      RUST_START_LIMITS.port.min,
      RUST_START_LIMITS.port.max,
    ),
    autoUpdate: cfg.autoUpdate,
    autoRestart: cfg.autoRestart,
    installPathLinux: cleanLine(cfg.installPathLinux) || RUST_START_DEFAULTS.installPathLinux,
    installPathWindows:
      cleanLine(cfg.installPathWindows) || RUST_START_DEFAULTS.installPathWindows,
    steamcmdPathLinux: cleanLine(cfg.steamcmdPathLinux) || RUST_START_DEFAULTS.steamcmdPathLinux,
    steamcmdPathWindows:
      cleanLine(cfg.steamcmdPathWindows) || RUST_START_DEFAULTS.steamcmdPathWindows,
    exportLdLibraryPath: cfg.exportLdLibraryPath,
  };
}

function quoteSh(value: string): string {
  const cleaned = value.replace(/[\r\n]+/g, ' ');
  return `"${cleaned.replace(/([\\"`$])/g, '\\$1')}"`;
}

function quoteBat(value: string): string {
  const cleaned = value.replace(/[\r\n]+/g, ' ').replace(/%/g, '%%').replace(/"/g, "'");
  return `"${cleaned}"`;
}

function escapeBatSetValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/%/g, '%%').replace(/"/g, "'");
}

function quoteSystemd(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function joinLinuxPath(base: string, filename: string): string {
  const trimmed = base.replace(/\/+$/, '');
  return `${trimmed}/${filename}`;
}

interface ServerArg {
  flag: string;
  value: string;
  quote: boolean;
}

function buildServerArgs(cfg: NormalizedConfig): ServerArg[] {
  const args: ServerArg[] = [
    { flag: '+server.identity', value: cfg.identity, quote: true },
    { flag: '+server.hostname', value: cfg.hostname, quote: true },
    { flag: '+server.level', value: cfg.level, quote: true },
    { flag: '+server.port', value: String(cfg.port), quote: false },
    { flag: '+server.queryport', value: String(cfg.queryport), quote: false },
    { flag: '+server.maxplayers', value: String(cfg.maxplayers), quote: false },
    { flag: '+server.worldsize', value: String(cfg.worldsize), quote: false },
    { flag: '+server.seed', value: String(cfg.seed), quote: false },
    { flag: '+server.saveinterval', value: String(cfg.saveinterval), quote: false },
    { flag: '+server.tickrate', value: String(cfg.tickrate), quote: false },
  ];

  if (cfg.pve) {
    args.push({ flag: '+server.pve', value: 'true', quote: false });
  }

  args.push(
    { flag: '+rcon.web', value: cfg.rconWeb ? '1' : '0', quote: false },
    { flag: '+rcon.port', value: String(cfg.rconPort), quote: false },
    { flag: '+rcon.password', value: cfg.rconPassword, quote: true },
    { flag: '+app.port', value: String(cfg.appPort), quote: false },
  );

  return args;
}

export function generateLinuxStartScript(
  rawConfig: RustStartConfig,
  toolUrl?: string,
): string {
  const cfg = normalizeConfig(rawConfig);
  const args = buildServerArgs(cfg);
  const lines: string[] = [
    '#!/usr/bin/env bash',
    cfg.autoRestart ? 'set -uo pipefail' : 'set -euo pipefail',
    '',
    '# Rust Dedicated Server start script',
    `INSTALL_DIR=${quoteSh(cfg.installPathLinux)}`,
    `STEAMCMD=${quoteSh(cfg.steamcmdPathLinux)}`,
    '',
    'cd "$INSTALL_DIR"',
  ];

  if (cfg.exportLdLibraryPath) {
    lines.push(
      'export LD_LIBRARY_PATH=$LD_LIBRARY_PATH:$(dirname $0)/RustDedicated_Data/Plugins/x86_64',
    );
  }

  const updateLines = [
    'if ! "$STEAMCMD" +force_install_dir "$INSTALL_DIR" +login anonymous +app_update 258550 validate +quit; then',
    '  echo "[$(date -u +%FT%TZ)] SteamCMD update failed, starting existing build"',
    'fi',
  ];

  const makeRunLines = (command: string, indent: string): string[] => {
    const argLines = args.map((arg, index) => {
      const rendered = arg.quote ? quoteSh(arg.value) : arg.value;
      const continuation = index < args.length - 1 ? ' \\' : '';
      return `${indent}  ${arg.flag} ${rendered}${continuation}`;
    });
    return [`${indent}${command} -batchmode \\`, ...argLines];
  };

  if (cfg.autoRestart) {
    lines.push('');
    lines.push('while true; do');
    if (cfg.autoUpdate) {
      lines.push(...updateLines.map((line) => `  ${line}`));
      lines.push('');
    }
    lines.push(...makeRunLines('./RustDedicated', '  '));
    lines.push('  status=$?');
    lines.push(
      '  echo "[$(date -u +%FT%TZ)] RustDedicated exited with code ${status}; restarting in 5 seconds"',
    );
    lines.push('  sleep 5');
    lines.push('done');
  } else {
    if (cfg.autoUpdate) {
      lines.push('');
      lines.push(...updateLines);
    }
    lines.push('');
    lines.push(...makeRunLines('exec ./RustDedicated', ''));
  }

  return addShellAttribution(`${lines.join('\n')}\n`, toolUrl);
}

export function generateWindowsStartScript(
  rawConfig: RustStartConfig,
  toolUrl?: string,
): string {
  const cfg = normalizeConfig(rawConfig);
  const args = buildServerArgs(cfg);
  const lines: string[] = [
    '@echo off',
    'setlocal',
    'rem Rust Dedicated Server start script',
    `set "INSTALL_DIR=${escapeBatSetValue(cfg.installPathWindows)}"`,
    `set "STEAMCMD=${escapeBatSetValue(cfg.steamcmdPathWindows)}"`,
    '',
    'cd /d "%INSTALL_DIR%"',
  ];

  if (cfg.autoRestart) {
    lines.push('');
    lines.push(':start');
  }

  if (cfg.autoUpdate) {
    lines.push('');
    lines.push(
      '"%STEAMCMD%" +force_install_dir "%INSTALL_DIR%" +login anonymous +app_update 258550 validate +quit',
    );
  }

  lines.push('');
  lines.push('RustDedicated.exe -batchmode ^');
  args.forEach((arg, index) => {
    const rendered = arg.quote ? quoteBat(arg.value) : arg.value;
    const continuation = index < args.length - 1 ? ' ^' : '';
    lines.push(`  ${arg.flag} ${rendered}${continuation}`);
  });

  if (cfg.autoRestart) {
    lines.push('set "EXIT_CODE=%ERRORLEVEL%"');
    lines.push('echo RustDedicated exited with code %EXIT_CODE%. Restarting in 5 seconds...');
    lines.push('timeout /t 5 /nobreak >nul');
    lines.push('goto start');
  } else {
    lines.push('echo RustDedicated exited with code %ERRORLEVEL%.');
    lines.push('pause');
  }

  return addBatchAttribution(`${lines.join('\n')}\n`, toolUrl);
}

export function generateSystemdUnit(
  rawConfig: RustStartConfig,
  toolUrl?: string,
): string {
  const cfg = normalizeConfig(rawConfig);
  const scriptPath = joinLinuxPath(cfg.installPathLinux, 'start.sh');
  const execStart = /\s/.test(scriptPath) ? quoteSystemd(scriptPath) : scriptPath;
  const workingDirectory = /\s/.test(cfg.installPathLinux)
    ? quoteSystemd(cfg.installPathLinux)
    : cfg.installPathLinux;

  const unit = `${[
    '[Unit]',
    'Description=Rust Dedicated Server',
    'After=network-online.target',
    'Wants=network-online.target',
    '',
    '[Service]',
    'Type=simple',
    'User=rust',
    'Group=rust',
    `WorkingDirectory=${workingDirectory}`,
    `ExecStart=${execStart}`,
    'Restart=on-failure',
    'RestartSec=15',
    'TimeoutStopSec=120',
    'LimitNOFILE=100000',
    '',
    '[Install]',
    'WantedBy=multi-user.target',
  ].join('\n')}\n`;

  return addHashAttribution(unit, toolUrl);
}

export function generateUfwHint(rawConfig: RustStartConfig): string {
  const cfg = normalizeConfig(rawConfig);
  return `ufw allow ${cfg.port}/udp && ufw allow ${cfg.queryport}/udp && ufw allow ${cfg.rconPort}/tcp && ufw allow ${cfg.appPort}/tcp`;
}

function sanitizeMemoryLimit(value: string | undefined): string {
  const trimmed = cleanLine(value ?? '').toLowerCase();
  if (trimmed === '') return '8g';
  return /^\d+(?:\.\d+)?[kmg]?$/.test(trimmed) ? trimmed : '8g';
}

function quoteYaml(value: string): string {
  return `"${cleanLine(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function generateDockerCompose(
  rawConfig: RustStartConfig,
  toolUrl?: string,
): string {
  const cfg = normalizeConfig(rawConfig);
  const memoryLimit = sanitizeMemoryLimit(rawConfig.memoryLimit);

  const lines: string[] = [
    'services:',
    '  rust:',
    '    image: didstopia/rust-server:latest',
    '    container_name: rust-server',
    '    restart: unless-stopped',
    '    ports:',
    `      - "${cfg.port}:${cfg.port}/udp"`,
    `      - "${cfg.queryport}:${cfg.queryport}/udp"`,
    `      - "${cfg.rconPort}:${cfg.rconPort}/tcp"`,
    `      - "${cfg.appPort}:${cfg.appPort}/tcp"`,
    '    environment:',
    '      STEAMCMD_APP_ID: "258550"',
    `      SERVER_HOSTNAME: ${quoteYaml(cfg.hostname)}`,
    `      SERVER_IDENTITY: ${quoteYaml(cfg.identity)}`,
    `      SERVER_LEVEL: ${quoteYaml(cfg.level)}`,
    `      SERVER_WORLDSIZE: "${cfg.worldsize}"`,
    `      SERVER_SEED: "${cfg.seed}"`,
    `      SERVER_MAXPLAYERS: "${cfg.maxplayers}"`,
    `      SERVER_PORT: "${cfg.port}"`,
    `      SERVER_QUERYPORT: "${cfg.queryport}"`,
    `      RCON_ENABLED: "${cfg.rconWeb ? 'true' : 'false'}"`,
    `      RCON_PORT: "${cfg.rconPort}"`,
    `      RCON_PASSWORD: ${quoteYaml(cfg.rconPassword)}`,
    `      APP_PORT: "${cfg.appPort}"`,
    `      AUTO_UPDATE: "${cfg.autoUpdate ? 'true' : 'false'}"`,
    '    volumes:',
    '      - ./rust:/steamcmd/rust',
    '    deploy:',
    '      resources:',
    '        limits:',
    `          memory: "${memoryLimit}"`,
    '',
  ];

  return addHashAttribution(lines.join('\n'), toolUrl);
}
