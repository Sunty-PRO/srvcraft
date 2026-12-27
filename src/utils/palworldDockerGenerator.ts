import { addBatchAttribution, addHashAttribution } from './attribution';

export type PalworldDockerLang = 'en' | 'ru';

export interface PalworldDockerConfig {
  players: number;
  serverName: string;
  serverDescription: string;
  serverPassword: string;
  adminPassword: string;
  community: boolean;
  multithreading: boolean;
  port: number;
  queryPort: number;
  rconEnabled: boolean;
  rconPort: number;
  restApiEnabled: boolean;
  restApiPort: number;
  backupEnabled: boolean;
  backupCronExpression: string;
  oldBackupDays: number;
  autoUpdateEnabled: boolean;
  autoRebootEnabled: boolean;
  autoRebootCronExpression: string;
  autoRebootWarnMinutes: number;
  tz: string;
  webhookEnabled: boolean;
  webhookUrl: string;
}

export type PalworldDockerPresetId = 'small' | 'community' | 'hardcore';

export interface PalworldDockerPreset {
  id: PalworldDockerPresetId;
  values: Partial<PalworldDockerConfig>;
}

export const PALWORLD_DOCKER_LIMITS = {
  players: { min: 4, max: 32 },
  port: { min: 1024, max: 65535 },
  oldBackupDays: { min: 1, max: 365 },
  autoRebootWarnMinutes: { min: 1, max: 60 },
} as const;

export function getPalworldDockerDefaults(lang: PalworldDockerLang): PalworldDockerConfig {
  return {
    players: 16,
    serverName: 'SrvCraft Palworld',
    serverDescription: 'Community Palworld server',
    serverPassword: 'palsword',
    adminPassword: 'ChangeMeAdmin123',
    community: false,
    multithreading: false,
    port: 8211,
    queryPort: 27015,
    rconEnabled: false,
    rconPort: 25575,
    restApiEnabled: false,
    restApiPort: 8212,
    backupEnabled: true,
    backupCronExpression: '0 */4 * * *',
    oldBackupDays: 7,
    autoUpdateEnabled: true,
    autoRebootEnabled: true,
    autoRebootCronExpression: '0 4 * * *',
    autoRebootWarnMinutes: 5,
    tz: lang === 'ru' ? 'Europe/Moscow' : 'UTC',
    webhookEnabled: false,
    webhookUrl: '',
  };
}

export const PALWORLD_DOCKER_PRESETS: readonly PalworldDockerPreset[] = [
  {
    id: 'small',
    values: {
      players: 8,
      community: false,
      multithreading: false,
      rconEnabled: false,
      restApiEnabled: false,
      backupEnabled: true,
      backupCronExpression: '0 */4 * * *',
      oldBackupDays: 7,
      autoUpdateEnabled: true,
      autoRebootEnabled: false,
      autoRebootCronExpression: '0 4 * * *',
      autoRebootWarnMinutes: 5,
      webhookEnabled: false,
    },
  },
  {
    id: 'community',
    values: {
      players: 24,
      community: true,
      multithreading: false,
      rconEnabled: false,
      restApiEnabled: true,
      backupEnabled: true,
      backupCronExpression: '0 */4 * * *',
      oldBackupDays: 7,
      autoUpdateEnabled: true,
      autoRebootEnabled: true,
      autoRebootCronExpression: '0 4 * * *',
      autoRebootWarnMinutes: 5,
      webhookEnabled: false,
    },
  },
  {
    id: 'hardcore',
    values: {
      players: 16,
      community: true,
      multithreading: false,
      rconEnabled: false,
      restApiEnabled: true,
      backupEnabled: true,
      backupCronExpression: '0 */2 * * *',
      oldBackupDays: 3,
      autoUpdateEnabled: true,
      autoRebootEnabled: true,
      autoRebootCronExpression: '0 */6 * * *',
      autoRebootWarnMinutes: 10,
      webhookEnabled: false,
    },
  },
];

export function isPalworldDockerPresetActive(
  config: PalworldDockerConfig,
  preset: PalworldDockerPreset,
): boolean {
  return Object.entries(preset.values).every(([key, value]) => {
    return config[key as keyof PalworldDockerConfig] === value;
  });
}

export function findActivePalworldDockerPreset(
  config: PalworldDockerConfig,
): PalworldDockerPresetId | null {
  const active = PALWORLD_DOCKER_PRESETS.find((preset) =>
    isPalworldDockerPresetActive(config, preset),
  );
  return active ? active.id : null;
}

export function getRecommendedPalworldRamGb(players: number): 16 | 24 | 32 {
  const safePlayers = Number.isFinite(players) ? players : 16;
  if (safePlayers <= 8) return 16;
  if (safePlayers <= 16) return 24;
  return 32;
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function quoteYaml(value: string): string {
  return JSON.stringify(value);
}

export function generatePalworldDockerCompose(
  config: PalworldDockerConfig,
  toolUrl?: string,
): string {
  const players = clampInt(
    config.players,
    PALWORLD_DOCKER_LIMITS.players.min,
    PALWORLD_DOCKER_LIMITS.players.max,
    16,
  );
  const port = clampInt(
    config.port,
    PALWORLD_DOCKER_LIMITS.port.min,
    PALWORLD_DOCKER_LIMITS.port.max,
    8211,
  );
  const queryPort = clampInt(config.queryPort, 1024, 65535, 27015);
  const rconPort = clampInt(config.rconPort, 1024, 65535, 25575);
  const restApiPort = clampInt(config.restApiPort, 1024, 65535, 8212);
  const oldBackupDays = clampInt(
    config.oldBackupDays,
    PALWORLD_DOCKER_LIMITS.oldBackupDays.min,
    PALWORLD_DOCKER_LIMITS.oldBackupDays.max,
    7,
  );
  const autoRebootWarnMinutes = clampInt(
    config.autoRebootWarnMinutes,
    PALWORLD_DOCKER_LIMITS.autoRebootWarnMinutes.min,
    PALWORLD_DOCKER_LIMITS.autoRebootWarnMinutes.max,
    5,
  );

  const ports: string[] = [
    `      - "${port}:${port}/udp"`,
    `      - "${queryPort}:${queryPort}/udp"`,
  ];

  if (config.rconEnabled) {
    ports.push(`      - "127.0.0.1:${rconPort}:${rconPort}/tcp"`);
  }

  if (config.restApiEnabled) {
    ports.push(`      - "127.0.0.1:${restApiPort}:${restApiPort}/tcp"`);
  }

  const environment: Array<[string, string]> = [
    ['PUID', '1000'],
    ['PGID', '1000'],
    ['PLAYERS', String(players)],
    ['PORT', String(port)],
    ['QUERY_PORT', String(queryPort)],
    ['SERVER_NAME', config.serverName],
    ['SERVER_DESCRIPTION', config.serverDescription],
    ['SERVER_PASSWORD', config.serverPassword],
    ['ADMIN_PASSWORD', config.adminPassword],
    ['COMMUNITY', config.community ? 'true' : 'false'],
    ['MULTITHREADING', config.multithreading ? 'true' : 'false'],
    ['RCON_ENABLED', config.rconEnabled ? 'true' : 'false'],
    ['RCON_PORT', String(rconPort)],
    ['REST_API_ENABLED', config.restApiEnabled ? 'true' : 'false'],
    ['REST_API_PORT', String(restApiPort)],
    ['BACKUP_ENABLED', config.backupEnabled ? 'true' : 'false'],
  ];

  if (config.backupEnabled) {
    environment.push([
      'BACKUP_CRON_EXPRESSION',
      config.backupCronExpression.trim() || '0 */4 * * *',
    ]);
    environment.push(['OLD_BACKUP_DAYS', String(oldBackupDays)]);
    environment.push(['DELETE_OLD_BACKUPS', 'true']);
  }

  environment.push(['AUTO_UPDATE_ENABLED', config.autoUpdateEnabled ? 'true' : 'false']);
  environment.push(['AUTO_REBOOT_ENABLED', config.autoRebootEnabled ? 'true' : 'false']);

  if (config.autoRebootEnabled) {
    environment.push([
      'AUTO_REBOOT_CRON_EXPRESSION',
      config.autoRebootCronExpression.trim() || '0 4 * * *',
    ]);
    environment.push(['AUTO_REBOOT_WARN_MINUTES', String(autoRebootWarnMinutes)]);
  }

  if (config.tz.trim() !== '') {
    environment.push(['TZ', config.tz.trim()]);
  }

  if (config.webhookEnabled && config.webhookUrl.trim() !== '') {
    environment.push(['DISCORD_WEBHOOK_URL', config.webhookUrl.trim()]);
  }

  const lines: string[] = [
    'services:',
    '  palworld:',
    '    image: thijsvanloef/palworld-server-docker:latest',
    '    container_name: palworld-server',
    '    restart: unless-stopped',
    '    stop_grace_period: 30s',
    '    ports:',
    ...ports,
    '    environment:',
    ...environment.map(([key, value]) => `      ${key}: ${quoteYaml(value)}`),
    '    volumes:',
    '      - ./palworld:/palworld/',
  ];

  return addHashAttribution(`${lines.join('\n')}\n`, toolUrl);
}

export function generatePalworldWindowsScript(
  config: PalworldDockerConfig,
  toolUrl?: string,
): string {
  const players = clampInt(
    config.players,
    PALWORLD_DOCKER_LIMITS.players.min,
    PALWORLD_DOCKER_LIMITS.players.max,
    16,
  );
  const port = clampInt(
    config.port,
    PALWORLD_DOCKER_LIMITS.port.min,
    PALWORLD_DOCKER_LIMITS.port.max,
    8211,
  );
  const queryPort = clampInt(config.queryPort, 1024, 65535, 27015);

  const lines: string[] = [
    '@echo off',
    'setlocal',
    'title Palworld Dedicated Server',
    'set "STEAMCMD=steamcmd.exe"',
    'set "INSTALL_DIR=%~dp0PalServer"',
    `set "PORT=${port}"`,
    `set "QUERY_PORT=${queryPort}"`,
    `set "PLAYERS=${players}"`,
    '',
  ];

  if (config.autoUpdateEnabled) {
    lines.push(
      'echo Updating Palworld dedicated server via SteamCMD App ID 2394010...',
      '"%STEAMCMD%" +force_install_dir "%INSTALL_DIR%" +login anonymous +app_update 2394010 validate +quit',
      'if errorlevel 1 echo SteamCMD update failed. Continuing with the existing server files.',
      '',
    );
  }

  const serverArgs = [
    `-port=${port}`,
    `-queryport=${queryPort}`,
    `-players=${players}`,
  ];

  if (config.community) {
    serverArgs.push('-publiclobby');
  }

  if (config.multithreading) {
    serverArgs.push('-useperfthreads', '-NoAsyncLoadingThread');
  }

  lines.push(
    ':restart',
    `"%INSTALL_DIR%\\PalServer.exe" ${serverArgs.join(' ')}`,
    'echo Palworld server exited with code %ERRORLEVEL%. Restarting in 5 seconds...',
    'timeout /t 5 /nobreak >nul',
    'goto restart',
    'endlocal',
    '',
  );

  return addBatchAttribution(lines.join('\n'), toolUrl);
}

export function generatePalworldAdminPassword(length = 20): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_';
  const safeLength = Math.max(12, Math.min(64, Math.round(length)));

  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const values = new Uint32Array(safeLength);
    globalThis.crypto.getRandomValues(values);
    let password = '';
    for (let index = 0; index < safeLength; index += 1) {
      password += alphabet[values[index] % alphabet.length];
    }
    return password;
  }

  let password = '';
  for (let index = 0; index < safeLength; index += 1) {
    password += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return password;
}
