import { addBatchAttribution, addHashAttribution, addShellAttribution } from './attribution';
import type { KenshiPlayerMode } from './kenshiConfigGenerator';

export type KenshiStartLang = 'en' | 'ru';
export type KenshiStartFormat = 'docker' | 'windows' | 'linux';

export interface KenshiStartConfig {
  serverName: string;
  playerMode: KenshiPlayerMode;
  gamePort: number;
  maxPlayers: number;
  rconPort: number;
  adminPort: number;
  public: boolean;
  autoUpdate: boolean;
  restartOnCrash: boolean;
  memoryLimit: string;
  timezone: string;
}

export const KENSHI_START_LIMITS = {
  port: { min: 1, max: 65535 },
  optionalPort: { min: 0, max: 65535 },
  maxPlayers: { min: 0, max: 200 },
} as const;

export function getDefaultKenshiStartConfig(lang: KenshiStartLang = 'en'): KenshiStartConfig {
  return {
    serverName: 'SrvCraft Kenshi',
    playerMode: 'clans',
    gamePort: 27015,
    maxPlayers: 8,
    rconPort: 27020,
    adminPort: 8080,
    public: false,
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

interface ResolvedStartConfig {
  serverName: string;
  playerMode: KenshiPlayerMode;
  gamePort: number;
  maxPlayers: number;
  rconPort: number;
  adminPort: number;
  public: boolean;
  autoUpdate: boolean;
  restartOnCrash: boolean;
  memoryLimit: string;
  timezone: string;
}

function resolveStartConfig(config: KenshiStartConfig): ResolvedStartConfig {
  return {
    serverName: sanitizeText(config.serverName) || 'SrvCraft Kenshi',
    playerMode: config.playerMode === 'coop' ? 'coop' : 'clans',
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
    autoUpdate: Boolean(config.autoUpdate),
    restartOnCrash: Boolean(config.restartOnCrash),
    memoryLimit: sanitizeMemoryLimit(config.memoryLimit),
    timezone: sanitizeTimezone(config.timezone),
  };
}

function dockerArgs(config: ResolvedStartConfig): string[] {
  const args = [
    '--server-name',
    config.serverName,
    '--player-mode',
    config.playerMode,
    '--max-players',
    String(config.maxPlayers),
  ];

  if (config.public) {
    args.push('--public');
    if (config.gamePort !== 27015) {
      args.push('--public-port', String(config.gamePort));
    }
  }
  if (config.rconPort > 0) {
    args.push('--rcon-port', String(config.rconPort), '--rcon-bind', '0.0.0.0');
  }
  if (config.adminPort > 0) {
    args.push('--admin-port', String(config.adminPort), '--admin-bind', '0.0.0.0');
  }

  return args;
}

function nativeArgs(config: ResolvedStartConfig): string[] {
  const args = [
    '--server',
    '--no-gpu',
    '--listen',
    String(config.gamePort),
    '--server-name',
    config.serverName,
    '--player-mode',
    config.playerMode,
    '--max-players',
    String(config.maxPlayers),
  ];

  if (config.public) args.push('--public');
  if (config.rconPort > 0) args.push('--rcon-port', String(config.rconPort));
  if (config.adminPort > 0) args.push('--admin-port', String(config.adminPort));

  return args;
}

export function generateKenshiDockerCompose(
  input: KenshiStartConfig,
  lang: KenshiStartLang = 'en',
  toolUrl?: string,
): string {
  const config = resolveStartConfig(input);
  const serverName = sanitizeYamlValue(config.serverName);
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

  lines.push('    ports:', `      - "${config.gamePort}:27015/udp"`);

  if (config.rconPort > 0) {
    lines.push(`      - "127.0.0.1:${config.rconPort}:${config.rconPort}/tcp"`);
  }
  if (config.adminPort > 0) {
    lines.push(`      - "127.0.0.1:${config.adminPort}:${config.adminPort}/tcp"`);
  }

  lines.push(
    '    environment:',
    `      TZ: "${timezone}"`,
    '    volumes:',
    '      - ./kenshi:/kenshi:ro',
    '      - ./data:/data',
    '    command:',
  );

  for (const arg of dockerArgs({ ...config, serverName })) {
    lines.push(`      - "${arg}"`);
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
  const args = nativeArgs({ ...config, serverName }).map((arg) => {
    if (arg === serverName) return '"%SERVER_NAME%"';
    if (arg === String(config.gamePort)) return '%GAME_PORT%';
    if (arg === config.playerMode) return '%PLAYER_MODE%';
    if (arg === String(config.maxPlayers)) return '%MAX_PLAYERS%';
    if (arg === String(config.rconPort)) return '%RCON_PORT%';
    if (arg === String(config.adminPort)) return '%ADMIN_PORT%';
    return arg;
  });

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
  ];

  if (config.restartOnCrash) lines.push(':loop');

  lines.push(
    'echo Starting Kenshi server "%SERVER_NAME%" on UDP port %GAME_PORT%...',
    'echo Open UDP %GAME_PORT% in Windows Firewall. Keep optional RCON and admin ports on 127.0.0.1.',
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
    `SERVER_NAME="${config.serverName.replace(/["\\$`]/g, '')}"`,
    `PLAYER_MODE="${config.playerMode}"`,
    `GAME_PORT=${config.gamePort}`,
    `MAX_PLAYERS=${config.maxPlayers}`,
    `RCON_PORT=${config.rconPort}`,
    `ADMIN_PORT=${config.adminPort}`,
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
    'echo "Starting Kenshi server \\"${SERVER_NAME}\\" on UDP port ${GAME_PORT}..."',
    'echo "Open UDP ${GAME_PORT} in your firewall. Keep optional RCON and admin ports on 127.0.0.1."',
    '',
    'run_server() {',
  ];

  const args = nativeArgs(config).map((arg) => {
    if (arg === config.serverName) return '"$SERVER_NAME"';
    if (arg === String(config.gamePort)) return '"$GAME_PORT"';
    if (arg === config.playerMode) return '"$PLAYER_MODE"';
    if (arg === String(config.maxPlayers)) return '"$MAX_PLAYERS"';
    if (arg === String(config.rconPort)) return '"$RCON_PORT"';
    if (arg === String(config.adminPort)) return '"$ADMIN_PORT"';
    return arg;
  });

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
