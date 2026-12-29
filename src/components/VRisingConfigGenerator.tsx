import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  VRISING_CASTLE_DAMAGE_OPTIONS,
  VRISING_CASTLE_HEART_DAMAGE_OPTIONS,
  VRISING_CONFIG_LIMITS,
  VRISING_DAY_OF_RESET_OPTIONS,
  VRISING_DIFFICULTY_OPTIONS,
  VRISING_DIFFICULTY_PRESET_OPTIONS,
  VRISING_GAME_MODE_OPTIONS,
  VRISING_PLAYER_DAMAGE_OPTIONS,
  VRISING_SIEGE_WEAPON_HEALTH_OPTIONS,
  getDefaultVRisingConfig,
  serializeVRisingGameSettings,
  serializeVRisingHostSettings,
  type VRisingCastleDamageMode,
  type VRisingCastleHeartDamageMode,
  type VRisingDayOfReset,
  type VRisingGameDifficulty,
  type VRisingGameDifficultyPreset,
  type VRisingGameModeType,
  type VRisingGameSettings,
  type VRisingHostSettings,
  type VRisingPlayerDamageMode,
  type VRisingSiegeWeaponHealth,
} from '../utils/vRisingConfigGenerator';

export interface VRisingConfigGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['vRisingConfigGenerator'];
}

type ActiveFile = 'host' | 'game';
type CopyStatus = 'copied' | 'error' | null;

const STATUS_DURATION_MS = 2000;
const ACTIVE_FILES: readonly ActiveFile[] = ['host', 'game'];

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 motion-reduce:transition-none';

const sectionCardClassName =
  'rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6';

const sectionHeadingClassName = 'text-xs font-semibold uppercase tracking-wide text-red-300';

const HOST_TEXT_FIELDS = ['Name', 'Description', 'Password', 'SaveName'] as const;
type HostTextFieldKey = (typeof HOST_TEXT_FIELDS)[number];

const MULTIPLIER_FIELDS: readonly {
  key: keyof Pick<
    VRisingGameSettings,
    | 'InventoryStacksModifier'
    | 'DropTableModifier_General'
    | 'DropTableModifier_Missions'
    | 'MaterialYieldModifier_Global'
    | 'CraftRateModifier'
    | 'RefinementRateModifier'
    | 'BloodDrainModifier'
    | 'DurabilityDrainModifier'
  >;
}[] = [
  { key: 'InventoryStacksModifier' },
  { key: 'DropTableModifier_General' },
  { key: 'DropTableModifier_Missions' },
  { key: 'MaterialYieldModifier_Global' },
  { key: 'CraftRateModifier' },
  { key: 'RefinementRateModifier' },
  { key: 'BloodDrainModifier' },
  { key: 'DurabilityDrainModifier' },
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
          <code className="mt-0.5 block break-all font-mono text-xs text-red-300/80">
            {keyName}
          </code>
        </div>
        <div className="shrink-0 sm:w-56">{children}</div>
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

function SelectCard({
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
  value: string;
  options: readonly string[];
  optionLabels: Record<string, string>;
  onChange: (value: string) => void;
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
          value={value}
          aria-describedby={`${id}-description`}
          onChange={(event) => onChange(event.target.value)}
          className={`${fieldControlClassName} sm:w-56`}
        >
          {options.map((option) => (
            <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
              {optionLabels[option] ?? option}
            </option>
          ))}
        </select>
      </div>
      <p id={`${id}-description`} className="mt-2 text-xs leading-relaxed text-gray-400">
        {description}
      </p>
    </div>
  );
}

export default function VRisingConfigGenerator({
  lang,
  translations,
}: VRisingConfigGeneratorProps) {
  const t = translations;
  const [config, setConfig] = useState(() => getDefaultVRisingConfig());
  const [activeFile, setActiveFile] = useState<ActiveFile>('host');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateHost = <K extends keyof VRisingHostSettings>(
    key: K,
    value: VRisingHostSettings[K],
  ) => {
    setConfig((previous) => ({
      ...previous,
      host: { ...previous.host, [key]: value },
    }));
  };

  const updateRcon = <K extends keyof VRisingHostSettings['Rcon']>(
    key: K,
    value: VRisingHostSettings['Rcon'][K],
  ) => {
    setConfig((previous) => ({
      ...previous,
      host: {
        ...previous.host,
        Rcon: { ...previous.host.Rcon, [key]: value },
      },
    }));
  };

  const updateGame = <K extends keyof VRisingGameSettings>(
    key: K,
    value: VRisingGameSettings[K],
  ) => {
    setConfig((previous) => ({
      ...previous,
      game: { ...previous.game, [key]: value },
    }));
  };

  const updateGameTime = <K extends keyof VRisingGameSettings['GameTimeModifiers']>(
    key: K,
    value: VRisingGameSettings['GameTimeModifiers'][K],
  ) => {
    setConfig((previous) => ({
      ...previous,
      game: {
        ...previous.game,
        GameTimeModifiers: { ...previous.game.GameTimeModifiers, [key]: value },
      },
    }));
  };

  const hostOutput = useMemo(() => serializeVRisingHostSettings(config.host), [config.host]);
  const gameOutput = useMemo(() => serializeVRisingGameSettings(config.game), [config.game]);
  const output = activeFile === 'host' ? hostOutput : gameOutput;
  const filename = activeFile === 'host' ? 'ServerHostSettings.json' : 'ServerGameSettings.json';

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
      trackGoal('tool_copy', { tool: 'v-rising-config-generator', file: filename });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: 'v-rising-config-generator', file: filename });
  };

  const handleReset = () => {
    const defaults = getDefaultVRisingConfig();
    setConfig((previous) =>
      activeFile === 'host'
        ? { ...previous, host: defaults.host }
        : { ...previous, game: defaults.game },
    );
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

  const tabClassName = (active: boolean): string =>
    [
      'rounded-md border px-3 py-2 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 motion-reduce:transition-none',
      active
        ? 'border-red-400/50 bg-red-400/10 text-red-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div
        role="tablist"
        aria-label={t.output.title}
        className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-white/[0.10] bg-[#1e2128] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
      >
        {ACTIVE_FILES.map((file) => (
          <button
            key={file}
            id={`vrising-tab-${file}`}
            type="button"
            role="tab"
            aria-selected={activeFile === file}
            aria-controls={`vrising-panel-${file}`}
            onClick={() => setActiveFile(file)}
            className={tabClassName(activeFile === file)}
          >
            {t.output.tabs[file]}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-start">
        <div className="space-y-4">
          {activeFile === 'host' ? (
            <div
              id="vrising-panel-host"
              role="tabpanel"
              aria-labelledby="vrising-tab-host"
              className="space-y-4"
            >
              <section
                aria-labelledby="vrising-host-core-heading"
                className={sectionCardClassName}
              >
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  <h2 id="vrising-host-core-heading" className={sectionHeadingClassName}>
                    {t.sections.hostCore}
                  </h2>
                </div>

                <div className="mt-5 space-y-3">
                  {HOST_TEXT_FIELDS.map((key) => {
                    const field = t.fields[key];
                    const inputId = `vrising-host-${key}`;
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
                          value={config.host[key as HostTextFieldKey]}
                          placeholder={field.placeholder}
                          autoComplete="off"
                          spellCheck={false}
                          aria-describedby={`${inputId}-description`}
                          onChange={(event) =>
                            updateHost(key as HostTextFieldKey, event.target.value)
                          }
                          className={`${fieldControlClassName} ${key === 'Name' || key === 'Description' ? '' : 'font-mono'}`}
                        />
                      </FieldShell>
                    );
                  })}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumberCard
                      id="vrising-host-Port"
                      label={t.fields.Port.label}
                      keyName="Port"
                      description={t.fields.Port.description}
                      value={config.host.Port}
                      min={VRISING_CONFIG_LIMITS.port.min}
                      max={VRISING_CONFIG_LIMITS.port.max}
                      onChange={(value) => updateHost('Port', value)}
                    />
                    <NumberCard
                      id="vrising-host-QueryPort"
                      label={t.fields.QueryPort.label}
                      keyName="QueryPort"
                      description={t.fields.QueryPort.description}
                      value={config.host.QueryPort}
                      min={VRISING_CONFIG_LIMITS.port.min}
                      max={VRISING_CONFIG_LIMITS.port.max}
                      onChange={(value) => updateHost('QueryPort', value)}
                    />
                    <NumberCard
                      id="vrising-host-MaxConnectedUsers"
                      label={t.fields.MaxConnectedUsers.label}
                      keyName="MaxConnectedUsers"
                      description={t.fields.MaxConnectedUsers.description}
                      value={config.host.MaxConnectedUsers}
                      min={VRISING_CONFIG_LIMITS.maxConnectedUsers.min}
                      max={VRISING_CONFIG_LIMITS.maxConnectedUsers.max}
                      onChange={(value) => updateHost('MaxConnectedUsers', value)}
                    />
                    <NumberCard
                      id="vrising-host-MaxConnectedAdmins"
                      label={t.fields.MaxConnectedAdmins.label}
                      keyName="MaxConnectedAdmins"
                      description={t.fields.MaxConnectedAdmins.description}
                      value={config.host.MaxConnectedAdmins}
                      min={VRISING_CONFIG_LIMITS.maxConnectedAdmins.min}
                      max={VRISING_CONFIG_LIMITS.maxConnectedAdmins.max}
                      onChange={(value) => updateHost('MaxConnectedAdmins', value)}
                    />
                  </div>
                </div>
              </section>

              <section
                aria-labelledby="vrising-host-presets-heading"
                className={sectionCardClassName}
              >
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  <h2 id="vrising-host-presets-heading" className={sectionHeadingClassName}>
                    {t.sections.presets}
                  </h2>
                </div>

                <div className="mt-5 space-y-3">
                  <SelectCard
                    id="vrising-host-GameDifficultyPreset"
                    label={t.fields.GameDifficultyPreset.label}
                    keyName="GameDifficultyPreset"
                    description={t.fields.GameDifficultyPreset.description}
                    value={config.host.GameDifficultyPreset}
                    options={VRISING_DIFFICULTY_PRESET_OPTIONS}
                    optionLabels={t.fields.GameDifficultyPreset.options}
                    onChange={(value) =>
                      updateHost(
                        'GameDifficultyPreset',
                        value as VRisingGameDifficultyPreset,
                      )
                    }
                  />
                  <FieldShell
                    id="vrising-host-GameSettingsPreset"
                    label={t.fields.GameSettingsPreset.label}
                    keyName="GameSettingsPreset"
                    description={t.fields.GameSettingsPreset.description}
                  >
                    <input
                      id="vrising-host-GameSettingsPreset"
                      type="text"
                      value={config.host.GameSettingsPreset}
                      placeholder={t.fields.GameSettingsPreset.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-describedby="vrising-host-GameSettingsPreset-description"
                      onChange={(event) =>
                        updateHost('GameSettingsPreset', event.target.value)
                      }
                      className={`${fieldControlClassName} font-mono`}
                    />
                  </FieldShell>
                </div>
              </section>

              <section
                aria-labelledby="vrising-host-listing-heading"
                className={sectionCardClassName}
              >
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  <h2 id="vrising-host-listing-heading" className={sectionHeadingClassName}>
                    {t.sections.listing}
                  </h2>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ToggleCard
                      id="vrising-host-ListOnSteam"
                      label={t.fields.ListOnSteam.label}
                      hint={t.fields.ListOnSteam.description}
                      checked={config.host.ListOnSteam}
                      onToggle={() => updateHost('ListOnSteam', !config.host.ListOnSteam)}
                    />
                    <ToggleCard
                      id="vrising-host-ListOnEOS"
                      label={t.fields.ListOnEOS.label}
                      hint={t.fields.ListOnEOS.description}
                      checked={config.host.ListOnEOS}
                      onToggle={() => updateHost('ListOnEOS', !config.host.ListOnEOS)}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumberCard
                      id="vrising-host-AutoSaveCount"
                      label={t.fields.AutoSaveCount.label}
                      keyName="AutoSaveCount"
                      description={t.fields.AutoSaveCount.description}
                      value={config.host.AutoSaveCount}
                      min={VRISING_CONFIG_LIMITS.autoSaveCount.min}
                      max={VRISING_CONFIG_LIMITS.autoSaveCount.max}
                      onChange={(value) => updateHost('AutoSaveCount', value)}
                    />
                    <NumberCard
                      id="vrising-host-AutoSaveInterval"
                      label={t.fields.AutoSaveInterval.label}
                      keyName="AutoSaveInterval"
                      description={t.fields.AutoSaveInterval.description}
                      value={config.host.AutoSaveInterval}
                      min={VRISING_CONFIG_LIMITS.autoSaveInterval.min}
                      max={VRISING_CONFIG_LIMITS.autoSaveInterval.max}
                      step={10}
                      onChange={(value) => updateHost('AutoSaveInterval', value)}
                    />
                  </div>
                </div>
              </section>

              <details className={sectionCardClassName}>
                <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold uppercase tracking-wide text-red-300 [&::-webkit-details-marker]:hidden">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  {t.sections.advancedHost}
                </summary>

                <div className="mt-5 space-y-3">
                  <FieldShell
                    id="vrising-host-Address"
                    label={t.fields.Address.label}
                    keyName="Address"
                    description={t.fields.Address.description}
                  >
                    <input
                      id="vrising-host-Address"
                      type="text"
                      value={config.host.Address}
                      placeholder={t.fields.Address.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-describedby="vrising-host-Address-description"
                      onChange={(event) => updateHost('Address', event.target.value)}
                      className={`${fieldControlClassName} font-mono`}
                    />
                  </FieldShell>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <ToggleCard
                      id="vrising-host-HideIPAddress"
                      label={t.fields.HideIPAddress.label}
                      hint={t.fields.HideIPAddress.description}
                      checked={config.host.HideIPAddress}
                      onToggle={() => updateHost('HideIPAddress', !config.host.HideIPAddress)}
                    />
                    <ToggleCard
                      id="vrising-host-Secure"
                      label={t.fields.Secure.label}
                      hint={t.fields.Secure.description}
                      checked={config.host.Secure}
                      onToggle={() => updateHost('Secure', !config.host.Secure)}
                    />
                    <ToggleCard
                      id="vrising-host-LanMode"
                      label={t.fields.LanMode.label}
                      hint={t.fields.LanMode.description}
                      checked={config.host.LanMode}
                      onToggle={() => updateHost('LanMode', !config.host.LanMode)}
                    />
                    <ToggleCard
                      id="vrising-host-LowerFPSWhenEmpty"
                      label={t.fields.LowerFPSWhenEmpty.label}
                      hint={t.fields.LowerFPSWhenEmpty.description}
                      checked={config.host.LowerFPSWhenEmpty}
                      onToggle={() =>
                        updateHost('LowerFPSWhenEmpty', !config.host.LowerFPSWhenEmpty)
                      }
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumberCard
                      id="vrising-host-ServerFps"
                      label={t.fields.ServerFps.label}
                      keyName="ServerFps"
                      description={t.fields.ServerFps.description}
                      value={config.host.ServerFps}
                      min={VRISING_CONFIG_LIMITS.serverFps.min}
                      max={VRISING_CONFIG_LIMITS.serverFps.max}
                      onChange={(value) => updateHost('ServerFps', value)}
                    />
                    <NumberCard
                      id="vrising-host-LowerFPSWhenEmptyValue"
                      label={t.fields.LowerFPSWhenEmptyValue.label}
                      keyName="LowerFPSWhenEmptyValue"
                      description={t.fields.LowerFPSWhenEmptyValue.description}
                      value={config.host.LowerFPSWhenEmptyValue}
                      min={VRISING_CONFIG_LIMITS.lowerFpsWhenEmptyValue.min}
                      max={VRISING_CONFIG_LIMITS.lowerFpsWhenEmptyValue.max}
                      onChange={(value) => updateHost('LowerFPSWhenEmptyValue', value)}
                    />
                    <NumberCard
                      id="vrising-host-ResetDaysInterval"
                      label={t.fields.ResetDaysInterval.label}
                      keyName="ResetDaysInterval"
                      description={t.fields.ResetDaysInterval.description}
                      value={config.host.ResetDaysInterval}
                      min={VRISING_CONFIG_LIMITS.resetDaysInterval.min}
                      max={VRISING_CONFIG_LIMITS.resetDaysInterval.max}
                      onChange={(value) => updateHost('ResetDaysInterval', value)}
                    />
                    <NumberCard
                      id="vrising-host-SafeReconnectTime"
                      label={t.fields.SafeReconnectTime.label}
                      keyName="SafeReconnectTime"
                      description={t.fields.SafeReconnectTime.description}
                      value={config.host.SafeReconnectTime}
                      min={VRISING_CONFIG_LIMITS.safeReconnectTime.min}
                      max={VRISING_CONFIG_LIMITS.safeReconnectTime.max}
                      onChange={(value) => updateHost('SafeReconnectTime', value)}
                    />
                    <NumberCard
                      id="vrising-host-SafeReconnectSlots"
                      label={t.fields.SafeReconnectSlots.label}
                      keyName="SafeReconnectSlots"
                      description={t.fields.SafeReconnectSlots.description}
                      value={config.host.SafeReconnectSlots}
                      min={VRISING_CONFIG_LIMITS.safeReconnectSlots.min}
                      max={VRISING_CONFIG_LIMITS.safeReconnectSlots.max}
                      onChange={(value) => updateHost('SafeReconnectSlots', value)}
                    />
                  </div>

                  <SelectCard
                    id="vrising-host-DayOfReset"
                    label={t.fields.DayOfReset.label}
                    keyName="DayOfReset"
                    description={t.fields.DayOfReset.description}
                    value={config.host.DayOfReset}
                    options={VRISING_DAY_OF_RESET_OPTIONS}
                    optionLabels={t.fields.DayOfReset.options}
                    onChange={(value) => updateHost('DayOfReset', value as VRisingDayOfReset)}
                  />

                  <FieldShell
                    id="vrising-host-AutoSaveSmartKeep"
                    label={t.fields.AutoSaveSmartKeep.label}
                    keyName="AutoSaveSmartKeep"
                    description={t.fields.AutoSaveSmartKeep.description}
                  >
                    <input
                      id="vrising-host-AutoSaveSmartKeep"
                      type="text"
                      value={config.host.AutoSaveSmartKeep}
                      placeholder={t.fields.AutoSaveSmartKeep.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-describedby="vrising-host-AutoSaveSmartKeep-description"
                      onChange={(event) => updateHost('AutoSaveSmartKeep', event.target.value)}
                      className={`${fieldControlClassName} font-mono`}
                    />
                  </FieldShell>
                </div>
              </details>

              <section aria-labelledby="vrising-host-rcon-heading" className={sectionCardClassName}>
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  <h2 id="vrising-host-rcon-heading" className={sectionHeadingClassName}>
                    {t.sections.rcon}
                  </h2>
                </div>

                <div className="mt-5 space-y-3">
                  <ToggleCard
                    id="vrising-host-RconEnabled"
                    label={t.fields.RconEnabled.label}
                    hint={t.fields.RconEnabled.description}
                    checked={config.host.Rcon.Enabled}
                    onToggle={() => updateRcon('Enabled', !config.host.Rcon.Enabled)}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumberCard
                      id="vrising-host-RconPort"
                      label={t.fields.RconPort.label}
                      keyName="Rcon.Port"
                      description={t.fields.RconPort.description}
                      value={config.host.Rcon.Port}
                      min={VRISING_CONFIG_LIMITS.rconPort.min}
                      max={VRISING_CONFIG_LIMITS.rconPort.max}
                      onChange={(value) => updateRcon('Port', value)}
                    />
                    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                      <label
                        htmlFor="vrising-host-RconPassword"
                        className="block text-sm font-semibold text-gray-100"
                      >
                        {t.fields.RconPassword.label}
                      </label>
                      <code className="mt-0.5 block font-mono text-xs text-red-300/80">
                        Rcon.Password
                      </code>
                      <div className="mt-3">
                        <input
                          id="vrising-host-RconPassword"
                          type="text"
                          value={config.host.Rcon.Password}
                          placeholder={t.fields.RconPassword.placeholder}
                          autoComplete="off"
                          spellCheck={false}
                          aria-describedby="vrising-host-RconPassword-description"
                          onChange={(event) => updateRcon('Password', event.target.value)}
                          className={`${fieldControlClassName} font-mono`}
                        />
                      </div>
                      <p
                        id="vrising-host-RconPassword-description"
                        className="mt-2 text-xs leading-relaxed text-gray-400"
                      >
                        {t.fields.RconPassword.description}
                      </p>
                    </div>
                  </div>
                  <FieldShell
                    id="vrising-host-RconBindAddress"
                    label={t.fields.RconBindAddress.label}
                    keyName="Rcon.BindAddress"
                    description={t.fields.RconBindAddress.description}
                  >
                    <input
                      id="vrising-host-RconBindAddress"
                      type="text"
                      value={config.host.Rcon.BindAddress}
                      placeholder={t.fields.RconBindAddress.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-describedby="vrising-host-RconBindAddress-description"
                      onChange={(event) => updateRcon('BindAddress', event.target.value)}
                      className={`${fieldControlClassName} font-mono`}
                    />
                  </FieldShell>
                </div>
              </section>
            </div>
          ) : (
            <div
              id="vrising-panel-game"
              role="tabpanel"
              aria-labelledby="vrising-tab-game"
              className="space-y-4"
            >
              <section
                aria-labelledby="vrising-game-gameplay-heading"
                className={sectionCardClassName}
              >
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  <h2 id="vrising-game-gameplay-heading" className={sectionHeadingClassName}>
                    {t.sections.gameplay}
                  </h2>
                </div>

                <div className="mt-5 space-y-3">
                  <SelectCard
                    id="vrising-game-GameDifficulty"
                    label={t.fields.GameDifficulty.label}
                    keyName="GameDifficulty"
                    description={t.fields.GameDifficulty.description}
                    value={String(config.game.GameDifficulty)}
                    options={VRISING_DIFFICULTY_OPTIONS.map(String)}
                    optionLabels={t.fields.GameDifficulty.options}
                    onChange={(value) =>
                      updateGame('GameDifficulty', Number(value) as VRisingGameDifficulty)
                    }
                  />
                  <SelectCard
                    id="vrising-game-GameModeType"
                    label={t.fields.GameModeType.label}
                    keyName="GameModeType"
                    description={t.fields.GameModeType.description}
                    value={String(config.game.GameModeType)}
                    options={VRISING_GAME_MODE_OPTIONS.map(String)}
                    optionLabels={t.fields.GameModeType.options}
                    onChange={(value) =>
                      updateGame('GameModeType', Number(value) as VRisingGameModeType)
                    }
                  />
                  <SelectCard
                    id="vrising-game-CastleDamageMode"
                    label={t.fields.CastleDamageMode.label}
                    keyName="CastleDamageMode"
                    description={t.fields.CastleDamageMode.description}
                    value={String(config.game.CastleDamageMode)}
                    options={VRISING_CASTLE_DAMAGE_OPTIONS.map(String)}
                    optionLabels={t.fields.CastleDamageMode.options}
                    onChange={(value) =>
                      updateGame('CastleDamageMode', Number(value) as VRisingCastleDamageMode)
                    }
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumberCard
                      id="vrising-game-ClanSize"
                      label={t.fields.ClanSize.label}
                      keyName="ClanSize"
                      description={t.fields.ClanSize.description}
                      value={config.game.ClanSize}
                      min={VRISING_CONFIG_LIMITS.clanSize.min}
                      max={VRISING_CONFIG_LIMITS.clanSize.max}
                      onChange={(value) => updateGame('ClanSize', value)}
                    />
                    <div className="space-y-3">
                      <ToggleCard
                        id="vrising-game-TeleportBoundItems"
                        label={t.fields.TeleportBoundItems.label}
                        hint={t.fields.TeleportBoundItems.description}
                        checked={config.game.TeleportBoundItems}
                        onToggle={() =>
                          updateGame('TeleportBoundItems', !config.game.TeleportBoundItems)
                        }
                      />
                      <ToggleCard
                        id="vrising-game-BatBoundItems"
                        label={t.fields.BatBoundItems.label}
                        hint={t.fields.BatBoundItems.description}
                        checked={config.game.BatBoundItems}
                        onToggle={() => updateGame('BatBoundItems', !config.game.BatBoundItems)}
                      />
                    </div>
                  </div>
                </div>
              </section>

              <details className={sectionCardClassName}>
                <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold uppercase tracking-wide text-red-300 [&::-webkit-details-marker]:hidden">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  {t.sections.advancedCombat}
                </summary>

                <div className="mt-5 space-y-3">
                  <SelectCard
                    id="vrising-game-PlayerDamageMode"
                    label={t.fields.PlayerDamageMode.label}
                    keyName="PlayerDamageMode"
                    description={t.fields.PlayerDamageMode.description}
                    value={String(config.game.PlayerDamageMode)}
                    options={VRISING_PLAYER_DAMAGE_OPTIONS.map(String)}
                    optionLabels={t.fields.PlayerDamageMode.options}
                    onChange={(value) =>
                      updateGame('PlayerDamageMode', Number(value) as VRisingPlayerDamageMode)
                    }
                  />
                  <SelectCard
                    id="vrising-game-CastleHeartDamageMode"
                    label={t.fields.CastleHeartDamageMode.label}
                    keyName="CastleHeartDamageMode"
                    description={t.fields.CastleHeartDamageMode.description}
                    value={String(config.game.CastleHeartDamageMode)}
                    options={VRISING_CASTLE_HEART_DAMAGE_OPTIONS.map(String)}
                    optionLabels={t.fields.CastleHeartDamageMode.options}
                    onChange={(value) =>
                      updateGame(
                        'CastleHeartDamageMode',
                        Number(value) as VRisingCastleHeartDamageMode,
                      )
                    }
                  />
                  <SelectCard
                    id="vrising-game-SiegeWeaponHealth"
                    label={t.fields.SiegeWeaponHealth.label}
                    keyName="SiegeWeaponHealth"
                    description={t.fields.SiegeWeaponHealth.description}
                    value={String(config.game.SiegeWeaponHealth)}
                    options={VRISING_SIEGE_WEAPON_HEALTH_OPTIONS.map(String)}
                    optionLabels={t.fields.SiegeWeaponHealth.options}
                    onChange={(value) =>
                      updateGame(
                        'SiegeWeaponHealth',
                        Number(value) as VRisingSiegeWeaponHealth,
                      )
                    }
                  />
                </div>
              </details>

              <section
                aria-labelledby="vrising-game-multipliers-heading"
                className={sectionCardClassName}
              >
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                  <h2 id="vrising-game-multipliers-heading" className={sectionHeadingClassName}>
                    {t.sections.multipliers}
                  </h2>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {MULTIPLIER_FIELDS.map(({ key }) => {
                    const field = t.fields[key];
                    const inputId = `vrising-game-${key}`;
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
                            value={config.game[key]}
                            min={VRISING_CONFIG_LIMITS.multiplier.min}
                            max={VRISING_CONFIG_LIMITS.multiplier.max}
                            step={0.1}
                            describedBy={`${inputId}-description`}
                            onChange={(value) => updateGame(key, value)}
                          />
                        </div>
                        <p
                          id={`${inputId}-description`}
                          className="mt-1 text-[11px] leading-snug text-gray-500"
                        >
                          <code className="font-mono text-red-300/70">{key}</code> —{' '}
                          {field.description}
                        </p>
                      </div>
                    );
                  })}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="vrising-game-DayDurationInSeconds"
                      className="block font-mono text-xs font-medium text-gray-300"
                    >
                      {t.fields.DayDurationInSeconds.label}
                    </label>
                    <div className="mt-1.5 max-w-xs">
                      <NumberInput
                        id="vrising-game-DayDurationInSeconds"
                        value={config.game.GameTimeModifiers.DayDurationInSeconds}
                        min={VRISING_CONFIG_LIMITS.dayDuration.min}
                        max={VRISING_CONFIG_LIMITS.dayDuration.max}
                        step={60}
                        describedBy="vrising-game-DayDurationInSeconds-description"
                        onChange={(value) => updateGameTime('DayDurationInSeconds', value)}
                      />
                    </div>
                    <p
                      id="vrising-game-DayDurationInSeconds-description"
                      className="mt-1 text-[11px] leading-snug text-gray-500"
                    >
                      <code className="font-mono text-red-300/70">
                        GameTimeModifiers.DayDurationInSeconds
                      </code>{' '}
                      — {t.fields.DayDurationInSeconds.description}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>

        <aside
          aria-labelledby="vrising-config-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="vrising-config-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] font-medium text-gray-300">
                {filename}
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
