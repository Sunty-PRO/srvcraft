import {
  addBatchAttribution,
  addHashAttribution,
  addShellAttribution,
} from './attribution';

export type StartMode = 'jvm' | 'docker';
export type StartOs = 'linux' | 'windows';
export type DockerServerType = 'VANILLA' | 'PAPER' | 'FABRIC' | 'FORGE';
export type PaperBranch = 'modern' | 'legacy';

export interface StartConfig {
  mode: StartMode;
  ramGb: number;
  useAikar: boolean;
  os: StartOs;
  jarFile: string;
  noGui: boolean;
  serverType: DockerServerType;
  mcVersion: string;
  paperBranch: PaperBranch;
  port: number;
}

export const MIN_RAM_GB = 2;
export const MAX_RAM_GB = 32;
export const PAPER_BRANCHES: readonly PaperBranch[] = ['modern', 'legacy'];
export const PAPER_BRANCH_JAVA: Record<PaperBranch, number> = {
  modern: 25,
  legacy: 21,
};

export const START_CONFIG_DEFAULTS: StartConfig = {
  mode: 'jvm',
  ramGb: 6,
  useAikar: true,
  os: 'linux',
  jarFile: 'server.jar',
  noGui: true,
  serverType: 'PAPER',
  mcVersion: 'LATEST',
  paperBranch: 'modern',
  port: 25565,
};

const SERVER_TYPES: readonly DockerServerType[] = ['VANILLA', 'PAPER', 'FABRIC', 'FORGE'];

function clampRam(ramGb: number): number {
  if (!Number.isFinite(ramGb)) return START_CONFIG_DEFAULTS.ramGb;
  return Math.min(MAX_RAM_GB, Math.max(MIN_RAM_GB, Math.round(ramGb)));
}

function clampPort(port: number): number {
  if (!Number.isFinite(port)) return START_CONFIG_DEFAULTS.port;
  return Math.min(65535, Math.max(1, Math.round(port)));
}

function parseBoolean(raw: string | null): boolean | null {
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  return null;
}

export function normalizeStartConfig(input: StartConfig): StartConfig {
  return {
    mode: input.mode === 'docker' ? 'docker' : 'jvm',
    ramGb: clampRam(input.ramGb),
    useAikar: Boolean(input.useAikar),
    os: input.os === 'windows' ? 'windows' : 'linux',
    jarFile: input.jarFile.trim() || START_CONFIG_DEFAULTS.jarFile,
    noGui: Boolean(input.noGui),
    serverType: SERVER_TYPES.includes(input.serverType)
      ? input.serverType
      : START_CONFIG_DEFAULTS.serverType,
    mcVersion: input.mcVersion.trim() || START_CONFIG_DEFAULTS.mcVersion,
    paperBranch: PAPER_BRANCHES.includes(input.paperBranch)
      ? input.paperBranch
      : START_CONFIG_DEFAULTS.paperBranch,
    port: clampPort(input.port),
  };
}

function getAikarFlags(branch: PaperBranch): string[] {
  const flags = [
    '-XX:+AlwaysPreTouch',
    '-XX:+DisableExplicitGC',
    '-XX:+PerfDisableSharedMem',
    '-XX:+UnlockExperimentalVMOptions',
    '-XX:+UseG1GC',
    '-XX:G1HeapRegionSize=8M',
    '-XX:G1MaxNewSizePercent=40',
    '-XX:G1MixedGCCountTarget=4',
    '-XX:G1MixedGCLiveThresholdPercent=90',
    '-XX:G1NewSizePercent=30',
    '-XX:G1RSetUpdatingPauseTimePercent=5',
    '-XX:G1ReservePercent=20',
    '-XX:InitiatingHeapOccupancyPercent=15',
    '-XX:MaxTenuringThreshold=1',
    '-XX:SurvivorRatio=32',
  ];

  if (branch === 'modern') {
    flags.push('-XX:+UseCompactObjectHeaders');
  }

  flags.push(
    '-Dusing.aikars.flags=https://mcflags.emc.gs',
    '-Daikars.new.flags=true',
  );

  return flags;
}

function getPaperRequirementComment(branch: PaperBranch): string {
  return branch === 'modern'
    ? 'Requires Java 25 (Adoptium Temurin JRE, NOT the -headless package) for Paper 26.1+'
    : 'Requires Java 21 (Adoptium Temurin JRE, NOT the -headless package) for Paper 1.20-1.21.11';
}

export function generateJvmScript(config: StartConfig, toolUrl?: string): string {
  const normalized = normalizeStartConfig(config);
  const args = [
    `-Xms${normalized.ramGb}G`,
    `-Xmx${normalized.ramGb}G`,
  ];

  if (normalized.useAikar) {
    args.push(...getAikarFlags(normalized.paperBranch));
  }

  args.push('-jar', normalized.jarFile);

  if (normalized.noGui) {
    args.push('--nogui');
  }

  const command = `java ${args.join(' ')}`;
  const requirement = getPaperRequirementComment(normalized.paperBranch);
  const javaMajor = PAPER_BRANCH_JAVA[normalized.paperBranch];
  const branchLabel =
    normalized.paperBranch === 'modern' ? 'Paper 26.1+' : 'Paper 1.20-1.21.11';
  const ramWarning =
    normalized.ramGb < 6
      ? `${normalized.ramGb}G heap is below PaperMC's 6-10 GB recommendation; use it for testing only.`
      : null;

  if (normalized.os === 'windows') {
    const lines = [
      '@echo off',
      `REM ${requirement}`,
      ...(ramWarning ? [`REM WARNING: ${ramWarning}`] : []),
      'cd /d "%~dp0"',
      '',
      'where java >nul 2>nul',
      'if errorlevel 1 (',
      '  echo Java was not found in PATH.',
      `  echo Install Eclipse Temurin ${javaMajor} JRE: https://adoptium.net/temurin/releases/?version=${javaMajor}`,
      '  echo Then close and reopen this window.',
      '  pause',
      '  exit /b 1',
      ')',
      '',
      'set "JAVA_MAJOR="',
      'for /f "tokens=3" %%V in (\'java -version 2^>^&1 ^| findstr /i "version"\') do (',
      '  if not defined JAVA_MAJOR set "JAVA_MAJOR=%%~V"',
      ')',
      'for /f "tokens=1 delims=." %%A in ("%JAVA_MAJOR%") do set "JAVA_MAJOR=%%A"',
      'if not defined JAVA_MAJOR (',
      '  echo Could not detect the Java version. Run "java -version" in this window.',
      '  pause',
      '  exit /b 1',
      ')',
      `if %JAVA_MAJOR% LSS ${javaMajor} (`,
      `  echo ${branchLabel} requires Java ${javaMajor}, but this window is using Java %JAVA_MAJOR%.`,
      `  echo Install Eclipse Temurin ${javaMajor} JRE: https://adoptium.net/temurin/releases/?version=${javaMajor}`,
      '  pause',
      '  exit /b 1',
      ')',
      '',
      command,
      'pause',
      '',
    ];
    return addBatchAttribution(lines.join('\n'), toolUrl);
  }

  const lines = [
    '#!/usr/bin/env bash',
    `# ${requirement}`,
    ...(ramWarning ? [`# WARNING: ${ramWarning}`] : []),
    'if ! command -v java >/dev/null 2>&1; then',
    `  echo "Java was not found in PATH. Install Eclipse Temurin ${javaMajor} JRE: https://adoptium.net/temurin/releases/?version=${javaMajor}" >&2`,
    '  exit 1',
    'fi',
    '',
    `JAVA_MAJOR="$(java -version 2>&1 | awk -F'"' '/version/ {split($2, v, "."); print v[1]; exit}')"`,
    `if [ "\${JAVA_MAJOR:-0}" -lt ${javaMajor} ]; then`,
    `  echo "${branchLabel} requires Java ${javaMajor}, but java is version \${JAVA_MAJOR:-unknown}." >&2`,
    `  echo "Install Eclipse Temurin ${javaMajor} JRE and make sure it is first in PATH." >&2`,
    '  exit 1',
    'fi',
    '',
    command,
    '',
  ];
  return addShellAttribution(lines.join('\n'), toolUrl);
}

export function generateDockerCompose(config: StartConfig, toolUrl?: string): string {
  const normalized = normalizeStartConfig(config);
  const environment: Array<[string, string]> = [
    ['EULA', 'TRUE'],
    ['TYPE', normalized.serverType],
    ['VERSION', normalized.mcVersion],
    ['SERVER_PORT', String(normalized.port)],
    ['MEMORY', `${normalized.ramGb}G`],
    ['MOTD', 'A Minecraft Server'],
  ];

  if (normalized.useAikar) {
    environment.push(['USE_AIKAR_FLAGS', 'true']);
  }

  const legacyPaper =
    normalized.serverType === 'PAPER' && normalized.paperBranch === 'legacy';
  const imageTag = legacyPaper ? 'java21' : 'java25';
  const ramWarning =
    normalized.ramGb < 6
      ? `${normalized.ramGb}G heap is below PaperMC's 6-10 GB recommendation; use it for testing only.`
      : null;

  const lines = [
    '# Keep the container port equal to server-port in server.properties.',
    '# SERVER_PORT and the port mapping below are synchronized with the Host Port field.',
    '# PaperMC recommends 6-10 GB RAM even for a small server; lower MEMORY only for tests.',
    ...(ramWarning ? [`# WARNING: ${ramWarning}`] : []),
    ...(legacyPaper
      ? ['# Legacy Paper 1.20-1.21.11: use java21 and pin VERSION to a 1.21.x release such as "1.21.11".']
      : []),
    'services:',
    '  minecraft:',
    `    image: itzg/minecraft-server:${imageTag}`,
    '    tty: true',
    '    stdin_open: true',
    `    ports: ["${normalized.port}:${normalized.port}"]`,
    '    environment:',
    ...environment.map(([key, value]) => `      ${key}: "${value}"`),
    '    volumes: ["./data:/data"]',
    '    restart: unless-stopped',
    '    # itzg STOP_DURATION defaults to 60s; 90s leaves time for the final save.',
    '    stop_grace_period: 90s',
  ];

  return addHashAttribution(`${lines.join('\n')}\n`, toolUrl);
}

export function encodeStartConfigToQuery(config: StartConfig): string {
  const normalized = normalizeStartConfig(config);
  const defaults = START_CONFIG_DEFAULTS;
  const params = new URLSearchParams();

  if (normalized.mode !== defaults.mode) params.set('mode', normalized.mode);
  if (normalized.ramGb !== defaults.ramGb) params.set('ram', String(normalized.ramGb));
  if (normalized.useAikar !== defaults.useAikar) params.set('aikar', String(normalized.useAikar));
  if (normalized.os !== defaults.os) params.set('os', normalized.os);
  if (normalized.jarFile !== defaults.jarFile) params.set('jar', normalized.jarFile);
  if (normalized.noGui !== defaults.noGui) params.set('nogui', String(normalized.noGui));
  if (normalized.serverType !== defaults.serverType) params.set('type', normalized.serverType);
  if (normalized.mcVersion !== defaults.mcVersion) params.set('version', normalized.mcVersion);
  if (normalized.paperBranch !== defaults.paperBranch) params.set('branch', normalized.paperBranch);
  if (normalized.port !== defaults.port) params.set('port', String(normalized.port));

  return params.toString();
}

export function decodeStartConfigFromQuery(search: string): StartConfig {
  const params = new URLSearchParams(search);
  const config: StartConfig = { ...START_CONFIG_DEFAULTS };

  const mode = params.get('mode');
  if (mode === 'jvm' || mode === 'docker') config.mode = mode;

  if (params.has('ram')) {
    const ram = Number(params.get('ram'));
    if (Number.isFinite(ram)) config.ramGb = clampRam(ram);
  }

  const useAikar = parseBoolean(params.get('aikar'));
  if (useAikar !== null) config.useAikar = useAikar;

  const os = params.get('os');
  if (os === 'linux' || os === 'windows') config.os = os;

  const jar = params.get('jar');
  if (jar !== null && jar.trim() !== '') config.jarFile = jar.trim();

  const noGui = parseBoolean(params.get('nogui'));
  if (noGui !== null) config.noGui = noGui;

  const type = params.get('type');
  if (type === 'VANILLA' || type === 'PAPER' || type === 'FABRIC' || type === 'FORGE') {
    config.serverType = type;
  }

  const version = params.get('version');
  if (version !== null && version.trim() !== '') config.mcVersion = version.trim();

  const branch = params.get('branch');
  if (branch === 'modern' || branch === 'legacy') config.paperBranch = branch;

  if (params.has('port')) {
    const port = Number(params.get('port'));
    if (Number.isFinite(port)) config.port = clampPort(port);
  }

  return normalizeStartConfig(config);
}
