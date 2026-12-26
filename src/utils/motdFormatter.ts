/**
 * Pure formatting and measurement helpers for Minecraft server list MOTDs.
 *
 * Supports the 16 standard legacy color codes (&0–&f) and the five
 * formatting codes (&l bold, &o italic, &n underline, &m strikethrough,
 * &r reset). Both `&` and `§` are accepted as the code prefix.
 */

export type MotdColorLabelKey =
  | 'black'
  | 'darkBlue'
  | 'darkGreen'
  | 'darkAqua'
  | 'darkRed'
  | 'darkPurple'
  | 'gold'
  | 'gray'
  | 'darkGray'
  | 'blue'
  | 'green'
  | 'aqua'
  | 'red'
  | 'lightPurple'
  | 'yellow'
  | 'white';

export interface MotdColor {
  /** Legacy color code character (&0–&f). */
  code: string;
  /** MiniMessage tag name (e.g. "dark_aqua"). */
  name: string;
  /** Key used for localized swatch labels. */
  labelKey: MotdColorLabelKey;
  /** Exact Minecraft color value. */
  hex: string;
}

export const MOTD_COLORS: readonly MotdColor[] = [
  { code: '0', name: 'black', labelKey: 'black', hex: '#000000' },
  { code: '1', name: 'dark_blue', labelKey: 'darkBlue', hex: '#0000AA' },
  { code: '2', name: 'dark_green', labelKey: 'darkGreen', hex: '#00AA00' },
  { code: '3', name: 'dark_aqua', labelKey: 'darkAqua', hex: '#00AAAA' },
  { code: '4', name: 'dark_red', labelKey: 'darkRed', hex: '#AA0000' },
  { code: '5', name: 'dark_purple', labelKey: 'darkPurple', hex: '#AA00AA' },
  { code: '6', name: 'gold', labelKey: 'gold', hex: '#FFAA00' },
  { code: '7', name: 'gray', labelKey: 'gray', hex: '#AAAAAA' },
  { code: '8', name: 'dark_gray', labelKey: 'darkGray', hex: '#555555' },
  { code: '9', name: 'blue', labelKey: 'blue', hex: '#5555FF' },
  { code: 'a', name: 'green', labelKey: 'green', hex: '#55FF55' },
  { code: 'b', name: 'aqua', labelKey: 'aqua', hex: '#55FFFF' },
  { code: 'c', name: 'red', labelKey: 'red', hex: '#FF5555' },
  { code: 'd', name: 'light_purple', labelKey: 'lightPurple', hex: '#FF55FF' },
  { code: 'e', name: 'yellow', labelKey: 'yellow', hex: '#FFFF55' },
  { code: 'f', name: 'white', labelKey: 'white', hex: '#FFFFFF' },
];

export const MOTD_COLOR_BY_CODE: Record<string, MotdColor> = Object.fromEntries(
  MOTD_COLORS.map((color) => [color.code, color]),
);

export const MOTD_FORMAT_CODES = {
  bold: 'l',
  italic: 'o',
  underline: 'n',
  strikethrough: 'm',
  reset: 'r',
} as const;

export type MotdFormatKey = keyof typeof MOTD_FORMAT_CODES;

const FORMAT_KEY_BY_CODE: Record<string, MotdFormatKey> = {
  l: 'bold',
  o: 'italic',
  n: 'underline',
  m: 'strikethrough',
  r: 'reset',
};

const MINI_MESSAGE_FORMAT_TAGS: Record<MotdFormatKey, string> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underlined',
  strikethrough: 'strikethrough',
  reset: 'reset',
};

export const DEFAULT_MOTD_HEX = '#FFFFFF';

/** Standard two-line MOTD pixel width used for centering. */
export const MOTD_WIDTH_PX = 260;

/** Width of a single space in the Minecraft default font. */
const MOTD_SPACE_WIDTH_PX = 4;
const DEFAULT_CHAR_WIDTH_PX = 6;

/** Approximate Minecraft default-font widths (in pixels, no bold offset). */
const MINECRAFT_CHAR_WIDTHS: Record<string, number> = {
  ' ': 4,
  '!': 2,
  '"': 5,
  '#': 6,
  '$': 6,
  '%': 6,
  '&': 6,
  "'": 2,
  '(': 5,
  ')': 5,
  '*': 5,
  '+': 6,
  ',': 2,
  '-': 6,
  '.': 2,
  '/': 6,
  '0': 6,
  '1': 6,
  '2': 6,
  '3': 6,
  '4': 6,
  '5': 6,
  '6': 6,
  '7': 6,
  '8': 6,
  '9': 6,
  ':': 2,
  ';': 2,
  '<': 5,
  '=': 6,
  '>': 5,
  '?': 6,
  '@': 7,
  A: 6,
  B: 6,
  C: 6,
  D: 6,
  E: 6,
  F: 6,
  G: 6,
  H: 6,
  I: 4,
  J: 6,
  K: 6,
  L: 6,
  M: 6,
  N: 6,
  O: 6,
  P: 6,
  Q: 6,
  R: 6,
  S: 6,
  T: 6,
  U: 6,
  V: 6,
  W: 6,
  X: 6,
  Y: 6,
  Z: 6,
  '[': 4,
  '\\': 6,
  ']': 4,
  '^': 6,
  _: 6,
  '`': 3,
  a: 6,
  b: 6,
  c: 6,
  d: 6,
  e: 6,
  f: 5,
  g: 6,
  h: 6,
  i: 2,
  j: 6,
  k: 5,
  l: 3,
  m: 6,
  n: 6,
  o: 6,
  p: 6,
  q: 6,
  r: 6,
  s: 6,
  t: 4,
  u: 6,
  v: 6,
  w: 6,
  x: 6,
  y: 6,
  z: 6,
  '{': 5,
  '|': 2,
  '}': 5,
  '~': 7,
};

export interface MotdSegment {
  text: string;
  /** Hex color string, e.g. "#55FF55". */
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
}

function isCodePrefix(char: string): boolean {
  return char === '&' || char === '§';
}

function isKnownCode(code: string): boolean {
  return code in MOTD_COLOR_BY_CODE || code in FORMAT_KEY_BY_CODE;
}

const CODE_PATTERN = /[&§]([0-9a-fA-FlLoOnNmMrR])/g;

/**
 * Parses `&`-formatted text into styled spans for the live preview.
 * Color codes reset active formatting (matching vanilla behavior);
 * `&r` resets both color (to white) and formatting.
 */
export function parseMotdToSegments(line: string): MotdSegment[] {
  const segments: MotdSegment[] = [];

  let color = DEFAULT_MOTD_HEX;
  let bold = false;
  let italic = false;
  let underline = false;
  let strikethrough = false;
  let buffer = '';

  const flush = () => {
    if (buffer.length === 0) return;
    const last = segments[segments.length - 1];
    if (
      last &&
      last.color === color &&
      last.bold === bold &&
      last.italic === italic &&
      last.underline === underline &&
      last.strikethrough === strikethrough
    ) {
      last.text += buffer;
    } else {
      segments.push({ text: buffer, color, bold, italic, underline, strikethrough });
    }
    buffer = '';
  };

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (isCodePrefix(char)) {
      const next = line[i + 1];
      const code = next ? next.toLowerCase() : '';
      const colorDef = MOTD_COLOR_BY_CODE[code];
      if (colorDef) {
        flush();
        color = colorDef.hex;
        bold = false;
        italic = false;
        underline = false;
        strikethrough = false;
        i += 1;
        continue;
      }
      const format = FORMAT_KEY_BY_CODE[code];
      if (format) {
        flush();
        if (format === 'bold') bold = true;
        else if (format === 'italic') italic = true;
        else if (format === 'underline') underline = true;
        else if (format === 'strikethrough') strikethrough = true;
        else {
          color = DEFAULT_MOTD_HEX;
          bold = false;
          italic = false;
          underline = false;
          strikethrough = false;
        }
        i += 1;
        continue;
      }
    }
    buffer += char;
  }

  flush();
  return segments;
}

/** Approximate rendered pixel width of a MOTD line in the Minecraft font. */
export function measureMotdWidth(line: string): number {
  let width = 0;
  let bold = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (isCodePrefix(char)) {
      const next = line[i + 1];
      const code = next ? next.toLowerCase() : '';
      if (code in MOTD_COLOR_BY_CODE) {
        bold = false;
        i += 1;
        continue;
      }
      const format = FORMAT_KEY_BY_CODE[code];
      if (format) {
        if (format === 'bold') bold = true;
        else if (format === 'reset') bold = false;
        i += 1;
        continue;
      }
    }
    const charWidth = MINECRAFT_CHAR_WIDTHS[char] ?? DEFAULT_CHAR_WIDTH_PX;
    width += charWidth + (bold ? 1 : 0);
  }

  return width;
}

/**
 * Centers a line inside the standard 260px MOTD width by prepending spaces.
 * Existing leading spaces are replaced, so repeated calls are idempotent.
 */
export function centerMotdLine(line: string): string {
  const trimmedStart = line.replace(/^ +/, '');
  const width = measureMotdWidth(trimmedStart);
  if (width >= MOTD_WIDTH_PX) return trimmedStart;

  const spaces = Math.floor((MOTD_WIDTH_PX - width) / 2 / MOTD_SPACE_WIDTH_PX);
  if (spaces <= 0) return trimmedStart;

  return `${' '.repeat(spaces)}${trimmedStart}`;
}

function replaceMotdCodes(line: string, replacer: (code: string) => string): string {
  CODE_PATTERN.lastIndex = 0;
  return line.replace(CODE_PATTERN, (_match, rawCode: string) => {
    const code = rawCode.toLowerCase();
    return isKnownCode(code) ? replacer(code) : _match;
  });
}

function joinMotdLines(line1: string, line2: string): string {
  return line2.length > 0 ? `${line1}\\n${line2}` : line1;
}

/**
 * Formats both lines for `server.properties` as a single paste-ready line:
 * `motd=\u00A7aLine 1\n\u00A77Line 2` (literal `\u00A7` and `\n` escapes).
 * Java's Properties loader converts the escapes to `§` and a newline.
 */
export function formatForServerProperties(line1: string, line2: string): string {
  const first = replaceMotdCodes(line1, (code) => `\\u00A7${code}`);
  const second = replaceMotdCodes(line2, (code) => `\\u00A7${code}`);
  return `motd=${joinMotdLines(first, second)}`;
}

/**
 * Outputs legacy `&`-code format with a literal `\n` between the two lines.
 * Suitable for BungeeCord / Velocity plugins and legacy configs.
 */
export function formatForLegacy(line1: string, line2: string): string {
  const first = replaceMotdCodes(line1, (code) => `&${code}`);
  const second = replaceMotdCodes(line2, (code) => `&${code}`);
  return joinMotdLines(first, second);
}

/**
 * Converts `&` codes into Paper/Velocity MiniMessage tags
 * (e.g. `<green>`, `<bold>`, `<reset>`) with a literal `\n` between lines.
 */
export function formatForMiniMessage(line1: string, line2: string): string {
  const toTag = (code: string): string => {
    const colorDef = MOTD_COLOR_BY_CODE[code];
    if (colorDef) return `<${colorDef.name}>`;
    const format = FORMAT_KEY_BY_CODE[code];
    return format ? `<${MINI_MESSAGE_FORMAT_TAGS[format]}>` : '';
  };

  const first = replaceMotdCodes(line1, toTag);
  const second = replaceMotdCodes(line2, toTag);
  return joinMotdLines(first, second);
}
