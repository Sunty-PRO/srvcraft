import { addHashAttribution } from './attribution';

export type ValheimDockerLang = 'en' | 'ru';

export interface ValheimDockerConfig {
  serverName: string;
  worldName: string;
  serverPass: string;
  port?: number;
  serverPublic: boolean;
  crossplay: boolean;
  serverArgs: string;
  bepinex: boolean;
  valheimPlus: boolean;
  backups: boolean;
  backupsCron: string;
  backupsMaxAge: number;
  updateCron: string;
  restartCron: string;
  tz: string;
  webhookUrl: string;
  adminIds: string;
  permittedIds: string;
}

export type ValheimDockerPresetId = 'vanilla' | 'bepinex' | 'crossplay';

export interface ValheimDockerPreset {
  id: ValheimDockerPresetId;
  values: Partial<ValheimDockerConfig>;
}

export const VALHEIM_DOCKER_LIMITS = {
  backupsMaxAge: { min: 1, max: 365 },
} as const;

export function getValheimDockerDefaults(lang: ValheimDockerLang): ValheimDockerConfig {
  return {
    serverName: 'SrvCraft Valheim',
    worldName: 'Midgard',
    serverPass: 'viking123',
    port: 2456,
    serverPublic: true,
    crossplay: false,
    serverArgs: '',
    bepinex: false,
    valheimPlus: false,
    backups: true,
    backupsCron: '0 */6 * * *',
    backupsMaxAge: 3,
    updateCron: '*/15 * * * *',
    restartCron: '',
    tz: lang === 'ru' ? 'Europe/Moscow' : 'UTC',
    webhookUrl: '',
    adminIds: '',
    permittedIds: '',
  };
}

export const VALHEIM_DOCKER_PRESETS: readonly ValheimDockerPreset[] = [
  {
    id: 'vanilla',
    values: {
      serverPublic: true,
      crossplay: false,
      serverArgs: '',
      bepinex: false,
      valheimPlus: false,
      backups: true,
      backupsCron: '0 */6 * * *',
      backupsMaxAge: 3,
      updateCron: '*/15 * * * *',
      restartCron: '',
    },
  },
  {
    id: 'bepinex',
    values: {
      serverPublic: false,
      crossplay: false,
      serverArgs: '',
      bepinex: true,
      valheimPlus: false,
      backups: true,
      backupsCron: '0 */6 * * *',
      backupsMaxAge: 7,
      updateCron: '*/30 * * * *',
      restartCron: '',
    },
  },
  {
    id: 'crossplay',
    values: {
      serverPublic: true,
      crossplay: true,
      serverArgs: '-modifier portals casual -modifier resources more',
      bepinex: false,
      valheimPlus: false,
      backups: true,
      backupsCron: '0 */6 * * *',
      backupsMaxAge: 7,
      updateCron: '*/15 * * * *',
      restartCron: '0 5 * * *',
    },
  },
];

export function isValheimDockerPresetActive(
  config: ValheimDockerConfig,
  preset: ValheimDockerPreset,
): boolean {
  return Object.entries(preset.values).every(([key, value]) => {
    return config[key as keyof ValheimDockerConfig] === value;
  });
}

export function findActiveValheimDockerPreset(
  config: ValheimDockerConfig,
): ValheimDockerPresetId | null {
  const active = VALHEIM_DOCKER_PRESETS.find((preset) =>
    isValheimDockerPresetActive(config, preset),
  );
  return active ? active.id : null;
}

export interface ValheimDockerValidation {
  passwordTooShort: boolean;
  passwordInServerName: boolean;
}

export function validateValheimDockerConfig(
  config: ValheimDockerConfig,
): ValheimDockerValidation {
  const serverName = config.serverName.trim();
  const serverPass = config.serverPass;
  const passwordTooShort = serverPass.length < 5;
  const passwordInServerName =
    serverPass.length > 0 &&
    serverName.length > 0 &&
    serverName.toLowerCase().includes(serverPass.toLowerCase());

  return { passwordTooShort, passwordInServerName };
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function quoteYaml(value: string): string {
  return JSON.stringify(value);
}

function normalizeValheimServerArgs(raw: string): {
  serverArgs: string;
  hasCrossplayFlag: boolean;
} {
  const tokens = raw.trim().split(/\s+/).filter(Boolean);
  const filtered = tokens.filter((token) => token !== '-crossplay');
  return {
    serverArgs: filtered.join(' '),
    hasCrossplayFlag: filtered.length !== tokens.length,
  };
}

export function generateValheimDockerCompose(
  config: ValheimDockerConfig,
  toolUrl?: string,
): string {
  const port = clampInt(config.port ?? 2456, 1, 65535, 2456);
  const backupsMaxAge = clampInt(
    config.backupsMaxAge,
    VALHEIM_DOCKER_LIMITS.backupsMaxAge.min,
    VALHEIM_DOCKER_LIMITS.backupsMaxAge.max,
    3,
  );

  const adminIds = normalizeValheimIdList(config.adminIds);
  const permittedIds = normalizeValheimIdList(config.permittedIds);
  const normalizedServerArgs = normalizeValheimServerArgs(config.serverArgs);
  const crossplay = config.crossplay || normalizedServerArgs.hasCrossplayFlag;

  const environment: Array<[string, string]> = [
    ['SERVER_NAME', config.serverName],
    ['WORLD_NAME', config.worldName],
    ['SERVER_PASS', config.serverPass],
    ['SERVER_PORT', String(port)],
    ['SERVER_PUBLIC', config.serverPublic ? 'true' : 'false'],
    ['CROSSPLAY', crossplay ? 'true' : 'false'],
    ['SERVER_ARGS', normalizedServerArgs.serverArgs],
    ['BEPINEX', config.bepinex ? 'true' : 'false'],
    ['VALHEIM_PLUS', config.valheimPlus ? 'true' : 'false'],
    ['BACKUPS', config.backups ? 'true' : 'false'],
  ];

  if (adminIds.length > 0) {
    environment.push(['ADMINLIST_IDS', adminIds.join(' ')]);
  }

  if (permittedIds.length > 0) {
    environment.push(['PERMITTEDLIST_IDS', permittedIds.join(' ')]);
  }

  if (config.backups) {
    environment.push(['BACKUPS_CRON', config.backupsCron.trim() || '0 */6 * * *']);
    environment.push(['BACKUPS_MAX_AGE', String(backupsMaxAge)]);
  }

  if (config.updateCron.trim() !== '') {
    environment.push(['UPDATE_CRON', config.updateCron.trim()]);
  }

  if (config.restartCron.trim() !== '') {
    environment.push(['RESTART_CRON', config.restartCron.trim()]);
  }

  if (config.tz.trim() !== '') {
    environment.push(['TZ', config.tz.trim()]);
  }

  if (config.webhookUrl.trim() !== '') {
    environment.push(['ON_VALHEIM_STARTED_HOOK', config.webhookUrl.trim()]);
  }

  const lines: string[] = [
    'services:',
    '  valheim:',
    '    image: ghcr.io/community-valheim-tools/valheim-server:latest',
    '    container_name: valheim',
    '    ports:',
    `      - "${port}-${port + 1}:${port}-${port + 1}/udp"`,
    '    environment:',
    ...environment.map(([key, value]) => `      ${key}: ${quoteYaml(value)}`),
    '    volumes:',
    '      - ./config:/config',
    '      - ./data:/opt/valheim',
    '    restart: unless-stopped',
    '    stop_grace_period: 2m',
  ];

  return addHashAttribution(`${lines.join('\n')}\n`, toolUrl);
}

export function normalizeValheimIdList(input: string): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];

  for (const rawLine of input.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || seen.has(line)) continue;
    seen.add(line);
    ids.push(line);
  }

  return ids;
}

export function generateValheimListFile(
  input: string,
  emptyComment: string,
  toolUrl?: string,
): string {
  const ids = normalizeValheimIdList(input);
  const body = ids.length === 0 ? `${emptyComment}\n` : `${ids.join('\n')}\n`;
  return addHashAttribution(body, toolUrl);
}
