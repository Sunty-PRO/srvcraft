import { addBatchAttribution, addHashAttribution } from './attribution';

export type SevenDaysStartLang = 'en' | 'ru';

export interface SevenDaysStartConfig {
  serverName: string;
  configPath: string;
  gamePort: number;
  queryPortStart: number;
  telnetPort: number;
  autoUpdate: boolean;
  restartOnCrash: boolean;
  memoryLimit: string;
  timezone: string;
}

export const SEVEN_DAYS_START_LIMITS = {
  port: { min: 1, max: 65535 },
} as const;

export function getDefaultSevenDaysStartConfig(
  lang: SevenDaysStartLang = 'en',
): SevenDaysStartConfig {
  return {
    serverName: 'SrvCraft 7 Days to Die',
    configPath: 'serverconfig.xml',
    gamePort: 26900,
    queryPortStart: 26901,
    telnetPort: 8081,
    autoUpdate: true,
    restartOnCrash: true,
    memoryLimit: '16g',
    timezone: lang === 'ru' ? 'Europe/Moscow' : 'UTC',
  };
}

export function buildSevenDaysStartToolUrl(lang: SevenDaysStartLang = 'en'): string {
  return `https://srvcraft.pro/${lang}/7-days-to-die/start-script-generator/`;
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampPort(value: number, fallback: number): number {
  return clampInt(value, SEVEN_DAYS_START_LIMITS.port.min, SEVEN_DAYS_START_LIMITS.port.max, fallback);
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function sanitizeBatchValue(value: string): string {
  return sanitizeText(value).replace(/%/g, '%%').replace(/"/g, "'");
}

function sanitizeYamlValue(value: string): string {
  return sanitizeText(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function sanitizeMemoryLimit(value: string): string {
  const trimmed = sanitizeText(value).toLowerCase();
  if (!trimmed) return '16g';
  return /^\d+(?:\.\d+)?(?:[kmg])?$/.test(trimmed) ? trimmed : '16g';
}

function sanitizeTimezone(value: string): string {
  return sanitizeText(value) || 'UTC';
}

function sanitizeConfigPath(value: string): string {
  const trimmed = sanitizeText(value).replace(/["'<>|]/g, '').trim();
  return trimmed || 'serverconfig.xml';
}

export function generateSevenDaysWindowsScript(
  config: SevenDaysStartConfig,
  lang: SevenDaysStartLang = 'en',
  toolUrl?: string,
): string {
  const serverName = sanitizeBatchValue(config.serverName) || 'SrvCraft 7 Days to Die';
  const configPath = sanitizeBatchValue(sanitizeConfigPath(config.configPath));
  const gamePort = clampPort(config.gamePort, 26900);
  const queryPortStart = clampPort(config.queryPortStart, 26901);
  const queryPortEnd = queryPortStart + 2;
  const telnetPort = clampPort(config.telnetPort, 8081);

  const lines: string[] = [
    '@echo off',
    'setlocal',
    'title 7 Days to Die Dedicated Server',
    'rem ServerName, ServerPort and TelnetPort are configured in serverconfig.xml.',
    'rem SteamCMD validate can overwrite serverconfig.xml with the stock file.',
    'rem Back up your edited config or copy it to a custom name and pass it via -configfile.',
    'rem SERVER_NAME, GAME_PORT, QUERY_PORT_* and TELNET_PORT below are informational only:',
    'rem they are used for console messages and are not read by 7DaysToDieServer.exe.',
    `set "SERVER_NAME=${serverName}"`,
    `set "CONFIG_FILE=${configPath}"`,
    `set "GAME_PORT=${gamePort}"`,
    `set "QUERY_PORT_START=${queryPortStart}"`,
    `set "QUERY_PORT_END=${queryPortEnd}"`,
    `set "TELNET_PORT=${telnetPort}"`,
    'set "SERVER_DIR=%~dp0"',
    'cd /d "%SERVER_DIR%"',
    '',
    'if not exist "%SERVER_DIR%7DaysToDieServer.exe" (',
    '  echo 7DaysToDieServer.exe was not found in "%SERVER_DIR%".',
    '  echo Install the dedicated server with SteamCMD app 294420 first.',
    '  pause',
    '  exit /b 1',
    ')',
    'if not exist "%SERVER_DIR%logs" mkdir "%SERVER_DIR%logs"',
    '',
  ];

  if (config.autoUpdate) {
    lines.push(
      'echo Updating 7 Days to Die dedicated server via SteamCMD app 294420...',
      'steamcmd +force_install_dir "%SERVER_DIR%" +login anonymous +app_update 294420 validate +quit',
      'if errorlevel 1 echo SteamCMD update failed. Continuing with the existing server files.',
      '',
    );
  }

  if (config.restartOnCrash) {
    lines.push(':loop');
  }

  lines.push(
    'echo Starting 7 Days to Die server "%SERVER_NAME%" with config "%CONFIG_FILE%"...',
    'echo ServerName, ServerPort and TelnetPort come from %CONFIG_FILE%, not from these variables.',
    'echo Open TCP/UDP %GAME_PORT% and UDP %QUERY_PORT_START%-%QUERY_PORT_END% in your firewall.',
    'echo Keep Telnet (TCP %TELNET_PORT%) local or behind an SSH tunnel; do not expose it publicly.',
    '7DaysToDieServer.exe -logfile "%SERVER_DIR%logs\\output_log.txt" -quit -batchmode -nographics -configfile="%CONFIG_FILE%" -dedicated',
    'if errorlevel 1 echo 7 Days to Die server exited with code %errorlevel%.',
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

  return addBatchAttribution(lines.join('\n'), toolUrl ?? buildSevenDaysStartToolUrl(lang));
}

export function generateSevenDaysDockerCompose(
  config: SevenDaysStartConfig,
  lang: SevenDaysStartLang = 'en',
  toolUrl?: string,
): string {
  const gamePort = clampPort(config.gamePort, 26900);
  const queryPortStart = clampPort(config.queryPortStart, 26901);
  const queryPortEnd = queryPortStart + 2;
  const memoryLimit = sanitizeMemoryLimit(config.memoryLimit);
  const timezone = sanitizeYamlValue(sanitizeTimezone(config.timezone));

  const lines: string[] = [
    'services:',
    '  sdtd:',
    '    image: vinanrra/7dtd-server:latest',
    '    container_name: sdtd',
    '    restart: unless-stopped',
    '    stop_grace_period: 120s',
    '    # The image README/EXPOSE lists query UDP 26901-26902, but 7 Days to Die uses three',
    '    # consecutive query ports derived from ServerPort (26901-26903 by default); publish all three.',
    '    # Telnet (TCP 8081) is not published by default; use an SSH tunnel or publish it only to trusted IPs.',
  ];

  if (config.autoUpdate) {
    lines.push('    pull_policy: always');
  }

  lines.push(
    '    # ServerName, ServerPort and TelnetPort are configured in ./serverfiles/sdtdserver.xml',
    '    # (mounted as /home/sdtdserver/serverfiles/sdtdserver.xml in the container).',
    '    ports:',
    `      - "${gamePort}:${gamePort}/tcp"`,
    `      - "${gamePort}:${gamePort}/udp"`,
    `      - "${queryPortStart}-${queryPortEnd}:${queryPortStart}-${queryPortEnd}/udp"`,
    '    environment:',
  );

  if (config.autoUpdate) {
    lines.push(
      '      # START_MODE "3" updates the server and starts the container.',
      '      # It is an update mode: after one update run, set START_MODE back to "1".',
      '      START_MODE: "3"',
    );
  } else {
    lines.push('      START_MODE: "1"');
  }

  lines.push(
    '      VERSION: "stable"',
    '      PUID: "1000"',
    '      PGID: "1000"',
    `      TimeZone: "${timezone}"`,
    '      MONITOR: "YES"',
    '    volumes:',
    '      - ./7DaysToDie:/home/sdtdserver/.local/share/7DaysToDie/',
    '      - ./serverfiles:/home/sdtdserver/serverfiles/',
    '      - ./logs:/home/sdtdserver/log/',
    '    deploy:',
    '      resources:',
    '        limits:',
    `          memory: "${memoryLimit}"`,
    '',
  );

  return addHashAttribution(lines.join('\n'), toolUrl ?? buildSevenDaysStartToolUrl(lang));
}
