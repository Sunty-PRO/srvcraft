import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  RUST_RAM_DEFAULTS,
  RUST_RAM_PRESETS,
  calculateRustRam,
  isRustRamPresetActive,
  type RustModdingTier,
  type RustRamInput,
  type RustWipeStage,
} from '../utils/rustRamCalc';
import InfraRecommendationCard from './InfraRecommendationCard';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';

export interface RustRamCalculatorProps {
  lang: 'en' | 'ru';
  translations: Translations['rustRamCalculator'];
}

type OutputTab = 'startup' | 'cfg';
type CopyStatus = 'copied' | 'error' | null;

const TOOL_ID = 'rust-ram-calculator';
const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 motion-reduce:transition-none';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 motion-reduce:transition-none';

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

export default function RustRamCalculator({ lang, translations }: RustRamCalculatorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl();
  const [input, setInput] = useState<RustRamInput>(() => ({ ...RUST_RAM_DEFAULTS }));
  const [tab, setTab] = useState<OutputTab>('startup');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const specs = useMemo(() => calculateRustRam(input, toolUrl), [input, toolUrl]);
  const activePreset = RUST_RAM_PRESETS.find((preset) => isRustRamPresetActive(input, preset));

  const output = tab === 'startup' ? specs.startupFlags : specs.perfCfg;
  const outputFilename = tab === 'startup' ? 'rust-startup-flags.txt' : 'rust-perf.cfg';
  const outputNote = tab === 'startup' ? t.output.startupNote : t.output.cfgNote;

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'en-US'),
    [lang],
  );

  const updateInput = <K extends keyof RustRamInput>(key: K, value: RustRamInput[K]) => {
    setInput((previous) => ({ ...previous, [key]: value }));
  };

  const applyPreset = (preset: (typeof RUST_RAM_PRESETS)[number]) => {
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
    link.download = outputFilename;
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
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 motion-reduce:transition-none',
      active
        ? 'border-orange-400/50 bg-orange-400/10 text-orange-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="space-y-6">
          <section
            aria-labelledby="rust-ram-presets-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="rust-ram-presets-heading"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              {t.presets.label}
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {RUST_RAM_PRESETS.map((preset) => {
                const active = activePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset)}
                    className={[
                      'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 motion-reduce:transition-none',
                      active
                        ? 'border-orange-400/50 bg-orange-400/10 text-orange-300'
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                    ].join(' ')}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? 'bg-orange-400' : 'bg-gray-600'}`}
                      aria-hidden="true"
                    />
                    {t.presets[preset.id]}
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="rust-ram-controls-heading"
            className="space-y-5 rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <h2
              id="rust-ram-controls-heading"
              className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              {t.controls.heading}
            </h2>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="rust-ram-worldsize" className="text-sm font-medium text-gray-300">
                  {t.controls.worldsize}
                </label>
                <output
                  htmlFor="rust-ram-worldsize"
                  className="min-w-20 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-orange-300"
                >
                  {input.worldsize}
                </output>
              </div>
              <input
                id="rust-ram-worldsize"
                type="range"
                min={3000}
                max={6000}
                step={250}
                value={input.worldsize}
                onChange={(event) => updateInput('worldsize', Number(event.target.value))}
                className="mt-3 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
                <span>3000</span>
                <span>6000</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">
                {t.controls.worldsizeHint}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="rust-ram-players" className="text-sm font-medium text-gray-300">
                  {t.controls.maxPlayers}
                </label>
                <output
                  htmlFor="rust-ram-players"
                  className="min-w-20 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-orange-300"
                >
                  {input.maxPlayers}
                </output>
              </div>
              <input
                id="rust-ram-players"
                type="range"
                min={20}
                max={500}
                step={10}
                value={input.maxPlayers}
                onChange={(event) => updateInput('maxPlayers', Number(event.target.value))}
                className="mt-3 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
                <span>20</span>
                <span>500</span>
              </div>
            </div>

            <div>
              <label htmlFor="rust-ram-modding" className="block text-sm font-medium text-gray-300">
                {t.controls.modding}
              </label>
              <select
                id="rust-ram-modding"
                value={input.modding}
                onChange={(event) =>
                  updateInput('modding', event.target.value as RustModdingTier)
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
              <label htmlFor="rust-ram-wipe" className="block text-sm font-medium text-gray-300">
                {t.controls.wipeStage}
              </label>
              <select
                id="rust-ram-wipe"
                value={input.wipeStage}
                onChange={(event) =>
                  updateInput('wipeStage', event.target.value as RustWipeStage)
                }
                className={`mt-2 ${fieldControlClassName}`}
              >
                {(['fresh', 'mid', 'late'] as const).map((stage) => (
                  <option key={stage} value={stage} className="bg-[#1e2128] text-gray-100">
                    {t.controls.wipeOptions[stage]}
                  </option>
                ))}
              </select>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="rust-ram-results-heading"
          className="space-y-4 lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="rust-ram-results-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
            {t.results.title}
          </h2>

          <div aria-live="polite" className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-orange-400/30 bg-[#111317] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-orange-300/80">
                {t.results.recommendedRam}
              </p>
              <p className="mt-2 font-mono text-4xl font-bold tabular-nums text-orange-300">
                {specs.recommendedRamGb}{' '}
                <span className="text-lg font-semibold">{t.results.gb}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.peakEntities}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                <span className="text-base font-medium text-gray-400">≈ </span>
                {numberFormatter.format(specs.peakEntities)}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.gcBuffer}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-100">
                {specs.gcBufferMb}{' '}
                <span className="text-base font-medium text-gray-400">{t.results.mb}</span>
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4 sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t.results.cpuNote}
              </p>
              <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-gray-100">
                {t.results.cpuValue}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-gray-400">
                {t.results.cpuAdvice}
              </p>
            </div>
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
                {(['startup', 'cfg'] as const).map((option) => (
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
                      ? 'border-orange-400/50 bg-orange-400/10 text-orange-300'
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
              <p className="font-mono text-[11px] text-gray-300">{outputFilename}</p>
              <p>{outputNote}</p>
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-6">
        <InfraRecommendationCard
          gameSlug="rust"
          lang={lang}
          ramGb={specs.recommendedRamGb}
          placement="ram_calc"
        />
      </div>
    </div>
  );
}
