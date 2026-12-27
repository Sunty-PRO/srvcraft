import type { ConfigField, ConfigSchema, ConfigValue } from '../types/configSchema';
import { addHashAttribution, buildAttributionLine } from './attribution';

type ConfigValues = Record<string, ConfigValue>;

function resolveValue(field: ConfigField, values: Record<string, ConfigValue | undefined>): ConfigValue {
  const value = values[field.key];
  return value === undefined ? field.default : value;
}

function formatValue(field: ConfigField, value: ConfigValue): string {
  if (field.type === 'boolean') {
    return value === true || value === 'true' ? 'true' : 'false';
  }

  if (field.type === 'number') {
    const numeric = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(numeric) ? String(numeric) : String(field.default);
  }

  return String(value);
}

function matchesDefault(field: ConfigField, value: ConfigValue): boolean {
  if (field.type === 'boolean') {
    const actual = value === true || value === 'true';
    const expected = field.default === true || field.default === 'true';
    return actual === expected;
  }

  if (field.type === 'number') {
    const actual = typeof value === 'number' ? value : Number(value);
    const expected = typeof field.default === 'number' ? field.default : Number(field.default);
    return Number.isFinite(actual) && actual === expected;
  }

  return String(value) === String(field.default);
}

function clampNumber(field: ConfigField, value: number): number {
  let next = value;
  if (field.min !== undefined) next = Math.max(field.min, next);
  if (field.max !== undefined) next = Math.min(field.max, next);
  return next;
}

function parseQueryValue(field: ConfigField, raw: string): ConfigValue {
  switch (field.type) {
    case 'boolean':
      if (raw === 'true') return true;
      if (raw === 'false') return false;
      return field.default;

    case 'number': {
      if (raw.trim() === '') return field.default;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) return field.default;
      return clampNumber(field, parsed);
    }

    case 'select': {
      if (field.options && field.options.length > 0) {
        const isKnown = field.options.some((option) => option.value === raw);
        return isKnown ? raw : field.default;
      }
      return raw;
    }

    case 'string':
    default:
      return raw;
  }
}

function formatHeaderComment(headerComment: string): string[] {
  return headerComment
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => (line.startsWith('#') ? line : `# ${line}`));
}

export function getDefaultValues(schema: ConfigSchema): ConfigValues {
  const values: ConfigValues = {};
  for (const field of schema.fields) {
    values[field.key] = field.default;
  }
  return values;
}

function formatPalworldValue(field: ConfigField, value: ConfigValue): string {
  if (field.type === 'boolean') {
    return value === true || value === 'true' ? 'True' : 'False';
  }

  if (field.type === 'number') {
    const numeric = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(numeric) ? String(numeric) : String(field.default);
  }

  if (field.type === 'string') {
    if (field.raw) return String(value);
    const text = String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    return `"${text}"`;
  }

  return String(value);
}

function formatRustValue(field: ConfigField, value: ConfigValue): string {
  if (field.type === 'boolean') {
    return value === true || value === 'true' ? 'true' : 'false';
  }

  if (field.type === 'number') {
    const numeric = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(numeric) ? String(numeric) : String(field.default);
  }

  if (field.type === 'string' || field.type === 'select') {
    return `"${String(value)}"`;
  }

  return String(value);
}

export function serializeConfig(
  schema: ConfigSchema,
  values: ConfigValues,
  toolUrl?: string,
): string {
  if (schema.format === 'rust-cfg') {
    const lines: string[] = [buildAttributionLine('#', toolUrl)];

    if (schema.headerComment) {
      lines.push(...formatHeaderComment(schema.headerComment));
    }

    for (const field of schema.fields) {
      const value = resolveValue(field, values);
      lines.push(`${field.key} ${formatRustValue(field, value)}`);
    }

    return `${lines.join('\n')}\n`;
  }

  if (schema.format === 'palworld-ini') {
    const settings = schema.fields
      .map((field) => {
        const value = resolveValue(field, values);
        return `${field.key}=${formatPalworldValue(field, value)}`;
      })
      .join(',');

    return addHashAttribution(
      `[/Script/Pal.PalGameWorldSettings]\nOptionSettings=(${settings})\n`,
      toolUrl,
    );
  }

  const lines: string[] = [buildAttributionLine('#', toolUrl)];

  if (schema.headerComment) {
    lines.push(...formatHeaderComment(schema.headerComment));
  }

  for (const field of schema.fields) {
    const value = resolveValue(field, values);
    lines.push(`${field.key}=${formatValue(field, value)}`);
  }

  return `${lines.join('\n')}\n`;
}

export function encodeValuesToQuery(schema: ConfigSchema, values: ConfigValues): string {
  const params = new URLSearchParams();

  for (const field of schema.fields) {
    const value = resolveValue(field, values);
    if (matchesDefault(field, value)) continue;
    params.set(field.key, formatValue(field, value));
  }

  return params.toString();
}

export function decodeValuesFromQuery(schema: ConfigSchema, search: string): ConfigValues {
  const values = getDefaultValues(schema);
  const params = new URLSearchParams(search);

  for (const field of schema.fields) {
    if (!params.has(field.key)) continue;
    const raw = params.get(field.key);
    values[field.key] = parseQueryValue(field, raw ?? '');
  }

  return values;
}
