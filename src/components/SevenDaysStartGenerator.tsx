import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import FirewallPortLink from './FirewallPortLink';
import {
  SEVEN_DAYS_START_LIMITS,
  buildSevenDaysStartToolUrl,
  generateSevenDaysDockerCompose,
  generateSevenDaysWindowsScript,
  getDefaultSevenDaysStartConfig,
  type SevenDaysStartConfig,
} from '../utils/sevenDaysStartGenerator';

export interface SevenDaysStartGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['sevenDaysStartGenerator'];
}

type OutputFormat = 'windows' | 'docker';
type CopyStatus = 'copied' | 'error' | null;

const OUTPUT_FORMATS: readonly OutputFormat[] = ['windows', 'docker'];
const STATUS_DURATION_MS = 2000;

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
  describedBy,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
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
      onChange(Math.min(max, Math.max(min, Math.round(parsed))));
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const next = Math.min(max, Math.max(min, Math.round(Number(draft))));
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
      step={1}
      value={draft}
      aria-describedby={describedBy}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      className={`${fieldControlClassName} font-mono tabular-nums`}
    />
  );
}

export default function SevenDaysStartGenerator({
  lang,
  translations,
}: SevenDaysStartGeneratorProps) {
  const t = translations;
  const [config, setConfig] = useState<SevenDaysStartConfig>(() =>
    getDefaultSevenDaysStartConfig(lang),
  );
  const [format, setFormat] = useState<OutputFormat>('windows');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof SevenDaysStartConfig>(
    key: K,
    value: SevenDaysStartConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const toolUrl = buildSevenDaysStartToolUrl(lang);
  const output = useMemo(
    () =>
      format === 'windows'
        ? generateSevenDaysWindowsScript(config, lang, toolUrl)
        : generateSevenDaysDockerCompose(config, lang, toolUrl),
    [config, format, lang, toolUrl],
  );

  const queryPortEnd = config.queryPortStart + 2;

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
      trackGoal('tool_copy', { tool: '7-days-to-die-start-script-generator', format });
    }
  };

  const handleDownload = () => {
    const filename = format === 'windows' ? 'start_server.bat' : 'docker-compose.yml';
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: '7-days-to-die-start-script-generator', format });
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
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 motion-reduce:transition-none',
      active
        ? 'border-red-400/50 bg-red-400/10 text-red-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
        <div className="space-y-4">
          <section aria-labelledby="sdtd-start-server-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-start-server-heading" className={sectionHeadingClassName}>
                {t.sections.server}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-lg border border-white/[0.10] bg-red-400/[0.06] p-3 text-xs leading-relaxed text-gray-300">
                <p className="font-semibold text-gray-100">{t.notice.title}</p>
                <p className="mt-1">{t.notice.text}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sdtd-start-server-name"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.serverName.label}
                  </label>
                  <input
                    id="sdtd-start-server-name"
                    type="text"
                    value={config.serverName}
                    placeholder={t.fields.serverName.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="sdtd-start-server-name-hint"
                    onChange={(event) => updateConfig('serverName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                  <p
                    id="sdtd-start-server-name-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.serverName.hint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="sdtd-start-config-path"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.configPath.label}
                  </label>
                  <input
                    id="sdtd-start-config-path"
                    type="text"
                    value={config.configPath}
                    placeholder={t.fields.configPath.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="sdtd-start-config-path-hint"
                    onChange={(event) => updateConfig('configPath', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="sdtd-start-config-path-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.configPath.hint}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sdtd-start-game-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.gamePort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="sdtd-start-game-port"
                      value={config.gamePort}
                      min={SEVEN_DAYS_START_LIMITS.port.min}
                      max={SEVEN_DAYS_START_LIMITS.port.max}
                      describedBy="sdtd-start-game-port-hint"
                      onChange={(value) => updateConfig('gamePort', value)}
                    />
                  </div>
                  <p
                    id="sdtd-start-game-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.gamePort.hint}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="sdtd-start-query-port"
                      className="block text-sm font-medium text-gray-300"
                    >
                      {t.fields.queryPortStart.label}
                    </label>
                    <span className="rounded-md border border-red-400/30 bg-red-400/10 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-red-300">
                      {config.queryPortStart}–{queryPortEnd}
                    </span>
                  </div>
                  <div className="mt-2">
                    <NumberInput
                      id="sdtd-start-query-port"
                      value={config.queryPortStart}
                      min={SEVEN_DAYS_START_LIMITS.port.min}
                      max={SEVEN_DAYS_START_LIMITS.port.max - 2}
                      describedBy="sdtd-start-query-port-hint"
                      onChange={(value) => updateConfig('queryPortStart', value)}
                    />
                  </div>
                  <p
                    id="sdtd-start-query-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.queryPortStart.hint}
                  </p>
                </div>
              </div>

              <div className="sm:max-w-xs">
                <label
                  htmlFor="sdtd-start-telnet-port"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.telnetPort.label}
                </label>
                <div className="mt-2">
                  <NumberInput
                    id="sdtd-start-telnet-port"
                    value={config.telnetPort}
                    min={SEVEN_DAYS_START_LIMITS.port.min}
                    max={SEVEN_DAYS_START_LIMITS.port.max}
                    describedBy="sdtd-start-telnet-port-hint"
                    onChange={(value) => updateConfig('telnetPort', value)}
                  />
                </div>
                <p
                  id="sdtd-start-telnet-port-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.telnetPort.hint}
                </p>
              </div>
              <FirewallPortLink lang={lang} gameSlug="7-days-to-die" />
            </div>
          </section>

          <section aria-labelledby="sdtd-start-runtime-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-start-runtime-heading" className={sectionHeadingClassName}>
                {t.sections.runtime}
              </h2>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <ToggleCard
                id="sdtd-start-auto-update"
                label={t.fields.autoUpdate.label}
                hint={t.fields.autoUpdate.hint}
                checked={config.autoUpdate}
                onToggle={() => updateConfig('autoUpdate', !config.autoUpdate)}
              />
              <ToggleCard
                id="sdtd-start-restart"
                label={t.fields.restartOnCrash.label}
                hint={t.fields.restartOnCrash.hint}
                checked={config.restartOnCrash}
                onToggle={() => updateConfig('restartOnCrash', !config.restartOnCrash)}
              />
            </div>
          </section>

          <section aria-labelledby="sdtd-start-docker-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="sdtd-start-docker-heading" className={sectionHeadingClassName}>
                {t.sections.docker}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sdtd-start-memory"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.memoryLimit.label}
                </label>
                <input
                  id="sdtd-start-memory"
                  type="text"
                  value={config.memoryLimit}
                  placeholder={t.fields.memoryLimit.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="sdtd-start-memory-hint"
                  onChange={(event) => updateConfig('memoryLimit', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="sdtd-start-memory-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.memoryLimit.hint}
                </p>
              </div>

              <div>
                <label
                  htmlFor="sdtd-start-timezone"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.timezone.label}
                </label>
                <input
                  id="sdtd-start-timezone"
                  type="text"
                  value={config.timezone}
                  placeholder={t.fields.timezone.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="sdtd-start-timezone-hint"
                  onChange={(event) => updateConfig('timezone', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="sdtd-start-timezone-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.timezone.hint}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="sdtd-start-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="sdtd-start-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <div role="tablist" aria-label={t.output.title} className="flex flex-wrap gap-1">
                {OUTPUT_FORMATS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={format === option}
                    onClick={() => setFormat(option)}
                    className={tabClassName(format === option)}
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
