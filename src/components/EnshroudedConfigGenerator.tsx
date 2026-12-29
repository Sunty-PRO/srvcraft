import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  ENSHROUDED_AGGRO_POOL_OPTIONS,
  ENSHROUDED_CONFIG_LIMITS,
  ENSHROUDED_CURSE_OPTIONS,
  ENSHROUDED_DIFFICULTY_OPTIONS,
  ENSHROUDED_SPAWNER_AMOUNT_OPTIONS,
  ENSHROUDED_TAMING_STARTLE_OPTIONS,
  ENSHROUDED_TOMBSTONE_OPTIONS,
  ENSHROUDED_USER_GROUP_IDS,
  ENSHROUDED_USER_GROUP_NAMES,
  ENSHROUDED_VOICE_CHAT_OPTIONS,
  ENSHROUDED_WEATHER_OPTIONS,
  getDefaultEnshroudedConfig,
  serializeEnshroudedConfig,
  type EnshroudedAggroPoolAmount,
  type EnshroudedCurseModifier,
  type EnshroudedDifficultyPreset,
  type EnshroudedGameSettings,
  type EnshroudedServerConfig,
  type EnshroudedSpawnerAmount,
  type EnshroudedTamingStartle,
  type EnshroudedTombstoneMode,
  type EnshroudedUserGroup,
  type EnshroudedUserGroupId,
  type EnshroudedVoiceChatMode,
  type EnshroudedWeatherFrequency,
} from '../utils/enshroudedConfigGenerator';

export interface EnshroudedConfigGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['enshroudedConfigGenerator'];
}

type CopyStatus = 'copied' | 'error' | null;

const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none';

const sectionCardClassName =
  'rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6';

const sectionHeadingClassName = 'text-xs font-semibold uppercase tracking-wide text-amber-300';

const TEXT_FIELD_KEYS = ['name', 'saveDirectory', 'logDirectory', 'ip'] as const;
type TextFieldKey = (typeof TEXT_FIELD_KEYS)[number];

type NumberSettingKey = keyof Pick<
  EnshroudedGameSettings,
  | 'playerHealthFactor'
  | 'playerManaFactor'
  | 'playerStaminaFactor'
  | 'playerBodyHeatFactor'
  | 'playerDivingTimeFactor'
  | 'foodBuffDurationFactor'
  | 'shroudTimeFactor'
  | 'miningDamageFactor'
  | 'plantGrowthSpeedFactor'
  | 'resourceDropStackAmountFactor'
  | 'factoryProductionSpeedFactor'
  | 'perkUpgradeRecyclingFactor'
  | 'perkCostFactor'
  | 'experienceCombatFactor'
  | 'experienceMiningFactor'
  | 'experienceExplorationQuestsFactor'
  | 'enemyDamageFactor'
  | 'enemyHealthFactor'
  | 'enemyStaminaFactor'
  | 'enemyPerceptionRangeFactor'
  | 'bossDamageFactor'
  | 'bossHealthFactor'
  | 'threatBonus'
>;

const MULTIPLIER_FIELDS: readonly {
  key: NumberSettingKey;
  step: number;
  min: number;
  max: number;
}[] = (
  [
    ['playerHealthFactor', 'playerFactor'],
    ['playerManaFactor', 'playerFactor'],
    ['playerStaminaFactor', 'playerFactor'],
    ['playerBodyHeatFactor', 'playerBodyHeatFactor'],
    ['playerDivingTimeFactor', 'playerDivingTimeFactor'],
    ['foodBuffDurationFactor', 'foodBuffDurationFactor'],
    ['shroudTimeFactor', 'shroudTimeFactor'],
    ['miningDamageFactor', 'miningDamageFactor'],
    ['plantGrowthSpeedFactor', 'plantGrowthSpeedFactor'],
    ['resourceDropStackAmountFactor', 'resourceDropStackAmountFactor'],
    ['factoryProductionSpeedFactor', 'factoryProductionSpeedFactor'],
    ['perkUpgradeRecyclingFactor', 'perkUpgradeRecyclingFactor'],
    ['perkCostFactor', 'perkCostFactor'],
    ['experienceCombatFactor', 'experienceCombatFactor'],
    ['experienceMiningFactor', 'experienceMiningFactor'],
    ['experienceExplorationQuestsFactor', 'experienceExplorationQuestsFactor'],
    ['enemyDamageFactor', 'enemyDamageFactor'],
    ['enemyHealthFactor', 'enemyHealthFactor'],
    ['enemyStaminaFactor', 'enemyStaminaFactor'],
    ['enemyPerceptionRangeFactor', 'enemyPerceptionRangeFactor'],
    ['bossDamageFactor', 'bossDamageFactor'],
    ['bossHealthFactor', 'bossHealthFactor'],
    ['threatBonus', 'threatBonus'],
  ] as const
).map(([key, limitKey]) => ({
  key,
  step: 0.05,
  min: ENSHROUDED_CONFIG_LIMITS[limitKey].min,
  max: ENSHROUDED_CONFIG_LIMITS[limitKey].max,
}));

const BOOLEAN_FIELDS: readonly (keyof Pick<
  EnshroudedGameSettings,
  'enableDurability' | 'enableStarvingDebuff' | 'enableGliderTurbulences' | 'pacifyAllEnemies'
>)[] = [
  'enableDurability',
  'enableStarvingDebuff',
  'enableGliderTurbulences',
  'pacifyAllEnemies',
];

const SELECT_FIELDS: readonly (
  | {
      key: 'weatherFrequency';
      options: readonly EnshroudedWeatherFrequency[];
    }
  | {
      key: 'randomSpawnerAmount';
      options: readonly EnshroudedSpawnerAmount[];
    }
  | {
      key: 'aggroPoolAmount';
      options: readonly EnshroudedAggroPoolAmount[];
    }
  | {
      key: 'tamingStartleRepercussion';
      options: readonly EnshroudedTamingStartle[];
    }
  | {
      key: 'curseModifier';
      options: readonly EnshroudedCurseModifier[];
    }
)[] = [
  { key: 'weatherFrequency', options: ENSHROUDED_WEATHER_OPTIONS },
  { key: 'randomSpawnerAmount', options: ENSHROUDED_SPAWNER_AMOUNT_OPTIONS },
  { key: 'aggroPoolAmount', options: ENSHROUDED_AGGRO_POOL_OPTIONS },
  { key: 'tamingStartleRepercussion', options: ENSHROUDED_TAMING_STARTLE_OPTIONS },
  { key: 'curseModifier', options: ENSHROUDED_CURSE_OPTIONS },
];

function CopyIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy copy path below.
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const succeeded = document.execCommand('copy');
    document.body.removeChild(textarea);
    return succeeded;
  } catch {
    return false;
  }
}

function ToggleSwitch({
  id,
  checked,
  describedBy,
  label,
  onToggle,
}: {
  id: string;
  checked: boolean;
  describedBy?: string;
  label?: string;
  onToggle: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-describedby={describedBy}
      onClick={onToggle}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-amber-500' : 'bg-[#272b34]',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'block h-5 w-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none',
          checked ? 'translate-x-5' : 'translate-x-0',
        ].join(' ')}
      />
    </button>
  );
}

function ToggleCard({
  id,
  label,
  hint,
  checked,
  onToggle,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-gray-100">
            {label}
          </label>
          <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-400">
            {hint}
          </p>
        </div>
        <ToggleSwitch id={id} checked={checked} describedBy={`${id}-hint`} onToggle={onToggle} />
      </div>
    </div>
  );
}

function NumberInput({
  id,
  value,
  min,
  max,
  step = 1,
  describedBy,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  describedBy?: string;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft((previous) => {
      if (previous.trim() === '') return String(value);
      const parsed = Number(previous);
      if (Number.isFinite(parsed) && parsed === value) return previous;
      return String(value);
    });
  }, [value]);

  const handleChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange(Math.min(max, Math.max(min, parsed)));
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const next = Math.min(max, Math.max(min, Number(draft)));
    onChange(next);
    setDraft(String(next));
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={draft}
      aria-describedby={describedBy}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      className={`${fieldControlClassName} font-mono tabular-nums`}
    />
  );
}

function FieldShell({
  id,
  label,
  keyName,
  description,
  children,
}: {
  id: string;
  label: string;
  keyName: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <label htmlFor={id} className="block cursor-pointer text-sm font-semibold text-gray-100">
            {label}
          </label>
          <code className="mt-0.5 block break-all font-mono text-xs text-amber-300/80">
            {keyName}
          </code>
        </div>
        <div className="shrink-0 sm:w-48">{children}</div>
      </div>
      <p id={`${id}-description`} className="mt-2 text-xs leading-relaxed text-gray-400">
        {description}
      </p>
    </div>
  );
}

function UserGroupCard({
  id,
  group,
  copy,
  onPatch,
}: {
  id: EnshroudedUserGroupId;
  group: EnshroudedUserGroup;
  copy: Translations['enshroudedConfigGenerator'];
  onPatch: (patch: Partial<EnshroudedUserGroup>) => void;
}) {
  const labels = copy.groups[id];
  const permissionKeys: readonly (keyof Pick<
    EnshroudedUserGroup,
    'canKickBan' | 'canAccessInventories' | 'canEditWorld' | 'canEditBase' | 'canExtendBase'
  >)[] = [
    'canKickBan',
    'canAccessInventories',
    'canEditWorld',
    'canEditBase',
    'canExtendBase',
  ];

  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-sm font-semibold tracking-tight text-gray-100">
          {labels.label}
        </h3>
        <code className="rounded border border-white/[0.10] bg-[#111317] px-1.5 py-0.5 font-mono text-[10px] text-amber-300/80">
          {group.name}
        </code>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-gray-400">{labels.description}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <div>
          <label
            htmlFor={`enshrouded-group-${id}-password`}
            className="block font-mono text-xs font-medium text-gray-300"
          >
            {copy.fields.userGroupPassword.label}
          </label>
          <input
            id={`enshrouded-group-${id}-password`}
            type="text"
            value={group.password}
            placeholder={copy.fields.userGroupPassword.placeholder}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onPatch({ password: event.target.value })}
            className={`mt-1.5 ${fieldControlClassName} font-mono`}
          />
        </div>
        <div>
          <label
            htmlFor={`enshrouded-group-${id}-reserved`}
            className="block font-mono text-xs font-medium text-gray-300"
          >
            {copy.fields.reservedSlots.label}
          </label>
          <div className="mt-1.5">
            <NumberInput
              id={`enshrouded-group-${id}-reserved`}
              value={group.reservedSlots}
              min={ENSHROUDED_CONFIG_LIMITS.reservedSlots.min}
              max={ENSHROUDED_CONFIG_LIMITS.reservedSlots.max}
              describedBy={`enshrouded-group-${id}-reserved-hint`}
              onChange={(value) => onPatch({ reservedSlots: value })}
            />
          </div>
        </div>
      </div>
      <p id={`enshrouded-group-${id}-reserved-hint`} className="mt-1.5 text-xs text-gray-500">
        {copy.fields.reservedSlots.description}
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {permissionKeys.map((key) => {
          const field = copy.permissions[key];
          const checkboxId = `enshrouded-group-${id}-${key}`;
          return (
            <div
              key={key}
              className="flex items-start justify-between gap-3 rounded-md border border-white/[0.08] bg-[#1e2128]/60 px-3 py-2.5"
            >
              <div className="min-w-0">
                <label
                  htmlFor={checkboxId}
                  className="block cursor-pointer font-mono text-xs font-medium text-gray-200"
                >
                  {key}
                </label>
                <p id={`${checkboxId}-hint`} className="mt-0.5 text-[11px] leading-snug text-gray-500">
                  {field.hint}
                </p>
              </div>
              <ToggleSwitch
                id={checkboxId}
                checked={group[key]}
                describedBy={`${checkboxId}-hint`}
                onToggle={() => onPatch({ [key]: !group[key] })}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function EnshroudedConfigGenerator({
  lang,
  translations,
}: EnshroudedConfigGeneratorProps) {
  const t = translations;
  const [config, setConfig] = useState<EnshroudedServerConfig>(() =>
    getDefaultEnshroudedConfig(),
  );
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof EnshroudedServerConfig>(
    key: K,
    value: EnshroudedServerConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const updateCustomSetting = <K extends keyof EnshroudedGameSettings>(
    key: K,
    value: EnshroudedGameSettings[K],
  ) => {
    setConfig((previous) => ({
      ...previous,
      gameSettingsPreset: 'Custom',
      [key]: value,
    }));
  };

  const updateUserGroup = (id: EnshroudedUserGroupId, patch: Partial<EnshroudedUserGroup>) => {
    const name = ENSHROUDED_USER_GROUP_NAMES[id];
    setConfig((previous) => ({
      ...previous,
      userGroups: previous.userGroups.map((group) =>
        group.name === name ? { ...group, ...patch } : group,
      ),
    }));
  };

  const output = useMemo(() => serializeEnshroudedConfig(config), [config]);

  const flashCopyStatus = useCallback((next: Exclude<CopyStatus, null>) => {
    setCopyStatus(next);
    if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => {
      setCopyStatus(null);
      copyTimer.current = null;
    }, STATUS_DURATION_MS);
  }, []);

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(output);
    flashCopyStatus(succeeded ? 'copied' : 'error');
    if (succeeded) {
      trackGoal('config_copy');
      trackGoal('tool_copy', { tool: 'enshrouded-config-generator' });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'enshrouded_server.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('config_download');
    trackGoal('tool_download', { tool: 'enshrouded-config-generator' });
  };

  const handleReset = () => {
    setConfig(getDefaultEnshroudedConfig());
  };

  const copyLabel =
    copyStatus === 'copied'
      ? t.output.copied
      : copyStatus === 'error'
        ? t.output.copyFailed
        : t.output.copy;
  const statusText =
    copyStatus === 'copied'
      ? t.output.copied
      : copyStatus === 'error'
        ? t.output.copyFailed
        : '';

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="space-y-4">
          <section aria-labelledby="enshrouded-config-core-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="enshrouded-config-core-heading" className={sectionHeadingClassName}>
                {t.sections.core}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              {TEXT_FIELD_KEYS.map((key) => {
                const field = t.fields[key];
                const inputId = `enshrouded-config-${key}`;
                return (
                  <FieldShell
                    key={key}
                    id={inputId}
                    label={field.label}
                    keyName={key}
                    description={field.description}
                  >
                    <input
                      id={inputId}
                      type="text"
                      value={config[key]}
                      placeholder={field.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-describedby={`${inputId}-description`}
                      onChange={(event) => updateConfig(key as TextFieldKey, event.target.value)}
                      className={`${fieldControlClassName} ${key === 'name' ? '' : 'font-mono'}`}
                    />
                  </FieldShell>
                );
              })}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                  <label
                    htmlFor="enshrouded-config-queryPort"
                    className="block text-sm font-semibold text-gray-100"
                  >
                    {t.fields.queryPort.label}
                  </label>
                  <code className="mt-0.5 block font-mono text-xs text-amber-300/80">
                    queryPort
                  </code>
                  <div className="mt-3">
                    <NumberInput
                      id="enshrouded-config-queryPort"
                      value={config.queryPort}
                      min={ENSHROUDED_CONFIG_LIMITS.queryPort.min}
                      max={ENSHROUDED_CONFIG_LIMITS.queryPort.max}
                      describedBy="enshrouded-config-queryPort-description"
                      onChange={(value) => updateConfig('queryPort', value)}
                    />
                  </div>
                  <p
                    id="enshrouded-config-queryPort-description"
                    className="mt-2 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.queryPort.description}
                  </p>
                </div>

                <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                  <label
                    htmlFor="enshrouded-config-slotCount"
                    className="block text-sm font-semibold text-gray-100"
                  >
                    {t.fields.slotCount.label}
                  </label>
                  <code className="mt-0.5 block font-mono text-xs text-amber-300/80">
                    slotCount
                  </code>
                  <div className="mt-3">
                    <NumberInput
                      id="enshrouded-config-slotCount"
                      value={config.slotCount}
                      min={ENSHROUDED_CONFIG_LIMITS.slotCount.min}
                      max={ENSHROUDED_CONFIG_LIMITS.slotCount.max}
                      describedBy="enshrouded-config-slotCount-description"
                      onChange={(value) => updateConfig('slotCount', value)}
                    />
                  </div>
                  <p
                    id="enshrouded-config-slotCount-description"
                    className="mt-2 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.slotCount.description}
                  </p>
                </div>
              </div>

              <FieldShell
                id="enshrouded-config-tags"
                label={t.fields.tags.label}
                keyName="tags"
                description={t.fields.tags.description}
              >
                <input
                  id="enshrouded-config-tags"
                  type="text"
                  value={config.tags.join(', ')}
                  placeholder={t.fields.tags.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="enshrouded-config-tags-description"
                  onChange={(event) =>
                    updateConfig(
                      'tags',
                      event.target.value
                        .split(',')
                        .map((tag) => tag.trim())
                        .filter(Boolean),
                    )
                  }
                  className={fieldControlClassName}
                />
              </FieldShell>
            </div>
          </section>

          <section
            aria-labelledby="enshrouded-config-communication-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="enshrouded-config-communication-heading" className={sectionHeadingClassName}>
                {t.sections.communication}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <label
                      htmlFor="enshrouded-config-voiceChatMode"
                      className="block text-sm font-semibold text-gray-100"
                    >
                      {t.fields.voiceChatMode.label}
                    </label>
                    <code className="mt-0.5 block font-mono text-xs text-amber-300/80">
                      voiceChatMode
                    </code>
                  </div>
                  <select
                    id="enshrouded-config-voiceChatMode"
                    value={config.voiceChatMode}
                    aria-describedby="enshrouded-config-voiceChatMode-description"
                    onChange={(event) =>
                      updateConfig('voiceChatMode', event.target.value as EnshroudedVoiceChatMode)
                    }
                    className={`${fieldControlClassName} sm:w-48`}
                  >
                    {ENSHROUDED_VOICE_CHAT_OPTIONS.map((option) => (
                      <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
                        {t.fields.voiceChatMode.options[option]}
                      </option>
                    ))}
                  </select>
                </div>
                <p
                  id="enshrouded-config-voiceChatMode-description"
                  className="mt-2 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.voiceChatMode.description}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  id="enshrouded-config-enableVoiceChat"
                  label={t.fields.enableVoiceChat.label}
                  hint={t.fields.enableVoiceChat.description}
                  checked={config.enableVoiceChat}
                  onToggle={() => updateConfig('enableVoiceChat', !config.enableVoiceChat)}
                />
                <ToggleCard
                  id="enshrouded-config-enableTextChat"
                  label={t.fields.enableTextChat.label}
                  hint={t.fields.enableTextChat.description}
                  checked={config.enableTextChat}
                  onToggle={() => updateConfig('enableTextChat', !config.enableTextChat)}
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="enshrouded-config-gameplay-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="enshrouded-config-gameplay-heading" className={sectionHeadingClassName}>
                {t.sections.gameplay}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <label
                      htmlFor="enshrouded-config-gameSettingsPreset"
                      className="block text-sm font-semibold text-gray-100"
                    >
                      {t.fields.gameSettingsPreset.label}
                    </label>
                    <code className="mt-0.5 block font-mono text-xs text-amber-300/80">
                      gameSettingsPreset
                    </code>
                  </div>
                  <select
                    id="enshrouded-config-gameSettingsPreset"
                    value={config.gameSettingsPreset}
                    aria-describedby="enshrouded-config-gameSettingsPreset-description"
                    onChange={(event) =>
                      updateConfig(
                        'gameSettingsPreset',
                        event.target.value as EnshroudedDifficultyPreset,
                      )
                    }
                    className={`${fieldControlClassName} sm:w-48`}
                  >
                    {ENSHROUDED_DIFFICULTY_OPTIONS.map((option) => (
                      <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
                        {t.fields.gameSettingsPreset.options[option]}
                      </option>
                    ))}
                  </select>
                </div>
                <p
                  id="enshrouded-config-gameSettingsPreset-description"
                  className="mt-2 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.gameSettingsPreset.description}
                </p>
              </div>

              <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold tracking-tight text-gray-100">
                    {t.sections.custom}
                  </h3>
                  <span
                    className={[
                      'rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium',
                      config.gameSettingsPreset === 'Custom'
                        ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                        : 'border-white/[0.10] bg-white/[0.03] text-gray-500',
                    ].join(' ')}
                  >
                    {config.gameSettingsPreset === 'Custom'
                      ? t.customLabels.active
                      : t.customLabels.autoSwitch}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-400">{t.customHint}</p>
                <p className="mt-2 text-xs leading-relaxed text-amber-200/80">{t.schemaNote}</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {MULTIPLIER_FIELDS.map(({ key, step, min, max }) => {
                    const field = t.fields[key];
                    const inputId = `enshrouded-config-${key}`;
                    return (
                      <div key={key}>
                        <label
                          htmlFor={inputId}
                          className="block font-mono text-xs font-medium text-gray-300"
                        >
                          {field.label}
                        </label>
                        <div className="mt-1.5">
                          <NumberInput
                            id={inputId}
                            value={config[key]}
                            min={min}
                            max={max}
                            step={step}
                            describedBy={`${inputId}-description`}
                            onChange={(value) => updateCustomSetting(key, value)}
                          />
                        </div>
                        <p id={`${inputId}-description`} className="mt-1 text-[11px] leading-snug text-gray-500">
                          <code className="font-mono text-amber-300/70">{key}</code> — {field.description}
                        </p>
                      </div>
                    );
                  })}

                  <div>
                    <label
                      htmlFor="enshrouded-config-dayTimeDuration"
                      className="block font-mono text-xs font-medium text-gray-300"
                    >
                      {t.fields.dayTimeDuration.label}
                    </label>
                    <div className="mt-1.5">
                      <NumberInput
                        id="enshrouded-config-dayTimeDuration"
                        value={config.dayTimeDuration}
                        min={ENSHROUDED_CONFIG_LIMITS.durationMinutes.min}
                        max={ENSHROUDED_CONFIG_LIMITS.durationMinutes.max}
                        step={1}
                        describedBy="enshrouded-config-dayTimeDuration-description"
                        onChange={(value) => updateCustomSetting('dayTimeDuration', value)}
                      />
                    </div>
                    <p
                      id="enshrouded-config-dayTimeDuration-description"
                      className="mt-1 text-[11px] leading-snug text-gray-500"
                    >
                      <code className="font-mono text-amber-300/70">dayTimeDuration</code> —{' '}
                      {t.fields.dayTimeDuration.description}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="enshrouded-config-nightTimeDuration"
                      className="block font-mono text-xs font-medium text-gray-300"
                    >
                      {t.fields.nightTimeDuration.label}
                    </label>
                    <div className="mt-1.5">
                      <NumberInput
                        id="enshrouded-config-nightTimeDuration"
                        value={config.nightTimeDuration}
                        min={ENSHROUDED_CONFIG_LIMITS.durationMinutes.min}
                        max={ENSHROUDED_CONFIG_LIMITS.durationMinutes.max}
                        step={1}
                        describedBy="enshrouded-config-nightTimeDuration-description"
                        onChange={(value) => updateCustomSetting('nightTimeDuration', value)}
                      />
                    </div>
                    <p
                      id="enshrouded-config-nightTimeDuration-description"
                      className="mt-1 text-[11px] leading-snug text-gray-500"
                    >
                      <code className="font-mono text-amber-300/70">nightTimeDuration</code> —{' '}
                      {t.fields.nightTimeDuration.description}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="enshrouded-config-tombstoneMode"
                      className="block font-mono text-xs font-medium text-gray-300"
                    >
                      {t.fields.tombstoneMode.label}
                    </label>
                    <select
                      id="enshrouded-config-tombstoneMode"
                      value={config.tombstoneMode}
                      aria-describedby="enshrouded-config-tombstoneMode-description"
                      onChange={(event) =>
                        updateCustomSetting('tombstoneMode', event.target.value as EnshroudedTombstoneMode)
                      }
                      className={`mt-1.5 ${fieldControlClassName}`}
                    >
                      {ENSHROUDED_TOMBSTONE_OPTIONS.map((option) => (
                        <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
                          {t.fields.tombstoneMode.options[option]}
                        </option>
                      ))}
                    </select>
                    <p
                      id="enshrouded-config-tombstoneMode-description"
                      className="mt-1 text-[11px] leading-snug text-gray-500"
                    >
                      <code className="font-mono text-amber-300/70">tombstoneMode</code> —{' '}
                      {t.fields.tombstoneMode.description}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="enshrouded-config-fromHungerToStarving"
                      className="block font-mono text-xs font-medium text-gray-300"
                    >
                      {t.fields.fromHungerToStarving.label}
                    </label>
                    <div className="mt-1.5">
                      <NumberInput
                        id="enshrouded-config-fromHungerToStarving"
                        value={config.fromHungerToStarving}
                        min={ENSHROUDED_CONFIG_LIMITS.hungerMinutes.min}
                        max={ENSHROUDED_CONFIG_LIMITS.hungerMinutes.max}
                        step={1}
                        describedBy="enshrouded-config-fromHungerToStarving-description"
                        onChange={(value) => updateCustomSetting('fromHungerToStarving', value)}
                      />
                    </div>
                    <p
                      id="enshrouded-config-fromHungerToStarving-description"
                      className="mt-1 text-[11px] leading-snug text-gray-500"
                    >
                      <code className="font-mono text-amber-300/70">fromHungerToStarving</code> —{' '}
                      {t.fields.fromHungerToStarving.description}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="enshrouded-config-flameLevelFogRemoval"
                      className="block font-mono text-xs font-medium text-gray-300"
                    >
                      {t.fields.flameLevelFogRemoval.label}
                    </label>
                    <div className="mt-1.5">
                      <NumberInput
                        id="enshrouded-config-flameLevelFogRemoval"
                        value={config.flameLevelFogRemoval}
                        min={ENSHROUDED_CONFIG_LIMITS.flameLevelFogRemoval.min}
                        max={ENSHROUDED_CONFIG_LIMITS.flameLevelFogRemoval.max}
                        step={1}
                        describedBy="enshrouded-config-flameLevelFogRemoval-description"
                        onChange={(value) => updateCustomSetting('flameLevelFogRemoval', value)}
                      />
                    </div>
                    <p
                      id="enshrouded-config-flameLevelFogRemoval-description"
                      className="mt-1 text-[11px] leading-snug text-gray-500"
                    >
                      <code className="font-mono text-amber-300/70">flameLevelFogRemoval</code> —{' '}
                      {t.fields.flameLevelFogRemoval.description}
                    </p>
                  </div>

                  {SELECT_FIELDS.map(({ key, options }) => {
                    const field = t.fields[key];
                    const inputId = `enshrouded-config-${key}`;
                    return (
                      <div key={key}>
                        <label
                          htmlFor={inputId}
                          className="block font-mono text-xs font-medium text-gray-300"
                        >
                          {field.label}
                        </label>
                        <select
                          id={inputId}
                          value={config[key]}
                          aria-describedby={`${inputId}-description`}
                          onChange={(event) =>
                            updateCustomSetting(
                              key,
                              event.target.value as EnshroudedGameSettings[typeof key],
                            )
                          }
                          className={`mt-1.5 ${fieldControlClassName}`}
                        >
                          {options.map((option) => (
                            <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
                              {option}
                            </option>
                          ))}
                        </select>
                        <p
                          id={`${inputId}-description`}
                          className="mt-1 text-[11px] leading-snug text-gray-500"
                        >
                          <code className="font-mono text-amber-300/70">{key}</code> —{' '}
                          {field.description}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {BOOLEAN_FIELDS.map((key) => (
                    <ToggleCard
                      key={key}
                      id={`enshrouded-config-${key}`}
                      label={t.fields[key].label}
                      hint={t.fields[key].description}
                      checked={config[key]}
                      onToggle={() => updateCustomSetting(key, !config[key])}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="enshrouded-config-usergroups-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              <h2 id="enshrouded-config-usergroups-heading" className={sectionHeadingClassName}>
                {t.sections.userGroups}
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-gray-400">{t.userGroupsHint}</p>
            <p className="mt-2 text-xs leading-relaxed text-gray-400">{t.bannedAccountsNote}</p>

            <div className="mt-5 space-y-3">
              {ENSHROUDED_USER_GROUP_IDS.map((id) => {
                const name = ENSHROUDED_USER_GROUP_NAMES[id];
                const group =
                  config.userGroups.find((item) => item.name === name) ??
                  getDefaultEnshroudedConfig().userGroups.find((item) => item.name === name);
                if (!group) return null;
                return (
                  <UserGroupCard
                    key={id}
                    id={id}
                    group={group}
                    copy={t}
                    onPatch={(patch) => updateUserGroup(id, patch)}
                  />
                );
              })}
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="enshrouded-config-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="enshrouded-config-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] font-medium text-gray-300">
                enshrouded_server.json
              </code>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={t.output.reset}
                  title={t.output.reset}
                  className={actionButtonClassName}
                >
                  <ResetIcon />
                  <span>{t.output.reset}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  className={`${actionButtonClassName} ${
                    copyStatus === 'copied'
                      ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                      : ''
                  }`}
                >
                  {copyStatus === 'copied' ? <CheckIcon /> : <CopyIcon />}
                  <span>{copyLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  aria-label={t.output.download}
                  className={actionButtonClassName}
                >
                  <DownloadIcon />
                  <span>{t.output.download}</span>
                </button>
              </div>
            </div>

            <pre className="max-h-[30rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
              <code>{output}</code>
            </pre>

            <p
              role="status"
              aria-live="polite"
              className={
                statusText
                  ? 'border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2 font-mono text-[11px] tabular-nums text-gray-400'
                  : 'sr-only'
              }
            >
              {statusText}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
