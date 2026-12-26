/**
 * Minecraft Java UUID helpers.
 *
 * Online-mode UUIDs come from Mojang (looked up via the API backend).
 * Offline-mode UUIDs (online-mode=false) are computed locally with Java's
 * exact formula: UUID v3 (MD5) of the UTF-8 string "OfflinePlayer:<username>".
 */

export const UUID_LOOKUP_MAX = 25;

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{1,16}$/;

export interface WhitelistEntry {
  uuid: string;
  name: string;
}

export interface OpsEntry extends WhitelistEntry {
  level: number;
  bypassesPlayerLimit: boolean;
}

export function isValidMinecraftUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

/** Splits textarea input into trimmed, non-empty entries (newline / comma / whitespace separated). */
export function parseUsernames(input: string): string[] {
  return input
    .split(/[\s,;]+/)
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
}

const MD5_SHIFTS = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
] as const;

/** Round constants: floor(2^32 * abs(sin(i + 1))). */
const MD5_K = (() => {
  const table = new Uint32Array(64);
  for (let i = 0; i < 64; i += 1) {
    table[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }
  return table;
})();

/** Encodes a JS string as UTF-8 bytes without relying on TextEncoder. */
function utf8Encode(text: string): Uint8Array {
  const bytes: number[] = [];

  for (let i = 0; i < text.length; i += 1) {
    let code = text.charCodeAt(i);

    // Combine surrogate pairs into a single code point.
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i += 1;
      }
    }

    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }

  return Uint8Array.from(bytes);
}

/** Compact, dependency-free MD5 (RFC 1321) returning the raw 16-byte digest. */
function md5(input: Uint8Array): Uint8Array {
  const originalLength = input.length;
  // Smallest multiple of 64 that leaves room for the 0x80 marker and 8-byte length.
  const paddedLength = (((originalLength + 8) >> 6) + 1) << 6;

  const buffer = new Uint8Array(paddedLength);
  buffer.set(input);
  buffer[originalLength] = 0x80;

  const bitLength = originalLength * 8;
  const view = new DataView(buffer.buffer);
  view.setUint32(paddedLength - 8, bitLength >>> 0, true);
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 0x100000000), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const words = new Uint32Array(16);

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      words[i] = view.getUint32(offset + i * 4, true);
    }

    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let i = 0; i < 64; i += 1) {
      let f: number;
      let g: number;

      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }

      const sum = (a + f + MD5_K[i] + words[g]) >>> 0;
      const rotated = ((sum << MD5_SHIFTS[i]) | (sum >>> (32 - MD5_SHIFTS[i]))) >>> 0;

      a = d;
      d = c;
      c = b;
      b = (b + rotated) >>> 0;
    }

    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }

  const digest = new Uint8Array(16);
  const outView = new DataView(digest.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return digest;
}

function bytesToUuid(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Minecraft Java offline-mode UUID: nameUUIDFromBytes("OfflinePlayer:" + username).
 * MD5 digest with version 3 and RFC 4122 variant bits applied.
 */
export function generateOfflineUuid(username: string): string {
  const bytes = md5(utf8Encode(`OfflinePlayer:${username}`));

  // Version 3 (name-based MD5).
  bytes[6] = (bytes[6] & 0x0f) | 0x30;
  // RFC 4122 variant (10xx).
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  return bytesToUuid(bytes);
}

export function buildWhitelistJson(entries: WhitelistEntry[]): string {
  return JSON.stringify(
    entries.map((entry) => ({ uuid: entry.uuid, name: entry.name })),
    null,
    2,
  );
}

export function buildOpsJson(entries: OpsEntry[]): string {
  return JSON.stringify(
    entries.map((entry) => ({
      uuid: entry.uuid,
      name: entry.name,
      level: entry.level,
      bypassesPlayerLimit: entry.bypassesPlayerLimit,
    })),
    null,
    2,
  );
}
