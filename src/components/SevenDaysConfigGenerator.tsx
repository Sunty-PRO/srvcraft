import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  SEVEN_DAYS_CONFIG_LIMITS,
  SEVEN_DAYS_DIFFICULTY_OPTIONS,
  SEVEN_DAYS_DROP_ON_DEATH_OPTIONS,
  SEVEN_DAYS_PLAYER_KILLING_OPTIONS,
  SEVEN_DAYS_VISIBILITY_OPTIONS,
  SEVEN_DAYS_WORLD_OPTIONS,
  SEVEN_DAYS_WORLD_SIZE_OPTIONS,
  SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS,
  getDefaultSevenDaysConfig,
  serializeSevenDaysConfig,
  type SevenDaysServerConfig,
} from '../utils/sevenDaysConfigGenerator';

export interface SevenDaysConfigGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['sevenDaysConfigGenerator'];
}

type CopyStatus = 'copied' | 'error' | null;

const STATUS_DURATION_MS = 2000;
const FILENAME = 'serverconfig.xml';

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 motion-reduce:transition-none';

const sectionCardClassName =
  'rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6';

const sectionHeadingClassName = 'text-xs font-semibold uppercase tracking-wide text-red-300';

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
  onToggle,
}: {
  id: string;
  checked: boolean;
  describedBy?: string;
  onToggle: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={describedBy}
      onClick={onToggle}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-red-500' : 'bg-[#272b34]',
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
    if (!Number.isFinite(parsed)) return;
    const rounded = step < 1 ? Math.round(parsed * 100) / 100 : Math.round(parsed);
    onChange(Math.min(max, Math.max(min, rounded)));
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const parsed = Number(draft);
    const rounded = step < 1 ? Math.round(parsed * 100) / 100 : Math.round(parsed);
    const next = Math.min(max, Math.max(min, rounded));
    onChange(next);
    setDraft(String(next));
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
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
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <label htmlFor={id} className="block cursor-pointer text-sm font-semibold text-gray-100">
            {label}
          </label>
          <code className="mt-0.5 block break-all font-mono text-xs text-red-300/80">
            {keyName}
          </code>
        </div>
        <div className="shrink-0 sm:w-64">{children}</div>
      </div>
      <p id={`${id}-description`} className="mt-2 text-xs leading-relaxed text-gray-400">
        {description}
      </p>
    </div>
  );
}

function NumberCard({
  id,
  label,
  keyName,
  description,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  id: string;
  label: string;
  keyName: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <code className="mt-0.5 block break-all font-mono text-xs text-red-300/80">{keyName}</code>
      <div className="mt-3">
        <NumberInput
          id={id}
          value={value}
          min={min}
          max={max}
          step={step}
          describedBy={`${id}-description`}
          onChange={onChange}
        />
      </div>
      <p id={`${id}-description`} className="mt-2 text-xs leading-relaxed text-gray-400">
        {description}
      </p>
    </div>
  );
}

function SelectCard<T extends string | number>({
  id,
  label,
  keyName,
  description,
  value,
  options,
  optionLabels,
  onChange,
}: {
  id: string;
  label: string;
  keyName: string;
  description: string;
  value: T;
  options: readonly T[];
  optionLabels: Record<string, string>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
            {label}
          </label>
          <code className="mt-0.5 block break-all font-mono text-xs text-red-300/80">
            {keyName}
          </code>
        </div>
        <select
          id={id}
          value={String(value)}
          aria-describedby={`${id}-description`}
          onChange={(event) => {
            const next = event.target.value;
            onChange((typeof value === 'number' ? Number(next) : next) as T);
          }}
          className={`${fieldControlClassName} sm:w-64`}
        >
          {options.map((option) => {
            const key = String(option);
            return (
              <option key={key} value={key} className="bg-[#1e2128] text-gray-100">
                {optionLabels[key] ?? key}
              </option>
            );
          })}
        </select>
      </div>
      <p id={`${id}-description`} className="mt-2 text-xs leading-relaxed text-gray-400">
        {description}
      </p>
    </div>
  );
}

export default function SevenDaysConfigGenerator({
  lang,
  translations,
}: SevenDaysConfigGeneratorProps) {
  const t = translations;
  const [config, setConfig] = useState<SevenDaysServerConfig>(() => getDefaultSevenDaysConfig());
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const update = <K extends keyof SevenDaysServerConfig>(
    key: K,
    value: SevenDaysServerConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const output = useMemo(() => serializeSevenDaysConfig(config), [config]);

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
      trackGoal('tool_copy', { tool: '7-days-to-die-config-generator', file: FILENAME });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: '7-days-to-die-config-generator', file: FILENAME });
  };

  const handleReset = () => {
    setConfig(getDefaultSevenDaysConfig());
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

  const f = t.fields;

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
        <div className="space-y-4">
          <section aria-labelledby="sdtd-server-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-server-heading" className={sectionHeadingClassName}>
                {t.sections.server}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <FieldShell
                id="sdtd-ServerName"
                label={f.ServerName.label}
                keyName="ServerName"
                description={f.ServerName.description}
              >
                <input
                  id="sdtd-ServerName"
                  type="text"
                  value={config.ServerName}
                  placeholder={f.ServerName.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="sdtd-ServerName-description"
                  onChange={(event) => update('ServerName', event.target.value)}
                  className={fieldControlClassName}
                />
              </FieldShell>

              <FieldShell
                id="sdtd-ServerDescription"
                label={f.ServerDescription.label}
                keyName="ServerDescription"
                description={f.ServerDescription.description}
              >
                <input
                  id="sdtd-ServerDescription"
                  type="text"
                  value={config.ServerDescription}
                  placeholder={f.ServerDescription.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="sdtd-ServerDescription-description"
                  onChange={(event) => update('ServerDescription', event.target.value)}
                  className={fieldControlClassName}
                />
              </FieldShell>

              <FieldShell
                id="sdtd-ServerPassword"
                label={f.ServerPassword.label}
                keyName="ServerPassword"
                description={f.ServerPassword.description}
              >
                <input
                  id="sdtd-ServerPassword"
                  type="text"
                  value={config.ServerPassword}
                  placeholder={f.ServerPassword.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="sdtd-ServerPassword-description"
                  onChange={(event) => update('ServerPassword', event.target.value)}
                  className={`${fieldControlClassName} font-mono`}
                />
              </FieldShell>

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="sdtd-ServerPort"
                  label={f.ServerPort.label}
                  keyName="ServerPort"
                  description={f.ServerPort.description}
                  value={config.ServerPort}
                  min={SEVEN_DAYS_CONFIG_LIMITS.port.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.port.max}
                  onChange={(value) => update('ServerPort', value)}
                />
                <NumberCard
                  id="sdtd-ServerMaxPlayerCount"
                  label={f.ServerMaxPlayerCount.label}
                  keyName="ServerMaxPlayerCount"
                  description={f.ServerMaxPlayerCount.description}
                  value={config.ServerMaxPlayerCount}
                  min={SEVEN_DAYS_CONFIG_LIMITS.maxPlayers.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.maxPlayers.max}
                  onChange={(value) => update('ServerMaxPlayerCount', value)}
                />
              </div>

              <SelectCard
                id="sdtd-ServerVisibility"
                label={f.ServerVisibility.label}
                keyName="ServerVisibility"
                description={f.ServerVisibility.description}
                value={config.ServerVisibility}
                options={SEVEN_DAYS_VISIBILITY_OPTIONS}
                optionLabels={f.ServerVisibility.options}
                onChange={(value) => update('ServerVisibility', value)}
              />

              <ToggleCard
                id="sdtd-EACEnabled"
                label={f.EACEnabled.label}
                hint={f.EACEnabled.hint}
                checked={config.EACEnabled}
                onToggle={() => update('EACEnabled', !config.EACEnabled)}
              />
            </div>
          </section>

          <section aria-labelledby="sdtd-world-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-world-heading" className={sectionHeadingClassName}>
                {t.sections.world}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <SelectCard
                id="sdtd-GameWorld"
                label={f.GameWorld.label}
                keyName="GameWorld"
                description={f.GameWorld.description}
                value={config.GameWorld}
                options={SEVEN_DAYS_WORLD_OPTIONS}
                optionLabels={f.GameWorld.options}
                onChange={(value) => update('GameWorld', value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <FieldShell
                  id="sdtd-WorldGenSeed"
                  label={f.WorldGenSeed.label}
                  keyName="WorldGenSeed"
                  description={f.WorldGenSeed.description}
                >
                  <input
                    id="sdtd-WorldGenSeed"
                    type="text"
                    value={config.WorldGenSeed}
                    placeholder={f.WorldGenSeed.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="sdtd-WorldGenSeed-description"
                    onChange={(event) => update('WorldGenSeed', event.target.value)}
                    className={`${fieldControlClassName} font-mono`}
                  />
                </FieldShell>

                <SelectCard
                  id="sdtd-WorldGenSize"
                  label={f.WorldGenSize.label}
                  keyName="WorldGenSize"
                  description={f.WorldGenSize.description}
                  value={config.WorldGenSize}
                  options={SEVEN_DAYS_WORLD_SIZE_OPTIONS}
                  optionLabels={f.WorldGenSize.options}
                  onChange={(value) => update('WorldGenSize', value)}
                />
              </div>

              <FieldShell
                id="sdtd-GameName"
                label={f.GameName.label}
                keyName="GameName"
                description={f.GameName.description}
              >
                <input
                  id="sdtd-GameName"
                  type="text"
                  value={config.GameName}
                  placeholder={f.GameName.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="sdtd-GameName-description"
                  onChange={(event) => update('GameName', event.target.value)}
                  className={`${fieldControlClassName} font-mono`}
                />
              </FieldShell>
            </div>
          </section>

          <section aria-labelledby="sdtd-bloodmoon-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-bloodmoon-heading" className={sectionHeadingClassName}>
                {t.sections.bloodMoon}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <SelectCard
                id="sdtd-GameDifficulty"
                label={f.GameDifficulty.label}
                keyName="GameDifficulty"
                description={f.GameDifficulty.description}
                value={config.GameDifficulty}
                options={SEVEN_DAYS_DIFFICULTY_OPTIONS}
                optionLabels={f.GameDifficulty.options}
                onChange={(value) => update('GameDifficulty', value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="sdtd-DayNightLength"
                  label={f.DayNightLength.label}
                  keyName="DayNightLength"
                  description={f.DayNightLength.description}
                  value={config.DayNightLength}
                  min={SEVEN_DAYS_CONFIG_LIMITS.dayNightLength.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.dayNightLength.max}
                  onChange={(value) => update('DayNightLength', value)}
                />
                <NumberCard
                  id="sdtd-DayLightLength"
                  label={f.DayLightLength.label}
                  keyName="DayLightLength"
                  description={f.DayLightLength.description}
                  value={config.DayLightLength}
                  min={SEVEN_DAYS_CONFIG_LIMITS.daylightLength.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.daylightLength.max}
                  onChange={(value) => update('DayLightLength', value)}
                />
                <NumberCard
                  id="sdtd-BloodMoonFrequency"
                  label={f.BloodMoonFrequency.label}
                  keyName="BloodMoonFrequency"
                  description={f.BloodMoonFrequency.description}
                  value={config.BloodMoonFrequency}
                  min={SEVEN_DAYS_CONFIG_LIMITS.bloodMoonFrequency.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.bloodMoonFrequency.max}
                  onChange={(value) => update('BloodMoonFrequency', value)}
                />
                <NumberCard
                  id="sdtd-BloodMoonRange"
                  label={f.BloodMoonRange.label}
                  keyName="BloodMoonRange"
                  description={f.BloodMoonRange.description}
                  value={config.BloodMoonRange}
                  min={SEVEN_DAYS_CONFIG_LIMITS.bloodMoonRange.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.bloodMoonRange.max}
                  onChange={(value) => update('BloodMoonRange', value)}
                />
                <NumberCard
                  id="sdtd-BloodMoonEnemyCount"
                  label={f.BloodMoonEnemyCount.label}
                  keyName="BloodMoonEnemyCount"
                  description={f.BloodMoonEnemyCount.description}
                  value={config.BloodMoonEnemyCount}
                  min={SEVEN_DAYS_CONFIG_LIMITS.bloodMoonEnemyCount.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.bloodMoonEnemyCount.max}
                  onChange={(value) => update('BloodMoonEnemyCount', value)}
                />
                <NumberCard
                  id="sdtd-MaxSpawnedZombies"
                  label={f.MaxSpawnedZombies.label}
                  keyName="MaxSpawnedZombies"
                  description={f.MaxSpawnedZombies.description}
                  value={config.MaxSpawnedZombies}
                  min={SEVEN_DAYS_CONFIG_LIMITS.maxSpawnedZombies.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.maxSpawnedZombies.max}
                  onChange={(value) => update('MaxSpawnedZombies', value)}
                />
              </div>

              <div className="grid gap-3">
                <SelectCard
                  id="sdtd-ZombieMove"
                  label={f.ZombieMove.label}
                  keyName="ZombieMove"
                  description={f.ZombieMove.description}
                  value={config.ZombieMove}
                  options={SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS}
                  optionLabels={f.ZombieMove.options}
                  onChange={(value) => update('ZombieMove', value)}
                />
                <SelectCard
                  id="sdtd-ZombieMoveNight"
                  label={f.ZombieMoveNight.label}
                  keyName="ZombieMoveNight"
                  description={f.ZombieMoveNight.description}
                  value={config.ZombieMoveNight}
                  options={SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS}
                  optionLabels={f.ZombieMoveNight.options}
                  onChange={(value) => update('ZombieMoveNight', value)}
                />
                <SelectCard
                  id="sdtd-ZombieBMMove"
                  label={f.ZombieBMMove.label}
                  keyName="ZombieBMMove"
                  description={f.ZombieBMMove.description}
                  value={config.ZombieBMMove}
                  options={SEVEN_DAYS_ZOMBIE_SPEED_OPTIONS}
                  optionLabels={f.ZombieBMMove.options}
                  onChange={(value) => update('ZombieBMMove', value)}
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="sdtd-loot-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-loot-heading" className={sectionHeadingClassName}>
                {t.sections.loot}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="sdtd-XPMultiplier"
                  label={f.XPMultiplier.label}
                  keyName="XPMultiplier"
                  description={f.XPMultiplier.description}
                  value={config.XPMultiplier}
                  min={SEVEN_DAYS_CONFIG_LIMITS.xpMultiplier.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.xpMultiplier.max}
                  step={10}
                  onChange={(value) => update('XPMultiplier', value)}
                />
                <NumberCard
                  id="sdtd-LootAbundance"
                  label={f.LootAbundance.label}
                  keyName="LootAbundance"
                  description={f.LootAbundance.description}
                  value={config.LootAbundance}
                  min={SEVEN_DAYS_CONFIG_LIMITS.lootAbundance.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.lootAbundance.max}
                  step={10}
                  onChange={(value) => update('LootAbundance', value)}
                />
                <NumberCard
                  id="sdtd-LootRespawnDays"
                  label={f.LootRespawnDays.label}
                  keyName="LootRespawnDays"
                  description={f.LootRespawnDays.description}
                  value={config.LootRespawnDays}
                  min={SEVEN_DAYS_CONFIG_LIMITS.lootRespawnDays.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.lootRespawnDays.max}
                  onChange={(value) => update('LootRespawnDays', value)}
                />
                <NumberCard
                  id="sdtd-LandClaimExpiryTime"
                  label={f.LandClaimExpiryTime.label}
                  keyName="LandClaimExpiryTime"
                  description={f.LandClaimExpiryTime.description}
                  value={config.LandClaimExpiryTime}
                  min={SEVEN_DAYS_CONFIG_LIMITS.landClaimExpiryTime.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.landClaimExpiryTime.max}
                  onChange={(value) => update('LandClaimExpiryTime', value)}
                />
              </div>

              <SelectCard
                id="sdtd-DropOnDeath"
                label={f.DropOnDeath.label}
                keyName="DropOnDeath"
                description={f.DropOnDeath.description}
                value={config.DropOnDeath}
                options={SEVEN_DAYS_DROP_ON_DEATH_OPTIONS}
                optionLabels={f.DropOnDeath.options}
                onChange={(value) => update('DropOnDeath', value)}
              />
              <SelectCard
                id="sdtd-PlayerKillingMode"
                label={f.PlayerKillingMode.label}
                keyName="PlayerKillingMode"
                description={f.PlayerKillingMode.description}
                value={config.PlayerKillingMode}
                options={SEVEN_DAYS_PLAYER_KILLING_OPTIONS}
                optionLabels={f.PlayerKillingMode.options}
                onChange={(value) => update('PlayerKillingMode', value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="sdtd-LandClaimSize"
                  label={f.LandClaimSize.label}
                  keyName="LandClaimSize"
                  description={f.LandClaimSize.description}
                  value={config.LandClaimSize}
                  min={SEVEN_DAYS_CONFIG_LIMITS.landClaimSize.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.landClaimSize.max}
                  onChange={(value) => update('LandClaimSize', value)}
                />
                <NumberCard
                  id="sdtd-LandClaimDeadZone"
                  label={f.LandClaimDeadZone.label}
                  keyName="LandClaimDeadZone"
                  description={f.LandClaimDeadZone.description}
                  value={config.LandClaimDeadZone}
                  min={SEVEN_DAYS_CONFIG_LIMITS.landClaimDeadZone.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.landClaimDeadZone.max}
                  onChange={(value) => update('LandClaimDeadZone', value)}
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="sdtd-admin-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-admin-heading" className={sectionHeadingClassName}>
                {t.sections.admin}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <ToggleCard
                id="sdtd-TelnetEnabled"
                label={f.TelnetEnabled.label}
                hint={f.TelnetEnabled.hint}
                checked={config.TelnetEnabled}
                onToggle={() => update('TelnetEnabled', !config.TelnetEnabled)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <NumberCard
                  id="sdtd-TelnetPort"
                  label={f.TelnetPort.label}
                  keyName="TelnetPort"
                  description={f.TelnetPort.description}
                  value={config.TelnetPort}
                  min={SEVEN_DAYS_CONFIG_LIMITS.port.min}
                  max={SEVEN_DAYS_CONFIG_LIMITS.port.max}
                  onChange={(value) => update('TelnetPort', value)}
                />
                <FieldShell
                  id="sdtd-TelnetPassword"
                  label={f.TelnetPassword.label}
                  keyName="TelnetPassword"
                  description={f.TelnetPassword.description}
                >
                  <input
                    id="sdtd-TelnetPassword"
                    type="text"
                    value={config.TelnetPassword}
                    placeholder={f.TelnetPassword.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="sdtd-TelnetPassword-description"
                    onChange={(event) => update('TelnetPassword', event.target.value)}
                    className={`${fieldControlClassName} font-mono`}
                  />
                </FieldShell>
              </div>

              <ToggleCard
                id="sdtd-WebDashboardEnabled"
                label={f.WebDashboardEnabled.label}
                hint={f.WebDashboardEnabled.hint}
                checked={config.WebDashboardEnabled}
                onToggle={() => update('WebDashboardEnabled', !config.WebDashboardEnabled)}
              />

              <NumberCard
                id="sdtd-WebDashboardPort"
                label={f.WebDashboardPort.label}
                keyName="WebDashboardPort"
                description={f.WebDashboardPort.description}
                value={config.WebDashboardPort}
                min={SEVEN_DAYS_CONFIG_LIMITS.port.min}
                max={SEVEN_DAYS_CONFIG_LIMITS.port.max}
                onChange={(value) => update('WebDashboardPort', value)}
              />
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="sdtd-config-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="sdtd-config-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] font-medium text-gray-300">
                {FILENAME}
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
                      ? 'border-red-400/50 bg-red-400/10 text-red-300'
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
