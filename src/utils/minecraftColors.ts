/**
 * Reference data and pure gradient helpers for Minecraft color and
 * formatting codes.
 *
 * Covers the 16 standard legacy colors (`0`–`f`), the 6 formatting codes
 * (`k`, `l`, `m`, `n`, `o`, `r`), and HEX gradient formatting for
 * MiniMessage, EssentialsX/TAB (`&#RRGGBB`), Spigot/BungeeCord (`&x`),
 * and raw section-sign (`§x`) output.
 */

const SECTION_SIGN = '\u00A7';

export interface MinecraftColorEntry {
  /** Legacy color code character (`0`–`f`). */
  code: string;
  nameEn: string;
  nameRu: string;
  /** Exact vanilla RGB hex value, e.g. `#55FF55`. */
  hex: string;
  /** Ampersand code, e.g. `&a`. */
  ampCode: string;
  /** Section-sign code, e.g. `§a`. */
  sectionCode: string;
  /** Literal `.properties` / MOTD escape, e.g. `\u00A7a`. */
  motdCode: string;
  /** MiniMessage color name, e.g. `green`. */
  miniMessageName: string;
  /** MiniMessage tag, e.g. `<green>`. */
  miniMessageTag: string;
}

export interface MinecraftFormatEntry {
  code: MinecraftFormatCode;
  nameEn: string;
  nameRu: string;
  ampCode: string;
  sectionCode: string;
  motdCode: string;
  miniMessageTag: string;
}

export type MinecraftFormatCode = 'k' | 'l' | 'm' | 'n' | 'o' | 'r';

export type GradientOutputFormat = 'minimessage' | 'ampHex' | 'spigot' | 'section';

export interface GradientStyles {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
}

export interface GradientChar {
  char: string;
  hex: string;
}

function createColorEntry(
  code: string,
  nameEn: string,
  nameRu: string,
  hex: string,
  miniMessageName: string,
): MinecraftColorEntry {
  return {
    code,
    nameEn,
    nameRu,
    hex,
    ampCode: `&${code}`,
    sectionCode: `${SECTION_SIGN}${code}`,
    motdCode: `\\u00A7${code}`,
    miniMessageName,
    miniMessageTag: `<${miniMessageName}>`,
  };
}

function createFormatEntry(
  code: MinecraftFormatCode,
  nameEn: string,
  nameRu: string,
  miniMessageTag: string,
): MinecraftFormatEntry {
  return {
    code,
    nameEn,
    nameRu,
    ampCode: `&${code}`,
    sectionCode: `${SECTION_SIGN}${code}`,
    motdCode: `\\u00A7${code}`,
    miniMessageTag,
  };
}

export const MINECRAFT_COLORS: readonly MinecraftColorEntry[] = [
  createColorEntry('0', 'Black', 'Чёрный', '#000000', 'black'),
  createColorEntry('1', 'Dark Blue', 'Тёмно-синий', '#0000AA', 'dark_blue'),
  createColorEntry('2', 'Dark Green', 'Тёмно-зелёный', '#00AA00', 'dark_green'),
  createColorEntry('3', 'Dark Aqua', 'Тёмно-бирюзовый', '#00AAAA', 'dark_aqua'),
  createColorEntry('4', 'Dark Red', 'Тёмно-красный', '#AA0000', 'dark_red'),
  createColorEntry('5', 'Dark Purple', 'Тёмно-фиолетовый', '#AA00AA', 'dark_purple'),
  createColorEntry('6', 'Gold', 'Золотой', '#FFAA00', 'gold'),
  createColorEntry('7', 'Gray', 'Серый', '#AAAAAA', 'gray'),
  createColorEntry('8', 'Dark Gray', 'Тёмно-серый', '#555555', 'dark_gray'),
  createColorEntry('9', 'Blue', 'Синий', '#5555FF', 'blue'),
  createColorEntry('a', 'Green', 'Зелёный', '#55FF55', 'green'),
  createColorEntry('b', 'Aqua', 'Бирюзовый', '#55FFFF', 'aqua'),
  createColorEntry('c', 'Red', 'Красный', '#FF5555', 'red'),
  createColorEntry('d', 'Light Purple', 'Светло-фиолетовый', '#FF55FF', 'light_purple'),
  createColorEntry('e', 'Yellow', 'Жёлтый', '#FFFF55', 'yellow'),
  createColorEntry('f', 'White', 'Белый', '#FFFFFF', 'white'),
];

export const MINECRAFT_FORMAT_CODES: readonly MinecraftFormatEntry[] = [
  createFormatEntry('k', 'Obfuscated', 'Обфускация', '<obfuscated>'),
  createFormatEntry('l', 'Bold', 'Жирный', '<bold>'),
  createFormatEntry('m', 'Strikethrough', 'Зачёркнутый', '<strikethrough>'),
  createFormatEntry('n', 'Underline', 'Подчёркнутый', '<underlined>'),
  createFormatEntry('o', 'Italic', 'Курсив', '<italic>'),
  createFormatEntry('r', 'Reset', 'Сброс', '<reset>'),
];

/* ------------------------------------------------------------------ */
/* Gradient helpers                                                    */
/* ------------------------------------------------------------------ */

interface Rgb {
  r: number;
  g: number;
  b: number;
}

type StyleKey = 'bold' | 'italic' | 'underline' | 'strikethrough';

const STYLE_KEYS: readonly StyleKey[] = ['bold', 'italic', 'underline', 'strikethrough'];

const LEGACY_STYLE_CODES: Record<StyleKey, string> = {
  bold: 'l',
  italic: 'o',
  underline: 'n',
  strikethrough: 'm',
};

const MINI_MESSAGE_STYLE_TAGS: Record<StyleKey, string> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underlined',
  strikethrough: 'strikethrough',
};

const FALLBACK_STOP_HEXES = ['#FFFFFF', '#AAAAAA'] as const;

const HEX_COLOR_PATTERN = /^#?([0-9a-fA-F]{6})$/;

/** Normalizes `#rrggbb` / `rrggbb` input to uppercase `#RRGGBB`, or `null`. */
export function normalizeHexColor(value: string): string | null {
  const match = HEX_COLOR_PATTERN.exec(value.trim());
  if (!match) return null;
  return `#${match[1].toUpperCase()}`;
}

function resolveStopHexes(stops: string[]): string[] {
  const resolved: string[] = [];
  for (const stop of stops.slice(0, 3)) {
    const normalized = normalizeHexColor(stop);
    if (normalized) resolved.push(normalized);
  }
  const first = resolved[0];
  if (!first) return [...FALLBACK_STOP_HEXES];
  if (resolved.length === 1) return [first, first];
  return resolved;
}

function parseRgb(normalizedHex: string): Rgb {
  const value = Number.parseInt(normalizedHex.slice(1), 16);
  return {
    r: (value >> 16) & 0xff,
    g: (value >> 8) & 0xff,
    b: value & 0xff,
  };
}

function resolveStopRgb(stops: string[]): Rgb[] {
  return resolveStopHexes(stops).map(parseRgb);
}

function channelToHex(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)));
  return clamped.toString(16).padStart(2, '0').toUpperCase();
}

function rgbToHex({ r, g, b }: Rgb): string {
  return `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`;
}

function sampleSegment(from: Rgb, to: Rgb, t: number): Rgb {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    r: from.r + (to.r - from.r) * clamped,
    g: from.g + (to.g - from.g) * clamped,
    b: from.b + (to.b - from.b) * clamped,
  };
}

function sampleGradient(stops: Rgb[], position: number): Rgb {
  const first = stops[0];
  const second = stops[1];
  if (!first || !second) return { r: 255, g: 255, b: 255 };

  if (stops.length < 3) {
    return sampleSegment(first, second, position);
  }

  const third = stops[2] ?? second;
  if (position <= 0.5) {
    return sampleSegment(first, second, position * 2);
  }
  return sampleSegment(second, third, (position - 0.5) * 2);
}

function isWhitespace(char: string): boolean {
  return /\s/.test(char);
}

/**
 * Linearly interpolates RGB across 2 or 3 hex color stops for each
 * non-space character. Spaces are preserved in the output without
 * consuming a gradient step.
 */
export function interpolateGradient(text: string, stops: string[]): GradientChar[] {
  const characters = Array.from(text);
  const rgbStops = resolveStopRgb(stops);
  const nonSpaceTotal = characters.reduce(
    (count, char) => count + (isWhitespace(char) ? 0 : 1),
    0,
  );

  let nonSpaceIndex = 0;

  return characters.map((char) => {
    const whitespace = isWhitespace(char);
    let position = 0;

    if (nonSpaceTotal > 0) {
      const index = whitespace ? Math.min(nonSpaceIndex, nonSpaceTotal - 1) : nonSpaceIndex;
      position = nonSpaceTotal === 1 ? 0 : index / (nonSpaceTotal - 1);
    }

    if (!whitespace) nonSpaceIndex += 1;

    return { char, hex: rgbToHex(sampleGradient(rgbStops, position)) };
  });
}

/**
 * Outputs `<gradient:#hex1:#hex2>text</gradient>` (or three stops),
 * wrapped in MiniMessage style tags when toggled.
 */
export function formatGradientMiniMessage(
  text: string,
  stops: string[],
  styles: GradientStyles = {},
): string {
  const stopHexes = resolveStopHexes(stops);
  const openTags: string[] = [];
  const closeTags: string[] = [];

  for (const key of STYLE_KEYS) {
    if (styles[key]) {
      const tag = MINI_MESSAGE_STYLE_TAGS[key];
      openTags.push(`<${tag}>`);
      closeTags.unshift(`</${tag}>`);
    }
  }

  return `${openTags.join('')}<gradient:${stopHexes.join(':')}>${text}</gradient>${closeTags.join('')}`;
}

function legacyStyleCodes(prefix: '&' | typeof SECTION_SIGN, styles: GradientStyles): string {
  return STYLE_KEYS.filter((key) => styles[key])
    .map((key) => `${prefix}${LEGACY_STYLE_CODES[key]}`)
    .join('');
}

function spigotHexCode(hex: string, prefix: '&' | typeof SECTION_SIGN): string {
  let code = `${prefix}x`;
  for (const digit of hex.slice(1)) {
    code += `${prefix}${digit}`;
  }
  return code;
}

function formatGradientSpigotStyle(
  text: string,
  stops: string[],
  styles: GradientStyles,
  prefix: '&' | typeof SECTION_SIGN,
): string {
  const styleCodes = legacyStyleCodes(prefix, styles);
  let output = '';

  for (const { char, hex } of interpolateGradient(text, stops)) {
    if (isWhitespace(char)) {
      output += char;
      continue;
    }
    output += `${spigotHexCode(hex, prefix)}${styleCodes}${char}`;
  }

  return output;
}

/**
 * Outputs `&#RRGGBB` per character (EssentialsX / TAB / LuckPerms)
 * with active legacy style codes repeated per character.
 */
export function formatGradientAmpHex(
  text: string,
  stops: string[],
  styles: GradientStyles = {},
): string {
  const styleCodes = legacyStyleCodes('&', styles);
  let output = '';

  for (const { char, hex } of interpolateGradient(text, stops)) {
    if (isWhitespace(char)) {
      output += char;
      continue;
    }
    output += `&#${hex.slice(1)}${styleCodes}${char}`;
  }

  return output;
}

/**
 * Outputs Spigot / BungeeCord `&x&R&R&G&G&B&B` per character with
 * active legacy style codes repeated per character.
 */
export function formatGradientSpigotHex(
  text: string,
  stops: string[],
  styles: GradientStyles = {},
): string {
  return formatGradientSpigotStyle(text, stops, styles, '&');
}

/**
 * Outputs raw `§x§R§R§G§G§B§B` per character with active legacy style
 * codes repeated per character.
 */
export function formatGradientSectionHex(
  text: string,
  stops: string[],
  styles: GradientStyles = {},
): string {
  return formatGradientSpigotStyle(text, stops, styles, SECTION_SIGN);
}
