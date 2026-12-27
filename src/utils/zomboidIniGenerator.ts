import { buildAttributionLine } from './attribution';

export interface ZomboidModEntry {
  id: string;
  workshopId: string;
  modId: string;
  mapFolder?: string;
}

export type ZomboidAntiCheatMode = 1 | 2 | 3 | 4;

export interface ZomboidIniConfig {
  // Core & Network
  PublicName: string;
  PublicDescription: string;
  Public: boolean;
  Open: boolean;
  Password: string;
  MaxPlayers: number;
  DefaultPort: number;
  UDPPort: number;
  RCONPort: number;
  RCONPassword: string;
  PauseEmpty: boolean;
  GlobalChat: boolean;
  VoiceEnable: boolean;

  // PvP & Combat
  PVP: boolean;
  SafetySystem: boolean;
  ShowSafety: boolean;
  SafetyToggleTimer: number;
  SafetyCooldownTimer: number;
  PVPMeleeDamageModifier: number;
  PVPFirearmDamageModifier: number;
  NoFire: boolean;

  // Safehouses & Factions
  PlayerSafehouse: boolean;
  AdminSafehouse: boolean;
  SafehouseAllowTrepass: boolean;
  SafehouseAllowFire: boolean;
  SafehouseAllowLoot: boolean;
  SafehouseAllowRespawn: boolean;
  SafehouseDaySurvivedToClaim: number;
  SafeHouseRemovalTime: number;
  Faction: boolean;
  FactionDaySurvivedToCreate: number;

  // World & Gameplay
  ResetID: string;
  SleepAllowed: boolean;
  SleepNeeded: boolean;
  DropOffWhiteListAfterDeath: boolean;

  // Anti-Cheat (Build 42)
  AntiCheatSafety: ZomboidAntiCheatMode;
  AntiCheatSpeed: ZomboidAntiCheatMode;
  AntiCheatNoClip: ZomboidAntiCheatMode;
  AntiCheatHit: ZomboidAntiCheatMode;
  AntiCheatPacketException: ZomboidAntiCheatMode;
  AntiCheatPermission: ZomboidAntiCheatMode;
  AntiCheatXP: ZomboidAntiCheatMode;
  AntiCheatSafeHouse: ZomboidAntiCheatMode;
  AntiCheatPlayer: ZomboidAntiCheatMode;
  AntiCheatChecksum: ZomboidAntiCheatMode;
  DoLuaChecksum: boolean;

  // Workshop & Mods
  mods: ZomboidModEntry[];
  customMaps: string[];
}

export type ZomboidPresetId = 'coop' | 'pvp' | 'rp';

export interface ZomboidPreset {
  id: ZomboidPresetId;
  values: Partial<ZomboidIniConfig>;
}

export const ZOMBOID_CONFIG_DEFAULTS: ZomboidIniConfig = {
  PublicName: 'SrvCraft Zomboid',
  PublicDescription: 'Dedicated Survival Server',
  Public: true,
  Open: true,
  Password: '',
  MaxPlayers: 16,
  DefaultPort: 16261,
  UDPPort: 16262,
  RCONPort: 27015,
  RCONPassword: '',
  PauseEmpty: true,
  GlobalChat: true,
  VoiceEnable: true,

  PVP: false,
  SafetySystem: true,
  ShowSafety: true,
  SafetyToggleTimer: 2,
  SafetyCooldownTimer: 3,
  PVPMeleeDamageModifier: 30,
  PVPFirearmDamageModifier: 50,
  NoFire: false,

  PlayerSafehouse: true,
  AdminSafehouse: false,
  SafehouseAllowTrepass: false,
  SafehouseAllowFire: false,
  SafehouseAllowLoot: false,
  SafehouseAllowRespawn: true,
  SafehouseDaySurvivedToClaim: 0,
  SafeHouseRemovalTime: 144,
  Faction: true,
  FactionDaySurvivedToCreate: 0,

  ResetID: '',
  SleepAllowed: false,
  SleepNeeded: false,
  DropOffWhiteListAfterDeath: false,

  AntiCheatSafety: 2,
  AntiCheatSpeed: 2,
  AntiCheatNoClip: 4,
  AntiCheatHit: 2,
  AntiCheatPacketException: 4,
  AntiCheatPermission: 2,
  AntiCheatXP: 2,
  AntiCheatSafeHouse: 2,
  AntiCheatPlayer: 2,
  AntiCheatChecksum: 2,
  DoLuaChecksum: false,

  mods: [],
  customMaps: [],
};

export const ZOMBOID_PRESETS: Record<ZomboidPresetId, ZomboidPreset> = {
  coop: {
    id: 'coop',
    values: {
      MaxPlayers: 8,
      PVP: false,
      PlayerSafehouse: true,
      SafehouseDaySurvivedToClaim: 0,
      PauseEmpty: true,
      SleepAllowed: true,
    },
  },
  pvp: {
    id: 'pvp',
    values: {
      MaxPlayers: 32,
      PVP: true,
      SafetySystem: true,
      PlayerSafehouse: true,
      SafehouseDaySurvivedToClaim: 3,
      SafehouseAllowTrepass: true,
      NoFire: false,
    },
  },
  rp: {
    id: 'rp',
    values: {
      MaxPlayers: 48,
      PVP: true,
      SafetySystem: true,
      GlobalChat: false,
      VoiceEnable: true,
      PlayerSafehouse: true,
      Faction: true,
      SleepAllowed: false,
    },
  },
};

const BASE_MAP = 'Muldraugh, KY';

export function extractWorkshopId(raw: string): string {
  const value = raw.trim();
  if (value === '') return '';

  if (/^\d+$/.test(value)) return value;

  const idParam = value.match(/[?&]id=(\d+)/i);
  if (idParam) return idParam[1];

  const looseParam = value.match(/\bid=(\d+)/i);
  if (looseParam) return looseParam[1];

  const pathDigits = value.match(/\/(\d{5,})(?:[/?#]|$)/);
  if (pathDigits) return pathDigits[1];

  return '';
}

export function parseBulkWorkshopInput(text: string): string[] {
  const ids = new Set<string>();

  for (const token of text.split(/[\s,;]+/)) {
    const id = extractWorkshopId(token);
    if (id !== '') ids.add(id);
  }

  return Array.from(ids);
}

function clampInt(value: number, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampAntiCheatMode(value: number, fallback: ZomboidAntiCheatMode): ZomboidAntiCheatMode {
  const resolved = Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(4, Math.max(1, resolved)) as ZomboidAntiCheatMode;
}

function sanitizeLine(value: string): string {
  return String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function sanitizeListToken(value: string): string {
  return sanitizeLine(value).replace(/;/g, ' ').trim();
}

function formatBool(value: boolean, fallback: boolean): string {
  const resolved = typeof value === 'boolean' ? value : fallback;
  return resolved ? 'true' : 'false';
}

export function generateServerTestIni(cfg: ZomboidIniConfig, toolUrl?: string): string {
  const d = ZOMBOID_CONFIG_DEFAULTS;
  const mods = Array.isArray(cfg.mods) ? cfg.mods : [];
  const customMaps = Array.isArray(cfg.customMaps) ? cfg.customMaps : [];

  const workshopIds: string[] = [];
  const workshopSeen = new Set<string>();
  const modIds: string[] = [];
  const modSeen = new Set<string>();
  const maps: string[] = [];
  const mapSeen = new Set<string>();

  const addUnique = (list: string[], seen: Set<string>, value: string): void => {
    const cleaned = sanitizeListToken(value);
    if (cleaned === '') return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    list.push(cleaned);
  };

  for (const customMap of customMaps) {
    const cleaned = sanitizeListToken(customMap);
    if (cleaned.toLowerCase() === BASE_MAP.toLowerCase()) continue;
    addUnique(maps, mapSeen, cleaned);
  }

  for (const entry of mods) {
    const workshopId = extractWorkshopId(entry.workshopId ?? '');
    if (workshopId !== '' && !workshopSeen.has(workshopId)) {
      workshopSeen.add(workshopId);
      workshopIds.push(workshopId);
    }

    addUnique(modIds, modSeen, entry.modId ?? '');

    if (entry.mapFolder) {
      const cleaned = sanitizeListToken(entry.mapFolder);
      if (cleaned.toLowerCase() === BASE_MAP.toLowerCase()) continue;
      addUnique(maps, mapSeen, cleaned);
    }
  }

  maps.push(BASE_MAP);

  const resetId = sanitizeLine(cfg.ResetID ?? d.ResetID);
  const resetIdValid = /^\d+$/.test(resetId) && Number(resetId) <= 2147483647;

  const lines: string[] = [
    buildAttributionLine('#', toolUrl),
    '# Project Zomboid dedicated server settings (Build 42)',
    '# Core & Network',
    `PublicName=${sanitizeLine(cfg.PublicName ?? d.PublicName)}`,
    `PublicDescription=${sanitizeLine(cfg.PublicDescription ?? d.PublicDescription)}`,
    `Public=${formatBool(cfg.Public, d.Public)}`,
    `Open=${formatBool(cfg.Open, d.Open)}`,
    `Password=${sanitizeLine(cfg.Password ?? d.Password)}`,
    `MaxPlayers=${clampInt(cfg.MaxPlayers, d.MaxPlayers, 2, 100)}`,
    `DefaultPort=${clampInt(cfg.DefaultPort, d.DefaultPort, 1, 65535)}`,
    `UDPPort=${clampInt(cfg.UDPPort, d.UDPPort, 1, 65535)}`,
    `RCONPort=${clampInt(cfg.RCONPort, d.RCONPort, 1, 65535)}`,
    `RCONPassword=${sanitizeLine(cfg.RCONPassword ?? d.RCONPassword)}`,
    `PauseEmpty=${formatBool(cfg.PauseEmpty, d.PauseEmpty)}`,
    `GlobalChat=${formatBool(cfg.GlobalChat, d.GlobalChat)}`,
    `VoiceEnable=${formatBool(cfg.VoiceEnable, d.VoiceEnable)}`,
    '',
    '# PvP & Safety',
    `PVP=${formatBool(cfg.PVP, d.PVP)}`,
    `SafetySystem=${formatBool(cfg.SafetySystem, d.SafetySystem)}`,
    `ShowSafety=${formatBool(cfg.ShowSafety, d.ShowSafety)}`,
    `SafetyToggleTimer=${clampInt(cfg.SafetyToggleTimer, d.SafetyToggleTimer, 0, 60)}`,
    `SafetyCooldownTimer=${clampInt(cfg.SafetyCooldownTimer, d.SafetyCooldownTimer, 0, 60)}`,
    `PVPMeleeDamageModifier=${clampInt(cfg.PVPMeleeDamageModifier, d.PVPMeleeDamageModifier, 0, 100)}`,
    `PVPFirearmDamageModifier=${clampInt(cfg.PVPFirearmDamageModifier, d.PVPFirearmDamageModifier, 0, 100)}`,
    `NoFire=${formatBool(cfg.NoFire, d.NoFire)}`,
    '',
    '# Safehouses & Factions',
    `PlayerSafehouse=${formatBool(cfg.PlayerSafehouse, d.PlayerSafehouse)}`,
    `AdminSafehouse=${formatBool(cfg.AdminSafehouse, d.AdminSafehouse)}`,
    `SafehouseAllowTrepass=${formatBool(cfg.SafehouseAllowTrepass, d.SafehouseAllowTrepass)}`,
    `SafehouseAllowFire=${formatBool(cfg.SafehouseAllowFire, d.SafehouseAllowFire)}`,
    `SafehouseAllowLoot=${formatBool(cfg.SafehouseAllowLoot, d.SafehouseAllowLoot)}`,
    `SafehouseAllowRespawn=${formatBool(cfg.SafehouseAllowRespawn, d.SafehouseAllowRespawn)}`,
    `SafehouseDaySurvivedToClaim=${clampInt(cfg.SafehouseDaySurvivedToClaim, d.SafehouseDaySurvivedToClaim, 0, 1000)}`,
    `SafeHouseRemovalTime=${clampInt(cfg.SafeHouseRemovalTime, d.SafeHouseRemovalTime, 0, 87600)}`,
    `Faction=${formatBool(cfg.Faction, d.Faction)}`,
    `FactionDaySurvivedToCreate=${clampInt(cfg.FactionDaySurvivedToCreate, d.FactionDaySurvivedToCreate, 0, 1000)}`,
    '',
    '# Steam Workshop & Mods',
    `WorkshopItems=${workshopIds.join(';')}`,
    `Mods=${modIds.join(';')}`,
    '',
    '# World & Gameplay',
    `Map=${maps.join(';')}`,
    ...(resetIdValid ? [`ResetID=${resetId}`] : []),
    `SleepAllowed=${formatBool(cfg.SleepAllowed, d.SleepAllowed)}`,
    `SleepNeeded=${formatBool(cfg.SleepNeeded, d.SleepNeeded)}`,
    `DropOffWhiteListAfterDeath=${formatBool(cfg.DropOffWhiteListAfterDeath, d.DropOffWhiteListAfterDeath)}`,
    '',
    '# Anti-Cheat (Build 42: 1 = Ban, 2 = Kick, 3 = Log, 4 = Disable)',
    `AntiCheatSafety=${clampAntiCheatMode(cfg.AntiCheatSafety, d.AntiCheatSafety)}`,
    `AntiCheatSpeed=${clampAntiCheatMode(cfg.AntiCheatSpeed, d.AntiCheatSpeed)}`,
    `AntiCheatNoClip=${clampAntiCheatMode(cfg.AntiCheatNoClip, d.AntiCheatNoClip)}`,
    `AntiCheatHit=${clampAntiCheatMode(cfg.AntiCheatHit, d.AntiCheatHit)}`,
    `AntiCheatPacketException=${clampAntiCheatMode(cfg.AntiCheatPacketException, d.AntiCheatPacketException)}`,
    `AntiCheatPermission=${clampAntiCheatMode(cfg.AntiCheatPermission, d.AntiCheatPermission)}`,
    `AntiCheatXP=${clampAntiCheatMode(cfg.AntiCheatXP, d.AntiCheatXP)}`,
    `AntiCheatSafeHouse=${clampAntiCheatMode(cfg.AntiCheatSafeHouse, d.AntiCheatSafeHouse)}`,
    `AntiCheatPlayer=${clampAntiCheatMode(cfg.AntiCheatPlayer, d.AntiCheatPlayer)}`,
    `AntiCheatChecksum=${clampAntiCheatMode(cfg.AntiCheatChecksum, d.AntiCheatChecksum)}`,
    '# Legacy Lua checksum check; can produce false-positive kicks on Linux.',
    `DoLuaChecksum=${formatBool(cfg.DoLuaChecksum, d.DoLuaChecksum)}`,
  ];

  return `${lines.join('\n')}\n`;
}
