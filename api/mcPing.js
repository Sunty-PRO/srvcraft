import net from 'node:net';

const PROTOCOL_VERSION = 760; // 1.20.4 (any modern protocol works for SLP)
const TIMEOUT_MS = 3000;
const MAX_PACKET_SIZE = 2 * 1024 * 1024;

export function encodeVarInt(value) {
  const bytes = [];
  let remaining = value >>> 0;
  do {
    let byte = remaining & 0x7f;
    remaining >>>= 7;
    if (remaining !== 0) byte |= 0x80;
    bytes.push(byte);
  } while (remaining !== 0);
  return Buffer.from(bytes);
}

/**
 * Read a VarInt from buffer[offset..]. Returns null when more bytes are needed,
 * { invalid: true } for malformed input, or { value, bytes } on success.
 */
function readVarInt(buffer, offset = 0) {
  let value = 0;
  let shift = 0;
  let position = offset;

  while (position < buffer.length) {
    const byte = buffer[position];
    position += 1;
    value += (byte & 0x7f) * 2 ** shift;
    if ((byte & 0x80) === 0) {
      return { value, bytes: position - offset };
    }
    shift += 7;
    if (shift > 35) return { invalid: true };
  }

  return null;
}

function buildHandshakePacket(host, port) {
  const hostBuffer = Buffer.from(host, 'utf8');
  const portBuffer = Buffer.alloc(2);
  portBuffer.writeUInt16BE(port, 0);

  const payload = Buffer.concat([
    encodeVarInt(0x00), // packet ID: handshake
    encodeVarInt(PROTOCOL_VERSION),
    encodeVarInt(hostBuffer.length),
    hostBuffer,
    portBuffer,
    encodeVarInt(1), // next state: status
  ]);

  return Buffer.concat([encodeVarInt(payload.length), payload]);
}

const STATUS_REQUEST_PACKET = Buffer.from([0x01, 0x00]); // length 1, packet ID 0x00

function flattenDescription(component) {
  if (typeof component === 'string') return component;
  if (Array.isArray(component)) return component.map(flattenDescription).join('');
  if (component && typeof component === 'object') {
    let text = '';
    if (typeof component.text === 'string') text += component.text;
    if (Array.isArray(component.extra)) {
      text += component.extra.map(flattenDescription).join('');
    }
    return text;
  }
  return '';
}

function stripFormatting(text) {
  // Remove legacy § color/formatting codes (including §x hex prefix markers).
  return text.replace(/\u00a7[xX]/g, '').replace(/\u00a7[0-9a-fk-or]/gi, '');
}

function parseStatusJson(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (!data.version || typeof data.version !== 'object') return null;
  if (!data.players || typeof data.players !== 'object') return null;

  const version = typeof data.version.name === 'string' ? data.version.name : null;
  const playersOnline =
    typeof data.players.online === 'number' && Number.isFinite(data.players.online)
      ? data.players.online
      : null;
  const playersMax =
    typeof data.players.max === 'number' && Number.isFinite(data.players.max)
      ? data.players.max
      : null;

  const rawMotd = stripFormatting(flattenDescription(data.description)).trim();
  const motd = rawMotd.length > 0 ? rawMotd : null;

  return { version, playersOnline, playersMax, motd };
}

/**
 * Checks a Minecraft Java server via TCP + Server List Ping.
 * Never rejects; network/protocol failures resolve to an offline result.
 *
 * @param {string} ip validated public IP to connect to
 * @param {string} host original hostname used in the SLP handshake
 * @param {number} port TCP port (1-65535)
 */
export function checkMinecraftServer(ip, host, port) {
  const result = {
    online: false,
    portOpen: false,
    host,
    port,
    latencyMs: null,
    version: null,
    playersOnline: null,
    playersMax: null,
    motd: null,
  };

  return new Promise((resolve) => {
    let settled = false;
    let socket;
    let buffer = Buffer.alloc(0);
    let timer;
    const startedAt = process.hrtime.bigint();

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (socket) {
        socket.removeAllListeners();
        socket.destroy();
      }
      resolve(result);
    };

    try {
      socket = net.createConnection({ host: ip, port });
    } catch {
      finish();
      return;
    }

    timer = setTimeout(finish, TIMEOUT_MS);

    socket.on('connect', () => {
      if (settled) return;
      result.portOpen = true;
      const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      result.latencyMs = Math.max(0, Math.round(elapsedMs));

      try {
        const handshake = buildHandshakePacket(host, port);
        socket.write(Buffer.concat([handshake, STATUS_REQUEST_PACKET]));
      } catch {
        finish();
      }
    });

    socket.on('data', (chunk) => {
      if (settled) return;
      buffer = buffer.length === 0 ? chunk : Buffer.concat([buffer, chunk]);

      if (buffer.length > MAX_PACKET_SIZE) {
        finish();
        return;
      }

      while (buffer.length > 0) {
        const lengthInfo = readVarInt(buffer, 0);
        if (!lengthInfo) return; // wait for more data
        if (lengthInfo.invalid || lengthInfo.value <= 0 || lengthInfo.value > MAX_PACKET_SIZE) {
          finish();
          return;
        }

        const packetEnd = lengthInfo.bytes + lengthInfo.value;
        if (buffer.length < packetEnd) return; // wait for full packet

        const packet = buffer.subarray(lengthInfo.bytes, packetEnd);
        buffer = buffer.subarray(packetEnd);

        const idInfo = readVarInt(packet, 0);
        if (!idInfo || idInfo.invalid) {
          finish();
          return;
        }

        // We only care about the status response (packet ID 0x00).
        if (idInfo.value !== 0x00) continue;

        const strInfo = readVarInt(packet, idInfo.bytes);
        if (!strInfo || strInfo.invalid) {
          finish();
          return;
        }

        const strStart = idInfo.bytes + strInfo.bytes;
        const strLength = strInfo.value;
        if (strLength < 0 || strStart + strLength > packet.length) {
          finish();
          return;
        }

        try {
          const jsonString = packet.subarray(strStart, strStart + strLength).toString('utf8');
          const data = JSON.parse(jsonString);
          const parsed = parseStatusJson(data);
          if (parsed) {
            result.online = true;
            result.version = parsed.version;
            result.playersOnline = parsed.playersOnline;
            result.playersMax = parsed.playersMax;
            result.motd = parsed.motd;
          }
        } catch {
          // Invalid JSON or non-Minecraft service: keep portOpen=true, online=false.
        }

        finish();
        return;
      }
    });

    socket.on('error', () => finish());
    socket.on('close', () => finish());
    socket.on('timeout', () => finish());
  });
}
