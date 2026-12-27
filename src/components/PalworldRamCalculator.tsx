import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  PALWORLD_RAM_DEFAULTS,
  PALWORLD_RAM_PRESETS,
  calculatePalworldRam,
  isPalworldRamPresetActive,
  type PalworldPalsPerBase,
  type PalworldRamInput,
  type PalworldRestartCadence,
} from '../utils/palworldRamCalc';
import InfraRecommendationCard from './InfraRecommendationCard';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';

export interface PalworldRamCalculatorProps {
  lang: 'en' | 'ru';
  translations: Translations['palworldRamCalculator'];
}

type OutputTab = 'docker' | 'script';
type CopyStatus = 'copied' | 'error' | null;

const TOOL_ID = 'palworld-ram-calculator';
const DOWNLOAD_FILENAME = 'palworld-restart.sh';
const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none';

const CADENCE_KEY: Record<PalworldRestartCadence, 'h6' | 'h12' | 'h24'> = {
  '6h': 'h6',
  '12h': 'h12',
  '24h': 'h24',
};

const PALS_OPTIONS: readonly PalworldPalsPerBase[] = [15, 20, 25, 30, 50];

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
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2" />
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
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    window.isSecureContext
  ) {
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

export default function PalworldRamCalculator({
  lang,
  translations,
}: PalworldRamCalculatorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl();
  const [input, setInput] = useState<PalworldRamInput>(() => ({ ...PALWORLD_RAM_DEFAULTS }));
  const [tab, setTab] = useState<OutputTab>('docker');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const specs = useMemo(() => calculatePalworldRam(input, toolUrl), [input, toolUrl]);
  const activePreset = PALWORLD_RAM_PRESETS.find((preset) =>
    isPalworldRamPresetActive(input, preset),
  );

  const output = tab === 'docker' ? specs.dockerEnv : specs.restartScript;
  const outputNote = tab === 'docker' ? t.output.dockerNote : t.output.scriptNote;
  const cadenceKey = CADENCE_KEY[specs.cadence];

  const palsLabels: Record<PalworldPalsPerBase, string> = {
    15: t.controls.palsOptions.p15,
    20: t.controls.palsOptions.p20,
    25: t.controls.palsOptions.p25,
    30: t.controls.palsOptions.p30,
    50: t.controls.palsOptions.p50,
  };

  const updateInput = <K extends keyof PalworldRamInput>(
    key: K,
    value: PalworldRamInput[K],
  ) => {
    setInput((previous) => ({ ...previous, [key]: value }));
  };

  const applyPreset = (preset: (typeof PALWORLD_RAM_PRESETS)[number]) => {
    setInput({ ...preset.values });
  };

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
    link.download = DOWNLOAD_FILENAME;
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

  const tabClassName = (active: boolean): string =>
    [
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none',
      active
        ? 'border-palworld/50 bg-palworld/10 text-palworld'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="space-y-6">
          <section
            aria-labelledby="palworld-ram-presets-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="palworld-ram-presets-heading"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              {t.presets.label}
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {PALWORLD_RAM_PRESETS.map((preset) => {
                const active = activePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset)}
                    className={[
                      'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none',
                      active
                        ? 'border-palworld/50 bg-palworld/10 text-palworld'
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                    ].join(' ')}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? 'bg-palworld' : 'bg-gray-600'}`}
                      aria-hidden="true"
                    />
                    {t.presets[preset.id]}
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="palworld-ram-controls-heading"
            className="space-y-5 rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="palworld-ram-controls-heading"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              {t.controls.heading}
            </h2>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="palworld-ram-players" className="text-sm font-medium text-gray-300">
                  {t.controls.players}
                </label>
                <output
                  htmlFor="palworld-ram-players"
                  className="min-w-16 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-palworld"
                >
                  {input.players}
                </output>
              </div>
              <input
                id="palworld-ram-players"
                type="range"
                min={2}
                max={32}
                step={1}
                value={input.players}
                onChange={(event) => updateInput('players', Number(event.target.value))}
                className="mt-3 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
                <span>2</span>
                <span>32</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="palworld-ram-bases" className="text-sm font-medium text-gray-300">
                  {t.controls.bases}
                </label>
                <output
                  htmlFor="palworld-ram-bases"
                  className="min-w-16 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-palworld"
                >
                  {input.bases}
                </output>
              </div>
              <input
                id="palworld-ram-bases"
                type="range"
                min={1}
                max={30}
                step={1}
                value={input.bases}
                onChange={(event) => updateInput('bases', Number(event.target.value))}
                className="mt-3 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
                <span>1</span>
                <span>30</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="palworld-ram-pals"
                className="block text-sm font-medium text-gray-300"
              >
                {t.controls.palsPerBase}
              </label>
              <select
                id="palworld-ram-pals"
                value={input.palsPerBase}
                onChange={(event) =>
                  updateInput('palsPerBase', Number(event.target.value) as PalworldPalsPerBase)
                }
                className={`mt-2 ${fieldControlClassName}`}
              >
                {PALS_OPTIONS.map((value) => (
                  <option key={value} value={value} className="bg-[#1e2128] text-gray-100">
                    {palsLabels[value]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="palworld-ram-cadence"
                className="block text-sm font-medium text-gray-300"
              >
                {t.controls.cadence}
              </label>
              <select
                id="palworld-ram-cadence"
                value={input.cadence}
                onChange={(event) =>
                  updateInput('cadence', event.target.value as PalworldRestartCadence)
                }
                className={`mt-2 ${fieldControlClassName}`}
              >
                {(['6h', '12h', '24h'] as const).map((cadence) => (
                  <option
                    key={cadence}
                    value={cadence}
                    className="bg-[#1e2128] text-gray-100"
                  >
                    {t.controls.cadenceOptions[CADENCE_KEY[cadence]]}
                  </option>
                ))}
              </select>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="palworld-ram-results-heading"
          className="space-y-4 lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="palworld-ram-results-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
            {t.results.title}
          </h2>

          <div aria-live="polite" className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-palworld/30 bg-[#111317] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-palworld/80">
                {t.results.recommendedRam}
              </p>
              <p className="mt-2 font-mono text-4xl font-bold tabular-nums text-palworld">
                {specs.recommendedRamGb}{' '}
                <span className="text-lg font-semibold">{t.results.gb}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.restartSchedule}
              </p>
              <p className="mt-1.5 font-mono text-base font-semibold leading-snug tabular-nums text-gray-100">
                {t.controls.cadenceOptions[cadenceKey]}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.vcpu}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {t.results.vcpuTiers[specs.vcpuTier]}
              </p>
            </div>

            <p className="rounded-lg border border-white/[0.10] bg-[#16181d] px-3 py-2 text-xs leading-relaxed text-gray-400 sm:col-span-2">
              {t.results.swapNote}
            </p>

            {specs.recommendedRamGb < 16 && (
              <p className="rounded-lg border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2 text-xs leading-relaxed text-amber-100 sm:col-span-2">
                {t.results.officialRamNote}
              </p>
            )}
          </div>

          <div
            aria-label={t.output.title}
            className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <div
                role="tablist"
                aria-label={t.output.tabsLabel}
                className="flex flex-wrap gap-1"
              >
                {(['docker', 'script'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={tab === option}
                    onClick={() => setTab(option)}
                    className={tabClassName(tab === option)}
                  >
                    {t.output.tabs[option]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  className={`${actionButtonClassName} ${
                    copyStatus === 'copied'
                      ? 'border-palworld/50 bg-palworld/10 text-palworld'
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

            <pre className="max-h-[26rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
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
              <p className="font-mono text-[11px] text-gray-300">{DOWNLOAD_FILENAME}</p>
              <p>{outputNote}</p>
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-6">
        <InfraRecommendationCard
          gameSlug="palworld"
          lang={lang}
          ramGb={specs.recommendedRamGb}
          placement="ram_calc"
        />
      </div>
    </div>
  );
}
