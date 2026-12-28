import { addBatchAttribution, addHashAttribution, addShellAttribution } from './attribution';

export type KenshiStartLang = 'en' | 'ru';
export type KenshiStartFormat = 'docker' | 'windows' | 'linux';
export type KenshiDockerTag = '0.53.0' | 'latest' | 'nightly';
export type KenshiDockerTransport = 'udp' | 'tcp';
export type KenshiWorldMode = 'auto' | 'continue' | 'new' | 'load';
export type KenshiRestartMode = 'crash' | 'always';

export const KENSHI_DOCKER_TAGS: readonly KenshiDockerTag[] = ['0.53.0', 'latest', 'nightly'];
export const KENSHI_DOCKER_TRANSPORT_OPTIONS: readonly KenshiDockerTransport[] = ['udp', 'tcp'];
export const KENSHI_WORLD_MODE_OPTIONS: readonly KenshiWorldMode[] = [
  'auto',
  'continue',
  'new',
  'load',
];
export const KENSHI_RESTART_MODE_OPTIONS: readonly KenshiRestartMode[] = ['crash', 'always'];

export interface KenshiStartConfig {
  /* Docker */
  dockerTag: KenshiDockerTag;
  pullAlways: boolean;
  dockerTransport: KenshiDockerTransport;
  hostGamePort: number;
  publicOnCustomPort: boolean;
  publishRcon: boolean;
  rconPort: number;
  publishAdmin: boolean;
  adminPort: number;
  memoryLimit: string;
  timezone: string;
  restartOnCrash: boolean;
  restartMode: KenshiRestartMode;

  /* Native Windows / Linux */
  windowsKenshiPath: string;
  windowsDataDir: string;
  linuxKenshiPath: string;
  linuxDataDir: string;
  listenPort: number;
  worldMode: KenshiWorldMode;
  newGameStart: string;
  loadSaveFolder: string;
}

export const KENSHI_START_LIMITS = {
  port: { min: 1, max: 65535 },
} as const;

export const KENSHI_WINDOWS_DEFAULT_KENSHI_PATH =
  'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Kenshi';
export const KENSHI_WINDOWS_DEFAULT_DATA_DIR = '%~dp0data';
export const KENSHI_LINUX_DEFAULT_KENSHI_PATH = '/opt/kenshi';
export const KENSHI_LINUX_DEFAULT_DATA_DIR = '/opt/meitou/data';

export function getDefaultKenshiStartConfig(lang: KenshiStartLang = 'en'): KenshiStartConfig {
  return {
    dockerTag: '0.53.0',
    pullAlways: false,
    dockerTransport: 'udp',
    hostGamePort: 27015,
    publicOnCustomPort: false,
    publishRcon: false,
    rconPort: 27020,
    publishAdmin: false,
    adminPort: 8080,
    memoryLimit: '12g',
    timezone: lang === 'ru' ? 'Europe/Moscow' : 'UTC',
    restartOnCrash: true,
    restartMode: 'crash',
    windowsKenshiPath: KENSHI_WINDOWS_DEFAULT_KENSHI_PATH,
    windowsDataDir: KENSHI_WINDOWS_DEFAULT_DATA_DIR,
    linuxKenshiPath: KENSHI_LINUX_DEFAULT_KENSHI_PATH,
    linuxDataDir: KENSHI_LINUX_DEFAULT_DATA_DIR,
    listenPort: 27015,
    worldMode: 'auto',
    newGameStart: '',
    loadSaveFolder: 'autosave0',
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

function sanitizeBatchPath(value: string, fallback: string): string {
  const cleaned = value.replace(/[\r\n\t]+/g, ' ').replace(/"/g, "'").trim();
  if (!cleaned) return fallback;
  return cleaned.replace(/%~dp0/g, '\u0000').replace(/%/g, '%%').replace(/\u0000/g, '%~dp0');
}

function sanitizeShellValue(value: string): string {
  return sanitizeText(value)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/`/g, '\\`');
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
  dockerTag: KenshiDockerTag;
  pullAlways: boolean;
  dockerTransport: KenshiDockerTransport;
  hostGamePort: number;
  publicOnCustomPort: boolean;
  publishRcon: boolean;
  rconPort: number;
  publishAdmin: boolean;
  adminPort: number;
  memoryLimit: string;
  timezone: string;
  restartOnCrash: boolean;
  restartMode: KenshiRestartMode;
  windowsKenshiPath: string;
  windowsDataDir: string;
  linuxKenshiPath: string;
  linuxDataDir: string;
  listenPort: number;
  worldMode: KenshiWorldMode;
  newGameStart: string;
  loadSaveFolder: string;
}

function resolveStartConfig(config: KenshiStartConfig): ResolvedStartConfig {
  const dockerTag = KENSHI_DOCKER_TAGS.includes(config.dockerTag) ? config.dockerTag : '0.53.0';
  const dockerTransport = KENSHI_DOCKER_TRANSPORT_OPTIONS.includes(config.dockerTransport)
    ? config.dockerTransport
    : 'udp';
  const hostGamePort = clampInt(
    config.hostGamePort,
    KENSHI_START_LIMITS.port.min,
    KENSHI_START_LIMITS.port.max,
    27015,
  );
  const worldMode = KENSHI_WORLD_MODE_OPTIONS.includes(config.worldMode)
    ? config.worldMode
    : 'auto';
  const restartMode = KENSHI_RESTART_MODE_OPTIONS.includes(config.restartMode)
    ? config.restartMode
    : 'crash';

  return {
    dockerTag,
    pullAlways: Boolean(config.pullAlways),
    dockerTransport,
    hostGamePort,
    publicOnCustomPort:
      Boolean(config.publicOnCustomPort) && dockerTransport === 'udp' && hostGamePort !== 27015,
    publishRcon: Boolean(config.publishRcon),
    rconPort: clampInt(
      config.rconPort,
      KENSHI_START_LIMITS.port.min,
      KENSHI_START_LIMITS.port.max,
      27020,
    ),
    publishAdmin: Boolean(config.publishAdmin),
    adminPort: clampInt(
      config.adminPort,
      KENSHI_START_LIMITS.port.min,
      KENSHI_START_LIMITS.port.max,
      8080,
    ),
    memoryLimit: sanitizeMemoryLimit(config.memoryLimit),
    timezone: sanitizeTimezone(config.timezone),
    restartOnCrash: Boolean(config.restartOnCrash),
    restartMode,
    windowsKenshiPath: sanitizeBatchPath(
      config.windowsKenshiPath,
      KENSHI_WINDOWS_DEFAULT_KENSHI_PATH,
    ),
    windowsDataDir: sanitizeBatchPath(config.windowsDataDir, KENSHI_WINDOWS_DEFAULT_DATA_DIR),
    linuxKenshiPath: sanitizeShellValue(config.linuxKenshiPath) || KENSHI_LINUX_DEFAULT_KENSHI_PATH,
    linuxDataDir: sanitizeShellValue(config.linuxDataDir) || KENSHI_LINUX_DEFAULT_DATA_DIR,
    listenPort: clampInt(
      config.listenPort,
      KENSHI_START_LIMITS.port.min,
      KENSHI_START_LIMITS.port.max,
      27015,
    ),
    worldMode,
    newGameStart: sanitizeText(config.newGameStart),
    loadSaveFolder: sanitizeText(config.loadSaveFolder) || 'autosave0',
  };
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
    `    image: ghcr.io/vlcekm/meitou-server:${config.dockerTag}`,
    '    container_name: kenshi',
  ];

  if (config.restartOnCrash) lines.push('    restart: unless-stopped');
  else lines.push('    restart: "no"');

  if (config.pullAlways) lines.push('    pull_policy: always');

  lines.push(
    '    ports:',
    `      - "${config.hostGamePort}:27015/${config.dockerTransport}"`,
  );

  if (config.publishRcon) {
    lines.push(`      - "127.0.0.1:${config.rconPort}:${config.rconPort}/tcp"`);
  }
  if (config.publishAdmin) {
    lines.push(`      - "127.0.0.1:${config.adminPort}:${config.adminPort}/tcp"`);
  }

  lines.push(
    '    environment:',
    `      TZ: "${timezone}"`,
    '      # Optional secrets - replace values; real secrets are safer in ./data/meitou.server.json:',
    '      # MEITOU_ADMIN_PASSWORD: "use-a-long-random-secret"',
    '      # MEITOU_RCON_PASSWORD: "use-a-long-random-secret"',
    '      # MEITOU_SERVER_PASSWORD: "use-a-long-random-secret"',
    '      # MEITOU_HOST_TOKEN: "use-a-long-random-secret"',
    '      # MEITOU_CHAT_TRANSLATION_KEY: "use-a-long-random-secret"',
    '    volumes:',
    '      - ./kenshi:/kenshi:ro',
    '      - ./data:/data',
    '    # Make host ./data writable by uid 1000: sudo chown -R 1000:1000 ./data',
    '    # Stop safely through RCON or the web dashboard: save, then stop (never docker stop).',
    '    # entrypoint.sh already runs: --server --no-gpu --listen 27015 and adds',
    '    # --continue (existing save in /data/save) or --new-game automatically.',
  );

  if (config.publicOnCustomPort) {
    lines.push(
      '    command:',
      '      - "--public-port"',
      `      - "${config.hostGamePort}"`,
    );
  }

  lines.push(
    `    mem_limit: "${config.memoryLimit}"`,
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
  const configUrl = `https://srvcraft.pro/${lang}/kenshi/config-generator/`;
  const lines: string[] = [
    '@echo off',
    'setlocal',
    'title Kenshi Dedicated Server (MeitouClient)',
    'set "SERVER_DIR=%~dp0"',
    'cd /d "%SERVER_DIR%"',
    '',
    'if not exist "%SERVER_DIR%MeitouClient.exe" (',
    '  echo MeitouClient.exe was not found in "%SERVER_DIR%".',
    '  echo Download the matching Windows build from https://github.com/VlcekM/MeitouClient/releases and place it here.',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    `if not defined KENSHI_PATH set "KENSHI_PATH=${config.windowsKenshiPath}"`,
    `if not defined MEITOU_DATA_DIR set "MEITOU_DATA_DIR=${config.windowsDataDir}"`,
    'if not exist "%MEITOU_DATA_DIR%" mkdir "%MEITOU_DATA_DIR%"',
    `set "LISTEN_PORT=${config.listenPort}"`,
    '',
    'REM Optional secrets - better set them in %MEITOU_DATA_DIR%\\meitou.server.json (never CLI flags):',
    'REM set "MEITOU_ADMIN_PASSWORD=use-a-long-random-secret"',
    'REM set "MEITOU_RCON_PASSWORD=use-a-long-random-secret"',
    'REM set "MEITOU_SERVER_PASSWORD=use-a-long-random-secret"',
    'REM set "MEITOU_HOST_TOKEN=use-a-long-random-secret"',
    'REM set "MEITOU_CHAT_TRANSLATION_KEY=use-a-long-random-secret"',
    '',
  ];

  const autoWorldLines = [
    'REM World selection: auto -- --continue when the save folder has save directories, otherwise --new-game.',
    'set "WORLD_ARGS=--new-game"',
    'for /f "delims=" %%A in (\'dir /b /ad "%MEITOU_DATA_DIR%\\save" 2^>nul\') do set "WORLD_ARGS=--continue"',
  ];

  if (config.worldMode === 'auto') {
    if (!config.restartOnCrash) lines.push(...autoWorldLines);
  } else if (config.worldMode === 'continue') {
    lines.push('set "WORLD_ARGS=--continue"');
  } else if (config.worldMode === 'new') {
    if (config.newGameStart) {
      lines.push(`set WORLD_ARGS=--new-game "${sanitizeBatchValue(config.newGameStart)}"`);
    } else {
      lines.push('set "WORLD_ARGS=--new-game"');
    }
  } else {
    lines.push(`set WORLD_ARGS=--load "${sanitizeBatchValue(config.loadSaveFolder)}"`);
  }

  lines.push(
    '',
    `if not exist "%MEITOU_DATA_DIR%\\meitou.server.json" echo Tip: create "%MEITOU_DATA_DIR%\\meitou.server.json" at ${configUrl}.`,
  );

  if (config.restartOnCrash) {
    lines.push(
      ':loop',
      'REM Optional update hook: update_server.ps1 is your own script, not shipped with MeitouClient.',
      'REM It only runs when the file exists; update clients the same day to avoid version mismatch.',
      `REM See https://srvcraft.pro/${lang}/kenshi/guides/kenshi-dedicated-server-setup/#update`,
      'REM if exist "%SERVER_DIR%update_server.ps1" powershell -NoProfile -ExecutionPolicy Bypass -File "%SERVER_DIR%update_server.ps1"',
    );
    if (config.worldMode === 'auto') lines.push(...autoWorldLines);
    lines.push(
      'echo Starting Kenshi server on port %LISTEN_PORT% (%WORLD_ARGS%). Settings come from meitou.server.json.',
      '"MeitouClient.exe" --server --no-gpu --listen %LISTEN_PORT% %WORLD_ARGS%',
    );
    if (config.restartMode === 'crash') {
      lines.push(
        'if "%errorlevel%"=="0" goto :eof',
        'echo Kenshi server exited with code %errorlevel%. Restarting in 5 seconds...',
        'REM Press Ctrl+C during the 5-second pause to stop the loop.',
        'timeout /t 5 /nobreak >nul',
        'goto loop',
      );
    } else {
      lines.push(
        'if errorlevel 1 echo Kenshi server exited with code %errorlevel%.',
        'echo Server stopped. Restarting in 5 seconds...',
        'timeout /t 5 /nobreak >nul',
        'goto loop',
      );
    }
  } else {
    lines.push(
      'echo Starting Kenshi server on port %LISTEN_PORT% (%WORLD_ARGS%). Settings come from meitou.server.json.',
      '"MeitouClient.exe" --server --no-gpu --listen %LISTEN_PORT% %WORLD_ARGS%',
      'if errorlevel 1 echo Kenshi server exited with code %errorlevel%.',
      'echo Server stopped.',
      'pause',
      'endlocal',
    );
  }

  lines.push('');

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
    'cd "$SERVER_DIR"',
    '',
    'if [ ! -x "./MeitouClient" ]; then',
    '  echo "MeitouClient was not found in ${SERVER_DIR}."',
    '  echo "Download the matching Linux build from https://github.com/VlcekM/MeitouClient/releases and place MeitouClient here."',
    '  exit 1',
    'fi',
    '',
    `export KENSHI_PATH="\${KENSHI_PATH:-${config.linuxKenshiPath}}"`,
    `export MEITOU_DATA_DIR="\${MEITOU_DATA_DIR:-${config.linuxDataDir}}"`,
    'mkdir -p "$MEITOU_DATA_DIR"',
    `LISTEN_PORT=${config.listenPort}`,
    '',
    '# Optional secrets - better set them in "$MEITOU_DATA_DIR/meitou.server.json" (never CLI flags):',
    '# export MEITOU_ADMIN_PASSWORD="use-a-long-random-secret"',
    '# export MEITOU_RCON_PASSWORD="use-a-long-random-secret"',
    '# export MEITOU_SERVER_PASSWORD="use-a-long-random-secret"',
    '# export MEITOU_HOST_TOKEN="use-a-long-random-secret"',
    '# export MEITOU_CHAT_TRANSLATION_KEY="use-a-long-random-secret"',
    '',
  ];

  const autoWorldLines = [
    '# World selection: auto -- --continue when the save folder has save directories, otherwise --new-game.',
    'if [ -d "$MEITOU_DATA_DIR/save" ] && [ -n "$(find "$MEITOU_DATA_DIR/save" -mindepth 1 -maxdepth 1 -type d -print -quit 2>/dev/null)" ]; then',
    '  WORLD_ARGS=(--continue)',
    'else',
    '  WORLD_ARGS=(--new-game)',
    'fi',
  ];

  if (config.worldMode === 'auto') {
    if (!config.restartOnCrash) lines.push(...autoWorldLines);
  } else if (config.worldMode === 'continue') {
    lines.push('WORLD_ARGS=(--continue)');
  } else if (config.worldMode === 'new') {
    if (config.newGameStart) {
      lines.push(
        `NEW_GAME_START="${sanitizeShellValue(config.newGameStart)}"`,
        'WORLD_ARGS=(--new-game "$NEW_GAME_START")',
      );
    } else {
      lines.push('WORLD_ARGS=(--new-game)');
    }
  } else {
    lines.push(
      `LOAD_SAVE="${sanitizeShellValue(config.loadSaveFolder)}"`,
      'WORLD_ARGS=(--load "$LOAD_SAVE")',
    );
  }

  lines.push(
    '',
    'if [ ! -f "$MEITOU_DATA_DIR/meitou.server.json" ]; then',
    `  echo "Tip: create $MEITOU_DATA_DIR/meitou.server.json at ${configUrl}."`,
    'fi',
    '',
    'run_server() {',
    '  ./MeitouClient --server --no-gpu --listen "$LISTEN_PORT" "${WORLD_ARGS[@]}"',
    '}',
    '',
  );

  if (config.restartOnCrash) {
    lines.push('while true; do');
    if (config.worldMode === 'auto') {
      lines.push(...autoWorldLines.map((line) => `  ${line}`));
    }
    if (config.restartMode === 'crash') {
      lines.push(
        '  echo "Starting Kenshi server on port $LISTEN_PORT (${WORLD_ARGS[*]}). Settings come from meitou.server.json."',
        '  set +e',
        '  run_server',
        '  EXIT_CODE=$?',
        '  set -e',
        '  if [ "$EXIT_CODE" -eq 0 ]; then',
        '    break',
        '  fi',
        '  echo "Kenshi server exited with code $EXIT_CODE. Restarting in 5 seconds..."',
        '  sleep 5',
        'done',
        '',
      );
    } else {
      lines.push(
        '  echo "Starting Kenshi server on port $LISTEN_PORT (${WORLD_ARGS[*]}). Settings come from meitou.server.json."',
        '  run_server || echo "Kenshi server exited with code $?."',
        '  echo "Restarting in 5 seconds..."',
        '  sleep 5',
        'done',
        '',
      );
    }
  } else {
    lines.push(
      'echo "Starting Kenshi server on port $LISTEN_PORT (${WORLD_ARGS[*]}). Settings come from meitou.server.json."',
      'run_server',
      '',
    );
  }

  return addShellAttribution(lines.join('\n'), toolUrl ?? buildKenshiStartToolUrl(lang));
}
