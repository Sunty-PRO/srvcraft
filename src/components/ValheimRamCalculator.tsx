import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  VALHEIM_RAM_DEFAULTS,
  VALHEIM_RAM_PRESETS,
  calculateValheimRam,
  isValheimRamPresetActive,
  type ValheimModdingTier,
  type ValheimRamInput,
  type ValheimWorldDensity,
} from '../utils/valheimRamCalc';
import InfraRecommendationCard from './InfraRecommendationCard';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';

export interface ValheimRamCalculatorProps {
  lang: 'en' | 'ru';
  translations: Translations['valheimRamCalculator'];
}

type OutputTab = 'headless' | 'docker';
type CopyStatus = 'copied' | 'error' | null;

const TOOL_ID = 'valheim-ram-calculator';
const DOWNLOAD_FILENAME = 'valheim-sizing.txt';
const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none';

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

export default function ValheimRamCalculator({
  lang,
  translations,
}: ValheimRamCalculatorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl();
  const [input, setInput] = useState<ValheimRamInput>(() => ({ ...VALHEIM_RAM_DEFAULTS }));
  const [tab, setTab] = useState<OutputTab>('headless');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const specs = useMemo(() => calculateValheimRam(input, toolUrl), [input, toolUrl]);
  const activePreset = VALHEIM_RAM_PRESETS.find((preset) =>
    isValheimRamPresetActive(input, preset),
  );

  const output = tab === 'headless' ? specs.startHeadlessScript : specs.dockerConfig;
  const outputNote = tab === 'headless' ? t.output.headlessNote : t.output.dockerNote;

  const updateInput = <K extends keyof ValheimRamInput>(
    key: K,
    value: ValheimRamInput[K],
  ) => {
    setInput((previous) => ({ ...previous, [key]: value }));
  };

  const applyPreset = (preset: (typeof VALHEIM_RAM_PRESETS)[number]) => {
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
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none',
      active
        ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  const toggleId = 'valheim-ram-crossplay';

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="space-y-6">
          <section
            aria-labelledby="valheim-ram-presets-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="valheim-ram-presets-heading"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              {t.presets.label}
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {VALHEIM_RAM_PRESETS.map((preset) => {
                const active = activePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset)}
                    className={[
                      'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 motion-reduce:transition-none',
                      active
                        ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                    ].join(' ')}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? 'bg-amber-400' : 'bg-gray-600'}`}
                      aria-hidden="true"
                    />
                    {t.presets[preset.id]}
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="valheim-ram-controls-heading"
            className="space-y-5 rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="valheim-ram-controls-heading"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              {t.controls.heading}
            </h2>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="valheim-ram-players" className="text-sm font-medium text-gray-300">
                  {t.controls.players}
                </label>
                <output
                  htmlFor="valheim-ram-players"
                  className="min-w-16 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-amber-300"
                >
                  {input.players}
                </output>
              </div>
              <input
                id="valheim-ram-players"
                type="range"
                min={2}
                max={20}
                step={1}
                value={input.players}
                onChange={(event) => updateInput('players', Number(event.target.value))}
                className="mt-3 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
                <span>2</span>
                <span>20</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="valheim-ram-modding"
                className="block text-sm font-medium text-gray-300"
              >
                {t.controls.modding}
              </label>
              <select
                id="valheim-ram-modding"
                value={input.modding}
                onChange={(event) =>
                  updateInput('modding', event.target.value as ValheimModdingTier)
                }
                className={`mt-2 ${fieldControlClassName}`}
              >
                {(['vanilla', 'light', 'heavy'] as const).map((tier) => (
                  <option key={tier} value={tier} className="bg-[#1e2128] text-gray-100">
                    {t.controls.moddingOptions[tier]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="valheim-ram-world"
                className="block text-sm font-medium text-gray-300"
              >
                {t.controls.world}
              </label>
              <select
                id="valheim-ram-world"
                value={input.world}
                onChange={(event) =>
                  updateInput('world', event.target.value as ValheimWorldDensity)
                }
                className={`mt-2 ${fieldControlClassName}`}
              >
                {(['fresh', 'mid', 'late'] as const).map((density) => (
                  <option
                    key={density}
                    value={density}
                    className="bg-[#1e2128] text-gray-100"
                  >
                    {t.controls.worldOptions[density]}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <label
                    htmlFor={toggleId}
                    className="cursor-pointer text-sm font-semibold text-gray-100"
                  >
                    {t.controls.crossplay}
                  </label>
                  <p
                    id={`${toggleId}-hint`}
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.controls.crossplayHint}
                  </p>
                </div>
                <ToggleSwitch
                  id={toggleId}
                  checked={input.crossplay}
                  describedBy={`${toggleId}-hint`}
                  onToggle={() => updateInput('crossplay', !input.crossplay)}
                />
              </div>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="valheim-ram-results-heading"
          className="space-y-4 lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="valheim-ram-results-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            {t.results.title}
          </h2>

          <div aria-live="polite" className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-amber-400/30 bg-[#111317] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-amber-300/80">
                {t.results.recommendedRam}
              </p>
              <p className="mt-2 font-mono text-4xl font-bold tabular-nums text-amber-300">
                {specs.recommendedRamGb}{' '}
                <span className="text-lg font-semibold">{t.results.gb}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.uploadBandwidth}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {specs.uploadBandwidthMbps}{' '}
                <span className="text-base font-medium text-gray-400">{t.results.mbps}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.vcpu}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {t.results.vcpuValue.replace('{count}', String(specs.vcpu))}
              </p>
            </div>

            {specs.showBandwidthTip && (
              <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs leading-relaxed text-gray-300 sm:col-span-2">
                {t.results.bandwidthTip.replace('{players}', String(specs.players))}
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
                {(['headless', 'docker'] as const).map((option) => (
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
          gameSlug="valheim"
          lang={lang}
          ramGb={specs.recommendedRamGb}
          placement="ram_calc"
        />
      </div>
    </div>
  );
}
