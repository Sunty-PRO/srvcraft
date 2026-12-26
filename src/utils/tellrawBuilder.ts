/**
 * Pure builders for Minecraft `/tellraw` and `/title` commands.
 *
 * Supports two text-component formats:
 * - `legacy`  (1.16–1.21.4): camelCase `clickEvent` / `hoverEvent`
 *   with `value` and `contents` fields.
 * - `v1_21_5` (1.21.5+): snake_case `click_event` / `hover_event`
 *   with `url`, `command` and `value` fields (valid JSON subset of SNBT).
 */

export type ClickAction =
  | 'none'
  | 'open_url'
  | 'run_command'
  | 'suggest_command'
  | 'copy_to_clipboard';

export type SyntaxVersion = 'legacy' | 'v1_21_5';

export interface TextSegment {
  id: string;
  text: string;
  color: string;
  bold?: boolean;
  italic?: boolean;
  underlined?: boolean;
  strikethrough?: boolean;
  obfuscated?: boolean;
  clickAction?: ClickAction;
  clickValue?: string;
  hoverText?: string;
}

export interface TitleCommandsOptions {
  title: TextSegment[];
  subtitle: TextSegment[];
  actionbar: TextSegment[];
  includeTimes: boolean;
  fadeIn: number;
  stay: number;
  fadeOut: number;
}

export interface TellrawPreset {
  id: 'serverRestart' | 'discordLink';
  segments: TextSegment[];
}

export interface TitlePreset {
  id: 'welcomeBanner';
  title: TextSegment[];
  subtitle: TextSegment[];
  actionbar: TextSegment[];
  includeTimes: boolean;
  fadeIn: number;
  stay: number;
  fadeOut: number;
}

const NAMED_COLORS = [
  'black',
  'dark_blue',
  'dark_green',
  'dark_aqua',
  'dark_red',
  'dark_purple',
  'gold',
  'gray',
  'dark_gray',
  'blue',
  'green',
  'aqua',
  'red',
  'light_purple',
  'yellow',
  'white',
] as const;

const NAMED_COLOR_SET: ReadonlySet<string> = new Set(NAMED_COLORS);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/** Normalizes a color to a valid Minecraft color name or `#RRGGBB` hex value. */
export function normalizeSegmentColor(color: string): string {
  const trimmed = color.trim();
  if (!trimmed) return 'white';
  if (trimmed.startsWith('#')) {
    return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : 'white';
  }
  const lower = trimmed.toLowerCase();
  return NAMED_COLOR_SET.has(lower) ? lower : 'white';
}

interface ClickEventObject {
  action: Exclude<ClickAction, 'none'>;
  value?: string;
  url?: string;
  command?: string;
}

interface HoverEventObject {
  action: 'show_text';
  contents?: string;
  value?: string;
}

function buildClickEvent(segment: TextSegment, syntax: SyntaxVersion): ClickEventObject | null {
  const action = segment.clickAction;
  const value = segment.clickValue?.trim() ?? '';
  if (!action || action === 'none' || value.length === 0) return null;

  if (syntax === 'legacy') {
    return { action, value };
  }

  switch (action) {
    case 'open_url':
      return { action, url: value };
    case 'run_command':
    case 'suggest_command':
      return { action, command: value };
    case 'copy_to_clipboard':
      return { action, value };
  }
}

function buildHoverEvent(segment: TextSegment, syntax: SyntaxVersion): HoverEventObject | null {
  const value = segment.hoverText?.trim() ?? '';
  if (value.length === 0) return null;

  if (syntax === 'legacy') {
    return { action: 'show_text', contents: value };
  }
  return { action: 'show_text', value };
}

interface SerializedSegment {
  text: string;
  color: string;
  bold?: true;
  italic?: true;
  underlined?: true;
  strikethrough?: true;
  obfuscated?: true;
  clickEvent?: ClickEventObject;
  click_event?: ClickEventObject;
  hoverEvent?: HoverEventObject;
  hover_event?: HoverEventObject;
}

function serializeSegment(segment: TextSegment, syntax: SyntaxVersion): SerializedSegment | null {
  const clickEvent = buildClickEvent(segment, syntax);
  const hoverEvent = buildHoverEvent(segment, syntax);
  const hasText = segment.text.length > 0;

  if (!hasText && !clickEvent && !hoverEvent) return null;

  const serialized: SerializedSegment = {
    text: segment.text,
    color: normalizeSegmentColor(segment.color),
  };

  if (segment.bold) serialized.bold = true;
  if (segment.italic) serialized.italic = true;
  if (segment.underlined) serialized.underlined = true;
  if (segment.strikethrough) serialized.strikethrough = true;
  if (segment.obfuscated) serialized.obfuscated = true;

  if (clickEvent) {
    if (syntax === 'legacy') serialized.clickEvent = clickEvent;
    else serialized.click_event = clickEvent;
  }
  if (hoverEvent) {
    if (syntax === 'legacy') serialized.hoverEvent = hoverEvent;
    else serialized.hover_event = hoverEvent;
  }

  return serialized;
}

/**
 * Serializes segments into a clean, minimal JSON text component.
 * A single visible segment is emitted as an object; multiple segments as an array.
 * Default false style flags and empty click/hover events are omitted.
 */
export function buildJsonTextComponent(segments: TextSegment[], syntax: SyntaxVersion): string {
  const serialized = segments
    .map((segment) => serializeSegment(segment, syntax))
    .filter((segment): segment is SerializedSegment => segment !== null);

  if (serialized.length === 0) return '{"text":""}';
  if (serialized.length === 1) return JSON.stringify(serialized[0]);
  return JSON.stringify(serialized);
}

function sanitizeTarget(target: string): string {
  const trimmed = target.trim();
  return trimmed.length > 0 ? trimmed : '@a';
}

/** Builds a complete `/tellraw` command with or without the leading slash. */
export function buildTellrawCommand(
  target: string,
  segments: TextSegment[],
  syntax: SyntaxVersion,
  withSlash: boolean,
): string {
  const prefix = withSlash ? '/' : '';
  const component = buildJsonTextComponent(segments, syntax);
  return `${prefix}tellraw ${sanitizeTarget(target)} ${component}`;
}

function hasVisibleText(segments: TextSegment[]): boolean {
  return segments.some((segment) => segment.text.length > 0);
}

function toTicks(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

/**
 * Builds up to four `/title` commands, each on its own line.
 * Empty title/subtitle/actionbar commands are skipped.
 */
export function buildTitleCommands(
  target: string,
  opts: TitleCommandsOptions,
  syntax: SyntaxVersion,
  withSlash: boolean,
): string {
  const prefix = withSlash ? '/' : '';
  const safeTarget = sanitizeTarget(target);
  const commands: string[] = [];

  if (opts.includeTimes) {
    const fadeIn = toTicks(opts.fadeIn);
    const stay = toTicks(opts.stay);
    const fadeOut = toTicks(opts.fadeOut);
    commands.push(`${prefix}title ${safeTarget} times ${fadeIn} ${stay} ${fadeOut}`);
  }

  if (hasVisibleText(opts.title)) {
    const component = buildJsonTextComponent(opts.title, syntax);
    commands.push(`${prefix}title ${safeTarget} title ${component}`);
  }

  if (hasVisibleText(opts.subtitle)) {
    const component = buildJsonTextComponent(opts.subtitle, syntax);
    commands.push(`${prefix}title ${safeTarget} subtitle ${component}`);
  }

  if (hasVisibleText(opts.actionbar)) {
    const component = buildJsonTextComponent(opts.actionbar, syntax);
    commands.push(`${prefix}title ${safeTarget} actionbar ${component}`);
  }

  return commands.join('\n');
}

export const TELLRAW_PRESETS: readonly TellrawPreset[] = [
  {
    id: 'serverRestart',
    segments: [
      {
        id: 'restart-prefix',
        text: '[SERVER] ',
        color: 'red',
        bold: true,
      },
      {
        id: 'restart-warning',
        text: 'Restarting in 5 minutes! ',
        color: 'gold',
        bold: true,
      },
      {
        id: 'restart-tip',
        text: 'Save your progress and move to a safe place.',
        color: 'yellow',
      },
    ],
  },
  {
    id: 'discordLink',
    segments: [
      {
        id: 'discord-lead',
        text: 'Join our community: ',
        color: 'gray',
      },
      {
        id: 'discord-link',
        text: 'discord.gg/srvcraft',
        color: '#7289DA',
        bold: true,
        underlined: true,
        clickAction: 'open_url',
        clickValue: 'https://discord.gg/srvcraft',
        hoverText: 'Click to open the SrvCraft Discord',
      },
    ],
  },
];

export const TITLE_PRESETS: readonly TitlePreset[] = [
  {
    id: 'welcomeBanner',
    title: [
      {
        id: 'welcome-title',
        text: 'Welcome to SrvCraft',
        color: 'gold',
        bold: true,
      },
    ],
    subtitle: [
      {
        id: 'welcome-subtitle',
        text: 'Survival SMP • play.srvcraft.pro',
        color: 'aqua',
      },
    ],
    actionbar: [],
    includeTimes: true,
    fadeIn: 10,
    stay: 70,
    fadeOut: 20,
  },
];
