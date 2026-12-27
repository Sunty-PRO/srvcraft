import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';
import {
  ZOMBOID_SANDBOX_DEFAULTS,
  ZOMBOID_SANDBOX_PRESETS,
  generateSandboxVars,
  type ZomboidSandboxConfig,
  type ZomboidSandboxPresetId,
} from '../utils/zomboidSandboxGenerator';

export interface ZomboidSandboxGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['sandboxVarsGenerator'];
}

type TabId = 'time' | 'population' | 'lore' | 'loot';
type CopyStatus = 'copied' | 'error' | null;

const TAB_IDS: readonly TabId[] = ['time', 'population', 'lore', 'loot'];
const PRESET_IDS: readonly ZomboidSandboxPresetId[] = [
  'apocalypse',
  'survivor',
  'coop',
  'hardcore',
  'builder',
];
const TOOL_ID = 'pz-sandbox-vars';
const OUTPUT_FILENAME = 'servertest_SandboxVars.lua';
const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none';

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

function optionLabel(options: Record<string, string>, value: number): string {
  return options[String(value)] ?? String(value);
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
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1e2128] motion-reduce:transition-none',
        checked ? 'bg-rose-500' : 'bg-[#272b34]',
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
        <ToggleSwitch
          id={id}
          checked={checked}
          describedBy={`${id}-hint`}
          onToggle={onToggle}
        />
      </div>
    </div>
  );
}

function NumberInput({
  id,
  value,
  min,
  max,
  step,
  precision,
  describedBy,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  step: number;
  precision: number;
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
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, Number(draft)));
    const factor = 10 ** precision;
    const rounded = Math.round(clamped * factor) / factor;
    onChange(rounded);
    setDraft(String(rounded));
  };

  return (
    <input
      id={id}
      type="number"
      inputMode={precision > 0 ? 'decimal' : 'numeric'}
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

function NumberField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  precision = 0,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  precision?: number;
  hint?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <div className="mt-2">
        <NumberInput
          id={id}
          value={value}
          min={min}
          max={max}
          step={step}
          precision={precision}
          describedBy={hint ? `${id}-hint` : undefined}
          onChange={onChange}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-400">
          {hint}
        </p>
      )}
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  options: { value: number; label: string }[];
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300">
        {label}
      </label>
      <select
        id={id}
        value={String(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className={`mt-2 ${fieldControlClassName}`}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={String(option.value)}
            className="bg-[#1e2128] text-gray-100"
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function buildOptions(
  values: readonly number[],
  labels: Record<string, string>,
): { value: number; label: string }[] {
  return values.map((value) => ({ value, label: optionLabel(labels, value) }));
}

export default function ZomboidSandboxGenerator({
  lang,
  translations,
}: ZomboidSandboxGeneratorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl();

  const [config, setConfig] = useState<ZomboidSandboxConfig>(() => ({
    ...ZOMBOID_SANDBOX_DEFAULTS,
  }));
  const [activeTab, setActiveTab] = useState<TabId>('time');
  const [activePreset, setActivePreset] = useState<ZomboidSandboxPresetId | null>('apocalypse');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateField = <K extends keyof ZomboidSandboxConfig>(
    key: K,
    value: ZomboidSandboxConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
    setActivePreset(null);
  };

  const applyPreset = (presetId: ZomboidSandboxPresetId) => {
    setConfig({ ...ZOMBOID_SANDBOX_PRESETS[presetId] });
    setActivePreset(presetId);
  };

  const output = useMemo(() => generateSandboxVars(config, toolUrl), [config, toolUrl]);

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
      trackGoal('tool_copy', { tool: TOOL_ID });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = OUTPUT_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: TOOL_ID });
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

  const dayLengthOptions = buildOptions(
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 18, 24, 27],
    t.time.dayLengthOptions,
  );
  const shutOptions = buildOptions([1, 2, 3, 4, 5, 6, 7, 8, 9], t.time.shutOptions);
  const helicopterOptions = buildOptions([1, 2, 3, 4], t.time.helicopterOptions);
  const metaEventOptions = buildOptions([1, 2, 3], t.time.metaEventOptions);
  const speedOptions = buildOptions([1, 2, 3, 4], t.lore.speedOptions);
  const strengthOptions = buildOptions([1, 2, 3, 4], t.lore.strengthOptions);
  const toughnessOptions = buildOptions([1, 2, 3, 4], t.lore.toughnessOptions);
  const transmissionOptions = buildOptions([1, 2, 3, 4], t.lore.transmissionOptions);
  const mortalityOptions = buildOptions([1, 2, 3, 4, 5, 6, 7], t.lore.mortalityOptions);
  const cognitionOptions = buildOptions([1, 2, 3, 4], t.lore.cognitionOptions);
  const memoryOptions = buildOptions([1, 2, 3, 4, 5, 6], t.lore.memoryOptions);
  const carSpawnOptions = buildOptions([1, 2, 3, 4, 5], t.loot.carSpawnOptions);
  const carDamageOptions = buildOptions([1, 2, 3, 4, 5], t.loot.carDamageOptions);

  const tabClassName = (active: boolean): string =>
    [
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none',
      active
        ? 'border-rose-400/50 bg-rose-500/10 text-rose-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t.quickPresets.label}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESET_IDS.map((presetId) => {
            const active = activePreset === presetId;
            return (
              <button
                key={presetId}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(presetId)}
                className={[
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 motion-reduce:transition-none',
                  active
                    ? 'border-rose-400/50 bg-rose-500/10 text-rose-300'
                    : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                ].join(' ')}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-rose-500' : 'bg-gray-600'}`}
                  aria-hidden="true"
                />
                {t.quickPresets[presetId]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-start">
        <section className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6">
          <div
            role="tablist"
            aria-label={t.tabs.label}
            className="flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-4"
          >
            {TAB_IDS.map((tabId) => (
              <button
                key={tabId}
                id={`sandbox-tab-${tabId}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tabId}
                aria-controls={`sandbox-panel-${tabId}`}
                tabIndex={activeTab === tabId ? 0 : -1}
                onClick={() => setActiveTab(tabId)}
                className={tabClassName(activeTab === tabId)}
              >
                {t.tabs[tabId]}
              </button>
            ))}
          </div>

          <div
            id={`sandbox-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`sandbox-tab-${activeTab}`}
            className="mt-5"
          >
            <h2 className="sr-only">{t.tabs[activeTab]}</h2>
            <p className="mb-5 text-xs leading-relaxed text-gray-400">{t[activeTab].intro}</p>

            {activeTab === 'time' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  id="sandbox-day-length"
                  label={t.time.dayLength}
                  value={config.DayLength}
                  options={dayLengthOptions}
                  onChange={(value) => updateField('DayLength', value)}
                />
                <SelectField
                  id="sandbox-water-shut"
                  label={t.time.waterShut}
                  value={config.WaterShut}
                  options={shutOptions}
                  onChange={(value) => updateField('WaterShut', value)}
                />
                <SelectField
                  id="sandbox-elec-shut"
                  label={t.time.elecShut}
                  value={config.ElecShut}
                  options={shutOptions}
                  onChange={(value) => updateField('ElecShut', value)}
                />
                <SelectField
                  id="sandbox-helicopter"
                  label={t.time.helicopter}
                  value={config.Helicopter}
                  options={helicopterOptions}
                  onChange={(value) => updateField('Helicopter', value)}
                />
                <SelectField
                  id="sandbox-meta-event"
                  label={t.time.metaEvent}
                  value={config.MetaEvent}
                  options={metaEventOptions}
                  onChange={(value) => updateField('MetaEvent', value)}
                />
                <NumberField
                  id="sandbox-xp-multiplier"
                  label={t.time.xpMultiplier}
                  value={config.GlobalMultiplier}
                  min={0}
                  max={100}
                  step={0.1}
                  precision={2}
                  hint={t.time.xpMultiplierHint}
                  onChange={(value) => updateField('GlobalMultiplier', value)}
                />
                <ToggleCard
                  id="sandbox-global-multiplier-toggle"
                  label={t.time.xpMultiplierToggle}
                  hint={t.time.xpMultiplierToggleHint}
                  checked={config.GlobalMultiplierToggle}
                  onToggle={() =>
                    updateField('GlobalMultiplierToggle', !config.GlobalMultiplierToggle)
                  }
                />
                <ToggleCard
                  id="sandbox-multi-hit"
                  label={t.time.multiHit}
                  hint={t.time.multiHitHint}
                  checked={config.MultiHitZombies}
                  onToggle={() =>
                    updateField('MultiHitZombies', !config.MultiHitZombies)
                  }
                />
                <ToggleCard
                  id="sandbox-starter-kit"
                  label={t.time.starterKit}
                  hint={t.time.starterKitHint}
                  checked={config.StarterKit}
                  onToggle={() => updateField('StarterKit', !config.StarterKit)}
                />
              </div>
            )}

            {activeTab === 'population' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  id="sandbox-population-multiplier"
                  label={t.population.populationMultiplier}
                  value={config.PopulationMultiplier}
                  min={0}
                  max={4}
                  step={0.05}
                  precision={2}
                  hint={t.population.populationMultiplierHint}
                  onChange={(value) => updateField('PopulationMultiplier', value)}
                />
                <NumberField
                  id="sandbox-population-start"
                  label={t.population.populationStart}
                  value={config.PopulationStartMultiplier}
                  min={0}
                  max={4}
                  step={0.05}
                  precision={2}
                  hint={t.population.populationStartHint}
                  onChange={(value) => updateField('PopulationStartMultiplier', value)}
                />
                <NumberField
                  id="sandbox-population-peak"
                  label={t.population.populationPeak}
                  value={config.PopulationPeakMultiplier}
                  min={0}
                  max={4}
                  step={0.05}
                  precision={2}
                  hint={t.population.populationPeakHint}
                  onChange={(value) => updateField('PopulationPeakMultiplier', value)}
                />
                <NumberField
                  id="sandbox-population-peak-day"
                  label={t.population.populationPeakDay}
                  value={config.PopulationPeakDay}
                  min={0}
                  max={3650}
                  hint={t.population.populationPeakDayHint}
                  onChange={(value) => updateField('PopulationPeakDay', value)}
                />
                <NumberField
                  id="sandbox-respawn-hours"
                  label={t.population.respawnHours}
                  value={config.RespawnHours}
                  min={0}
                  max={8760}
                  step={0.5}
                  precision={2}
                  hint={t.population.respawnHoursHint}
                  onChange={(value) => updateField('RespawnHours', value)}
                />
                <NumberField
                  id="sandbox-respawn-unseen"
                  label={t.population.respawnUnseen}
                  value={config.RespawnUnseenHours}
                  min={0}
                  max={8760}
                  step={0.5}
                  precision={2}
                  hint={t.population.respawnUnseenHint}
                  onChange={(value) => updateField('RespawnUnseenHours', value)}
                />
                <NumberField
                  id="sandbox-respawn-multiplier"
                  label={t.population.respawnMultiplier}
                  value={config.RespawnMultiplier}
                  min={0}
                  max={1}
                  step={0.01}
                  precision={3}
                  hint={t.population.respawnMultiplierHint}
                  onChange={(value) => updateField('RespawnMultiplier', value)}
                />
                <NumberField
                  id="sandbox-rally-group-size"
                  label={t.population.rallyGroupSize}
                  value={config.RallyGroupSize}
                  min={0}
                  max={1000}
                  hint={t.population.rallyGroupSizeHint}
                  onChange={(value) => updateField('RallyGroupSize', value)}
                />
              </div>
            )}

            {activeTab === 'lore' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  id="sandbox-speed"
                  label={t.lore.speed}
                  value={config.Speed}
                  options={speedOptions}
                  onChange={(value) => updateField('Speed', value)}
                />
                <SelectField
                  id="sandbox-strength"
                  label={t.lore.strength}
                  value={config.Strength}
                  options={strengthOptions}
                  onChange={(value) => updateField('Strength', value)}
                />
                <SelectField
                  id="sandbox-toughness"
                  label={t.lore.toughness}
                  value={config.Toughness}
                  options={toughnessOptions}
                  onChange={(value) => updateField('Toughness', value)}
                />
                <SelectField
                  id="sandbox-transmission"
                  label={t.lore.transmission}
                  value={config.Transmission}
                  options={transmissionOptions}
                  onChange={(value) => updateField('Transmission', value)}
                />
                <SelectField
                  id="sandbox-mortality"
                  label={t.lore.mortality}
                  value={config.Mortality}
                  options={mortalityOptions}
                  onChange={(value) => updateField('Mortality', value)}
                />
                <SelectField
                  id="sandbox-cognition"
                  label={t.lore.cognition}
                  value={config.Cognition}
                  options={cognitionOptions}
                  onChange={(value) => updateField('Cognition', value)}
                />
                <SelectField
                  id="sandbox-memory"
                  label={t.lore.memory}
                  value={config.Memory}
                  options={memoryOptions}
                  onChange={(value) => updateField('Memory', value)}
                />
              </div>
            )}

            {activeTab === 'loot' && (
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {t.loot.lootRarityLabel}
                </p>
                <p className="mb-4 text-xs leading-relaxed text-gray-400">{t.loot.lootScaleHint}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberField
                    id="sandbox-food-loot"
                    label={t.loot.foodLoot}
                    value={config.FoodLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('FoodLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-canned-food-loot"
                    label={t.loot.cannedFoodLoot}
                    value={config.CannedFoodLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('CannedFoodLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-weapon-loot"
                    label={t.loot.weaponLoot}
                    value={config.WeaponLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('WeaponLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-ranged-weapon-loot"
                    label={t.loot.rangedWeaponLoot}
                    value={config.RangedWeaponLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('RangedWeaponLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-ammo-loot"
                    label={t.loot.ammoLoot}
                    value={config.AmmoLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('AmmoLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-medical-loot"
                    label={t.loot.medicalLoot}
                    value={config.MedicalLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('MedicalLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-survival-gears-loot"
                    label={t.loot.survivalGearsLoot}
                    value={config.SurvivalGearsLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('SurvivalGearsLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-mechanics-loot"
                    label={t.loot.mechanicsLoot}
                    value={config.MechanicsLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('MechanicsLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-literature-loot"
                    label={t.loot.literatureLoot}
                    value={config.LiteratureLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('LiteratureLootNew', value)}
                  />
                  <NumberField
                    id="sandbox-skill-book-loot"
                    label={t.loot.skillBookLoot}
                    value={config.SkillBookLoot}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('SkillBookLoot', value)}
                  />
                  <NumberField
                    id="sandbox-recipe-resource-loot"
                    label={t.loot.recipeResourceLoot}
                    value={config.RecipeResourceLoot}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('RecipeResourceLoot', value)}
                  />
                  <NumberField
                    id="sandbox-other-loot"
                    label={t.loot.otherLoot}
                    value={config.OtherLootNew}
                    min={0}
                    max={4}
                    step={0.05}
                    precision={2}
                    onChange={(value) => updateField('OtherLootNew', value)}
                  />
                </div>

                <div className="mt-6 grid gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
                  <SelectField
                    id="sandbox-car-spawn-rate"
                    label={t.loot.carSpawnRate}
                    value={config.CarSpawnRate}
                    options={carSpawnOptions}
                    onChange={(value) => updateField('CarSpawnRate', value)}
                  />
                  <NumberField
                    id="sandbox-car-gas-consumption"
                    label={t.loot.carGasConsumption}
                    value={config.CarGasConsumption}
                    min={0}
                    max={5}
                    step={0.1}
                    precision={2}
                    hint={t.loot.carGasConsumptionHint}
                    onChange={(value) => updateField('CarGasConsumption', value)}
                  />
                  <SelectField
                    id="sandbox-car-damage"
                    label={t.loot.carDamage}
                    value={config.DamageToPlayerFromHitByACar}
                    options={carDamageOptions}
                    onChange={(value) => updateField('DamageToPlayerFromHitByACar', value)}
                  />
                </div>

                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {t.loot.lootRespawnLabel}
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField
                      id="sandbox-hours-for-loot-respawn"
                      label={t.loot.hoursForLootRespawn}
                      value={config.HoursForLootRespawn}
                      min={0}
                      max={8760}
                      hint={t.loot.hoursForLootRespawnHint}
                      onChange={(value) => updateField('HoursForLootRespawn', value)}
                    />
                    <NumberField
                      id="sandbox-max-items-for-loot-respawn"
                      label={t.loot.maxItemsForLootRespawn}
                      value={config.MaxItemsForLootRespawn}
                      min={0}
                      max={1000}
                      hint={t.loot.maxItemsForLootRespawnHint}
                      onChange={(value) => updateField('MaxItemsForLootRespawn', value)}
                    />
                  </div>
                  <div className="mt-4">
                    <ToggleCard
                      id="sandbox-construction-prevents-loot-respawn"
                      label={t.loot.constructionPreventsLootRespawn}
                      hint={t.loot.constructionPreventsLootRespawnHint}
                      checked={config.ConstructionPreventsLootRespawn}
                      onToggle={() =>
                        updateField(
                          'ConstructionPreventsLootRespawn',
                          !config.ConstructionPreventsLootRespawn,
                        )
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside
          aria-labelledby="sandbox-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="sandbox-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium text-gray-300">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
                {t.output.filename}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  className={`${actionButtonClassName} ${
                    copyStatus === 'copied'
                      ? 'border-rose-400/50 bg-rose-500/10 text-rose-300'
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

            <pre className="max-h-[34rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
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

            <div className="space-y-1.5 border-t border-white/[0.08] px-4 py-3 text-xs leading-relaxed text-gray-400">
              <p>{t.output.pathHint}</p>
              <p className="border-l-2 border-rose-500/50 pl-2.5 text-gray-300">
                {t.output.serverNameNote}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
