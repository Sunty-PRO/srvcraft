export type EnshroudedVoiceChatMode = 'Proximity' | 'Global';
export type EnshroudedDifficultyPreset = 'Default' | 'Relaxed' | 'Hard' | 'Survival' | 'Custom';
export type EnshroudedTombstoneMode = 'AddBackpackMaterials' | 'Everything' | 'NoTombstone';
export type EnshroudedWeatherFrequency = 'Disabled' | 'Rare' | 'Normal' | 'Often';
export type EnshroudedSpawnerAmount = 'Few' | 'Normal' | 'Automatic' | 'Many' | 'Extreme';
export type EnshroudedAggroPoolAmount = 'Few' | 'Normal' | 'Many' | 'Extreme';
export type EnshroudedTamingStartle =
  | 'KeepProgress'
  | 'LoseSomeProgress'
  | 'LoseAllProgress';
export type EnshroudedCurseModifier = 'Easy' | 'Normal' | 'Hard';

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
  playerBodyHeatFactor: number;
  playerDivingTimeFactor: number;
  enableDurability: boolean;
  enableStarvingDebuff: boolean;
  foodBuffDurationFactor: number;
  /** UI value in minutes; serialized to nanoseconds in enshrouded_server.json. */
  fromHungerToStarving: number;
  shroudTimeFactor: number;
  tombstoneMode: EnshroudedTombstoneMode;
  enableGliderTurbulences: boolean;
  weatherFrequency: EnshroudedWeatherFrequency;
  miningDamageFactor: number;
  plantGrowthSpeedFactor: number;
  resourceDropStackAmountFactor: number;
  factoryProductionSpeedFactor: number;
  perkUpgradeRecyclingFactor: number;
  perkCostFactor: number;
  experienceCombatFactor: number;
  experienceMiningFactor: number;
  experienceExplorationQuestsFactor: number;
  randomSpawnerAmount: EnshroudedSpawnerAmount;
  aggroPoolAmount: EnshroudedAggroPoolAmount;
  enemyDamageFactor: number;
  enemyHealthFactor: number;
  enemyStaminaFactor: number;
  enemyPerceptionRangeFactor: number;
  bossDamageFactor: number;
  bossHealthFactor: number;
  threatBonus: number;
  pacifyAllEnemies: boolean;
  tamingStartleRepercussion: EnshroudedTamingStartle;
  /** UI value in minutes; serialized to nanoseconds in enshrouded_server.json. */
  dayTimeDuration: number;
  /** UI value in minutes; serialized to nanoseconds in enshrouded_server.json. */
  nightTimeDuration: number;
  curseModifier: EnshroudedCurseModifier;
  flameLevelFogRemoval: number;
}

export interface EnshroudedServerConfig extends EnshroudedGameSettings {
  name: string;
  saveDirectory: string;
  logDirectory: string;
  ip: string;
  queryPort: number;
  slotCount: number;
  tags: string[];
  voiceChatMode: EnshroudedVoiceChatMode;
  enableVoiceChat: boolean;
  enableTextChat: boolean;
  gameSettingsPreset: EnshroudedDifficultyPreset;
  userGroups: EnshroudedUserGroup[];
  bannedAccounts: unknown[];
}

const NANOSECONDS_PER_MINUTE = 60_000_000_000;

export const ENSHROUDED_CONFIG_LIMITS = {
  queryPort: { min: 1, max: 65535 },
  slotCount: { min: 1, max: 16 },
  playerFactor: { min: 0.25, max: 4 },
  playerBodyHeatFactor: { min: 0.5, max: 2 },
  playerDivingTimeFactor: { min: 0.5, max: 2 },
  foodBuffDurationFactor: { min: 0.5, max: 2 },
  hungerMinutes: { min: 5, max: 20 },
  shroudTimeFactor: { min: 0.5, max: 2 },
  enemyDamageFactor: { min: 0.25, max: 5 },
  enemyHealthFactor: { min: 0.25, max: 4 },
  enemyStaminaFactor: { min: 0.5, max: 2 },
  enemyPerceptionRangeFactor: { min: 0.5, max: 2 },
  bossDamageFactor: { min: 0.2, max: 5 },
  bossHealthFactor: { min: 0.2, max: 5 },
  threatBonus: { min: 0.25, max: 4 },
  miningDamageFactor: { min: 0.5, max: 2 },
  plantGrowthSpeedFactor: { min: 0.25, max: 2 },
  resourceDropStackAmountFactor: { min: 0.25, max: 2 },
  factoryProductionSpeedFactor: { min: 0.25, max: 2 },
  perkUpgradeRecyclingFactor: { min: 0, max: 1 },
  perkCostFactor: { min: 0.25, max: 2 },
  experienceCombatFactor: { min: 0.25, max: 2 },
  experienceMiningFactor: { min: 0, max: 2 },
  experienceExplorationQuestsFactor: { min: 0.25, max: 2 },
  flameLevelFogRemoval: { min: 0, max: 20 },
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

export const ENSHROUDED_WEATHER_OPTIONS: readonly EnshroudedWeatherFrequency[] = [
  'Disabled',
  'Rare',
  'Normal',
  'Often',
];

export const ENSHROUDED_SPAWNER_AMOUNT_OPTIONS: readonly EnshroudedSpawnerAmount[] = [
  'Few',
  'Normal',
  'Automatic',
  'Many',
  'Extreme',
];

export const ENSHROUDED_AGGRO_POOL_OPTIONS: readonly EnshroudedAggroPoolAmount[] = [
  'Few',
  'Normal',
  'Many',
  'Extreme',
];

export const ENSHROUDED_TAMING_STARTLE_OPTIONS: readonly EnshroudedTamingStartle[] = [
  'KeepProgress',
  'LoseSomeProgress',
  'LoseAllProgress',
];

export const ENSHROUDED_CURSE_OPTIONS: readonly EnshroudedCurseModifier[] = [
  'Easy',
  'Normal',
  'Hard',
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
    tags: [],
    voiceChatMode: 'Proximity',
    enableVoiceChat: true,
    enableTextChat: true,
    gameSettingsPreset: 'Default',
    playerHealthFactor: 1,
    playerManaFactor: 1,
    playerStaminaFactor: 1,
    playerBodyHeatFactor: 1,
    playerDivingTimeFactor: 1,
    enableDurability: true,
    enableStarvingDebuff: false,
    foodBuffDurationFactor: 1,
    fromHungerToStarving: 10,
    shroudTimeFactor: 1,
    tombstoneMode: 'AddBackpackMaterials',
    enableGliderTurbulences: true,
    weatherFrequency: 'Normal',
    miningDamageFactor: 1,
    plantGrowthSpeedFactor: 1,
    resourceDropStackAmountFactor: 1,
    factoryProductionSpeedFactor: 1,
    perkUpgradeRecyclingFactor: 0.5,
    perkCostFactor: 1,
    experienceCombatFactor: 1,
    experienceMiningFactor: 1,
    experienceExplorationQuestsFactor: 1,
    randomSpawnerAmount: 'Automatic',
    aggroPoolAmount: 'Normal',
    enemyDamageFactor: 1,
    enemyHealthFactor: 1,
    enemyStaminaFactor: 1,
    enemyPerceptionRangeFactor: 1,
    bossDamageFactor: 1,
    bossHealthFactor: 1,
    threatBonus: 1,
    pacifyAllEnemies: false,
    tamingStartleRepercussion: 'LoseSomeProgress',
    dayTimeDuration: 30,
    nightTimeDuration: 12,
    curseModifier: 'Normal',
    flameLevelFogRemoval: 11,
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
        canEditWorld: true,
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
    bannedAccounts: [],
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

function sanitizeTags(tags: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  return Array.from(
    new Set(tags.map((tag) => sanitizeText(String(tag)).replace(/\s+/g, '')).filter(Boolean)),
  ).slice(0, 32);
}

export function serializeEnshroudedConfig(config: EnshroudedServerConfig): string {
  const hungerMinutes = clampInt(
    config.fromHungerToStarving,
    ENSHROUDED_CONFIG_LIMITS.hungerMinutes.min,
    ENSHROUDED_CONFIG_LIMITS.hungerMinutes.max,
    10,
  );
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
    tags: sanitizeTags(config.tags),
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
      playerBodyHeatFactor: clampNumber(
        config.playerBodyHeatFactor,
        ENSHROUDED_CONFIG_LIMITS.playerBodyHeatFactor.min,
        ENSHROUDED_CONFIG_LIMITS.playerBodyHeatFactor.max,
        1,
      ),
      playerDivingTimeFactor: clampNumber(
        config.playerDivingTimeFactor,
        ENSHROUDED_CONFIG_LIMITS.playerDivingTimeFactor.min,
        ENSHROUDED_CONFIG_LIMITS.playerDivingTimeFactor.max,
        1,
      ),
      enableDurability: Boolean(config.enableDurability),
      enableStarvingDebuff: Boolean(config.enableStarvingDebuff),
      foodBuffDurationFactor: clampNumber(
        config.foodBuffDurationFactor,
        ENSHROUDED_CONFIG_LIMITS.foodBuffDurationFactor.min,
        ENSHROUDED_CONFIG_LIMITS.foodBuffDurationFactor.max,
        1,
      ),
      fromHungerToStarving: hungerMinutes * NANOSECONDS_PER_MINUTE,
      shroudTimeFactor: clampNumber(
        config.shroudTimeFactor,
        ENSHROUDED_CONFIG_LIMITS.shroudTimeFactor.min,
        ENSHROUDED_CONFIG_LIMITS.shroudTimeFactor.max,
        1,
      ),
      tombstoneMode: ENSHROUDED_TOMBSTONE_OPTIONS.includes(config.tombstoneMode)
        ? config.tombstoneMode
        : 'AddBackpackMaterials',
      enableGliderTurbulences: Boolean(config.enableGliderTurbulences),
      weatherFrequency: ENSHROUDED_WEATHER_OPTIONS.includes(config.weatherFrequency)
        ? config.weatherFrequency
        : 'Normal',
      miningDamageFactor: clampNumber(
        config.miningDamageFactor,
        ENSHROUDED_CONFIG_LIMITS.miningDamageFactor.min,
        ENSHROUDED_CONFIG_LIMITS.miningDamageFactor.max,
        1,
      ),
      plantGrowthSpeedFactor: clampNumber(
        config.plantGrowthSpeedFactor,
        ENSHROUDED_CONFIG_LIMITS.plantGrowthSpeedFactor.min,
        ENSHROUDED_CONFIG_LIMITS.plantGrowthSpeedFactor.max,
        1,
      ),
      resourceDropStackAmountFactor: clampNumber(
        config.resourceDropStackAmountFactor,
        ENSHROUDED_CONFIG_LIMITS.resourceDropStackAmountFactor.min,
        ENSHROUDED_CONFIG_LIMITS.resourceDropStackAmountFactor.max,
        1,
      ),
      factoryProductionSpeedFactor: clampNumber(
        config.factoryProductionSpeedFactor,
        ENSHROUDED_CONFIG_LIMITS.factoryProductionSpeedFactor.min,
        ENSHROUDED_CONFIG_LIMITS.factoryProductionSpeedFactor.max,
        1,
      ),
      perkUpgradeRecyclingFactor: clampNumber(
        config.perkUpgradeRecyclingFactor,
        ENSHROUDED_CONFIG_LIMITS.perkUpgradeRecyclingFactor.min,
        ENSHROUDED_CONFIG_LIMITS.perkUpgradeRecyclingFactor.max,
        0.5,
      ),
      perkCostFactor: clampNumber(
        config.perkCostFactor,
        ENSHROUDED_CONFIG_LIMITS.perkCostFactor.min,
        ENSHROUDED_CONFIG_LIMITS.perkCostFactor.max,
        1,
      ),
      experienceCombatFactor: clampNumber(
        config.experienceCombatFactor,
        ENSHROUDED_CONFIG_LIMITS.experienceCombatFactor.min,
        ENSHROUDED_CONFIG_LIMITS.experienceCombatFactor.max,
        1,
      ),
      experienceMiningFactor: clampNumber(
        config.experienceMiningFactor,
        ENSHROUDED_CONFIG_LIMITS.experienceMiningFactor.min,
        ENSHROUDED_CONFIG_LIMITS.experienceMiningFactor.max,
        1,
      ),
      experienceExplorationQuestsFactor: clampNumber(
        config.experienceExplorationQuestsFactor,
        ENSHROUDED_CONFIG_LIMITS.experienceExplorationQuestsFactor.min,
        ENSHROUDED_CONFIG_LIMITS.experienceExplorationQuestsFactor.max,
        1,
      ),
      randomSpawnerAmount: ENSHROUDED_SPAWNER_AMOUNT_OPTIONS.includes(config.randomSpawnerAmount)
        ? config.randomSpawnerAmount
        : 'Automatic',
      aggroPoolAmount: ENSHROUDED_AGGRO_POOL_OPTIONS.includes(config.aggroPoolAmount)
        ? config.aggroPoolAmount
        : 'Normal',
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
      enemyStaminaFactor: clampNumber(
        config.enemyStaminaFactor,
        ENSHROUDED_CONFIG_LIMITS.enemyStaminaFactor.min,
        ENSHROUDED_CONFIG_LIMITS.enemyStaminaFactor.max,
        1,
      ),
      enemyPerceptionRangeFactor: clampNumber(
        config.enemyPerceptionRangeFactor,
        ENSHROUDED_CONFIG_LIMITS.enemyPerceptionRangeFactor.min,
        ENSHROUDED_CONFIG_LIMITS.enemyPerceptionRangeFactor.max,
        1,
      ),
      bossDamageFactor: clampNumber(
        config.bossDamageFactor,
        ENSHROUDED_CONFIG_LIMITS.bossDamageFactor.min,
        ENSHROUDED_CONFIG_LIMITS.bossDamageFactor.max,
        1,
      ),
      bossHealthFactor: clampNumber(
        config.bossHealthFactor,
        ENSHROUDED_CONFIG_LIMITS.bossHealthFactor.min,
        ENSHROUDED_CONFIG_LIMITS.bossHealthFactor.max,
        1,
      ),
      threatBonus: clampNumber(
        config.threatBonus,
        ENSHROUDED_CONFIG_LIMITS.threatBonus.min,
        ENSHROUDED_CONFIG_LIMITS.threatBonus.max,
        1,
      ),
      pacifyAllEnemies: Boolean(config.pacifyAllEnemies),
      tamingStartleRepercussion: ENSHROUDED_TAMING_STARTLE_OPTIONS.includes(
        config.tamingStartleRepercussion,
      )
        ? config.tamingStartleRepercussion
        : 'LoseSomeProgress',
      dayTimeDuration: dayMinutes * NANOSECONDS_PER_MINUTE,
      nightTimeDuration: nightMinutes * NANOSECONDS_PER_MINUTE,
      curseModifier: ENSHROUDED_CURSE_OPTIONS.includes(config.curseModifier)
        ? config.curseModifier
        : 'Normal',
      flameLevelFogRemoval: clampInt(
        config.flameLevelFogRemoval,
        ENSHROUDED_CONFIG_LIMITS.flameLevelFogRemoval.min,
        ENSHROUDED_CONFIG_LIMITS.flameLevelFogRemoval.max,
        11,
      ),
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
    bannedAccounts: Array.isArray(config.bannedAccounts) ? config.bannedAccounts : [],
  };

  return JSON.stringify(output, null, 2);
}
