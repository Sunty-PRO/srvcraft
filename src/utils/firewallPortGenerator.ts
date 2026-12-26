import { buildAttributionLine } from './attribution';

export type FirewallProtocol = 'tcp' | 'udp' | 'both';

export interface ParsedPortSpec {
  start: number;
  end: number;
  text: string;
}

export interface ActivePortRule {
  name: string;
  ports: ParsedPortSpec;
  protocol: FirewallProtocol;
}

export interface RouterRow {
  name: string;
  externalPort: string;
  internalPort: string;
  protocol: FirewallProtocol;
  lanIp: string;
}

export interface RouterTableLabels {
  name: string;
  externalPort: string;
  internalPort: string;
  protocol: string;
  lanIp: string;
  protocols: Record<FirewallProtocol, string>;
}

export const DEFAULT_LAN_IP = '192.168.1.100';

export function parsePortSpec(raw: string): ParsedPortSpec | null {
  const value = raw.trim().replace(/\s+/g, '');
  if (!value) return null;

  const single = /^(\d{1,5})$/.exec(value);
  if (single) {
    const port = Number(single[1]);
    if (port < 1 || port > 65535) return null;
    return { start: port, end: port, text: String(port) };
  }

  const range = /^(\d{1,5})-(\d{1,5})$/.exec(value);
  if (!range) return null;

  const start = Number(range[1]);
  const end = Number(range[2]);
  if (start < 1 || end > 65535 || start > end) return null;
  if (start === end) return { start, end, text: String(start) };

  return { start, end, text: `${start}-${end}` };
}

export function sanitizePortInput(raw: string): string {
  const cleaned = raw.replace(/[^\d-]/g, '');
  const dashIndex = cleaned.indexOf('-');
  if (dashIndex === -1) return cleaned.slice(0, 5);

  const start = cleaned.slice(0, dashIndex).replace(/-/g, '').slice(0, 5);
  const end = cleaned
    .slice(dashIndex + 1)
    .replace(/-/g, '')
    .slice(0, 5);

  return start || end ? `${start}-${end}` : '';
}

export function sanitizeIpInput(raw: string): string {
  return raw.replace(/[^\d.]/g, '').slice(0, 15);
}

export function isValidIpv4(value: string): boolean {
  const parts = value.trim().split('.');
  if (parts.length !== 4) return false;

  return parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

export function cleanRuleName(raw: string): string {
  return raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function protocolsFor(protocol: FirewallProtocol): ('tcp' | 'udp')[] {
  if (protocol === 'both') return ['tcp', 'udp'];
  return [protocol];
}

function escapePowerShell(value: string): string {
  return value.replace(/'/g, "''");
}

function escapeShellSingle(value: string): string {
  return value.replace(/'/g, "'\\''");
}

function portRangeWithColon(ports: ParsedPortSpec): string {
  return ports.start === ports.end ? String(ports.start) : `${ports.start}:${ports.end}`;
}

export function generatePowerShellRules(rules: ActivePortRule[], toolUrl?: string): string {
  const lines: string[] = [buildAttributionLine('#', toolUrl)];

  rules.forEach((rule) => {
    lines.push('');
    lines.push(`# ${rule.name}`);

    protocolsFor(rule.protocol).forEach((protocol) => {
      const proto = protocol.toUpperCase();
      const displayName = `${rule.name} (${proto} ${rule.ports.text})`;
      lines.push(
        `New-NetFirewallRule -DisplayName '${escapePowerShell(displayName)}' -Direction Inbound -Action Allow -Protocol ${proto} -LocalPort ${rule.ports.text}`,
      );
    });
  });

  return lines.join('\n');
}

export function generateUfwRules(rules: ActivePortRule[], toolUrl?: string): string {
  const lines: string[] = [buildAttributionLine('#', toolUrl)];

  if (rules.length > 0) lines.push('');

  rules.forEach((rule, index) => {
    if (index > 0) lines.push('');
    lines.push(`# ${rule.name}`);

    const portSpec = portRangeWithColon(rule.ports);
    protocolsFor(rule.protocol).forEach((protocol) => {
      lines.push(
        `sudo ufw allow ${portSpec}/${protocol} comment '${escapeShellSingle(rule.name)}'`,
      );
    });
  });

  if (rules.length > 0) lines.push('');
  lines.push('sudo ufw reload');

  return lines.join('\n');
}

export function generateFirewalldRules(rules: ActivePortRule[], toolUrl?: string): string {
  const lines: string[] = [buildAttributionLine('#', toolUrl)];

  if (rules.length > 0) lines.push('');

  rules.forEach((rule, index) => {
    if (index > 0) lines.push('');
    lines.push(`# ${rule.name}`);

    protocolsFor(rule.protocol).forEach((protocol) => {
      lines.push(`sudo firewall-cmd --permanent --add-port=${rule.ports.text}/${protocol}`);
    });
  });

  if (rules.length > 0) lines.push('');
  lines.push('sudo firewall-cmd --reload');

  return lines.join('\n');
}

export function generateIptablesRules(rules: ActivePortRule[], toolUrl?: string): string {
  const lines: string[] = [buildAttributionLine('#', toolUrl)];

  if (rules.length > 0) lines.push('');

  rules.forEach((rule, index) => {
    if (index > 0) lines.push('');
    lines.push(`# ${rule.name}`);

    const portSpec = portRangeWithColon(rule.ports);
    protocolsFor(rule.protocol).forEach((protocol) => {
      lines.push(`sudo iptables -A INPUT -p ${protocol} --dport ${portSpec} -j ACCEPT`);
    });
  });

  return lines.join('\n');
}

export function generateRouterRows(rules: ActivePortRule[], lanIp: string): RouterRow[] {
  return rules.map((rule) => ({
    name: rule.name,
    externalPort: rule.ports.text,
    internalPort: rule.ports.text,
    protocol: rule.protocol,
    lanIp,
  }));
}

export function serializeRouterTable(rows: RouterRow[], labels: RouterTableLabels): string {
  const header = [
    labels.name,
    labels.externalPort,
    labels.internalPort,
    labels.protocol,
    labels.lanIp,
  ].join('\t');

  const body = rows.map((row) =>
    [
      row.name,
      row.externalPort,
      row.internalPort,
      labels.protocols[row.protocol],
      row.lanIp,
    ].join('\t'),
  );

  return [header, ...body].join('\n');
}
