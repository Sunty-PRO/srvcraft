import { addBatchAttribution, addHashAttribution, addShellAttribution } from './attribution';
import type { KenshiPlayerMode } from './kenshiConfigGenerator';

export type KenshiStartLang = 'en' | 'ru';
export type KenshiStartFormat = 'docker' | 'windows' | 'linux';
export type KenshiStartTransport = 'udp' | 'tcp' | 'steam';
export type KenshiWorldLoadMode = 'continue' | 'load' | 'new-game';
export type KenshiNavPrebake = 'towns' | 'none' | 'all';
export type KenshiOnOff = 'on' | 'off';

export interface KenshiStartConfig {
  serverName: string;
  playerMode: KenshiPlayerMode;
  transport: KenshiStartTransport;
  gamePort: number;
  maxPlayers: number;
  rconPort: number;
  adminPort: number;
  public: boolean;
  utf8Names: boolean;
  allowClientMods: boolean;
  pauseWhenEmpty: boolean;
  worldLoadMode: KenshiWorldLoadMode;
  loadSave: string;
  newGameStart: string;
  navPrebake: KenshiNavPrebake;
  simThreads: number;
  slowShift: KenshiOnOff;
  sendRate: number;
  pinCores: KenshiOnOff;
  hugePages: KenshiOnOff;
  autoUpdate: boolean;
  restartOnCrash: boolean;
  memoryLimit: string;
  timezone: string;
}

export const KENSHI_START_TRANSPORT_OPTIONS: readonly KenshiStartTransport[] = [
  'udp',
  'tcp',
  'steam',
];

export const KENSHI_WORLD_LOAD_OPTIONS: readonly KenshiWorldLoadMode[] = [
  'continue',
  'load',
  'new-game',
];

export const KENSHI_NAV_PREBAKE_OPTIONS: readonly KenshiNavPrebake[] = [
  'towns',
  'none',
  'all',
];

export const KENSHI_ON_OFF_OPTIONS: readonly KenshiOnOff[] = ['on', 'off'];

export const KENSHI_START_LIMITS = {
  port: { min: 1, max: 65535 },
  optionalPort: { min: 0, max: 65535 },
  maxPlayers: { min: 0, max: 200 },
  simThreads: { min: 1, max: 16 },
  sendRate: { min: 1, max: 120 },
} as const;

export function getDefaultKenshiStartConfig(lang: KenshiStartLang = 'en'): KenshiStartConfig {
  return {
    serverName: 'SrvCraft Kenshi',
    playerMode: 'clans',
    transport: 'udp',
    gamePort: 27015,
    maxPlayers: 8,
    rconPort: 27020,
    adminPort: 8080,
    public: false,
    utf8Names: false,
    allowClientMods: false,
    pauseWhenEmpty: false,
    worldLoadMode: 'continue',
    loadSave: '',
    newGameStart: 'Wanderer',
    navPrebake: 'towns',
    simThreads: 0,
    slowShift: 'on',
    sendRate: 15,
    pinCores: 'on',
    hugePages: 'on',
    autoUpdate: true,
    restartOnCrash: true,
    memoryLimit: '12g',
    timezone: lang === 'ru' ? 'Europe/Moscow' : 'UTC',
  };
}

export function buildKenshiStartToolUrl(lang: KenshiStartLang = 'en'): string {
  return `https://srvcraft.pro/${lang}/kenshi/start-script-generator/`;
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function sanitizeBatchValue(value: string): string {
  return sanitizeText(value).replace(/%/g, '%%').replace(/"/g, "'");
}

function sanitizeShellValue(value: string): string {
  return sanitizeText(value).replace(/["\\$`]/g, '');
}

function sanitizeYamlValue(value: string): string {
  return sanitizeText(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function sanitizeMemoryLimit(value: string): string {
  const trimmed = sanitizeText(value).toLowerCase();
  if (!trimmed) return '12g';
  return /^\d+(?:\.\d+)?(?:[kmg])?$/.test(trimmed) ? trimmed : '12g';
}

function sanitizeTimezone(value: string): string {
  return sanitizeText(value) || 'UTC';
}

function parseTransport(value: string): KenshiStartTransport {
  return value === 'tcp' || value === 'steam' ? value : 'udp';
}

function parseWorldLoadMode(value: string): KenshiWorldLoadMode {
  return value === 'load' || value === 'new-game' ? value : 'continue';
}

function parseNavPrebake(value: string): KenshiNavPrebake {
  return value === 'none' || value === 'all' ? value : 'towns';
}

function parseOnOff(value: string): KenshiOnOff {
  return value === 'off' ? 'off' : 'on';
}

interface ResolvedStartConfig {
  serverName: string;
  playerMode: KenshiPlayerMode;
  transport: KenshiStartTransport;
  gamePort: number;
  maxPlayers: number;
  rconPort: number;
  adminPort: number;
  public: boolean;
  utf8Names: boolean;
  allowClientMods: boolean;
  pauseWhenEmpty: boolean;
  worldLoadMode: KenshiWorldLoadMode;
  loadSave: string;
  newGameStart: string;
  navPrebake: KenshiNavPrebake;
  simThreads: number;
  slowShift: KenshiOnOff;
  sendRate: number;
  pinCores: KenshiOnOff;
  hugePages: KenshiOnOff;
  autoUpdate: boolean;
  restartOnCrash: boolean;
  memoryLimit: string;
  timezone: string;
}

function resolveStartConfig(config: KenshiStartConfig): ResolvedStartConfig {
  const loadSave = sanitizeText(config.loadSave).slice(0, 120);
  const requestedWorldLoad = parseWorldLoadMode(String(config.worldLoadMode));
  const worldLoadMode: KenshiWorldLoadMode =
    requestedWorldLoad === 'load' && !loadSave ? 'continue' : requestedWorldLoad;

  return {
    serverName: sanitizeText(config.serverName) || 'SrvCraft Kenshi',
    playerMode: config.playerMode === 'coop' ? 'coop' : 'clans',
    transport: parseTransport(String(config.transport)),
    gamePort: clampInt(
      config.gamePort,
      KENSHI_START_LIMITS.port.min,
      KENSHI_START_LIMITS.port.max,
      27015,
    ),
    maxPlayers: clampInt(
      config.maxPlayers,
      KENSHI_START_LIMITS.maxPlayers.min,
      KENSHI_START_LIMITS.maxPlayers.max,
      8,
    ),
    rconPort: clampInt(
      config.rconPort,
      KENSHI_START_LIMITS.optionalPort.min,
      KENSHI_START_LIMITS.optionalPort.max,
      27020,
    ),
    adminPort: clampInt(
      config.adminPort,
      KENSHI_START_LIMITS.optionalPort.min,
      KENSHI_START_LIMITS.optionalPort.max,
      8080,
    ),
    public: Boolean(config.public),
    utf8Names: Boolean(config.utf8Names),
    allowClientMods: Boolean(config.allowClientMods),
    pauseWhenEmpty: Boolean(config.pauseWhenEmpty),
    worldLoadMode,
    loadSave,
    newGameStart: sanitizeText(config.newGameStart).slice(0, 64) || 'Wanderer',
    navPrebake: parseNavPrebake(String(config.navPrebake)),
    simThreads:
      Number(config.simThreads) > 0
        ? clampInt(
            config.simThreads,
            KENSHI_START_LIMITS.simThreads.min,
            KENSHI_START_LIMITS.simThreads.max,
            1,
          )
        : 0,
    slowShift: parseOnOff(String(config.slowShift)),
    sendRate: clampInt(
      config.sendRate,
      KENSHI_START_LIMITS.sendRate.min,
      KENSHI_START_LIMITS.sendRate.max,
      15,
    ),
    pinCores: parseOnOff(String(config.pinCores)),
    hugePages: parseOnOff(String(config.hugePages)),
    autoUpdate: Boolean(config.autoUpdate),
    restartOnCrash: Boolean(config.restartOnCrash),
    memoryLimit: sanitizeMemoryLimit(config.memoryLimit),
    timezone: sanitizeTimezone(config.timezone),
  };
}

interface LaunchArg {
  text: string;
  variable?: string;
}

function pushSharedLaunchArgs(
  args: LaunchArg[],
  config: ResolvedStartConfig,
  options: { includeLinuxPerformance: boolean; useVariables: boolean },
): void {
  if (config.transport !== 'udp') {
    args.push({ text: '--transport' }, { text: config.transport });
  }
  if (config.utf8Names) args.push({ text: '--utf8-names' });
  if (config.allowClientMods) args.push({ text: '--allow-client-mods' });
  if (config.pauseWhenEmpty) args.push({ text: '--pause-when-empty' });

  if (config.worldLoadMode === 'load') {
    args.push(
      { text: '--load' },
      { text: config.loadSave, variable: options.useVariables ? 'SAVE_NAME' : undefined },
    );
  } else if (config.worldLoadMode === 'new-game') {
    args.push({ text: '--new-game' });
    if (config.newGameStart.toLowerCase() !== 'wanderer') {
      args.push({
        text: config.newGameStart,
        variable: options.useVariables ? 'NEW_GAME_START' : undefined,
      });
    }
  } else {
    args.push({ text: '--continue' });
  }

  if (config.navPrebake !== 'towns') {
    args.push({ text: '--nav-prebake' }, { text: config.navPrebake });
  }
  if (config.simThreads > 0) {
    args.push({ text: '--sim-threads' }, { text: String(config.simThreads) });
  }
  if (config.slowShift === 'off') {
    args.push({ text: '--slowshift' }, { text: 'off' });
  }
  if (config.sendRate !== 15) {
    args.push({ text: '--send-rate' }, { text: String(config.sendRate) });
  }

  if (options.includeLinuxPerformance) {
    if (config.pinCores === 'off') {
      args.push({ text: '--pin-cores' }, { text: 'off' });
    }
    if (config.hugePages === 'off') {
      args.push({ text: '--huge-pages' }, { text: 'off' });
    }
  }
}

function dockerArgs(config: ResolvedStartConfig): LaunchArg[] {
  const args: LaunchArg[] = [
    { text: '--server' },
    { text: '--no-gpu' },
    { text: '--listen' },
    { text: '27015' },
    { text: '--server-name' },
    { text: config.serverName },
    { text: '--player-mode' },
    { text: config.playerMode },
    { text: '--max-players' },
    { text: String(config.maxPlayers) },
  ];

  if (config.public && config.transport === 'udp') {
    args.push({ text: '--public' });
    if (config.gamePort !== 27015) {
      args.push({ text: '--public-port' }, { text: String(config.gamePort) });
    }
  }
  if (config.rconPort > 0) {
    args.push({ text: '--rcon-port' }, { text: String(config.rconPort) });
    args.push({ text: '--rcon-bind' }, { text: '0.0.0.0' });
  }
  if (config.adminPort > 0) {
    args.push({ text: '--admin-port' }, { text: String(config.adminPort) });
    args.push({ text: '--admin-bind' }, { text: '0.0.0.0' });
  }

  pushSharedLaunchArgs(args, config, { includeLinuxPerformance: true, useVariables: false });
  return args;
}

function nativeArgs(
  config: ResolvedStartConfig,
  platform: 'windows' | 'linux',
): LaunchArg[] {
  const args: LaunchArg[] = [
    { text: '--server' },
    { text: '--no-gpu' },
    { text: '--listen' },
    { text: String(config.gamePort), variable: 'GAME_PORT' },
    { text: '--server-name' },
    { text: config.serverName, variable: 'SERVER_NAME' },
    { text: '--player-mode' },
    { text: config.playerMode, variable: 'PLAYER_MODE' },
    { text: '--max-players' },
    { text: String(config.maxPlayers), variable: 'MAX_PLAYERS' },
  ];

  if (config.public && config.transport === 'udp') args.push({ text: '--public' });
  if (config.rconPort > 0) {
    args.push({ text: '--rcon-port' }, { text: String(config.rconPort), variable: 'RCON_PORT' });
  }
  if (config.adminPort > 0) {
    args.push({ text: '--admin-port' }, { text: String(config.adminPort), variable: 'ADMIN_PORT' });
  }

  pushSharedLaunchArgs(args, config, {
    includeLinuxPerformance: platform === 'linux',
    useVariables: true,
  });
  return args;
}

export function generateKenshiDockerCompose(
  input: KenshiStartConfig,
  lang: KenshiStartLang = 'en',
  toolUrl?: string,
): string {
  const config = resolveStartConfig(input);
  const timezone = sanitizeYamlValue(config.timezone);
  const lines: string[] = [
    'services:',
    '  kenshi:',
    '    image: ghcr.io/vlcekm/meitou-server:latest',
    '    container_name: kenshi',
  ];

  if (config.restartOnCrash) lines.push('    restart: unless-stopped');
  else lines.push('    restart: "no"');

  if (config.autoUpdate) lines.push('    pull_policy: always');

  const portMappings: string[] = [];
  if (config.transport !== 'steam') {
    portMappings.push(`      - "${config.gamePort}:27015/${config.transport}"`);
  }
  if (config.rconPort > 0) {
    portMappings.push(`      - "127.0.0.1:${config.rconPort}:${config.rconPort}/tcp"`);
  }
  if (config.adminPort > 0) {
    portMappings.push(`      - "127.0.0.1:${config.adminPort}:${config.adminPort}/tcp"`);
  }

  if (config.transport === 'steam') {
    lines.push(
      '    # --transport steam uses Steam Datagram Relay: no game port needs publishing.',
    );
  }
  if (portMappings.length > 0) {
    lines.push('    ports:', ...portMappings);
  }

  lines.push(
    '    environment:',
    `      TZ: "${timezone}"`,
    '    volumes:',
    '      - ./kenshi:/kenshi:ro',
    '      - ./data:/data',
    '    command:',
  );

  for (const arg of dockerArgs(config)) {
    lines.push(`      - "${sanitizeYamlValue(arg.text)}"`);
  }

  lines.push(
    '    deploy:',
    '      resources:',
    '        limits:',
    `          memory: "${config.memoryLimit}"`,
    '',
  );

  return addHashAttribution(lines.join('\n'), toolUrl ?? buildKenshiStartToolUrl(lang));
}

export function generateKenshiWindowsScript(
  input: KenshiStartConfig,
  lang: KenshiStartLang = 'en',
  toolUrl?: string,
): string {
  const config = resolveStartConfig(input);
  const serverName = sanitizeBatchValue(config.serverName);
  const configUrl = `https://srvcraft.pro/${lang}/kenshi/config-generator/`;
  const args = nativeArgs(config, 'windows').map((arg) =>
    arg.variable ? `%${arg.variable}%` : arg.text,
  );

  const lines: string[] = [
    '@echo off',
    'setlocal',
    'title Kenshi Dedicated Server (MeitouClient)',
    `set "SERVER_NAME=${serverName}"`,
    `set "PLAYER_MODE=${config.playerMode}"`,
    `set "GAME_PORT=${config.gamePort}"`,
    `set "MAX_PLAYERS=${config.maxPlayers}"`,
    `set "RCON_PORT=${config.rconPort}"`,
    `set "ADMIN_PORT=${config.adminPort}"`,
  ];

  if (config.worldLoadMode === 'load') {
    lines.push(`set "SAVE_NAME=${sanitizeBatchValue(config.loadSave)}"`);
  }
  if (config.worldLoadMode === 'new-game') {
    lines.push(`set "NEW_GAME_START=${sanitizeBatchValue(config.newGameStart)}"`);
  }

  lines.push(
    'set "SERVER_DIR=%~dp0"',
    'set "DATA_DIR=%SERVER_DIR%data"',
    'cd /d "%SERVER_DIR%"',
    '',
    'if not exist "%SERVER_DIR%MeitouClient.exe" (',
    '  echo MeitouClient.exe was not found in "%SERVER_DIR%".',
    '  echo Download the matching Windows build from https://github.com/VlcekM/MeitouClient/releases and place it here.',
    '  pause',
    '  exit /b 1',
    ')',
    'if not defined KENSHI_PATH set "KENSHI_PATH=C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi"',
    'if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"',
    'set "MEITOU_DATA_DIR=%DATA_DIR%"',
    `if not exist "%DATA_DIR%\\meitou.server.json" echo Tip: create "%DATA_DIR%\\meitou.server.json" at ${configUrl} or set MEITOU_ADMIN_PASSWORD and MEITOU_RCON_PASSWORD.`,
    '',
  );

  if (config.restartOnCrash) lines.push(':loop');

  if (config.transport === 'steam') {
    lines.push(
      'echo Starting Kenshi server "%SERVER_NAME%" over Steam Datagram Relay...',
      'echo --transport steam needs no port forwarding. Keep optional RCON and admin ports on 127.0.0.1.',
    );
  } else {
    const protocol = config.transport === 'tcp' ? 'TCP' : 'UDP';
    lines.push(
      `echo Starting Kenshi server "%SERVER_NAME%" on ${protocol} port %GAME_PORT%...`,
      `echo Open ${protocol} %GAME_PORT% in Windows Firewall. Keep optional RCON and admin ports on 127.0.0.1.`,
    );
  }

  lines.push(
    `"MeitouClient.exe" ${args.join(' ')}`,
    'if errorlevel 1 echo Kenshi server exited with code %errorlevel%.',
  );

  if (config.restartOnCrash) {
    lines.push(
      'echo Server stopped. Restarting in 5 seconds...',
      'timeout /t 5 /nobreak >nul',
      'goto loop',
    );
  } else {
    lines.push('echo Server stopped.', 'pause');
  }

  lines.push('endlocal', '');

  return addBatchAttribution(lines.join('\n'), toolUrl ?? buildKenshiStartToolUrl(lang));
}

export function generateKenshiLinuxScript(
  input: KenshiStartConfig,
  lang: KenshiStartLang = 'en',
  toolUrl?: string,
): string {
  const config = resolveStartConfig(input);
  const configUrl = `https://srvcraft.pro/${lang}/kenshi/config-generator/`;
  const lines: string[] = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    'SERVER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"',
    `SERVER_NAME="${sanitizeShellValue(config.serverName)}"`,
    `PLAYER_MODE="${config.playerMode}"`,
    `GAME_PORT=${config.gamePort}`,
    `MAX_PLAYERS=${config.maxPlayers}`,
    `RCON_PORT=${config.rconPort}`,
    `ADMIN_PORT=${config.adminPort}`,
  ];

  if (config.worldLoadMode === 'load') {
    lines.push(`SAVE_NAME="${sanitizeShellValue(config.loadSave)}"`);
  }
  if (config.worldLoadMode === 'new-game') {
    lines.push(`NEW_GAME_START="${sanitizeShellValue(config.newGameStart)}"`);
  }

  lines.push(
    'DATA_DIR="${SERVER_DIR}/data"',
    'cd "$SERVER_DIR"',
    '',
    'if [ ! -x "./MeitouClient" ]; then',
    '  echo "MeitouClient was not found in ${SERVER_DIR}."',
    '  echo "Download the matching Linux build from https://github.com/VlcekM/MeitouClient/releases and place MeitouClient here."',
    '  exit 1',
    'fi',
    'mkdir -p "$DATA_DIR"',
    'export MEITOU_DATA_DIR="$DATA_DIR"',
    'export KENSHI_PATH="${KENSHI_PATH:-/opt/kenshi}"',
    `echo "Tip: place meitou.server.json in \${DATA_DIR} or generate one at ${configUrl}."`,
  );

  if (config.transport === 'steam') {
    lines.push(
      'echo "Starting Kenshi server \\"${SERVER_NAME}\\" over Steam Datagram Relay..."',
      'echo "--transport steam needs no port forwarding. Keep optional RCON and admin ports on 127.0.0.1."',
    );
  } else {
    const protocol = config.transport === 'tcp' ? 'TCP' : 'UDP';
    lines.push(
      `echo "Starting Kenshi server \\"${'${SERVER_NAME}'}\\" on ${protocol} port ${'${GAME_PORT}'}..."`,
      `echo "Open ${protocol} ${'${GAME_PORT}'} in your firewall. Keep optional RCON and admin ports on 127.0.0.1."`,
    );
  }

  lines.push('', 'run_server() {');

  const args = nativeArgs(config, 'linux').map((arg) =>
    arg.variable ? `"$${arg.variable}"` : arg.text,
  );

  lines.push(`  ./MeitouClient ${args.join(' ')}`, '}', '');

  if (config.restartOnCrash) {
    lines.push(
      'while true; do',
      '  run_server || echo "Kenshi server exited with code $?."',
      '  echo "Restarting in 5 seconds..."',
      '  sleep 5',
      'done',
      '',
    );
  } else {
    lines.push('run_server', '');
  }

  return addShellAttribution(lines.join('\n'), toolUrl ?? buildKenshiStartToolUrl(lang));
}
