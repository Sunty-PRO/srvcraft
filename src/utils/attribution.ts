export const DEFAULT_TOOL_URL = 'https://srvcraft.pro';

const CANONICAL_ORIGIN = 'https://srvcraft.pro';

export type AttributionCommentStyle = '#' | 'REM' | '--';

const ATTRIBUTION_LINE_PATTERN = /^(?:#|REM|--)\s+Generated with\s+https?:\/\/\S+/i;

export function normalizeToolUrl(toolUrl?: string | null): string {
  const trimmed = toolUrl?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_TOOL_URL;
}

export function buildAttributionLine(
  style: AttributionCommentStyle,
  toolUrl?: string | null,
): string {
  return `${style} Generated with ${normalizeToolUrl(toolUrl)}`;
}

/** Canonical URL of the current tool page, e.g. https://srvcraft.pro/en/minecraft/start-script/ */
export function getCanonicalToolUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_TOOL_URL;

  const { pathname } = window.location;
  if (!pathname || pathname === '/') return DEFAULT_TOOL_URL;

  const withLeadingSlash = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const normalizedPath = withLeadingSlash.endsWith('/')
    ? withLeadingSlash
    : `${withLeadingSlash}/`;

  return `${CANONICAL_ORIGIN}${normalizedPath}`;
}

/** Prepends a `#` comment line (YAML, properties, INI, CFG, ENV, TXT). */
export function addHashAttribution(content: string, toolUrl?: string | null): string {
  if (ATTRIBUTION_LINE_PATTERN.test(content.split('\n')[0] ?? '')) return content;
  return `${buildAttributionLine('#', toolUrl)}\n${content}`;
}

/** Prepends a `--` comment line (Lua). */
export function addLuaAttribution(content: string, toolUrl?: string | null): string {
  if (ATTRIBUTION_LINE_PATTERN.test(content.split('\n')[0] ?? '')) return content;
  return `${buildAttributionLine('--', toolUrl)}\n${content}`;
}

/** Inserts a `#` comment after a shebang, or on line 1 if there is no shebang. */
export function addShellAttribution(script: string, toolUrl?: string | null): string {
  const line = buildAttributionLine('#', toolUrl);
  const lines = script.split('\n');

  if ((lines[0] ?? '').startsWith('#!')) {
    if (ATTRIBUTION_LINE_PATTERN.test(lines[1] ?? '')) return script;
    lines.splice(1, 0, line);
    return lines.join('\n');
  }

  if (ATTRIBUTION_LINE_PATTERN.test(lines[0] ?? '')) return script;
  return `${line}\n${script}`;
}

/** Inserts a `REM` comment after `@echo off`, or on line 1 otherwise (batch scripts). */
export function addBatchAttribution(script: string, toolUrl?: string | null): string {
  const line = buildAttributionLine('REM', toolUrl);
  const lines = script.split('\n');

  if ((lines[0] ?? '').trim().toLowerCase() === '@echo off') {
    if (ATTRIBUTION_LINE_PATTERN.test(lines[1] ?? '')) return script;
    lines.splice(1, 0, line);
    return lines.join('\n');
  }

  if (ATTRIBUTION_LINE_PATTERN.test(lines[0] ?? '')) return script;
  return `${line}\n${script}`;
}
