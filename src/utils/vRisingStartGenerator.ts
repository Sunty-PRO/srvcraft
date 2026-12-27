import { addBatchAttribution, addHashAttribution } from './attribution';

export type VRisingStartLang = 'en' | 'ru';

export interface VRisingStartConfig {
  serverName: string;
  saveName: string;
  gamePort: number;
  queryPort: number;
  maxUsers: number;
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
  maxUsers: { min: 1, max: 128 },
} as const;

export function getDefaultVRisingStartConfig(lang: VRisingStartLang = 'en'): VRisingStartConfig {
  return {
    serverName: 'SrvCraft V Rising',
    saveName: 'world1',
    gamePort: 9876,
    queryPort: 9877,
    maxUsers: 40,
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

function sanitizeBatchValue(value: string): string {
  return sanitizeText(value).replace(/%/g, '%%').replace(/"/g, "'");
}

function sanitizeFileName(value: string): string {
  return sanitizeBatchValue(value).replace(/[\\/:*?<>|]/g, '_');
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
  const serverName = sanitizeBatchValue(config.serverName) || 'SrvCraft V Rising';
  const saveName = sanitizeFileName(config.saveName) || 'world1';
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
  const maxUsers = clampInt(
    config.maxUsers,
    VRISING_START_LIMITS.maxUsers.min,
    VRISING_START_LIMITS.maxUsers.max,
    40,
  );

  const lines: string[] = [
    '@echo off',
    'setlocal',
    'title V Rising Dedicated Server',
    `set "SERVER_NAME=${serverName}"`,
    `set "SAVE_NAME=${saveName}"`,
    `set "GAME_PORT=${gamePort}"`,
    `set "QUERY_PORT=${queryPort}"`,
    `set "MAX_USERS=${maxUsers}"`,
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
  ];

  if (config.autoUpdate) {
    lines.push(
      'echo Updating V Rising dedicated server via SteamCMD app 1829350...',
      'steamcmd +force_install_dir "%SERVER_DIR%" +login anonymous +app_update 1829350 validate +quit',
      'if errorlevel 1 echo SteamCMD update failed. Continuing with the existing server files.',
      '',
    );
  }

  if (config.restartOnCrash) {
    lines.push(':loop');
  }

  lines.push(
    'echo Settings priority: CLI flags / Docker env, then %DATA_DIR%\\Settings, then VRisingServer_Data\\StreamingAssets\\Settings.',
    'echo Starting V Rising server "%SERVER_NAME%" - save "%SAVE_NAME%", game port %GAME_PORT%, query port %QUERY_PORT%, max %MAX_USERS% users...',
    'echo Command-line flags override Port, QueryPort and MaxConnectedUsers from ServerHostSettings.json.',
    'VRisingServer.exe -persistentDataPath "%DATA_DIR%" -serverName "%SERVER_NAME%" -saveName "%SAVE_NAME%" -gamePort %GAME_PORT% -queryPort %QUERY_PORT% -maxUsers %MAX_USERS% -logFile "%LOG_DIR%\\VRisingServer.log"',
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
  const saveName = sanitizeFileName(config.saveName) || 'world1';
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
  const maxUsers = clampInt(
    config.maxUsers,
    VRISING_START_LIMITS.maxUsers.min,
    VRISING_START_LIMITS.maxUsers.max,
    40,
  );
  const memoryLimit = sanitizeMemoryLimit(config.memoryLimit);
  const timezone = sanitizeYamlValue(sanitizeTimezone(config.timezone));

  const lines: string[] = [
    'services:',
    '  vrising:',
    '    image: trueosiris/vrising:latest',
    '    container_name: vrising',
    '    restart: unless-stopped',
    '    entrypoint: ["/bin/bash", "-c", "sed -i \'s/\\\\r//g\' /start.sh && exec /bin/bash /start.sh"]',
  ];

  if (config.autoUpdate) {
    lines.push('    pull_policy: always');
  }

  lines.push(
    '    ports:',
    `      - "${gamePort}:${gamePort}/udp"`,
    `      - "${queryPort}:${queryPort}/udp"`,
    '    environment:',
    `      TZ: "${timezone}"`,
    `      SERVERNAME: "${serverName}"`,
    `      WORLDNAME: "${saveName}"`,
    `      GAMEPORT: "${gamePort}"`,
    `      QUERYPORT: "${queryPort}"`,
    `      HOST_SETTINGS_MaxConnectedUsers: "${maxUsers}"`,
    '      WINEDEBUG: "fixme-all"',
    '    volumes:',
    '      - ./server:/mnt/vrising/server',
    '      - ./persistentdata:/mnt/vrising/persistentdata',
    '    deploy:',
    '      resources:',
    '        limits:',
    `          memory: "${memoryLimit}"`,
    '',
  );

  return addHashAttribution(lines.join('\n'), toolUrl ?? buildVRisingStartToolUrl(lang));
}
