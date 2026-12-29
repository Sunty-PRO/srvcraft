export type PalworldAdminAction =
  | 'info'
  | 'players'
  | 'settings'
  | 'metrics'
  | 'gameData'
  | 'announce'
  | 'save'
  | 'shutdown'
  | 'stop'
  | 'kick'
  | 'ban'
  | 'unban';

export interface PalworldConnectionSettings {
  host: string;
  restPort: number;
  rconPort: number;
  adminPassword: string;
}

export interface PalworldActionParams {
  message: string;
  waitTime: number;
  userId: string;
}

export const PALWORLD_ADMIN_ACTIONS: readonly PalworldAdminAction[] = [
  'info',
  'players',
  'settings',
  'metrics',
  'gameData',
  'announce',
  'save',
  'shutdown',
  'stop',
  'kick',
  'ban',
  'unban',
];

export const PALWORLD_DEFAULT_HOST = '127.0.0.1';
export const PALWORLD_DEFAULT_REST_PORT = 8212;
export const PALWORLD_DEFAULT_RCON_PORT = 25575;
export const PALWORLD_DEFAULT_ADMIN_PASSWORD = 'YourAdminPassword';
export const PALWORLD_DEFAULT_USER_ID = 'steam_76561198000000000';
export const PALWORLD_DEFAULT_MESSAGE = 'Server restart in 5 minutes';
export const PALWORLD_DEFAULT_WAIT_TIME = 60;

export const PALWORLD_CONNECTION_DEFAULTS: PalworldConnectionSettings = {
  host: PALWORLD_DEFAULT_HOST,
  restPort: PALWORLD_DEFAULT_REST_PORT,
  rconPort: PALWORLD_DEFAULT_RCON_PORT,
  adminPassword: PALWORLD_DEFAULT_ADMIN_PASSWORD,
};

interface RestRequestSpec {
  method: 'GET' | 'POST';
  path: string;
  body?: Record<string, unknown>;
}

function clampPort(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(65535, Math.max(1, Math.round(value)));
}

function clampWaitTime(value: number): number {
  if (!Number.isFinite(value)) return PALWORLD_DEFAULT_WAIT_TIME;
  return Math.min(86400, Math.max(0, Math.round(value)));
}

function sanitizeLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function sanitizePalworldHost(host: string): string {
  const cleaned = host
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  return cleaned === '' ? PALWORLD_DEFAULT_HOST : cleaned;
}

function sanitizeMessage(value: string): string {
  return sanitizeLine(value);
}

function sanitizeUserId(value: string): string {
  const cleaned = sanitizeLine(value);
  return cleaned === '' ? PALWORLD_DEFAULT_USER_ID : cleaned;
}

function escapeDoubleQuoted(value: string): string {
  return sanitizeLine(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function escapeSingleQuotedShell(value: string): string {
  return sanitizeLine(value).replace(/'/g, `'\\''`);
}

function escapeSingleQuotedPowerShell(value: string): string {
  return sanitizeLine(value).replace(/'/g, "''");
}

export function encodePalworldBasicAuth(password: string): string {
  const bytes = new TextEncoder().encode(`admin:${password}`);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return globalThis.btoa(binary);
}

function getRestSpec(action: PalworldAdminAction, params: PalworldActionParams): RestRequestSpec {
  switch (action) {
    case 'info':
      return { method: 'GET', path: '/v1/api/info' };
    case 'players':
      return { method: 'GET', path: '/v1/api/players' };
    case 'settings':
      return { method: 'GET', path: '/v1/api/settings' };
    case 'metrics':
      return { method: 'GET', path: '/v1/api/metrics' };
    case 'gameData':
      return { method: 'GET', path: '/v1/api/game-data' };
    case 'announce':
      return {
        method: 'POST',
        path: '/v1/api/announce',
        body: { message: sanitizeMessage(params.message) },
      };
    case 'save':
      return { method: 'POST', path: '/v1/api/save' };
    case 'stop':
      return { method: 'POST', path: '/v1/api/stop' };
    case 'shutdown':
      return {
        method: 'POST',
        path: '/v1/api/shutdown',
        body: { waittime: clampWaitTime(params.waitTime), message: sanitizeMessage(params.message) },
      };
    case 'kick':
      return {
        method: 'POST',
        path: '/v1/api/kick',
        body: { userid: sanitizeUserId(params.userId), message: sanitizeMessage(params.message) },
      };
    case 'ban':
      return {
        method: 'POST',
        path: '/v1/api/ban',
        body: { userid: sanitizeUserId(params.userId), message: sanitizeMessage(params.message) },
      };
    case 'unban':
      return {
        method: 'POST',
        path: '/v1/api/unban',
        body: { userid: sanitizeUserId(params.userId) },
      };
  }
}

function buildRestUrl(settings: PalworldConnectionSettings, path: string): string {
  const host = sanitizePalworldHost(settings.host);
  const port = clampPort(settings.restPort, PALWORLD_DEFAULT_REST_PORT);
  return `http://${host}:${port}${path}`;
}

export function palworldActionNeedsParams(action: PalworldAdminAction): boolean {
  return (
    action === 'announce' ||
    action === 'shutdown' ||
    action === 'kick' ||
    action === 'ban' ||
    action === 'unban'
  );
}

export function palworldActionNeedsMessage(action: PalworldAdminAction): boolean {
  return action === 'announce' || action === 'shutdown' || action === 'kick' || action === 'ban';
}

export function palworldActionNeedsUserId(action: PalworldAdminAction): boolean {
  return action === 'kick' || action === 'ban' || action === 'unban';
}

export function generatePalworldCurl(
  settings: PalworldConnectionSettings,
  action: PalworldAdminAction,
  params: PalworldActionParams,
): string {
  const spec = getRestSpec(action, params);
  const url = buildRestUrl(settings, spec.path);
  const auth = encodePalworldBasicAuth(settings.adminPassword);
  const parts = [
    `curl -X ${spec.method} "${url}"`,
    `-H "Authorization: Basic ${auth}"`,
  ];

  if (spec.body !== undefined) {
    const json = JSON.stringify(spec.body);
    parts.push('-H "Content-Type: application/json"');
    parts.push(`-d '${escapeSingleQuotedShell(json)}'`);
  }

  return parts.join(' ');
}

export function generatePalworldPowerShell(
  settings: PalworldConnectionSettings,
  action: PalworldAdminAction,
  params: PalworldActionParams,
): string {
  const spec = getRestSpec(action, params);
  const url = buildRestUrl(settings, spec.path);
  const auth = encodePalworldBasicAuth(settings.adminPassword);
  const headerEntries = [`Authorization = "Basic ${auth}"`];

  if (spec.body !== undefined) {
    headerEntries.push('"Content-Type" = "application/json"');
  }

  const lines = [`$headers = @{ ${headerEntries.join('; ')} }`];

  if (spec.method === 'POST' && spec.body !== undefined) {
    const json = JSON.stringify(spec.body);
    lines.push(
      `Invoke-RestMethod -Method Post -Uri "${url}" -Headers $headers -Body '${escapeSingleQuotedPowerShell(json)}'`,
    );
  } else if (spec.method === 'POST') {
    lines.push(`Invoke-RestMethod -Method Post -Uri "${url}" -Headers $headers`);
  } else {
    lines.push(`Invoke-RestMethod -Method Get -Uri "${url}" -Headers $headers`);
  }

  return lines.join('\n');
}

export function getPalworldRconCommand(
  action: PalworldAdminAction,
  params: PalworldActionParams,
): string | null {
  switch (action) {
    case 'info':
      return 'Info';
    case 'players':
      return 'ShowPlayers';
    case 'save':
      return 'Save';
    case 'announce':
      return `Broadcast ${sanitizeMessage(params.message)}`;
    case 'shutdown':
      return `Shutdown ${clampWaitTime(params.waitTime)} ${sanitizeMessage(params.message)}`;
    case 'kick':
      return `KickPlayer ${sanitizeUserId(params.userId)}`;
    case 'ban':
      return `BanPlayer ${sanitizeUserId(params.userId)}`;
    case 'settings':
    case 'metrics':
    case 'gameData':
    case 'stop':
    case 'unban':
      return null;
  }
}

export function generatePalworldArrcron(
  settings: PalworldConnectionSettings,
  action: PalworldAdminAction,
  params: PalworldActionParams,
): string | null {
  const command = getPalworldRconCommand(action, params);
  if (command === null) return null;

  const host = sanitizePalworldHost(settings.host);
  const port = clampPort(settings.rconPort, PALWORLD_DEFAULT_RCON_PORT);
  const password = escapeDoubleQuoted(settings.adminPassword);
  const escapedCommand = escapeDoubleQuoted(command);

  return `ARRCON -H ${host} -P ${port} -p "${password}" "${escapedCommand}"`;
}
