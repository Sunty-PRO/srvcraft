export type EnshroudedVoiceChatMode = 'Proximity' | 'Global';
export type EnshroudedDifficultyPreset = 'Default' | 'Relaxed' | 'Hard' | 'Survival' | 'Custom';
export type EnshroudedTombstoneMode = 'AddBackpackMaterials' | 'Everything' | 'NoTombstone';

export type EnshroudedUserGroupId = 'admin' | 'friend' | 'guest' | 'visitor';

export interface EnshroudedUserGroup {
  name: 'Admin' | 'Friend' | 'Guest' | 'Visitor';
  password: string;
  canKickBan: boolean;
  canAccessInventories: boolean;
  canEditWorld: boolean;
  canEditBase: boolean;
  canExtendBase: boolean;
  reservedSlots: number;
}

export interface EnshroudedGameSettings {
  playerHealthFactor: number;
  playerManaFactor: number;
  playerStaminaFactor: number;
  enemyDamageFactor: number;
  enemyHealthFactor: number;
  resourceDropStackAmountFactor: number;
  miningDamageFactor: number;
  /** UI value in minutes; serialized to nanoseconds in enshrouded_server.json. */
  dayTimeDuration: number;
  /** UI value in minutes; serialized to nanoseconds in enshrouded_server.json. */
  nightTimeDuration: number;
  tombstoneMode: EnshroudedTombstoneMode;
}

export interface EnshroudedServerConfig extends EnshroudedGameSettings {
  name: string;
  saveDirectory: string;
  logDirectory: string;
  ip: string;
  queryPort: number;
  slotCount: number;
  voiceChatMode: EnshroudedVoiceChatMode;
  enableVoiceChat: boolean;
  enableTextChat: boolean;
  gameSettingsPreset: EnshroudedDifficultyPreset;
  userGroups: EnshroudedUserGroup[];
}

const NANOSECONDS_PER_MINUTE = 60_000_000_000;

export const ENSHROUDED_CONFIG_LIMITS = {
  queryPort: { min: 1, max: 65535 },
  slotCount: { min: 1, max: 16 },
  playerFactor: { min: 0.25, max: 4 },
  enemyDamageFactor: { min: 0.25, max: 5 },
  enemyHealthFactor: { min: 0.25, max: 4 },
  resourceDropStackAmountFactor: { min: 0.25, max: 2 },
  miningDamageFactor: { min: 0.5, max: 2 },
  durationMinutes: { min: 2, max: 60 },
  reservedSlots: { min: 0, max: 16 },
} as const;

export const ENSHROUDED_VOICE_CHAT_OPTIONS: readonly EnshroudedVoiceChatMode[] = [
  'Proximity',
  'Global',
];

export const ENSHROUDED_DIFFICULTY_OPTIONS: readonly EnshroudedDifficultyPreset[] = [
  'Default',
  'Relaxed',
  'Hard',
  'Survival',
  'Custom',
];

export const ENSHROUDED_TOMBSTONE_OPTIONS: readonly EnshroudedTombstoneMode[] = [
  'AddBackpackMaterials',
  'Everything',
  'NoTombstone',
];

export const ENSHROUDED_USER_GROUP_IDS: readonly EnshroudedUserGroupId[] = [
  'admin',
  'friend',
  'guest',
  'visitor',
];

export const ENSHROUDED_USER_GROUP_NAMES: Record<
  EnshroudedUserGroupId,
  EnshroudedUserGroup['name']
> = {
  admin: 'Admin',
  friend: 'Friend',
  guest: 'Guest',
  visitor: 'Visitor',
};

function createDefaultUserGroup(
  name: EnshroudedUserGroup['name'],
  permissions: Pick<
    EnshroudedUserGroup,
    'canKickBan' | 'canAccessInventories' | 'canEditWorld' | 'canEditBase' | 'canExtendBase'
  >,
): EnshroudedUserGroup {
  return {
    name,
    password: '',
    ...permissions,
    reservedSlots: 0,
  };
}

export function getDefaultEnshroudedConfig(): EnshroudedServerConfig {
  return {
    name: 'SrvCraft Enshrouded',
    saveDirectory: './savegame',
    logDirectory: './logs',
    ip: '0.0.0.0',
    queryPort: 15637,
    slotCount: 16,
    voiceChatMode: 'Proximity',
    enableVoiceChat: true,
    enableTextChat: true,
    gameSettingsPreset: 'Default',
    playerHealthFactor: 1,
    playerManaFactor: 1,
    playerStaminaFactor: 1,
    enemyDamageFactor: 1,
    enemyHealthFactor: 1,
    resourceDropStackAmountFactor: 1,
    miningDamageFactor: 1,
    dayTimeDuration: 30,
    nightTimeDuration: 12,
    tombstoneMode: 'AddBackpackMaterials',
    userGroups: [
      createDefaultUserGroup('Admin', {
        canKickBan: true,
        canAccessInventories: true,
        canEditWorld: true,
        canEditBase: true,
        canExtendBase: true,
      }),
      createDefaultUserGroup('Friend', {
        canKickBan: false,
        canAccessInventories: true,
        canEditWorld: true,
        canEditBase: true,
        canExtendBase: false,
      }),
      createDefaultUserGroup('Guest', {
        canKickBan: false,
        canAccessInventories: false,
        canEditWorld: false,
        canEditBase: false,
        canExtendBase: false,
      }),
      createDefaultUserGroup('Visitor', {
        canKickBan: false,
        canAccessInventories: false,
        canEditWorld: false,
        canEditBase: false,
        canExtendBase: false,
      }),
    ],
  };
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * 100) / 100;
}

function sanitizeText(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function serializeEnshroudedConfig(config: EnshroudedServerConfig): string {
  const dayMinutes = clampInt(
    config.dayTimeDuration,
    ENSHROUDED_CONFIG_LIMITS.durationMinutes.min,
    ENSHROUDED_CONFIG_LIMITS.durationMinutes.max,
    30,
  );
  const nightMinutes = clampInt(
    config.nightTimeDuration,
    ENSHROUDED_CONFIG_LIMITS.durationMinutes.min,
    ENSHROUDED_CONFIG_LIMITS.durationMinutes.max,
    12,
  );

  const output = {
    name: sanitizeText(config.name) || 'SrvCraft Enshrouded',
    saveDirectory: sanitizeText(config.saveDirectory) || './savegame',
    logDirectory: sanitizeText(config.logDirectory) || './logs',
    ip: sanitizeText(config.ip) || '0.0.0.0',
    queryPort: clampInt(
      config.queryPort,
      ENSHROUDED_CONFIG_LIMITS.queryPort.min,
      ENSHROUDED_CONFIG_LIMITS.queryPort.max,
      15637,
    ),
    slotCount: clampInt(
      config.slotCount,
      ENSHROUDED_CONFIG_LIMITS.slotCount.min,
      ENSHROUDED_CONFIG_LIMITS.slotCount.max,
      16,
    ),
    voiceChatMode: ENSHROUDED_VOICE_CHAT_OPTIONS.includes(config.voiceChatMode)
      ? config.voiceChatMode
      : 'Proximity',
    enableVoiceChat: Boolean(config.enableVoiceChat),
    enableTextChat: Boolean(config.enableTextChat),
    gameSettingsPreset: ENSHROUDED_DIFFICULTY_OPTIONS.includes(config.gameSettingsPreset)
      ? config.gameSettingsPreset
      : 'Default',
    gameSettings: {
      playerHealthFactor: clampNumber(
        config.playerHealthFactor,
        ENSHROUDED_CONFIG_LIMITS.playerFactor.min,
        ENSHROUDED_CONFIG_LIMITS.playerFactor.max,
        1,
      ),
      playerManaFactor: clampNumber(
        config.playerManaFactor,
        ENSHROUDED_CONFIG_LIMITS.playerFactor.min,
        ENSHROUDED_CONFIG_LIMITS.playerFactor.max,
        1,
      ),
      playerStaminaFactor: clampNumber(
        config.playerStaminaFactor,
        ENSHROUDED_CONFIG_LIMITS.playerFactor.min,
        ENSHROUDED_CONFIG_LIMITS.playerFactor.max,
        1,
      ),
      enemyDamageFactor: clampNumber(
        config.enemyDamageFactor,
        ENSHROUDED_CONFIG_LIMITS.enemyDamageFactor.min,
        ENSHROUDED_CONFIG_LIMITS.enemyDamageFactor.max,
        1,
      ),
      enemyHealthFactor: clampNumber(
        config.enemyHealthFactor,
        ENSHROUDED_CONFIG_LIMITS.enemyHealthFactor.min,
        ENSHROUDED_CONFIG_LIMITS.enemyHealthFactor.max,
        1,
      ),
      resourceDropStackAmountFactor: clampNumber(
        config.resourceDropStackAmountFactor,
        ENSHROUDED_CONFIG_LIMITS.resourceDropStackAmountFactor.min,
        ENSHROUDED_CONFIG_LIMITS.resourceDropStackAmountFactor.max,
        1,
      ),
      miningDamageFactor: clampNumber(
        config.miningDamageFactor,
        ENSHROUDED_CONFIG_LIMITS.miningDamageFactor.min,
        ENSHROUDED_CONFIG_LIMITS.miningDamageFactor.max,
        1,
      ),
      dayTimeDuration: dayMinutes * NANOSECONDS_PER_MINUTE,
      nightTimeDuration: nightMinutes * NANOSECONDS_PER_MINUTE,
      tombstoneMode: ENSHROUDED_TOMBSTONE_OPTIONS.includes(config.tombstoneMode)
        ? config.tombstoneMode
        : 'AddBackpackMaterials',
    },
    userGroups: ENSHROUDED_USER_GROUP_IDS.map((id) => {
      const name = ENSHROUDED_USER_GROUP_NAMES[id];
      const existing = config.userGroups.find((group) => group.name === name);
      return {
        name,
        password: sanitizeText(existing?.password ?? ''),
        canKickBan: Boolean(existing?.canKickBan),
        canAccessInventories: Boolean(existing?.canAccessInventories),
        canEditWorld: Boolean(existing?.canEditWorld),
        canEditBase: Boolean(existing?.canEditBase),
        canExtendBase: Boolean(existing?.canExtendBase),
        reservedSlots: clampInt(
          existing?.reservedSlots ?? 0,
          ENSHROUDED_CONFIG_LIMITS.reservedSlots.min,
          ENSHROUDED_CONFIG_LIMITS.reservedSlots.max,
          0,
        ),
      };
    }),
  };

  return JSON.stringify(output, null, 2);
}
