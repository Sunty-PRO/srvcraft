import dns from 'node:dns';
import net from 'node:net';

const BLOCKED_ERROR = 'Blocked private or invalid IP address';

const HOSTNAME_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

/**
 * Parse an IPv4 dotted-quad string into 4 octets, or return null.
 */
function parseIPv4(address) {
  const parts = address.split('.');
  if (parts.length !== 4) return null;
  const octets = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    octets.push(value);
  }
  return octets;
}

/**
 * Parse an IPv6 string (including compressed and IPv4-embedded forms) into 16 bytes.
 */
function parseIPv6(address) {
  if (address.includes('%')) return null; // reject zone identifiers
  let input = address.toLowerCase();

  // Convert a trailing embedded IPv4 part (e.g. ::ffff:127.0.0.1) into two hex groups.
  const lastColon = input.lastIndexOf(':');
  if (lastColon !== -1 && input.slice(lastColon + 1).includes('.')) {
    const v4 = parseIPv4(input.slice(lastColon + 1));
    if (!v4) return null;
    const high = ((v4[0] << 8) | v4[1]).toString(16);
    const low = ((v4[2] << 8) | v4[3]).toString(16);
    input = `${input.slice(0, lastColon + 1)}${high}:${low}`;
  }

  const halves = input.split('::');
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];

  const parseGroups = (groups) => {
    const result = [];
    for (const group of groups) {
      if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
      result.push(parseInt(group, 16));
    }
    return result;
  };

  const leftGroups = parseGroups(left);
  const rightGroups = parseGroups(right);
  if (!leftGroups || !rightGroups) return null;

  let groups;
  if (halves.length === 2) {
    const missing = 8 - leftGroups.length - rightGroups.length;
    if (missing < 1) return null;
    groups = [...leftGroups, ...new Array(missing).fill(0), ...rightGroups];
  } else {
    if (leftGroups.length !== 8) return null;
    groups = leftGroups;
  }

  const bytes = new Uint8Array(16);
  for (let i = 0; i < 8; i += 1) {
    bytes[i * 2] = (groups[i] >> 8) & 0xff;
    bytes[i * 2 + 1] = groups[i] & 0xff;
  }
  return bytes;
}

function isPrivateIPv4(octets) {
  const [a, b, c] = octets;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 (IETF protocol assignments)
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 (documentation)
  if (a === 192 && b === 88 && c === 99) return true; // 192.88.99.0/24 (6to4 relay, deprecated)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmarking)
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 (documentation)
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 (documentation)
  if (a >= 224) return true; // multicast + reserved + broadcast

  return false;
}

function isPrivateIPv6(bytes) {
  // ::/128 (unspecified) and ::1/128 (loopback)
  let allZeroExceptLast = true;
  for (let i = 0; i < 15; i += 1) {
    if (bytes[i] !== 0) {
      allZeroExceptLast = false;
      break;
    }
  }
  if (allZeroExceptLast && (bytes[15] === 0 || bytes[15] === 1)) return true;

  // fc00::/7 (unique local)
  if ((bytes[0] & 0xfe) === 0xfc) return true;

  // fe80::/10 (link-local)
  if (bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80) return true;

  // ff00::/8 (multicast)
  if (bytes[0] === 0xff) return true;

  // 2001:db8::/32 (documentation)
  if (bytes[0] === 0x20 && bytes[1] === 0x01 && bytes[2] === 0x0d && bytes[3] === 0xb8) {
    return true;
  }

  const embeddedIPv4 = [bytes[12], bytes[13], bytes[14], bytes[15]];

  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  const isIPv4Mapped =
    bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 0 && bytes[3] === 0 &&
    bytes[4] === 0 && bytes[5] === 0 && bytes[6] === 0 && bytes[7] === 0 &&
    bytes[8] === 0 && bytes[9] === 0 && bytes[10] === 0xff && bytes[11] === 0xff;
  if (isIPv4Mapped) return isPrivateIPv4(embeddedIPv4);

  // ::/96 (IPv4-compatible, deprecated)
  let isIPv4Compatible = true;
  for (let i = 0; i < 12; i += 1) {
    if (bytes[i] !== 0) {
      isIPv4Compatible = false;
      break;
    }
  }
  if (isIPv4Compatible) return true;

  // 64:ff9b::/96 (NAT64 well-known prefix)
  if (
    bytes[0] === 0x00 && bytes[1] === 0x64 && bytes[2] === 0xff && bytes[3] === 0x9b &&
    bytes[4] === 0 && bytes[5] === 0 && bytes[6] === 0 && bytes[7] === 0 &&
    bytes[8] === 0 && bytes[9] === 0 && bytes[10] === 0 && bytes[11] === 0
  ) {
    return isPrivateIPv4(embeddedIPv4);
  }

  // 2002::/16 (6to4 embeds IPv4 in bytes 2..5)
  if (bytes[0] === 0x20 && bytes[1] === 0x02) {
    return isPrivateIPv4([bytes[2], bytes[3], bytes[4], bytes[5]]);
  }

  return false;
}

function isPrivateOrReservedIP(address) {
  const family = net.isIP(address);
  if (family === 4) {
    const octets = parseIPv4(address);
    return !octets || isPrivateIPv4(octets);
  }
  if (family === 6) {
    const bytes = parseIPv6(address);
    return !bytes || isPrivateIPv6(bytes);
  }
  return true;
}

function normalizeHostname(host) {
  if (typeof host !== 'string') throw new Error(BLOCKED_ERROR);

  let hostname = host.trim();
  if (!hostname || hostname.length > 254) throw new Error(BLOCKED_ERROR);
  if (hostname.endsWith('.')) hostname = hostname.slice(0, -1);
  if (!hostname || hostname.length > 253) throw new Error(BLOCKED_ERROR);

  // Reject whitespace, control characters, brackets, schemes, paths, etc.
  if (!/^[a-z0-9.:-]+$/i.test(hostname)) throw new Error(BLOCKED_ERROR);

  if (net.isIP(hostname) !== 0) return hostname;

  // Basic hostname validation (also allows single-label names like "localhost",
  // which are still subject to the resolved-IP check below).
  const labels = hostname.split('.');
  for (const label of labels) {
    if (!HOSTNAME_LABEL_RE.test(label)) throw new Error(BLOCKED_ERROR);
  }

  return hostname;
}

/**
 * Validates a user-supplied host, resolves it via DNS and rejects private/reserved IPs.
 * Returns a single validated public IP address.
 *
 * @param {string} host
 * @returns {Promise<string>}
 */
export async function resolveAndValidateHost(host) {
  let hostname;
  try {
    hostname = normalizeHostname(host);
  } catch {
    throw new Error(BLOCKED_ERROR);
  }

  // Raw IP literal (IPv4 or IPv6)
  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIP(hostname)) {
      throw new Error(BLOCKED_ERROR);
    }
    return hostname;
  }

  let records;
  try {
    records = await dns.promises.lookup(hostname, { all: true });
  } catch {
    throw new Error('Could not resolve host');
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error('Could not resolve host');
  }

  // Block if ANY resolved address is private/reserved (blocks mixed DNS answers).
  for (const record of records) {
    if (!record || typeof record.address !== 'string' || isPrivateOrReservedIP(record.address)) {
      throw new Error(BLOCKED_ERROR);
    }
  }

  // Prefer IPv4 for widest game-server compatibility.
  const ipv4 = records.find((record) => net.isIP(record.address) === 4);
  return (ipv4 ?? records[0]).address;
}

export const __private = { isPrivateOrReservedIP, parseIPv6, parseIPv4 };
