import { addBatchAttribution, addHashAttribution } from './attribution';

export type VRisingStartLang = 'en' | 'ru';

export interface VRisingStartConfig {
  serverName: string;
  gamePort: number;
  queryPort: number;
  autoUpdate: boolean;
  restartOnCrash: boolean;
  memoryLimit: string;
  timezone: string;
}

export interface VRisingStartValidation {
  valid: boolean;
  portConflict: boolean;
}

export const VRISING_START_LIMITS = {
  port: { min: 1, max: 65535 },
} as const;

export function getDefaultVRisingStartConfig(lang: VRisingStartLang = 'en'): VRisingStartConfig {
  return {
    serverName: 'SrvCraft V Rising',
    gamePort: 9876,
    queryPort: 9877,
    autoUpdate: true,
    restartOnCrash: true,
    memoryLimit: '8g',
    timezone: lang === 'ru' ? 'Europe/Moscow' : 'UTC',
  };
}

export function buildVRisingStartToolUrl(lang: VRisingStartLang = 'en'): string {
  return `https://srvcraft.pro/${lang}/v-rising/start-script-generator/`;
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function validateVRisingStartConfig(config: VRisingStartConfig): VRisingStartValidation {
  const gamePort = clampInt(
    config.gamePort,
    VRISING_START_LIMITS.port.min,
    VRISING_START_LIMITS.port.max,
    9876,
  );
  const queryPort = clampInt(
    config.queryPort,
    VRISING_START_LIMITS.port.min,
    VRISING_START_LIMITS.port.max,
    9877,
  );
  const portConflict = gamePort === queryPort;
  return { valid: !portConflict, portConflict };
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

export function generateVRisingWindowsScript(
  config: VRisingStartConfig,
  lang: VRisingStartLang = 'en',
  toolUrl?: string,
): string {
  const lines: string[] = [
    '@echo off',
    'setlocal',
    'title V Rising Dedicated Server',
    'set "SERVER_DIR=%~dp0"',
    'set "DATA_DIR=%SERVER_DIR%save-data"',
    'set "LOG_DIR=%SERVER_DIR%logs"',
    'cd /d "%SERVER_DIR%"',
    '',
    'if not exist "%SERVER_DIR%VRisingServer.exe" (',
    '  echo VRisingServer.exe was not found in "%SERVER_DIR%".',
    '  echo Install the dedicated server with SteamCMD app 1829350 first.',
    '  pause',
    '  exit /b 1',
    ')',
    'if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"',
    'if not exist "%DATA_DIR%\\Settings" mkdir "%DATA_DIR%\\Settings"',
    'if not exist "%DATA_DIR%\\Saves" mkdir "%DATA_DIR%\\Saves"',
    'if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"',
    '',
    'rem ServerHostSettings.json and ServerGameSettings.json in save-data\\Settings are authoritative.',
    'rem Do not add CLI port or player-cap overrides unless you intend them to take priority over JSON.',
    '',
  ];

  if (config.autoUpdate) {
    lines.push(
      'echo Updating V Rising dedicated server via SteamCMD app 1829350...',
      'rem validate can reset the default templates in VRisingServer_Data; keep your files in save-data\\Settings.',
      'steamcmd +force_install_dir "%SERVER_DIR%" +login anonymous +app_update 1829350 validate +quit',
      'if errorlevel 1 echo SteamCMD update failed. Continuing with the existing server files.',
      '',
    );
  }

  if (config.restartOnCrash) {
    lines.push(':loop');
  }

  lines.push(
    'set SteamAppId=1604030',
    'echo Starting V Rising dedicated server from "%SERVER_DIR%"...',
    'echo Server name, ports, player cap and gameplay are read from save-data\\Settings JSON files.',
    'if not exist "%DATA_DIR%\\Settings\\ServerHostSettings.json" echo WARNING: save-data\\Settings\\ServerHostSettings.json is missing; copy both JSON files there first.',
    'if not exist "%DATA_DIR%\\Settings\\ServerGameSettings.json" echo WARNING: save-data\\Settings\\ServerGameSettings.json is missing; copy both JSON files there first.',
    '"%SERVER_DIR%VRisingServer.exe" -persistentDataPath "%DATA_DIR%" -logFile "%LOG_DIR%\\VRisingServer.log"',
    'if errorlevel 1 echo V Rising server exited with code %errorlevel%.',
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

  return addBatchAttribution(lines.join('\n'), toolUrl ?? buildVRisingStartToolUrl(lang));
}

export function generateVRisingDockerCompose(
  config: VRisingStartConfig,
  lang: VRisingStartLang = 'en',
  toolUrl?: string,
): string {
  const serverName = sanitizeYamlValue(config.serverName) || 'SrvCraft V Rising';
  const gamePort = clampInt(
    config.gamePort,
    VRISING_START_LIMITS.port.min,
    VRISING_START_LIMITS.port.max,
    9876,
  );
  const queryPort = clampInt(
    config.queryPort,
    VRISING_START_LIMITS.port.min,
    VRISING_START_LIMITS.port.max,
    9877,
  );
  const memoryLimit = sanitizeMemoryLimit(config.memoryLimit);
  const timezone = sanitizeYamlValue(sanitizeTimezone(config.timezone));

  const lines: string[] = [
    'services:',
    '  vrising:',
    '    image: trueosiris/vrising:latest',
    '    container_name: vrising',
    '    restart: unless-stopped',
    '    stop_grace_period: 120s',
    '    entrypoint: ["/bin/bash", "-c", "sed -i \'s/\\\\r//g\' /start.sh && exec /bin/bash /start.sh"]',
    '    # The image runs SteamCMD update on every container start; the image pull policy stays at its default.',
    '    ports:',
    `      - "${gamePort}:${gamePort}/udp"`,
    `      - "${queryPort}:${queryPort}/udp"`,
    '    environment:',
    '      # SERVERNAME is required by the image and overrides Name in ServerHostSettings.json.',
    '      # All other settings come from ./persistentdata/Settings JSON files.',
    '      # Avoid optional port, world-name or per-setting env overrides: they take priority over JSON.',
    `      TZ: "${timezone}"`,
    `      SERVERNAME: "${serverName}"`,
    '      WINEDEBUG: "fixme-all"',
    '    volumes:',
    '      - ./server:/mnt/vrising/server',
    '      - ./persistentdata:/mnt/vrising/persistentdata',
    '    deploy:',
    '      resources:',
    '        limits:',
    `          memory: "${memoryLimit}"`,
    '',
  ];

  return addHashAttribution(lines.join('\n'), toolUrl ?? buildVRisingStartToolUrl(lang));
}
