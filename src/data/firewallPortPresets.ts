import type { FirewallProtocol } from '../utils/firewallPortGenerator';

export type FirewallGameId =
  | 'minecraft'
  | 'valheim'
  | 'project-zomboid'
  | 'rust'
  | 'palworld'
  | 'enshrouded'
  | 'v-rising'
  | '7-days-to-die'
  | 'kenshi'
  | 'custom';

export type FirewallRuleNameKey =
  | 'java'
  | 'bedrock'
  | 'rcon'
  | 'kenshiRcon'
  | 'query'
  | 'valheimGame'
  | 'valheimRpc'
  | 'game'
  | 'gameTcp'
  | 'directSteam'
  | 'zomboidRcon'
  | 'vRisingRcon'
  | 'rustPlus'
  | 'restApi'
  | 'telnet'
  | 'webDashboard'
  | 'kenshiWebAdmin'
  | 'custom';

export interface FirewallPresetRule {
  key: FirewallRuleNameKey;
  ports: string;
  protocol: FirewallProtocol;
  enabled: boolean;
}

export interface FirewallGamePreset {
  id: FirewallGameId;
  rules: FirewallPresetRule[];
}

export const FIREWALL_PORT_PRESETS: readonly FirewallGamePreset[] = [
  {
    id: 'minecraft',
    rules: [
      { key: 'java', ports: '25565', protocol: 'tcp', enabled: true },
      { key: 'bedrock', ports: '19132', protocol: 'udp', enabled: false },
      { key: 'rcon', ports: '25575', protocol: 'tcp', enabled: false },
      { key: 'query', ports: '25565', protocol: 'udp', enabled: false },
    ],
  },
  {
    id: 'valheim',
    rules: [
      { key: 'valheimGame', ports: '2456-2457', protocol: 'udp', enabled: true },
      { key: 'valheimRpc', ports: '2458', protocol: 'udp', enabled: false },
    ],
  },
  {
    id: 'project-zomboid',
    rules: [
      { key: 'game', ports: '16261', protocol: 'udp', enabled: true },
      { key: 'directSteam', ports: '16262', protocol: 'udp', enabled: true },
      { key: 'zomboidRcon', ports: '27015', protocol: 'tcp', enabled: false },
    ],
  },
  {
    id: 'rust',
    rules: [
      { key: 'game', ports: '28015', protocol: 'udp', enabled: true },
      { key: 'query', ports: '28017', protocol: 'udp', enabled: true },
      { key: 'rcon', ports: '28016', protocol: 'tcp', enabled: false },
      { key: 'rustPlus', ports: '28082', protocol: 'tcp', enabled: false },
    ],
  },
  {
    id: 'palworld',
    rules: [
      { key: 'game', ports: '8211', protocol: 'udp', enabled: true },
      { key: 'query', ports: '27015', protocol: 'udp', enabled: false },
      { key: 'rcon', ports: '25575', protocol: 'tcp', enabled: false },
      { key: 'restApi', ports: '8212', protocol: 'tcp', enabled: false },
    ],
  },
  {
    id: 'enshrouded',
    rules: [{ key: 'query', ports: '15637', protocol: 'udp', enabled: true }],
  },
  {
    id: 'v-rising',
    rules: [
      { key: 'game', ports: '9876', protocol: 'udp', enabled: true },
      { key: 'query', ports: '9877', protocol: 'udp', enabled: true },
      { key: 'vRisingRcon', ports: '25575', protocol: 'tcp', enabled: false },
    ],
  },
  {
    id: '7-days-to-die',
    rules: [
      { key: 'game', ports: '26900', protocol: 'both', enabled: true },
      { key: 'query', ports: '26901-26903', protocol: 'udp', enabled: true },
      { key: 'telnet', ports: '8081', protocol: 'tcp', enabled: false },
      { key: 'webDashboard', ports: '8080', protocol: 'tcp', enabled: false },
    ],
  },
  {
    id: 'kenshi',
    rules: [
      { key: 'game', ports: '27015', protocol: 'udp', enabled: true },
      { key: 'gameTcp', ports: '27015', protocol: 'tcp', enabled: false },
      { key: 'kenshiRcon', ports: '27020', protocol: 'tcp', enabled: false },
      { key: 'kenshiWebAdmin', ports: '8080', protocol: 'tcp', enabled: false },
    ],
  },
  {
    id: 'custom',
    rules: [{ key: 'custom', ports: '25565', protocol: 'tcp', enabled: true }],
  },
];

export function getFirewallPreset(id: FirewallGameId): FirewallGamePreset {
  return FIREWALL_PORT_PRESETS.find((preset) => preset.id === id) ?? FIREWALL_PORT_PRESETS[0];
}
