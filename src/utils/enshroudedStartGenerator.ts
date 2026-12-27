import { addBatchAttribution, addHashAttribution } from './attribution';

export type EnshroudedStartLang = 'en' | 'ru';

export interface EnshroudedStartConfig {
  serverName: string;
  queryPort: number;
  maxSlots: number;
  autoUpdate: boolean;
  restartOnCrash: boolean;
  memoryLimit: string;
  timezone: string;
}

export const ENSHROUDED_START_LIMITS = {
  queryPort: { min: 1, max: 65535 },
  maxSlots: { min: 1, max: 16 },
} as const;

export function getDefaultEnshroudedStartConfig(lang: EnshroudedStartLang = 'en'): EnshroudedStartConfig {
  return {
    serverName: 'SrvCraft Enshrouded',
    queryPort: 15637,
    maxSlots: 16,
    autoUpdate: true,
    restartOnCrash: true,
    memoryLimit: '8g',
    timezone: lang === 'ru' ? 'Europe/Moscow' : 'UTC',
  };
}

export function buildEnshroudedStartToolUrl(lang: EnshroudedStartLang = 'en'): string {
  return `https://srvcraft.pro/${lang}/enshrouded/start-script-generator/`;
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function sanitizeYamlValue(value: string): string {
  return sanitizeText(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function sanitizeMemoryLimit(value: string): string {
  const trimmed = sanitizeText(value).toLowerCase();
  if (!trimmed) return '8g';
  return /^\d+(?:\.\d+)?(?:[kmg])?$/.test(trimmed) ? trimmed : '8g';
}

function sanitizeTimezone(value: string): string {
  return sanitizeText(value) || 'UTC';
}

export function generateEnshroudedWindowsScript(
  config: EnshroudedStartConfig,
  lang: EnshroudedStartLang = 'en',
  toolUrl?: string,
): string {
  const lines: string[] = [
    '@echo off',
    'setlocal',
    'title Enshrouded Dedicated Server',
    'set "SERVER_DIR=%~dp0"',
    'cd /d "%SERVER_DIR%"',
    '',
    'if not exist "%SERVER_DIR%enshrouded_server.exe" (',
    '  echo enshrouded_server.exe was not found in "%SERVER_DIR%".',
    '  echo Install the dedicated server with SteamCMD app 2278520 first.',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    'if not exist "%SERVER_DIR%enshrouded_server.json" (',
    '  echo enshrouded_server.json was not found in "%SERVER_DIR%".',
    '  echo Create it with the SrvCraft config generator or start the server once.',
    '  pause',
    '  exit /b 1',
    ')',
    '',
  ];

  if (config.autoUpdate) {
    lines.push(
      'echo Updating Enshrouded dedicated server via SteamCMD app 2278520...',
      'steamcmd +force_install_dir "%SERVER_DIR%" +login anonymous +app_update 2278520 validate +quit',
      'if errorlevel 1 echo SteamCMD update failed. Continuing with the existing server files.',
      '',
    );
  }

  if (config.restartOnCrash) {
    lines.push(':loop');
  }

  lines.push(
    'echo Starting Enshrouded server (name, query port and slots come from enshrouded_server.json)...',
    'enshrouded_server.exe',
    'if errorlevel 1 echo Enshrouded server exited with code %errorlevel%.',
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

  return addBatchAttribution(lines.join('\n'), toolUrl ?? buildEnshroudedStartToolUrl(lang));
}

export function generateEnshroudedDockerCompose(
  config: EnshroudedStartConfig,
  lang: EnshroudedStartLang = 'en',
  toolUrl?: string,
): string {
  const serverName = sanitizeYamlValue(config.serverName) || 'SrvCraft Enshrouded';
  const queryPort = clampInt(
    config.queryPort,
    ENSHROUDED_START_LIMITS.queryPort.min,
    ENSHROUDED_START_LIMITS.queryPort.max,
    15637,
  );
  const maxSlots = clampInt(
    config.maxSlots,
    ENSHROUDED_START_LIMITS.maxSlots.min,
    ENSHROUDED_START_LIMITS.maxSlots.max,
    16,
  );
  const memoryLimit = sanitizeMemoryLimit(config.memoryLimit);
  const timezone = sanitizeYamlValue(sanitizeTimezone(config.timezone));

  const lines: string[] = [
    'services:',
    '  enshrouded:',
    '    image: mornedhels/enshrouded-server:latest',
    '    container_name: enshrouded',
    '    hostname: enshrouded',
    '    restart: unless-stopped',
    '    stop_grace_period: 90s',
    '    ports:',
    `      - "${queryPort}:${queryPort}/udp"`,
    '    environment:',
    '      # SERVER_NAME, SERVER_SLOT_COUNT and SERVER_QUERYPORT override enshrouded_server.json',
    `      SERVER_NAME: "${serverName}"`,
    `      SERVER_QUERYPORT: "${queryPort}"`,
    `      SERVER_SLOT_COUNT: "${maxSlots}"`,
    '      SERVER_SAVE_DIR: "./savegame"',
    '      SERVER_LOG_DIR: "./logs"',
    '      PUID: "4711"',
    '      PGID: "4711"',
    `      TZ: "${timezone}"`,
    '      BACKUP_CRON: "0 4 * * *"',
  ];

  if (config.autoUpdate) {
    lines.push(
      '      UPDATE_CRON: "*/30 * * * *"',
      '      UPDATE_CHECK_PLAYERS: "true"',
    );
  }

  lines.push(
    '    volumes:',
    '      - ./game:/opt/enshrouded',
    '    deploy:',
    '      resources:',
    '        limits:',
    `          memory: "${memoryLimit}"`,
    '',
  );

  return addHashAttribution(lines.join('\n'), toolUrl ?? buildEnshroudedStartToolUrl(lang));
}
