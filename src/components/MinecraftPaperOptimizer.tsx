import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { trackGoal } from '../utils/analytics';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';
import {
  PRESETS,
  PRESET_IDS,
  generateBukkitYml,
  generatePaperWorldDefaultsYml,
  generateSpigotYml,
  type OptimizerSettings,
  type PresetId,
  type PresetSelection,
  type RedstoneImplementation,
} from '../utils/paperOptimizer';

export interface PaperOptimizerTranslations {
  title: string;
  description: string;
  presets: {
    label: string;
    custom: string;
    items: Record<
      PresetId,
      {
        name: string;
        players: string;
        description: string;
        farms: string;
        tps: string;
      }
    >;
  };
  fineTuning: {
    title: string;
    show: string;
    hide: string;
    units: {
      blocks: string;
      chunksPerTick: string;
    };
    sliders: {
      spawnMonsters: { label: string; hint: string };
      activationMonsters: { label: string; hint: string };
      mergeItemRadius: { label: string; hint: string };
      maxEntityCollisions: { label: string; hint: string };
      maxAutoSaveChunksPerTick: { label: string; hint: string };
    };
    redstone: {
      label: string;
      hint: string;
      options: Record<RedstoneImplementation, string>;
    };
    toggles: {
      altItemDespawnRate: { label: string; hint: string };
      disableHopperMoveEvent: { label: string; hint: string };
      nerfSpawnerMobs: { label: string; hint: string };
      perPlayerMobSpawns: { label: string; hint: string };
    };
  };
  output: {
    label: string;
    tabs: {
      bukkit: string;
      spigot: string;
      paper: string;
    };
    copy: string;
    copied: string;
    copyFailed: string;
    download: string;
    hints: {
      bukkit: string;
      spigot: string;
      paper: string;
    };
  };
}

export interface MinecraftPaperOptimizerProps {
  lang: 'en' | 'ru';
  translations: PaperOptimizerTranslations;
}

type OutputFile = 'bukkit' | 'spigot' | 'paper';
type CopyState = 'idle' | 'copied' | 'error';

const OUTPUT_TABS: readonly OutputFile[] = ['bukkit', 'spigot', 'paper'];

const OUTPUT_FILENAMES: Record<OutputFile, string> = {
  bukkit: 'bukkit.yml',
  spigot: 'spigot.yml',
  paper: 'paper-world-defaults.yml',
};

const REDSTONE_VALUES: readonly RedstoneImplementation[] = [
  'VANILLA',
  'EIGENCRAFT',
  'ALTERNATE_CURRENT',
];

const STATUS_DURATION_MS = 2000;

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60';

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

function CheckIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      className={className}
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

function ChevronIcon() {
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
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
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
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-emerald-500' : 'bg-[#272b34]',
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

function SliderControl({
  id,
  label,
  hint,
  value,
  displayValue,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-gray-200">
          {label}
        </label>
        <output
          htmlFor={id}
          className="shrink-0 rounded-md border border-white/[0.10] bg-[#111317] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-300"
        >
          {displayValue}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2.5 w-full"
      />
      <div className="mt-0.5 flex justify-between font-mono text-[10px] tabular-nums text-gray-500">
        <span>{min}</span>
        <span>{max}</span>
      </div>
      <p id={`${id}-hint`} className="mt-1 text-xs leading-relaxed text-gray-400">
        {hint}
      </p>
    </div>
  );
}

function ToggleRow({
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
    <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3.5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <label htmlFor={id} className="cursor-pointer text-sm font-medium text-gray-200">
            {label}
          </label>
          <p id={`${id}-hint`} className="mt-1 text-xs leading-relaxed text-gray-400">
            {hint}
          </p>
        </div>
        <ToggleSwitch id={id} checked={checked} describedBy={`${id}-hint`} onToggle={onToggle} />
      </div>
    </div>
  );
}

function CustomBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-emerald-300">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
      {label}
    </span>
  );
}

export default function MinecraftPaperOptimizer({
  lang,
  translations: t,
}: MinecraftPaperOptimizerProps) {
  const [preset, setPreset] = useState<PresetSelection>('balanced');
  const [settings, setSettings] = useState<OptimizerSettings>(() => ({ ...PRESETS.balanced }));
  const [activeFile, setActiveFile] = useState<OutputFile>('paper');
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolUrl = useCanonicalToolUrl();

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const clearCopyTimer = useCallback(() => {
    if (copyTimer.current !== null) {
      clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
  }, []);

  const flashCopyState = useCallback(
    (next: Exclude<CopyState, 'idle'>) => {
      setCopyState(next);
      clearCopyTimer();
      copyTimer.current = setTimeout(() => {
        setCopyState('idle');
        copyTimer.current = null;
      }, STATUS_DURATION_MS);
    },
    [clearCopyTimer],
  );

  const applyPreset = (id: PresetId) => {
    setPreset(id);
    setSettings({ ...PRESETS[id] });
  };

  const updateSetting = <K extends keyof OptimizerSettings>(
    key: K,
    value: OptimizerSettings[K],
  ) => {
    setSettings((previous) => ({ ...previous, [key]: value }));
    setPreset('custom');
  };

  const output = useMemo(() => {
    switch (activeFile) {
      case 'bukkit':
        return generateBukkitYml(settings, toolUrl);
      case 'spigot':
        return generateSpigotYml(settings, toolUrl);
      default:
        return generatePaperWorldDefaultsYml(settings, toolUrl);
    }
  }, [activeFile, settings, toolUrl]);

  const activeFilename = OUTPUT_FILENAMES[activeFile];

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(output);
    flashCopyState(succeeded ? 'copied' : 'error');
    if (succeeded) {
      trackGoal('paper_opt_copy', { file: activeFilename, preset });
      trackGoal('tool_copy', { tool: 'minecraft-paper-optimizer', file: activeFilename, preset });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('paper_opt_download', { file: activeFilename, preset });
    trackGoal('tool_download', { tool: 'minecraft-paper-optimizer', file: activeFilename, preset });
  };

  const selectFile = (file: OutputFile) => {
    setActiveFile(file);
    clearCopyTimer();
    setCopyState('idle');
  };

  const copyLabel =
    copyState === 'copied'
      ? t.output.copied
      : copyState === 'error'
        ? t.output.copyFailed
        : t.output.copy;

  const isCustom = preset === 'custom';

  return (
    <div lang={lang} className="mx-auto max-w-5xl">
      <section aria-labelledby="mc-paper-presets-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="mc-paper-presets-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {t.presets.label}
          </h2>
          {isCustom && <CustomBadge label={t.presets.custom} />}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {PRESET_IDS.map((id) => {
            const item = t.presets.items[id];
            const active = preset === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(id)}
                className={[
                  'flex h-full flex-col rounded-xl border p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition duration-200 motion-reduce:transition-none',
                  focusRing,
                  active
                    ? 'border-mc bg-[#1e2128]'
                    : 'border-white/[0.10] bg-[#1e2128] hover:-translate-y-0.5 hover:border-white/[0.18] hover:bg-[#272b34]/70 motion-reduce:transform-none',
                ].join(' ')}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-[15px] font-semibold leading-snug tracking-tight text-gray-100">
                    {item.name}
                  </span>
                  {active && (
                    <span
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                      aria-hidden="true"
                    >
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  )}
                </span>

                <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#111317] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-gray-300">
                  <span
                    className={[
                      'h-1.5 w-1.5 rounded-full',
                      active ? 'bg-emerald-400' : 'bg-gray-600',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                  {item.players}
                </span>

                <span className="mt-2.5 flex-1 text-xs leading-relaxed text-gray-400">
                  {item.description}
                </span>

                <span className="mt-3.5 flex flex-wrap gap-1.5 border-t border-white/[0.08] pt-3">
                  <span className="rounded-md border border-white/[0.10] bg-[#111317] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-gray-300">
                    {item.farms}
                  </span>
                  <span className="rounded-md border border-white/[0.10] bg-[#111317] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-emerald-300">
                    {item.tps}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="mc-paper-tuning-heading"
        className="mt-6 rounded-xl border border-white/[0.10] bg-[#1e2128] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
      >
        <div className="flex items-center justify-between gap-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="mc-paper-tuning-heading"
              className="font-display text-base font-semibold tracking-tight text-gray-100 sm:text-lg"
            >
              {t.fineTuning.title}
            </h2>
            {isCustom && <CustomBadge label={t.presets.custom} />}
          </div>
          <button
            type="button"
            aria-expanded={isPanelOpen}
            aria-controls="mc-paper-tuning-panel"
            onClick={() => setIsPanelOpen((open) => !open)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:border-white/[0.18] hover:text-gray-100 motion-reduce:transition-none ${focusRing}`}
          >
            {isPanelOpen ? t.fineTuning.hide : t.fineTuning.show}
            <span
              className={`transition-transform duration-200 motion-reduce:transition-none ${
                isPanelOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            >
              <ChevronIcon />
            </span>
          </button>
        </div>

        {isPanelOpen && (
          <div
            id="mc-paper-tuning-panel"
            className="grid gap-x-8 gap-y-6 border-t border-white/[0.10] p-5 sm:p-6 md:grid-cols-2"
          >
            <div className="space-y-6">
              <SliderControl
                id="mc-paper-spawn-monsters"
                label={t.fineTuning.sliders.spawnMonsters.label}
                hint={t.fineTuning.sliders.spawnMonsters.hint}
                value={settings.spawnMonsters}
                displayValue={String(Math.round(settings.spawnMonsters))}
                min={10}
                max={120}
                step={5}
                onChange={(value) => updateSetting('spawnMonsters', value)}
              />
              <SliderControl
                id="mc-paper-activation-monsters"
                label={t.fineTuning.sliders.activationMonsters.label}
                hint={t.fineTuning.sliders.activationMonsters.hint}
                value={settings.activationMonsters}
                displayValue={`${Math.round(settings.activationMonsters)} ${t.fineTuning.units.blocks}`}
                min={8}
                max={48}
                step={4}
                onChange={(value) => updateSetting('activationMonsters', value)}
              />
              <SliderControl
                id="mc-paper-merge-radius"
                label={t.fineTuning.sliders.mergeItemRadius.label}
                hint={t.fineTuning.sliders.mergeItemRadius.hint}
                value={settings.mergeItemRadius}
                displayValue={`${settings.mergeItemRadius.toFixed(1)} ${t.fineTuning.units.blocks}`}
                min={1}
                max={6}
                step={0.5}
                onChange={(value) => updateSetting('mergeItemRadius', value)}
              />
              <SliderControl
                id="mc-paper-max-collisions"
                label={t.fineTuning.sliders.maxEntityCollisions.label}
                hint={t.fineTuning.sliders.maxEntityCollisions.hint}
                value={settings.maxEntityCollisions}
                displayValue={String(Math.round(settings.maxEntityCollisions))}
                min={0}
                max={8}
                step={1}
                onChange={(value) => updateSetting('maxEntityCollisions', value)}
              />
              <SliderControl
                id="mc-paper-autosave-chunks"
                label={t.fineTuning.sliders.maxAutoSaveChunksPerTick.label}
                hint={t.fineTuning.sliders.maxAutoSaveChunksPerTick.hint}
                value={settings.maxAutoSaveChunksPerTick}
                displayValue={`${Math.round(settings.maxAutoSaveChunksPerTick)} ${t.fineTuning.units.chunksPerTick}`}
                min={1}
                max={24}
                step={1}
                onChange={(value) => updateSetting('maxAutoSaveChunksPerTick', value)}
              />
            </div>

            <div className="space-y-4">
              <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3.5">
                <label
                  htmlFor="mc-paper-redstone"
                  className="block text-sm font-medium text-gray-200"
                >
                  {t.fineTuning.redstone.label}
                </label>
                <div className="relative mt-2">
                  <select
                    id="mc-paper-redstone"
                    value={settings.redstoneImplementation}
                    aria-describedby="mc-paper-redstone-hint"
                    onChange={(event) =>
                      updateSetting(
                        'redstoneImplementation',
                        event.target.value as RedstoneImplementation,
                      )
                    }
                    className={`w-full appearance-none rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 pr-9 font-mono text-xs text-gray-100 transition-colors hover:border-white/[0.18] focus:border-white/[0.25] ${focusRing} motion-reduce:transition-none`}
                  >
                    {REDSTONE_VALUES.map((value) => (
                      <option key={value} value={value} className="bg-[#16181d] text-gray-100">
                        {value}
                      </option>
                    ))}
                  </select>
                  <span
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    aria-hidden="true"
                  >
                    <ChevronIcon />
                  </span>
                </div>
                <p
                  id="mc-paper-redstone-hint"
                  className="mt-2 text-xs leading-relaxed text-gray-400"
                >
                  {t.fineTuning.redstone.hint}{' '}
                  {t.fineTuning.redstone.options[settings.redstoneImplementation]}
                </p>
              </div>

              <ToggleRow
                id="mc-paper-alt-despawn"
                label={t.fineTuning.toggles.altItemDespawnRate.label}
                hint={t.fineTuning.toggles.altItemDespawnRate.hint}
                checked={settings.altItemDespawnRate}
                onToggle={() => updateSetting('altItemDespawnRate', !settings.altItemDespawnRate)}
              />
              <ToggleRow
                id="mc-paper-hopper-event"
                label={t.fineTuning.toggles.disableHopperMoveEvent.label}
                hint={t.fineTuning.toggles.disableHopperMoveEvent.hint}
                checked={settings.disableHopperMoveEvent}
                onToggle={() =>
                  updateSetting('disableHopperMoveEvent', !settings.disableHopperMoveEvent)
                }
              />
              <ToggleRow
                id="mc-paper-nerf-spawners"
                label={t.fineTuning.toggles.nerfSpawnerMobs.label}
                hint={t.fineTuning.toggles.nerfSpawnerMobs.hint}
                checked={settings.nerfSpawnerMobs}
                onToggle={() => updateSetting('nerfSpawnerMobs', !settings.nerfSpawnerMobs)}
              />
              <ToggleRow
                id="mc-paper-per-player-spawns"
                label={t.fineTuning.toggles.perPlayerMobSpawns.label}
                hint={t.fineTuning.toggles.perPlayerMobSpawns.hint}
                checked={settings.perPlayerMobSpawns}
                onToggle={() => updateSetting('perPlayerMobSpawns', !settings.perPlayerMobSpawns)}
              />
            </div>
          </div>
        )}
      </section>

      <section aria-label={t.output.label} className="mt-6">
        <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex flex-col gap-3 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2.5 xl:flex-row xl:items-center xl:justify-between">
            <div
              role="tablist"
              aria-label={t.output.label}
              className="flex flex-wrap items-center gap-1"
            >
              {OUTPUT_TABS.map((file) => {
                const active = activeFile === file;
                return (
                  <button
                    key={file}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectFile(file)}
                    className={[
                      'rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium tabular-nums transition-colors motion-reduce:transition-none',
                      focusRing,
                      active
                        ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300'
                        : 'border-transparent text-gray-400 hover:bg-[#272b34]/50 hover:text-gray-100',
                    ].join(' ')}
                  >
                    {t.output.tabs[file]}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className={[
                  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none',
                  focusRing,
                  copyState === 'copied'
                    ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                    : copyState === 'error'
                      ? 'border-red-400/50 bg-red-400/10 text-red-300'
                      : 'border-white/[0.10] bg-[#272b34] text-gray-200 hover:border-white/[0.18] hover:text-gray-100',
                ].join(' ')}
              >
                {copyState === 'copied' ? <CheckIcon /> : <CopyIcon />}
                <span>{copyLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className={`inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-gray-100 motion-reduce:transition-none ${focusRing}`}
              >
                <DownloadIcon />
                <span>{t.output.download}</span>
              </button>
            </div>
          </div>

          <pre className="max-h-[30rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 tabular-nums sm:text-[13px]">
            <code>{output}</code>
          </pre>

          <p role="status" aria-live="polite" className="sr-only">
            {copyState === 'copied' ? t.output.copied : copyState === 'error' ? t.output.copyFailed : ''}
          </p>
        </div>

        <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-gray-400">
          <span
            className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-white/[0.10] bg-[#111317] font-mono text-[9px] text-gray-500"
            aria-hidden="true"
          >
            /
          </span>
          <span className="font-mono text-[11px] tabular-nums text-gray-400">
            {t.output.hints[activeFile]}
          </span>
        </p>
      </section>
    </div>
  );
}
